# JAPHub — Plataforma Modular de Operações Internas

**Versão:** 1.2.0  
**Status:** Produção  
**Última atualização:** Março de 2026

---

## O que é o JAPHub?

O JAPHub é a plataforma interna da **Japurá Pneus** que unifica login, formulários, aprovações, finanças e gestão logística em múltiplos apps integrados. Um único ponto de entrada (Auth) distribui o usuário para os módulos conforme permissões.

**Principais funcionalidades:**
- **Login único** com Google OAuth e JWT
- **JAPForm** — FormBuilder avançado (18 tipos de campo), workflows de aprovação, submissões
- **JAPFinance / JAPPay** — Contas a pagar, validação orçamentária, centros de custo, compliance, agendamento de pagamentos
- **JAPLog / JapFleet** — Gestão completa de frota: veículos, manutenções, combustível, mapa GPS, checklist de inspeção, rotas, pneus, relatórios
- **JapStation** — Gestão de projetos de inovação: projetos e módulos, tarefas, marcos, time, dashboards, relatórios, configurações (matriz de permissões mock, membros, campos customizados)
- **Sistema Admin** — Gestão de usuários, permissões e configurações
- **API REST** unificada (100+ rotas), sistema de permissões granular, design system oficial (@japhub/ui)

---

## Como rodar o projeto

### Pré-requisitos
- Node.js 18+
- npm ou yarn

### 1. Instalar e buildar
```bash
# Opção A: Script PowerShell (recomendado)
.\install-build-all.ps1

# Opção B: Via npm
npm run install:all
npm run build:all
```

### 2. Executar o sistema

**Modo unificado (recomendado):** uma única URL para tudo.
```bash
.\start-unified.ps1
# ou
.\start-all-with-auth.ps1
```
Acesse: **http://localhost:5175** (proxy que encaminha para todos os apps).

**Modo individual:** cada app na sua porta.
```bash
npm run dev:all
# Ou em terminais separados:
# backend (3001), auth-app (5177), sistema_admin (3000), dashboard-app (5173),
# submission-app (5174), japfinance-app (5176), japfleet (5178), japstation-app (5179)
```

### 3. URLs de acesso (modo unificado — porta 5175)

| Onde acessar | URL | Descrição |
|--------------|-----|-----------|
| **Ponto de entrada** | http://localhost:5175 | Login e seletor de módulos |
| Login | http://localhost:5175/login | Autenticação |
| Apps / módulos | http://localhost:5175/apps | Seletor de aplicações |
| **JAPForm** (preencher) | http://localhost:5175/submission | Formulários públicos |
| **JAPForm** (gerenciar) | http://localhost:5175/dashboard | Criar/gerir/aprovar formulários |
| **JAPFinance / JAPPay** | http://localhost:5175/japfinance | Contas a pagar |
| **JAPLog / JapFleet** | http://localhost:5175/japfleet | Frota, mapa, checklist, rotas, pneus |
| **JapStation** | http://localhost:5175/japstation | Projetos de inovação, tarefas, configurações do módulo |
| **Admin** | http://localhost:5175/admin | Sistema administrativo |
| **API** | http://localhost:3001/api | Backend REST (health: `/api/health`) |

### Credenciais de teste
- **Admin:** `admin@japura.com.br` / `admin123`
- **Usuário:** `teste@japura.com.br` / `teste123`

---

## Arquitetura da plataforma

### Aplicações e portas

| App | Porta (dev) | Tecnologia | Função |
|-----|--------------|------------|--------|
| **auth-app** | 5177 (proxy: 5175) | React + Vite + TS | Login único e seletor de módulos |
| **dashboard-app** | 5173 | React + Vite + TS | JAPForm interno — criar/gerir/aprovar formulários |
| **submission-app** | 5174 | React + Vite + TS | JAPForm — preencher e enviar formulários |
| **japfinance-app** | 5176 | React + Vite + TS | JAPFinance/JAPPay — contas a pagar, orçamento, compliance |
| **japfleet** (JAPLog) | 5178 | React + Vite + TS | Gestão de frota — mapa, checklist, manutenções, rotas, pneus |
| **japstation-app** | 5179 | React + Vite + TS | JapStation — projetos de inovação, tarefas, time, relatórios |
| **sistema_admin** | 3000 | React + CRA + TS | Administração de usuários e sistema |
| **backend** | 3001 | Node + Express + TS | API REST unificada |
| **shared** | — | TypeScript | Biblioteca compartilhada (@japhub/shared) |
| **packages/ui** | — | React + Tailwind | Design system oficial (@japhub/ui) |

### Proxy (desenvolvimento local)

Em modo unificado, o **proxy** (`proxy-server.js`) roda na **porta 5175** e encaminha por path para cada app, permitindo uma única URL e mesma origem para login e módulos. Uso apenas local; em produção cada app é servido pela sua URL (ex.: Vercel, Railway).

| Path | Encaminha para |
|------|-----------------|
| `/api` | Backend (3001) |
| `/admin` | sistema_admin (3000) |
| `/dashboard` | dashboard-app (5173) |
| `/submission` | submission-app (5174) |
| `/japfinance` | japfinance-app (5176) |
| `/japfleet` | japfleet (5178) |
| `/japstation` | japstation-app (5179) |
| `/` | auth-app (5177) |

---

## Módulos e funcionalidades

### Auth (auth-app)
- Login com e-mail/senha ou Google OAuth
- Tokens JWT com refresh
- Seletor de módulos conforme permissões do usuário
- Redirecionamento para a primeira rota permitida

### JAPForm (dashboard-app + submission-app)
- FormBuilder com 18 tipos de campo, lógica condicional
- Publicar/despublicar formulários
- Workflows de aprovação (aprovar/rejeitar)
- Submissões, rascunhos, histórico e auditoria

### JAPFinance / JAPPay (japfinance-app)
- Solicitações de pagamento e aprovações
- Validação orçamentária e centros de custo
- Compliance e auditoria
- Agendamento de pagamentos
- JAPBudget (orçamento, alertas, importação, linhas, fornecedores)

### JapStation (japstation-app)

- Projetos pai e módulos, macros, favoritos, arquivo
- Tarefas, marcos, time, papéis, notas, arquivos, log
- **Configurações:** Membros (mock), **Permissões** (matriz por perfil organizacional — mock; edição restrita a Head/e-mails canónicos), campos customizados (mock), integrações (mock), meu perfil (mock)
- API: `GET/POST/PATCH/DELETE` sob `/api/japstation/*` — ver manual do backend
- **Acesso ao app:** `app_access` com `appName: japstation` no JAPHub; utilizadores com `role` `admin` ou `head` entram sem essa linha (ver `japstationAuth.ts`)

### JAPLog / JapFleet (japfleet)
- **Resumo:** KPIs, alertas recentes, mini-mapa, gráficos de combustível e manutenção
- **Frota:** Cadastro de veículos, foto, Veloe Go, filtros e grid
- **Manutenções:** Preventiva, corretiva, inspeção; aprovação; garantias; custos
- **Preventiva:** Regras globais, planos por veículo, catálogo de serviços, alertas automáticos
- **Combustível:** Abastecimentos, análise de consumo, integração Veloe
- **Mapa:** Localização em tempo real (Mapbox), toolbar (busca, filtros, enviar localização, lista de veículos)
- **Checklist:** Inspeção digital (seções/itens configuráveis), rascunho, criar OS a partir de falhas
- **Rotas:** Gestão de rotas e entregas, geocoding, compartilhar rota pública, IA para preview
- **Pneus:** Cadastro, instalação, rotação, baixa
- **Relatórios:** Custos, eficiência, exportação
- **Permissões:** Gestão de acessos por usuário (vehicle.*), impersonation

### Sistema Admin (sistema_admin)
- CRUD de usuários
- Atribuição de permissões por módulo
- Configurações gerais do sistema

---

## Backend (API)

- **Stack:** Node.js, Express, TypeScript, Prisma, PostgreSQL (Supabase)
- **Segurança:** JWT, Google OAuth, CORS, Helmet, rate limiting
- **Porta:** 3001 | Health: `GET /api/health`

**Principais prefixos de rotas:**
- `/api/auth`, `/api/auth/google` — Autenticação
- `/api/forms`, `/api/submissions` — Formulários e submissões
- `/api/users`, `/api/permissions`, `/api/module-permissions` — Usuários e permissões
- `/api/japfinance`, `/api/cost-centers` — JAPFinance e centros de custo
- `/api/japstation` — JapStation (projetos de inovação)
- `/api/vehicles`, `/api/maintenances`, `/api/fuel-entries`, `/api/vehicle-locations` — JapFleet
- `/api/checklist`, `/api/checklist-templates`, `/api/checklist-assignments` — Checklist
- `/api/routes`, `/api/tyres`, `/api/fines`, `/api/vehicle-permissions` — Rotas, pneus, multas, permissões frota
- `/api/notifications`, `/api/files`, `/api/governance`, `/api/integrations`, `/api/slack-org`, `/api/jotform` — Notificações, arquivos, integrações

Detalhes: [docs/backend/overview.md](./docs/backend/overview.md) e [docs/backend/database.md](./docs/backend/database.md).

---

## Design system

A interface segue o **design system JAPHub** (identidade grayscale, profissional). A biblioteca oficial é **`@japhub/ui`** (`packages/ui`).

- **Cores base:** `japhub-black`, `japhub-gray-dark`, `japhub-gray-medium`, `japhub-gray-light`, `japhub-white`
- **Acentos:** success, error, info (feedback e estados)
- **Componentes:** Button, Card, Modal, Sidebar, Topbar, Table, Form controls, etc.
- **Preset Tailwind** para cores, tipografia, sombras e animações

Apps devem usar `@japhub/ui` e, para estados de espera, o padrão **`JapHubLoadingView` / `LoadingSpinner`** em `@japhub/shared`. Guia completo: [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) e [packages/ui/README.md](./packages/ui/README.md).

---

## Documentação

| Tópico | Link |
|--------|------|
| **Documento único (tudo em um)** | [docs/PLATAFORMA_COMPLETA.md](./docs/PLATAFORMA_COMPLETA.md) |
| **Índice** | [docs/00-index.md](./docs/00-index.md) |
| **Visão geral completa** | [docs/02-project-overview.md](./docs/02-project-overview.md) |
| **Design system** | [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) · [@japhub/ui](./packages/ui/README.md) |
| **Arquitetura** | [docs/architecture/overview.md](./docs/architecture/overview.md) |
| **Backend e API** | [docs/backend/overview.md](./docs/backend/overview.md) |
| **Banco de dados** | [docs/backend/database.md](./docs/backend/database.md) |
| **Frontend (apps)** | [docs/frontend/overview.md](./docs/frontend/overview.md) |
| **JAPLog / JapFleet** | [docs/documentacao/01_JAPLOG_PLATAFORMA.md](./docs/documentacao/01_JAPLOG_PLATAFORMA.md) · [02_JAPFLEET_IMPLEMENTADO.md](./docs/documentacao/02_JAPFLEET_IMPLEMENTADO.md) · [japfleet/README.md](./japfleet/README.md) |
| **JapStation (front)** | [japstation-app/docs/JAPSTATION.md](./japstation-app/docs/JAPSTATION.md) |
| **JapStation (backend / permissões / config UI)** | [backend/JAPSTATION_BACKEND_MANUAL.md](./backend/JAPSTATION_BACKEND_MANUAL.md) |
| **Deploy** | [docs/deployment/producao.md](./docs/deployment/producao.md) |
| **Troubleshooting** | [docs/user-guide/troubleshooting.md](./docs/user-guide/troubleshooting.md) |

---

## Tecnologias

**Frontend:** React 18, TypeScript, Vite (ou CRA no admin), Tailwind CSS, React Router DOM, design system [@japhub/ui](./packages/ui/README.md).

**Backend:** Node.js, Express, TypeScript, JWT + Google OAuth, Prisma, PostgreSQL (Supabase).

**Infra/local:** Proxy Express (5175) para desenvolvimento unificado; em produção: Vercel/Railway e similares.

---

## Contribuição

1. Crie uma branch: `git checkout -b feature/minha-feature`
2. Teste localmente: `.\start-unified.ps1` ou `npm run dev:all`
3. Commit: `git commit -m "feat: descrição"`
4. Push e abra PR: `git push origin feature/minha-feature`

**Convenções de branch:** `feature/`, `bugfix/`, `hotfix/`  
**Convenções de commit:** `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`

---

**Desenvolvido pela Equipe Japurá Pneus**
