# 🔍 **DEBUG - PERMISSÕES DE APROVAÇÃO**

> ℹ️ **Atualização (07/11/2025):** As rotas de aprovação agora identificam o aprovador a partir do token JWT. Os passos abaixo registram o diagnóstico original, útil para entender o histórico do problema.

**Problema:** "Você não tem permissão para aprovar esta submissão"  
**Solução:** Sistema de mapeamento de IDs implementado  
**Status:** ✅ Pronto para teste  

---

## 🎯 **O QUE FOI FEITO:**

Criei um sistema de **mapeamento automático** que converte seu ID de usuário para o ID mockado de aprovador.

### **Mapeamento por Email:**

| Seu Email | ID de Aprovador |
|-----------|-----------------|
| `admin@japura.com.br` | `admin_001` |
| `gerente.financeiro@japura.com.br` | `manager_002` |
| `tech.lead@japura.com.br` | `tech_lead_003` |
| `gerente.rh@japura.com.br` | `hr_manager_004` |
| `gerente.ops@japura.com.br` | `ops_manager_005` |

### **Mapeamento por Role (Fallback):**

| Sua Role | ID de Aprovador |
|----------|-----------------|
| `admin` | `admin_001` |
| `manager` | `manager_002` |

---

## 🔍 **COMO DEBUGAR:**

### **Passo 1: Ver Logs no Console**

Abra o DevTools (F12) no dashboard-app e tente aprovar uma submissão.

**Você verá:**
```javascript
🔍 Tentando aprovar: {
  submissionId: "sub_3",
  userEmail: "admin@japura.com.br",     // Seu email
  userRole: "admin",                      // Sua role
  approverId: "admin_001",                // ID mapeado ✅
  formId: "3",
  formTitle: "Solicitação de Reembolso",
  requiresApproval: true,
  approvers: ["admin_001", "manager_002"],  // Lista de aprovadores
  isInApproversList: true                 // ✅ ou ❌
}
```

**Interpretação:**
- ✅ `isInApproversList: true` → Deve funcionar
- ❌ `isInApproversList: false` → Seu ID não está na lista

---

## ⚠️ **CENÁRIOS POSSÍVEIS:**

### **Cenário 1: Você não está como aprovador** ❌

**Console mostra:**
```javascript
approverId: "admin_001"
approvers: ["manager_002", "tech_lead_003"]  // ❌ admin_001 NÃO está aqui
isInApproversList: false
```

**Solução:**
```bash
# Adicione seu ID como aprovador do formulário:
1. Abra: http://localhost:3000/form-approvals
2. Configure o Formulário 3 (Reembolso)
3. Marque checkbox do "Administrador Principal"
4. Salve
5. Tente aprovar novamente ✅
```

---

### **Cenário 2: Email não mapeado** ⚠️

**Console mostra:**
```javascript
userEmail: "outro@email.com"  // Não está no mapa
approverId: "admin_001"        // Usa fallback
⚠️ Usuário não mapeado, usando admin_001 como fallback
```

**Solução Temporária:**
```typescript
// Adicione seu email ao mapeamento:
// dashboard-app/src/utils/approverMapping.ts

const emailMap: Record<string, string> = {
  'admin@japura.com.br': 'admin_001',
  'seu@email.com': 'admin_001',  // ✨ Adicione aqui
};
```

---

### **Cenário 3: Usuário do Google Auth** 🔐

Se você fez login com Google, o `user.id` pode ser diferente.

**Console mostra:**
```javascript
userId: "user_1728..."  // ID do Google
approverId: "admin_001"  // Mapeado por email/role ✅
```

**Isso está correto!** O mapeamento já resolve automaticamente.

---

## 🧪 **TESTE RÁPIDO:**

### **Teste 1: Ver Seu ID**

Abra console (F12) no dashboard e execute:

```javascript
// Ver seu usuário atual
console.log('👤 Meu usuário:', window.localStorage.getItem('user'));

// Ou no React DevTools, encontre o AuthContext
```

### **Teste 2: Ver Configuração do Formulário**

```javascript
fetch('http://localhost:3001/api/forms/3')
  .then(r => r.json())
  .then(d => {
    console.log('📋 Formulário 3:');
    console.log('   Requer:', d.data.approvalWorkflow?.requiresApproval);
    console.log('   Aprovadores:', d.data.approvalWorkflow?.approvers);
  });
```

**Resultado esperado:**
```
📋 Formulário 3:
   Requer: true
   Aprovadores: ["admin_001", "manager_002"]
```

### **Teste 3: Adicionar-se como Aprovador**

```bash
# 1. Abra o frontend admin
http://localhost:3000/form-approvals

# 2. Configure o Formulário 3
# 3. Marque TODOS os aprovadores (para garantir)
# 4. Salve

# 5. Volte ao dashboard e tente aprovar
# Agora deve funcionar! ✅
```

---

## 🛠️ **SOLUÇÃO DEFINITIVA:**

### **Opção 1: Configurar Formulário** (Recomendado)

1. Abra `http://localhost:3000/form-approvals`
2. Clique em "Configurar" no Formulário 3
3. Certifique-se que "Administrador Principal" (`admin_001`) está marcado
4. Salve
5. Tente aprovar novamente

### **Opção 2: Adicionar Seu Email ao Mapeamento**

Se você usa outro email:

```typescript
// dashboard-app/src/utils/approverMapping.ts
const emailMap: Record<string, string> = {
  'admin@japura.com.br': 'admin_001',
  'SEU_EMAIL@AQUI.com': 'admin_001',  // ✨ Adicione
};
```

### **Opção 3: Usar Email Correto**

Se você está usando um email não mapeado, faça login com:
- `admin@japura.com.br` → Mapeia para `admin_001`

---

## 📊 **CHECKLIST DE DEBUG:**

Execute cada item e marque:

- [ ] ✅ Backend rodando (`.\start-dev.ps1`)
- [ ] ✅ Console mostra logs de debug
- [ ] ✅ `approverId` está sendo mapeado
- [ ] ✅ `approvers` array não está vazio
- [ ] ✅ `isInApproversList: true` no console
- [ ] ✅ Formulário tem `requiresApproval: true`
- [ ] ✅ Configurei aprovadores no frontend

---

## 🎯 **TESTE FINAL:**

```bash
# 1. Console do Dashboard (F12):
🔍 Tentando aprovar: {
  userEmail: "admin@japura.com.br",
  approverId: "admin_001",              ← Seu ID mapeado
  approvers: ["admin_001", "manager_002"], ← Lista de aprovadores
  isInApproversList: true               ← ✅ DEVE SER TRUE
}

# 2. Se isInApproversList = true:
✅ Aprovação deve funcionar!

# 3. Se isInApproversList = false:
❌ Configure o formulário para adicionar admin_001
```

---

## 💡 **DICA RÁPIDA:**

Para garantir que funcione, adicione **TODOS os aprovadores** ao configurar:

```
Frontend > /form-approvals > Configurar Form 3
  
✅ Administrador Principal
✅ Gerente Financeiro
✅ Líder de Tecnologia
✅ Gerente de RH
✅ Gerente de Operações

Salvar → Agora QUALQUER um pode aprovar!
```

---

**📅 Criado em:** 09 de Outubro de 2025  
**🎯 Objetivo:** Resolver problema de permissões  
**✅ Sistema:** Mapeamento implementado  

---

*Siga o guia de debug e veja os logs no console!* 🔍

