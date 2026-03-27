# JAPHub — Documentação Completa da Plataforma

**Versão:** 1.1.0  
**Status:** Produção  
**Última atualização:** Março de 2026

Este documento consolida estrutura, funcionalidades, backend, design, deploy e uso da plataforma JAPHub em um único arquivo.

---

## Índice

1. [O que é o JAPHub](#1-o-que-é-o-japhub)
2. [Como rodar o projeto](#2-como-rodar-o-projeto)
3. [URLs e credenciais](#3-urls-e-credenciais)
4. [Arquitetura](#4-arquitetura)
5. [Proxy (desenvolvimento local)](#5-proxy-desenvolvimento-local)
6. [Módulos e funcionalidades](#6-módulos-e-funcionalidades)
7. [Backend — API completa](#7-backend--api-completa)
8. [Banco de dados](#8-banco-de-dados)
9. [Design system](#9-design-system)
10. [JAPLog / JapFleet em detalhe](#10-japlog--japfleet-em-detalhe)
11. [Deploy e produção](#11-deploy-e-produção)
12. [Tecnologias](#12-tecnologias)
13. [Estrutura de pastas](#13-estrutura-de-pastas)
14. [Contribuição](#14-contribuição)

---

## 1. O que é o JAPHub

O JAPHub é a plataforma interna da **Japurá Pneus** que unifica login, formulários, aprovações, finanças e gestão logística em múltiplos apps integrados. Um único ponto de entrada (Auth) distribui o usuário para os módulos conforme permissões.

**Principais funcionalidades:**
- **Login único** com Google OAuth e JWT
- **JAPForm** — FormBuilder avançado (18 tipos de campo), workflows de aprovação, submissões
- **JAPFinance / JAPPay** — Contas a pagar, validação orçamentária, centros de custo, compliance, agendamento de pagamentos
- **JAPLog / JapFleet** — Gestão completa de frota: veículos, manutenções, combustível, mapa GPS, checklist de inspeção, rotas, pneus, relatórios
- **Sistema Admin** — Gestão de usuários, permissões e configurações
- **API REST** unificada (100+ rotas), sistema de permissões granular, design system oficial (@japhub/ui)

**Stack geral:** React + TypeScript (Vite/CRA), Tailwind CSS, Node + Express, Prisma + PostgreSQL (Supabase), JWT + Google OAuth.

---

## 2. Como rodar o projeto

### Pré-requisitos
- Node.js 18+
- npm ou yarn

### Instalar e buildar
```bash
# Opção A: Script PowerShell (recomendado)
.\install-build-all.ps1

# Opção B: Via npm
npm run install:all
npm run build:all
```

### Executar o sistema

**Modo unificado (recomendado):** uma única URL para tudo.
```bash
.\start-unified.ps1
# ou
.\start-all-with-auth.ps1
```
Acesse: **http://localhost:5175** (proxy encaminha para todos os apps).

**Modo individual:** cada app na sua porta.
```bash
npm run dev:all
# Ou em terminais separados:
# backend (3001), auth-app (5177), sistema_admin (3000), dashboard-app (5173),
# submission-app (5174), japfinance-app (5176), japfleet (5178)
```

**Importante:** `npm run dev` sobe apenas backend + sistema_admin. Para subir todos os frontends, use `npm run dev:all` ou os scripts PowerShell.

---

## 3. URLs e credenciais

### URLs (modo unificado — porta 5175)

| Onde acessar | URL |
|--------------|-----|
| **Ponto de entrada** | http://localhost:5175 |
| Login | http://localhost:5175/login |
| Apps / módulos | http://localhost:5175/apps |
| JAPForm (preencher) | http://localhost:5175/submission |
| JAPForm (gerenciar) | http://localhost:5175/dashboard |
| JAPFinance / JAPPay | http://localhost:5175/japfinance |
| JAPLog / JapFleet | http://localhost:5175/japfleet |
| Admin | http://localhost:5175/admin |
| API Health | http://localhost:3001/api/health |

### Credenciais de teste
- **Admin:** `admin@japura.com.br` / `admin123`
- **Usuário:** `teste@japura.com.br` / `teste123`

---

## 4. Arquitetura

### Aplicações e portas

| App | Porta (dev) | Tecnologia | Função |
|-----|--------------|------------|--------|
| auth-app | 5177 (proxy: 5175) | React + Vite + TS | Login único e seletor de módulos |
| dashboard-app | 5173 | React + Vite + TS | JAPForm interno — criar/gerir/aprovar formulários |
| submission-app | 5174 | React + Vite + TS | JAPForm — preencher e enviar formulários |
| japfinance-app | 5176 | React + Vite + TS | JAPFinance/JAPPay — contas a pagar, orçamento, compliance |
| japfleet (JAPLog) | 5178 | React + Vite + TS | Gestão de frota — mapa, checklist, manutenções, rotas, pneus |
| sistema_admin | 3000 | React + CRA + TS | Administração de usuários e sistema |
| backend | 3001 | Node + Express + TS | API REST unificada |
| shared | — | TypeScript | Biblioteca compartilhada (@japhub/shared) |
| packages/ui | — | React + Tailwind | Design system oficial (@japhub/ui) |

### Diagrama de integração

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
                    │  PostgreSQL (Supabase) + Prisma         │
                    │  Storage (arquivos)                    │
                    └───────────────────────────────────────┘
```

- **Auth** centraliza login e emite JWT; os apps validam token e permissões.
- **Shared** (`@japhub/shared`): config (apiUrl, auth), utils e tipos usados por vários frontends.
- **Backend** é o único ponto de persistência e regras; aplica CORS, rate limit, Helmet.

### Sistema de permissões
- **Roles gerais:** admin, manager, user, viewer (formulários e acesso geral).
- **Permissões por módulo:** atribuídas por usuário (ex.: acesso ao JAPFinance, ao JapFleet).
- **JapFleet:** permissões granulares por recurso (`vehicle.fleet.view`, `vehicle.maintenance.edit`, `vehicle.checklist.view`, `vehicle.map.view`, `vehicle.routes.manage`, etc.). Definidas em `ModulePermission` e validadas no backend.
- **Impersonation:** admin pode “visualizar como” outro usuário no JapFleet (somente leitura nas rotas de frota).

---

## 5. Proxy (desenvolvimento local)

Em modo unificado, o **proxy** (`proxy-server.js`) roda na **porta 5175** e encaminha por path para cada app. Uso apenas local; em produção cada app é servido pela sua URL (ex.: Vercel, Railway).

| Path | Encaminha para |
|------|-----------------|
| `/api` | Backend (3001) |
| `/sockjs-node` | sistema_admin (3000) — WebSocket |
| `/admin/static`, `/admin` | sistema_admin (3000) |
| `/dashboard` | dashboard-app (5173) |
| `/submission` | submission-app (5174) |
| `/japfinance` | japfinance-app (5176) |
| `/japfleet` | japfleet (5178) |
| `/` | auth-app (5177) |

Scripts que sobem o proxy: `start-unified.ps1`, `start-all-with-auth.ps1`.

---

## 6. Módulos e funcionalidades

### Auth (auth-app)
- Login com e-mail/senha ou Google OAuth
- Tokens JWT com refresh
- Seletor de módulos conforme permissões do usuário
- Redirecionamento para a primeira rota permitida

### JAPForm (dashboard-app + submission-app)
- FormBuilder com 18 tipos de campo, lógica condicional, drag-and-drop
- Publicar/despublicar formulários
- Workflows de aprovação (aprovar/rejeitar)
- Submissões, rascunhos, histórico e auditoria

### JAPFinance / JAPPay (japfinance-app)
- Solicitações de pagamento e aprovações
- Validação orçamentária e centros de custo
- Compliance e auditoria
- Agendamento de pagamentos
- JAPBudget (orçamento, alertas, importação, linhas, fornecedores)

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

## 7. Backend — API completa

### Stack
- **Runtime:** Node.js + Express + TypeScript
- **Banco:** Prisma + PostgreSQL (Supabase)
- **Autenticação:** JWT + Google OAuth
- **Segurança:** Helmet, CORS dinâmico, rate limiting, validação de entrada

**Porta padrão:** 3001  
**Health:** `GET /api/health`

### Rotas da API (prefixos e principais endpoints)

#### Autenticação e usuários
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/auth` | Login, perfil, refresh | POST `/login`, GET `/me`, POST `/refresh`, POST `/logout` |
| `/api/auth/google` | Google OAuth | Rotas de callback e token |
| `/api/users` | CRUD usuários | GET/POST `/`, GET/PUT/DELETE `/:id` |
| `/api/permissions` | Permissões por usuário | GET `/user/:userId/apps`, POST `/batch` |
| `/api/module-permissions` | Permissões por módulo | Definições e atribuições por app |

#### Formulários (JAPForm)
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/forms` | CRUD formulários | GET/POST `/`, GET/PUT/DELETE `/:id`, publish/unpublish |
| `/api/submissions` | Submissões | GET/POST `/`, GET/PUT `/:id`, approve/reject, draft, history |
| `/api/public` | Dados públicos para submission | Formulários publicados, setores |
| `/api/dashboard` | Dashboard administrativo | Dados para o app interno |
| `/api/sectors` | Setores | CRUD setores |
| `/api/approvals` | Fluxos de aprovação | Aprovações de formulários |
| `/api/audit` | Auditoria | Log de alterações |

#### JAPFinance / JAPPay
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/japfinance` | Contas a pagar | Solicitações, pagamentos, agendamento, compliance |
| `/api/cost-centers` | Centros de custo / departamentos | CRUD departamentos e orçamento |

#### JapFleet / JAPLog (Frota)
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/vehicles` | Veículos | GET/POST `/`, GET/PUT/DELETE `/:id`, stats, alerts, mileage, profile-photo, location-link |
| `/api/maintenances` | Manutenções | GET/POST `/`, GET/PUT/DELETE `/:id`, approve/reject, warranties |
| `/api/fuel-entries` | Abastecimentos | GET/POST `/`, GET/PUT/DELETE `/:id`, analytics |
| `/api/vehicle-locations` | Localização GPS | GET `/latest`, GET/POST `/:vehicleId`, POST `/driver`, POST `/webhook/tracker` |
| `/api/preventive-plans` | Planos preventivos | GET/POST `/`, PUT `/:id` |
| `/api/preventive-services` | Catálogo de serviços preventivos | GET/POST `/`, DELETE `/:id` |
| `/api/preventive-rules` | Regras preventivas globais | GET/POST `/`, PUT/DELETE `/:id`, POST `/:id/apply` |
| `/api/checklist` | Inspeções (checklist) | sections, executions, draft, complete, create-maintenance |
| `/api/checklist-templates` | Templates de checklist | CRUD templates, sections, items |
| `/api/checklist-assignments` | Designações de checklist | Atribuições e notificações |
| `/api/groups` | Grupos (veículos/checklist) | GET `/`, GET `/:id` |
| `/api/vehicle-drivers` | Vínculo veículo–motorista | GET/POST `/`, DELETE `/:id` |
| `/api/drivers` | Motoristas | GET/POST `/`, GET/PUT/DELETE `/:id` |
| `/api/vehicle-check-ins` | Check-in de veículos (mobile) | POST, GET por vehicleId |
| `/api/assignments` | Designações (checklist) | — |
| `/api/routes` | Rotas e entregas | GET/POST `/`, GET/PUT/DELETE `/:id`, optimize, geocode-stops, share, navigation, vehicle-position, stops |
| `/api/tyres` | Pneus | GET/POST `/`, GET/PUT/DELETE `/:id`, install, rotate, retire |
| `/api/fines` | Multas e infrações | — |
| `/api/vehicle-permissions` | Permissões JapFleet por usuário | GET/PATCH `/me`, GET/PATCH `/:userId`, impersonate |
| `/api/vehicle-import` | Importação em lote (Excel) | POST vehicles, fuel, maintenances, fleet |

#### Arquivos e notificações
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/files` | Upload e download | POST upload, GET `/:id/download`, signed-urls |
| `/api/notifications` | Notificações in-app | Listar, marcar lida |
| `/api/subscriptions` | Assinaturas (notificações) | — |
| `/api/governance` | Governança e auditoria | — |

#### Integrações e outros
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/integrations` | Integrações de formulários | — |
| `/api/integrations/oauth` | OAuth de integrações | — |
| `/api/slack-org` | Slack (DM, notificações) | status, connect, disconnect, sync-users, test-dm |
| `/api/jotform` | Migração JotForm | — |
| `/api/v2` | Tabela V2 (compartilhada) | Rotas genéricas de tabelas |
| `/api/home` | Contato/feedback da home | — |

Detalhes de cada rota em `backend/src/routes/`. Muitas rotas JapFleet usam `requirePermission('vehicle.*')` e middleware `impersonationReadOnly` (bloqueia escrita em modo “visualizar como”).

### Segurança (backend)
- **JWT** obrigatório na maioria das rotas (exceto públicas: login, driver location, webhook tracker).
- **Google OAuth:** validação de ID token e domínio permitido (`ALLOWED_DOMAINS`).
- **CORS** configurado por ambiente (lista de origens em dev/prod).
- **Rate limiting** ativo em `/api/`; limite mais restritivo em `/api/public/`.
- **Helmet** para headers de segurança (COOP/COEP desabilitados para compatibilidade com Google OAuth).
- **Trust proxy** habilitado (1) para uso atrás de Railway/load balancer.

### Execução local do backend
```bash
cd backend
npm install
npm run dev
```
Sobe em `http://localhost:3001`.

### Scripts úteis (backend)
```bash
cd backend
npm run dev              # Desenvolvimento
npm run build            # Build produção
npx prisma generate      # Gera Prisma Client
npm run db:generate-sql  # Gera SQL de migração (PowerShell)
npx prisma studio        # UI para dados
```

---

## 8. Banco de dados

- **ORM:** Prisma
- **Banco:** PostgreSQL (Supabase)
- **Variável:** `DATABASE_URL` (e `DIRECT_URL` quando aplicável)
- **Schema:** Fonte de verdade em `backend/prisma/schema.prisma`
- **Índices:** Scripts em `backend/apply-indexes*.sql` e documentados em `backend/INDICE_APLICACAO.md`
- **Migrations:** Aplicadas manualmente via Supabase SQL Editor (conexão direta bloqueada pelo firewall em muitos ambientes)

### Regra: um banco por dev
Cada desenvolvedor deve ter seu próprio projeto Supabase. Configure no `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:[SENHA]@db.[PROJECT_REF].supabase.co:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[SENHA]@db.[PROJECT_REF].supabase.co:5432/postgres"
```

### Fluxo de migration
1. Alterar `backend/prisma/schema.prisma`
2. Gerar SQL: `npm run db:generate-sql` (PowerShell)
3. Copiar SQL e executar no Supabase SQL Editor
4. Aplicar índices se necessário

---

## 9. Design system

A interface segue o **design system JAPHub** (identidade grayscale, profissional). A biblioteca oficial é **`@japhub/ui`** (`packages/ui`).

- **Cores base:** `japhub-black`, `japhub-gray-dark`, `japhub-gray-medium`, `japhub-gray-light`, `japhub-white`
- **Acentos (feedback):** success, error, info — escalas 50–900
- **Componentes:** Button, Card, Modal, Sidebar, Topbar, Table, Form controls, Skeleton, EmptyState, etc.
- **Preset Tailwind** para cores, tipografia, sombras e animações

Todos os apps devem usar `@japhub/ui` para consistência. Guia completo no repositório: `DESIGN_SYSTEM.md` e `packages/ui/README.md`.

---

## 10. JAPLog / JapFleet em detalhe

### Acesso
- **URL (modo unificado):** http://localhost:5175/japfleet
- **URL direta (dev):** http://localhost:5178
- **Base path:** `/japfleet/` (Vite) para funcionar atrás do proxy na porta 5175.

### Rotas do frontend
| Rota | Descrição |
|------|------------|
| `/japfleet` | Resumo — KPIs, alertas, mini-mapa, gráficos |
| `/japfleet/fleet` | Frota — Cadastro de veículos, grid, filtros |
| `/japfleet/maintenance` | Manutenções |
| `/japfleet/preventive` | Alertas preventivos |
| `/japfleet/fuel` | Combustível |
| `/japfleet/map` | Mapa — Mapbox, toolbar (busca, filtros, enviar localização) |
| `/japfleet/checklist` | Checklist — Inspeção digital |
| `/japfleet/checklist/:id` | Detalhe da inspeção |
| `/japfleet/routes` | Rotas e entregas |
| `/japfleet/tyres` | Pneus |
| `/japfleet/reports` | Relatórios |
| `/japfleet/fuel-audit` | Auditoria de combustível |
| `/japfleet/permissions` | Permissões por usuário |

Rotas públicas (sem login): `/enviar-localizacao`, `/rotas/publica/:token`.

### Estrutura principal (japfleet)
```
japfleet/
  src/
    App.tsx                 # Rotas e layout
    pages/                   # Resumo, Frota, Mapa, Checklist, etc.
    components/
      layout/                # JapLogLayout, ModuleSidebar, Topbar, SloganFooter
      map/                   # MapView, MapToolbar, MapVehicleCard
      fleet/                 # FleetGrid, FleetVehicleCard, FleetKpiCards
      resumo/                # KPIs, alertas, mini-mapa, gráficos
      vehicles/              # VehicleList, VehicleForm, MaintenanceForm, etc.
      routes/                # RouteForm, RouteMapView, etc.
      tyres/                 # Pneus
      reports/               # Relatórios
      ui/                    # Card, Button, LoadingView, etc.
    hooks/                   # useVehiclesCache, useVehiclePermissions, useModuleSidebar
    context/                 # PermissionContext
    services/                # vehicleApi.ts
    types/                   # vehicle.ts
  vite.config.ts             # base: '/japfleet/', port: 5178, proxy /api
```

### Permissões JapFleet
Acesso controlado por flags por usuário (ex.: `canViewFleet`, `canAccessMap`, `canAccessChecklist`). Definições no backend (`vehicle.*`); frontend usa `useVehiclePermissions` e `ProtectedRoute`. Admin pode usar “Visualizar como” (somente leitura nas rotas de frota).

---

## 11. Deploy e produção

### Variáveis essenciais (backend/.env)
```env
DATABASE_URL=postgresql://postgres:SENHA@db.PROJECT.supabase.co:6543/postgres?pgbouncer=true
PORT=3001
NODE_ENV=production
JWT_SECRET=<GERAR_SEGREDO_FORTE>
GOOGLE_CLIENT_ID=<SEU_CLIENT_ID>
ALLOWED_DOMAINS=japura.com.br
CORS_ORIGINS=https://auth...,https://dashboard...,https://forms...,https://finance...,https://admin...
```

Frontends (Vite/CRA): defina `VITE_API_BASE_URL` e URLs de auth conforme cada app (`env.example`).

### Build
```bash
npm run build:all
# ou
.\install-build-all.ps1
```

Ordem sugerida: shared → backend → sistema_admin → dashboard-app → submission-app → auth-app → japfinance-app → japfleet.

### Ordem de start (produção)
1) Backend (3001)  
2) Auth-App  
3) Dashboard-App (5173)  
4) Submission-App (5174)  
5) JAPFinance (5176)  
6) JapFleet (5178) se aplicável  
7) Sistema Admin (3000)  

### Checks pós-deploy
- API health: `GET /api/health` (3001) → 200
- Login via Auth funciona
- Dashboard: criar/listar/publicar formulário
- Submission: envia formulário publicado
- JAPFinance: abre após login
- JAPLog: resumo, mapa, checklist acessíveis
- Sistema Admin: lista/edita usuários

### Segurança em produção
- HTTPS habilitado no proxy/infra
- CORS com domínios de produção somente
- Secrets fortes e não commitados
- Rate limiting ativo

### Rollback rápido
Manter última imagem/build versionada; restaurar env anterior e reiniciar serviços.

---

## 12. Tecnologias

**Frontend:** React 18, TypeScript, Vite (ou CRA no sistema_admin), Tailwind CSS, React Router DOM, design system @japhub/ui.

**Backend:** Node.js, Express, TypeScript, JWT + Google OAuth, Prisma, PostgreSQL (Supabase).

**Infra/local:** Proxy Express (5175) para desenvolvimento unificado; em produção: Vercel, Railway e similares por app.

---

## 13. Estrutura de pastas

```
JAPHub/
  auth-app/           # Login e seletor
  dashboard-app/      # JAPForm interno
  submission-app/     # JAPForm público
  japfinance-app/     # JAPFinance/JAPPay
  japfleet/           # JAPLog — frota, mapa, checklist, rotas, pneus
  sistema_admin/      # Admin usuários/sistema
  backend/            # API REST (Express, Prisma)
  shared/             # @japhub/shared (config, utils, tipos)
  packages/
    ui/               # @japhub/ui (design system)
  docs/               # Documentação
  proxy-server.js     # Proxy local (5175)
  start-unified.ps1
  start-all-with-auth.ps1
  install-build-all.ps1
  package.json        # Scripts raiz (dev:all, build:all, etc.)
```

---

## 14. Contribuição

1. Crie uma branch: `git checkout -b feature/minha-feature`
2. Teste localmente: `.\start-unified.ps1` ou `npm run dev:all`
3. Commit: `git commit -m "feat: descrição"`
4. Push e abra PR: `git push origin feature/minha-feature`

**Convenções de branch:** `feature/`, `bugfix/`, `hotfix/`  
**Convenções de commit:** `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`

---

**Desenvolvido pela Equipe Japurá Pneus**
