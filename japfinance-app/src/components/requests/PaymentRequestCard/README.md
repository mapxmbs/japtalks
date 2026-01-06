# PaymentRequestCard

Componente modular e escalável para exibição de solicitações de pagamento.

## 📁 Estrutura

```
PaymentRequestCard/
├── index.tsx                    # Container principal e exportação
├── hooks/
│   ├── usePaymentRequestState.ts    # Hook para estado derivado
│   └── usePaymentRequestDisplay.ts  # Hook para formatação de display
├── components/
│   ├── CardHeader.tsx          # Cabeçalho do card (status, datas)
│   ├── CardBody.tsx            # Corpo do card (título, informações)
│   ├── CardFooter.tsx          # Rodapé do card (ações, progresso)
│   └── InstallmentTable.tsx    # Tabela de parcelas
└── README.md                   # Esta documentação
```

## 🎯 Arquitetura

### Container Principal (`index.tsx`)
- Orquestra todos os hooks e componentes
- Gerencia props e callbacks
- Aplica memoização para performance

### Hooks

#### `usePaymentRequestState`
Consolida todo o estado derivado:
- Urgência (overdue, urgent)
- Informações de parcelas
- Estados visuais (critical, rejected, pending, completed)

#### `usePaymentRequestDisplay`
Formata dados para exibição:
- Título formatado
- Valor formatado
- Datas formatadas
- Informações secundárias

### Componentes

#### `CardHeader`
- Status badge
- Data de vencimento
- Indicador de urgência
- Informações de parcelas

#### `CardBody`
- Título e valor
- Descrição
- Metadados (fornecedor, centro de custo, etc.)
- Indicadores de parcelas
- Tabela de parcelas (expandível)

#### `CardFooter`
- Progresso do fluxo (colapsável)
- Data de criação e anexos
- Ações secundárias (menu quando > 2)
- Ação primária destacada

#### `InstallmentTable`
- Tabela de parcelas
- Status de cada parcela
- Indicadores visuais (paga, vencida, pendente)

## 📦 Uso

```tsx
import { PaymentRequestCard } from '@/components/requests/PaymentRequestCard';

<PaymentRequestCard
  request={paymentRequest}
  onOpenDetails={(req) => openModal(req)}
  onSchedule={(req) => schedulePayment(req)}
  onExecute={(schedule, req) => executePayment(schedule, req)}
  onCompliance={(req) => reviewCompliance(req)}
  onViewHistory={(req) => viewHistory(req)}
  onEdit={(req) => editRequest(req)}
  onCancel={(req) => cancelRequest(req)}
  hidePrimaryAction={false}
/>
```

## 🔧 Props

```typescript
interface PaymentRequestCardProps {
  request: PaymentRequest;                    // Solicitação de pagamento
  onCompliance?: (request: PaymentRequest) => void;
  onSchedule?: (request: PaymentRequest) => void;
  onExecute?: (schedule: PaymentSchedule, request: PaymentRequest) => void;
  onOpenDetails?: (request: PaymentRequest) => void;
  onViewHistory?: (request: PaymentRequest) => void;
  onCancel?: (request: PaymentRequest) => void;
  onEdit?: (request: PaymentRequest) => void;
  hidePrimaryAction?: boolean;                // Ocultar ação primária
}
```

## ⚡ Performance

- **Memoização**: Componentes memoizados com comparação customizada
- **Hooks otimizados**: useMemo para cálculos pesados
- **Re-renders mínimos**: Comparação de props otimizada

## 🎨 Estados Visuais

O card muda de aparência baseado no estado:

- **Default**: Borda neutra, fundo branco
- **Critical**: Borda laranja à esquerda, fundo amarelo claro (urgente/vencido)
- **Rejected**: Borda vermelha à esquerda, fundo vermelho claro (rejeitado)

## 🔄 Migração

A nova estrutura é **100% compatível** com a anterior. Os imports continuam funcionando:

```tsx
// ✅ Funciona (importa do index.tsx)
import { PaymentRequestCard } from '@/components/requests/PaymentRequestCard';
```

## 🚀 Melhorias Futuras

- [ ] Variantes (compact, expanded)
- [ ] Skeleton loading
- [ ] Error boundaries
- [ ] Testes unitários
- [ ] Storybook stories
- [ ] Acessibilidade melhorada (ARIA)

## 📝 Notas

- Todos os componentes são memoizados para performance
- Hooks reutilizam lógica dos hooks base (`usePaymentRequestUrgency`, etc.)
- Formatação centralizada em `utils/paymentRequestFormatters.ts`






