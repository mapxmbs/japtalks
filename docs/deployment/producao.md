# 🚀 Deploy / Produção (Resumo)

Estado: Produção ativa | Última atualização: Jan/2025

---

## Variáveis essenciais (backend/.env)
```
DATABASE_URL=postgresql://user:senha@host:5432/japhub
PORT=3001
NODE_ENV=production
JWT_SECRET=defina-um-segredo
GOOGLE_CLIENT_ID=seu-client-id
ALLOWED_DOMAINS=japura.com.br
CORS_ORIGINS=https://auth...,https://dashboard...,https://forms...,https://finance...,https://admin...
```
Frontends (Vite/CRA): defina `VITE_API_URL` e URLs de auth conforme cada app (`env.example`).

---

## Build
```bash
npm run build:all
# ou individual:
# cd backend && npm run build
# cd dashboard-app && npm run build
# cd submission-app && npm run build
# cd auth-app && npm run build
# cd japfinance-app && npm run build
# cd sistema_admin && npm run build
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