# 💰 Modal de Políticas de Liquidez - Implementação

Documentação da implementação do modal de criação e edição de políticas de liquidez.

## 📋 Visão Geral

O modal de políticas de liquidez permite que administradores e controllers criem e editem políticas que definem regras para gestão de caixa e pagamentos no sistema.

**Localização**: `sistema_admin/src/components/governance/LiquidityPolicyModal.tsx`

## 🎯 Funcionalidades

### ✅ Implementado

1. **Criação de Políticas**
   - Formulário completo com validação
   - Campos obrigatórios e opcionais
   - Validação de JSON para regras

2. **Edição de Políticas**
   - Pré-preenchimento automático dos dados
   - Atualização de todos os campos
   - Ativação/desativação de políticas

3. **Validação**
   - Nome obrigatório (mínimo 3 caracteres)
   - Validação de JSON para regras de prioridade
   - Validação de JSON para regras de aprovação automática
   - Valores numéricos positivos

4. **Conversão de Tipos**
   - Suporte para `minCashReserve` como `number` ou `string` (Prisma Decimal)
   - Conversão automática no formulário

5. **UX/UI**
   - Modal responsivo
   - Ícones contextuais
   - Dicas e exemplos
   - Feedback visual de erros
   - Loading states

## 📝 Campos do Formulário

### Campos Obrigatórios

- **Nome** (`name`): Nome da política (mínimo 3 caracteres)

### Campos Opcionais

- **Descrição** (`description`): Descrição da política
- **Reserva Mínima de Caixa** (`minCashReserve`): Valor em R$ (ex: 1000000.00)
- **Atraso Máximo de Pagamento** (`maxPaymentDelay`): Prazo em dias (ex: 30)
- **Regras de Prioridade** (`priorityRules`): JSON com critérios de priorização
- **Regras de Aprovação Automática** (`autoApprovalRules`): JSON com critérios de aprovação
- **Status Ativo** (`isActive`): Checkbox (apenas na edição)

## 🔧 Estrutura Técnica

### Interface TypeScript

```typescript
interface LiquidityPolicy {
  id: string;
  name: string;
  description?: string;
  minCashReserve?: number | string;  // Suporta Decimal do Prisma
  maxPaymentDelay?: number;
  priorityRules?: any;
  autoApprovalRules?: any;
  isActive: boolean;
  createdAt: string;
}

interface LiquidityPolicyFormData {
  name: string;
  description?: string;
  minCashReserve?: number;
  maxPaymentDelay?: number;
  priorityRules?: string;  // JSON como string no formulário
  autoApprovalRules?: string;  // JSON como string no formulário
  isActive: boolean;
}
```

### Fluxo de Dados

1. **Criação**:
   - Usuário preenche formulário
   - Validação client-side
   - Parse de JSON (priorityRules, autoApprovalRules)
   - POST para `/api/governance/liquidity-policies`
   - Sucesso: toast + fechar modal + recarregar lista

2. **Edição**:
   - Modal recebe `policy` como prop
   - `useEffect` preenche formulário com dados existentes
   - Conversão de tipos (string → number para minCashReserve)
   - Parse de JSON para exibição formatada
   - Usuário edita campos
   - PUT para `/api/governance/liquidity-policies/:id`
   - Sucesso: toast + fechar modal + recarregar lista

### Validação de JSON

```typescript
// Validação de priorityRules
if (data.priorityRules?.trim()) {
  try {
    priorityRules = JSON.parse(data.priorityRules);
  } catch (e) {
    toast.error('Regras de prioridade devem ser um JSON válido');
    return;
  }
}

// Validação de autoApprovalRules
if (data.autoApprovalRules?.trim()) {
  try {
    autoApprovalRules = JSON.parse(data.autoApprovalRules);
  } catch (e) {
    toast.error('Regras de aprovação automática devem ser um JSON válido');
    return;
  }
}
```

### Conversão de Tipos

```typescript
// No useEffect, ao preencher formulário
minCashReserve: policy.minCashReserve 
  ? (typeof policy.minCashReserve === 'string' 
      ? parseFloat(policy.minCashReserve) 
      : policy.minCashReserve)
  : undefined
```

## 🎨 Componentes e Dependências

### Dependências

- `react-hook-form`: Gerenciamento de formulário
- `react-hot-toast`: Notificações
- `axios`: Requisições HTTP
- `lucide-react`: Ícones

### Estrutura do Modal

```
LiquidityPolicyModal
├── Header (título + botão fechar)
├── Form
│   ├── Nome (obrigatório)
│   ├── Descrição (textarea)
│   ├── Grid (Reserva Mínima + Atraso Máximo)
│   ├── Regras de Prioridade (textarea JSON)
│   ├── Regras de Aprovação Automática (textarea JSON)
│   ├── Status Ativo (checkbox, apenas edição)
│   ├── Dicas (box informativo)
│   └── Actions (Cancelar + Salvar)
```

## 📊 Exemplos de Uso

### Exemplo 1: Política Conservadora

```json
{
  "name": "Política Conservadora",
  "description": "Protege caixa com reserva mínima de R$ 1.000.000",
  "minCashReserve": 1000000.00,
  "maxPaymentDelay": 15,
  "priorityRules": {
    "criteria": "discount_percentage",
    "minDiscount": 5,
    "priority": "high"
  },
  "autoApprovalRules": {
    "maxAmount": 10000,
    "requiresBudgetCheck": true
  }
}
```

### Exemplo 2: Política Agressiva (Maximizar Descontos)

```json
{
  "name": "Política Agressiva",
  "description": "Prioriza pagamentos com desconto",
  "minCashReserve": 500000.00,
  "maxPaymentDelay": 30,
  "priorityRules": {
    "criteria": "discount_percentage",
    "minDiscount": 3,
    "priority": "high"
  },
  "autoApprovalRules": {
    "maxAmount": 50000,
    "requiresBudgetCheck": true,
    "allowedSuppliers": ["supplier-1", "supplier-2"]
  }
}
```

### Exemplo 3: Política Básica

```json
{
  "name": "Política Básica",
  "description": "Política padrão sem regras complexas",
  "minCashReserve": 200000.00,
  "maxPaymentDelay": 7
}
```

## 🔗 Integração com Página Principal

### FinanceGovernance.tsx

```typescript
// Estados
const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
const [selectedPolicy, setSelectedPolicy] = useState<LiquidityPolicy | null>(null);

// Abrir modal para criar
<button onClick={() => {
  setSelectedPolicy(null);
  setIsPolicyModalOpen(true);
}}>
  Nova Política
</button>

// Abrir modal para editar
<button onClick={() => {
  setSelectedPolicy(policy);
  setIsPolicyModalOpen(true);
}}>
  Editar
</button>

// Modal
<LiquidityPolicyModal
  isOpen={isPolicyModalOpen}
  onClose={() => {
    setIsPolicyModalOpen(false);
    setSelectedPolicy(null);
  }}
  policy={selectedPolicy}
  onSuccess={() => {
    loadData(); // Recarregar lista
  }}
/>
```

## 🐛 Tratamento de Erros

### Erros de Validação

- **Nome vazio**: "Nome é obrigatório"
- **Nome curto**: "Nome deve ter pelo menos 3 caracteres"
- **JSON inválido**: "Regras de prioridade devem ser um JSON válido"
- **Valor negativo**: "Valor deve ser positivo"

### Erros de API

- **409 Conflict**: Política com nome duplicado
- **400 Bad Request**: Dados inválidos
- **404 Not Found**: Política não encontrada (edição)
- **500 Internal Server Error**: Erro no servidor

Todos os erros são exibidos via `toast.error()` com mensagem amigável.

## ✅ Checklist de Implementação

- [x] Modal de criação
- [x] Modal de edição
- [x] Validação de campos
- [x] Validação de JSON
- [x] Conversão de tipos (string/number)
- [x] Integração com API (POST)
- [x] Integração com API (PUT)
- [x] Feedback visual (toasts)
- [x] Loading states
- [x] Tratamento de erros
- [x] UX com dicas e exemplos
- [x] Responsividade
- [x] Acessibilidade (labels, placeholders)

## 🚀 Melhorias Futuras

1. **Validação de Schema JSON**: Validar estrutura das regras
2. **Editor JSON**: Editor com syntax highlighting
3. **Preview de Regras**: Visualizar como as regras serão aplicadas
4. **Histórico de Mudanças**: Ver histórico de edições
5. **Teste de Política**: Simular aplicação da política
6. **Templates**: Políticas pré-configuradas

## 📚 Referências

- [API Reference - Governança](./api-reference/governance.md)
- [Implementação Fases 2 e 3](../FASE2_FASE3_IMPLEMENTACAO.md)
- [Plano de Centros de Custo](../PLANO_AREA_CENTROS_DE_CUSTO.md)






