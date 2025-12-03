# 📝 **FORMULÁRIOS - API JAPHub**

Esta seção descreve os endpoints relacionados a formulários na API JAPHub.

---

## 📋 **Endpoints de Formulários**

### **GET /forms**

Lista todos os formulários com paginação e filtros simples.

**Query Params:**
- `page` (opcional): Número da página (padrão: 1)
- `limit` (opcional): Itens por página (padrão: 10)
- `isPublished` (opcional): Filtrar por status de publicação
- `isActive` (opcional): Filtrar por status ativo

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "title": "Formulário de Expedição",
      "description": "Controle de saída de mercadorias",
      "isPublished": true,
      "isActive": true,
      "createdAt": "2024-01-10T00:00:00.000Z",
      "updatedAt": "2024-02-11T08:30:00.000Z",
      "creator": {
        "id": "1",
        "name": "Administrador",
        "email": "admin@japura.com.br"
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

---

### **GET /forms/:id**

Retorna um formulário específico com schema completo e informações do criador.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "title": "Formulário de Expedição",
    "description": "Controle de saída de mercadorias",
    "formSchema": {
      "fields": [
        {
          "id": "nf",
          "type": "text",
          "label": "Número da NF",
          "required": true,
          "validation": {
            "minLength": 1,
            "maxLength": 50
          }
        },
        {
          "id": "cliente",
          "type": "text",
          "label": "Nome do Cliente",
          "required": true,
          "validation": {
            "minLength": 2,
            "maxLength": 100
          }
        }
      ],
      "settings": {
        "allowMultipleSubmissions": true,
        "submitButtonText": "Enviar",
        "successMessage": "Formulário enviado com sucesso!",
        "showProgressBar": true,
        "requireAuthentication": false
      }
    },
    "isPublished": true,
    "isActive": true,
    "createdAt": "2024-01-10T00:00:00.000Z",
    "updatedAt": "2024-02-11T08:30:00.000Z",
    "creator": {
      "id": "1",
      "name": "Administrador",
      "email": "admin@japura.com.br"
    }
  }
}
```

---

### **POST /forms**

Cria um novo formulário.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "title": "Novo Formulário",
  "description": "Descrição do formulário",
  "formSchema": {
    "fields": [
      {
        "id": "campo1",
        "type": "text",
        "label": "Campo de Texto",
        "required": true,
        "validation": {
          "minLength": 1,
          "maxLength": 50
        }
      }
    ],
    "settings": {
      "allowMultipleSubmissions": true,
      "submitButtonText": "Enviar",
      "successMessage": "Obrigado pelo envio!",
      "showProgressBar": true,
      "requireAuthentication": false
    }
  },
  "isPublished": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "2",
    "title": "Novo Formulário",
    "description": "Descrição do formulário",
    "isPublished": false,
    "isActive": true,
    "createdAt": "2024-02-13T14:10:00.000Z",
    "updatedAt": "2024-02-13T14:10:00.000Z",
    "creator": {
      "id": "1",
      "name": "Administrador",
      "email": "admin@japura.com.br"
    }
  }
}
```

---

### **PUT /forms/:id**

Atualiza um formulário existente.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "title": "Título Atualizado",
  "description": "Descrição atualizada",
  "isPublished": true,
  "formSchema": {
    "fields": [...],
    "settings": {...}
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "title": "Título Atualizado",
    "description": "Descrição atualizada",
    "isPublished": true,
    "updatedAt": "2024-02-14T09:00:00.000Z",
    "creator": {
      "id": "1",
      "name": "Administrador",
      "email": "admin@japura.com.br"
    }
  }
}
```

---

### **DELETE /forms/:id**

Remove o formulário definitivamente do banco de dados.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Formulário excluído com sucesso"
}
```

---

## 🎨 **Tipos de Campo Suportados**

### **Campos Básicos**

```typescript
interface FieldTypes {
  // Texto
  text: {
    id: string;
    type: 'text';
    label: string;
    placeholder?: string;
    required?: boolean;
    validation?: {
      minLength?: number;
      maxLength?: number;
      pattern?: string;
    };
  };

  // Email
  email: {
    id: string;
    type: 'email';
    label: string;
    placeholder?: string;
    required?: boolean;
    validation?: {
      minLength?: number;
      maxLength?: number;
    };
  };

  // Número
  number: {
    id: string;
    type: 'number';
    label: string;
    placeholder?: string;
    required?: boolean;
    validation?: {
      min?: number;
      max?: number;
      step?: number;
    };
  };

  // Data
  date: {
    id: string;
    type: 'date';
    label: string;
    required?: boolean;
    validation?: {
      min?: string; // YYYY-MM-DD
      max?: string; // YYYY-MM-DD
    };
  };

  // Textarea
  textarea: {
    id: string;
    type: 'textarea';
    label: string;
    placeholder?: string;
    required?: boolean;
    validation?: {
      minLength?: number;
      maxLength?: number;
    };
    rows?: number;
  };
}
```

### **Campos Avançados**

```typescript
interface AdvancedFieldTypes {
  // Rating (Estrelas)
  rating: {
    id: string;
    type: 'rating';
    label: string;
    required?: boolean;
    max?: number; // Máximo de estrelas (padrão: 5)
  };

  // URL
  url: {
    id: string;
    type: 'url';
    label: string;
    placeholder?: string;
    required?: boolean;
    validation?: {
      pattern?: string;
    };
  };

  // Telefone
  phone: {
    id: string;
    type: 'phone';
    label: string;
    placeholder?: string;
    required?: boolean;
    mask?: string; // Ex: (00) 00000-0000
  };

  // CEP
  cep: {
    id: string;
    type: 'cep';
    label: string;
    placeholder?: string;
    required?: boolean;
    autoComplete?: boolean; // Auto-completar endereço
  };

  // CPF
  cpf: {
    id: string;
    type: 'cpf';
    label: string;
    placeholder?: string;
    required?: boolean;
    validation?: {
      format?: boolean; // Validar formato
    };
  };

  // CNPJ
  cnpj: {
    id: string;
    type: 'cnpj';
    label: string;
    placeholder?: string;
    required?: boolean;
    validation?: {
      format?: boolean; // Validar formato
    };
  };
}
```

### **Campos de Seleção**

```typescript
interface SelectionFieldTypes {
  // Select
  select: {
    id: string;
    type: 'select';
    label: string;
    required?: boolean;
    options: Array<{
      value: string;
      label: string;
      disabled?: boolean;
    }>;
    multiple?: boolean;
  };

  // Radio
  radio: {
    id: string;
    type: 'radio';
    label: string;
    required?: boolean;
    options: Array<{
      value: string;
      label: string;
      disabled?: boolean;
    }>;
    inline?: boolean;
  };

  // Checkbox
  checkbox: {
    id: string;
    type: 'checkbox';
    label: string;
    required?: boolean;
    options: Array<{
      value: string;
      label: string;
      disabled?: boolean;
    }>;
    multiple?: boolean;
  };
}
```

---

## 🧠 **Lógica Condicional**

### **Regras Condicionais**

```typescript
interface ConditionalRule {
  id: string;
  fieldId: string; // Campo que controla a visibilidade
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains';
  value: string | string[];
  action: 'show' | 'hide';
}

interface FieldWithConditional {
  id: string;
  type: string;
  label: string;
  conditional?: ConditionalRule;
}
```

### **Exemplo de Uso**

```json
{
  "fields": [
    {
      "id": "tipo_pessoa",
      "type": "radio",
      "label": "Tipo de Pessoa",
      "options": [
        { "value": "fisica", "label": "Pessoa Física" },
        { "value": "juridica", "label": "Pessoa Jurídica" }
      ]
    },
    {
      "id": "cpf",
      "type": "cpf",
      "label": "CPF",
      "conditional": {
        "fieldId": "tipo_pessoa",
        "operator": "equals",
        "value": "fisica",
        "action": "show"
      }
    },
    {
      "id": "cnpj",
      "type": "cnpj",
      "label": "CNPJ",
      "conditional": {
        "fieldId": "tipo_pessoa",
        "operator": "equals",
        "value": "juridica",
        "action": "show"
      }
    }
  ]
}
```

---

## ⚙️ **Configurações do Formulário**

```typescript
interface FormSettings {
  // Textos
  submitButtonText: string;
  successMessage: string;
  successPageTitle?: string;
  successPageDescription?: string;
  
  // Comportamento
  allowMultipleSubmissions: boolean;
  requireAuthentication: boolean;
  showProgressBar: boolean;
  
  // Redirecionamento
  redirectUrl?: string;
  
  // Validação
  validateOnSubmit: boolean;
  showValidationErrors: boolean;
  
  // Estilo
  theme?: {
    primaryColor?: string;
    secondaryColor?: string;
    fontFamily?: string;
  };
}
```

---

## 📊 **Estatísticas de Formulário**

### **GET /forms/:id/stats**

Retorna estatísticas de um formulário específico.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 156,
    "pending": 8,
    "approved": 140,
    "rejected": 8,
    "unread": 5,
    "todaySubmissions": 2,
    "requiresApproval": true
  }
}
```

---

## 🔍 **Filtros Disponíveis**

```javascript
// Filtrar apenas formulários publicados
GET /api/forms?isPublished=true

// Filtrar apenas formulários ativos
GET /api/forms?isActive=true

// Paginar resultados
GET /api/forms?page=2&limit=20

// Combinar filtros
GET /api/forms?isPublished=true&isActive=true&page=1&limit=10
```

---

Para mais informações sobre outros endpoints, consulte a [documentação completa da API](./index.md).
