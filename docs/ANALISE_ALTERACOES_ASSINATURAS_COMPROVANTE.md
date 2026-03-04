# Análise: impacto das alterações (Gestão de Assinaturas + Comprovante)

**Data:** 2026-02-10

## Resumo

As alterações feitas **não quebram** outros apps e **não geram conflitos**. O uso da API de assinaturas e do comprovante de criação está restrito ao **japfinance-app** e ao **backend**.

---

## O que foi alterado

| Área | Alterações |
|------|------------|
| **Backend** | Schema Prisma (`File.subscriptionId`, `Subscription.creationProof`), `FileService` (opção `subscriptionId`), rota `POST /api/subscriptions` (multipart + comprovante), `SubscriptionService` (retorno com `creationProof`), normalização de body com notação de colchetes. |
| **japfinance-app** | `SubscriptionFormModal` (campo comprovante), `subscriptionApi` (FormData + tipo `creationProof`), `SubscriptionDetailsModal` (exibição do comprovante de criação). |
| **Banco** | Migration `files.subscription_id` (TEXT, FK para `subscriptions.id`). |

---

## Quem usa a API de assinaturas

| App | Usa `/api/subscriptions` ou `subscriptionApi`? |
|-----|-----------------------------------------------|
| **japfinance-app** | Sim – única app que chama a API de assinaturas (lista, criar, editar, detalhes, renovações, comprovantes). |
| **sistema_admin** | Não – só configura permissões (canAccessSubscriptions, canViewAllSubscriptions, allowedDepartmentIds). Não consome tipo `Subscription` nem chama a API. |
| **dashboard-app** | Não. |
| **auth-app** | Não. |
| **submission-app** | Não. |
| **vehicle-app** | Não. |
| **shared** | Não – não define tipos de assinatura. |

Conclusão: apenas o **japfinance-app** depende do contrato da API de assinaturas e do comprovante.

---

## Compatibilidade

- **POST /api/subscriptions**: continua aceitando **JSON** (como antes). O envio em **multipart** com comprovante é opcional; clientes que só enviam JSON seguem funcionando.
- **Resposta da API**: o campo **creationProof** foi adicionado de forma **opcional** nos detalhes/por id. Quem não precisar pode ignorar; quem precisar (japfinance-app) usa.
- **Tabela `files`**: a coluna **subscription_id** é opcional. Outros fluxos (solicitação de pagamento, renovação, etc.) não precisam preenchê-la e seguem iguais.
- **sistema_admin (ModulePermissions)**: usa apenas flags de permissão (canViewAllSubscriptions, allowedDepartmentIds). Nenhuma mudança no contrato de assinaturas afeta essa tela.

---

## Conclusão

- Nada foi quebrado nos outros apps.
- Não há conflitos: auth-app, dashboard-app, submission-app, vehicle-app e shared não usam assinaturas nem comprovante.
- sistema_admin só configura permissões e não consome a API de assinaturas.
- As mudanças são **retrocompatíveis** (campos opcionais, multipart opcional, novo campo opcional na resposta).
