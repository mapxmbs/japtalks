# Instruções para Aplicar Migration do is_batch_request e payment_request_items

## Problema
Duas estruturas estão faltando no banco de dados:

1. A coluna `is_batch_request` está faltando na tabela `payment_requests`, causando erro:
```
The column `payment_requests.is_batch_request` does not exist in the current database.
```

2. A tabela `payment_request_items` não existe, causando erro:
```
The table `public.payment_request_items` does not exist in the current database.
```

## Solução

### Opção 1: Via Script Node.js (Recomendado)

Execute o script de migration:

```bash
cd backend
node apply-batch-request-migration.js
```

O script irá:
1. Verificar se a coluna `is_batch_request` já existe e adicioná-la se necessário
2. Verificar se a tabela `payment_request_items` existe e criá-la se necessário
3. Criar os índices necessários
4. Criar as foreign keys necessárias
5. Verificar se tudo foi criado com sucesso

### Opção 2: Via SQL Direto

Se preferir executar diretamente no PostgreSQL:

1. Acesse o banco de dados via Railway Dashboard, Supabase SQL Editor, ou cliente PostgreSQL
2. Execute o conteúdo completo do arquivo `backend/prisma/add_is_batch_request_column.sql`

O SQL inclui:
- Criação da coluna `is_batch_request`
- Criação da tabela `payment_request_items`
- Criação de índices
- Criação de foreign keys

### Opção 3: Via Railway CLI (Produção)

Se estiver usando Railway:

```bash
railway run node backend/apply-batch-request-migration.js
```

## Verificação

Após executar a migration, verifique:

1. A coluna `is_batch_request` foi criada:
```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'payment_requests'
AND column_name = 'is_batch_request';
```

2. A tabela `payment_request_items` foi criada:
```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name = 'payment_request_items';
```

3. Os índices foram criados:
```sql
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'payment_request_items';
```

4. As foreign keys foram criadas:
```sql
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints 
WHERE table_name = 'payment_request_items'
AND constraint_type = 'FOREIGN KEY';
```

5. O Prisma Client está sincronizado:
```bash
cd backend
npx prisma generate
```

## Nota

Estas estruturas já deveriam estar presentes no banco de dados conforme a migration inicial (`20260102131739_initial_setup`), mas por algum motivo não foram aplicadas. Esta migration corrige esse problema.

