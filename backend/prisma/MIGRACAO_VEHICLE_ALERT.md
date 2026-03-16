# 🗄️ Migração Manual: VehicleAlert

## ⚠️ Problema
A migração automática do Prisma não funciona devido a problemas de conexão com o banco:
```
Error: P1001: Can't reach database server at `db.kvywjgvdkjwluwmnlyzb.supabase.co:5432`
```

## ✅ Solução: Executar SQL Manualmente

### Passo 1: Acessar o Supabase SQL Editor
1. Acesse: https://app.supabase.com
2. Selecione seu projeto
3. No menu lateral, clique em **SQL Editor**

### Passo 2: Executar o SQL
1. Abra o arquivo: `backend/prisma/migration_add_vehicle_alert.sql`
2. **Copie TODO o conteúdo** do arquivo
3. Cole no SQL Editor do Supabase
4. Clique em **Run** (ou pressione `Ctrl+Enter` / `Cmd+Enter`)

### Passo 3: Verificar Resultado
Execute este SQL para verificar se a tabela foi criada:

```sql
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'vehicle_alerts'
ORDER BY ordinal_position;
```

Você deve ver as colunas:
- id (TEXT, NOT NULL)
- alert_type (TEXT, NOT NULL)
- vehicle_id (TEXT, NULLABLE)
- reference_id (TEXT, NULLABLE)
- severity (TEXT, NOT NULL, DEFAULT 'warning')
- title (TEXT, NOT NULL)
- description (TEXT, NOT NULL)
- is_resolved (BOOLEAN, NOT NULL, DEFAULT false)
- resolved_by (TEXT, NULLABLE)
- resolved_at (TIMESTAMP, NULLABLE)
- created_at (TIMESTAMP, NOT NULL)

### Passo 4: Verificar Índices
Execute este SQL para verificar se os índices foram criados:

```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'vehicle_alerts';
```

Você deve ver 4 índices:
- vehicle_alerts_vehicle_id_idx
- vehicle_alerts_alert_type_idx
- vehicle_alerts_is_resolved_idx
- vehicle_alerts_created_at_idx

### Passo 5: Regenerar Prisma Client
Após executar o SQL, regenere o Prisma Client:

```bash
cd backend
npx prisma generate
```

## 📄 Arquivo SQL
O arquivo completo está em: `backend/prisma/migration_add_vehicle_alert.sql`

## ⚠️ Nota Importante
- O SQL usa `CREATE TABLE IF NOT EXISTS` e `CREATE INDEX IF NOT EXISTS` - pode ser executado múltiplas vezes sem problemas
- Ele verifica se as estruturas já existem antes de criar
- Não há risco de duplicar estruturas

## 🔍 Verificação de Foreign Keys
Se quiser verificar as foreign keys:

```sql
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'vehicle_alerts'
AND tc.constraint_type = 'FOREIGN KEY';
```

Você deve ver 2 foreign keys:
- vehicle_id → vehicles(id) ON DELETE CASCADE
- resolved_by → users(id) ON DELETE SET NULL
