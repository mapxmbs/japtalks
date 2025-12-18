# 🔧 Correção dos Itens em Produção

## ✅ O que foi corrigido no código:

1. **Backend agora usa valores padrão** quando CATEGORIA ou EMPRESA estão vazios
   - CATEGORIA vazia → "Não especificada"
   - EMPRESA vazia → "JAPURA"

2. **Logs de debug** para rastrear quando valores padrão são usados

## 📋 O que você precisa fazer em PRODUÇÃO:

### Opção 1: Re-upload da planilha (Recomendado)

1. **Atualize o backend em produção:**
   ```bash
   cd /caminho/backend/producao
   git pull origin main
   npm install
   pm2 restart backend  # ou seu método de restart
   ```

2. **Faça re-upload da planilha:**
   - Vá em: **Sistema Admin** → **Departamentos** → **Gerenciar Centros de Custo**
   - Clique no botão **📤 Upload** do centro de custo INOVAO
   - Faça upload da planilha com as colunas:
     - ITEM (obrigatório)
     - CÓDIGO (obrigatório)
     - CATEGORIA (vai ler da planilha!)
     - EMPRESA (usa "JAPURA" se vazio)

3. **Verifique se funcionou:**
   ```sql
   SELECT item, code, category, company 
   FROM expense_items 
   WHERE cost_center_id = '0d2213b5-49c7-4d78-8655-dfc42ac3edcc'
   LIMIT 10;
   ```

---

### Opção 2: SQL para extrair categoria do metadata

Se a sua planilha original tem as categorias mas elas foram salvas no metadata de outra forma, use este SQL para extrair:

```sql
-- Ver se há mais dados no metadata além de items
SELECT 
    code,
    jsonb_object_keys(metadata) as metadata_keys
FROM cost_centers 
WHERE id = '0d2213b5-49c7-4d78-8655-dfc42ac3edcc';

-- Ver estrutura completa do metadata
SELECT jsonb_pretty(metadata) 
FROM cost_centers 
WHERE id = '0d2213b5-49c7-4d78-8655-dfc42ac3edcc';
```

Se encontrar as categorias em outro lugar do metadata, me avise e eu crio um SQL customizado para migrar.

---

### Opção 3: Atualizar manualmente por código de plano de contas

Se não conseguir recuperar as categorias da planilha original, você pode inferir baseado no código do plano de contas:

```sql
-- Atualizar categorias baseadas no código do plano de contas
UPDATE expense_items 
SET 
    category = CASE 
        WHEN code LIKE '3.1.1%' THEN 'Pessoal e Encargos'
        WHEN code LIKE '3.1.2%' THEN 'Serviços de Terceiros'
        WHEN code LIKE '3.1.3%' THEN 'Tecnologia e Software'
        WHEN code LIKE '3.1.4%' THEN 'Material e Suprimentos'
        WHEN code LIKE '3.1.5%' THEN 'Despesas Operacionais'
        WHEN code LIKE '3.1.6%' THEN 'Despesas Administrativas'
        WHEN code LIKE '3.2%' THEN 'Custos Variáveis'
        ELSE 'Outras Despesas'
    END,
    company = 'JAPURA'
WHERE cost_center_id = '0d2213b5-49c7-4d78-8655-dfc42ac3edcc'
  AND category = 'Não especificada';

-- Verificar resultado
SELECT 
    category,
    COUNT(*) as total_itens
FROM expense_items 
WHERE cost_center_id = '0d2213b5-49c7-4d78-8655-dfc42ac3edcc'
GROUP BY category
ORDER BY category;
```

---

## 🎯 Recomendação:

**Use a Opção 1** (re-upload após atualizar backend) para garantir que as categorias sejam lidas diretamente da planilha.

## ✅ Verificação Final:

Depois de corrigir, teste no **JAPPay**:
1. Vá em **Criar Solicitação de Pagamento**
2. Digite algo no campo **ITEM**
3. Os itens devem aparecer com as categorias corretas!

---

## 📊 Status Atual:

- ✅ Código do backend corrigido
- ✅ Commit feito: `b4950774`
- ✅ Push enviado para `origin/main`
- ⏳ Aguardando: Deploy em produção e re-upload da planilha

