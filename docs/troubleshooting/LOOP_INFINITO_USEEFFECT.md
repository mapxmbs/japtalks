# 🔄 Loop Infinito de useEffect - Guia de Solução

## 📋 **Resumo do Problema**

**Data**: 2025-10-03  
**Aplicação**: submission-app  
**Sintoma**: `ERR_INSUFFICIENT_RESOURCES` e carregamento infinito  
**Causa**: Loop infinito no `useEffect` do hook `useApiWithConfig`

## 🔍 **Diagnóstico Detalhado**

### **Sintomas Observados:**
1. Console inundado com erros `ERR_INSUFFICIENT_RESOURCES`
2. Múltiplas requisições repetidas para `/api/public/forms` e `/api/public/sectors`
3. Aplicação travada ou muito lenta
4. Esgotamento de recursos de rede

### **Causa Raiz:**
```typescript
// ❌ CÓDIGO PROBLEMÁTICO
useEffect(() => {
  if (immediate) {
    execute()
  }
}, [immediate, execute]) // execute causava loop infinito
```

**Por que acontecia:**
- `execute` era recriado a cada render devido às muitas dependências no `useCallback`
- Cada re-render disparava o `useEffect` novamente
- `useEffect` executava `execute()` que fazia requisição de API
- Requisição completava, causava re-render, ciclo se repetia infinitamente

## 🛠️ **Solução Implementada**

### **Correção Aplicada:**
```typescript
// ✅ SOLUÇÃO CORRETA
useEffect(() => {
  if (immediate) {
    execute()
  }
}, [immediate]) // Removido execute das dependências
```

### **Por que funciona:**
- `immediate` é um valor primitivo que não muda
- `execute` não é mais dependência, evitando o loop
- `useEffect` executa apenas uma vez quando `immediate` é `true`

## 📚 **Prevenção de Problemas Similares**

### **🔍 Sinais de Alerta:**
- Console com muitas requisições repetidas
- Warning "Maximum update depth exceeded"
- Aplicação travada ou lenta
- Múltiplas requisições para o mesmo endpoint

### **🛠️ Boas Práticas:**

#### **1. Dependências Mínimas no useEffect:**
```typescript
// ❌ EVITAR
useEffect(() => {
  doSomething()
}, [complexFunction, changingObject])

// ✅ CORRETO
useEffect(() => {
  doSomething()
}, [stableValue])
```

#### **2. useCallback com Dependências Estáveis:**
```typescript
// ❌ EVITAR - Muitas dependências
const execute = useCallback(() => {
  // lógica
}, [apiClient, errorHandler, onSuccess, onError, retryCount])

// ✅ CORRETO - Dependências mínimas
const execute = useCallback(() => {
  // lógica
}, []) // Ou apenas dependências realmente necessárias
```

#### **3. useMemo para Valores Computados:**
```typescript
// ✅ Use useMemo para valores que são dependências
const stableValue = useMemo(() => {
  return computeExpensiveValue(a, b)
}, [a, b])
```

### **🔧 Checklist de Debugging:**
- [ ] Verificar se `useEffect` tem dependências desnecessárias
- [ ] Usar `useCallback` para funções que são dependências
- [ ] Verificar se objetos/arrays são recriados a cada render
- [ ] Usar `useMemo` para valores computados pesados
- [ ] Testar com `console.log` nas dependências do `useEffect`
- [ ] Verificar se funções são estáveis entre renders

## 🧪 **Como Testar a Solução**

### **Teste 1: Console Limpo**
- Abrir DevTools → Network
- Recarregar a página
- Verificar se há apenas 2 requisições (forms e sectors)
- Não deve haver requisições repetidas

### **Teste 2: Performance**
- Aplicação deve carregar rapidamente
- Sem travamentos ou lentidão
- Interface responsiva

### **Teste 3: Funcionalidade**
- Formulários devem carregar
- Setores devem aparecer
- Navegação deve funcionar

## 📝 **Arquivos Modificados**

- `submission-app/src/hooks/useApiWithConfig.ts` - Correção do useEffect
- `shared/components/ErrorToast.tsx` - Adicionado useCallback
- `submission-app/src/services/PublicApiClient.ts` - Cliente para rotas públicas

## 🚨 **Se o Problema Retornar**

1. **Verificar dependências do useEffect** - Principal causa
2. **Verificar se funções são estáveis** - useCallback/useMemo
3. **Verificar se objetos são recriados** - Dependências desnecessárias
4. **Usar console.log** para debugar dependências
5. **Verificar se há múltiplos useEffect** executando a mesma lógica

## 📚 **Referências**

- [React useEffect Dependencies](https://reactjs.org/docs/hooks-effect.html#tip-optimizing-performance-by-skipping-effects)
- [useCallback Hook](https://reactjs.org/docs/hooks-reference.html#usecallback)
- [useMemo Hook](https://reactjs.org/docs/hooks-reference.html#usememo)

---

**Última Atualização**: 2025-10-03  
**Autor**: JAPHub Team  
**Status**: ✅ Resolvido

