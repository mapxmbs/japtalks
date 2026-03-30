# Frontend — Visão Geral

**Estado:** Produção | **Atualização:** Março de 2026

---

## Apps e portas

| App | Porta | Stack | Função | Público |
|-----|-------|-------|--------|---------|
| auth-app | 5177 | React + Vite + TS | Login único e seletor de módulos | Todos |
| dashboard-app | 5173 | React + Vite + TS | JAPForm interno — criar/gerir/aprovar formulários | Aprovadores/Admins |
| submission-app | 5174 | React + Vite + TS | JAPForm — preencher e enviar formulários | Usuários |
| japfinance-app | 5176 | React + Vite + TS | JAPFinance/JAPPay/JAPBudget — contas a pagar | Financeiro |
| japfleet (JAPLog) | 5178 | React + Vite + TS | Gestão de frota — mapa, checklist, manutenções, rotas, pneus | Frota/Logística |
| japstation-app | 5179 | React + Vite + TS | JapStation — projetos de inovação, tarefas, time, relatórios, configurações | Equipe inovação / diretoria |
| sistema_admin | 3000 | React + CRA + TS | Gestão de usuários e sistema | Super Admin |

Todos os apps (exceto sistema_admin) usam **Vite**; o sistema_admin usa **Create React App (CRA)**. Interface com **Tailwind CSS** e **design system @japhub/ui**.

---

## Execução local

```bash
# Subir todos os apps (recomendado)
npm run dev:all

# Ou modo unificado (proxy em 5175)
.\start-unified.ps1
.\start-all-with-auth.ps1
```

**Ponto de entrada:** http://localhost:5175 (com proxy) ou http://localhost:5177 (auth direto).

**Importante:** `npm run dev` sobe apenas backend + sistema_admin. Para subir todos os frontends, use `npm run dev:all` ou os scripts PowerShell.

---

## Fluxos principais

- **Auth** → redireciona conforme permissão para Dashboard, Submission, JAPFinance ou JAPLog.
- **Dashboard** → cria/edita/publica formulários, aprova/rejeita submissões.
- **Submission** → preenche e envia formulários publicados.
- **JAPFinance** → solicitações de pagamento, orçamento, compliance, agendamento.
- **JAPLog (japfleet)** → resumo, frota, manutenções, preventiva, combustível, mapa, checklist, rotas, pneus, relatórios, permissões.
- **JapStation** → projetos e módulos, tarefas, marcos, time; **Configurações** (membros/permissões/campos mock; edição da matriz restrita a Head/e-mails canónicos); API `/api/japstation/*`.
- **Sistema Admin** → CRUD usuários, atribuição de permissões por módulo (incl. checkbox **japstation** em `app_access`).

---

## Shared

- Pacote **`@japhub/shared`** (build em `shared/dist`).
- Expõe: `apiUrl`, helpers de auth, tipos e utils, **UI de loading** (`JapHubLoadingView`, `LoadingSpinner`, …) usados pelos hubs.
- Após alterar o shared: `cd shared && npm run build`; reinstale dependências nos apps se necessário.

---

## Design system (@japhub/ui)

- Uso **obrigatório** em todos os projetos da plataforma.
- Componentes: Button, Card, Modal, Sidebar, Topbar, Table, Form controls, Skeleton, EmptyState, etc.
- Preset Tailwind: cores (japhub-*), tipografia, sombras, animações.
- Tokens em `packages/ui/src/tokens/`.

Ver [DESIGN_SYSTEM.md](../../DESIGN_SYSTEM.md) e [packages/ui/README.md](../../packages/ui/README.md).

---

## Variáveis de ambiente (exemplo Vite)

```
VITE_API_BASE_URL=http://localhost:3001/api
VITE_AUTH_URL=http://localhost:5175
VITE_ENVIRONMENT=development
```

Cada app pode ter `env.example`; em produção defina `VITE_API_BASE_URL` e URLs de auth conforme o deploy.

---

## Japfleet (JAPLog) — estrutura resumida

- **Rotas base:** `/japfleet` (resumo), `/japfleet/fleet`, `/japfleet/maintenance`, `/japfleet/preventive`, `/japfleet/fuel`, `/japfleet/map`, `/japfleet/checklist`, `/japfleet/routes`, `/japfleet/tyres`, `/japfleet/reports`, `/japfleet/fuel-audit`, `/japfleet/permissions`.
- **Layout:** `JapLogLayout` (ModuleSidebar + Topbar + conteúdo); na página do mapa: toolbar no header e mapa em área cheia.
- **Permissões:** `useVehiclePermissions` e `PermissionContext`; rotas protegidas com `ProtectedRoute` e permissões `vehicle.*`.
- **Base path:** `/japfleet/` no Vite para funcionar atrás do proxy (5175/japfleet/).

---

## Verificações rápidas

- Login funciona no Auth (5175 ou 5177).
- Dashboard (5173) cria/lista/publica formulários.
- Submission (5174) envia submissões.
- JAPFinance (5176) carrega após login.
- JAPLog (5178) abre resumo, mapa e checklist.
- Sistema Admin (3000) lista/edita usuários.

---

## Referências

- [01-getting-started.md](../01-getting-started.md)
- [02-project-overview.md](../02-project-overview.md)
- [architecture/overview.md](../architecture/overview.md)
- [backend/overview.md](../backend/overview.md)
- [deployment/producao.md](../deployment/producao.md)
