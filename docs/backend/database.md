# 🗄️ Banco de Dados (Prisma + PostgreSQL)

Estado: Dev + Produção | Última atualização: Jan/2025

---

## Stack
- PostgreSQL
- Prisma ORM (schema em `backend/prisma/schema.prisma`)
- Seeds/migrações via npm scripts

---

## Variáveis de ambiente (backend/.env)
```
DATABASE_URL=postgresql://postgres:senha@localhost:5432/japhub
```
Use credenciais/host/porta conforme seu ambiente (dev/prod).

---

## Migrações e geração
```bash
cd backend
npx prisma generate      # gera client
npx prisma migrate dev   # aplica migrações em dev
npx prisma db push       # sincroniza schema (dev)
npx prisma studio        # UI para inspecionar dados
```

---

## Seeds (se houver)
```bash
cd backend
npx prisma db seed
```
(Ajuste conforme scripts disponíveis no projeto.)

---

## Boas práticas
- Nunca commitar dumps ou credenciais.
- Rodar `prisma migrate` antes de subir mudanças que alteram schema.
- Verificar `DATABASE_URL` correta por ambiente (dev/prod).

---

## Referências
- Visão backend: `backend/overview.md`
- Deploy/produção: `deployment/producao.md`

