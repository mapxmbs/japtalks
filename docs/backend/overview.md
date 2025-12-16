# 🔧 Backend - Visão Geral

Estado: Dev + Produção | Última atualização: Jan/2025

---

## Stack
- Node.js + Express + TypeScript
- Prisma + PostgreSQL
- JWT + Google OAuth
- Segurança: Helmet, CORS, rate limiting, validação

Porta padrão: **3001**  
Health: `GET /api/health`

---

## Principais rotas (resumo)
- Auth: `/api/auth/*` (login, refresh, perfil)
- Forms: `/api/forms/*` (CRUD, publish/unpublish)
- Submissions: `/api/submissions/*` (CRUD)
- Users/Roles: `/api/users/*`
- Setores/Finance (se aplicável): endpoints específicos

Detalhes de payloads: ver `api-reference/index.md` (resumo) ou código.

---

## Segurança (resumo)
- JWT obrigatório (exceto rotas públicas definidas).
- Google OAuth: validação de ID token e domínio permitido.
- CORS configurado por ambiente (dev/prod).
- Rate limiting ativo; security headers via Helmet.

---

## Banco de dados
- Prisma + PostgreSQL.
- Variável `DATABASE_URL` no backend.
- Migrações/seed: ver `backend/database.md` (abaixo).

---

## Execução local
```bash
cd backend
npm install
npm run dev
```
Sobe em `http://localhost:3001`.

---

## Referências
- Segurança: `backend/security.md`
- Banco/Prisma: `backend/database.md`
- Arquitetura geral: `architecture/overview.md`

