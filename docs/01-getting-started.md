# Guia de Inicio Rapido

**Estado**: Producao | **Atualizacao**: Janeiro 2026

---

## Visao Geral

Plataforma modular com 6 apps frontend + backend:

| App | Porta | Descricao |
|-----|-------|-----------|
| auth-app | 5175 | Login unico |
| submission-app | 5174 | Formularios publicos |
| dashboard-app | 5173 | Criacao/gestao/aprovacao |
| japfinance-app | 5176 | Contas a Pagar (JAPPay) |
| sistema_admin | 3000 | Admin do sistema |
| backend | 3001 | API REST |

---

## Pre-requisitos

- Node.js 18+
- npm
- Git
- Windows (ambiente atual)

---

## Instalacao

```bash
git clone <url-do-repositorio>
cd JapHub-restored

# Opcao A: Script PowerShell (recomendado)
.\install-build-all.ps1

# Opcao B: Via npm
npm run install:all
```

---

## Execucao

```bash
# Subir TODOS os apps (recomendado)
npm run dev:all

# Ou apenas backend + admin
npm run dev
```

**IMPORTANTE**: `npm run dev` sobe apenas backend + sistema_admin.  
Para subir tudo, use `npm run dev:all`.

---

## Acesso Rapido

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

## Variaveis de Ambiente

Copie `env.example` para `.env` em cada app e no backend.

**Backend (`backend/.env`):**
```env
DATABASE_URL=postgresql://postgres:[SENHA]@db.[PROJECT].supabase.co:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres:[SENHA]@db.[PROJECT].supabase.co:5432/postgres
PORT=3001
NODE_ENV=development
JWT_SECRET=defina-um-segredo
GOOGLE_CLIENT_ID=seu-client-id
ALLOWED_DOMAINS=japura.com.br
```

> **Nota**: Cada dev deve ter seu proprio projeto Supabase. Ver [docs/backend/database.md](./backend/database.md).

---

## Verificacao da Instalacao

1. **Backend rodando:**
   ```bash
   curl http://localhost:3001/api/health
   ```
   Esperado: `{"status":"OK",...}`

2. **Login funciona:** Acesse http://localhost:5175

3. **Dashboard abre:** Acesse http://localhost:5173

---

## Comandos Uteis

```bash
# Instalar e buildar tudo
.\install-build-all.ps1

# Instalar apenas
npm run install:all

# Buildar apenas
npm run build:all

# Subir todos os apps
npm run dev:all

# Subir apenas backend + admin
npm run dev

# Recompilar shared (se mudar)
cd shared && npm run build
```

---

## Banco de Dados

```bash
cd backend

# Gerar client Prisma
npx prisma generate

# Gerar SQL de migracao (para colar no Supabase SQL Editor)
npm run db:generate-sql

# Visualizar dados
npx prisma studio
```

> **IMPORTANTE**: O firewall bloqueia direct connection. Migrations sao aplicadas manualmente via Supabase SQL Editor. Ver [docs/backend/database.md](./backend/database.md).

---

## Solucao de Problemas

### Erro de porta em uso

```bash
# Windows - verificar processo
netstat -ano | findstr :3001

# Matar processo
taskkill /PID <PID> /F
```

### Erro de CORS

- Verifique `FRONTEND_URL` no backend
- Verifique se todos os servicos estao rodando

### Prisma Client desatualizado

```bash
cd backend && npx prisma generate
```

---

## Proximos Passos

1. Leia [02-project-overview.md](./02-project-overview.md) para entender a arquitetura
2. Veja [backend/database.md](./backend/database.md) para entender o fluxo de migrations
3. Consulte [deployment/producao.md](./deployment/producao.md) para deploy
