# 🔍 Diagnóstico e Correção de Problemas de URLs da API

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Sintomas do Problema](#sintomas-do-problema)
3. [Tipos de Problemas](#tipos-de-problemas)
4. [Diagnóstico Passo a Passo](#diagnóstico-passo-a-passo)
5. [Correção Passo a Passo](#correção-passo-a-passo)
6. [Padrões Corretos](#padrões-corretos)
7. [Checklist de Verificação](#checklist-de-verificação)
8. [Exemplos Práticos](#exemplos-práticos)

---

## 🎯 Visão Geral

Este documento descreve como diagnosticar e corrigir problemas relacionados à construção de URLs da API, especialmente a **duplicação do prefixo `/api`** que resulta em URLs incorretas como `http://localhost:3001/api/api/forms`.

### Causa Raiz
O problema ocorre quando:
- O `baseURL` já termina com `/api` (ex: `http://localhost:3001/api`)
- Os endpoints também começam com `/api` (ex: `/api/forms`)
- Resultado: URL final = `http://localhost:3001/api` + `/api/forms` = `http://localhost:3001/api/api/forms` ❌

---

## 🔴 Sintomas do Problema

### 1. Erros 404 (Rota não encontrada)
```
GET http://localhost:3001/api/api/forms 404 (Not Found)
```

### 2. Erros no Console do Navegador
```javascript
Failed to fetch
NetworkError when attempting to fetch resource
```

### 3. Dados não Carregam
- Formulários não aparecem
- Listas vazias
- Loading infinito
- Erros silenciosos

### 4. Logs do Backend
```
⚠️ [Backend] Rota não encontrada: /api/api/forms
```

### 5. Erros de Autenticação (401/403)
```
401 Unauthorized
403 Forbidden
Token não fornecido
```

---

## 🔧 Tipos de Problemas

### Problema 1: Duplicação de `/api` em URLs
**Causa:** `baseURL` termina com `/api` e endpoints também começam com `/api`  
**Sintoma:** URLs como `http://localhost:3001/api/api/forms` (404)  
**Severidade:** 🔴 Alta

### Problema 2: Falta de Header de Autorização
**Causa:** Chamadas `fetch()` ou `ApiClient` sem incluir `Authorization` header  
**Sintoma:** Erros 401/403, "Token não fornecido"  
**Severidade:** 🔴 Alta

### Problema 3: URLs Hardcoded
**Causa:** URLs de outras aplicações ou serviços escritas diretamente no código  
**Sintoma:** Não funciona em produção ou outros ambientes  
**Severidade:** 🟡 Média

### Problema 4: Inconsistência entre Serviços
**Causa:** Alguns serviços usam `ApiClient`, outros usam `fetch` direto  
**Sintoma:** Comportamento inconsistente, difícil manutenção  
**Severidade:** 🟢 Baixa

---

## 🔍 Diagnóstico Passo a Passo

### Passo 1: Verificar a Configuração do baseURL

**Arquivos a verificar:**
- `{app}/src/utils/constants.ts`
- `{app}/src/services/{serviceName}.ts`
- `shared/utils/config.ts` (para apps que usam shared)

**Comando de busca:**
```bash
# Buscar configurações de baseURL
grep -r "baseURL\|API_BASE_URL\|VITE_API_BASE_URL" {app}/src --include="*.ts" --include="*.tsx"
```

**O que verificar:**
```typescript
// ✅ CORRETO:
const API_BASE_URL = 'http://localhost:3001/api'

// ❌ INCORRETO:
const API_BASE_URL = 'http://localhost:3001'  // Falta /api
```

---

### Passo 2: Verificar Endpoints nos Serviços

**Arquivos a verificar:**
- Todos os arquivos em `{app}/src/services/`
- Componentes que fazem chamadas diretas com `fetch()`

**Comando de busca:**
```bash
# Buscar endpoints que começam com /api
grep -r "'/api/\|"/api/\|`/api/" {app}/src --include="*.ts" --include="*.tsx"
```

**Problemas comuns:**

#### 2.1. Uso de ApiClient com endpoints incorretos
```typescript
// ❌ ERRADO:
const response = await apiClient.get('/api/forms')
// URL final: http://localhost:3001/api/api/forms

// ✅ CORRETO:
const response = await apiClient.get('/forms')
// URL final: http://localhost:3001/api/forms
```

#### 2.2. Uso de fetch direto com baseURL
```typescript
// ❌ ERRADO:
const response = await fetch(`${API_BASE_URL}/api/forms`)
// API_BASE_URL = "http://localhost:3001/api"
// URL final: http://localhost:3001/api/api/forms

// ✅ CORRETO:
const response = await fetch(`${API_BASE_URL}/forms`)
// URL final: http://localhost:3001/api/forms
```

#### 2.3. Uso de apiUrl.build() com /api
```typescript
// ❌ ERRADO:
apiUrl.build('/api/forms')
// URL final: http://localhost:3001/api/api/forms

// ✅ CORRETO:
apiUrl.build('/forms')
// OU usar função específica:
apiUrl.forms.list()
```

---

### Passo 3: Verificar Funções Helper (apiUrl, etc.)

**Arquivo principal:**
- `shared/utils/config.ts` (se o app usa shared)

**O que verificar:**
```typescript
// ❌ ERRADO:
export const apiUrl = {
  forms: {
    list: () => apiUrl.build('/api/forms'),  // Duplicação!
  }
}

// ✅ CORRETO:
export const apiUrl = {
  forms: {
    list: () => apiUrl.build('/forms'),  // Sem /api
  }
}
```

---

### Passo 4: Verificar Hooks e Custom Hooks

**Arquivos a verificar:**
- `{app}/src/hooks/use*.ts`
- Componentes que usam hooks customizados

**Comando:**
```bash
grep -r "useGetWithConfig\|usePostWithConfig\|useApiWithConfig" {app}/src --include="*.ts" --include="*.tsx" -A 2
```

**Exemplo:**
```typescript
// ❌ ERRADO:
const { data } = useGetWithConfig('/api/public/forms')

// ✅ CORRETO:
const { data } = useGetWithConfig('/public/forms')
```

---

### Passo 5: Verificar Console do Navegador

1. Abra as **Ferramentas de Desenvolvedor** (F12)
2. Vá para a aba **Network**
3. Filtre por **XHR** ou **Fetch**
4. Procure por requisições com status **404**
5. Verifique a URL completa na coluna **Request URL**

**URLs incorretas terão:**
```
http://localhost:3001/api/api/...
```

---

### Passo 6: Verificar Logs do Backend

**O que procurar nos logs:**
```
⚠️ [Backend] Rota não encontrada: /api/api/forms
```

Isso confirma que o frontend está enviando URLs com `/api` duplicado.

---

## ✅ Correção Passo a Passo

### Correção 1: Configuração de baseURL

**Arquivo:** `{app}/src/utils/constants.ts` ou similar

```typescript
// ✅ Garantir que baseURL termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

export const API_CONFIG = {
  baseURL: getApiBaseURL(),  // ✅ Sempre termina com /api
  timeout: 10000,
}
```

---

### Correção 2: Endpoints em Serviços (ApiClient)

**Arquivo:** `{app}/src/services/{serviceName}.ts`

```typescript
// ❌ ANTES:
class FormService {
  async getForms() {
    return await this.apiClient.get('/api/forms')  // ❌
  }
}

// ✅ DEPOIS:
class FormService {
  async getForms() {
    return await this.apiClient.get('/forms')  // ✅ Sem /api
  }
}
```

**Padrão correto:**
- BaseURL: `http://localhost:3001/api`
- Endpoint: `/forms`
- URL final: `http://localhost:3001/api/forms` ✅

---

### Correção 3: Endpoints em Fetch Direto

**Arquivo:** Qualquer arquivo que use `fetch()` diretamente

```typescript
// ❌ ANTES:
const response = await fetch(`${API_BASE_URL}/api/forms`, {
  headers: { 'Authorization': `Bearer ${token}` }
})

// ✅ DEPOIS:
const response = await fetch(`${API_BASE_URL}/forms`, {  // ✅ Sem /api
  headers: { 'Authorization': `Bearer ${token}` }
})
```

---

### Correção 4: Funções Helper (apiUrl)

**Arquivo:** `shared/utils/config.ts`

```typescript
// ❌ ANTES:
export const apiUrl = {
  auth: {
    login: () => apiUrl.build('/api/auth/login'),  // ❌
  },
  forms: {
    list: () => apiUrl.build('/api/forms'),  // ❌
  }
}

// ✅ DEPOIS:
export const apiUrl = {
  auth: {
    login: () => apiUrl.build('/auth/login'),  // ✅
  },
  forms: {
    list: () => apiUrl.build('/forms'),  // ✅
  }
}
```

**Regra:** Remover `/api` do início de TODOS os endpoints, pois o `APP_CONFIG.API_BASE_URL` já contém `/api`.

---

### Correção 5: Hooks Customizados

**Arquivo:** Componentes que usam hooks

```typescript
// ❌ ANTES:
const { data: forms } = useGetWithConfig('/api/public/forms', { immediate: true })

// ✅ DEPOIS:
const { data: forms } = useGetWithConfig('/public/forms', { immediate: true })
```

---

### Correção 6: Falta de Header de Autorização

#### 6.1: Criar Função Helper para Headers

**Arquivo:** Componentes ou serviços que usam `fetch()` diretamente

```typescript
// ✅ Criar função helper no componente
const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('japhub_token')
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  }
}
```

#### 6.2: Usar Helper em Todas as Chamadas

```typescript
// ❌ ANTES:
const response = await fetch(`${API_BASE_URL}/forms`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
    // ❌ Falta Authorization
  },
  body: JSON.stringify(data)
})

// ✅ DEPOIS:
const response = await fetch(`${API_BASE_URL}/forms`, {
  method: 'POST',
  headers: getAuthHeaders(), // ✅ Inclui Authorization automaticamente
  body: JSON.stringify(data)
})
```

#### 6.3: Preferir ApiClient quando Possível

**Prefira usar `ApiClient` ou serviços que já incluem autenticação:**

```typescript
// ❌ EVITAR: fetch direto quando há serviço disponível
const response = await fetch(`${API_BASE_URL}/forms`, {
  headers: getAuthHeaders()
})

// ✅ PREFERIR: Usar serviço existente
const forms = await formService.getForms() // Já inclui autenticação
```

**Endpoints que requerem autenticação:**
- `POST /api/audit` - Requer `authenticateToken`
- `GET /api/forms/:formId/columns` - Requer `authenticateToken`
- `POST /api/forms/:formId/columns` - Requer `authenticateToken` + `requireRole(['admin', 'manager'])`
- `PUT /api/forms/:formId/columns/:columnId` - Requer `authenticateToken` + `requireRole(['admin', 'manager'])`
- `DELETE /api/forms/:formId/columns/:columnId` - Requer `authenticateToken` + `requireRole(['admin', 'manager'])`
- `POST /api/submissions` - Requer `authenticateToken`

---

### Correção 7: URLs Hardcoded

#### 7.1: Usar Configuração Compartilhada

**Arquivo:** Componentes com URLs de outras aplicações

```typescript
// ❌ ANTES:
<a href={`http://localhost:5174/form/${formId}`}>

// ✅ DEPOIS:
import { APP_CONFIG } from '@japhub/shared';
<a href={`${APP_CONFIG.SUBMISSION_URL}/form/${formId}`}>
```

#### 7.2: Usar Helpers de Redirecionamento

```typescript
// ✅ PREFERIR: Usar helpers quando disponível
import { redirectTo } from '@japhub/shared';

// Para redirecionamento programático
redirectTo.submission();

// Para links, usar APP_CONFIG
const submissionUrl = `${APP_CONFIG.SUBMISSION_URL}/form/${formId}`;
```

#### 7.3: Verificar Rotas das Outras Aplicações

**Importante:** Verificar qual é a rota correta na aplicação de destino:

```typescript
// submission-app usa: /form/:id (não /forms/submit/:id)
// ✅ CORRETO:
href={`${APP_CONFIG.SUBMISSION_URL}/form/${form.id}`}

// Verificar no App.tsx da aplicação de destino:
// submission-app/src/App.tsx: <Route path="/form/:id" element={<FormFill />} />
```

---

## 📐 Padrões Corretos

### Padrão 1: ApiClient (shared/services/ApiClient.ts)

```typescript
// Configuração
const apiClient = new ApiClient({
  baseURL: 'http://localhost:3001/api',  // ✅ Termina com /api
  timeout: 10000
})

// Uso
await apiClient.get('/forms')              // ✅ Sem /api
await apiClient.post('/submissions', data) // ✅ Sem /api
await apiClient.get('/dashboard/stats')    // ✅ Sem /api
```

---

### Padrão 2: Fetch Direto com API_BASE_URL

```typescript
// Configuração
const API_BASE_URL = 'http://localhost:3001/api'  // ✅ Termina com /api

// Uso
await fetch(`${API_BASE_URL}/forms`)              // ✅ Sem /api
await fetch(`${API_BASE_URL}/submissions`, {...}) // ✅ Sem /api
```

---

### Padrão 3: apiUrl Helper (shared/utils/config.ts)

```typescript
// Configuração
APP_CONFIG.API_BASE_URL = 'http://localhost:3001/api'  // ✅ Termina com /api

// Definição
export const apiUrl = {
  forms: {
    list: () => apiUrl.build('/forms'),  // ✅ Sem /api
  }
}

// Uso
await fetch(apiUrl.forms.list())  // ✅ Retorna: http://localhost:3001/api/forms
```

---

### Padrão 4: Hooks Customizados

```typescript
// Configuração do hook (interno)
const API_BASE_URL = 'http://localhost:3001/api'  // ✅ Termina com /api

// Uso no componente
const { data } = useGetWithConfig('/public/forms')  // ✅ Sem /api
```

---

## ✅ Checklist de Verificação

Use este checklist ao revisar cada aplicação:

### 🔹 Configuração Base
- [ ] `API_BASE_URL` ou `baseURL` termina com `/api`
- [ ] Função `getApiBaseURL()` garante que sempre termine com `/api`
- [ ] Variáveis de ambiente configuradas corretamente

### 🔹 Serviços (ApiClient)
- [ ] Nenhum endpoint começa com `/api`
- [ ] Todos os endpoints começam com `/` (barra inicial)
- [ ] Exemplos: `/forms`, `/submissions`, `/dashboard/stats`

### 🔹 Fetch Direto
- [ ] Nenhum `fetch()` usa `${API_BASE_URL}/api/...`
- [ ] Todos usam `${API_BASE_URL}/...` (sem `/api` duplicado)
- [ ] Headers de autenticação incluídos quando necessário

### 🔹 Helpers (apiUrl)
- [ ] Nenhuma função passa `/api/...` para `apiUrl.build()`
- [ ] Todas as funções passam endpoints sem `/api`
- [ ] Funções específicas criadas para endpoints comuns

### 🔹 Hooks Customizados
- [ ] Nenhum hook recebe endpoint com `/api/...`
- [ ] Todos recebem endpoints sem `/api`
- [ ] Documentação dos hooks atualizada

### 🔹 Componentes
- [ ] Nenhum componente usa endpoints com `/api/...`
- [ ] Todos usam serviços ou helpers corretos
- [ ] Sem chamadas diretas com URLs hardcoded

### 🔹 Autenticação
- [ ] Todas as chamadas `fetch()` incluem `Authorization` header
- [ ] Função helper `getAuthHeaders()` criada e usada
- [ ] Preferência por `ApiClient` ou serviços que incluem auth automaticamente
- [ ] Token é obtido de `localStorage.getItem('japhub_token')`

### 🔹 URLs de Outras Aplicações
- [ ] Nenhuma URL hardcoded de outras apps
- [ ] Uso de `APP_CONFIG.SUBMISSION_URL`, `APP_CONFIG.DASHBOARD_URL`, etc.
- [ ] Uso de helpers `redirectTo.*` quando apropriado
- [ ] Rotas das outras aplicações verificadas e corretas

### 🔹 Testes
- [ ] Console do navegador sem erros 404
- [ ] Console do navegador sem erros 401/403
- [ ] Network tab mostra URLs corretas
- [ ] Network tab mostra headers `Authorization` presentes
- [ ] Dados carregam corretamente
- [ ] Backend recebe requisições nas rotas corretas
- [ ] Backend não reporta "Token não fornecido"

---

## 💡 Exemplos Práticos

### Exemplo 1: Dashboard App - FormService

**❌ ANTES (Incorreto):**
```typescript
// dashboard-app/src/services/formService.ts
class FormService {
  async getForms() {
    const response = await sharedApiClient.get<Form[]>('/api/forms');
    // ❌ URL final: http://localhost:3001/api/api/forms
    return response || [];
  }
}
```

**✅ DEPOIS (Correto):**
```typescript
// dashboard-app/src/services/formService.ts
class FormService {
  async getForms() {
    const response = await sharedApiClient.get<Form[]>('/forms');
    // ✅ URL final: http://localhost:3001/api/forms
    return response || [];
  }
}
```

---

### Exemplo 2: Submission App - Home Page

**❌ ANTES (Incorreto):**
```typescript
// submission-app/src/pages/Home.tsx
const { data: formsData } = useGetWithConfig<Form[]>('/api/public/forms', { immediate: true })
// ❌ URL final: http://localhost:3001/api/api/public/forms
```

**✅ DEPOIS (Correto):**
```typescript
// submission-app/src/pages/Home.tsx
const { data: formsData } = useGetWithConfig<Form[]>('/public/forms', { immediate: true })
// ✅ URL final: http://localhost:3001/api/public/forms
```

---

### Exemplo 3: Shared - apiUrl Helper

**❌ ANTES (Incorreto):**
```typescript
// shared/utils/config.ts
export const apiUrl = {
  auth: {
    login: () => apiUrl.build('/api/auth/login'),
    // ❌ URL final: http://localhost:3001/api/api/auth/login
  },
  forms: {
    list: () => apiUrl.build('/api/forms'),
    // ❌ URL final: http://localhost:3001/api/api/forms
  }
}
```

**✅ DEPOIS (Correto):**
```typescript
// shared/utils/config.ts
export const apiUrl = {
  auth: {
    login: () => apiUrl.build('/auth/login'),
    // ✅ URL final: http://localhost:3001/api/auth/login
  },
  forms: {
    list: () => apiUrl.build('/forms'),
    // ✅ URL final: http://localhost:3001/api/forms
  }
}
```

---

### Exemplo 4: Fetch Direto com Autenticação

**❌ ANTES (Incorreto):**
```typescript
// Qualquer arquivo
const API_BASE_URL = 'http://localhost:3001/api'

const response = await fetch(`${API_BASE_URL}/api/forms`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
// ❌ URL final: http://localhost:3001/api/api/forms
```

**✅ DEPOIS (Correto):**
```typescript
// Qualquer arquivo
const API_BASE_URL = 'http://localhost:3001/api'

const response = await fetch(`${API_BASE_URL}/forms`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
// ✅ URL final: http://localhost:3001/api/forms
```

---

## 🔧 Comandos Úteis

### Buscar Problemas Potenciais

```bash
# Buscar endpoints que começam com /api (provável problema)
grep -r "'/api/\|"/api/\|`/api/" {app}/src --include="*.ts" --include="*.tsx"

# Buscar configurações de baseURL
grep -r "baseURL\|API_BASE_URL" {app}/src --include="*.ts" --include="*.tsx"

# Buscar uso de apiUrl.build com /api
grep -r "apiUrl\.build('/api/" {app}/src --include="*.ts" --include="*.tsx"

# Buscar fetch direto
grep -r "fetch(" {app}/src --include="*.ts" --include="*.tsx" | grep "API_BASE_URL\|baseURL"

# Buscar fetch sem Authorization header
grep -r "fetch(" {app}/src --include="*.ts" --include="*.tsx" -A 5 | grep -B 2 -A 3 "headers" | grep -v "Authorization"

# Buscar URLs hardcoded
grep -r "http://localhost\|https://" {app}/src --include="*.ts" --include="*.tsx" | grep -v "node_modules\|\.env\|viacep\|placeholder\|googleapis\|fonts"

# Buscar localhost em href ou links
grep -r "href=.*localhost\|href=.*http://" {app}/src --include="*.tsx" --include="*.ts"
```

---

## 📝 Resumo das Regras

### ✅ Regra de Ouro

> **O `baseURL` SEMPRE deve terminar com `/api`, e os endpoints NUNCA devem começar com `/api`.**

### Fórmula
```
URL Final = baseURL + endpoint
Onde:
- baseURL = "http://localhost:3001/api"  ✅
- endpoint = "/forms"  ✅ (sem /api)
- Resultado = "http://localhost:3001/api/forms"  ✅
```

### ❌ Erros Comuns

1. **baseURL sem /api:**
   - `baseURL = "http://localhost:3001"`
   - `endpoint = "/api/forms"`
   - ❌ Funciona, mas inconsistente

2. **baseURL com /api + endpoint com /api:**
   - `baseURL = "http://localhost:3001/api"`
   - `endpoint = "/api/forms"`
   - ❌ **DUPLICAÇÃO!** `http://localhost:3001/api/api/forms`

3. **baseURL sem /api + endpoint sem /api:**
   - `baseURL = "http://localhost:3001"`
   - `endpoint = "/forms"`
   - ❌ URL errada: `http://localhost:3001/forms` (falta /api)

---

## 🎯 Conclusão

Seguindo este guia, você pode:
1. ✅ Identificar rapidamente problemas de URL
2. ✅ Corrigir de forma sistemática
3. ✅ Prevenir problemas futuros
4. ✅ Manter consistência entre apps

**Lembre-se:** A consistência é a chave. Sempre use o mesmo padrão em todos os lugares!

---

## 📚 Referências

- [Documentação do ApiClient](../../shared/services/ApiClient.ts)
- [Configuração Compartilhada](../../shared/utils/config.ts)
- [Guia de Integração API](../../developer-guide/api-reference.md)

---

## 📊 Resumo de Problemas Encontrados e Corrigidos

### Dashboard App - Problemas Corrigidos

#### ✅ Problema 1: Duplicação de `/api` em URLs
- **Status:** ✅ Corrigido
- **Arquivos:** `shared/utils/config.ts`, `dashboard-app/src/pages/FormTablePage.tsx`
- **Correções:**
  - Removido `/api` de todos os endpoints em `apiUrl` helper
  - Adicionada função `apiUrl.audit.log()`
  - Corrigido uso de `apiUrl.build('/api/audit')` para `apiUrl.audit.log()`

#### ✅ Problema 2: Falta de Authorization Header
- **Status:** ✅ Corrigido
- **Arquivos:** `dashboard-app/src/pages/FormTablePage.tsx`
- **Correções:**
  - Criada função helper `getAuthHeaders()`
  - Adicionado `Authorization` header em:
    - Buscar colunas customizadas (linha 324)
    - Criar submissão (linha 747)
    - Criar coluna (linha 855)
    - Deletar coluna (linha 892)
    - Atualizar coluna (linha 930)
    - Audit log (linha 386)

#### ✅ Problema 3: URL Hardcoded
- **Status:** ✅ Corrigido
- **Arquivos:** `dashboard-app/src/pages/forms/ManageForms.tsx`
- **Correções:**
  - Substituído `http://localhost:5174/forms/submit/${form.id}`
  - Por `${APP_CONFIG.SUBMISSION_URL}/form/${form.id}`
  - Corrigida rota: `/form/:id` (não `/forms/submit/:id`)

---

**Última atualização:** 2025-01-06  
**Versão:** 1.1.0

