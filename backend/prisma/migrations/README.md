# Pasta `prisma/migrations`

## Situação atual

- Existem arquivos **`.sql` soltos** aqui (legado), além de documentação em `prisma/*.md` e scripts em `prisma/_archive/`.
- O **Prisma Migrate** espera subpastas nomeadas com timestamp, cada uma com `migration.sql` (ex.: `20250301120000_exemplo/migration.sql`).

## O que fazer ao desenvolver

1. Preferir **`npx prisma migrate dev --name sua_alteracao`** para gerar migrações oficiais a partir do `schema.prisma`.
2. Manter **`DIRECT_URL`** apontando para conexão **direta** ao Postgres (não pooler), para o comando de migrate funcionar de forma confiável.
3. Antes de deploy, rodar **`npx prisma migrate status`** e **`npx prisma validate`**.

Os `.sql` antigos desta pasta podem ser referência histórica; alinhar com o time se ainda precisam ser aplicados manualmente em algum ambiente.
