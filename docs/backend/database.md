# Banco de Dados - Padrão Interno

**Estado**: Produção | **Atualização**: Janeiro 2026

---

## Stack

- **PostgreSQL** (Supabase)
- **Prisma ORM** (schema em `backend/prisma/schema.prisma`)
- **Migrations**: Aplicadas manualmente via Supabase SQL Editor

---

## Regra da Empresa: Um Banco por Dev

Cada desenvolvedor deve ter **seu próprio projeto Supabase** para evitar:
- Reset acidental de dados do colega
- Conflitos de migrations em desenvolvimento
- Dados de teste misturados

### Configuração por Desenvolvedor

1. **Crie um projeto Supabase** em https://supabase.com/dashboard
2. **Configure o `.env` do backend** com as credenciais do SEU projeto:

```env
# backend/.env
DATABASE_URL="postgresql://postgres:[SUA_SENHA]@db.[SEU_PROJECT_REF].supabase.co:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[SUA_SENHA]@db.[SEU_PROJECT_REF].supabase.co:5432/postgres"
```

3. **Aplique o schema** no seu banco (ver seção "Migrations" abaixo)

---

## Fontes de Verdade

O JAPHub tem **duas fontes de verdade** para o banco de dados:

| Fonte | Localização | O que contém |
|-------|-------------|--------------|
| **Schema (DDL)** | `backend/prisma/schema.prisma` | Estrutura de tabelas, colunas, relações |
| **Índices** | `backend/apply-indexes*.sql` | Índices de performance (não modelados no Prisma) |

### Schema (Prisma)

O arquivo `backend/prisma/schema.prisma` é a **fonte de verdade** para:
- Tabelas e colunas
- Tipos e constraints
- Relacionamentos (FK)
- Índices básicos (`@@index`)

### Índices de Performance

Índices avançados (partial, expression, trigram) ficam em scripts SQL versionados:
- `backend/apply-indexes.sql` — Dev
- `backend/apply-indexes-concurrent.sql` — **Produção** (sem bloqueio)
- `backend/apply-indexes-jappay-search.sql` — Busca textual (pg_trgm)
- `backend/apply-indexes-jappay-*.sql` — Otimizações específicas do JAPPay

Ver detalhes em: [`backend/INDICE_APLICACAO.md`](../../backend/INDICE_APLICACAO.md)

---

## Migrations (Fluxo Interno)

> **IMPORTANTE**: O firewall da empresa **bloqueia a direct connection** do Prisma.  
> Por isso, aplicamos migrations **manualmente** no Supabase SQL Editor.

### Fluxo Padrão de Migration

```
1. Alterar schema.prisma
       ↓
2. Gerar SQL de migração (script PowerShell)
       ↓
3. Copiar SQL e colar no Supabase SQL Editor
       ↓
4. Executar no banco (dev/staging/prod)
       ↓
5. Aplicar índices (se necessário)
```

### Passo a Passo

#### 1. Altere o Schema

Edite `backend/prisma/schema.prisma` com as mudanças desejadas.

#### 2. Gere o SQL de Migração

```powershell
cd backend
npm run db:generate-sql
# ou diretamente:
.\scripts\generate-migration-sql.ps1
```

O SQL será salvo em: `backend/prisma/sql/migration_YYYYMMDD_HHMMSS.sql`

#### 3. Aplique no Supabase SQL Editor

1. Abra o arquivo SQL gerado
2. Copie o conteúdo
3. Vá em **Supabase Dashboard > SQL Editor**
4. Cole e execute

#### 4. Aplique os Índices (se necessário)

Se a migration criar novas tabelas ou alterar colunas usadas em filtros:

**Dev:**
```sql
-- Cole o conteúdo de backend/apply-indexes.sql
```

**Produção (um por vez!):**
```sql
-- Cole cada comando de backend/apply-indexes-concurrent.sql separadamente
```

#### 5. Atualize o Prisma Client

Após aplicar a migration no banco:

```bash
cd backend
npx prisma generate
```

---

## Comandos Úteis

```bash
cd backend

# Gerar Prisma Client (após mudanças no schema)
npx prisma generate

# Gerar SQL de migração (baseado no schema)
npm run db:generate-sql

# Abrir Prisma Studio (visualizar dados)
npx prisma studio

# Seed (dados iniciais)
npm run db:seed
```

---

## Variáveis de Ambiente

```env
# Pooler (para queries - mais eficiente)
DATABASE_URL="postgresql://postgres:SENHA@db.PROJECT_REF.supabase.co:6543/postgres?pgbouncer=true"

# Direct (para migrations - BLOQUEADO pelo firewall!)
DIRECT_URL="postgresql://postgres:SENHA@db.PROJECT_REF.supabase.co:5432/postgres"
```

> **Nota**: Como o `DIRECT_URL` é bloqueado, não usamos `prisma migrate dev`. Em vez disso, geramos SQL e aplicamos manualmente.

---

## Verificar Schema Atual

Para ver as tabelas/índices no banco:

```sql
-- Listar tabelas
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' ORDER BY table_name;

-- Listar índices
SELECT tablename, indexname, indexdef 
FROM pg_indexes WHERE schemaname = 'public' 
ORDER BY tablename, indexname;
```

---

## Troubleshooting

### "Can't reach database server"

- Firewall bloqueando `DIRECT_URL` → Use o fluxo manual (SQL Editor)
- Pooler não está rodando → Verifique se usou porta 6543

### "Prisma Client out of sync"

```bash
cd backend
npx prisma generate
```

### "Migration não aplicou"

1. Verifique se o SQL foi executado sem erros no SQL Editor
2. Rode `npx prisma generate` para atualizar o client
3. Reinicie o backend

---

## Referências

- [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) — Schema fonte de verdade
- [`backend/INDICE_APLICACAO.md`](../../backend/INDICE_APLICACAO.md) — Documentação de índices
- [`backend/scripts/generate-migration-sql.ps1`](../../backend/scripts/generate-migration-sql.ps1) — Script gerador de SQL