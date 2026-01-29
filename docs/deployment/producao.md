# Deploy / Producao (Resumo)

**Estado**: Producao ativa | **Atualizacao**: Janeiro 2026

---

## Variaveis Essenciais (backend/.env)

```env
DATABASE_URL=postgresql://postgres:SENHA@db.PROJECT.supabase.co:6543/postgres?pgbouncer=true
PORT=3001
NODE_ENV=production
JWT_SECRET=<GERAR_SEGREDO_FORTE>
GOOGLE_CLIENT_ID=<SEU_CLIENT_ID>
ALLOWED_DOMAINS=japura.com.br
CORS_ORIGINS=https://auth...,https://dashboard...,https://forms...,https://finance...,https://admin...
```

Frontends (Vite/CRA): defina `VITE_API_URL` e URLs de auth conforme cada app (`env.example`).

---

## Build

```bash
# Tudo de uma vez (ordem correta)
npm run build:all

# Ou via script PowerShell (instala + builda)
.\install-build-all.ps1

# Ordem individual (se necessario):
# 1. cd shared && npm run build
# 2. cd backend && npm run build
# 3. cd sistema_admin && npm run build
# 4. cd dashboard-app && npm run build
# 5. cd submission-app && npm run build
# 6. cd auth-app && npm run build
# 7. cd japfinance-app && npm run build
```

---

## Ordem de start (produção)
1) Backend (3001)  
2) Auth-App (5175)  
3) Dashboard-App (5173)  
4) Submission-App (5174)  
5) JAPFinance (5176)  
6) Sistema Admin (3000)  

---

## Checks pós-deploy
- API health: `GET /api/health` (3001) → 200.
- Login via Auth (5175) funciona.
- Dashboard (5173): criar/listar/publicar formulário.
- Submission (5174): envia formulário publicado.
- JAPFinance (5176): abre após login.
- Sistema Admin (3000): lista/edita usuários.

---

## Segurança
- HTTPS habilitado no proxy/infra.
- CORS com domínios de produção somente.
- Secrets fortes e não commitados.
- Rate limiting ativo.

---

## Rollback rápido
- Manter última imagem/build versionada.
- Restaurar env anterior e reiniciar serviços.

---

## Referências
- Arquitetura: `architecture/overview.md`
- Backend segurança: `backend/security.md`
- Onboarding: `01-getting-started.md`