import { NextResponse } from "next/server";

import { readSessionFromRequest } from "@/server/auth/session";
import { env } from "@/server/config/env";
import { prisma } from "@/server/database/client";
import { jsonError } from "@/server/http/api";
import { findManagedStore, stripeConnectSetupIssue } from "@/server/services/stores";
import { stripeClient } from "@/server/stripe/client";
import { rateLimit } from "@/server/security/rate-limit";

export async function POST(req: Request) {
  try {
    const session = readSessionFromRequest(req);
    if (!session) return jsonError("Nao autorizado", 401);
    if (!(await rateLimit(`stripe-connect:${session.id}`, 5, 15 * 60_000)).allowed) {
      return jsonError("Muitas tentativas. Aguarde alguns minutos.", 429);
    }
    const storeId = new URL(req.url).searchParams.get("storeId") ?? undefined;
    const store = await findManagedStore(session, storeId);
    if (!store || !store.ownerId) return jsonError("Loja nao encontrada ou sem proprietario", 404);
    const stripe = stripeClient();
    let accountId = store.stripeAccountId;
    if (!accountId) {
      const account = await stripe.v2.core.accounts.create({
        contact_email: session.email,
        display_name: store.name,
        dashboard: "full",
        identity: { country: "br", entity_type: "individual" },
        defaults: {
          currency: "brl",
          locales: ["pt-BR"],
          responsibilities: {
            fees_collector: "stripe",
            losses_collector: "stripe",
          },
        },
        configuration: { merchant: { capabilities: { card_payments: { requested: true }, pix_payments: { requested: true } } } },
        metadata: { storeId: store.id, ownerId: store.ownerId },
      }, { idempotencyKey: `connect_account_${store.id}` });
      accountId = account.id;
      await prisma.store.update({ where: { id: store.id }, data: { stripeAccountId: accountId, stripeAccountStatus: "ONBOARDING_INCOMPLETE", stripeConnectedAt: new Date() } });
    }
    try {
      await stripe.v2.core.accounts.update(accountId, {
        configuration: { merchant: { capabilities: { pix_payments: { requested: true } } } },
      });
    } catch (error) {
      console.warn("Capacidade Pix ainda indisponivel para a conta conectada", error instanceof Error ? error.message : "erro");
    }
    const link = await stripe.accountLinks.create({
      account: accountId, type: "account_onboarding",
      refresh_url: `${env.appUrl}/admin/financeiro?refresh=true`, return_url: `${env.appUrl}/admin/financeiro?success=true`,
    });
    return NextResponse.json({ url: link.url });
  } catch (error) {
    console.error("Falha ao iniciar onboarding Stripe", error instanceof Error ? error.message : "erro");
    const setupIssue = stripeConnectSetupIssue(error);
    if (setupIssue) return NextResponse.json({ error: setupIssue.message, code: setupIssue.code, actionUrl: setupIssue.actionUrl }, { status: 409 });
    return jsonError("Nao foi possivel iniciar a conexao com a Stripe", 502);
  }
}
