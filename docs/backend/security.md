# 🔐 Segurança - Backend (Resumo)

Estado: Dev + Produção | Última atualização: Jan/2025

---

## Autenticação
- JWT (access/refresh).
- Google OAuth (validação de domínio permitido).
- Tokens checados em rotas protegidas.

## Proteções
- Helmet (security headers).
- CORS por ambiente (dev/prod).
- Rate limiting em login e API.
- HTTPS obrigatório em produção (forçar redirect no proxy/infra).

## Validação
- Validação de payloads (ex.: Zod) e permissões por rota.
- Sanitização de entrada.

## Variáveis sensíveis (backend/.env)
- `JWT_SECRET` (e `REFRESH_SECRET` se usado).
- `GOOGLE_CLIENT_ID`
- `ALLOWED_DOMAINS`
- `DATABASE_URL`
- Ajustar origens CORS e URLs front em produção.

## Logs e auditoria
- Log de requisições/erros.
- Registrar eventos de autenticação (login, refresh, logout).

## Testes rápidos
- `GET /api/health` (sem auth) → 200.
- Login → recebe access/refresh.
- Refresh → retorna novo access.
- CORS: origem esperada funciona; origem não permitida bloqueia.
- Rate limit: múltiplas tentativas de login incorreto resultam em 429.

## Referências
- Visão geral backend: `backend/overview.md`
- Deploy/produção: `deployment/producao.md`
