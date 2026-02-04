# ✅ Solução: Eliminar "N/A / Sem categoria" em Centros de Custo

**Status:** Solução implementada e em uso. Documento mantido como referência técnica.

## 🎯 Problema Original

No Japfinance, ao acessar **Centros de Custo → Gastos (Pipeline)**, alguns itens apareciam como:
- **"N/A"** na tabela de solicitações (coluna Categoria)
- **"Sem categoria"** no Top 10 Categorias

### Causa Raiz
Quando uma planilha de itens era **reimportada** no sistema, o backend executava:
```typescript
// ❌ Código antigo (deletava tudo)
await prisma.expenseItem.deleteMany({
  where: { costCenterId },
});
```

Como a FK `payment_requests.item_id` está configurada com **`onDelete: SetNull`**, todas as solicitações antigas **perdiam o vínculo** com o item deletado:
- `item_id` → `NULL`
- Frontend: `request.expenseItem?.category || 'N/A'` → exibia **"N/A"**
- Top 10: `COALESCE(ei.category, 'Sem categoria')` → exibia **"Sem categoria"**

---

## ✅ Solução Implementada: Soft Delete

Em vez de **deletar** itens na reimportação, agora **marcamos como inativos** e preservamos o histórico.

### 1. Estrutura do Banco (Schema)

**Adicionado campo `isActive` em `expense_items`:**

```prisma
model ExpenseItem {
  // ... campos existentes
  isActive  Boolean  @default(true) @map("is_active")
  
  @@index([isActive])
  @@index([costCenterId, isActive])
}
```

**Migração SQL:** `backend/prisma/migrations/add_is_active_to_expense_items.sql`

---

### 2. Lógica de Importação (Backend)

**Antes (deleteMany):**
```typescript
// ❌ Deletava tudo → quebrava vínculos
await prisma.expenseItem.deleteMany({ where: { costCenterId } });
```

**Depois (soft delete):**
```typescript
// ✅ Marca como inativos (preserva histórico)
await prisma.expenseItem.updateMany({
  where: { costCenterId },
  data: { isActive: false },
});

// Para cada item da planilha: reativa ou cria
if (existeNoHistorico) {
  await prisma.expenseItem.update({
    where: { id },
    data: { isActive: true, category: novaCategoria },
  });
} else {
  await prisma.expenseItem.create({
    data: { ...itemData, isActive: true },
  });
}
```

**Arquivo:** `backend/src/services/japfinance/expenseItemService.ts`

---

### 3. API de Listagem (Endpoint)

**Endpoint:** `GET /api/cost-centers/expense-items`

**Novo parâmetro opcional:** `activeOnly=true`

```typescript
// SEM activeOnly → retorna TODOS (compat. sistema_admin)
// COM activeOnly=true → retorna APENAS ATIVOS (última planilha)

const filters = {
  costCenterId,
  search,
  limit: 20,
  activeOnly: true, // ← novo parâmetro
};
```

**Arquivo:** `backend/src/routes/costCenters.ts`

---

### 4. Frontend (Criação de Solicitações)

**Telas de criação/edição agora usam `activeOnly=true`:**

```typescript
// PaymentRequestsPage.tsx e EditRequestModal.tsx
const data = await costCentersApi.listExpenseItems({
  costCenterId: costCenter.id,
  search,
  limit: 20,
  activeOnly: true, // ← Mostra apenas última planilha
});
```

**Arquivos:**
- `japfinance-app/src/modules/jappay/pages/PaymentRequestsPage.tsx`
- `japfinance-app/src/components/requests/EditRequestModal.tsx`

---

### 5. Analytics (Top 10 e Tabela)

**Top 10 Categorias** usa fallback `item_category`:

```sql
-- Antes: COALESCE(ei.category, 'Sem categoria')
-- Depois: COALESCE(ei.category, pr.item_category, 'Sem categoria')
```

**Tabela de solicitações** também usa fallback:

```tsx
// Antes: {request.expenseItem?.category || 'N/A'}
// Depois: {request.expenseItem?.category || request.itemCategory || 'Sem categoria'}
```

**Arquivos:**
- `backend/src/services/japfinance/costCenterAnalyticsService.ts`
- `japfinance-app/src/modules/cost-centers/components/CostCenterExpenses.tsx`

---

## 📊 Resultado Final

| Situação | Antes | Depois |
|----------|-------|--------|
| **Reimportar planilha** | Deleta itens → `item_id = NULL` | Marca `isActive=false` → vínculo preservado |
| **Criar solicitação** | Vê todos os itens (ativos + inativos) | Vê apenas `isActive=true` (última planilha) |
| **Solicitação antiga (tabela)** | `expenseItem=null` → **"N/A"** | Usa fallback `itemCategory` → **categoria correta** |
| **Top 10 Categorias** | `ei.category=null` → **"Sem categoria"** | Usa fallback `pr.item_category` → **categoria correta** |
| **Sistema Admin** | Lista todos os itens | Continua listando todos (sem `activeOnly`) |

---

## 🔧 Como Aplicar (ambiente novo)

### 1. Migração SQL

O campo `is_active` em `expense_items` já está no `schema.prisma` e no `prisma/sql/create_full_schema.sql`. Em banco novo, use o schema completo ou aplique a migração conforme **`backend/APLICAR_MIGRACAO_IS_ACTIVE.md`** (se o arquivo de migração específico existir na pasta `prisma/migrations`).

### 2. Reiniciar backend

```bash
cd backend
npm run dev  # ou pm2 restart backend (produção)
```

### 3. Testar

1. ✅ Criar nova solicitação → deve mostrar apenas itens da última planilha
2. ✅ Reimportar planilha → itens antigos ficam inativos (não deletados)
3. ✅ Ver solicitações antigas em Centros de Custo → categoria aparece corretamente (não mais "N/A")
4. ✅ Sistema Admin → continua vendo todos os itens (para gestão)

---

## 🎉 Benefícios

✅ **Histórico preservado**: solicitações antigas mantêm vínculo com seus itens  
✅ **Última planilha visível**: criação vê apenas itens ativos (atual)  
✅ **Compatibilidade**: sistema_admin e outras telas continuam funcionando  
✅ **Performance**: índices em `is_active` otimizam queries  
✅ **Sem "N/A"**: fallback para `itemCategory` garante exibição correta  

---

## 📝 Arquivos Modificados

### Backend
- ✅ `backend/prisma/schema.prisma` - schema atualizado
- ✅ `backend/prisma/migrations/add_is_active_to_expense_items.sql` - migração SQL
- ✅ `backend/src/services/japfinance/expenseItemService.ts` - soft delete
- ✅ `backend/src/routes/costCenters.ts` - suporte a `activeOnly`
- ✅ `backend/src/services/japfinance/costCenterAnalyticsService.ts` - fallback categoria

### Frontend (Japfinance)
- ✅ `japfinance-app/src/services/japFinanceApi.ts` - tipo `activeOnly`
- ✅ `japfinance-app/src/modules/jappay/pages/PaymentRequestsPage.tsx` - usa `activeOnly`
- ✅ `japfinance-app/src/components/requests/EditRequestModal.tsx` - usa `activeOnly`
- ✅ `japfinance-app/src/modules/cost-centers/components/CostCenterExpenses.tsx` - fallback UI
