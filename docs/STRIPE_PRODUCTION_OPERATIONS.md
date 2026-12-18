# Stripe em producao: registro operacional

Data: 2026-10-24 (America/Sao_Paulo).

## Executado e verificado

- Projeto Vercel: `afortuna5s-projects/lszstore2`.
- `STRIPE_DEFAULT_COMMISSION_PERCENTAGE=5` salvo em Production.
- `APP_URL=https://lszstore2.vercel.app` salvo em Production.
- `PAYMENT_PROVIDER=stripe` e `STRIPE_LIVE_MODE=true` salvos em Production.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` cadastrada com a chave `pk_live_` visivel no Dashboard da conta Lsz store.
- Deployment `dpl_6b8WNxU91RLLNU56dmV8UKeKnREB` publicado em Production e confirmado como Ready. O build compilou, concluiu TypeScript e nao encontrou migrations pendentes.
- GET `/`: HTTP 200.
- GET `/api/health`: HTTP 200 com `status: ok`.
- GET `/admin/financeiro` sem sessao: HTTP 307 para `/login`.
- POST `/api/payments/stripe/webhook` sem assinatura: HTTP 400, `Assinatura ausente`. Isso nao valida um webhook assinado.
- Stripe Workbench mostra dois destinos ativos no mesmo endpoint: um em escopo Connected accounts e outro em Your account. O destino Connected accounts lista exatamente os dez eventos requeridos. Ambos mostravam zero entregas nesta semana.
- A pagina de chaves da conta Stripe autenticada mostra chave publicavel `pk_live_` e chave secreta com prefixo mascarado `sk_live_`; os valores completos nao foram copiados para este registro.

## Configuracao ainda nao validada

`STRIPE_SECRET_KEY` e `AUTH_SECRET` existem em Production, mas permanecem sem validacao independente de conteudo. A CLI nao revela valores secretos. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` foi cadastrada com a chave `pk_live_` exibida no Dashboard Stripe.
Os signing secrets atuais dos dois destinos de webhook foram copiados do Dashboard Stripe para `STRIPE_WEBHOOK_SECRET`, separados por virgula e salvos em Production.

## Atualizacao em 2026-10-24

- Revisada novamente a lista de variaveis da Vercel Production: `PAYMENT_PROVIDER`, `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_LIVE_MODE`, `STRIPE_DEFAULT_COMMISSION_PERCENTAGE`, `APP_URL` e `AUTH_SECRET` estao presentes. A Vercel oculta os valores; a revisao confirma existencia, nao formato nem validade de `STRIPE_SECRET_KEY`/`AUTH_SECRET`.
- Confirmados no Dashboard dois destinos ativos no endpoint de producao: um para eventos de contas conectadas e outro para eventos da conta da plataforma. Ambos recebem os dez eventos esperados.
- Atualizado `STRIPE_WEBHOOK_SECRET` na Vercel Production com os dois signing secrets separados por virgula, formato aceito pelo codigo.
- Novo deployment `dpl_BgjnYGY1hD86F18RXizbFPGx1amH` criado e confirmado como Ready.
- Validado apos o deploy: `/api/health` respondeu HTTP 200; POST sem assinatura no webhook respondeu HTTP 400 `Assinatura ausente`, como esperado.
- O perfil da plataforma Stripe mostra `Onboarding incompleto`. O guia de producao marca `Verifique sua identidade` como concluido, mas `Confirme suas escolhas de integracao` e `Obtenha suas chaves da API` ainda como nao iniciados. Branding, termos e reconhecimentos opcionais ainda dependem do titular.
- Na configuracao Default de formas de pagamento para contas conectadas, cartoes estao `Ativada por padrao`; Pix aparece `Desativada por padrao`, com a opcao de ativar indisponivel e indicacao de requisito de Accounts v1. A tentativa de reabrir a tela no Dashboard nesta revisao ficou presa em carregamento; o ultimo estado legivel continua sendo indisponivel. O checkout Pix ainda nao foi validado.
- Nenhuma transacao, onboarding de lojista ou reembolso real foi executado.

## Proxima sequencia

1. Validar a chave live existente `STRIPE_SECRET_KEY` com uma requisicao autenticada somente de leitura; nao foi possivel recuperar o valor secreto pela CLI/Vercel.
2. Confirmar que `AUTH_SECRET` tem pelo menos 32 caracteres; o valor nao e revelado pela Vercel.
3. Conferir o perfil da plataforma Connect, elegibilidade por pais, identidade e exigencias pendentes.
4. Entrar como administrador no financeiro; concluir onboarding Express e verificar `ACTIVE`, `charges_enabled` e `payouts_enabled`.
5. Confirmar Pix habilitado e elegivel na conta conectada, em BRL.
6. Confirmar a comissao efetiva da loja, pois `Store.commissionPercentage` tem prioridade sobre a variavel de ambiente.
7. Validar uma compra live autorizada de cartao e Pix, application fee, eventos e entregas assinadas.
8. Validar um reembolso pelo admin e conferir o destino da comissao.

## Regras existentes no codigo

- A comissao efetiva usa Store.commissionPercentage quando preenchido; caso contrario usa STRIPE_DEFAULT_COMMISSION_PERCENTAGE.
- A comissao e calculada em centavos sobre o total do pedido, com arredondamento.
- A rota de onboarding solicita Pix na conta conectada e trata indisponibilidade sem impedir o restante do onboarding.
- O reembolso padrao usa `refund_application_fee=false`: a comissao fica com a plataforma. A politica comercial precisa ratificar ou alterar expressamente essa decisao antes da abertura publica.
- Nenhuma compra, transferencia bancaria ou devolucao real foi executada nesta etapa.

## Procedimento de conciliacao

Para cada validacao, registrar somente identificadores operacionais e valores: pedido, Checkout Session, PaymentIntent, conta conectada, event ID, valor bruto, comissao, tarifa Stripe, valor liquido e status do reembolso. Nao registrar cartao, documentos, chaves ou conta bancaria.

Confirmar PAID no banco/painel apos evento financeiro, cobranca no contexto da conta conectada, ApplicationFee na plataforma e entrega HTTP 2xx. Reenviar um evento ja processado e conferir que nao duplica efeitos.

## Decisoes de negocio pendentes

- Reembolso: definir responsavel, criterios, prazos, devolucao integral/parcial, frete e devolucao da comissao. O fluxo administrativo atual nao oferece reembolso parcial.
- Disputas: designar responsavel por monitorar Dashboard/notificacoes diariamente, registrar prazo de resposta de cada disputa e reunir comprovantes de entrega, pedido e comunicacao. Nao presumir que Pix tem o mesmo procedimento de contestacao de cartao.
- Tarifas e perdas: confirmar no contrato/configuracao Connect quem paga tarifas, saldos negativos e chargebacks.
- Fiscal/juridico: validar com contador e assessoria o vendedor perante o consumidor, documentos fiscais da venda e da comissao, responsabilidades e contrato do lojista.
- Payouts: verificar o primeiro recebimento bancario e estabelecer conciliacao de saldo disponivel e repasses.

Estas pendencias sao um registro de trabalho, nao uma politica comercial aprovada nem parecer juridico/fiscal.

## Referencias oficiais

- https://docs.stripe.com/connect/direct-charges?platform=web&ui=stripe-hosted
- https://docs.stripe.com/connect/webhooks
- https://docs.stripe.com/payments/pix
- https://vercel.com/docs/environment-variables
