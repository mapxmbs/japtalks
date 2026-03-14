# Rodar Submission-App com backend conectado

Com o `.env` do backend e da submission-app configurados, você pode usar **dados reais** e **login real**.

## O que já está configurado

- **Backend (`.env`)**: `DATABASE_URL`, Supabase, JWT, Google OAuth, etc.
- **Submission-app (`.env`)**: `VITE_API_BASE_URL=http://localhost:3001/api` e mesmo `VITE_GOOGLE_CLIENT_ID` do backend.

## Passos para usar com o backend

### 1. Subir o backend

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
npm run dev
```

O backend deve ficar em **http://localhost:3001**. Se aparecer erro de migração, use `npx prisma migrate dev` em desenvolvimento.

### 2. Subir a submission-app

```bash
cd submission-app
npm run dev
```

Abre **http://localhost:5174** (ou a porta que o Vite mostrar).

### 3. Comportamento

- **Se o backend estiver no ar e responder**:
  - A tela carrega **formulários e setores do banco** (em vez dos mocks).
  - Você pode **enviar formulários** e eles são salvos no banco.
  - **Login com Google** usa o mesmo Client ID do backend (fluxo via auth-app/backend).

- **Se o backend estiver parado ou der erro**:
  - Depois de ~3,5 s a app usa **dados fictícios** (estados, setores, formulários mock).
  - Continua possível navegar e “enviar” formulários (sem gravar no banco).

### 4. Usar backend via ngrok

Se o backend estiver exposto via ngrok (ex.: `BACKEND_URL` no `.env` do backend), para a submission-app falar com ele:

No **submission-app/.env**:

```env
VITE_API_BASE_URL=https://SEU-SUBDOMINIO.ngrok-free.dev/api
```

Reinicie o `npm run dev` da submission-app após alterar o `.env`.

### 5. CORS

O backend já libera `http://localhost:5174` em desenvolvimento. Se usar outro domínio (ex.: ngrok no frontend), inclua a origem em `CORS_ORIGINS` no `.env` do backend (várias origens separadas por vírgula).

---

Resumo: com as credenciais no `.env`, **subir backend + submission-app** é suficiente para usar dados reais e login; com backend fora do ar, a app continua funcionando com mocks.
