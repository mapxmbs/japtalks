# 📋 Instruções: Executar SQL Manual no Supabase

## 🎯 Problema
Duas estruturas estão faltando no banco de dados:
1. Coluna `is_batch_request` na tabela `payment_requests`
2. Tabela `payment_request_items`

## ✅ Solução: Executar SQL Manual

### Passo 1: Acessar o Supabase SQL Editor
1. Acesse: https://app.supabase.com
2. Selecione seu projeto
3. No menu lateral, clique em **SQL Editor**

### Passo 2: Executar o SQL
1. Abra o arquivo: `backend/prisma/fix_missing_tables.sql`
2. **Copie TODO o conteúdo** do arquivo
3. Cole no SQL Editor do Supabase
4. Clique em **Run** (ou pressione `Ctrl+Enter` / `Cmd+Enter`)

### Passo 3: Verificar Resultado
O SQL irá mostrar mensagens de sucesso/erro. Você deve ver:
- ✅ Coluna is_batch_request: ✅ OK
- ✅ Tabela payment_request_items: ✅ OK
- ✅ FK payment_request_id: ✅ OK
- ✅ FK item_id: ✅ OK

### Passo 4: Regenerar Prisma Client
Após executar o SQL, regenere o Prisma Client:

```bash
cd backend
npx prisma generate
```

## 📄 Arquivo SQL
O arquivo completo está em: `backend/prisma/fix_missing_tables.sql`

## ⚠️ Nota Importante
- O SQL é **idempotente** - pode ser executado múltiplas vezes sem problemas
- Ele verifica se as estruturas já existem antes de criar
- Não há risco de duplicar estruturas

## 🔍 Verificação Manual (Opcional)
Se quiser verificar manualmente após executar:

```sql
-- Verificar coluna
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'payment_requests'
AND column_name = 'is_batch_request';

-- Verificar tabela
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name = 'payment_request_items';

-- Verificar foreign keys
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints 
WHERE table_name = 'payment_request_items'
AND constraint_type = 'FOREIGN KEY';
```


