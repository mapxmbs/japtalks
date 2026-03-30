# Backend — Visão Geral

**Estado:** Produção | **Atualização:** Março de 2026

---

## Stack

- **Runtime:** Node.js + Express + TypeScript
- **Banco:** Prisma + PostgreSQL (Supabase)
- **Autenticação:** JWT + Google OAuth
- **Segurança:** Helmet, CORS dinâmico, rate limiting, validação de entrada

**Porta padrão:** 3001  
**Health:** `GET /api/health`

---

## Rotas da API (prefixos e principais endpoints)

### Autenticação e usuários
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/auth` | Login, perfil, refresh | POST `/login`, GET `/me`, POST `/refresh`, POST `/logout` |
| `/api/auth/google` | Google OAuth | Rotas de callback e token |
| `/api/users` | CRUD usuários | GET/POST `/`, GET/PUT/DELETE `/:id` |
| `/api/permissions` | Permissões por usuário | GET `/user/:userId/apps`, POST `/batch` |
| `/api/module-permissions` | Permissões por módulo | Definições e atribuições por app |

### Formulários (JAPForm)
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/forms` | CRUD formulários | GET/POST `/`, GET/PUT/DELETE `/:id`, publish/unpublish |
| `/api/submissions` | Submissões | GET/POST `/`, GET/PUT `/:id`, approve/reject, draft, history |
| `/api/public` | Dados públicos para submission | Formulários publicados, setores |
| `/api/dashboard` | Dashboard administrativo | Dados para o app interno |
| `/api/sectors` | Setores | CRUD setores |
| `/api/approvals` | Fluxos de aprovação | Aprovações de formulários |
| `/api/audit` | Auditoria | Log de alterações |

### JapStation
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/japstation` | Projetos de inovação | `/projects`, `/tasks`, `/dashboard`, `/reports`, … |

**Documentação detalhada:** permissões (`japstationAuth`: `requireJapStationAccess`, `requireJapStationElevated`), Prisma `jap_*`, telas de **Configurações** no front (mock) vs API — ver **[`backend/JAPSTATION_BACKEND_MANUAL.md`](../../backend/JAPSTATION_BACKEND_MANUAL.md)** (v3.7+). Acesso ao app: `app_access.appName = japstation`; roles de plataforma `admin` e `head` ignoram essa tabela para entrar no módulo.

### JAPFinance / JAPPay
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/japfinance` | Contas a pagar | Solicitações, pagamentos, agendamento, compliance |
| `/api/cost-centers` | Centros de custo / departamentos | CRUD departamentos e orçamento |

### JapFleet / JAPLog (Frota)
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

### Arquivos e notificações
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/files` | Upload e download | POST upload, GET `/:id/download`, signed-urls |
| `/api/notifications` | Notificações in-app | Listar, marcar lida |
| `/api/subscriptions` | Assinaturas (notificações) | — |
| `/api/governance` | Governança e auditoria | — |

### Integrações e outros
| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| `/api/integrations` | Integrações de formulários | — |
| `/api/integrations/oauth` | OAuth de integrações | — |
| `/api/slack-org` | Slack (DM, notificações) | status, connect, disconnect, sync-users, test-dm |
| `/api/jotform` | Migração JotForm | — |
| `/api/v2` | Tabela V2 (compartilhada) | Rotas genéricas de tabelas |
| `/api/home` | Contato/feedback da home | — |

Detalhes de cada rota em `backend/src/routes/`. Muitas rotas JapFleet usam `requirePermission('vehicle.*')` e middleware `impersonationReadOnly` (bloqueia escrita em modo “visualizar como”).

---

## Segurança (resumo)

- **JWT** obrigatório na maioria das rotas (exceto públicas: login, driver location, webhook tracker).
- **Google OAuth:** validação de ID token e domínio permitido (`ALLOWED_DOMAINS`).
- **CORS** configurado por ambiente (lista de origens em dev/prod).
- **Rate limiting** ativo em `/api/`; limite mais restritivo em `/api/public/`.
- **Helmet** para headers de segurança (COOP/COEP desabilitados para compatibilidade com Google OAuth).
- **Trust proxy** habilitado (1) para uso atrás de Railway/load balancer.

Ver [security.md](./security.md).

---

## Banco de Dados

- **ORM:** Prisma
- **Banco:** PostgreSQL (Supabase)
- **Variável:** `DATABASE_URL` (e `DIRECT_URL` quando aplicável)
- **Migrations:** Aplicadas manualmente via Supabase SQL Editor (conexão direta bloqueada pelo firewall).
- **Schema:** Fonte de verdade em `backend/prisma/schema.prisma`.
- **Índices:** Scripts em `backend/apply-indexes*.sql` e documentados em `backend/INDICE_APLICACAO.md`.

Ver [database.md](./database.md).

---

## Execução local

```bash
cd backend
npm install
npm run dev
```

Sobe em `http://localhost:3001`.

---

## Scripts úteis

```bash
cd backend
npm run dev              # Desenvolvimento
npm run build            # Build produção
npx prisma generate      # Gera Prisma Client
npm run db:generate-sql  # Gera SQL de migração (PowerShell)
npx prisma studio        # UI para dados
```

---

## Referências

- [Segurança](./security.md)
- [Banco de Dados](./database.md)
- [Índices](../../backend/INDICE_APLICACAO.md)
- [Arquitetura](../architecture/overview.md)
