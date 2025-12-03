# 🔐 **AUTENTICAÇÃO - API JAPHub**

Esta seção descreve o sistema de autenticação da API JAPHub, incluindo OAuth Google e JWT.

---

## 🔑 **Tipos de Autenticação**

### **1. Google OAuth 2.0 (Recomendado)**

O sistema utiliza Google OAuth para autenticação de usuários corporativos.

#### **POST /auth/google/verify**

Verifica um ID Token do Google e retorna JWT do sistema.

**Body:**
```json
{
  "token": "google-id-token"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "email": "usuario@japura.com.br",
      "name": "Nome do Usuário",
      "role": "user",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

> ℹ️ O login por email/senha não emite refresh token. Caso precise de renovação automática de sessão, utilize o fluxo Google OAuth, que retorna `refreshToken`.

**Códigos de Erro:**
- `400` - Token não fornecido
- `400` - Token inválido
- `400` - Email não verificado
- `403` - Domínio não autorizado

---

### **2. Login Tradicional (Legado)**

Para compatibilidade, ainda suporta login com email/senha.

#### **POST /auth/login**

Realiza login tradicional com email e senha.

**Body:**
```json
{
  "email": "admin@japura.com.br",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "email": "admin@japura.com.br",
      "name": "Administrador",
      "role": "admin",
      "department": "TI",
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-02-10T08:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Códigos de Erro:**
- `400` - Email e senha são obrigatórios
- `401` - Credenciais inválidas
- `401` - Conta desativada

---

## 🔄 **Renovação de Token**

#### **POST /auth/refresh**

Renova um token JWT usando o refresh token.

**Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Códigos de Erro:**
- `400` - Refresh token não fornecido
- `401` - Refresh token inválido ou usuário não encontrado

---

## 👤 **Dados do Usuário**

#### **GET /auth/me**

Retorna dados do usuário autenticado.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "email": "usuario@japura.com.br",
    "name": "Nome do Usuário",
    "role": "user",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Códigos de Erro:**
- `401` - Token de acesso necessário
- `401` - Token inválido ou expirado
- `404` - Usuário não encontrado ou inativo

---

## 🚪 **Logout**

#### **POST /auth/logout**

Realiza logout do sistema (principalmente para limpeza de estado no cliente).

**Response:**
```json
{
  "success": true,
  "message": "Logout realizado com sucesso"
}
```

---

## 🔧 **Configuração**

### **Variáveis de Ambiente**

```env
# Google OAuth
GOOGLE_CLIENT_ID=seu-google-client-id
ALLOWED_DOMAINS=japura.com.br,outro-dominio.com

# JWT
JWT_SECRET=sua-chave-secreta-jwt-muito-forte-aqui

# Domínios Permitidos
FRONTEND_URL=http://localhost:3000
```

### **Domínios Permitidos**

O sistema valida automaticamente o domínio do email:
- **Produção:** Apenas `@japura.com.br`
- **Desenvolvimento:** Configurável via `ALLOWED_DOMAINS`

---

## 🛡️ **Segurança**

### **JWT Token**
- **Expiração:** 8 horas
- **Algoritmo:** HS256
- **Payload:** `{ userId, email, role }`

### **Refresh Token**
- **Expiração:** 7 dias
- **Tipo:** `{ userId, type: 'refresh' }`

### **Validações**
- ✅ **Domínio de email** verificado
- ✅ **Email verificado** pelo Google
- ✅ **Usuário ativo** no sistema
- ✅ **Token válido** e não expirado

---

## 📱 **Fluxo de Autenticação (Frontend)**

### **1. Login com Google**

```javascript
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

const provider = new GoogleAuthProvider();
const { user } = await signInWithPopup(auth, provider);
const idToken = await user.getIdToken();

// Enviar para backend
const response = await fetch('/api/auth/google/verify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: idToken })
});

const { data } = await response.json();
const { token, refreshToken } = data;

// Salvar tokens
localStorage.setItem('jwt_token', token);
localStorage.setItem('refresh_token', refreshToken);
```

### **2. Requisições Autenticadas**

```javascript
const token = localStorage.getItem('jwt_token');

const response = await fetch('/api/forms', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

### **3. Renovação Automática**

```javascript
const refreshToken = localStorage.getItem('refresh_token');

const response = await fetch('/api/auth/refresh', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ refreshToken })
});

const { success, accessToken } = await response.json();
if (success && accessToken) {
  localStorage.setItem('jwt_token', accessToken);
} else {
  throw new Error('Não foi possível renovar o token');
}
```

---

## 🚨 **Tratamento de Erros**

### **Token Expirado (401)**

```javascript
if (response.status === 401) {
  // Tentar renovar token
  const refreshToken = localStorage.getItem('refresh_token');
  
  if (refreshToken) {
    await refreshAuthToken();
    // Repetir requisição original
  } else {
    // Redirecionar para login
    window.location.href = '/login';
  }
}
```

### **Domínio Não Autorizado (403)**

```javascript
if (response.status === 403) {
  alert('Seu domínio de email não está autorizado a usar este sistema.');
  // Redirecionar para login
}
```

---

Para mais informações sobre outros endpoints, consulte a [documentação completa da API](./index.md).
