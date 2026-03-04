# Análise de conflitos entre apps após merge da main (monorepo modular)

**Data:** 09/02/2025  
**Merge:** `origin/main` (marcosviniciusbrasil12/JAPHub) → branch `gestao-de-assinatura`

---

## 1. Visão geral do monorepo

| Camada        | Componentes |
|---------------|-------------|
| **Apps front** | auth-app, dashboard-app, japfinance-app, submission-app, sistema_admin, vehicle-app |
| **Backend**   | API única (Express) com rotas por módulo |
| **Compartilhado** | `shared` (@japhub/shared) – auth, API client, UI, tipos |
| **Dados**     | Prisma (schema único), PostgreSQL |

Cada app consome o **mesmo backend** e, em geral, o **shared**. Rotas são separadas por prefixo (`/api/forms`, `/api/japfinance`, `/api/subscriptions`, etc.).

---

## 2. O que entrou no merge da main

- **Backend:** `costCenters.ts`, `n8nService.ts`, `paymentRequestService.ts`, `japFinanceSchemas.ts`, `schema.prisma` (+2 linhas).
- **japfinance-app:** Payment requests (EditRequestModal, CardBody, ComplianceFeedbackSection, PaymentRequestDetailsModal, PaymentRequestsPage), tipos, transformers, validators.
- **submission-app:** FormField, FormSummary, SubmissionCard, FormFill, Home, SubmissionHistory, globals.css.
- **shared:** apenas `package.json` (pequenas alterações).
- **Root:** README, package.json, package-lock.json.

Sua branch manteve/alterou: **subscriptions**, **modulePermissions**, **files**, **admin** (comentado), e arquivos do sistema_admin e japfinance (assinaturas e permissões).

---

## 3. Conclusão: houve conflito entre apps?

**Não foram encontrados conflitos diretos entre os apps.** Motivos:

### 3.1 Backend – rotas e módulos

- Cada app usa um **prefixo próprio** no backend:
  - **submission-app** → `/api/public`, `/api/forms`, `/api/submissions`
  - **dashboard-app** → `/api/dashboard`, `/api/forms`, `/api/submissions`, `/api/approvals`, etc.
  - **japfinance-app** → `/api/japfinance` (payment requests), `/api/cost-centers`, `/api/subscriptions` (sua feature)
  - **sistema_admin** → `/api/users`, `/api/module-permissions`, etc.
- Nenhuma rota foi **sobrescrita** ou **duplicada** pelo merge.  
- **cost-centers** (main) e **subscriptions** (sua branch) são rotas diferentes; **files** atende tanto payment schedules quanto subscription renewals (modelo `File` já unificado no schema).

### 3.2 Permissões e middleware

- **japFinance** e **subscriptions** usam o mesmo módulo lógico `jappay` no backend (`requireModuleAccess('jappay')`), com permissões distintas (`canAccessSubscriptions`, `canCreateRequests`, etc.).
- Isso é intencional: um único “módulo” no backend, várias permissões. Nenhum conflito de middleware entre apps.

### 3.3 Schema Prisma (modelos compartilhados)

- **File** já possui `subscriptionRenewalId` e relação com `SubscriptionRenewal`; é usado por:
  - Form submissions, Payment requests, Payment schedules, Maintenances, **Subscription renewals**.
- **Subscription**, **SubscriptionRenewal**, **ExchangeRateHistory** são só da sua feature e não colidem com modelos da main.
- O merge alterou o schema em 2 linhas (provavelmente campos/índices em outros modelos). O auto-merge do Prisma foi aplicado sem conflito de modelos entre apps.

### 3.4 Contratos de API (backend ↔ front)

- **japfinance-app:** tipos e validadores do merge (main) estão alinhados com `japFinanceSchemas` e `paymentRequestService` do backend (mesma main). Sua branch só adiciona uso de `subscriptionApi` e telas de assinaturas, que consomem `/api/subscriptions` e `/api/files` – rotas que você mantém na sua branch.
- **submission-app:** o merge alterou apenas **UI** (FormField, FormSummary, FormFill, Home, SubmissionHistory). As rotas usadas (`/api/public/forms`, `/api/public/submissions`) **não foram alteradas** na main. Nenhuma mudança de contrato que quebre submission-app.

### 3.5 Shared (@japhub/shared)

- No merge, só houve alteração em **shared/package.json** (ex.: versões de peerDependencies).
- Nenhum arquivo `.ts`/`.tsx` do shared foi alterado.  
- Todos os apps que usam `ApiClient`, `getToken`, `APP_CONFIG`, `LoadingSpinner`, etc. continuam compatíveis.

### 3.6 Apps não tocados pela main

- **dashboard-app**, **auth-app**, **sistema_admin**, **vehicle-app** não tiveram arquivos alterados pela main.
- Eles seguem usando o mesmo backend e shared; não há conflito novo entre eles e os apps que mudaram.

---

## 4. Riscos leves (não conflitos, só pontos de atenção)

| Ponto | Risco | Recomendação |
|-------|--------|----------------|
| **submission-app** – mudanças grandes de UI (FormField, FormSummary, FormFill, Home, SubmissionHistory) | Se o backend **não** expuser algum campo que a nova UI espera (ex. em `formSchema` ou `submissionData`), pode haver bug de exibição ou validação. | Testar fluxo completo: abrir formulário, preencher, enviar, ver histórico. Se algo quebrar, ajustar no backend (public/forms/submissions) ou na UI. |
| **shared/package.json** | Alteração de peerDependencies pode, em teoria, exigir reinstalar dependências em algum app. | Rodar `npm run install:all` (ou equivalente) na raiz e, se algum app falhar no build, ajustar a versão no app ou no shared. |
| **Admin comentado** | No `index.ts` do backend, rotas de admin estão comentadas. Se isso veio da sua branch, a main não “descomentou”; está consistente. | Se precisar de admin de novo, descomentar e testar. |

---

## 5. Resumo

- **Não há conflito estrutural entre os apps** do monorepo após o merge da main.
- Backend permanece com **uma API por prefixo**, modelos Prisma **compartilhados e coerentes** (incluindo File para subscriptions).
- **japfinance-app** ganhou melhorias da main (payment requests, compliance, etc.) e sua branch adiciona **subscriptions** e **module permissions** no mesmo app e no mesmo módulo `jappay`.
- **submission-app** recebeu apenas mudanças de front; contratos com o backend seguem os mesmos.
- **dashboard-app**, **auth-app**, **sistema_admin** e **vehicle-app** não foram alterados pela main e não entram em conflito com os demais.

Recomendação: rodar o build de todos os apps (`npm run build:all`) e testes manuais em **japfinance-app** (payment requests + assinaturas) e **submission-app** (formulário e histórico) para validar a integração ponta a ponta.
