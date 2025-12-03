# Feature: Edição de Status na Tabela com Aprovação Condicional

## 🎯 Implementação

### 1. **Coluna de Status Condicional**

A coluna "Status de Aprovação" agora:
- ✅ **Só aparece** se o formulário requer aprovação
- ✅ É **editável** diretamente na tabela
- ✅ Tipo **select** com opções: Pendente, Aprovado, Rejeitado
- ✅ Visual com badges coloridos e gradientes

### 2. **Verificação de Aprovação**

```typescript
const requiresApproval = 
  (form as any).approvalWorkflow?.requiresApproval || 
  form.requiresApproval
```

**Verifica:**
- `approvalWorkflow.requiresApproval` (configuração completa)
- `form.requiresApproval` (flag simples)

**Resultado:**
- ✅ Se requer aprovação → Mostra coluna de status editável
- ❌ Se não requer → Coluna não aparece

### 3. **Integração com Backend**

Quando o status é alterado na tabela:

```typescript
if (field === 'status') {
  if (value === 'approved') {
    await dashboardApi.approveSubmission(id, true, 'Aprovado via tabela')
  } else if (value === 'rejected') {
    await dashboardApi.approveSubmission(id, false, 'Rejeitado via tabela')
  } else if (value === 'pending') {
    await dashboardApi.updateSubmission(id, { status: 'pending' })
  }
}
```

**Endpoints chamados:**
- `POST /api/submissions/:id/approve` (quando marca como aprovado)
- `POST /api/submissions/:id/reject` (quando marca como rejeitado)
- `PUT /api/submissions/:id` (quando reverte para pendente)

### 4. **Labels em Português**

**Select (durante edição):**
- `pending` → "Pendente"
- `approved` → "Aprovado"
- `rejected` → "Rejeitado"

**Badge (visualização):**
- 🟡 Pendente → Badge amarelo com gradiente
- 🟢 Aprovado → Badge verde com gradiente
- 🔴 Rejeitado → Badge vermelho com gradiente

---

## 🎨 Visual

### **Badge de Status:**
```
┌─────────────────┐
│ 🟢 Aprovado     │  ← Gradiente verde
└─────────────────┘

┌─────────────────┐
│ 🟡 Pendente     │  ← Gradiente amarelo
└─────────────────┘

┌─────────────────┐
│ 🔴 Rejeitado    │  ← Gradiente vermelho
└─────────────────┘
```

### **Select (Modo Edição):**
```
┌─────────────────────────┐
│ Pendente            ▼   │
├─────────────────────────┤
│ Pendente                │ ← Selecionado
│ Aprovado                │
│ Rejeitado               │
└─────────────────────────┘
```

---

## 📋 Como Usar

### **Para Formulários COM Aprovação:**

1. Abra a tabela de um formulário com aprovação
2. Você verá a coluna "Status de Aprovação"
3. **Clique duplo** na célula de status
4. **Selecione** o novo status (Pendente/Aprovado/Rejeitado)
5. **Enter** para salvar
6. Status é atualizado no backend automaticamente

### **Para Formulários SEM Aprovação:**

- Coluna de status **não aparece**
- Tabela fica mais limpa
- Foco nos dados do formulário

---

## 🔄 Fluxos de Aprovação

### **Aprovar Submissão:**
```
Status: Pendente → Duplo clique → Selecionar "Aprovado" → Enter
Backend: POST /api/submissions/:id/approve
Resultado: Submissão aprovada ✅
```

### **Rejeitar Submissão:**
```
Status: Pendente → Duplo clique → Selecionar "Rejeitado" → Enter
Backend: POST /api/submissions/:id/reject
Resultado: Submissão rejeitada ❌
```

### **Reverter para Pendente:**
```
Status: Aprovado/Rejeitado → Duplo clique → Selecionar "Pendente" → Enter
Backend: PUT /api/submissions/:id (status: 'pending')
Resultado: Submissão volta para pendente ⏸️
```

---

## 🎯 Benefícios

1. ✅ **Aprovação Rápida em Massa**
   - Não precisa ir para outra página
   - Workflow direto na tabela
   - Ideal para aprovar múltiplas submissões

2. ✅ **Interface Limpa**
   - Status só aparece quando necessário
   - Menos colunas em formulários simples
   - UX melhorada

3. ✅ **Feedback Visual**
   - Badges coloridos
   - Estados claros
   - Gradientes elegantes

4. ✅ **Integração Completa**
   - Sincroniza com backend
   - Atualiza inbox automaticamente
   - Logs de auditoria (comentário: "Aprovado via tabela")

---

## 🔍 Exemplos de Uso

### **Exemplo 1: Formulário de Reembolso (Requer Aprovação)**
```
Colunas visíveis:
- Solicitante
- Data de Submissão
- Status de Aprovação ✅ (editável)
- Valor Solicitado
- Justificativa
- Comprovantes
```

### **Exemplo 2: Formulário de Feedback (Não Requer Aprovação)**
```
Colunas visíveis:
- Solicitante
- Data de Submissão
(sem coluna de status)
- Avaliação Geral
- Comentários
- Email
```

---

## 🚀 Melhorias Futuras Possíveis

1. **Aprovação em Massa:**
   - Selecionar múltiplas linhas
   - Botão "Aprovar Selecionadas"
   - Atualizar todas de uma vez

2. **Histórico de Mudanças:**
   - Ver quem mudou o status
   - Timestamp da mudança
   - Motivo da aprovação/rejeição

3. **Regras de Permissão:**
   - Apenas aprovadores podem editar status
   - Validar permissões antes de salvar
   - Mostrar coluna como readonly para usuários sem permissão

4. **Notificações:**
   - Toast quando status é alterado
   - Email para submitter
   - Atualizar contador de pendentes em tempo real

---

**Data:** 10/10/2025  
**Desenvolvedor:** AI Assistant  
**Status:** ✅ Implementado e funcional

