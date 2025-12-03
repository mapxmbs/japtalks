# 🔧 Correção de URLs e Endpoints da API

**Data:** 06/11/2025  
**Tipo:** Correção de Bug  
**Status:** ✅ Resolvido

---

## 📋 Resumo Executivo

Foi identificado e corrigido um problema de inconsistência na construção de URLs dos endpoints da API no frontend. Os serviços estavam usando diferentes padrões para o `baseURL` e endpoints, causando erros 404 e requisições falhando.

---

## 🐛 Problema Identificado

### **Sintomas:**
- Requisições retornando 404 (Not Found)
- Erros de "Rota não encontrada" no backend
- Falha ao criar e salvar formulários
- Inconsistência entre diferentes serviços do frontend

### **Causa Raiz:**
1. **Inconsistência no `baseURL`:** Alguns serviços usavam `http://localhost:3001` enquanto outros esperavam `http://localhost:3001/api`
2. **Duplicação do prefixo `/api`:** Endpoints começavam com `/api/...` quando o `baseURL` já incluía `/api`, resultando em URLs como `http://localhost:3001/api/api/forms`
3. **Falta de padronização:** Cada serviço tinha sua própria lógica para construir URLs

### **Exemplo do Problema:**
```typescript
// ❌ ANTES (INCORRETO)
const API_BASE_URL = 'http://localhost:3001'; // Sem /api
const endpoint = '/api/forms'; // Com /api
// URL final: http://localhost:3001/api/forms ✅ (funcionava por acaso)

// OU pior:
const API_BASE_URL = 'http://localhost:3001/api'; // Com /api
const endpoint = '/api/forms'; // Com /api novamente
// URL final: http://localhost:3001/api/api/forms ❌ (404)
```

---

## ✅ Solução Implementada

### **Padrão Unificado:**

Todos os serviços agora seguem o mesmo padrão:
- **`baseURL` sempre termina com `/api`**
- **Endpoints NUNCA começam com `/api`**

### **Função Auxiliar Criada:**

Criada função `getApiBaseURL()` em todos os serviços para garantir consistência:

```typescript
// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};
```

### **Configuração Global:**

Atualizado `shared/utils/config.ts` para garantir que o fallback inclua `/api`:

```typescript
export const APP_CONFIG = {
  // ✅ Agora sempre inclui /api no fallback
  API_BASE_URL: getEnvVar('VITE_API_BASE_URL', 'REACT_APP_API_BASE_URL', 'http://localhost:3001/api'),
  // ...
};
```

---

## 📝 Arquivos Corrigidos

### **1. Configuração Base**
- ✅ `shared/utils/config.ts` - Fallback atualizado para incluir `/api`

### **2. Serviços do Dashboard App**

#### **Usando `sharedApiClient`:**
- ✅ `dashboard-app/src/services/sharedApiClient.ts` - Função auxiliar adicionada

#### **Usando `ApiClient` diretamente:**
- ✅ `dashboard-app/src/services/approvalApi.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/...` → `/...`
- ✅ `dashboard-app/src/services/reportsApi.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/...` → `/...`
- ✅ `dashboard-app/src/services/dashboardApi.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/...` → `/...`

#### **Usando `fetch` diretamente:**
- ✅ `dashboard-app/src/services/sectorService.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/...` → `/...`
  - Autenticação adicionada em todos os métodos
- ✅ `dashboard-app/src/services/approvalService.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/...` → `/...`
- ✅ `dashboard-app/src/services/formStatsService.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/...` → `/...`
- ✅ `dashboard-app/src/services/googleAuth.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/...` → `/...`

#### **Páginas do Dashboard:**
- ✅ `dashboard-app/src/pages/forms/ManageForms.tsx`
  - Substituído `fetch` direto por `formService` e `sectorService`
- ✅ `dashboard-app/src/pages/FormApprovals.tsx`
  - BaseURL corrigido
  - Endpoint corrigido: `/api/forms` → `/forms`
  - Autenticação adicionada

### **3. Serviços do Submission App**

#### **Configuração:**
- ✅ `submission-app/src/utils/constants.ts`
  - BaseURL corrigido para incluir `/api`

#### **Serviços:**
- ✅ `submission-app/src/services/formApi.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/public/...` → `/public/...`
- ✅ `submission-app/src/services/submissionHistoryApi.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/public/...` → `/public/...`
- ✅ `submission-app/src/services/googleAuth.ts`
  - BaseURL corrigido
  - Endpoints ajustados: `/api/auth/...` → `/auth/...`

### **4. Serviços do Frontend**

#### **Componentes:**
- ✅ `frontend/src/components/auth/GoogleLogin.tsx`
  - URL hardcoded substituída por função `getApiBaseURL()`
  - Endpoint ajustado: `/api/auth/google/verify` → `/auth/google/verify`

### **5. Backend**

#### **Rotas:**
- ✅ `backend/src/index.ts`
  - Rota `GET /` adicionada para tratar requisições à raiz sem autenticação

---

## 🔍 Padrão Correto de URLs

### **Estrutura:**
```
baseURL: 'http://localhost:3001/api'
endpoint: '/forms'
URL final: 'http://localhost:3001/api/forms' ✅
```

### **Exemplos de Uso:**

#### **Com `ApiClient`:**
```typescript
const apiClient = new ApiClient({
  baseURL: 'http://localhost:3001/api', // ✅ Com /api
  timeout: 10000
});

// Endpoint sem /api
const forms = await apiClient.get('/forms'); // ✅ Correto
// URL final: http://localhost:3001/api/forms
```

#### **Com `fetch` direto:**
```typescript
const API_BASE_URL = 'http://localhost:3001/api'; // ✅ Com /api

// Endpoint sem /api
const response = await fetch(`${API_BASE_URL}/forms`); // ✅ Correto
// URL final: http://localhost:3001/api/forms
```

---

## 📊 Comparação Antes/Depois

### **Antes (Inconsistente):**
```typescript
// ❌ Serviço A
const API_BASE_URL = 'http://localhost:3001';
const endpoint = '/api/forms';
// URL: http://localhost:3001/api/forms (funcionava por acaso)

// ❌ Serviço B
const API_BASE_URL = 'http://localhost:3001/api';
const endpoint = '/api/forms';
// URL: http://localhost:3001/api/api/forms (404)

// ❌ Serviço C
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
const endpoint = '/api/forms';
// URL varia dependendo da variável de ambiente
```

### **Depois (Padronizado):**
```typescript
// ✅ Todos os serviços
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  if (envURL) {
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL(); // Sempre termina com /api
const endpoint = '/forms'; // Nunca começa com /api
// URL: http://localhost:3001/api/forms ✅
```

---

## 🧪 Testes Realizados

### **1. Teste de Criação de Formulário:**
```typescript
// Antes: ❌ 404 Not Found
// Depois: ✅ 201 Created
```

### **2. Teste de Listagem de Formulários:**
```typescript
// Antes: ❌ 404 Not Found
// Depois: ✅ 200 OK com lista de formulários
```

### **3. Teste de Endpoints do Dashboard:**
```typescript
// GET /api/dashboard/activity
// Antes: ❌ 404 Not Found
// Depois: ✅ 200 OK com atividades

// GET /api/dashboard/stats
// Antes: Funcionava por acaso
// Depois: ✅ Funciona consistentemente
```

---

## 📚 Impacto

### **Serviços Afetados:**
- ✅ `formService` - Criação, edição, exclusão de formulários
- ✅ `approvalApi` - Aprovações e rejeições
- ✅ `reportsApi` - Relatórios e gráficos
- ✅ `dashboardApi` - Estatísticas e atividades
- ✅ `sectorService` - Gestão de setores
- ✅ `approvalService` - Configuração de aprovações
- ✅ `formStatsService` - Estatísticas de formulários
- ✅ `googleAuth` - Autenticação Google

### **Benefícios:**
1. ✅ **Consistência:** Todos os serviços seguem o mesmo padrão
2. ✅ **Manutenibilidade:** Função centralizada facilita futuras mudanças
3. ✅ **Confiabilidade:** URLs sempre construídas corretamente
4. ✅ **Debugging:** Mais fácil identificar problemas de URL

---

## 🔄 Variáveis de Ambiente

### **Recomendação:**
```bash
# .env
VITE_API_BASE_URL=http://localhost:3001/api
```

### **Compatibilidade:**
A função `getApiBaseURL()` aceita:
- ✅ `http://localhost:3001/api` (recomendado)
- ✅ `http://localhost:3001` (será corrigido automaticamente)
- ✅ `http://localhost:3001/` (será corrigido automaticamente)

---

## 📖 Documentação Atualizada

- ✅ `docs/api-reference/index.md` - Base URL documentada
- ✅ `docs/developer-guide/api-reference.md` - Padrão de URLs atualizado
- ✅ Este documento - Registro completo da correção

---

## 🚀 Próximos Passos

1. ✅ **Testar todas as funcionalidades** afetadas
2. ✅ **Atualizar documentação** com o padrão correto
3. ⏳ **Considerar criar um hook/config centralizado** para todos os serviços (futuro)

---

## 📝 Notas Técnicas

### **Por que baseURL com /api?**
- O backend Express monta as rotas com prefixo `/api`
- É mais seguro e explícito incluir `/api` no baseURL
- Facilita a migração para diferentes ambientes

### **Por que função auxiliar?**
- Garante consistência entre todos os serviços
- Normaliza a variável de ambiente automaticamente
- Facilita manutenção futura

---

---

## 🔄 Atualização: Correções em Todos os Apps (06/11/2025 - Continuação)

### **Submission App - Correções Adicionais:**

#### **Problemas Identificados:**
- ❌ `constants.ts`: `baseURL` sem `/api`
- ❌ `formApi.ts`: `baseURL` sem `/api`, endpoints com `/api/public/...`
- ❌ `submissionHistoryApi.ts`: `baseURL` sem `/api`, endpoints com `/api/public/...`
- ❌ `googleAuth.ts`: `baseURL` sem `/api`, endpoints com `/api/auth/...`

#### **Soluções Aplicadas:**
- ✅ Todas as funções `getApiBaseURL()` adicionadas
- ✅ Todos os `baseURL` agora terminam com `/api`
- ✅ Todos os endpoints ajustados para remover `/api` do início
- ✅ Padrão unificado em todos os serviços

### **Frontend - Correções Adicionais:**

#### **Problemas Identificados:**
- ❌ `GoogleLogin.tsx`: URL hardcoded sem variável de ambiente

#### **Soluções Aplicadas:**
- ✅ Função `getApiBaseURL()` adicionada
- ✅ Endpoint corrigido para usar variável de ambiente

### **Dashboard App - Correções Adicionais:**

#### **Problemas Identificados:**
- ❌ `ManageForms.tsx`: `fetch` direto sem autenticação
- ❌ `FormApprovals.tsx`: BaseURL incorreto, endpoint duplicado
- ❌ `sectorService.ts`: Faltava autenticação em alguns métodos

#### **Soluções Aplicadas:**
- ✅ `ManageForms.tsx`: Substituído por serviços que incluem autenticação
- ✅ `FormApprovals.tsx`: BaseURL e endpoint corrigidos
- ✅ `sectorService.ts`: Autenticação adicionada em todos os métodos

---

**Correção realizada por:** Auto (AI Assistant)  
**Revisado por:** Usuário  
**Data de conclusão:** 06/11/2025  
**Última atualização:** 06/11/2025 (Correções em todos os apps)

