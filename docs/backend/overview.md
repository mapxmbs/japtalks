# Backend - Visao Geral

**Estado**: Producao | **Atualizacao**: Janeiro 2026

---

## Stack

- Node.js + Express + TypeScript
- Prisma + PostgreSQL (Supabase)
- JWT + Google OAuth
- Seguranca: Helmet, CORS, rate limiting, validacao

Porta padrao: **3001**  
Health: `GET /api/health`

---

## Principais Rotas

| Modulo | Prefixo | Descricao |
|--------|---------|-----------|
| Auth | `/api/auth/*` | Login, refresh, perfil |
| Forms | `/api/forms/*` | CRUD formularios, publish/unpublish |
| Submissions | `/api/submissions/*` | CRUD submissoes |
| Users | `/api/users/*` | Gestao de usuarios |
| Setores | `/api/sectors/*` | Gestao de setores |
| JAPFinance | `/api/japfinance/*` | Contas a Pagar (solicitacoes, schedules, compliance) |
| Departments | `/api/departments/*` | Departamentos e centros de custo |

Para detalhes, ver codigo em `backend/src/routes/`.

---

## Segurança (resumo)
- JWT obrigatório (exceto rotas públicas definidas).
- Google OAuth: validação de ID token e domínio permitido.
- CORS configurado por ambiente (dev/prod).
- Rate limiting ativo; security headers via Helmet.

---

## Banco de Dados

- Prisma + PostgreSQL (Supabase)
- Variavel `DATABASE_URL` no backend
- **Migrations**: Aplicadas manualmente via Supabase SQL Editor (firewall bloqueia direct connection)
- **Schema**: Fonte de verdade em `backend/prisma/schema.prisma`
- **Indices**: Scripts em `backend/apply-indexes*.sql`

Ver detalhes completos em [database.md](./database.md).

---

## Execucao Local

```bash
cd backend
npm install
npm run dev
```

Sobe em `http://localhost:3001`.

---

## Scripts Uteis

```bash
cd backend
npm run dev              # Executa em desenvolvimento
npm run build            # Compila para producao
npx prisma generate      # Gera Prisma Client
npm run db:generate-sql  # Gera SQL de migracao
npx prisma studio        # UI para dados
```

---

## Referencias

- [Seguranca](./security.md)
- [Banco de Dados](./database.md)
- [Indices](../../backend/INDICE_APLICACAO.md)
- [Arquitetura](../architecture/overview.md)

