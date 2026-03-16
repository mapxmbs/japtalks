# Arquitetura JAPHub

**Estado:** Produção | **Atualização:** Março de 2026

---

## Visão geral

- **7 apps frontend** (auth, dashboard, submission, japfinance, japfleet, sistema_admin) + **1 backend** + **biblioteca compartilhada** (`@japhub/shared`) + **design system** (`@japhub/ui`).
- Login único no **Auth-App**; os demais apps consomem JWT e respeitam permissões por módulo.
- Em desenvolvimento local, opcionalmente um **proxy** na porta 5175 oferece uma única URL para todos os apps.

---

## Módulos e portas

| App | Porta | Função | Público |
|-----|-------|--------|---------|
| auth-app | 5177 | Login único e seletor de módulos | Todos |
| dashboard-app | 5173 | JAPForm interno — criar/gerir/aprovar formulários | Aprovadores/Admins |
| submission-app | 5174 | JAPForm — preencher e enviar formulários | Usuários |
| japfinance-app | 5176 | JAPFinance/JAPPay — contas a pagar, orçamento | Financeiro |
| japfleet (JAPLog) | 5178 | Gestão de frota — mapa, checklist, manutenções, rotas, pneus | Frota/Logística |
| sistema_admin | 3000 | Usuários, permissões, configurações | Super Admin |
| backend | 3001 | API REST unificada | — |
| shared | — | Biblioteca compartilhada (@japhub/shared) | — |
| packages/ui | — | Design system (@japhub/ui) | — |

---

## Proxy (desenvolvimento local)

O arquivo **`proxy-server.js`** na raiz do JAPHub roda na **porta 5175** e encaminha por path:

| Path | Alvo |
|------|------|
| `/api` | Backend (3001) |
| `/sockjs-node` | sistema_admin (3000) — WebSocket |
| `/admin/static`, `/admin` | sistema_admin (3000) |
| `/dashboard` | dashboard-app (5173) |
| `/submission` | submission-app (5174) |
| `/japfinance` | japfinance-app (5176) |
| `/japfleet` | japfleet (5178) |
| `/` | auth-app (5177) |

**Uso:** apenas local. Em produção cada app é servido pela sua própria URL (ex.: Vercel, Railway). Scripts: `start-unified.ps1`, `start-all-with-auth.ps1`.

---

## Integração entre apps

- **Autenticação:** Login no Auth-App → tokens JWT (e Google OAuth) → demais apps enviam `Authorization: Bearer <token>` e validam no backend.
- **Navegação:** Auth redireciona para o primeiro módulo permitido ou exibe seletor de apps; cada app usa React Router com rotas internas (ex.: `/japfleet/map`, `/japfinance/...`).
- **Shared:** `@japhub/shared` fornece `apiUrl`, helpers de auth, tipos e utils; build em `shared/dist`; apps importam como dependência.
- **Backend:** único ponto de persistência e regras de negócio; aplica CORS, rate limit, Helmet e validação em todas as rotas.

---

## Fluxos principais

1. **Login** (Auth-App) → redirecionamento para Dashboard, Submission, JAPFinance ou JAPLog conforme permissões.
2. **JAPForm:** Dashboard cria/edita/publica formulários → Backend armazena → Submission coleta e envia respostas; aprovações via Dashboard.
3. **JAPFinance:** Operações de contas a pagar, orçamento e compliance usando auth e rotas `/api/japfinance`, `/api/cost-centers`.
4. **JAPLog (JapFleet):** Frota, mapa, checklist, manutenções, rotas e pneus; permissões granulares `vehicle.*`; notificações de checklist e links para `/japfleet/checklist`.
5. **Sistema Admin:** Gestão de usuários, roles e permissões por módulo.

---

## Segurança (alto nível)

- JWT + Google OAuth; validação de domínio permitido.
- CORS por ambiente (lista de origens); rate limiting; Helmet.
- Permissões por app e por recurso (ex.: vehicle.fleet.view no JapFleet).
- Impersonation no JapFleet em modo somente leitura para escrita nas rotas de frota.

---

## Deploy / ambientes

- **Desenvolvimento local (Windows):** `start-unified.ps1` ou `npm run dev:all` sobem todos os serviços; acesso via http://localhost:5175 (com proxy) ou pelas portas individuais.
- **Produção:** Ver [deployment/producao.md](../deployment/producao.md). Backend (ex.: Railway), frontends (ex.: Vercel), cada um com sua URL; sem proxy central.

**Importante:** `npm run dev` sobe apenas backend + sistema_admin. Para subir tudo, use `npm run dev:all` ou os scripts PowerShell de start unificado.

---

## Referências

- [01-getting-started.md](../01-getting-started.md) — Onboarding
- [02-project-overview.md](../02-project-overview.md) — Visão do projeto
- [backend/overview.md](../backend/overview.md) — API e serviços
- [backend/database.md](../backend/database.md) — Schema e migrations
- [frontend/overview.md](../frontend/overview.md) — Apps e componentes
