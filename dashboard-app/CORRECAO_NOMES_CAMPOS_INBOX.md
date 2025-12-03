# Correção dos Nomes dos Campos no Inbox

## Problema Identificado

Os nomes dos campos nas submissões estavam aparecendo com IDs técnicos estranhos ao invés dos labels definidos no FormBuilder. Por exemplo:
- ❌ Aparecia: `Field 1760033452344 Pa5ueum6n`
- ✅ Deveria aparecer: `Número da NF`

## Causa Raiz

1. **Backend**: A rota `GET /api/submissions` não estava retornando o `formSchema` com os campos e seus labels
2. **Frontend**: Os componentes estavam exibindo diretamente as chaves (keys) do objeto `submissionData`, sem mapear para os labels dos campos

## Solução Implementada

### 1. Backend - Atualização da API (`backend/src/routes/submissions.ts`)

**Mudança na linha 77-84**: Adicionado `formSchema: true` no select do form

```typescript
include: {
  form: {
    select: {
      id: true,
      title: true,
      description: true,
      formSchema: true  // ← ADICIONADO
    }
  },
  // ...
}
```

### 2. Frontend - Atualização do Tipo (`dashboard-app/src/types/form.ts`)

Atualizado o tipo `FormSubmission` para incluir `formSchema` no objeto `form`:

```typescript
form?: {
  id: string
  title: string
  description?: string
  formSchema?: {           // ← ADICIONADO
    fields?: FormField[]
    settings?: FormSettings
  }
  approvalWorkflow?: {
    // ...
  }
}
```

### 3. Frontend - Função Utilitária (`dashboard-app/src/utils/fieldMapping.ts`)

Criado novo arquivo com funções para mapear field IDs para labels:

```typescript
/**
 * Mapeia o ID de um campo para seu label legível
 */
export function getFieldLabel(fieldId: string, form?: FormSubmission['form']): string

/**
 * Mapeia todos os campos de submissionData para um objeto com labels legíveis
 */
export function mapSubmissionDataToLabels(
  submissionData: Record<string, any>,
  form?: FormSubmission['form']
): Array<{ label: string; value: any; fieldId: string }>
```

### 4. Frontend - Atualização dos Componentes

**Arquivos Atualizados:**

#### `dashboard-app/src/components/inbox/InboxItem.tsx`
- Adicionado import: `import { mapSubmissionDataToLabels } from '../../utils/fieldMapping'`
- Linha 202: Substituído `Object.entries(submission.submissionData).map(([key, value])` por `mapSubmissionDataToLabels(submission.submissionData, submission.form).map(({ fieldId, label, value })`

#### `dashboard-app/src/pages/InboxPage.tsx`
- Adicionado import: `import { mapSubmissionDataToLabels } from '../utils/fieldMapping'`
- Linha 929: Aplicada mesma substituição para exibição de detalhes no painel direito

#### `dashboard-app/src/components/approval/SubmissionCard.tsx`
- Adicionado import: `import { mapSubmissionDataToLabels } from '../../utils/fieldMapping'`
- Linha 117: Aplicada mesma substituição para consistência

## Resultado

Agora os nomes dos campos aparecem corretamente em todas as visualizações:
- ✅ Na lista de submissões do Inbox (quando expandido)
- ✅ No painel de detalhes da submissão
- ✅ Nos cards de aprovação

### Antes e Depois

**Antes:**
```
Field 1760033452344 Pa5ueum6n: "12345"
Field 1760033452345 Xk2pqlm9z: "2024-01-15"
```

**Depois:**
```
Número da NF: "12345"
Data de Emissão: "2024-01-15"
```

## Benefícios

1. **Melhor UX**: Labels legíveis e amigáveis
2. **Consistência**: Mesma lógica aplicada em todos os componentes
3. **Manutenibilidade**: Função centralizada e reutilizável
4. **Fallback**: Se não encontrar o label, formata o ID de forma mais legível
5. **Performance**: Sem impacto significativo, pois o mapeamento é feito apenas na renderização

## Arquivos Modificados

### Backend
- `backend/src/routes/submissions.ts`

### Frontend
- `dashboard-app/src/types/form.ts`
- `dashboard-app/src/utils/fieldMapping.ts` (novo arquivo)
- `dashboard-app/src/components/inbox/InboxItem.tsx`
- `dashboard-app/src/pages/InboxPage.tsx`
- `dashboard-app/src/components/approval/SubmissionCard.tsx`

## Testes Recomendados

1. ✅ Abrir página do Inbox
2. ✅ Verificar nomes dos campos ao expandir uma submissão
3. ✅ Verificar nomes dos campos no painel de detalhes
4. ✅ Verificar com formulários diferentes
5. ✅ Verificar com campos de diferentes tipos (text, number, select, etc.)

## Observações

- A solução é retrocompatível: se o `formSchema` não estiver disponível, a função tenta formatar o field ID
- Não requer migração de dados existentes
- Aplica-se automaticamente a todas as submissões


