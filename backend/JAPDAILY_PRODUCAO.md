# JapDaily — aplicar migrações no banco de **produção** (branch `japdaily`)

**Erros tipo coluna/tabela inexistente?** Veja o mapa sintoma → migração e o checklist em **`PENDENTE_MIGRACOES_JAPDAILY.md`** (executar quando a conexão ao banco estiver ok).

Objetivo: com `DATABASE_URL` apontando para o Postgres **do projeto Supabase de produção**, deixar o schema alinhado com esta branch **antes** do deploy da API, para Tarefas recorrentes, reuniões (link/anexos/calendário), etc.

## 1. Conferir qual banco você está alterando

- No Supabase: projeto **produção** (nome do projeto / variáveis na Vercel ou `.env` local de deploy).
- **Não** use acidentalmente o projeto de *staging* ou *preview*.

## 2. Conexão para `prisma migrate deploy`

O **pooler** (`…pooler.supabase.com`, modo sessão) costuma dar `MaxClientsInSessionMode`. Para migrações, a equipe Supabase recomenda **conexão direta** ao Postgres:

- Supabase → **Project Settings → Database**
- Em *Connection string*, use o host **`db.<ref>.supabase.co`** (porta **5432**), usuário `postgres`, **não** o host `pooler`.

No terminal (só na sua máquina / CI com segredo):

```bash
cd backend
# Opcional: export só para este comando, com a URL direta de produção:
# export DATABASE_URL="postgresql://postgres.[REF]:[SENHA]@db.[REF].supabase.co:5432/postgres?sslmode=require"

npx prisma migrate deploy
npx prisma migrate status   # deve listar "Database schema is up to date"
```

Se ainda falhar por limite de conexões, tente em horário de menor uso ou use o passo 3.

## 3. Alternativa: SQL Editor (mesmo banco de produção)

No Supabase **produção** → **SQL Editor** → executar **na ordem** os SQL versionados (ou os equivalentes *safe* quando existirem):

| Ordem | Migração / arquivo |
|------|---------------------|
| 1 | `prisma/migrations/20260403140000_organizer_checklist_item_assignments/migration.sql` |
| 2 | `prisma/migrations/20260406120000_japdaily_task_calendar_events/migration.sql` |
| 3 | `prisma/migrations/20260407120000_organizer_recurring_checklist_templates/migration.sql` **ou** `prisma/sql/japdaily_recurring_checklist_templates_safe.sql` (idempotente) |
| 4 | `prisma/migrations/20260408120000_daily_meeting_link_attachments_calendar/migration.sql` |

O arquivo `*_safe.sql` de recorrentes pode ser colado sozinho se a tabela ainda não existir; é idempotente.

## 4. Depois de migrar

- Reiniciar o **backend** em produção (deploy ou restart) para carregar Prisma Client atualizado.
- Testar no app: **Tarefas recorrentes** e **Reuniões** (se usar essas features).

## 5. O que **não** é “só produção”

- O **código** na branch `japdaily` sobe quando você faz deploy dessa branch.
- As **migrações** só mudam o banco cujo `DATABASE_URL` você usou ao rodar `migrate deploy` ou ao colar SQL naquele projeto Supabase. Por isso o passo 1 é obrigatório.
