# 📊 **SUBMISSÕES - API JAPHub**

Esta seção descreve os endpoints relacionados a submissões de formulários na API JAPHub.

---

## 📋 **Endpoints de Submissões**

### **GET /submissions**

Lista submissões com paginação e filtros básicos.

**Query Params:**
- `formId` (opcional): Filtrar por formulário específico
- `status` (opcional): Filtrar por status (`pending`, `approved`, `rejected`)
- `submittedBy` (opcional): Filtrar por autor da submissão
- `page` (opcional): Número da página (padrão: 1)
- `limit` (opcional): Itens por página (padrão: 10)

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "formId": "1",
      "submissionData": {
        "nf": "123456",
        "cliente": "Empresa ABC",
        "email": "cliente@empresa.com"
      },
      "status": "approved",
      "submittedBy": "2",
      "submittedAt": "2024-01-15T10:30:00.000Z",
      "reviewedAt": "2024-01-15T11:00:00.000Z",
      "form": {
        "id": "1",
        "title": "Formulário de Expedição",
        "description": "Controle de saída de mercadorias",
        "formSchema": { "...": "..." }
      },
      "submitter": {
        "id": "2",
        "name": "João Silva",
        "email": "joao@japura.com.br"
      },
      "approver": {
        "id": "1",
        "name": "Maria Santos",
        "email": "maria@japura.com.br"
      },
      "comments": "Aprovado conforme solicitado",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T11:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 156,
    "totalPages": 16
  }
}
```

---

### **GET /submissions/:id**

Retorna uma submissão específica com dados relacionados.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "formId": "1",
    "submissionData": {
      "nf": "123456",
      "cliente": "Empresa ABC",
      "email": "cliente@empresa.com",
      "telefone": "(11) 99999-9999",
      "observacoes": "Entrega urgente"
    },
    "status": "approved",
    "submittedBy": "2",
    "submittedAt": "2024-01-15T10:30:00.000Z",
    "reviewedAt": "2024-01-15T11:00:00.000Z",
    "form": {
      "id": "1",
      "title": "Formulário de Expedição",
      "description": "Controle de saída de mercadorias",
      "formSchema": { "...": "..." }
    },
    "submitter": {
      "id": "2",
      "name": "João Silva",
      "email": "joao@japura.com.br"
    },
    "approver": {
      "id": "1",
      "name": "Maria Santos",
      "email": "maria@japura.com.br"
    },
    "comments": "Aprovado conforme solicitado",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  }
}
```

---

### **POST /submissions**

Cria uma nova submissão.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "formId": "1",
  "submissionData": {
    "nf": "123456",
    "cliente": "Empresa ABC",
    "email": "cliente@empresa.com",
    "telefone": "(11) 99999-9999",
    "observacoes": "Entrega urgente"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "2",
    "formId": "1",
    "submissionData": {
      "nf": "123456",
      "cliente": "Empresa ABC",
      "email": "cliente@empresa.com",
      "telefone": "(11) 99999-9999",
      "observacoes": "Entrega urgente"
    },
    "status": "pending",
    "submittedBy": "2",
    "submittedAt": "2024-01-15T12:00:00.000Z",
    "createdAt": "2024-01-15T12:00:00.000Z",
    "updatedAt": "2024-01-15T12:00:00.000Z",
    "form": {
      "id": "1",
      "title": "Formulário de Expedição",
      "description": "Controle de saída de mercadorias"
    },
    "submitter": {
      "id": "2",
      "name": "João Silva",
      "email": "joao@japura.com.br"
    }
  }
}
```

---

### **PUT /submissions/:id**

Atualiza campos de uma submissão existente.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "submissionData": {
    "nf": "123456",
    "cliente": "Empresa ABC Atualizada",
    "email": "novo@empresa.com",
    "telefone": "(11) 88888-8888",
    "observacoes": "Dados atualizados"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "submissionData": {
      "nf": "123456",
      "cliente": "Empresa ABC Atualizada",
      "email": "novo@empresa.com",
      "telefone": "(11) 88888-8888",
      "observacoes": "Dados atualizados"
    },
    "status": "pending",
    "updatedAt": "2024-02-14T09:30:00.000Z",
    "form": {
      "id": "1",
      "title": "Formulário de Expedição",
      "description": "Controle de saída de mercadorias"
    }
  }
}
```

---

## ✅ **Aprovação e Rejeição**

### **POST /submissions/:id/approve**

Aprova uma submissão.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "comments": "Aprovado conforme solicitado"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "formId": "1",
    "status": "approved",
    "isApproved": true,
    "approvedBy": "1",
    "approvedAt": "2024-01-15T11:00:00.000Z",
    "comments": "Aprovado conforme solicitado",
    "form": {
      "id": "1",
      "title": "Formulário de Expedição",
      "description": "Controle de saída de mercadorias"
    },
    "submitter": {
      "id": "2",
      "name": "João Silva",
      "email": "joao@japura.com.br"
    },
    "approver": {
      "id": "1",
      "name": "Maria Santos",
      "email": "maria@japura.com.br"
    }
  },
  "message": "Submissão aprovada com sucesso"
}
```

---

### **POST /submissions/:id/reject**

Rejeita uma submissão.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "comments": "Documentação incompleta. Favor revisar os dados."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "formId": "1",
    "status": "rejected",
    "isApproved": false,
    "approvedBy": "1",
    "approvedAt": "2024-01-15T11:30:00.000Z",
    "comments": "Documentação incompleta. Favor revisar os dados.",
    "form": {
      "id": "1",
      "title": "Formulário de Expedição",
      "description": "Controle de saída de mercadorias"
    },
    "submitter": {
      "id": "2",
      "name": "João Silva",
      "email": "joao@japura.com.br"
    },
    "approver": {
      "id": "1",
      "name": "Maria Santos",
      "email": "maria@japura.com.br"
    }
  },
  "message": "Submissão rejeitada"
}
```

---

## 📬 **Leitura e notificações**

### **POST /submissions/:id/mark-read**

Marca uma submissão como “lida” para o usuário autenticado.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Submissão marcada como lida"
}
```

---

### **GET /submissions/unread-count**

Retorna a contagem de submissões ainda não visualizadas pelo usuário.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "unreadCount": 5,
    "total": 42
  }
}
```

---

### **POST /submissions/mark-all-read**

Marca todas as submissões como lidas para o usuário.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "12 submissão(ões) marcada(s) como lida(s)"
}
```

---

## 📱 **Submissões Públicas**

### **POST /public/submissions**

Endpoint público para submissões (sem autenticação obrigatória).

**Body:**
```json
{
  "formId": "1",
  "submissionData": {
    "nome": "João Silva",
    "email": "joao@email.com",
    "mensagem": "Solicitação de informações"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "3",
    "formId": "1",
    "status": "pending",
    "submittedBy": "anonymous",
    "submittedAt": "2024-01-15T14:00:00.000Z",
    "createdAt": "2024-01-15T14:00:00.000Z",
    "updatedAt": "2024-01-15T14:00:00.000Z",
    "form": {
      "id": "1",
      "title": "Formulário de Expedição",
      "description": "Controle de saída de mercadorias"
    },
    "submitter": {
      "id": "anonymous",
      "name": "Usuário Anônimo",
      "email": "anonymous@example.com"
    }
  },
  "message": "Submissão recebida com sucesso"
}
```

---

Para mais informações sobre outros endpoints, consulte a [documentação completa da API](./index.md).
