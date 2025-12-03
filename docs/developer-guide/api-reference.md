# 📚 Documentação da API - JAPHub

## 🔐 Autenticação

### **JWT Tokens**
- **Access Token:** Válido por 15 minutos
- **Refresh Token:** Válido por 7 dias
- **Header:** `Authorization: Bearer <access_token>`

### **Google OAuth**
- **Endpoint:** `/api/auth/google`
- **Callback:** `/api/auth/google/callback`
- **Scopes:** `profile`, `email`

## 🚀 Endpoints da API

### **🔐 Autenticação**

#### **POST /api/auth/login**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

#### **POST /api/auth/register**
```json
{
  "name": "João Silva",
  "email": "joao@example.com",
  "password": "password123"
}
```

#### **POST /api/auth/refresh**
```json
{
  "refreshToken": "refresh_token_here"
}
```

#### **GET /api/auth/profile**
- **Headers:** `Authorization: Bearer <token>`
- **Response:** Dados do usuário autenticado

#### **POST /api/auth/logout**
- **Headers:** `Authorization: Bearer <token>`

### **📝 Formulários**

#### **GET /api/forms**
- **Query:** `?page=1&limit=10&search=nome`
- **Response:** Lista de formulários

#### **POST /api/forms**
```json
{
  "name": "Formulário de Contato",
  "description": "Formulário para contato",
  "fields": [
    {
      "type": "text",
      "label": "Nome",
      "required": true
    }
  ]
}
```

#### **GET /api/forms/:id**
- **Response:** Detalhes do formulário

#### **PUT /api/forms/:id**
- **Body:** Dados atualizados do formulário

#### **DELETE /api/forms/:id**
- **Response:** Confirmação de exclusão

### **📊 Submissões**

#### **GET /api/submissions**
- **Query:** `?formId=123&status=pending&page=1`
- **Response:** Lista de submissões

#### **POST /api/submissions**
```json
{
  "formId": "123",
  "data": {
    "nome": "João Silva",
    "email": "joao@example.com"
  }
}
```

#### **GET /api/submissions/:id**
- **Response:** Detalhes da submissão

#### **PUT /api/submissions/:id/status**
```json
{
  "status": "approved",
  "comments": "Aprovado pelo supervisor"
}
```

### **👥 Usuários**

#### **GET /api/users**
- **Query:** `?role=approver&page=1`
- **Response:** Lista de usuários

#### **POST /api/users**
```json
{
  "name": "Maria Silva",
  "email": "maria@example.com",
  "role": "approver"
}
```

#### **GET /api/users/:id**
- **Response:** Detalhes do usuário

#### **PUT /api/users/:id**
- **Body:** Dados atualizados do usuário

### **📈 Dashboard**

#### **GET /api/dashboard/stats**
- **Response:** Estatísticas gerais
```json
{
  "totalForms": 25,
  "totalSubmissions": 150,
  "pendingApprovals": 12,
  "recentActivity": [...]
}
```

#### **GET /api/dashboard/activity**
- **Query:** `?limit=20&type=submission`
- **Response:** Atividade recente

## 🔧 Configuração

### **Variáveis de Ambiente**
```bash
# Backend
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

# Frontend
# ⚠️ IMPORTANTE: O baseURL deve sempre terminar com /api
VITE_API_BASE_URL=http://localhost:3001/api
VITE_GOOGLE_CLIENT_ID=your-client-id
```

### **CORS**
- **Origins permitidos:** `http://localhost:3000`, `http://localhost:3002`
- **Métodos:** `GET`, `POST`, `PUT`, `DELETE`
- **Headers:** `Content-Type`, `Authorization`

## 🧪 Testando a API

### **1. Teste de Conectividade**
```bash
# Testar se a API está funcionando
curl http://localhost:3001/api/health
```

### **2. Teste de Autenticação**
```bash
# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

### **3. Teste de Formulários**
```bash
# Listar formulários
curl -H "Authorization: Bearer <token>" \
  http://localhost:3001/api/forms
```

## 📊 Códigos de Status

### **Sucesso**
- **200:** OK
- **201:** Criado
- **204:** Sem conteúdo

### **Erro do Cliente**
- **400:** Requisição inválida
- **401:** Não autorizado
- **403:** Proibido
- **404:** Não encontrado
- **422:** Dados inválidos

### **Erro do Servidor**
- **500:** Erro interno
- **503:** Serviço indisponível

## 🔒 Segurança

### **Rate Limiting**
- **Limite:** 100 requests por minuto por IP
- **Headers:** `X-RateLimit-Limit`, `X-RateLimit-Remaining`

### **Validação**
- **JWT:** Tokens válidos e não expirados
- **Input:** Validação de dados de entrada
- **SQL Injection:** Proteção com Prisma ORM

### **Headers de Segurança**
- **HSTS:** Força HTTPS em produção
- **CSP:** Content Security Policy
- **X-Frame-Options:** Previne clickjacking
- **X-Content-Type-Options:** Previne MIME sniffing

## 📚 Exemplos de Uso

### **Frontend (React)**
```typescript
import { ApiClient } from '@japhub/shared';

// ⚠️ IMPORTANTE: baseURL deve terminar com /api, endpoints NÃO devem começar com /api
const apiClient = new ApiClient({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001/api',
  timeout: 10000
});

// O ApiClient já adiciona Authorization automaticamente quando o token está salvo em localStorage

// Buscar formulários
const forms = await apiClient.get('/forms'); // ✅ Endpoint sem /api no início
// URL final: http://localhost:3001/api/forms

// Criar submissão
const submission = await apiClient.post('/submissions', {
  formId: '123',
  data: { nome: 'João', email: 'joao@example.com' }
});
```

### **Dashboard (React)**
```typescript
// Buscar estatísticas
const stats = await apiClient.get('/dashboard/stats');

// Buscar atividade
const activity = await apiClient.get('/dashboard/activity');
```

## 🚨 Troubleshooting

### **Erro 401: Unauthorized**
1. Verifique se o token está válido
2. Confirme se o token não expirou
3. Verifique o header Authorization

### **Erro 500: Internal Server Error**
1. Verifique os logs do backend
2. Confirme se o banco de dados está conectado
3. Verifique as variáveis de ambiente

### **Erro CORS**
1. Verifique se a origem está permitida
2. Confirme se o backend está rodando
3. Verifique as configurações de CORS
