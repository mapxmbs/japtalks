# Visao Geral do Projeto

**Estado**: Producao | **Atualizacao**: Janeiro 2026

---

## Resumo

O JAPHub e uma plataforma modular para operacoes internas com multiplos apps integrados:
- Formularios (Submission/Dashboard)
- Financeiro (JAPFinance/JAPPay)
- Administracao (Sistema Admin)
- Autenticacao centralizada (Auth)

**Stack**: React + TypeScript (Vite/CRA), Tailwind, Node + Express, Prisma + PostgreSQL, JWT + Google OAuth

---

## Modulos e Portas

| App | Porta | Proposito | Publico |
|-----|-------|-----------|---------|
| auth-app | 5175 | Login unico e seletor de modulos | Todos |
| submission-app | 5174 | Preencher formularios | Todos |
| dashboard-app | 5173 | Criar/gerir/aprovar formularios | Aprovadores/Admins |
| japfinance-app | 5176 | Contas a pagar (JAPPay) | Financeiro |
| sistema_admin | 3000 | Gestao de usuarios/sistema | Super Admin |
| backend | 3001 | API REST unificada | - |
| shared | - | Biblioteca compartilhada | - |

---

## URLs Locais

| App | URL |
|-----|-----|
| Login (inicio) | http://localhost:5175 |
| Dashboard | http://localhost:5173 |
| Submission | http://localhost:5174 |
| JAPFinance | http://localhost:5176 |
| Sistema Admin | http://localhost:3000 |
| API Health | http://localhost:3001/api/health |

**Credenciais de teste:**
- Admin: `admin@japura.com.br` / `admin123`
- Usuario: `teste@japura.com.br` / `teste123`

---

## Arquitetura (Modelo JotForm)

Um modulo = um app completo, com perfis diferentes:
- **Auth** centraliza login e distribui tokens para os demais
- **Dashboard** e interno (criacao/gestao/aprovacao)
- **Submission** e publico (preenchimento)
- **Sistema Admin** e super-admin
- **JAPFinance** integra o fluxo financeiro (Contas a Pagar)

### Integracao

```
Auth (5175) --> emite tokens JWT
    |
    v
Frontend apps consomem e respeitam permissoes
    |
    v
Backend (3001) --> API REST + seguranca (JWT, CORS, rate limit)
    |
    v
PostgreSQL (Supabase) --> Prisma ORM
```

---

## Sistema de Permissoes

| Nivel | Acesso |
|-------|--------|
| admin | Acesso total |
| manager | Gerenciamento de formularios e submissoes |
| user | Criacao e visualizacao de submissoes |
| viewer | Apenas visualizacao |

Permissoes granulares por modulo sao controladas via `ModulePermission` no banco.

---

## Funcionalidades Principais

### Formularios
- 18 tipos de campo
- Drag-and-drop builder
- Logica condicional
- Workflows de aprovacao
- Validacao robusta

### JAPFinance/JAPPay
- Solicitacoes de pagamento
- Validacao orcamentaria automatica
- Gestao de centros de custo
- Compliance financeiro
- Programacao de pagamentos

---

## Proximos Passos

1. [01-getting-started.md](./01-getting-started.md) - Setup inicial
2. [architecture/overview.md](./architecture/overview.md) - Diagrama detalhado
3. [backend/database.md](./backend/database.md) - Banco de dados e migrations
4. [deployment/producao.md](./deployment/producao.md) - Deploy
