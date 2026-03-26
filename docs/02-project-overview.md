# Visão Geral do Projeto JAPHub

**Estado:** Produção | **Atualização:** Março de 2026

---

## Resumo

O JAPHub é a plataforma interna da Japurá Pneus que centraliza operações em múltiplos apps integrados:

| Área | Apps | Função principal |
|------|------|-------------------|
| **Autenticação** | auth-app | Login único (e-mail/senha + Google OAuth), seletor de módulos |
| **Formulários** | dashboard-app, submission-app | Criar/gerir/aprovar e preencher/enviar formulários (JAPForm) |
| **Financeiro** | japfinance-app | Contas a pagar, orçamento, compliance (JAPFinance/JAPPay/JAPBudget) |
| **Frota / Logística** | japfleet | Gestão de frota, mapa, checklist, manutenções, rotas, pneus (JAPLog) |
| **Administração** | sistema_admin | Usuários, permissões, configurações |
| **API** | backend | API REST unificada, autenticação, regras de negócio |

**Stack:** React + TypeScript (Vite/CRA), Tailwind CSS, Node + Express, Prisma + PostgreSQL (Supabase), JWT + Google OAuth. Design system: **@japhub/ui**.

---

## Módulos e portas (desenvolvimento)

| App | Porta | URL no proxy (5175) | Público |
|-----|-------|----------------------|---------|
| auth-app | 5177 | `/` (raiz) | Todos |
| dashboard-app | 5173 | `/dashboard` | Aprovadores/Admins |
| submission-app | 5174 | `/submission` | Usuários que preenchem formulários |
| japfinance-app | 5176 | `/japfinance` | Financeiro |
| japfleet (JAPLog) | 5178 | `/japfleet` | Frota / Logística |
| sistema_admin | 3000 | `/admin` | Super Admin |
| backend | 3001 | `/api` (proxy repassa) | — |

**Proxy (só local):** Na porta 5175 o `proxy-server.js` encaminha por path para cada app; em produção não é usado — cada app tem sua URL (ex.: Vercel, Railway).

---

## URLs locais (modo unificado)

| Uso | URL |
|-----|-----|
| **Início (login e apps)** | http://localhost:5175 |
| Login | http://localhost:5175/login |
| Seletor de apps | http://localhost:5175/apps |
| JAPForm (preencher) | http://localhost:5175/submission |
| JAPForm (gerenciar) | http://localhost:5175/dashboard |
| JAPFinance | http://localhost:5175/japfinance |
| JAPLog / JapFleet | http://localhost:5175/japfleet |
| Admin | http://localhost:5175/admin |
| API Health | http://localhost:3001/api/health |

**Credenciais de teste:**  
- Admin: `admin@japura.com.br` / `admin123`  
- Usuário: `teste@japura.com.br` / `teste123`

---

## Arquitetura de integração

```
                    ┌─────────────────────────────────────────┐
                    │  http://localhost:5175 (proxy local)      │
                    │  ou URLs de produção por app             │
                    └─────────────────────────────────────────┘
                                        │
    ┌───────────┬───────────┬─────────┼─────────┬───────────┬───────────┐
    │ auth-app   │ dashboard  │ submission│japfinance│ japfleet │  admin    │
    │ (login +   │ (JAPForm   │ (JAPForm  │ (JAPPay) │ (JAPLog) │ (sistema) │
    │  seletor)  │  interno)  │  público) │          │          │           │
    └─────┬──────┴─────┬─────┴────┬──────┴────┬─────┴────┬─────┴─────┬─────┘
          │            │          │           │          │           │
          └────────────┴──────────┴───────────┴──────────┴───────────┘
                                        │
                              JWT / Google OAuth
                                        │
                    ┌───────────────────▼───────────────────┐
                    │  Backend (Node + Express) :3001        │
                    │  /api/auth, /api/forms, /api/vehicles,  │
                    │  /api/japfinance, /api/checklist, ...  │
                    └───────────────────┬───────────────────┘
                                        │
                    ┌───────────────────▼───────────────────┐
                    │  PostgreSQL (Supabase) + Prisma        │
                    │  Storage (arquivos)                     │
                    └───────────────────────────────────────┘
```

- **Auth** centraliza login e emite JWT; os apps validam token e permissões.
- **Shared** (`@japhub/shared`): config (apiUrl, auth), utils e tipos usados por vários frontends.
- **Backend** é o único ponto de persistência e regras; aplica CORS, rate limit, Helmet.

---

## Sistema de permissões

- **Roles gerais:** admin, manager, user, viewer (formulários e acesso geral).
- **Permissões por módulo:** atribuídas por usuário (ex.: acesso ao JAPFinance, ao JapFleet).
- **JapFleet:** permissões granulares por recurso (`vehicle.fleet.view`, `vehicle.maintenance.edit`, `vehicle.checklist.view`, `vehicle.map.view`, `vehicle.routes.manage`, etc.). Definidas em `ModulePermission` e validadas no backend.
- **Impersonation:** admin pode “visualizar como” outro usuário no JapFleet (somente leitura nas rotas de frota).

---

## Funcionalidades por módulo

### Auth (auth-app)
- Login e-mail/senha e Google OAuth
- Refresh de token, logout
- Seletor de módulos conforme permissões
- Redirecionamento para primeira rota permitida

### JAPForm (dashboard-app + submission-app)
- FormBuilder: 18 tipos de campo, lógica condicional, drag-and-drop
- Publicar/despublicar formulários
- Submissões, rascunhos, aprovar/rejeitar, histórico e auditoria

### JAPFinance / JAPPay (japfinance-app)
- Solicitações de pagamento, aprovações
- Validação orçamentária, centros de custo
- Compliance, auditoria
- Agendamento de pagamentos
- JAPBudget: orçamento, alertas, importação, linhas, fornecedores

### JAPLog / JapFleet (japfleet)
- **Resumo:** KPIs, alertas, mini-mapa, gráficos (combustível, manutenção)
- **Frota:** CRUD veículos, foto, Veloe, filtros, grid
- **Manutenções:** Tipos (preventiva/corretiva/inspeção), aprovação, garantias, custos
- **Preventiva:** Regras, planos por veículo, catálogo, alertas automáticos
- **Combustível:** Abastecimentos, consumo, Veloe
- **Mapa:** Mapbox, localizações em tempo real, toolbar (busca, filtros, enviar localização)
- **Checklist:** Inspeção digital, templates configuráveis, criar OS a partir de falhas
- **Rotas:** CRUD rotas, geocoding, compartilhar rota pública, preview com IA
- **Pneus:** Cadastro, instalação, rotação, baixa
- **Relatórios:** Custos, eficiência, exportação
- **Permissões:** Gestão de acessos por usuário (vehicle.*)

### Sistema Admin (sistema_admin)
- CRUD usuários
- Atribuição de permissões por app/módulo
- Configurações do sistema

---

## Backend — visão geral

- **Porta:** 3001
- **Health:** `GET /api/health`
- **Principais grupos de rotas:** auth, forms, submissions, users, permissions, module-permissions, japfinance, cost-centers, vehicles, maintenances, fuel-entries, vehicle-locations, checklist, checklist-templates, checklist-assignments, routes, tyres, fines, vehicle-permissions, notifications, files, integrations, slack-org, jotform, governance, subscriptions, etc.
- **Segurança:** JWT obrigatório (exceto rotas públicas definidas), Google OAuth, CORS por ambiente, rate limiting, Helmet.
- **Banco:** Prisma + PostgreSQL (Supabase). Migrations aplicadas manualmente (SQL Editor). Schema: `backend/prisma/schema.prisma`.

Detalhes: [backend/overview.md](./backend/overview.md), [backend/database.md](./backend/database.md).

---

## Design system

- **Biblioteca:** `@japhub/ui` (`packages/ui`) — uso obrigatório nos apps.
- **Estilo:** Grayscale first; acentos (success, error, info) só para feedback.
- **Tokens:** japhub-black, japhub-gray-dark/medium/light, japhub-white; escalas semânticas 50–900.
- **Componentes:** Button, Card, Modal, Sidebar, Topbar, Table, Form controls, Skeleton, EmptyState, etc.
- **Preset Tailwind** para cores, tipografia, sombras, animações.

Ver [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md) e [packages/ui/README.md](../packages/ui/README.md).

---

## Próximos passos na documentação

1. [01-getting-started.md](./01-getting-started.md) — Setup inicial
2. [architecture/overview.md](./architecture/overview.md) — Diagrama e fluxos
3. [backend/database.md](./backend/database.md) — Banco e migrations
4. [frontend/overview.md](./frontend/overview.md) — Apps e componentes
5. [deployment/producao.md](./deployment/producao.md) — Deploy
6. [documentacao/01_JAPLOG_PLATAFORMA.md](./documentacao/01_JAPLOG_PLATAFORMA.md) e [02_JAPFLEET_IMPLEMENTADO.md](./documentacao/02_JAPFLEET_IMPLEMENTADO.md) — JAPLog/JapFleet em detalhe
