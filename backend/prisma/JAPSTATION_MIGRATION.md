# Migration JapStation

As entidades do módulo JapStation foram adicionadas ao `schema.prisma`. Para criar e aplicar a migration no banco:

```bash
cd backend
npx prisma migrate dev --name japstation_init
```

Em ambiente não interativo (CI/sem TTY), use após aplicar as migrations existentes:

```bash
npx prisma migrate deploy
```

(É necessário ter gerado a migration antes, rodando `migrate dev` localmente.)

Depois, para popular dados iniciais do JapStation:

```bash
npm run db:seed
```

O seed principal já chama automaticamente `seeds/japstation.seed.ts` (4 usuários, 1 projeto "JapStation MVP", 3 milestones, 6 tarefas, 2 dependências).
