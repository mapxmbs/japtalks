---
title: JAPFinance • Guia de UX e Interface
last_updated: 2025-11-11
status: Em desenvolvimento
---

# Guia de UX — JAPFinance

Este documento descreve os padrões de interface e interação do módulo JAPFinance, alinhado ao `DESIGN_SYSTEM_JAPHUB.md`. O objetivo é garantir consistência visual, acessibilidade e usabilidade em todas as telas do fluxo de contas a pagar.

## Paleta e Identidade

- **Base neutra:** mistura de `#F7F3EE`, `#FFFFFF`, `#827F7F` e `#3E3F40`.
- **Acentos principais:** gradiente magenta (`#C00074`) → verde (`#099268`), usado com parcimônia (headings, CTAs).
- **Tipografia:** `Playfair Display` (títulos) + `Inter` (corpo).
- **Cards:** superfície `glassmorphism` (`glass-card`), borda gradiente (`gradient-border`), sombras suaves (`shadow-soft-lg`).

## Componentes-Chave

### Layout
- **Sidebar** (80px): cards informativos com descrição textual e ícones `lucide-react`.
- **Topbar fixo:** breadcrumb temporal (data + período), avatar com iniciais, botão de logout, quick actions.
- **Main content:** largura máxima `max-w-6xl`, spacing vertical `space-y-8`, scroll customizado.

### Cards e Status
- `MetricCard`: título, valor em destaque, badge de tendência (`tonalidade` → `success`, `warning`, `info`).
- `PaymentRequestCard`: bloco principal com `TypeBadge`, `StatusBadge`, `DueDatePill`, CTA primário contextual.
- `StatusBadge`: tons semânticos definidos em `utils/status.ts`.

### Formulários e Modais
- `OverlayModal`: overlay com `glass-card`, botões redondos, header com `Playfair Display`.
- `Button`: variantes `primary`, `ghost`, `outline`, `danger`; classes Tailwind pré-definidas.
- Inputs com bordas arredondadas (`rounded-xl`), `focus:ring-finance-primary/30`, placeholders sempre descritivos.

### Tabelas/Lists
- Prefira cards responsivos ao invés de tabelas densas.
- Em listagens vazias use `EmptyState` com mensagens amigáveis e CTA para ação alternativa.

## Fluxos de Interação

### 1. Solicitação
- Form inline (modal) com validação em `react-hook-form`.
- **Duplicidade:** aviso ao usuário se o número de documento já existe.
- `Button` principal toggla `Nova solicitação`.

### 2. Validação Orçamentária
- Cards filtrados por status (pendentes, alertas, reprovadas).
- Modal apresenta último resultado, campos numéricos com passo `0.01`, threshold padrão `85%`.
- Ao salvar, toast de feedback e atualização automática (`refetch`).

### 3. Compliance
- Checklist com toggles (`checkbox`) e badges informando resultado.
- Resultado controla `StatusBadge` em tempo real (via `watch`).
- Observações obrigatórias quando status = `REJECTED`.

### 4. Programação
- Modal de programação com campos condicionais (`paymentMethod` → PIX vs TED).
- Execução usa modal simplificado com data, resultado (`PAID`/`CANCELED`) e notas.
- Quando há calendário apertado (vencimento ≤ 3 dias) exibir `DueDatePill` em `warning`.

### 5. Dashboard
- Métricas principais em grid 4 colunas.
- `Recharts` (`PieChart`) para distribuição por tipo; tooltips com `font-family: Inter`.
- Status breakdown em cards com `StatusBadge` e contagem.

## Acessibilidade e Responsividade

- **Breakpoints chave:** 
  - ≥1440px (`max-w-6xl`), 
  - `lg` (~1024px) → grid 2 colunas,
  - `sm` → empilhar cards e modais full-width.
- **Contraste:** botões e badges com fator mínimo AA (≥ 4.5:1).
- **Teclado:** modais fecham com `Esc`, foco retorna ao elemento de origem.
- **Feedbacks:** `toast` (`react-hot-toast`) para sucesso/erro; loading spinners (`LoadingView`).

## Microcopy e Comunicação

- Linguagem em primeira pessoa do plural (“vamos”, “garantimos”).
- Mensagens de erro orientam ação (“Revisite o centro de custo ou ajuste a data-limite”).
- Sucesso celebra conquistas (“Solicitação criada com sucesso!”).

## Referências Técnicas

- Implementação React/Vite: `japfinance-app/`.
- Estilos: `src/styles/global.css`.
- Componentes UI: pasta `src/components/ui` e `src/components/requests`.
- Serviços API: `src/services/japFinanceApi.ts`.

---

> **Dica:** use este guia em conjunto com o `DESIGN_SYSTEM_JAPHUB.md` para manter consistência entre todos os módulos do ecossistema JAPHub. Ajustes visuais devem ser sincronizados com o time de Design antes de chegar em produção.

