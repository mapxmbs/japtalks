# Migration JapStation (Prisma)

## Schema `jap_*` e tabelas core

As entidades do módulo JapStation (`JapProject`, `JapTask`, …) estão no `schema.prisma`. Para criar e aplicar migrations a partir do schema:

```bash
cd backend
npx prisma migrate dev --name japstation_init
```

Em ambiente não interativo (CI / sem TTY), após as migrations existentes estarem versionadas:

```bash
npx prisma migrate deploy
```

(É necessário ter gerado a migration antes, com `migrate dev` localmente.)

## Acesso ao app JapStation (`AppAccess` + `User.role`)

A gestão de **quem entra no módulo** (Configurações → Membros no front) usa as tabelas **já existentes**:

- **`app_access`** — linha com `appName: 'japstation'` e `hasAccess`
- **`users`** — campo **`role`** atualizado no convite com slugs alinhados à matriz organizacional (ver `backend/JAPSTATION_BACKEND_MANUAL.md` §2.5.1)

**Não foi necessária migration nova** para estas rotas: `GET/POST/PATCH/DELETE /api/japstation/team/access*`.

## Seeds

```bash
npm run db:seed
```

O seed principal (`prisma/seed.ts`) inclui utilizadores de teste; um deles (**`maira.dpi@japura.com.br`**) tem acesso a `frontend` e `dashboard` mas **sem** `japstation`, para testar concessão de acesso.

Para dados de demo JapStation (projetos `JAP-DEMO-*`, tarefas, etc.):

```bash
npm run db:seed:japstation
```

(Detalhes no manual backend §3.0.)

## Mais documentação

- Fluxo da pasta `migrations/`: [`migrations/README.md`](./migrations/README.md)
- Manual completo API e permissões: [`../JAPSTATION_BACKEND_MANUAL.md`](../JAPSTATION_BACKEND_MANUAL.md)
