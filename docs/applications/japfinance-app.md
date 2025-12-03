---
title: JAPFinance App
last_updated: 2025-11-11
status: Em desenvolvimento
---

# JAPFinance App

**Porta padrão:** `5176`  
**Stack:** Vite + React 18 + TypeScript + Tailwind CSS + react-hook-form + Recharts + SWR (hooks custom)  
**Design:** baseado no `DESIGN_SYSTEM_JAPHUB.md` com identidade específica (gradientes magenta/verde e tipografia Playfair + Inter).

## Visão Geral

Aplicação dedicada ao módulo de Contas a Pagar (JAPPay), contemplando:

- **Painel Geral (Dashboard):** métricas em tempo real, distribuição por tipo, status cards, gráficos de distribuição.
- **Solicitações de Pagamento:** 
  - Criação simplificada com campo único de valor
  - Select de centros de custo com exibição de orçamento disponível
  - Data limite de pagamento obrigatória
  - Filtros por status/tipo, cards contextualizados
  - **Validação orçamentária automática** executada na criação (sem página separada)
- **Compliance:** checklist estruturado com logs e comentários.
- **Programação de Pagamentos:** 
  - Criação manual após aprovação de compliance
  - Execução e anexos de comprovantes

A aplicação consome a API `/api/japfinance/*` e `/api/cost-centers/*` e utiliza os utilitários de autenticação da lib `@japhub/shared`.

## Scripts

```bash
cd japfinance-app
npm install
npm run dev      # inicia em http://localhost:5176
npm run build    # build de produção
npm run preview  # serve build
npm run lint     # eslint ts/tsx
```

## Estrutura de Pastas

```
japfinance-app/
├── src/
│   ├── App.tsx                     # Rotas (Dashboard, Requests, Budget, Compliance, Scheduling)
│   ├── main.tsx                    # Bootstrap + Toaster
│   ├── styles/global.css           # Tailwind + util classes (glass-card, gradient-border)
│   ├── hooks/useAuthGuard.ts       # Validação token + permissão japfinance
│   ├── services/
│   │   ├── japFinanceApi.ts        # Axios instance com endpoints
│   │   └── types.ts                # Tipos compartilhados
│   ├── utils/                      # Mapeamentos de status, formatadores (BRL, percentuais)
│   ├── components/
│   │   ├── layout/                 # Sidebar, Topbar, Layout principal
│   │   ├── requests/               # PaymentRequestCard
│   │   └── ui/                     # Buttons, Badges, Modals, EmptyState, MetricCard etc.
│   └── pages/
│       ├── DashboardPage.tsx
│       ├── PaymentRequestsPage.tsx
│       ├── ComplianceReviewPage.tsx
│       └── SchedulingPage.tsx
├── tailwind.config.js              # Extensões de cores/gradientes
├── env.example                     # VITE_API_BASE_URL, VITE_APP_NAME, VITE_APP_VERSION
└── package.json
```

## Integração com o ecossistema

- Autenticação: utiliza `getToken`, `redirectTo.apps`, `apiUrl.permissions.userApps` da lib compartilhada.
- Permissões: `auth-app` e `frontend` fornecem toggle `japfinance`.
- Configuração: `APP_CONFIG.JAPFINANCE_URL` deve apontar para a URL pública da aplicação.

## Funcionalidades Implementadas

### ✅ Formulário de Solicitação
- [x] Campo único "Valor" (substituindo valor bruto/líquido)
- [x] Select de centros de custo com busca e exibição de orçamento
- [x] Data limite de pagamento obrigatória
- [x] Campos específicos para fornecedores (nome, CNPJ, documento)

### ✅ Dashboard
- [x] Layout glassmorphism com gradientes
- [x] Cards responsivos para métricas
- [x] Centralização de conteúdo e ajustes de padding
- [x] Fonte adaptativa para valores longos
- [x] Gráficos de distribuição (PieChart)
- [x] Cards de status com informações contextuais

### ✅ Fluxo Automático
- [x] Validação orçamentária automática na criação (sem página manual)
- [x] Transição de status baseada em validações
- [x] Programação de pagamento criada manualmente após compliance

## Roadmap visual

- [x] Implementar layout glassmorphism com gradientes.
- [x] Cards responsivos para métricas e solicitações.
- [x] Ajustes de UI/UX (padding, centralização, fontes).
- [ ] Gráficos adicionais (linhas/tempo médio) → backlog.
- [ ] Upload direto de comprovantes (drag & drop) → backlog.

## Referências

- [Visão Funcional](../japfinance/visao-funcional.md)
- [Guia de UX](../japfinance/ux-guidelines.md)
- [API Reference](../api-reference/japfinance.md)
- Código backend: `backend/src/services/japfinance` e `backend/src/routes/japFinance.ts`

