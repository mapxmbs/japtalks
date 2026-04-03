# Pasta `prisma/migrations`

## Situação atual

- Existem arquivos **`.sql` soltos** aqui (legado), além de documentação em `prisma/*.md` e scripts em `prisma/_archive/`.
- O **Prisma Migrate** espera subpastas nomeadas com timestamp, cada uma com `migration.sql` (ex.: `20250301120000_exemplo/migration.sql`).
- **JapStation — convites ao módulo:** as rotas `/api/japstation/team/access*` usam **`AppAccess`** e **`User`** já presentes no schema; não acrescentam tabelas novas. Ver [`../JAPSTATION_MIGRATION.md`](../JAPSTATION_MIGRATION.md).

## O que fazer ao desenvolver

1. Preferir **`npx prisma migrate dev --name sua_alteracao`** para gerar migrações oficiais a partir do `schema.prisma`.
2. Manter **`DIRECT_URL`** apontando para conexão **direta** ao Postgres (não pooler), para o comando de migrate funcionar de forma confiável.
3. Antes de deploy, rodar **`npx prisma migrate status`** e **`npx prisma validate`**.

Os `.sql` antigos desta pasta podem ser referência histórica; alinhar com o time se ainda precisam ser aplicados manualmente em algum ambiente.

**JapReceive / GoTo:** script versionado em [`../sql/jap_receive_goto_call_events.sql`](../sql/jap_receive_goto_call_events.sql) para criar `public.jap_receive_goto_call_events` quando o banco ainda não tiver a tabela.

**JapDaily / Organizer (quadros, delegações, checklist por item):** script idempotente em [`../sql/japdaily_organizer_bootstrap_safe.sql`](../sql/japdaily_organizer_bootstrap_safe.sql). Aplica só enums/tabelas `organizer_*` e colunas faltantes em `organizer_boards`. Comando: `npm run db:japdaily-organizer-bootstrap` na pasta `backend` (usa `DATABASE_URL` do `.env`).

## Migração falha ou histórico só no banco

Se `npx prisma migrate status` listar uma migração como **failed** ou referir um nome que **não existe** neste repositório:

1. Corrigir o SQL à mão no banco (staging) com o time.
2. Marcar o estado na tabela `_prisma_migrations` com os comandos oficiais, por exemplo:
   - `npx prisma migrate resolve --rolled-back "NOME_DA_MIGRACAO"`
   - ou `npx prisma migrate resolve --applied "NOME_DA_MIGRACAO"` após aplicar o patch manualmente.

Ver: [Troubleshooting development](https://www.prisma.io/docs/orm/prisma-migrate/workflows/troubleshooting-development).

## Baseline em base já existente (sem apagar dados)

Quando o schema já reflete a produção mas não há pastas de migrate versionadas, o time pode usar **`prisma db pull`** + **`prisma migrate diff`** para gerar um script único de baseline e depois `migrate resolve` — **sempre** em ambiente de teste primeiro.
