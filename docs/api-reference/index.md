# 📖 **DOCUMENTAÇÃO DA API - JAPHub**

Esta documentação descreve todos os endpoints disponíveis na API do JAPHub.

## 🔗 **Base URL**

```
http://localhost:3001/api
```

### **⚠️ Importante: Padrão de URLs**

Ao usar a API no frontend:
- **`baseURL` sempre deve terminar com `/api`** (ex: `http://localhost:3001/api`)
- **Endpoints NUNCA devem começar com `/api`** (ex: `/forms`, `/dashboard/stats`)
- **Prefira os helpers do pacote `@japhub/shared`** — o `ApiClient` centraliza headers de autenticação e espera endpoints sem `/api`; o utilitário `apiUrl` gera URLs completas já normalizadas.

**Exemplo correto:**
```typescript
const baseURL = 'http://localhost:3001/api'; // ✅ Com /api
const endpoint = '/forms';                    // ✅ Sem /api
// URL final: http://localhost:3001/api/forms ✅
```

**Exemplo incorreto:**
```typescript
const baseURL = 'http://localhost:3001/api'; // ✅ Com /api
const endpoint = '/api/forms';               // ❌ Com /api (duplicado)
// URL final: http://localhost:3001/api/api/forms ❌ (404)
```

## 🔐 **Autenticação**

A API utiliza **JWT (JSON Web Tokens)** e **Google OAuth 2.0** para autenticação.

### **Google OAuth (Recomendado)**

Para autenticação via Google, use o fluxo OAuth:

```javascript
// 1. Obter ID Token do Google (frontend)
const { user } = await signInWithPopup(auth, googleProvider);
const idToken = await user.getIdToken();

// 2. Verificar token no backend
const response = await fetch('/api/auth/google/verify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: idToken })
});

const { data } = await response.json();
const { token, refreshToken } = data;
```

### **JWT Token**

Inclua o token JWT no header de todas as requisições autenticadas:

```
Authorization: Bearer <seu-jwt-token>
```

### **Refresh Token**

Para renovar o token JWT:

```javascript
const response = await fetch('/api/auth/refresh', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ refreshToken })
});
```

---

## 📤 **Formato de Resposta**

Todas as respostas seguem o padrão:

### **Sucesso:**
```json
{
  "success": true,
  "data": {},
  "message": "Mensagem opcional"
}
```

### **Erro:**
```json
{
  "success": false,
  "error": "Mensagem de erro",
  "details": {}
}
```

---

## ❌ **Códigos de Erro**

- `400` - Bad Request (dados inválidos)
- `401` - Unauthorized (não autenticado)
- `403` - Forbidden (sem permissão)
- `404` - Not Found (recurso não encontrado)
- `422` - Unprocessable Entity (erro de validação)
- `500` - Internal Server Error (erro interno)

---

## 🔍 **Filtros e Paginação**

Muitos endpoints suportam:

- `page`: Número da página (padrão: 1)
- `limit`: Itens por página (padrão: 20)
- `search`: Busca textual
- `sort`: Campo para ordenação
- `order`: Direção da ordenação (asc/desc)

**Exemplo:**
```
GET /api/forms?page=2&limit=10&search=expedição&sort=createdAt&order=desc
```

---

## 🔐 **Permissões**

### **Roles Disponíveis:**

- `admin`: Acesso total
- `manager`: Gerenciamento de formulários e usuários
- `user`: Criação e submissão de formulários
- `viewer`: Apenas visualização

### **Controle de Acesso:**

```typescript
// Middleware de autenticação
authenticateToken: Verifica se o token JWT é válido

// Middleware de autorização
requireRole(['admin', 'manager']): Verifica se o usuário tem role necessária
```

---

## 📚 **Documentação por Módulo**

- **[🔐 Autenticação](./auth.md)** - Login, OAuth, JWT, Refresh Token
- **[📝 Formulários](./forms.md)** - CRUD de formulários, FormBuilder
- **[📊 Submissões](./submissions.md)** - CRUD de submissões, aprovação
- **[🏢 Setores](./sectors.md)** - Gestão de setores organizacionais
- **[👥 Usuários](./users.md)** - Gerenciamento de usuários
- **[⚙️ Administração](./admin.md)** - Dashboard, configurações, logs
- **[💰 JAPFinance](./japfinance.md)** - Solicitações, orçamento, compliance e pagamentos
- **[🏦 Centros de Custo](./cost-centers.md)** - Gestão de departamentos e centros de custo
- **[🔐 Governança Financeira](./governance.md)** - Auditoria, alertas, políticas e solicitações

## 📱 **Documentação de Aplicações**

- **[🖥️ Sistema Admin](../applications/frontend.md)** - Aplicação administrativa completa
- **[📊 Dashboard Principal](../applications/dashboard-page.md)** - Página principal com métricas dinâmicas
- **[📱 Dashboard App](../applications/dashboard-app.md)** - Aplicação específica de dashboard
- **[📝 Submission App](../applications/submission-app.md)** - Aplicação de submissão de formulários
- **[💰 JAPFinance App](../applications/japfinance-app.md)** - Módulo de Contas a Pagar

---

## 🚀 **Exemplos de Uso**

### **Requisição Básica com Autenticação**

```javascript
const token = localStorage.getItem('jwt_token');

const response = await fetch('/api/forms', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
```

### **Requisição com Parâmetros**

```javascript
const params = new URLSearchParams({
  page: '1',
  limit: '10',
  search: 'expedição',
  isPublished: 'true'
});

const response = await fetch(`/api/forms?${params}`);
```

### **Upload de Arquivos**

```javascript
const formData = new FormData();
formData.append('file', file);
formData.append('submissionId', '123');

const response = await fetch('/api/files/upload', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});
```

---

Para mais informações, consulte a documentação específica de cada módulo ou entre em contato com a equipe de desenvolvimento.
