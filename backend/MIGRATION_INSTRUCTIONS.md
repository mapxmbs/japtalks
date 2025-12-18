# Instruções para Aplicar Migration no Railway

## Problema
A coluna `department_id` está faltando na tabela `payment_requests` no banco de dados de produção, causando erro:
```
The column `payment_requests.department_id` does not exist in the current database.
```

## Solução

### Opção 1: Via Railway CLI (Recomendado)

1. **Instale o Railway CLI** (se ainda não tiver):
```bash
npm install -g @railway/cli
```

2. **Faça login no Railway**:
```bash
railway login
```

3. **Conecte ao projeto**:
```bash
railway link
```

4. **Execute a migration**:
```bash
railway run node backend/apply-department-migration.js
```

### Opção 2: Via Console do Railway

1. Acesse o painel do Railway
2. Vá para o serviço do backend
3. Clique em **Variables** e copie a `DATABASE_URL`
4. No seu terminal local, defina a variável de ambiente:
```bash
# Windows PowerShell
$env:DATABASE_URL="postgresql://..."

# Windows CMD
set DATABASE_URL=postgresql://...

# Linux/Mac
export DATABASE_URL="postgresql://..."
```

5. Execute o script de migration:
```bash
cd backend
node apply-department-migration.js
```

### Opção 3: SQL Direto no PostgreSQL

Se preferir executar diretamente no PostgreSQL:

1. Acesse o banco de dados via Railway Dashboard ou cliente PostgreSQL
2. Execute o conteúdo do arquivo `backend/prisma/add_department_id_column.sql`

## Verificação

Após executar a migration, verifique:

1. A coluna foi criada:
```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'payment_requests'
AND column_name = 'department_id';
```

2. O índice foi criado:
```sql
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'payment_requests' 
AND indexname = 'idx_payment_requests_department_id';
```

3. A constraint de foreign key foi criada:
```sql
SELECT constraint_name 
FROM information_schema.table_constraints 
WHERE table_name = 'payment_requests' 
AND constraint_type = 'FOREIGN KEY'
AND constraint_name = 'payment_requests_department_id_fkey';
```

## Observações

- A migration é **idempotente** (pode ser executada múltiplas vezes sem causar erro)
- A coluna é opcional (nullable) para não quebrar dados existentes
- A foreign key tem `ON DELETE SET NULL` para segurança
- Um índice é criado automaticamente para melhor performance

## Correção adicional aplicada

Além da migration, também foi corrigido o erro do express-rate-limit adicionando:
```javascript
app.set('trust proxy', 1);
```

Isso permite que o Express confie no header `X-Forwarded-For` enviado pelo proxy do Railway.

