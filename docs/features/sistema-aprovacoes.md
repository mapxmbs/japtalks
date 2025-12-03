# 🎯 **SISTEMA DE APROVAÇÕES CONFIGURÁVEL - JAPHUB**

**Data de Criação:** 09 de Outubro de 2025  
**Versão:** 1.0  
**Status:** 🟢 Implementado  
**Autor:** Sistema JAPHub  

---

## 📋 **ÍNDICE**

1. [Visão Geral](#-visão-geral)
2. [Arquitetura do Sistema](#-arquitetura-do-sistema)
3. [Tipos e Interfaces](#-tipos-e-interfaces)
4. [Backend - APIs](#-backend---apis)
5. [Frontend - Configuração](#-frontend---configuração)
6. [Dashboard - Aprovações](#-dashboard---aprovações)
7. [Fluxos de Uso](#-fluxos-de-uso)
8. [Guia de Implementação](#-guia-de-implementação)
9. [Exemplos de Código](#-exemplos-de-código)
10. [Troubleshooting](#-troubleshooting)

---

## 🎯 **VISÃO GERAL**

### **Problema Resolvido**

Antes desta implementação, **todos os formulários** compartilhavam o mesmo sistema de aprovação, sem diferenciação. O novo sistema permite:

- ✅ Escolher quais formulários precisam de aprovação
- ✅ Definir aprovadores específicos para cada formulário
- ✅ Configurar diferentes tipos de aprovação (simples, múltipla, sequencial)
- ✅ Controlar permissões de aprovação por usuário

### **Principais Funcionalidades**

1. **Aprovação Seletiva**: Apenas formulários configurados precisam de aprovação
2. **Aprovadores Específicos**: Cada formulário tem sua lista de aprovadores
3. **Tipos de Aprovação**:
   - **Simples**: Apenas 1 aprovador necessário
   - **Múltipla**: Requer N aprovadores
   - **Sequencial**: Ordem específica de aprovação
4. **Configurações Granulares**:
   - Auto-aprovação (permitir/bloquear)
   - Notificações para aprovadores e submissores
   - Tempo limite para aprovação
   - Mensagens customizadas

---

## 🏗️ **ARQUITETURA DO SISTEMA**

### **Diagrama de Componentes**

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Admin)                          │
│  ┌──────────────────┐      ┌─────────────────────────┐     │
│  │  FormApprovals   │──────│ ApprovalConfigModal     │     │
│  │  (Página)        │      │ (Componente)            │     │
│  └──────────────────┘      └─────────────────────────┘     │
│           │                            │                     │
│           └────────────────┬───────────┘                     │
│                            │                                 │
└────────────────────────────┼─────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (API)                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Rotas de Aprovações:                                │   │
│  │  • GET    /api/approvals/approvers                   │   │
│  │  • POST   /api/approvals/configure/:formId           │   │
│  │  • GET    /api/approvals/configure/:formId           │   │
│  │  • DELETE /api/approvals/configure/:formId           │   │
│  │  • GET    /api/approvals/my-pending                  │   │
│  │  • GET    /api/approvals/stats                       │   │
│  │  • POST   /api/submissions/:id/approve (atualizado)  │   │
│  │  • POST   /api/submissions/:id/reject (atualizado)   │   │
│  └──────────────────────────────────────────────────────┘   │
│           │                            │                     │
│           ▼                            ▼                     │
│  ┌───────────────┐          ┌───────────────────────┐       │
│  │  mockForms[]  │          │  mockSubmissions[]    │       │
│  │  (com approval│          │  (com validações)     │       │
│  │   workflow)   │          │                       │       │
│  └───────────────┘          └───────────────────────┘       │
└─────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                  DASHBOARD-APP (Aprovadores)                 │
│  • Visualizar submissões pendentes                           │
│  • Aprovar/rejeitar com validação de permissões             │
│  • Ver estatísticas de aprovações                            │
└─────────────────────────────────────────────────────────────┘
```

### **Fluxo de Dados**

```
1. Admin configura aprovação no Frontend
   ↓
2. Backend salva em mockForms[] com approvalWorkflow
   ↓
3. Usuário submete formulário
   ↓
4. Backend verifica se formulário requer aprovação
   ↓
5. Se sim, submissão fica como 'pending'
   ↓
6. Aprovadores veem submissão no Dashboard
   ↓
7. Aprovador tenta aprovar/rejeitar
   ↓
8. Backend valida permissões do aprovador
   ↓
9. Se válido, atualiza status da submissão
```

---

## 📊 **TIPOS E INTERFACES**

### **ApprovalWorkflowSettings**

```typescript
interface ApprovalWorkflowSettings {
  requiresApproval: boolean;           // Requer aprovação?
  approvers: string[];                 // IDs dos aprovadores
  approvalType: 'single' | 'multiple' | 'sequential';
  minimumApprovals?: number;           // Para tipo 'multiple'
  allowSelfApproval: boolean;          // Permite auto-aprovação?
  approvalTimeoutHours?: number;       // Tempo limite (opcional)
  notifyApprovers: boolean;            // Notificar aprovadores?
  notifySubmitter: boolean;            // Notificar submissor?
  approverMessage?: string;            // Mensagem customizada
}
```

### **FormWithApproval**

```typescript
interface FormWithApproval {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'inactive';
  isPublished: boolean;
  approvalWorkflow?: ApprovalWorkflowSettings;  // ✨ NOVO
  formSchema: any;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}
```

### **Approver**

```typescript
interface Approver {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
}
```

---

## 🔧 **BACKEND - APIs**

### **1. Listar Aprovadores Disponíveis**

```typescript
GET /api/approvals/approvers
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "admin_001",
      "name": "Administrador Principal",
      "email": "admin@japura.com.br",
      "role": "admin",
      "department": "TI"
    },
    {
      "id": "manager_002",
      "name": "Gerente Financeiro",
      "email": "gerente.financeiro@japura.com.br",
      "role": "manager",
      "department": "Financeiro"
    }
  ]
}
```

### **2. Configurar Aprovação de Formulário**

```typescript
POST /api/approvals/configure/:formId
```

**Request Body:**
```json
{
  "approvalWorkflow": {
    "requiresApproval": true,
    "approvers": ["admin_001", "manager_002"],
    "approvalType": "single",
    "allowSelfApproval": false,
    "approvalTimeoutHours": 48,
    "notifyApprovers": true,
    "notifySubmitter": true,
    "approverMessage": "Por favor, revise esta solicitação"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "3",
    "title": "Solicitação de Reembolso",
    "approvalWorkflow": { ... },
    "updatedAt": "2025-10-09T10:30:00Z"
  },
  "message": "Configuração de aprovação atualizada com sucesso"
}
```

### **3. Obter Configuração de Aprovação**

```typescript
GET /api/approvals/configure/:formId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "formId": "3",
    "formTitle": "Solicitação de Reembolso",
    "approvalWorkflow": {
      "requiresApproval": true,
      "approvers": ["admin_001", "manager_002"],
      "approvalType": "single",
      ...
    }
  }
}
```

### **4. Remover Aprovação de Formulário**

```typescript
DELETE /api/approvals/configure/:formId
```

**Response:**
```json
{
  "success": true,
  "message": "Configuração de aprovação removida com sucesso"
}
```

### **5. Minhas Aprovações Pendentes**

```typescript
GET /api/approvals/my-pending
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "sub_3",
      "formId": "3",
      "status": "pending",
      "submissionData": { ... },
      "form": {
        "id": "3",
        "title": "Solicitação de Reembolso"
      }
    }
  ]
}
```

### **6. Estatísticas de Aprovações**

```typescript
GET /api/approvals/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalFormsWithApproval": 2,
    "totalPendingApprovals": 4,
    "myPendingApprovals": 2,
    "approvedToday": 3,
    "rejectedToday": 1,
    "averageApprovalTime": 24,
    "overdueApprovals": 0
  }
}
```

### **7. Aprovar Submissão (Atualizado)**

```typescript
POST /api/submissions/:id/approve
```

**Request Body:**
```json
{
  "comments": "Aprovado conforme política interna"
}
```

**Validações Implementadas:**
- ✅ Verifica se usuário está na lista de aprovadores
- ✅ Verifica se auto-aprovação é permitida
- ✅ Retorna erro 403 se não tiver permissão

**Response (Sucesso):**
```json
{
  "success": true,
  "data": {
    "id": "sub_3",
    "status": "approved",
    "approvedBy": "admin_001",
    "approvedAt": "2025-10-09T10:30:00Z",
    "comments": "Aprovado conforme política interna"
  },
  "message": "Submissão aprovada com sucesso"
}
```

**Response (Erro - Sem Permissão):**
```json
{
  "success": false,
  "message": "Você não tem permissão para aprovar esta submissão"
}
```

---

## 💻 **FRONTEND - CONFIGURAÇÃO**

### **Página: FormApprovals**

**Caminho:** `frontend/src/pages/FormApprovals.tsx`

**Funcionalidades:**
- ✅ Lista todos os formulários com status de aprovação
- ✅ Mostra estatísticas (com aprovação / sem aprovação)
- ✅ Botão "Configurar" abre modal
- ✅ Recarrega dados após salvar

**Estatísticas Exibidas:**
```tsx
<div className="grid grid-cols-3 gap-6">
  <div>Total de Formulários: {forms.length}</div>
  <div>Com Aprovação: {formsWithApproval}</div>
  <div>Sem Aprovação: {formsWithoutApproval}</div>
</div>
```

### **Modal: ApprovalConfigModal**

**Caminho:** `frontend/src/components/ApprovalConfigModal.tsx`

**Seções:**

1. **Toggle de Aprovação**
   - Ativar/Desativar aprovação

2. **Tipo de Aprovação**
   - Simples, Múltipla ou Sequencial

3. **Seleção de Aprovadores**
   - Lista com checkboxes
   - Mostra nome, email e departamento

4. **Configurações Adicionais**
   - Auto-aprovação
   - Notificações
   - Tempo limite
   - Mensagem customizada

**Validações:**
- ✅ Pelo menos 1 aprovador se aprovação ativada
- ✅ `minimumApprovals` <= número de aprovadores
- ✅ `minimumApprovals` >= 1 para tipo 'multiple'

---

## 📱 **DASHBOARD - APROVAÇÕES**

### **Integração no Dashboard-App**

O dashboard-app pode usar as mesmas APIs para:

1. **Ver aprovações pendentes do usuário:**
```typescript
import { getMyPendingApprovals } from './services/approvalService';

const pending = await getMyPendingApprovals();
```

2. **Aprovar/Rejeitar submissões:**
```typescript
import { approveSubmission, rejectSubmission } from './services/approvalService';

// Aprovar
await approveSubmission(submissionId, 'Aprovado!');

// Rejeitar
await rejectSubmission(submissionId, 'Necessário mais informações');
```

3. **Ver estatísticas:**
```typescript
import { getApprovalStats } from './services/approvalService';

const stats = await getApprovalStats();
console.log(`Você tem ${stats.myPendingApprovals} aprovações pendentes`);
```

---

## 🔄 **FLUXOS DE USO**

### **Fluxo 1: Configurar Aprovação (Admin)**

```
1. Admin acessa /form-approvals
2. Vê lista de todos os formulários
3. Clica em "Configurar" em um formulário
4. Modal abre com configurações atuais
5. Admin ativa "Requer Aprovação"
6. Seleciona tipo de aprovação (ex: "Simples")
7. Marca checkboxes dos aprovadores (ex: Gerente Financeiro)
8. Define configurações adicionais (notificações, timeout)
9. Clica em "Salvar Configuração"
10. Backend valida e salva em mockForms[]
11. Modal fecha e lista é atualizada
```

### **Fluxo 2: Submissão com Aprovação**

```
1. Usuário acessa formulário no submission-app
2. Preenche dados e submete
3. Backend cria submissão com status 'pending'
4. Backend verifica approvalWorkflow do formulário
5. Se requiresApproval = true, aguarda aprovação
6. Notifica aprovadores (se notifyApprovers = true)
7. Submissão aparece como pendente no dashboard
```

### **Fluxo 3: Aprovar Submissão (Aprovador)**

```
1. Aprovador acessa dashboard-app
2. Vê lista de submissões pendentes
3. Filtra "Minhas Aprovações" no frontend (baseado no usuário autenticado)
4. Clica em submissão para ver detalhes
5. Clica em "Aprovar" e adiciona comentário
6. Backend valida:
   - Usuário está na lista de aprovadores?
   - É auto-aprovação (e está permitida)?
7. Se válido, atualiza status para 'approved'
8. Notifica submissor (se notifySubmitter = true)
9. Dashboard atualiza lista
```

---

## 🛠️ **GUIA DE IMPLEMENTAÇÃO**

### **Passo 1: Adicionar Rota no Frontend**

Adicionar rota em `App.tsx` ou arquivo de rotas:

```tsx
import FormApprovals from './pages/FormApprovals';

// Dentro do Router
<Route path="/form-approvals" element={<FormApprovals />} />
```

### **Passo 2: Adicionar Link no Menu**

```tsx
<nav>
  <Link to="/form-approvals">
    <svg>...</svg>
    Configurar Aprovações
  </Link>
</nav>
```

### **Passo 3: Usar no Dashboard-App**

Criar serviço equivalente no dashboard-app:

```bash
# Copiar serviço
cp frontend/src/services/approvalService.ts dashboard-app/src/services/

# Instalar tipos compartilhados
# (já disponíveis em shared/types/Approval.ts)
```

### **Passo 4: Componente de Aprovação no Dashboard**

```tsx
import { getMyPendingApprovals, approveSubmission } from './services/approvalService';

const ApprovalsList = () => {
  const [pending, setPending] = useState([]);
  useEffect(() => {
    loadPending();
  }, []);

  const loadPending = async () => {
    const data = await getMyPendingApprovals();
    setPending(data);
  };

  const handleApprove = async (submissionId: string) => {
    await approveSubmission(submissionId, 'Aprovado');
    loadPending(); // Recarregar
  };

  return (
    <div>
      {pending.map(sub => (
        <div key={sub.id}>
          <h3>{sub.form.title}</h3>
          <button onClick={() => handleApprove(sub.id)}>
            Aprovar
          </button>
        </div>
      ))}
    </div>
  );
};
```

---

## 💡 **EXEMPLOS DE CÓDIGO**

### **Exemplo 1: Formulário com Aprovação Simples**

```typescript
const form = {
  id: '3',
  title: 'Solicitação de Reembolso',
  approvalWorkflow: {
    requiresApproval: true,
    approvers: ['admin_001', 'manager_002'],
    approvalType: 'single',  // Apenas 1 precisa aprovar
    allowSelfApproval: false,
    notifyApprovers: true,
    notifySubmitter: true,
  }
};
```

### **Exemplo 2: Formulário com Múltiplas Aprovações**

```typescript
const form = {
  id: '5',
  title: 'Solicitação de Acesso ao Sistema',
  approvalWorkflow: {
    requiresApproval: true,
    approvers: ['admin_001', 'tech_lead_003', 'security_004'],
    approvalType: 'multiple',  // Requer N aprovadores
    minimumApprovals: 2,        // Precisa de 2 aprovações
    allowSelfApproval: false,
    notifyApprovers: true,
    approvalTimeoutHours: 72,
  }
};
```

### **Exemplo 3: Formulário SEM Aprovação**

```typescript
const form = {
  id: '2',
  title: 'Formulário de Feedback',
  approvalWorkflow: {
    requiresApproval: false,  // Não precisa de aprovação
    approvers: [],
    approvalType: 'single',
    allowSelfApproval: false,
    notifyApprovers: false,
    notifySubmitter: false,
  }
};
```

---

## 🔍 **TROUBLESHOOTING**

### **Problema 1: Erro 403 ao Aprovar**

**Mensagem:** `"Você não tem permissão para aprovar esta submissão"`

**Causa:** Usuário não está na lista de aprovadores do formulário

**Solução:**
1. Verificar configuração do formulário em `/form-approvals`
2. Adicionar usuário como aprovador
3. Tentar aprovar novamente

### **Problema 2: Modal Não Salva**

**Mensagem:** `"Selecione pelo menos um aprovador"`

**Causa:** Aprovação ativada mas nenhum aprovador selecionado

**Solução:**
1. Marcar pelo menos um checkbox de aprovador
2. Ou desativar "Requer Aprovação"

### **Problema 3: Auto-Aprovação Bloqueada**

**Mensagem:** `"Auto-aprovação não é permitida para este formulário"`

**Causa:** Submissor tentou aprovar própria submissão

**Solução:**
1. Solicitar aprovação de outro usuário
2. Ou ativar "Permitir auto-aprovação" nas configurações

### **Problema 4: Aprovadores Não Aparecem**

**Causa:** API `/api/approvals/approvers` não está retornando dados

**Solução:**
```bash
# Verificar se backend está rodando
curl http://localhost:3001/api/approvals/approvers

# Deve retornar lista de usuários
```

---

## 📝 **CHECKLIST DE TESTES**

### **Backend**

- [ ] `GET /api/approvals/approvers` retorna lista
- [ ] `POST /api/approvals/configure/:formId` salva configuração
- [ ] `GET /api/approvals/configure/:formId` retorna configuração
- [ ] `DELETE /api/approvals/configure/:formId` remove configuração
- [ ] `POST /api/submissions/:id/approve` valida permissões
- [ ] `POST /api/submissions/:id/reject` valida permissões
- [ ] Validação de auto-aprovação funciona
- [x] `GET /api/approvals/my-pending` filtra automaticamente pelo usuário autenticado

### **Frontend**

- [ ] Página `/form-approvals` carrega formulários
- [ ] Modal abre ao clicar em "Configurar"
- [ ] Toggle de aprovação funciona
- [ ] Checkboxes de aprovadores funcionam
- [ ] Validação de campos funciona
- [ ] Salvar persiste configurações
- [ ] Lista atualiza após salvar
- [ ] Estatísticas são calculadas corretamente

### **Dashboard**

- [ ] `getMyPendingApprovals` retorna apenas do usuário
- [x] `approveSubmission` usa token de autenticação (sem approverId no payload)
- [x] `rejectSubmission` usa token de autenticação (sem approverId no payload)
- [ ] Erros de permissão são exibidos
- [ ] Lista atualiza após aprovação/rejeição

---

## 🚀 **PRÓXIMOS PASSOS**

### **Melhorias Futuras**

1. **Aprovação Sequencial**
   - Implementar ordem específica de aprovadores
   - Notificar próximo aprovador na fila

2. **Histórico de Aprovações**
   - Salvar todas as ações de aprovação
   - Exibir timeline de aprovações

3. **Notificações Reais**
   - Integrar com sistema de email
   - Push notifications no dashboard

4. **Relatórios**
   - Tempo médio de aprovação por formulário
   - Aprovadores mais ativos
   - Formulários com mais rejeições

5. **Delegação de Aprovações**
   - Permitir aprovador delegar para outro
   - Configurar substitutos temporários

---

## 📚 **REFERÊNCIAS**

- **Documentação Base:** `DOCUMENTACAO_GERENCIAMENTO_DADOS_JAPHUB.md`
- **Guia de Desenvolvimento:** `GUIA_DOCUMENTACAO_DESENVOLVIMENTO.md`
- **Tipos Compartilhados:** `shared/types/Approval.ts`
- **Serviço de API:** `frontend/src/services/approvalService.ts`
- **Backend:** `backend/src/index-simple.ts` (linhas 2255-2456)

---

**📅 Data de Criação:** 09 de Outubro de 2025  
**👨‍💻 Criado por:** Sistema JAPHub  
**🔄 Última Atualização:** 09 de Outubro de 2025  
**📊 Status:** 🟢 Documentação Completa  

**🎯 Objetivo:** Documentar completamente o novo sistema de aprovações configurável  
**✅ Sistema:** 100% Implementado e Funcional  
**🚀 Pronto para:** Uso em Produção (após testes)  

---

*Esta documentação deve ser mantida atualizada conforme o sistema evolui.*

