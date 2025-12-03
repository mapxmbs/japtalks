# 📚 Documentação das APIs - JAPHub Backend

## 🚀 **APIs Implementadas**

### **1. APIs Públicas (`/api/public`)**

#### **Formulários**
- `GET /api/public/forms` - Listar formulários públicos
- `GET /api/public/forms/:id` - Buscar formulário específico
- `GET /api/public/sectors` - Listar setores públicos

#### **Submissões**
- `POST /api/public/submissions` - Submeter formulário
- `GET /api/public/submissions/:id` - Buscar submissão específica
- `GET /api/public/submissions/user/:userId` - Listar submissões do usuário

### **2. APIs do Dashboard (`/api/dashboard`)**

#### **Estatísticas**
- `GET /api/dashboard/stats` - Estatísticas gerais do dashboard

#### **Formulários**
- `GET /api/dashboard/forms` - Listar formulários para o dashboard

#### **Submissões**
- `GET /api/dashboard/submissions` - Listar submissões para o dashboard
- `GET /api/dashboard/recent-submissions` - Submissões recentes
- `PUT /api/dashboard/submissions/:id/approve` - Aprovar submissão
- `PUT /api/dashboard/submissions/:id/reject` - Rejeitar submissão

### **3. APIs Administrativas (`/api/forms`, `/api/submissions`, etc.)**

#### **Formulários**
- `GET /api/forms` - Listar formulários (admin)
- `GET /api/forms/:id` - Buscar formulário específico
- `POST /api/forms` - Criar formulário
- `PUT /api/forms/:id` - Atualizar formulário
- `POST /api/forms/:id/publish` - Publicar formulário
- `POST /api/forms/:id/unpublish` - Despublicar formulário
- `DELETE /api/forms/:id` - Excluir formulário

#### **Submissões**
- `GET /api/submissions` - Listar submissões (admin)
- `POST /api/submissions` - Criar submissão
- `GET /api/submissions/:id` - Buscar submissão específica
- `PUT /api/submissions/:id` - Atualizar submissão
- `DELETE /api/submissions/:id` - Excluir submissão

### **4. APIs JAPFinance (`/api/japfinance`)**

#### **Solicitações de Pagamento**
- `GET /api/japfinance/requests` - Listar solicitações de pagamento
- `GET /api/japfinance/requests/:id` - Buscar solicitação específica
- `POST /api/japfinance/requests` - Criar solicitação de pagamento
- `POST /api/japfinance/requests/:id/budget` - Registrar validação orçamentária
- `POST /api/japfinance/requests/:id/compliance` - Registrar revisão de compliance
- `POST /api/japfinance/requests/:id/schedule` - Programar pagamento
- `PATCH /api/japfinance/requests/:id/status` - Atualizar status manualmente (admin)

#### **Programação de Pagamentos**
- `POST /api/japfinance/schedules/:scheduleId/execute` - Executar pagamento

#### **Dashboard e Métricas**
- `GET /api/japfinance/dashboard/metrics` - Obter métricas do dashboard

### **5. APIs de Centros de Custo (`/api/cost-centers`)**

#### **Departamentos**
- `GET /api/cost-centers/departments` - Listar departamentos
- `GET /api/cost-centers/departments/:id` - Buscar departamento específico

#### **Centros de Custo**
- `GET /api/cost-centers/cost-centers` - Listar centros de custo
- `GET /api/cost-centers/cost-centers/:id` - Buscar centro de custo por ID
- `GET /api/cost-centers/cost-centers/code/:code` - Buscar centro de custo por código
- `GET /api/cost-centers/balances/:costCenterId` - Obter saldo do centro de custo
- `POST /api/cost-centers/validate-budget` - Validar orçamento (admin/manager)

---

## 🔧 **Detalhes das Implementações**

### **APIs Públicas - Conectadas ao Banco Real**

#### **Listar Formulários Públicos**
```typescript
GET /api/public/forms?page=1&limit=10&sector=id&search=termo

// Resposta
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "Título do Formulário",
      "description": "Descrição",
      "formSchema": { /* schema do formulário */ },
      "isPublished": true,
      "isActive": true,
      "createdAt": "2025-01-20T10:00:00Z",
      "updatedAt": "2025-01-20T10:00:00Z",
      "creator": {
        "id": "uuid",
        "name": "Nome do Criador",
        "email": "email@japura.com.br"
      },
      "sector": {
        "id": "uuid",
        "name": "Nome do Setor",
        "color": "#3B82F6",
        "icon": "users"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  }
}
```

#### **Submeter Formulário**
```typescript
POST /api/public/submissions

// Body
{
  "formId": "uuid",
  "submissionData": {
    "field_1": "valor",
    "field_2": "valor"
  },
  "submittedBy": "uuid" // opcional
}

// Resposta
{
  "success": true,
  "data": {
    "id": "uuid",
    "formId": "uuid",
    "submittedBy": "uuid",
    "submissionData": { /* dados submetidos */ },
    "status": "pending",
    "isApproved": false,
    "createdAt": "2025-01-20T10:00:00Z",
    "updatedAt": "2025-01-20T10:00:00Z",
    "form": {
      "id": "uuid",
      "title": "Título do Formulário",
      "description": "Descrição"
    },
    "submitter": {
      "id": "uuid",
      "name": "Nome do Usuário",
      "email": "email@japura.com.br"
    }
  },
  "message": "Formulário enviado com sucesso"
}
```

### **APIs do Dashboard - Estatísticas e Gestão**

#### **Estatísticas Gerais**
```typescript
GET /api/dashboard/stats

// Resposta
{
  "success": true,
  "data": {
    "overview": {
      "totalForms": 15,
      "publishedForms": 12,
      "totalSubmissions": 150,
      "pendingSubmissions": 25,
      "approvedSubmissions": 120,
      "totalUsers": 50,
      "activeUsers": 45,
      "totalSectors": 5
    },
    "submissionsByMonth": [
      { "createdAt": "2025-01-01T00:00:00Z", "_count": { "id": 10 } }
    ],
    "popularForms": [
      {
        "id": "uuid",
        "title": "Formulário Popular",
        "submissionCount": 25
      }
    ]
  }
}
```

#### **Aprovar/Rejeitar Submissão**
```typescript
PUT /api/dashboard/submissions/:id/approve
PUT /api/dashboard/submissions/:id/reject

// Body
{
  "comments": "Comentários sobre a aprovação/rejeição"
}

// Resposta
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "approved", // ou "rejected"
    "isApproved": true, // ou false
    "approvedBy": "uuid",
    "approvedAt": "2025-01-20T10:00:00Z",
    "comments": "Comentários",
    "form": { /* dados do formulário */ },
    "submitter": { /* dados do submissor */ }
  },
  "message": "Submissão aprovada com sucesso"
}
```

---

## 🗄️ **Integração com Banco de Dados**

### **Modelos Utilizados**
- **Form** - Formulários do sistema
- **FormSubmission** - Submissões de formulários
- **User** - Usuários do sistema
- **Sector** - Setores organizacionais
- **Permission** - Permissões de usuários
- **ActivityLog** - Log de atividades
- **File** - Arquivos anexados
- **Notification** - Notificações

### **Relacionamentos**
- Form → User (creator)
- Form → Sector
- FormSubmission → Form
- FormSubmission → User (submitter)
- FormSubmission → User (approver)
- Permission → User
- Permission → Form

---

## 🔐 **Autenticação e Autorização**

### **APIs Públicas**
- **Sem autenticação** - Acessíveis publicamente
- **Validação de domínio** - Para submissões com usuário

### **APIs do Dashboard**
- **Autenticação obrigatória** - JWT token
- **Autorização por role** - admin, manager
- **Middleware de proteção** - authenticateToken, requireRole

### **APIs Administrativas**
- **Autenticação obrigatória** - JWT token
- **Autorização por role** - admin, manager
- **Validação de permissões** - Por formulário

---

## 📊 **Funcionalidades Implementadas**

### **✅ Sistema de Formulários**
- [x] Criação e edição de formulários
- [x] Publicação e despublicação
- [x] Schema dinâmico de campos
- [x] Validação de formulários
- [x] Categorização por setores

### **✅ Sistema de Submissões**
- [x] Submissão de formulários
- [x] Validação de dados
- [x] Controle de múltiplas submissões
- [x] Aprovação e rejeição
- [x] Rastreamento de status

### **✅ Dashboard Administrativo**
- [x] Estatísticas gerais
- [x] Listagem de formulários
- [x] Gestão de submissões
- [x] Aprovação/rejeição
- [x] Filtros e paginação

### **✅ Integração de Sistemas**
- [x] APIs públicas para submission-app
- [x] APIs administrativas para dashboard
- [x] Banco de dados unificado
- [x] Autenticação compartilhada
- [x] Dados sincronizados

### **✅ Sistema JAPFinance (Contas a Pagar)**
- [x] Criação de solicitações de pagamento
- [x] Validação orçamentária automática
- [x] Sistema de compliance financeiro
- [x] Programação automática de pagamentos
- [x] Gestão de centros de custo
- [x] Dashboard com métricas em tempo real
- [x] Histórico completo de status e auditoria

---

## 🚀 **Próximos Passos**

### **Implementações Pendentes**
- [ ] Autenticação Google OAuth real
- [ ] Sistema de notificações
- [ ] Upload de arquivos
- [ ] Relatórios avançados
- [ ] Workflow de aprovação
- [ ] Auditoria completa

### **Melhorias Sugeridas**
- [ ] Cache de formulários populares
- [ ] Rate limiting por usuário
- [ ] Validação de schema em tempo real
- [ ] Exportação de dados
- [ ] Integração com email
- [ ] Métricas de performance

---

## 📞 **Suporte**

Para dúvidas ou problemas com as APIs:
- **Email:** dev@japura.com.br
- **Equipe:** Desenvolvimento JAPHub
- **Documentação:** Este arquivo será atualizado conforme novas implementações

---

**📅 Última Atualização:** 30 de Janeiro de 2025  
**📝 Versão:** 2.0.0  
**🔧 Status:** ✅ Implementado e Funcionando
