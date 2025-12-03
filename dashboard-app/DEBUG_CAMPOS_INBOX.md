# 🐛 Debug - Campos do Inbox

## Problema Atual

Ainda aparecendo: `Field Sgqcgair` ao invés do label correto.

## O que foi feito agora

1. ✅ **Melhorada a função `formatFieldId`**: Agora detecta melhor IDs técnicos e retorna "Campo sem nome"
2. ✅ **Adicionados logs de debug**: Para identificar onde está o problema
3. ✅ **Servidores reiniciados**: Backend e Dashboard-app

## Como diagnosticar

### Passo 1: Abrir o Console do Navegador

1. Abra o Dashboard no navegador
2. Pressione `F12` ou `Ctrl + Shift + I` para abrir o DevTools
3. Vá para a aba **Console**

### Passo 2: Acessar o Inbox

1. Navegue até a página do Inbox
2. Clique em uma submissão para ver os detalhes
3. Ou expanda uma submissão na lista

### Passo 3: Verificar os Logs

Você verá logs como estes:

```
🔍 [getFieldLabel] Buscando label para: Field Sgqcgair
📋 [getFieldLabel] Form disponível? true
📋 [getFieldLabel] FormSchema disponível? true
📋 [getFieldLabel] Fields disponíveis? 3
📝 [getFieldLabel] Field IDs no schema: ["field_123", "field_456", "field_789"]
❌ [getFieldLabel] Campo não encontrado, usando formatFieldId
```

### Passo 4: Identificar o Problema

**Cenário A: FormSchema NÃO está disponível**
```
📋 [getFieldLabel] FormSchema disponível? false
⚠️ [getFieldLabel] Sem formSchema, usando formatFieldId
```
➡️ **Problema**: Backend não está retornando o formSchema

**Cenário B: IDs não estão batendo**
```
🔍 [getFieldLabel] Buscando label para: Field Sgqcgair
📝 [getFieldLabel] Field IDs no schema: ["field_123", "field_456"]
❌ [getFieldLabel] Campo não encontrado
```
➡️ **Problema**: O ID do campo na submissionData é diferente do ID no formSchema

**Cenário C: Campos encontrados corretamente**
```
🔍 [getFieldLabel] Buscando label para: field_123
✅ [getFieldLabel] Campo encontrado! Label: Número da NF
```
➡️ **Tudo certo!** O label está sendo mapeado corretamente

## Possíveis Causas e Soluções

### Causa 1: Backend não retornando formSchema

**Verificar:**
```powershell
# Testar a API diretamente
curl http://localhost:3001/api/submissions?formId=SEU_FORM_ID
```

**Solução:**
- Verificar se o backend está rodando
- Verificar se a rota foi atualizada corretamente
- Reiniciar o backend

### Causa 2: IDs dos campos não batem

**Problema**: O FormBuilder pode estar gerando IDs de uma forma e o submission-app de outra.

**Exemplo:**
- FormBuilder salva: `"numeroNF"` (camelCase)
- Submission salva: `"Field Sgqcgair"` (ID técnico)

**Solução**: Precisamos garantir consistência entre os IDs.

### Causa 3: Formulário foi criado antes da atualização

**Problema**: Formulários antigos podem ter estrutura diferente.

**Solução**: 
1. Criar um novo formulário de teste
2. Fazer uma nova submissão
3. Verificar se agora funciona

## Informações para me passar

Por favor, copie e cole aqui os logs que aparecerem no console:

### Log 1: Verificar se tem formSchema
```
📋 [getFieldLabel] Form disponível? 
📋 [getFieldLabel] FormSchema disponível? 
📋 [getFieldLabel] Fields disponíveis? 
```

### Log 2: Ver os IDs no schema
```
📝 [getFieldLabel] Field IDs no schema: 
```

### Log 3: Ver o ID que está sendo buscado
```
🔍 [getFieldLabel] Buscando label para: 
```

## Testes Adicionais

### Teste 1: Verificar estrutura no backend

Abra o terminal e execute:

```powershell
# Ir para o diretório do backend
cd backend

# Verificar a rota de submissions
node -e "const fs = require('fs'); console.log(fs.readFileSync('./src/routes/submissions.ts', 'utf8').substring(2800, 3200))"
```

### Teste 2: Verificar dados no console

No console do navegador, digite:

```javascript
// Ver a estrutura completa de uma submissão
const submission = document.querySelector('[class*="InboxItem"]')
console.log('Submissão:', submission)

// Ou se tiver acesso ao objeto
console.log('Submission Data:', submissionData)
console.log('Form Schema:', form.formSchema)
```

## Próximos Passos

Com base nos logs, vou poder:

1. ✅ Identificar se o problema é no backend ou frontend
2. ✅ Corrigir o mapeamento de IDs se necessário
3. ✅ Ajustar a função de formatação
4. ✅ Garantir compatibilidade com formulários antigos

## Formato Esperado dos Dados

### SubmissionData (do banco)
```json
{
  "field_123": "Valor 1",
  "field_456": "Valor 2"
}
```

### FormSchema (do formulário)
```json
{
  "fields": [
    { "id": "field_123", "label": "Número da NF", "type": "text" },
    { "id": "field_456", "label": "Data de Emissão", "type": "date" }
  ]
}
```

### Resultado Esperado
```
Número da NF: Valor 1
Data de Emissão: Valor 2
```

---

⏳ **Aguardando logs do console para continuar o diagnóstico...**


