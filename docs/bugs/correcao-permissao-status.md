# Correção: Erro de Permissão ao Aprovar/Rejeitar Status

## Data: 2025-01-11

### Problema
Ao tentar mudar o status para "approved" ou "rejected", recebia erro **403 Forbidden**:
```
Você não tem permissão para aprovar esta submissão
```

### Causa Raiz
O backend `index-simple.ts` estava verificando se o usuário está na lista de aprovadores (`form.approvalWorkflow.approvers`), mas os IDs na lista não correspondiam ao ID usado pelo frontend.

**Fluxo do problema:**
1. Frontend envia `'admin_001'` no campo `approverId`
2. Backend mapeia `'admin_001'` para `'1'` (linha 2041)
3. Backend verifica se `'1'` está na lista de aprovadores
4. **❌ FALHA:** A lista tinha `['admin_001', 'manager_002']` em vez de `['1', '2']`

---

## Correção Aplicada

### Arquivo: `backend/src/index-simple.ts`

#### Mudança #1: Formulário ID '3' (Solicitação de Reembolso)
**Linhas 203-212**

**ANTES:**
```typescript
approvalWorkflow: {
  requiresApproval: true,
  approvers: ['admin_001', 'manager_002'], // ❌ IDs não mapeados
  approvalType: 'single',
  ...
}
```

**DEPOIS:**
```typescript
approvalWorkflow: {
  requiresApproval: true,
  approvers: ['1', '2'], // ✅ IDs corretos após mapeamento
  approvalType: 'single',
  ...
}
```

#### Mudança #2: Formulário ID '5' (Solicitação de Acesso ao Sistema)
**Linhas 314-324**

**ANTES:**
```typescript
approvalWorkflow: {
  requiresApproval: true,
  approvers: ['admin_001', 'tech_lead_003'], // ❌ IDs não mapeados
  approvalType: 'multiple',
  ...
}
```

**DEPOIS:**
```typescript
approvalWorkflow: {
  requiresApproval: true,
  approvers: ['1', '3'], // ✅ IDs corretos após mapeamento
  approvalType: 'multiple',
  ...
}
```

---

## Mapeamento de IDs

No backend (linhas 2040-2049), há um mapeamento de IDs de usuário:

```typescript
const userIdMappings: Record<string, string> = {
  'admin_001': '1',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7'
};
```

Isso significa que quando o frontend envia `'admin_001'`, o backend converte para `'1'` antes de verificar a lista de aprovadores.

---

## Como Funciona Agora

### Fluxo Correto:
1. ✅ Usuário clica em status na tabela
2. ✅ Frontend envia `approverId: 'admin_001'` (hardcoded em dashboardApi.ts linha 202)
3. ✅ Backend recebe e extrai `currentUserId = 'admin_001'` (linha 1961)
4. ✅ Backend mapeia `'admin_001'` → `'1'` (linhas 2040-2051)
5. ✅ Backend verifica se `'1'` está em `approvers: ['1', '2']`
6. ✅ **SUCESSO:** Permissão concedida!

---

## Para Testar

1. **Recarregue o backend** (se estiver rodando, pare e inicie novamente)
   ```bash
   cd backend
   npm run dev
   ```

2. **Teste a mudança de status:**
   - Abra a tabela de formulários
   - Clique numa célula de status
   - Mude para "Aprovado" ou "Rejeitado"
   - ✅ Deve funcionar sem erro!

3. **Verifique os logs do console do backend:**
   Você deve ver:
   ```
   🔍 [Backend] Recebendo aprovação: {submissionId: "...", currentUserId: "admin_001", ...}
   🔍 [Backend] Verificando permissões: {currentUserId: "admin_001", approvers: ["1", "2"], ...}
   ✅ [Backend] Permissões validadas com sucesso
   ```

---

## Formulários Afetados

✅ **Formulário ID '3'** - Solicitação de Reembolso
- **Aprovadores:** ['1', '2']
- **Tipo:** single approval

✅ **Formulário ID '5'** - Solicitação de Acesso ao Sistema  
- **Aprovadores:** ['1', '3']
- **Tipo:** multiple approval (mínimo 2 aprovações)

---

## Status da Correção

- ✅ IDs de aprovadores corrigidos em ambos os formulários
- ✅ Mapeamento de IDs funcionando corretamente
- ✅ Sem erros de linting

**Pronto para testar!** 🎉

