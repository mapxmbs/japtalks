# JapHub Design System

> Guia de referência visual e técnico para desenvolvimento de módulos na plataforma JapHub.
> Baseado na identidade visual da **Japurá Pneus** — minimalista, profissional, grayscale.

---

## Índice

1. [Visão Geral](#1-visão-geral)
2. [Paleta de Cores](#2-paleta-de-cores)
3. [Tipografia](#3-tipografia)
4. [Animações](#4-animações)
5. [Box Shadows](#5-box-shadows)
6. [Classes Utilitárias CSS](#6-classes-utilitárias-css)
7. [Componentes UI Existentes](#7-componentes-ui-existentes)
8. [Bibliotecas e Dependências](#8-bibliotecas-e-dependências)
9. [Padrões de Layout](#9-padrões-de-layout)  
   - [9.5 Padrão de telas (obrigatório)](#95-padrão-de-telas-obrigatório)  
   - [9.6 Referência de layout: submission-app (JAPForm)](#96-referência-de-layout-submission-app-japform)
10. [Padrões de Formulário](#10-padrões-de-formulário)
11. [Do's and Don'ts](#11-dos-and-donts)
12. [Referência Rápida para Novos Módulos](#12-referência-rápida-para-novos-módulos)

---

## 1. Visão Geral

O JapHub é a plataforma interna da Japurá Pneus. Toda a interface segue uma identidade **grayscale** — limpa, profissional e com foco em legibilidade.

**Implementação oficial:** A biblioteca **`@japhub/ui`** (`packages/ui`) é o design system oficial da plataforma. Novos módulos e apps devem **utilizar sempre** os componentes, tokens e preset Tailwind de `@japhub/ui` para garantir consistência. Evite criar componentes locais para elementos já cobertos pela lib (botões, cards, modais, tabelas, sidebar, etc.). Consulte o [README do pacote](packages/ui/README.md) para instalação e uso.

### Princípios de Design

| Princípio | Descrição |
|---|---|
| **Grayscale first** | 95% da interface usa tons de cinza. Cor aparece apenas como feedback contextual. |
| **Consistência** | Reutilizar componentes e tokens existentes. Não reinventar. |
| **Clareza** | Hierarquia visual clara com tipografia e espaçamento bem definidos. |
| **Performance** | Estados de loading (Skeleton), empty states e transições suaves. |
| **Acessibilidade** | Contraste adequado, focus rings visíveis, touch targets de 44px mínimo. |

### Distribuição de Cor

```
┌─────────────────────────────────────────────────┐
│                                                 │
│   ██████████████████████████████████████  95%   │  Grayscale (japhub-*)
│   ███                                     5%   │  Acentos contextuais
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 2. Paleta de Cores

### 2.1 Cores Base JapHub (95% do design)

Estas são as cores que compõem a interface no dia-a-dia. Toda estrutura visual — textos, backgrounds, cards, botões, bordas — usa exclusivamente esses tokens.

| Token Tailwind | Hex | Uso |
|---|---|---|
| `japhub-black` | `#000000` | Texto principal, títulos, headings |
| `japhub-gray-dark` | `#202121` | Cinza escuro oficial — elementos ativos, botões primários, sidebar, ícones, texto primário |
| `japhub-gray-medium` | `#827F7F` | Texto secundário, bordas, placeholders |
| `japhub-gray-light` | `#F0EFEE` | Background geral da aplicação, cards neutros |
| `japhub-white` | `#FFFFFF` | Background de cards, modais, áreas de conteúdo |

**Uso no Tailwind:**
```html
<h1 class="text-japhub-black">Título</h1>
<button class="bg-japhub-gray-dark text-white">Ação</button>
<p class="text-japhub-gray-medium">Texto secundário</p>
<div class="bg-japhub-gray-light">Background</div>
<div class="bg-japhub-white">Card</div>
```

### 2.2 Acentos Contextuais (5% do design)

Cores de acento são usadas **exclusivamente** para feedback e estados. Nunca como cor principal de UI.

| Token Tailwind | Hex | Contexto |
|---|---|---|
| `accent-success` | `#059669` | Sucesso, aprovação, confirmação, valores positivos |
| `accent-error` | `#DC2626` | Erro, exclusão, rejeição, valores negativos |
| `accent-info` | `#2563EB` | Informação, links, destaques informativos |

### 2.3 Escalas Semânticas Completas

Cada cor semântica possui uma escala de 50 a 900 para uso em backgrounds suaves, bordas, textos e estados hover/active.

#### Success (verde)
| Shade | Hex | Uso típico |
|---|---|---|
| `success-50` | `#F0FDF4` | Background suave de alertas/badges |
| `success-100` | `#DCFCE7` | Background hover |
| `success-200` | `#BBF7D0` | Bordas suaves |
| `success-300` | `#86EFAC` | Ícones leves |
| `success-400` | `#4ADE80` | Indicadores |
| `success-500` | `#22C55E` | Ícones, textos de destaque |
| `success-600` | `#059669` | **Cor principal** (= `accent-success`) |
| `success-700` | `#047857` | Hover de botões |
| `success-800` | `#065F46` | Textos sobre bg claro |
| `success-900` | `#064E3B` | Textos de alto contraste |

#### Error (vermelho)
| Shade | Hex | Uso típico |
|---|---|---|
| `error-50` | `#FEF2F2` | Background suave de alertas/badges |
| `error-100` | `#FEE2E2` | Background hover |
| `error-200` | `#FECACA` | Bordas suaves |
| `error-300` | `#FCA5A5` | Ícones leves |
| `error-400` | `#F87171` | Indicadores |
| `error-500` | `#EF4444` | Ícones, textos de destaque |
| `error-600` | `#DC2626` | **Cor principal** (= `accent-error`) |
| `error-700` | `#B91C1C` | Hover de botões |
| `error-800` | `#991B1B` | Textos sobre bg claro |
| `error-900` | `#7F1D1D` | Textos de alto contraste |

#### Info (azul)
| Shade | Hex | Uso típico |
|---|---|---|
| `info-50` | `#EFF6FF` | Background suave de alertas/badges |
| `info-100` | `#DBEAFE` | Background hover |
| `info-200` | `#BFDBFE` | Bordas suaves |
| `info-300` | `#93C5FD` | Ícones leves |
| `info-400` | `#60A5FA` | Indicadores |
| `info-500` | `#3B82F6` | Ícones, textos de destaque |
| `info-600` | `#2563EB` | **Cor principal** (= `accent-info`) |
| `info-700` | `#1D4ED8` | Hover de botões |
| `info-800` | `#1E40AF` | Textos sobre bg claro |
| `info-900` | `#1E3A8A` | Textos de alto contraste |

#### Warning (amarelo/âmbar)
| Shade | Hex | Uso típico |
|---|---|---|
| `warning-50` | `#FFFBEB` | Background suave de alertas/badges |
| `warning-100` | `#FEF3C7` | Background hover |
| `warning-200` | `#FDE68A` | Bordas suaves |
| `warning-300` | `#FCD34D` | Ícones leves |
| `warning-400` | `#FBBF24` | Indicadores |
| `warning-500` | `#F59E0B` | Ícones, textos de destaque |
| `warning-600` | `#D97706` | **Cor principal** |
| `warning-700` | `#B45309` | Hover de botões |
| `warning-800` | `#92400E` | Textos sobre bg claro |
| `warning-900` | `#78350F` | Textos de alto contraste |

#### Neutral (cinza genérico)
| Shade | Hex | Uso típico |
|---|---|---|
| `neutral-50` | `#F9FAFB` | Background alternativo |
| `neutral-100` | `#F3F4F6` | Background hover |
| `neutral-200` | `#E5E7EB` | Bordas, divisores |
| `neutral-300` | `#D1D5DB` | Bordas hover |
| `neutral-400` | `#9CA3AF` | Placeholders |
| `neutral-500` | `#6B7280` | Texto terciário |
| `neutral-600` | `#4B5563` | Texto secundário |
| `neutral-700` | `#374151` | Texto primário alternativo |
| `neutral-800` | `#1F2937` | Texto forte |
| `neutral-900` | `#111827` | Texto máximo contraste |

---

## 3. Tipografia

### Fonte Principal

| Propriedade | Valor |
|---|---|
| **Família** | Inter (Google Fonts) |
| **Fallback** | `system-ui`, `sans-serif` |
| **Tailwind config** | `fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }` |
| **Weights disponíveis** | 300 (Light), 400 (Regular), 500 (Medium), 600 (SemiBold), 700 (Bold), 800 (ExtraBold) |

### Fonte para Headings (futuro)

| Propriedade | Valor |
|---|---|
| **Família** | OldSansBlack |
| **Status** | A implementar. Usar **Inter Bold (700)** ou **ExtraBold (800)** por enquanto. |

### Escala Tipográfica

Use como referência os tamanhos e pesos do **submission-app (JAPForm)** — ver [§9.6 Referência de layout](#96-referência-de-layout-submission-app-japform).

| Elemento | Classe Tailwind | Peso | Cor |
|---|---|---|---|
| H1 (página) | `text-2xl` ou `text-3xl` | `font-bold` (700) | `text-japhub-black` |
| H2 (seção) | `text-xl` ou `text-2xl` | `font-semibold` (600) | `text-japhub-black` |
| H3 (sub-seção) | `text-lg` | `font-semibold` (600) | `text-japhub-black` |
| Body | `text-sm` ou `text-base` | `font-normal` (400) | `text-japhub-black` |
| Body secundário | `text-sm` | `font-normal` (400) | `text-japhub-gray-medium` |
| Caption / Helper | `text-xs` | `font-medium` (500) | `text-japhub-gray-medium` |
| Label de form | `text-sm` | `font-medium` (500) | `text-japhub-gray-dark` |

### Exemplo de uso

```html
<h1 class="text-2xl font-bold text-japhub-black">Dashboard</h1>
<h2 class="text-xl font-semibold text-japhub-black">Resumo Financeiro</h2>
<p class="text-sm text-japhub-gray-medium">Última atualização: hoje</p>
<label class="text-sm font-medium text-japhub-gray-dark">Nome</label>
```

---

## 4. Animações

Todas as animações são configuradas no `tailwind.config.js` e podem ser usadas diretamente como classes.

### Animações Disponíveis

| Classe Tailwind | Keyframe | Duração | Easing | Uso |
|---|---|---|---|---|
| `animate-fade-in` | `fadeIn` | 0.4–0.5s | ease-in-out | Entrada suave de elementos, modais |
| `animate-slide-up` | `slideUp` | 0.3s | ease-out | Cards aparecendo de baixo para cima |
| `animate-slide-in` | `slideIn` | 0.3s | ease-out | Elementos entrando horizontalmente (sidebar, drawers) |
| `animate-bounce-in` | `bounceIn` | 0.6s | ease-out | Notificações, toasts, elementos de destaque |
| `animate-scale-in` | `scaleIn` | 0.25s | ease-out | Dropdowns, tooltips, menus |
| `animate-pulse-slow` | `pulse` | 3s | infinite | Indicadores de status, loading sutil |
| `shimmer` | `shimmer` | 2s | infinite linear | Skeleton loaders, loading de conteúdo |

### Framer Motion

Para animações mais complexas (transições de página, gestos, layout animations), usar **Framer Motion**.

```tsx
import { motion } from 'framer-motion';

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3 }}
>
  Conteúdo
</motion.div>
```

**Padrões comuns com Framer Motion:**

| Padrão | Configuração |
|---|---|
| Fade in | `initial={{ opacity: 0 }}` → `animate={{ opacity: 1 }}` |
| Slide up | `initial={{ opacity: 0, y: 20 }}` → `animate={{ opacity: 1, y: 0 }}` |
| Scale in | `initial={{ scale: 0.95, opacity: 0 }}` → `animate={{ scale: 1, opacity: 1 }}` |
| Stagger children | `transition={{ staggerChildren: 0.05 }}` no container |
| Página | Usar componente `PageTransition` (dashboard-app) |

---

## 5. Box Shadows

### Shadows Customizadas

| Classe Tailwind | Valor | Uso |
|---|---|---|
| `shadow-soft-lg` | `0 15px 40px rgba(0,0,0,0.08)` | Modais, dropdowns elevados, elementos flutuantes |
| `shadow-card` | `0 8px 30px rgba(130,127,127,0.18)` | Cards com destaque, cards hover, cards interativos |

### Shadows Padrão do Tailwind (também usadas)

| Classe | Uso |
|---|---|
| `shadow-sm` | Cards padrão em repouso |
| `shadow-md` | Cards com leve elevação |
| `shadow-lg` | Dropdowns, popovers |
| `shadow-xl` | Modais |

### Exemplo de progressão de elevação

```html
<!-- Card em repouso -->
<div class="shadow-sm">...</div>

<!-- Card hover -->
<div class="shadow-sm hover:shadow-card transition-shadow">...</div>

<!-- Modal -->
<div class="shadow-soft-lg">...</div>
```

---

## 6. Classes Utilitárias CSS

Definidas em `globals.css` de cada app. Usar estas classes garante consistência visual sem precisar repetir Tailwind verboso.

### 6.1 Botões

| Classe | Descrição | Aparência |
|---|---|---|
| `.btn` | Base de todos os botões | Padding, border-radius, transições |
| `.btn-primary` | Botão de ação principal | `bg-japhub-gray-dark text-white` |
| `.btn-secondary` | Botão de ação secundária | `bg-japhub-gray-light` |
| `.btn-success` | Ação de sucesso/confirmação | Background verde accent-success |
| `.btn-danger` | Ação destrutiva/exclusão | Background vermelho accent-error |
| `.btn-info` | Ação informativa | Background azul accent-info |
| `.btn-warning` | Ação de alerta | Background amarelo warning |
| `.btn-outline` | Botão com borda | Borda + texto, sem background |
| `.btn-outline-primary` | Outline com cor primária | Borda japhub-gray-dark |
| `.btn-ghost` | Botão sem fundo | Transparente, hover com bg sutil |
| `.btn-gradient` | Botão com gradiente | Gradiente escuro premium |

**Tamanhos:**

| Classe | Descrição |
|---|---|
| `.btn-sm` | Botão pequeno (texto menor, padding reduzido) |
| `.btn-lg` | Botão grande (texto maior, padding aumentado) |
| `.btn-xl` | Botão extra grande |

```html
<button class="btn btn-primary">Salvar</button>
<button class="btn btn-danger btn-sm">Excluir</button>
<button class="btn btn-ghost">Cancelar</button>
```

### 6.2 Inputs

| Classe | Descrição |
|---|---|
| `.input` | Input base — `h-11 rounded-lg border-2`, transições de foco |
| `.input-success` | Borda verde (campo válido) |
| `.input-error` | Borda vermelha (campo com erro) |
| `.input-warning` | Borda amarela (atenção) |

```html
<input class="input" placeholder="Nome completo" />
<input class="input input-error" placeholder="Campo obrigatório" />
```

### 6.3 Cards

**Padrão visual:** Todos os cards de conteúdo (módulos, estados, ações) usam fundo branco com textura sutil "repetição logo lateral" — padrão de identidade JAPHub.

| Classe | Descrição |
|---|---|
| `.card` | Card base — `rounded-xl border bg-white shadow-sm` |
| `.card-elevated` | Card com sombra mais forte |
| `.card-hover` | Card com efeito hover (lift + shadow) |
| `.card-interactive` | Card clicável com cursor pointer + hover |
| `.card-gradient` | Card com borda gradiente |

**Textura em cards (padrão obrigatório para cards de conteúdo):**
- Asset: `REPETIÇÃO DE LOGO LATERAL SVG.svg` em `public/icons/` de cada app.
- Config: expor como `repeticaoLogoLateral` no config de ícones do app.
- Estrutura do card:
  - Container: `relative overflow-hidden rounded-xl bg-white border border-gray-200 shadow-sm` (e demais classes do card).
  - Camada de textura: `absolute inset-0 pointer-events-none rounded-xl`, `backgroundImage: url(repeticaoLogoLateral)`, `backgroundRepeat: repeat`, `backgroundSize: 72px`, `opacity: 0.07`.
  - Conteúdo: wrapper com `relative z-10` para ficar acima da textura.

```html
<div class="card relative overflow-hidden p-6">
  <div class="absolute inset-0 pointer-events-none rounded-xl" style="background-image: url(...); background-repeat: repeat; background-size: 72px; opacity: 0.07;"></div>
  <div class="relative z-10">Conteúdo do card</div>
</div>
```

```html
<div class="card p-6">Conteúdo do card</div>
<div class="card card-hover p-6">Card com hover</div>
```

### 6.4 Formulários

| Classe | Descrição |
|---|---|
| `.form-field` | Container de campo (margin-bottom para espaçamento) |
| `.form-label` | Label do campo — `text-sm font-medium` |
| `.form-error` | Mensagem de erro — texto vermelho, `text-xs` |
| `.form-help` | Texto auxiliar — cinza claro, `text-xs` |
| `.form-required` | Indicador de obrigatório (asterisco vermelho) |

```html
<div class="form-field">
  <label class="form-label">
    Email <span class="form-required">*</span>
  </label>
  <input class="input" type="email" />
  <span class="form-error">Email inválido</span>
</div>
```

### 6.5 Tabelas

| Classe | Descrição |
|---|---|
| `.table` | Container da tabela |
| `.table-header` | Cabeçalho da tabela |
| `.table-header-cell` | Célula do cabeçalho — `font-medium text-sm` |
| `.table-body` | Corpo da tabela |
| `.table-row` | Linha da tabela (com hover) |
| `.table-cell` | Célula de dados |

### 6.6 Badges

| Classe | Descrição |
|---|---|
| `.badge` | Badge base — `rounded-full text-xs` inline |
| `.badge-primary` | Badge com cor principal (cinza escuro) |
| `.badge-success` | Badge verde |
| `.badge-warning` | Badge amarelo |
| `.badge-danger` | Badge vermelho |
| `.badge-gray` | Badge cinza neutro |
| `.badge-neutral` | Badge neutro mínimo |

```html
<span class="badge badge-success">Ativo</span>
<span class="badge badge-danger">Vencido</span>
```

### 6.7 Alertas

| Classe | Descrição |
|---|---|
| `.alert` | Alert base — `rounded-lg p-4 border-l-4` |
| `.alert-success` | Alerta verde (borda esquerda verde, bg verde-50) |
| `.alert-warning` | Alerta amarelo |
| `.alert-danger` | Alerta vermelho |
| `.alert-info` | Alerta azul |

```html
<div class="alert alert-success">Operação realizada com sucesso!</div>
<div class="alert alert-danger">Erro ao processar a requisição.</div>
```

### 6.8 Sidebar

| Classe | Descrição |
|---|---|
| `.sidebar` | Container da sidebar — `bg-white border-r` |
| `.sidebar-item` | Item de menu base |
| `.sidebar-item-active` | Item selecionado (destaque visual) |
| `.sidebar-item-inactive` | Item não selecionado |

### 6.9 Stats Cards

| Classe | Descrição |
|---|---|
| `.stats-card` | Card de métrica/estatística |
| `.stats-card-value` | Valor numérico grande |
| `.stats-card-label` | Label descritivo |
| `.stats-card-change-positive` | Variação positiva (verde, seta para cima) |
| `.stats-card-change-negative` | Variação negativa (vermelho, seta para baixo) |
| `.stats-card-change-neutral` | Variação neutra (cinza) |

### 6.10 Loading e Empty States

| Classe | Descrição |
|---|---|
| `.loading-spinner` | Spinner de carregamento animado |
| `.empty-state` | Container de estado vazio centralizado |
| `.empty-state-icon` | Ícone do empty state (cinza, grande) |
| `.empty-state-title` | Título do empty state |
| `.empty-state-description` | Descrição do empty state |

**Tela de transição (cubinho JAPHub):** em todas as telas de carregamento full-screen que usam o cubinho do JAPHub girando, usar sempre o mesmo padrão:

- **Fundo:** `bg-japhub-gray-light` (cinza claro).
- **Layout:** `min-h-screen flex items-center justify-center` (cubinho e texto centralizados na tela).
- **Cubinho:** `w-14 h-14 mx-auto mb-4 opacity-90 animate-spin` (logo JAPHub).
- **Texto:** sempre a palavra **"Carregando"** (sem "..." ou contexto tipo "Carregando aplicativos..."), com `text-japhub-gray-dark text-sm font-medium`.

```html
<div class="min-h-screen bg-japhub-gray-light flex items-center justify-center">
  <div class="text-center">
    <img src="{logoJaphub}" alt="" class="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" />
    <p class="text-japhub-gray-dark text-sm font-medium">Carregando</p>
  </div>
</div>
```

### 6.11 Utilitários Gerais

| Classe | Descrição |
|---|---|
| `.glass` | Glassmorphism claro — `backdrop-blur bg-white/70` |
| `.glass-dark` | Glassmorphism escuro — `backdrop-blur bg-black/50` |
| `.hover-lift` | Hover com elevação (translateY + shadow) |
| `.hover-scale` | Hover com escala sutil |
| `.focus-ring` | Focus ring acessível (outline azul) |
| `.focus-ring-inset` | Focus ring interna |
| `.scrollbar-hide` | Esconde scrollbar (cross-browser) |
| `.touch-target` | Área de toque mínima de 44px para mobile |
| `.safe-area-top` | Padding para safe area superior (notch) |
| `.safe-area-bottom` | Padding para safe area inferior |

**Gradientes:**

| Classe | Descrição |
|---|---|
| `.bg-gradient-primary` | Gradiente escuro (japhub-gray-dark → black) |
| `.bg-gradient-success` | Gradiente verde |
| `.bg-gradient-danger` | Gradiente vermelho |
| `.bg-gradient-info` | Gradiente azul |

---

## 7. Componentes UI Existentes

Antes de criar um componente novo, **verifique se já existe** em uma das apps. Componentes podem ser reutilizados entre módulos.

### 7.1 Dashboard-app (`src/components/ui/`)

| Componente | Descrição |
|---|---|
| `Button` | Botão com variantes, tamanhos e estado de loading |
| `Badge` | Badge com cores semânticas |
| `Card` | Card base com variantes |
| `Modal` | Modal com overlay, título, ações |
| `SearchBar` | Barra de busca com ícone e debounce |
| `FilterTabs` | Tabs para filtrar listas |
| `StatsCard` | Card de métrica com ícone, valor e variação |
| `EmptyState` | Estado vazio com ícone, título e descrição |
| `Dropdown` | Menu dropdown posicionado |
| `SkeletonLoader` | Loader de conteúdo (shimmer) |
| `Loading` | Spinner de loading simples |
| `LoadingState` | Estado de loading com mensagem |
| `EnhancedLoadingSpinner` | Loading spinner avançado com animação |
| `EnhancedToast` | Toast notification estilizado |
| `PageTransition` | Wrapper de transição entre páginas (Framer Motion) |
| `AdvancedSearch` | Busca avançada com filtros múltiplos |

### 7.2 Japfinance-app (`src/components/ui/`)

| Componente | Descrição |
|---|---|
| `Button` | Botão com variantes |
| `Card` | Card base |
| `SearchBar` | Barra de busca |
| `FilterTabs` | Tabs de filtro |
| `StatusBadge` | Badge de status contextual |
| `Skeleton` | Loader de conteúdo |
| `LoadingSpinner` | Spinner de loading |
| `LoadingView` | View completa de loading |
| `MetricCard` | Card de métrica financeira |
| `MetricCardSkeleton` | Skeleton do MetricCard |
| `ChartSkeleton` | Skeleton de gráfico |
| `EmptyState` | Estado vazio |
| `Drawer` | Painel lateral deslizante |
| `OverlayModal` | Modal com overlay e animação |
| `DateRangePicker` | Seletor de período |
| `DueDatePill` | Pill de data de vencimento com cor contextual |
| `FileUpload` | Componente de upload de arquivo |
| `SearchHelp` | Dicas de busca |
| `Autocomplete` | Input com sugestões autocomplete |
| `Tooltip` | Tooltip posicionado |
| `TypeBadge` | Badge de tipo (receita/despesa) |
| `AccessDenied` | Tela de acesso negado |
| `LazyImage` | Imagem com lazy loading e fallback |
| `CardPagination` | Paginação para listas de cards |
| `CurrencyInput` | Input formatado para moeda (R$) |

### Equivalência entre Apps

| Funcionalidade | Dashboard-app | Japfinance-app |
|---|---|---|
| Modal | `Modal` | `OverlayModal` |
| Loading | `Loading` / `LoadingState` | `LoadingSpinner` / `LoadingView` |
| Skeleton | `SkeletonLoader` | `Skeleton` |
| Badge | `Badge` | `StatusBadge` / `TypeBadge` |
| Métricas | `StatsCard` | `MetricCard` |

---

## 8. Bibliotecas e Dependências

### Design System (biblioteca oficial)

| Biblioteca | Uso |
|---|---|
| **@japhub/ui** | **Design system oficial** — componentes (Button, Card, Modal, Sidebar, Table, etc.), tokens (cores, spacing, radius, motion) e preset Tailwind. **Uso obrigatório** em todos os apps da plataforma. Localização: `packages/ui`. Ver [README do pacote](packages/ui/README.md). |

### Core

| Biblioteca | Versão | Uso |
|---|---|---|
| **React** | 18.x | Framework de UI |
| **Tailwind CSS** | 3.x | Estilização utility-first (usar preset de `@japhub/ui`) |
| **TypeScript** | — | Tipagem estática |

### UI e Animação

| Biblioteca | Uso |
|---|---|
| **Framer Motion** | Animações complexas, transições de página, gestos |
| **Lucide React** | Biblioteca de ícones (SVG, consistente) |
| **clsx** | Concatenação condicional de classes |
| **tailwind-merge** | Merge inteligente de classes Tailwind (resolve conflitos) |

### Formulários e Validação

| Biblioteca | Uso |
|---|---|
| **React Hook Form** | Gerenciamento de formulários (performático, uncontrolled) |

### Feedback

| Biblioteca | Uso |
|---|---|
| **React Hot Toast** | Notificações toast |

### Gráficos e Dados

| Biblioteca | Uso |
|---|---|
| **Recharts** | Gráficos (bar, line, pie, area) |
| **TanStack React Virtual** | Virtualização de listas longas |

### Utilitário Comum: `cn()`

Combina `clsx` + `tailwind-merge` para composição segura de classes:

```tsx
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

**Uso:**
```tsx
<div className={cn(
  'card p-6',
  isActive && 'border-accent-success',
  className
)}>
```

---

## 9. Padrões de Layout

### 9.1 Estrutura de Página

```
┌──────────────────────────────────────────────────┐
│  Sidebar (bg-white, border-r)  │  Conteúdo       │
│  ┌──────────────────────────┐  │  ┌────────────┐ │
│  │  Logo                    │  │  │  Header    │ │
│  │  Nav Items               │  │  │  (título)  │ │
│  │  ...                     │  │  ├────────────┤ │
│  │                          │  │  │            │ │
│  │                          │  │  │  Body      │ │
│  │                          │  │  │  (content) │ │
│  │                          │  │  │            │ │
│  └──────────────────────────┘  │  └────────────┘ │
└──────────────────────────────────────────────────┘
         bg-japhub-gray-light (body inteiro)
```

### 9.2 Tokens de Layout

| Elemento | Classes |
|---|---|
| **Body** | `bg-japhub-gray-light min-h-screen` |
| **Sidebar** | `bg-white border-r border-gray-200` |
| **Card** | `bg-white rounded-xl border border-gray-200 shadow-sm` |
| **Modal overlay** | `bg-black/50 backdrop-blur-sm` |
| **Modal container** | `bg-white rounded-xl shadow-soft-lg` |

### 9.3 Espaçamento de Página

| Padrão | Uso |
|---|---|
| `space-y-6` | Espaçamento padrão entre seções de uma página |
| `space-y-8` | Espaçamento maior para páginas com menos seções |
| `p-6` | Padding interno de cards e containers |
| `gap-4` | Gap em grids de cards |
| `gap-6` | Gap em grids com mais respiro |

#### 9.3.1 Espaçamento entre header e conteúdo (obrigatório)

Em todas as telas com layout sidebar + header, o **espaço vertical entre a borda inferior do header e o primeiro elemento do conteúdo** deve ser padronizado para evitar telas “soltas” ou com excesso de espaço.

| Token | Classe Tailwind | Valor | Uso |
|-------|------------------|--------|-----|
| **Header-to-content (top)** | `pt-3` (base) / `lg:pt-4` (desktop) | 12px / 16px | Padding-top da área de conteúdo (`.main-container` ou equivalente). **Não** somar outro padding-top no primeiro bloco da página. |
| **Conteúdo (bottom)** | `pb-6` / `lg:pb-8` | 24px / 32px | Padding-bottom da área de conteúdo. |
| **Conteúdo (horizontal)** | `px-6 lg:px-8 xl:px-10` | 24px / 32px / 40px | Padding horizontal da área de conteúdo. |

**Regra:** O container principal do conteúdo (ex.: `main-container`) deve usar `pt-3 pb-6 lg:pt-4 lg:pb-8` e `px-6 lg:px-8 xl:px-10`. As páginas **não** devem adicionar um wrapper com `p-6` ou `pt-6` em volta do conteúdo, pois isso duplica o espaço e quebra o alinhamento entre telas.

### 9.4 Grid de Cards

```html
<!-- Grid responsivo padrão -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  <div class="card p-6">Card 1</div>
  <div class="card p-6">Card 2</div>
  <div class="card p-6">Card 3</div>
</div>

<!-- Grid de métricas (4 colunas em tela grande) -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  <StatsCard />
  <StatsCard />
  <StatsCard />
  <StatsCard />
</div>
```

### 9.5 Padrão de telas (obrigatório)

Todas as telas internas (exceto home e login) devem seguir este padrão para manter consistência entre **sistema_admin**, **dashboard-app** e **submission-app**.

#### Sidebar

| Obrigatório | Descrição |
|-------------|-----------|
| **Nome do módulo** | No topo da sidebar: logo (cubinho) + **nome do módulo** (ex.: **JAPForm**, **Sistema Admin**), nunca "JAPHUB". Incluir subtítulo em menor destaque (ex.: "Formulários", "Dashboard", "Administração"). |
| **Todos os Apps** | Botão/link para voltar ao seletor de apps (auth-app). |
| **Perfil do usuário** | Avatar, nome e e-mail (quando a sidebar está expandida). |
| **Sair** | **Obrigatório.** Opção de logout na parte inferior da sidebar, **acima** do botão Recolher. Ícone `LogOut` (Lucide), texto "Sair". **Deve ter o mesmo contorno** dos outros elementos da sidebar (ex.: `border border-white/10 bg-white/10 hover:bg-white/20`, `rounded-xl`). Padrão em todas as sidebars. |
| **Recolher** | Botão para recolher/expandir a sidebar, **abaixo** da opção Sair. |

#### Header (área de saudação no topo do conteúdo)

- **Referência:** igual ao header/hero da tela principal do **JAPForm** (submission-app).
- **Estrutura:** uma única linha (ou wrap em telas pequenas) com:
  - **Ícone:** logo circular Japurabilidade (`circuloJapurabilidade`), `w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain` — sem card, sem fundo extra.
  - **Saudação:** H1 com `text-2xl sm:text-3xl font-bold tracking-tight`; texto "Olá," em `text-japhub-gray-dark`; primeiro nome do usuário em `text-japhub-gray-medium`.
  - **Subtítulo:** uma linha em `text-base text-japhub-gray-medium mt-0.5` (ex.: "Administração do Sistema", "Selecione seu estado...", "Centro de controle de formulários").
- **Container:** `flex flex-wrap items-center gap-5`; entre ícone e bloco de texto, `gap-4`.
- **Não incluir** no header: barra de busca (a busca fica no conteúdo da página, se existir); **nem botões de ação como "Voltar"**. Botões de navegação (ex.: Voltar, Abrir Inbox) devem ficar em uma **faixa separada acima do header**, com borda inferior (`border-b border-gray-200`) para deixar claro que não fazem parte do header. O header contém apenas: ícone Japurabilidade + título da página + subtítulo.
- **Opções de Voltar:** em todo o sistema, botões/links de "Voltar" devem exibir **apenas o ícone** (ex.: `ArrowLeft`), sem o texto "Voltar", para interface mais limpa. Usar `title` e `aria-label` para acessibilidade (ex.: "Voltar", "Voltar aos setores").

#### Padding da área de conteúdo

- **Padrão:** `px-6 lg:px-8 xl:px-10` (horizontal). **Top:** `pt-3 lg:pt-4` (espaço entre header e primeiro conteúdo — ver [9.3.1](#931-espaçamento-entre-header-e-conteúdo-obrigatório)). **Bottom:** `pb-6 lg:pb-8`. Não usar `px-4` no mobile. Não duplicar padding-top em wrappers internos da página.
- O container da coluna principal deve ter `overflow-hidden` para evitar vazamento de layout; o root da tela deve ter `min-h-screen` (e `h-screen` quando o layout for fixo).

#### Footer

- **Tamanho e conteúdo:** idênticos ao footer do **submission-app** (JAPForm).
- **Classes recomendadas:** `flex-shrink-0 border-t border-gray-200/60 bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-6`.
- **Slogan:** SVG "Tradição que guia, inovação que acelera" com `h-12 w-auto max-w-[320px] object-contain opacity-90`, centralizado.

#### Header e footer: comportamento estático (padrão global)

Aplicar em **todos os módulos, telas e subtelas**, exceto tela inicial e login:

- **Footer:** deve ser **sempre estático** — fixo na parte inferior da área de conteúdo, fora da área de scroll (`flex-shrink-0`; o scroll fica apenas no `main`).
- **Header:** **não deve ser estático**. O header deve rolar junto com o conteúdo (dentro da área de scroll do `main`) em todas as telas. Apenas o footer permanece fixo.

#### Barra de rolagem (scrollbar)

- **Área principal (main):** usar a classe `main-scroll-clean` no container que tem `overflow-auto` ou `overflow-y-auto`.
- **Navegação da sidebar:** usar a classe `sidebar-nav-scroll` no `<nav>` que rola.

As classes devem ser definidas no CSS global de cada app (ex.: `index.css`, `globals.css`) com o mesmo visual: scrollbar fina (6px), track transparente, thumb discreta (cinza claro na área principal; branco semitransparente na sidebar).

### 9.6 Referência de layout: submission-app (JAPForm)

Use como **referência visual e técnica** o layout do **submission-app** (JAPForm): header (hero), footer, tipografia, tamanhos de títulos, distâncias entre ícones, sidebar e espaçamentos gerais. Novos módulos devem seguir estes valores para manter consistência.

#### Estrutura geral do app (AppLayout)

| Área | Descrição |
|------|-----------|
| **Container** | `h-screen min-h-screen bg-japhub-gray-light flex overflow-hidden` |
| **Sidebar** | Fixa à esquerda; área principal com `flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden` |
| **Conteúdo** | `flex-1 min-h-0 overflow-y-auto` (scroll só na área principal) |
| **Footer** | Fixo na parte inferior da área principal, fora do scroll |

#### Header / Hero (topo da página)

| Elemento | Classes / valor |
|----------|------------------|
| **Container do hero** | `flex flex-wrap items-center gap-5 mb-8` |
| **Ícone + texto** | `flex items-center gap-4` (distância entre ícone e bloco de título) |
| **Ícone Japurabilidade** | `w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain` — sem fundo branco/círculo extra |
| **Título (H1)** | `text-2xl sm:text-3xl font-bold text-japhub-black tracking-tight` |
| **Subtítulo / descrição** | `text-base text-japhub-gray-medium mt-0.5` |
| **Título de seção (H2)** | `text-lg font-bold text-japhub-black mb-1` |
| **Instrução abaixo do H2** | `text-sm text-japhub-gray-medium mb-4` |

#### Footer

| Propriedade | Valor |
|-------------|--------|
| **Background** | Mesmo tom do fundo: `bg-japhub-gray-light` (não usar cinza escuro) |
| **Borda** | `border-t border-gray-200/60` |
| **Padding** | `py-6`, `px-6 lg:px-8 xl:px-10` |
| **Conteúdo** | Centralizado: `flex justify-center` |
| **Slogan (Tradição que guia…)** | `h-12 w-auto max-w-[320px] object-contain opacity-90` (SVG) |

#### Sidebar (barra lateral escura)

| Elemento | Classes / valor |
|----------|------------------|
| **Background** | `bg-japhub-gray-dark` (#3E3F40) |
| **Largura** | Expandida: `w-72` (18rem) — Recolhida: `w-[4.5rem]` |
| **Textura Japurabilidade** | `backgroundImage: url(circuloJapurabilidade)`, `backgroundSize: 420px`, `opacity: 0.12`, `backgroundRepeat: repeat` |
| **Borda** | `border-r border-white/5` |
| **Logo (cubinho) + título** | Container: `border-b border-white/10` — padding: `p-5` (recolhido: `px-3 py-4`) |
| **Gap logo ↔ título** | `gap-3` |
| **Logo** | `w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center overflow-hidden p-1.5` |
| **Nome do módulo** | `font-display text-xl font-extrabold text-white tracking-tight leading-none` (ex.: JAPForm, Sistema Admin) |
| **Botão "Todos os Apps"** | `mt-4`, `gap-3`, `px-3 py-2.5`, `rounded-xl`, `bg-white/10 hover:bg-white/20`, `text-sm font-medium`, ícone `w-4 h-4` |
| **Itens de navegação** | `gap-3`, `px-3 py-2.5`, `rounded-xl`, `text-sm font-medium` — ícones `w-5 h-5` |
| **Label de grupo (ex.: Setores)** | `text-[10px] font-semibold text-white/50 uppercase tracking-widest`, `px-3 py-1.5` |
| **Avatar usuário** | `w-8 h-8 rounded-lg bg-white/20`, texto `text-sm font-medium` e `text-[11px] text-white/50` |
| **Botão recolher** | Mesmo padding e estilo dos itens; ícone `w-4 h-4` no quadrado 8×8 |

#### Tipografia de referência

| Uso | Classe |
|-----|--------|
| H1 (saudação / página) | `text-2xl sm:text-3xl font-bold text-japhub-black tracking-tight` |
| H2 (seção) | `text-lg font-bold text-japhub-black mb-1` |
| Corpo principal | `text-base text-japhub-gray-medium` ou `text-sm` |
| Corpo secundário | `text-sm text-japhub-gray-medium` |
| Caption / helper | `text-xs text-japhub-gray-medium` |
| Label pequeno (cards, badges) | `text-xs font-semibold text-japhub-gray-medium` |

#### Espaçamentos de referência

| Contexto | Valor |
|----------|--------|
| Padding da página | `p-6 lg:p-8 xl:p-10` |
| Entre hero e próxima seção | `mb-8` |
| Entre seções grandes | `mb-10` |
| Entre blocos médios | `mb-6` |
| Gap entre ícone e texto (hero) | `gap-4` |
| Gap entre linhas do hero | `gap-5` |
| Grid de cards (ex.: estados) | `gap-3` ou `gap-4` |
| Entre título de seção e conteúdo | `mb-1` (título) + `mb-4` (instrução) |

#### Cards de ação (ex.: módulos, estados)

| Elemento | Classes |
|----------|---------|
| Container | `rounded-xl border-2 border-gray-200 bg-white shadow-sm`, `py-4 px-3`, `gap-0.5` (entre sigla e nome) |
| Título do card | `text-2xl font-extrabold text-japhub-black tracking-tight leading-none` (sigla) |
| Subtítulo | `text-xs font-semibold text-japhub-gray-medium leading-tight` |
| Ícone em card | `w-10 h-10 rounded-lg bg-gray-100`, ícone `w-5 h-5 text-gray-800` |

---

## 10. Padrões de Formulário

### 10.1 Estrutura com React Hook Form

```tsx
import { useForm } from 'react-hook-form';
import { AlertCircle } from 'lucide-react';

interface FormData {
  nome: string;
  email: string;
}

function MeuFormulario() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>();

  const onSubmit = (data: FormData) => {
    // processar dados
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="form-field">
        <label className="form-label">
          Nome <span className="form-required">*</span>
        </label>
        <input
          className={cn('input', errors.nome && 'input-error')}
          {...register('nome', { required: 'Nome é obrigatório' })}
        />
        {errors.nome && (
          <span className="form-error flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {errors.nome.message}
          </span>
        )}
      </div>

      <div className="form-field">
        <label className="form-label">Email</label>
        <input
          className="input"
          type="email"
          {...register('email')}
        />
        <span className="form-help">Opcional</span>
      </div>

      <div className="flex justify-end gap-3">
        <button type="button" className="btn btn-ghost">Cancelar</button>
        <button type="submit" className="btn btn-primary">Salvar</button>
      </div>
    </form>
  );
}
```

### 10.2 Regras de Formulário

| Regra | Implementação |
|---|---|
| Gerenciamento de estado | Sempre usar `React Hook Form` com `useForm` |
| Validação | Inline via `register` com mensagens em português |
| Feedback visual | Classes `input-error`, `input-success` no input |
| Mensagem de erro | `.form-error` com ícone `AlertCircle` do Lucide |
| Labels | `.form-label` — sempre visível, nunca apenas placeholder |
| Campos obrigatórios | `.form-required` (asterisco vermelho) junto ao label |
| Texto auxiliar | `.form-help` abaixo do input quando necessário |
| Botões de ação | Alinhados à direita (`flex justify-end gap-3`) |
| Ordem dos botões | Cancelar (ghost) → Ação principal (primary) |

### 10.3 Criação de formulários no JAPForm (Dashboard) — Regra obrigatória

Na criação e edição de formulários no **JAPForm (dashboard-app)**, é **obrigatório** informar:

| Campo | Obrigatório | Descrição |
|-------|-------------|-----------|
| **Estado(s)** | Sim (pelo menos um) | UF(s) ao(s) qual(is) o formulário pertence. Permite organização e filtros por estado. Armazenado em `formSchema.settings.stateIds` (array de códigos UF). |
| **Setor** | Sim | Setor ao qual o formulário pertence. Campo `sectorId` no formulário. |

- **Motivo:** Manter a organização por filtros nas telas de estatísticas (Total de Formulários, Total de Respostas, Respostas Hoje, Pendentes), que seguem a hierarquia **Estado → Setor → Formulários**.
- **Validação:** O frontend (FormBuilder) e o backend (rotas de criação/atualização de formulários) devem rejeitar salvamento sem estado(s) e setor.
- **Lista de estados:** Usar a constante `ESTADOS_BR` (UFs brasileiras) em `dashboard-app/src/constants/estados.ts`.

---

## 11. Do's and Don'ts

### DO (Faça)

| Prática | Motivo |
|---|---|
| Usar tokens `japhub-*` para cores base (95% do design) | Mantém a identidade grayscale da Japurá Pneus |
| Usar acentos contextuais **apenas** para feedback (5%) | Cores de acento indicam estados, não decoram a UI |
| Usar componentes existentes antes de criar novos | Evita duplicação, mantém consistência |
| Manter a identidade grayscale | Identidade da marca |
| Usar **Lucide React** para ícones | Biblioteca padrão, SVG otimizado, consistente |
| Usar **Framer Motion** para animações complexas | Animações performáticas e declarativas |
| Usar **React Hook Form** para formulários | Performático (uncontrolled), API simples |
| Manter `rounded-xl` para cards | Padrão visual do JapHub |
| Manter `rounded-lg` para inputs e botões | Padrão visual do JapHub |
| Implementar estados de loading (Skeleton) | UX profissional, evita layout shift |
| Implementar empty states | Orienta o usuário quando não há dados |
| Usar `cn()` (clsx + tailwind-merge) para classes | Composição segura sem conflitos |
| Usar **React Hot Toast** para notificações | Feedback visual não intrusivo |
| Usar tokens de espaçamento Tailwind (`p-4`, `gap-6`, etc.) | Consistência e responsividade |

### DON'T (Não faça)

| Prática | Motivo |
|---|---|
| Usar cores de acento como cores principais de UI | Quebra a identidade grayscale |
| Criar novos componentes se já existe equivalente | Fragmenta o design system |
| Usar cores fora da paleta definida | Inconsistência visual |
| Usar outras bibliotecas de ícones | Múltiplas libs = inconsistência + bundle maior |
| Usar `px` fixo para espaçamento | Usar tokens Tailwind para responsividade |
| Esquecer estados de loading (Skeleton) | UX pobre, layout shift |
| Esquecer empty states | Usuário fica perdido sem dados |
| Usar `alert()` ou `confirm()` nativos | Quebra a experiência; usar Modal + Toast |
| Criar CSS customizado sem necessidade | Tailwind + classes utilitárias cobrem 99% dos casos |
| Hardcodar cores em hex no JSX | Usar sempre os tokens definidos |
| Ignorar responsividade | Grid system e breakpoints Tailwind são obrigatórios |
| Criar animações com CSS puro complexo | Usar Framer Motion ou as classes `animate-*` |

---

## 12. Referência Rápida para Novos Módulos

### Checklist de Criação de Módulo

```
□ Usar bg-japhub-gray-light como background da página
□ Cards com bg-white rounded-xl border border-gray-200 shadow-sm
□ Tipografia com Inter (font-sans)
□ Ícones com Lucide React
□ Formulários com React Hook Form
□ Notificações com React Hot Toast
□ Animações com classes animate-* ou Framer Motion
□ Estado de loading com Skeleton/Loading
□ Empty states com EmptyState
□ Responsividade testada (mobile → desktop)
□ Classes utilitárias do globals.css (btn, input, card, badge, etc.)
□ Cores: 95% grayscale (japhub-*), 5% acentos para feedback
```

### Template de Página

```tsx
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MinhaPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonLoader />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Search}
        title="Nenhum item encontrado"
        description="Comece adicionando um novo item."
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header da página */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-japhub-black">
          Minha Página
        </h1>
        <button className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Novo Item
        </button>
      </div>

      {/* Grid de cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => (
          <div key={item.id} className="card card-hover p-6">
            {/* conteúdo do card */}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
```

### Mapa de Decisão de Componentes

```
Preciso de um botão?
  → Usar classe .btn + variante (.btn-primary, .btn-ghost, etc.)
  → Ou componente <Button> se disponível

Preciso mostrar status?
  → Badge (.badge-success, .badge-danger, etc.)
  → Ou componente <StatusBadge> / <Badge>

Preciso de um modal?
  → Dashboard: <Modal>
  → Japfinance: <OverlayModal>

Preciso exibir métricas?
  → Dashboard: <StatsCard>
  → Japfinance: <MetricCard>

Preciso de loading?
  → Conteúdo: <SkeletonLoader> / <Skeleton>
  → Página inteira: <LoadingState> / <LoadingView>
  → Spinner: <Loading> / <LoadingSpinner>

Preciso notificar o usuário?
  → Sucesso/erro pontuais: toast.success() / toast.error()
  → Alerta persistente na tela: .alert + variante

Preciso de um formulário?
  → React Hook Form + classes .input, .form-field, .form-label, .form-error

Preciso de um ícone?
  → import { NomeDoIcone } from 'lucide-react'

Preciso de uma animação?
  → Simples: classes animate-* (fade-in, slide-up, etc.)
  → Complexa: Framer Motion (<motion.div>)
```

---

> **Mantenha este documento atualizado** conforme novos componentes e padrões forem criados.
> Qualquer dúvida, consulte os arquivos `globals.css` e `tailwind.config.js` de cada app.
