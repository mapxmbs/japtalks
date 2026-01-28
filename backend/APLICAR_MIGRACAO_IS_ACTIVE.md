# Aplicar Migração: is_active em expense_items

## ✅ O que foi implementado

Esta migração adiciona soft-delete aos itens de despesa (`expense_items`), resolvendo o problema de solicitações antigas ficarem com "N/A / Sem categoria" quando uma planilha é reimportada.

### Mudanças realizadas:

1. **Banco de dados (schema.prisma + SQL)**
   - Adicionado campo `is_active` em `expense_items` (padrão: `true`)
   - Criados índices para otimizar queries

2. **Backend (expenseItemService.ts)**
   - `listItems()`: aceita parâmetro `activeOnly` para filtrar apenas itens ativos
   - `saveItemsFromSpreadsheet()`: implementa soft-delete (marca inativos e reativa/cria)

3. **API (costCenters.ts)**
   - `/api/cost-centers/expense-items`: aceita query param `activeOnly=true`

4. **Frontend (Japfinance)**
   - Criação de solicitações usa `activeOnly=true` (mostra apenas última planilha)
   - Analytics usa fallback `itemCategory` quando `expenseItem` é null

## 🔧 Como aplicar a migração SQL

### Opção 1: Via pgAdmin ou outro cliente PostgreSQL

1. Abra o pgAdmin ou seu cliente PostgreSQL preferido
2. Conecte ao banco de dados `japhub`
3. Abra o arquivo `backend/prisma/migrations/add_is_active_to_expense_items.sql`
4. Execute o SQL completo

### Opção 2: Via linha de comando (se psql estiver configurado)

```bash
# No diretório backend
psql -U postgres -d japhub -f prisma/migrations/add_is_active_to_expense_items.sql
```

### Opção 3: Via Docker (se o PostgreSQL estiver em container)

```bash
docker exec -i <nome_container_postgres> psql -U postgres -d japhub < backend/prisma/migrations/add_is_active_to_expense_items.sql
```

## ✅ Verificar se a migração foi aplicada

Execute no PostgreSQL:

```sql
-- Verificar se a coluna foi adicionada
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'expense_items' AND column_name = 'is_active';

-- Verificar se os índices foram criados
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'expense_items' AND indexname LIKE '%is_active%';
```

Deve retornar:
- Coluna `is_active` com tipo `boolean` e default `true`
- 2 índices: `expense_items_is_active_idx` e `expense_items_cost_center_id_is_active_idx`

## 🚀 Após aplicar a migração

1. **Reinicie o backend** para carregar o novo schema do Prisma
2. **Teste a criação de solicitação** - deve mostrar apenas itens da última planilha
3. **Teste reimportar uma planilha** - itens antigos devem ficar inativos (não mais deletados)
4. **Verifique solicitações antigas** - não devem mais mostrar "N/A" na categoria

## 🔍 Comportamento esperado

### Antes da migração:
- Reimportar planilha → deleta itens → `item_id` vira `NULL` → "N/A / Sem categoria"

### Depois da migração:
- Reimportar planilha → marca itens como `is_active=false` → vínculos preservados
- Criação de solicitação → vê apenas `is_active=true` (última planilha)
- Histórico/analytics → usa fallback `itemCategory` quando `expenseItem` é null
- Sistema Admin → continua vendo todos os itens (sem filtro `activeOnly`)

## 📝 Rollback (se necessário)

Se precisar reverter:

```sql
-- Remover coluna is_active
ALTER TABLE expense_items DROP COLUMN IF EXISTS is_active;

-- Remover índices
DROP INDEX IF EXISTS expense_items_is_active_idx;
DROP INDEX IF EXISTS expense_items_cost_center_id_is_active_idx;
```

E desfazer as mudanças de código via git:
```bash
git checkout HEAD -- backend/src/services/japfinance/expenseItemService.ts
git checkout HEAD -- backend/src/routes/costCenters.ts
git checkout HEAD -- japfinance-app/src/
```
