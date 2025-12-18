# Changelog - 18 de Dezembro de 2025

## ✅ Correções Implementadas

### 1. **Sistema de Permissões Admin**
- **Problema**: Operador `??` (nullish coalescing) não funcionava com valores booleanos `false`
- **Solução**: Alterado para verificar `isAdmin` PRIMEIRO usando operador `||` (OR lógico)
- **Arquivos**: 
  - `backend/src/routes/modulePermissions.ts`
  - `backend/src/services/modulePermissionService.ts`
- **Commit**: `593ca5d5`

### 2. **Campo canViewAllRequests**
- **Problema**: Campo faltando no schema de validação Zod, resultando em valores sempre salvos como `false`
- **Solução**: 
  - Adicionado `canViewAllRequests: z.boolean().optional()` no schema
  - Adicionado campo no `upsertModulePermission`
  - Removido cast desnecessário `(data as any)`
- **Arquivos**: 
  - `backend/src/routes/modulePermissions.ts`
  - `backend/src/services/modulePermissionService.ts`
- **Commits**: `03923524`, `203ee26e`

### 3. **Logs de Debug**
- **Adicionado**: Logs detalhados para rastreamento de permissões
- **Locais**: Backend (user info, role, permissions do banco, valores calculados)
- **Commit**: `89100fb8`

---

## 📋 Funcionalidades Existentes Documentadas

### **Exclusão de Centro de Custo**
**Localização**: Sistema Admin → Departamentos → Gerenciar Centros de Custo

**Backend**:
- **Endpoint**: `DELETE /api/cost-centers/cost-centers/:id`
- **Arquivo**: `backend/src/routes/costCenters.ts`
- **Restrição**: Só permite exclusão se não houver solicitações de pagamento vinculadas

**Frontend**:
- **Arquivo**: `sistema_admin/src/pages/CostCenters.tsx`
- **Função**: `handleDelete` (linhas 133-154)
- **Interface**: Botão com ícone `Trash2` ao lado do botão de editar
- **Confirmação**: Modal de confirmação antes da exclusão

---

## 🐛 Problemas Identificados (Pendentes)

### **Itens de Despesa Não Aparecem no JAPPay**
- **Causa**: Itens estão no formato antigo (`metadata.items`) ao invés da tabela `expense_items`
- **Soluções Possíveis**:
  1. ✅ **Recomendado**: Re-upload da planilha no Sistema Admin (migra automaticamente)
  2. Adicionar fallback no JAPPay para suportar formato antigo

**Detalhes Técnicos**:
- Sistema Admin tem fallback para `metadata.items` (linhas 119-140 de `CostCenterModal.tsx`)
- JAPPay busca apenas na tabela `expense_items`
- 31 itens do centro de custo "INOVAO" estão em formato antigo

---

## 📊 Resumo de Commits Hoje

1. `bbe6b738` - fix: corrige permissão canCreateRequests para admin
2. `89100fb8` - debug: adiciona logs detalhados para rastrear problema de permissões
3. `593ca5d5` - fix: Corrigir lógica de permissões admin - usar OR ao invés de nullish coalescing
4. `03923524` - fix: Adicionar canViewAllRequests no schema de validação de permissões
5. `203ee26e` - fix: Remover cast desnecessário de canViewAllRequests

---

## 🎯 Próximos Passos Sugeridos

1. **Re-upload de planilhas antigas** - Migrar itens de `metadata.items` para tabela `expense_items`
2. **Testar permissões** - Validar que admin tem acesso completo a todos os módulos
3. **Testar "Ver Todas as Solicitações"** - Validar que a opção persiste após salvar

---

**Data**: 18 de Dezembro de 2025  
**Desenvolvedor**: AI Assistant  
**Usuário**: Japura

