# ✅ Checklist de Validação - Solução "Sem Categoria"

Use este checklist para validar a solução (soft delete + `activeOnly` + fallback categoria) após aplicar a migração em um ambiente novo ou em regressão. Detalhes técnicos em `SOLUCAO_SEM_CATEGORIA.md`.

## 📋 Antes de Testar

- [ ] Migração SQL aplicada no banco de dados
- [ ] Verificado que coluna `is_active` existe em `expense_items`
- [ ] Backend reiniciado (para carregar novo schema Prisma)

## 🧪 Testes Essenciais

### 1. Criação de Solicitação de Pagamento

**Objetivo:** Verificar que apenas itens da última planilha aparecem

- [ ] Acessar **Japfinance → Criar Solicitação**
- [ ] Selecionar Departamento
- [ ] Selecionar Centro de Custo
- [ ] No campo **Item**, verificar que:
  - ✅ Aparecem apenas itens da última planilha importada
  - ✅ Não aparecem itens de planilhas antigas (se houver)
  - ✅ Autocomplete funciona normalmente

### 2. Reimportação de Planilha

**Objetivo:** Verificar que itens antigos não são deletados

**Antes de reimportar:**
- [ ] Consultar banco: `SELECT COUNT(*) FROM expense_items WHERE cost_center_id = '<id>' AND is_active = true;`
- [ ] Anotar: _____ itens ativos

**Reimportar planilha:**
- [ ] Acessar **Sistema Admin → Centros de Custo**
- [ ] Selecionar um centro de custo
- [ ] Fazer upload de nova planilha (pode ser a mesma)
- [ ] Confirmar importação

**Depois de reimportar:**
- [ ] Consultar banco: `SELECT COUNT(*) FROM expense_items WHERE cost_center_id = '<id>';`
  - ✅ Total de itens = itens antes + novos (se houver)
  - ✅ Itens antigos continuam existindo (não foram deletados)
- [ ] Consultar: `SELECT COUNT(*) FROM expense_items WHERE cost_center_id = '<id>' AND is_active = true;`
  - ✅ Itens ativos = apenas os da nova planilha

### 3. Solicitações Antigas (Histórico)

**Objetivo:** Verificar que não aparecem mais "N/A" ou "Sem categoria"

- [ ] Acessar **Japfinance → Centros de Custo**
- [ ] Clicar em um centro de custo
- [ ] Na aba **Gastos (Pipeline)**, verificar:

**Tabela de Solicitações:**
- [ ] Coluna "Categoria" NÃO exibe "N/A"
- [ ] Todas as categorias aparecem corretamente
- [ ] Solicitações antigas (criadas antes da reimportação) mostram categoria

**Top 10 Categorias:**
- [ ] NÃO aparece "Sem categoria" (ou aparece só se realmente não tiver categoria no banco)
- [ ] Categorias estão corretas

### 4. Edição de Solicitação Antiga

**Objetivo:** Verificar que edição funciona mesmo com item inativo

- [ ] Acessar uma solicitação antiga (criada antes de reimportar planilha)
- [ ] Clicar em **Editar**
- [ ] Verificar que:
  - ✅ Campo "Item" mostra o item original (mesmo inativo)
  - ✅ É possível alterar para outro item (ativos)
  - ✅ Salvar funciona normalmente

### 5. Sistema Admin (Gestão de Itens)

**Objetivo:** Verificar que admin continua vendo todos os itens

- [ ] Acessar **Sistema Admin → Centros de Custo**
- [ ] Selecionar um centro de custo
- [ ] Na seção de itens, verificar:
  - ✅ Lista TODOS os itens (ativos + inativos)
  - ✅ Quantidade total = itens no banco
  - ✅ Não há filtro `activeOnly` aplicado

### 6. Performance

**Objetivo:** Verificar que índices estão funcionando

- [ ] Executar query no banco:
```sql
EXPLAIN ANALYZE 
SELECT * FROM expense_items 
WHERE cost_center_id = '<algum_id>' AND is_active = true;
```
- [ ] Verificar que usa índice `expense_items_cost_center_id_is_active_idx`
- [ ] Query deve ser rápida (< 10ms para centros com centenas de itens)

## 🔍 Validações no Banco de Dados

### Verificar estrutura

```sql
-- Ver coluna is_active
\d expense_items

-- Ver índices
\di expense_items*
```

**Esperado:**
- ✅ Coluna `is_active` tipo `boolean`, default `true`
- ✅ Índice `expense_items_is_active_idx`
- ✅ Índice `expense_items_cost_center_id_is_active_idx`

### Verificar dados

```sql
-- Contar itens por status
SELECT 
  is_active,
  COUNT(*) as total
FROM expense_items
GROUP BY is_active;

-- Ver itens inativos (antigas planilhas)
SELECT 
  ei.item,
  ei.code,
  ei.category,
  ei.is_active,
  cc.code as centro_custo
FROM expense_items ei
JOIN cost_centers cc ON cc.id = ei.cost_center_id
WHERE ei.is_active = false
LIMIT 10;

-- Verificar solicitações que perderam vínculo (não deve haver mais)
SELECT COUNT(*) 
FROM payment_requests 
WHERE item_id IS NULL 
  AND item IS NOT NULL
  AND is_batch_request = false;
```

## ⚠️ Problemas Comuns e Soluções

### "Nenhum item aparece ao criar solicitação"

**Causa:** Planilha não foi importada ou todos os itens estão inativos  
**Solução:** Importar/reimportar planilha de itens

### "Ainda aparece N/A na categoria"

**Causa:** Solicitação muito antiga sem `item_category` preenchido  
**Solução:** Normal para solicitações anteriores ao campo `item_category`. Verificar se novas não têm esse problema.

### "Sistema Admin não mostra itens"

**Causa:** Possível erro no endpoint ou banco  
**Solução:** Verificar logs do backend e query sem filtro `activeOnly`

## ✅ Critérios de Sucesso

Considere a implementação **bem-sucedida** se:

1. ✅ Criar solicitação mostra apenas itens da última planilha
2. ✅ Reimportar planilha não deleta itens antigos
3. ✅ Solicitações antigas não mostram "N/A" na categoria
4. ✅ Top 10 Categorias não mostra "Sem categoria" incorretamente
5. ✅ Sistema Admin continua funcionando normalmente
6. ✅ Performance não degradou (queries rápidas)

## 📞 Em Caso de Problemas

Se algo não funcionar:

1. Verificar logs do backend: `backend/logs/` ou console
2. Verificar console do navegador (F12)
3. Consultar banco de dados para confirmar estrutura
4. Revisar arquivo `SOLUCAO_SEM_CATEGORIA.md` para detalhes técnicos
5. Rollback: instruções em `backend/APLICAR_MIGRACAO_IS_ACTIVE.md`
