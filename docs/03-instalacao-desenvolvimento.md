# 🧑‍💻 Instalação do JAPHub para Desenvolvimento (Windows)

Este documento explica como instalar e rodar o **JAPHub** em uma máquina nova para **desenvolvimento local**.

## Visão rápida (o que vai rodar)

| App | Porta | URL |
|---|---:|---|
| Auth (login único) | 5175 | http://localhost:5175 |
| Dashboard | 5173 | http://localhost:5173 |
| Submission | 5174 | http://localhost:5174 |
| JAPFinance | 5176 | http://localhost:5176 |
| Sistema Admin | 3000 | http://localhost:3000 |
| Backend API | 3001 | http://localhost:3001 |

> Comece sempre pelo **Auth App**: http://localhost:5175

---

## Pré-requisitos

- **Windows 10/11**
- **Node.js 18+** (recomendado: **Node 20 LTS**)
  - Verificar: `node --version` e `npm --version`
- **Git**
  - Verificar: `git --version`
- (Opcional) **VS Code** + extensões: ESLint / Prettier / Prisma

---

## 1) Clonar o repositório

No PowerShell:

```powershell
git clone <URL_DO_REPOSITORIO>
cd JapHub-restored
```

---

## 2) Instalar dependências (todas as apps)

Na raiz do repo:

```powershell
npm run install:all
```

Se der erro com dependências “travadas”, tente:

```powershell
npm cache clean --force
npm run install:all
```

---

## 3) Configurar o Supabase (banco de dados recomendado)

> O projeto usa **PostgreSQL no Supabase** e o backend acessa via **Prisma**.

### 3.1 Criar projeto no Supabase

1. Acesse `https://app.supabase.com`
2. **New project**
3. Defina nome, região e a senha do banco (guarde a senha)

### 3.2 Coletar credenciais

No Supabase:

- **Project Settings → API**
  - **Project URL** (vira `SUPABASE_URL`)
  - **anon key** (vira `SUPABASE_ANON_KEY`)
  - **service_role key** (vira `SUPABASE_SERVICE_ROLE_KEY`, **segredo**)
- **Project Settings → Database → Connection string**
  - **Pooler (PgBouncer)** (recomendado para runtime do backend)
  - **Direct connection** (necessário para operações específicas do Prisma)

### 3.3 Pooler vs Direct (o que usar aqui)

- **Pooler (PgBouncer)**: reduz risco de estourar limite de conexões. **Recomendado para `DATABASE_URL`.**
- **Direct connection**: máxima compatibilidade com ferramentas/DDL. **Use em `DIRECT_URL`.**

No nosso padrão:
- `DATABASE_URL` = **Pooler** (porta **6543**, com `pgbouncer=true`)
- `DIRECT_URL` = **Direta** (porta **5432**, com `sslmode=require`)

---

## 4) Configurar variáveis de ambiente (`.env`)

### 4.1 Backend (`backend/.env`)

1. Copie o exemplo:

```powershell
cd backend
copy env.example .env
```

2. Edite `backend/.env` e configure (modelo):

```env
# ===== Supabase / Postgres =====
# Pooler (PgBouncer) - runtime normal do backend (Prisma)
DATABASE_URL="postgresql://postgres:<DB_PASSWORD>@aws-<POOLER_HOST>.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct connection - Prisma para operações que precisam de conexão direta
DIRECT_URL="postgresql://postgres:<DB_PASSWORD>@db.<PROJECT_REF>.supabase.co:5432/postgres?sslmode=require"

SUPABASE_URL="https://<PROJECT_REF>.supabase.co"
SUPABASE_ANON_KEY="<SUPABASE_ANON_KEY>"
SUPABASE_SERVICE_ROLE_KEY="<SUPABASE_SERVICE_ROLE_KEY>"

# ===== App =====
NODE_ENV=development
PORT=3001

# JWT
JWT_SECRET="<GERAR_UM_SECRET_FORTE>"
JWT_REFRESH_SECRET="<GERAR_OUTRO_SECRET_FORTE>"

# Google OAuth (se aplicável)
GOOGLE_CLIENT_ID="<GOOGLE_CLIENT_ID>"
GOOGLE_CLIENT_SECRET="<GOOGLE_CLIENT_SECRET>"
GOOGLE_REDIRECT_URI="http://localhost:3000/auth/callback"
ALLOWED_DOMAINS="japura.com.br,admin.japura.com.br"

# URLs (CORS/redirects)
FRONTEND_URL="http://localhost:3000"
DASHBOARD_APP_URL="http://localhost:5173"
SUBMISSION_APP_URL="http://localhost:5174"
AUTH_APP_URL="http://localhost:5175"
CORS_ORIGINS="http://localhost:3000,http://localhost:5173,http://localhost:5174,http://localhost:5175"
```

> **Nunca** coloque `SUPABASE_SERVICE_ROLE_KEY` em frontends (qualquer variável exposta no browser vira pública).

### 4.2 Frontends (já existe `.env.development` no repo, mas confira)

Normalmente, em dev vocês só precisam apontar URLs:

- `auth-app/.env.development`
- `dashboard-app/.env.development`
- `submission-app/.env.development`
- `sistema_admin/.env.development`
- `japfinance-app/.env` (ou criar via `env.example`)

Valores esperados (referência):
- Backend: `http://localhost:3001`
- Auth: `http://localhost:5175`

---

## 5) Criar estrutura do banco (migrations + seed)

> Execute com o backend configurado (com `DATABASE_URL` e `DIRECT_URL`).

```powershell
cd backend
npm run db:generate
npm run db:migrate
npm run db:seed
```

### (Recomendado) Aplicar índices de performance

No Supabase Dashboard → **SQL Editor**, execute o conteúdo de:
- `backend/apply-indexes.sql`

---

## 6) Compilar o pacote compartilhado (`shared`)

Algumas apps dependem de `@japhub/shared` como pacote local.

```powershell
cd ..\shared
npm install
npm run build
```

---

## 7) Subir tudo em desenvolvimento

### Opção A (recomendada): comando único

Na raiz do repo:

```powershell
cd ..
npm run dev:all
```

> Esse comando chama `start-all-with-auth.ps1` e abre uma janela por serviço.

### Opção B: subir manualmente (uma janela por app)

```powershell
# Backend
cd backend
npm run dev
```

```powershell
# Auth
cd auth-app
npm run dev
```

```powershell
# Dashboard
cd dashboard-app
npm run dev
```

```powershell
# Submission
cd submission-app
npm run dev
```

```powershell
# JAPFinance
cd japfinance-app
npm run dev
```

```powershell
# Sistema Admin
cd sistema_admin
npm start
```

---

## 8) Checks rápidos (definição de “tá rodando”)

### 8.1 Health-check do backend

Abra no navegador:
- `http://localhost:3001/api/health`

### 8.2 Login e navegação

1. Abra `http://localhost:5175`
2. Faça login e valide que você consegue abrir:
   - Dashboard (5173)
   - Submission (5174)
   - JAPFinance (5176)
   - Admin (3000)

---

## 9) Parar tudo

Na raiz do repo:

```powershell
.\stop-all.ps1
```

---

## Troubleshooting (mais comum)

### Porta em uso (EADDRINUSE)

```powershell
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### Prisma não conecta no Supabase

- Confirme `DATABASE_URL` (pooler, 6543, `pgbouncer=true`)
- Confirme `DIRECT_URL` (direta, 5432, `sslmode=require`)
- Confirme que o IP/rede permite acesso e que a senha está correta

### Erro `@japhub/shared` / pacote local

```powershell
cd shared
npm run build
```

