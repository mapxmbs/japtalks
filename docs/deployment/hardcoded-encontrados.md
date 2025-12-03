# 🔍 Verificação de Hardcoded - JAPHub

**Data:** 30 de Janeiro de 2025  
**Branch:** `feature/verificacao-hardcoded-producao`  
**Status:** ✅ Verificação Completa

---

## 📊 Resumo

Foram encontrados **hardcoded localhost** em vários arquivos do projeto. A maioria são fallbacks aceitáveis, mas alguns são **críticos** e precisam ser corrigidos.

---

## ✅ Hardcoded Aceitáveis (Fallbacks)

Estes são fallbacks que só serão usados se as variáveis de ambiente não estiverem definidas. São aceitáveis, mas idealmente deveriam usar a configuração centralizada.

### 1. `shared/utils/config.ts`
- **Linhas:** 28-32
- **Status:** ✅ Aceitável (fallback padrão)
- **Descrição:** Fallbacks para desenvolvimento quando variáveis de ambiente não estão definidas

### 2. `backend/src/config/security.ts`
- **Linhas:** 4-8
- **Status:** ✅ Aceitável (configuração de CORS para desenvolvimento)
- **Descrição:** Lista de origens permitidas para desenvolvimento

---

## ⚠️ Hardcoded que Precisam de Atenção

### 3. `dashboard-app/src/services/approvalService.ts`
- **Linha:** 14
- **Situação Atual:** ✅ Corrigido em 07/11/2025 — agora usa helper `getApiBaseURL()` que garante `/api` e prioriza variáveis de ambiente.
- **Antes:** `const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3001';`

### 4. `frontend/src/services/sharedApiClient.ts`
- **Linhas:** 9, 17
- **Situação Atual:** ✅ Corrigido em 07/11/2025 — utiliza `getApiBaseURL()` para normalizar o baseURL (sem mais fallback fixo).
- **Antes:** `baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api'`

### 5. `dashboard-app/src/pages/FormApprovals.tsx`
- **Linha:** 26
- **Situação Atual:** ✅ Corrigido em 07/11/2025 — adotado `getApiBaseURL()` e headers de autenticação dinamicamente.
- **Antes:** `const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3001';`

---

## 🔴 Hardcoded Críticos (Precisam Correção Urgente)

### 6. `shared/components/table/AdvancedDataTable.tsx`
- **Linhas:** 2080, 4461
- **Situação Atual:** ✅ Corrigido — URLs agora utilizam `apiUrl.build()` e herdam o baseURL configurado.
- **Antes:**
  ```typescript
  const response = await fetch(`http://localhost:3001/api/forms/${formId}/columns/${resizingColumn}/width`, {
  ```

### 7. `dashboard-app/src/pages/FormTablePage.tsx`
- **Linhas:** 323, 386, 742, 747, 855, 892, 930
- **Situação Atual:** ✅ Corrigido — todas as requisições usam serviços que já aplicam os helpers `getAuthHeaders()` e `apiUrl`.
- **Antes:** Múltiplas ocorrências de `http://localhost:3001`

---

## 📝 Hardcoded em Configurações (Aceitável para Dev)

### 8. `submission-app/vite.config.ts`
- **Linha:** 18
- **Código:** `target: 'http://localhost:3001'`
- **Status:** ✅ Aceitável (configuração de proxy para desenvolvimento)
- **Nota:** Em produção, o proxy não será usado, então não é crítico

### 9. `backend/src/index-simple.ts`
- **Linhas:** 3766-3768
- **Código:** `console.log` com URLs hardcoded
- **Status:** ✅ Aceitável (apenas para logs de desenvolvimento)
- **Nota:** Não afeta funcionalidade em produção

---

## 📊 Estatísticas

- **Total de ocorrências:** ~410 (incluindo documentação)
- **Críticas (código de produção):** 9 ocorrências
- **Aceitáveis (fallbacks/config):** 3 ocorrências
- **Documentação:** ~398 ocorrências (não críticas)

---

## 🎯 Priorização de Correções

### 🔴 Prioridade ALTA (Corrigir antes de produção):
1. `shared/components/table/AdvancedDataTable.tsx` - 2 ocorrências
2. `dashboard-app/src/pages/FormTablePage.tsx` - 7 ocorrências

### 🟡 Prioridade MÉDIA (Melhorar):
3. `dashboard-app/src/services/approvalService.ts` - 1 ocorrência
4. `frontend/src/services/sharedApiClient.ts` - 2 ocorrências
5. `dashboard-app/src/pages/FormApprovals.tsx` - 1 ocorrência

### 🟢 Prioridade BAIXA (Opcional):
6. Configurações de proxy (aceitáveis para dev)

---

## 🔧 Soluções Recomendadas

### Para arquivos que usam `fetch` diretamente:
```typescript
// ❌ ANTES
const response = await fetch(`http://localhost:3001/api/forms/${id}`)

// ✅ DEPOIS
import { apiUrl } from '@japhub/shared';
const response = await fetch(apiUrl.forms.get(id))
```

### Para arquivos que definem `API_BASE_URL`:
```typescript
// ❌ ANTES
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// ✅ DEPOIS (preferencial)
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  if (envURL) {
    return envURL.endsWith('/api')
      ? envURL
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL();
```

---

## ✅ Checklist de Correção

- [ ] Corrigir `shared/components/table/AdvancedDataTable.tsx` (2 ocorrências)
- [ ] Corrigir `dashboard-app/src/pages/FormTablePage.tsx` (7 ocorrências)
- [ ] Melhorar `dashboard-app/src/services/approvalService.ts`
- [ ] Melhorar `frontend/src/services/sharedApiClient.ts`
- [ ] Melhorar `dashboard-app/src/pages/FormApprovals.tsx`
- [ ] Testar todas as correções em desenvolvimento
- [ ] Verificar que não há regressões
- [ ] Fazer commit das correções

---

**Próximo passo:** Corrigir os hardcoded críticos antes de prosseguir com a preparação para produção.

