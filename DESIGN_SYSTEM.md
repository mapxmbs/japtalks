# JAPHub Design System — Manual Unificado

> Referência visual e técnica para desenvolvimento na plataforma JAPHub.
> Identidade visual da **Japurá Pneus** — minimalista, profissional, grayscale.
>
> **Fonte de verdade dos tokens:** `packages/ui/src/tokens/`
> **Classes compostas:** `shared/designTokens.ts`
> **Preset Tailwind:** `packages/ui/tailwind.preset.js`

---

## Índice

1. [Identidade Visual e Princípios](#1-identidade-visual-e-princípios)
2. [Paleta de Cores](#2-paleta-de-cores)
3. [Tipografia](#3-tipografia)
4. [Espaçamento](#4-espaçamento)
5. [Border Radius](#5-border-radius)
6. [Sombras](#6-sombras)
7. [Motion e Animações](#7-motion-e-animações)
8. [Breakpoints](#8-breakpoints)
9. [DesignTokens — Classes Compostas](#9-designtokens--classes-compostas)
10. [Componentes — Regras de Aplicação](#10-componentes--regras-de-aplicação)
11. [Setup para Novos Projetos](#11-setup-para-novos-projetos)
12. [Do's and Don'ts](#12-dos-and-donts)
13. [Checklist de Nova Tela](#13-checklist-de-nova-tela)
14. [Padrões transversais da plataforma (2026)](#14-padrões-transversais-da-plataforma-2026)

---

## 1. Identidade Visual e Princípios

O JAPHub é a plataforma interna da Japurá Pneus. Toda a interface segue uma identidade **grayscale** — limpa, profissional e com foco em legibilidade.

### Distribuição de Cor

```
95%  ████████████████████████████████████████  Grayscale (japhub-*)
 5%  ███                                      Acentos contextuais (feedback)
```

### Princípios de Design

| Princípio | Descrição |
|---|---|
| **Grayscale first** | 95% da interface usa tons de cinza. Cor aparece apenas como feedback contextual. |
| **Consistência** | Reutilizar tokens, DesignTokens e componentes existentes. Não reinventar. |
| **Clareza** | Hierarquia visual clara com tipografia e espaçamento bem definidos. |
| **Performance** | Estados de loading (Skeleton), empty states e transições suaves. |
| **Acessibilidade** | Contraste adequado, focus rings visíveis, touch targets de 44px mínimo. |

---

## 2. Paleta de Cores

> Fonte: `packages/ui/src/tokens/colors.ts`

### 2.1 Cores Base JAPHub (95% do design)

Estas são as cores que compõem a interface no dia-a-dia. Toda estrutura visual — textos, backgrounds, cards, botões, bordas — usa exclusivamente esses tokens.

| Token Tailwind | Hex | Valor TS (`colors.japhub`) | Uso |
|---|---|---|---|
| `japhub-black` | `#000000` | `black` | Texto principal, títulos, headings |
| `japhub-gray-dark` | `#202121` | `grayDark` | Sidebar, botões primários, ícones, texto primário |
| `japhub-gray-medium` | `#827F7F` | `grayMedium` | Texto secundário, bordas, placeholders |
| `japhub-gray-light` | `#F0EFEE` | `grayLight` | Background geral de todas as apps |
| `japhub-white` | `#FFFFFF` | `white` | Background de cards, modais, áreas de conteúdo |

> **Alias:** `colors.japhub.sidebar` (`#202121`) é um alias de `grayDark` — usar `japhub-gray-dark` no Tailwind.
>
> **IMPORTANTE:** O hex `#3E3F40` é **legado** (`grayDarkLegacy`). Não usar em código novo. Sempre usar `#202121` (`japhub-gray-dark`).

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

| Contexto | Cor principal (600) | Hex | Uso |
|---|---|---|---|
| Success | `success-600` | `#059669` | Sucesso, aprovação, valores positivos |
| Error | `error-600` | `#DC2626` | Erro, exclusão, rejeição |
| Warning | `warning-600` | `#D97706` | Atenção, alertas |
| Info | `info-600` | `#2563EB` | Informação, links, destaques |

### 2.3 Escalas Semânticas Completas (50–900)

Cada cor semântica possui uma escala de 50 a 900 para backgrounds suaves, bordas, textos e estados.

#### Success (verde)

| Shade | Hex | Uso típico |
|---|---|---|
| `success-50` | `#F0FDF4` | Background suave de alertas/badges |
| `success-100` | `#DCFCE7` | Background hover |
| `success-200` | `#BBF7D0` | Bordas suaves |
| `success-300` | `#86EFAC` | Ícones leves |
| `success-400` | `#4ADE80` | Indicadores |
| `success-500` | `#22C55E` | Ícones, textos de destaque |
| `success-600` | `#059669` | **Cor principal** |
| `success-700` | `#047857` | Hover de botões |
| `success-800` | `#065F46` | Textos sobre bg claro |
| `success-900` | `#064E3B` | Textos de alto contraste |

#### Error (vermelho)

| Shade | Hex | Uso típico |
|---|---|---|
| `error-50` | `#FEF2F2` | Background suave |
| `error-100` | `#FEE2E2` | Background hover |
| `error-200` | `#FECACA` | Bordas suaves |
| `error-300` | `#FCA5A5` | Ícones leves |
| `error-400` | `#F87171` | Indicadores |
| `error-500` | `#EF4444` | Ícones, textos de destaque |
| `error-600` | `#DC2626` | **Cor principal** |
| `error-700` | `#B91C1C` | Hover de botões |
| `error-800` | `#991B1B` | Textos sobre bg claro |
| `error-900` | `#7F1D1D` | Textos de alto contraste |

#### Warning (amarelo/âmbar)

| Shade | Hex | Uso típico |
|---|---|---|
| `warning-50` | `#FFFBEB` | Background suave |
| `warning-100` | `#FEF3C7` | Background hover |
| `warning-200` | `#FDE68A` | Bordas suaves |
| `warning-300` | `#FCD34D` | Ícones leves |
| `warning-400` | `#FBBF24` | Indicadores |
| `warning-500` | `#F59E0B` | Ícones, textos de destaque |
| `warning-600` | `#D97706` | **Cor principal** |
| `warning-700` | `#B45309` | Hover de botões |
| `warning-800` | `#92400E` | Textos sobre bg claro |
| `warning-900` | `#78350F` | Textos de alto contraste |

#### Info (azul)

| Shade | Hex | Uso típico |
|---|---|---|
| `info-50` | `#EFF6FF` | Background suave |
| `info-100` | `#DBEAFE` | Background hover |
| `info-200` | `#BFDBFE` | Bordas suaves |
| `info-300` | `#93C5FD` | Ícones leves |
| `info-400` | `#60A5FA` | Indicadores |
| `info-500` | `#3B82F6` | Ícones, textos de destaque |
| `info-600` | `#2563EB` | **Cor principal** |
| `info-700` | `#1D4ED8` | Hover de botões |
| `info-800` | `#1E40AF` | Textos sobre bg claro |
| `info-900` | `#1E3A8A` | Textos de alto contraste |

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

> Fonte: `packages/ui/src/tokens/typography.ts`

### Fonte Principal

| Propriedade | Valor |
|---|---|
| **Família** | `Inter` (Google Fonts) |
| **Fallback** | `system-ui`, `sans-serif` |
| **Tailwind** | `fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }` |

### Escala de Tamanhos

| Token | Tamanho | Line-height | Classe Tailwind |
|---|---|---|---|
| `xs` | 0.75rem (12px) | 1rem (16px) | `text-xs` |
| `sm` | 0.875rem (14px) | 1.25rem (20px) | `text-sm` |
| `base` | 1rem (16px) | 1.5rem (24px) | `text-base` |
| `lg` | 1.125rem (18px) | 1.75rem (28px) | `text-lg` |
| `xl` | 1.25rem (20px) | 1.75rem (28px) | `text-xl` |
| `2xl` | 1.5rem (24px) | 2rem (32px) | `text-2xl` |
| `3xl` | 1.875rem (30px) | 2.25rem (36px) | `text-3xl` |
| `4xl` | 2.25rem (36px) | 2.5rem (40px) | `text-4xl` |
| `5xl` | 3rem (48px) | 1 | `text-5xl` |

### Pesos

| Token | Valor | Classe Tailwind |
|---|---|---|
| `normal` | 400 | `font-normal` |
| `medium` | 500 | `font-medium` |
| `semibold` | 600 | `font-semibold` |
| `bold` | 700 | `font-bold` |
| `extrabold` | 800 | `font-extrabold` |

### Letter Spacing

| Token | Valor | Classe Tailwind |
|---|---|---|
| `tighter` | -0.05em | `tracking-tighter` |
| `tight` | -0.025em | `tracking-tight` |
| `normal` | 0em | `tracking-normal` |
| `wide` | 0.025em | `tracking-wide` |
| `wider` | 0.05em | `tracking-wider` |
| `widest` | 0.1em | `tracking-widest` |

### Tabela de Uso por Elemento

| Elemento | Classe Tailwind | Peso | Cor |
|---|---|---|---|
| H1 (página) | `text-2xl` ou `text-3xl` | `font-bold` (700) | `text-japhub-black` |
| H2 (seção) | `text-xl` ou `text-2xl` | `font-semibold` (600) | `text-japhub-black` |
| H3 (sub-seção) | `text-lg` | `font-semibold` (600) | `text-japhub-black` |
| Body | `text-sm` ou `text-base` | `font-normal` (400) | `text-japhub-black` |
| Body secundário | `text-sm` | `font-normal` (400) | `text-japhub-gray-medium` |
| Caption / Helper | `text-xs` | `font-medium` (500) | `text-japhub-gray-medium` |
| Label de form | `text-sm` | `font-medium` (500) | `text-japhub-gray-dark` |

```html
<h1 class="text-2xl font-bold text-japhub-black tracking-tight">Dashboard</h1>
<h2 class="text-xl font-semibold text-japhub-black">Resumo Financeiro</h2>
<p class="text-sm text-japhub-gray-medium">Última atualização: hoje</p>
<label class="text-sm font-medium text-japhub-gray-dark">Nome</label>
```

---

## 4. Espaçamento

> Fonte: `packages/ui/src/tokens/spacing.ts`

### Grid Base: 4px

| Token | Pixels | Tailwind | Uso típico |
|---|---|---|---|
| `0` | 0px | `p-0`, `m-0` | Reset |
| `1` | 4px | `p-1`, `gap-1` | Micro espaço (entre ícone e texto inline) |
| `2` | 8px | `p-2`, `gap-2` | Espaço pequeno (entre itens de lista) |
| `3` | 12px | `p-3`, `gap-3` | Padding de sidebar items, gaps internos |
| `4` | 16px | `p-4`, `gap-4` | Gap padrão em grids de cards |
| `5` | 20px | `p-5`, `gap-5` | Padding do brand panel da sidebar |
| `6` | 24px | `p-6`, `gap-6` | Padding de cards, gap entre seções |
| `8` | 32px | `p-8`, `gap-8` | Padding de containers grandes |
| `10` | 40px | `p-10` | Padding horizontal desktop (xl) |
| `12` | 48px | `p-12` | Espaço entre blocos grandes |
| `16` | 64px | `p-16` | Margens grandes |
| `20` | 80px | `p-20` | Margens extra grandes |

### Espaçamento de Página (padrão obrigatório)

| Área | Classe Tailwind | Valor |
|---|---|---|
| **Horizontal** | `px-6 lg:px-8 xl:px-10` | 24px / 32px / 40px |
| **Top (header → conteúdo)** | `pt-3 lg:pt-4` | 12px / 16px |
| **Bottom** | `pb-6 lg:pb-8` | 24px / 32px |
| **Entre seções** | `space-y-6` | 24px |
| **Entre seções grandes** | `space-y-8` | 32px |
| **Grid de cards** | `gap-4` | 16px |
| **Grid com respiro** | `gap-6` | 24px |

---

## 5. Border Radius

> Fonte: `packages/ui/src/tokens/radius.ts`

| Token | Valor | Classe Tailwind | Uso |
|---|---|---|---|
| `sm` | 8px | `rounded-japhub-sm` | Badges, tags, tooltips |
| `md` | 12px | `rounded-japhub-md` | Inputs, botões, items de sidebar |
| `lg` | 16px | `rounded-japhub-lg` | Cards padrão |
| `xl` | 20px | `rounded-japhub-xl` | Cards grandes, modais |
| `2xl` | 24px | `rounded-japhub-2xl` | Containers, painéis |
| `full` | 999px | `rounded-japhub-full` | Avatares, pills, badges circulares |

**Atalhos comuns no código existente:**

| Classe genérica | Uso no JAPHub |
|---|---|
| `rounded-xl` | Cards (equivalente a ~16px) |
| `rounded-lg` | Inputs e botões (equivalente a ~8px) |
| `rounded-2xl` | Containers grandes |
| `rounded-full` | Avatares |

---

## 6. Sombras

> Fonte: `packages/ui/src/tokens/shadows.ts`

| Token | Valor | Classe Tailwind | Uso |
|---|---|---|---|
| `sm` | `0 1px 2px 0 rgba(0,0,0,0.05)` | `shadow-sm` | Cards em repouso |
| `DEFAULT` | `0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)` | `shadow` | Elevação padrão |
| `md` | `0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)` | `shadow-md` | Cards com leve elevação |
| `lg` | `0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)` | `shadow-lg` | Dropdowns, popovers |
| `xl` | `0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)` | `shadow-xl` | Modais |
| `2xl` | `0 25px 50px -12px rgba(0,0,0,0.25)` | `shadow-2xl` | Elevação máxima |
| `soft-lg` | `0 15px 40px rgba(0,0,0,0.08)` | `shadow-soft-lg` | Modais, elementos flutuantes |
| `japhub-card` | `0 8px 30px rgba(130,127,127,0.18)` | `shadow-japhub-card` | Cards hover, cards interativos |

### Progressão de elevação

```html
<!-- Card em repouso -->
<div class="shadow-sm">...</div>

<!-- Card hover -->
<div class="shadow-sm hover:shadow-japhub-card transition-shadow">...</div>

<!-- Modal -->
<div class="shadow-soft-lg">...</div>
```

---

## 7. Motion e Animações

> Fonte: `packages/ui/src/tokens/motion.ts`

### Durações

| Token | Segundos | Milissegundos | Classe Tailwind | Uso |
|---|---|---|---|---|
| `fast` | 0.12s | 120ms | `duration-motion-fast` | Hover, focus, micro-interações |
| `base` | 0.2s | 200ms | `duration-motion-base` | Transições padrão |
| `slow` | 0.3s | 300ms | `duration-motion-slow` | Animações de entrada/saída |
| `page` | 0.25s | 250ms | `duration-motion-page` | Transições de página |

### Hover Pattern

| Propriedade | Valor |
|---|---|
| `translateY` | -4px (eleva o elemento) |
| `scale` | 1.02 (aumenta levemente) |

```html
<div class="hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg transition-all duration-200">
  Card interativo
</div>
```

### Animações Nomeadas (Keyframes)

| Classe Tailwind | Descrição | Duração |
|---|---|---|
| `animate-[japhub-spin]` | Rotação contínua (loading) | 1.5s linear infinite |
| `animate-[japhub-fade-in]` | Fade in suave | 0.4s ease-out |
| `animate-[japhub-shimmer]` | Shimmer para skeletons | 2s linear infinite |

### Animações CSS Globais

| Classe | Duração | Uso |
|---|---|---|
| `animate-fade-in` | 0.4–0.5s | Entrada suave de elementos |
| `animate-slide-up` | 0.3s | Cards aparecendo de baixo |
| `animate-slide-in` | 0.3s | Sidebar, drawers |
| `animate-bounce-in` | 0.6s | Notificações, toasts |
| `animate-scale-in` | 0.25s | Dropdowns, tooltips |
| `animate-pulse-slow` | 3s infinite | Indicadores de status |
| `shimmer` | 2s infinite | Skeleton loaders |

### Framer Motion — Padrões Comuns

| Padrão | Configuração |
|---|---|
| Fade in | `initial={{ opacity: 0 }}` → `animate={{ opacity: 1 }}` |
| Slide up | `initial={{ opacity: 0, y: 20 }}` → `animate={{ opacity: 1, y: 0 }}` |
| Scale in | `initial={{ scale: 0.95, opacity: 0 }}` → `animate={{ scale: 1, opacity: 1 }}` |
| Stagger | `transition={{ staggerChildren: 0.05 }}` no container |
| Easing | `[0.4, 0, 0.2, 1]` (ease padrão JAPHub) |

---

## 8. Breakpoints

> Fonte: `packages/ui/src/tokens/breakpoints.ts`

| Token | Pixels | Classe Tailwind | Tipo de dispositivo |
|---|---|---|---|
| `sm` | 640px | `sm:` | Celular grande / tablet pequeno |
| `md` | 768px | `md:` | Tablet |
| `lg` | 1024px | `lg:` | Desktop |
| `xl` | 1280px | `xl:` | Desktop grande |
| `2xl` | 1536px | `2xl:` | Monitor ultrawide |

**Abordagem:** Mobile-first. Classes sem prefixo aplicam em todas as telas; prefixos como `lg:` aplicam a partir daquele breakpoint.

---

## 9. DesignTokens — Classes Compostas

> Fonte: `shared/designTokens.ts` — importar via `import { DesignTokens } from '@japhub/shared'`

O objeto `DesignTokens` contém **strings de classes Tailwind prontas** para uso direto no `className`. É a camada de abstração usada por todas as apps do JAPHub para manter consistência visual sem repetir combinações de classes.

### Quando usar

| Situação | Usar |
|---|---|
| Layout compartilhado entre apps | `DesignTokens` |
| Componente que segue padrão Hub | `DesignTokens` |
| Cor ou tamanho isolado | Classes Tailwind diretas (`text-japhub-gray-dark`) |
| Componente do `@japhub/ui` | Props do componente |

### 9.1 Typography — Hierarquia de 4 Níveis

A tipografia do JAPHub segue uma **hierarquia obrigatória de 4 níveis**. Todo texto na interface deve se enquadrar em um desses níveis. Não inventar tamanhos ou combinações fora dessa escala.

```
Nível 1  ████████████████████████  Header / Sidebar  (text-2xl, o maior)
Nível 2  ██████████████████        Títulos de página  (text-xl)
Nível 3  ████████████              Subtítulos         (text-sm, uppercase/semibold)
Nível 4  ████████                  Texto corrido      (text-base / text-sm, corpo)
```

#### Nível 1 — Títulos de Header e Sidebar (o maior)

Usado exclusivamente no header principal (`HubTopbar`, `HubMainHeaderBar`) e no brand panel da sidebar. É o maior texto da interface.

| Token | Classes | Onde usar |
|---|---|---|
| `typography.mainHeaderTitle` | `font-sans text-2xl font-bold tracking-tight leading-none` | Título no header (`HubTopbar`) |
| `typography.sidebarHeaderTitle` | `font-sans text-2xl font-bold tracking-tight leading-none` | Título no brand panel da sidebar |

> **Regra:** `text-2xl` (24px) + `font-bold` (700) + `tracking-tight`. Nunca usar `text-3xl` ou maior nos tokens compostos.

#### Nível 2 — Títulos de Página, Seção, Modal e Card

O segundo maior. Usado para nomear páginas, seções dentro de uma página, modais e cards.

| Token | Classes | Onde usar |
|---|---|---|
| `typography.pageTitle` | `text-xl font-bold text-zinc-900` | Título principal da página |
| `typography.sectionTitle` | `text-xl font-semibold text-zinc-900` | Título de seção (dentro da página) |
| `typography.modalTitle` | `text-xl font-bold text-zinc-900` | Título de modal/dialog |
| `typography.cardTitle` | `text-xl font-semibold text-zinc-900` | Título de card |

> **Regra:** `text-xl` (20px). `font-bold` para títulos primários, `font-semibold` para secundários.

#### Nível 3 — Subtítulos

Texto auxiliar abaixo dos títulos. Menor, com ênfase (uppercase, tracking, semibold).

| Token | Classes | Onde usar |
|---|---|---|
| `typography.mainHeaderSubtitle` | `text-sm font-semibold uppercase tracking-widest` | Subtítulo no header |
| `typography.sidebarHeaderSubtitle` | `text-sm font-semibold uppercase tracking-widest` | Subtítulo no brand panel |
| `typography.pageSubtitle` | `text-sm font-semibold text-zinc-600` | Subtítulo da página |
| `typography.sectionSubtitle` | `text-sm font-semibold text-zinc-600 uppercase tracking-wide` | Subtítulo de seção |
| `typography.cardSubtitle` | `text-sm text-zinc-600` | Subtítulo de card |

> **Regra:** `text-sm` (14px) + `font-semibold`. Subtítulos de sidebar/header são `uppercase tracking-widest`. Subtítulos de página/seção usam `text-zinc-600`.

#### Nível 4 — Texto Corrido (body)

Todo o restante: parágrafos, descrições, labels, captions.

| Token | Classes | Onde usar |
|---|---|---|
| `typography.body` | `text-base text-zinc-900` | Texto principal (16px) |
| `typography.bodySecondary` | `text-base text-zinc-600` | Texto secundário (16px, mais claro) |
| `typography.bodySmall` | `text-sm text-zinc-600` | Texto menor (14px, descrições, helpers) |
| `typography.label` | `text-sm font-medium text-zinc-700` | Labels de formulário |

> **Regra:** `text-base` (16px) para texto principal, `text-sm` (14px) para texto secundário/small. Nunca usar `text-xs` em body — reservado para captions inline fora do DesignTokens.

#### Valores Numéricos (complementar)

Para métricas, KPIs e dashboards:

| Token | Classes | Onde usar |
|---|---|---|
| `typography.value` | `text-2xl font-bold text-zinc-900` | Valores grandes (ex.: "R$ 45.230") |
| `typography.valueSmall` | `text-xl font-semibold text-zinc-900` | Valores médios (ex.: "127 tarefas") |

#### Resumo visual da hierarquia

```
┌─────────────────────────────────────────────────┐
│  Nível 1: "JAPStation"     (2xl bold)           │ ← sidebar / header
│  Nível 2: "Meus Projetos"  (xl bold/semibold)   │ ← título da página
│  Nível 3: "GESTÃO DE PROJETOS" (sm semibold uc) │ ← subtítulo
│  Nível 4: "Gerencie seus projetos..." (base/sm) │ ← corpo de texto
└─────────────────────────────────────────────────┘
```

### 9.2 Cards

| Token | Classes |
|---|---|
| `card.base` | `bg-white rounded-xl border-0 shadow-card transition-all duration-200` |
| `card.padding` | `p-6` |
| `card.paddingSmall` | `p-4` |
| `card.paddingLarge` | `p-8` |
| `card.hover` | `hover:shadow-card-hover hover:bg-zinc-50` |
| `card.container` | `bg-white rounded-2xl border-0 shadow-card-strong p-6` |
| `card.containerLarge` | `bg-white rounded-2xl border-0 shadow-dashboard-container p-8` |

### 9.3 Botões

| Token | Classes | Tamanho real |
|---|---|---|
| `button.primary` | `inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-base font-medium hover:bg-zinc-800 shadow-sm` | ~40px altura |
| `button.secondary` | `inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-800 text-base font-medium hover:bg-zinc-200/80 shadow-sm` | ~40px altura |
| `button.ghost` | `inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-zinc-600 text-base font-medium hover:bg-zinc-100` | ~36px altura |
| `button.danger` | `inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-base font-medium hover:bg-red-700 shadow-sm` | ~40px altura |
| `button.icon` | `p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100` | ~28px |
| `button.active` | `bg-zinc-900 !text-white hover:bg-zinc-800` | Composição sobre outro botão |
| `button.activeSecondary` | `bg-zinc-800 !text-white hover:bg-zinc-700` | Composição sobre outro botão |

### 9.4 Modais

| Token | Classes |
|---|---|
| `modal.overlay` | `fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4` |
| `modal.container` | `bg-white rounded-2xl shadow-2xl...max-w-4xl max-h-[90vh]` |
| `modal.header` | `px-6 py-4 bg-zinc-50/80` |
| `modal.body` | `px-6 py-6 overflow-y-auto flex-1` |
| `modal.footer` | `px-6 py-4 bg-zinc-50/60 flex items-center justify-end gap-3` |

### 9.5 Espaçamento

| Token | Classes | Uso |
|---|---|---|
| `spacing.section` | `space-y-6` | Entre seções |
| `spacing.sectionLarge` | `space-y-8` | Entre seções grandes |
| `spacing.gap` | `gap-4` | Gap padrão |
| `spacing.gapSmall` | `gap-2` | Gap pequeno |
| `spacing.gapLarge` | `gap-6` | Gap grande |
| `spacing.pxSmall` | `px-2` | Padding horizontal mínimo |
| `spacing.px` | `px-3` | Padding horizontal padrão sidebar |
| `spacing.pxMedium` | `px-4` | Padding horizontal médio |
| `spacing.pxLarge` | `px-5` | Padding horizontal grande |
| `spacing.pxXLarge` | `px-6` | Padding horizontal extra grande |
| `spacing.pySmall` | `py-1` | Padding vertical mínimo |
| `spacing.py` | `py-2` | Padding vertical padrão |
| `spacing.pyMedium` | `py-2.5` | Padding vertical médio |
| `spacing.pyLarge` | `py-3` | Padding vertical grande |
| `spacing.pyXLarge` | `py-4` | Padding vertical extra grande |
| `spacing.pSmall` | `p-2` | Padding combinado mínimo |
| `spacing.p` | `p-3` | Padding combinado padrão |
| `spacing.pMedium` | `p-4` | Padding combinado médio |
| `spacing.pLarge` | `p-6` | Padding combinado grande |
| `spacing.pXLarge` | `p-8` | Padding combinado extra grande |

### 9.6 Texto e Background

| Token | Classes |
|---|---|
| `text.primary` | `text-zinc-900` |
| `text.secondary` | `text-zinc-600` |
| `text.tertiary` | `text-zinc-500` |
| `text.muted` | `text-zinc-400` |
| `text.white` | `text-white` |
| `text.success` | `text-emerald-600` |
| `text.warning` | `text-amber-600` |
| `text.error` | `text-red-600` |
| `bg.primary` | `bg-white` |
| `bg.secondary` | `bg-zinc-50` |
| `bg.tertiary` | `bg-zinc-100` |
| `bg.dark` | `bg-zinc-900` |

### 9.7 Variantes JAPHub (para apps com preset Tailwind japhub)

| Token | Classes | Uso |
|---|---|---|
| `japhub.text.primary` | `text-japhub-gray-dark` | Texto principal (apps JAPHub) |
| `japhub.text.secondary` | `text-japhub-gray-medium` | Texto secundário |
| `japhub.text.muted` | `text-japhub-gray-medium` | Texto desativado / placeholder (alias de secondary) |
| `japhub.bg.dark` | `bg-japhub-gray-dark` | Fundo escuro (sidebar) |
| `japhub.bg.light` | `bg-japhub-gray-light` | Fundo claro (página) |
| `japhub.button.primary` | `...bg-japhub-gray-dark text-white...` | Botão primário JAPHub |
| `japhub.button.secondary` | `...bg-white text-japhub-gray-dark...` | Botão secundário JAPHub |
| `japhub.card.base` | `bg-white rounded-xl border-0 shadow-card...` | Card sem borda |
| `japhub.card.baseBordered` | `bg-white rounded-xl border border-zinc-200 shadow-sm...` | Card com borda |
| `japhub.card.sectionLabel` | `text-sm font-semibold uppercase tracking-widest text-japhub-gray-medium` | Label de seção em card |
| `japhub.form.control` | `w-full rounded-xl px-3 py-2.5 border border-zinc-200 bg-white...focus:ring-japhub-gray-dark` | Input padrão JAPHub |
| `japhub.form.controlWithIcon` | `w-full rounded-xl border border-zinc-200 bg-white py-2.5 pr-3 text-sm...focus:ring-japhub-gray-dark` | Input com ícone à esquerda (sem `pl`, adicionar manualmente) |

### 9.8 Formulários (variante sem borda — apps internas)

| Token | Classes | Uso |
|---|---|---|
| `form.control` | `w-full rounded-xl px-3 py-2.5 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:ring-2 focus:ring-zinc-300/70` | Input padrão sem borda (fundo cinza) |
| `form.controlSm` | `w-full rounded-lg px-3 py-2 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:ring-2 focus:ring-zinc-300/70` | Input menor (toolbar, busca) |
| `form.controlInline` | `flex-1 min-w-0 rounded-lg px-3 py-2 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:ring-2 focus:ring-zinc-300/70` | Input inline (dentro de flex row) |

> **Quando usar cada variante:**
> - `japhub.form.control` → formulários em páginas com fundo claro (`bg-japhub-gray-light`), com borda visível
> - `form.control` → formulários dentro de cards brancos, sem borda (fundo `bg-zinc-100` contrasta com o card)
> - `form.controlSm` → campos de busca em toolbars
> - `form.controlInline` → campos dentro de layouts flex horizontais

### 9.9 Bordas e Animações

| Token | Classes |
|---|---|
| `border.default` | `border-0` |
| `border.strong` | `border-2 border-zinc-300` |
| `border.radius` | `rounded-xl` |
| `border.radiusSmall` | `rounded-lg` |
| `border.radiusLarge` | `rounded-2xl` |
| `animation.transition` | `transition-[background-color,color,box-shadow,transform] duration-200` |
| `animation.transitionSlow` | `transition-all duration-300` |
| `animation.hover` | `hover:shadow-lg hover:scale-[1.02]` |

### 9.10 Toolbar de Abas (projectTab)

> Usado nas abas internas de projetos e páginas com filtros. Componentes: `ProjectTabCard`, `ProjectTabToolbar`, `PageToolbar`.

| Token | Classes | Uso |
|---|---|---|
| `projectTab.card` | `rounded-3xl bg-white p-6 lg:p-8 shadow-dashboard-container` | Container principal da aba |
| `projectTab.toolbarWrap` | `w-full space-y-3 pb-4` | Wrapper da toolbar |
| `projectTab.pillsScroll` | `overflow-x-auto -mx-1 px-1 pb-1` | Scroll horizontal dos pills |
| `projectTab.pillsRow` | `flex items-center gap-2 min-w-max` | Linha dos pills |
| `projectTab.pill` | `flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg text-sm font-medium active:scale-[0.98]` | Pill base (40px altura) |
| `projectTab.pillActive` | `bg-zinc-900 text-white shadow-md` | Pill selecionado (escuro) |
| `projectTab.pillInactive` | `bg-zinc-50 border-0 text-zinc-900 shadow-sm hover:bg-zinc-200/70 hover:shadow-md` | Pill não selecionado |
| `projectTab.controlsRow` | `flex flex-col sm:flex-row items-stretch sm:items-center gap-2` | Linha de controles (busca + ações) |
| `projectTab.searchWrap` | `relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-md` | Wrapper do campo de busca |
| `projectTab.iconBtn` | `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-50 text-zinc-600 shadow-sm hover:bg-zinc-200/80 hover:shadow-md active:scale-[0.98]` | Botão de ícone (lupinha, filtro) |
| `projectTab.iconBtnPrimary` | `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white shadow-sm hover:bg-zinc-800 hover:shadow-md active:scale-[0.98]` | Botão de ícone primário |
| `projectTab.viewSegment` | `flex h-10 items-stretch overflow-hidden rounded-xl bg-zinc-100 shadow-sm px-1` | Segmento de visualização (lista/grid/kanban) |
| `projectTab.viewSegmentBtn` | `inline-flex items-center justify-center px-2.5 rounded-lg active:scale-[0.98]` | Botão dentro do segmento |
| `projectTab.viewSegmentBtnActive` | `bg-zinc-900 text-white` | Botão ativo no segmento |
| `projectTab.viewSegmentBtnIdle` | `text-zinc-600 hover:bg-zinc-200/60` | Botão inativo no segmento |

**Anatomia visual da toolbar:**

```
┌──────────────────────────────────────────────────────────────┐
│  [Todas] [Pendentes] [Em andamento] [Concluídas]  │  🔍  ⊞  │
│  ┌─────────────────────────────────┐                         │
│  │ 🔍  Buscar tarefas...          │    [≡] [⊞] [◫]    [+]  │
│  └─────────────────────────────────┘                         │
└──────────────────────────────────────────────────────────────┘
```

- **Linha 1:** Pills de filtro (scroll horizontal) + ícones de ação à direita
- **Linha 2:** Campo de busca (com lupinha) + segmento de visualização + botão de ação principal

**Exemplo de uso:**

```tsx
import { ProjectTabCard, ProjectTabToolbar, projectTabPillClass } from '@/components/layout/ProjectTabToolbar';
import { DesignTokens } from '@japhub/shared';

function MinhaAba() {
  return (
    <ProjectTabCard>
      <ProjectTabToolbar
        topRow={
          <>
            {filtros.map((f) => (
              <button
                key={f.id}
                onClick={() => setFiltro(f.id)}
                className={projectTabPillClass(filtroAtivo === f.id)}
              >
                <f.icon className="h-4 w-4" />
                <span>{f.label}</span>
              </button>
            ))}
          </>
        }
        searchPlaceholder="Buscar..."
        searchValue={busca}
        onSearchChange={setBusca}
        trailing={
          <button className={DesignTokens.projectTab.iconBtnPrimary}>
            <Plus className="w-5 h-5" />
          </button>
        }
      />
      {/* Conteúdo da aba */}
    </ProjectTabCard>
  );
}
```

### 9.11 Stats de Aba (tabStats)

> Usado para exibir contadores/métricas no topo de abas (ex.: "12 tarefas · 3 pendentes · 9 concluídas").

| Token | Classes | Uso |
|---|---|---|
| `tabStats.container` | `flex flex-wrap items-center pb-4 mb-6` | Container dos stats |
| `tabStats.item` | `flex items-center gap-2` | Cada item de stat |
| `tabStats.value` | `font-bold text-zinc-900` | Valor numérico |
| `tabStats.label` | `text-zinc-600 font-medium` | Label do valor |
| `tabStats.badge` | `inline-flex items-center justify-center w-5 h-5 rounded-full text-sm font-bold` | Badge numérico circular |
| `tabStats.separator` | `text-zinc-400` | Separador "·" entre itens |

**Exemplo:**

```tsx
<div className={DesignTokens.tabStats.container}>
  <div className={DesignTokens.tabStats.item}>
    <span className={DesignTokens.tabStats.value}>12</span>
    <span className={DesignTokens.tabStats.label}>tarefas</span>
  </div>
  <span className={DesignTokens.tabStats.separator}>·</span>
  <div className={DesignTokens.tabStats.item}>
    <span className={clsx(DesignTokens.tabStats.badge, 'bg-amber-100 text-amber-700')}>3</span>
    <span className={DesignTokens.tabStats.label}>pendentes</span>
  </div>
</div>
```

### 9.12 Visão Geral de Projeto (projectOverview)

> Tokens para a página de visão geral de projetos — datas, progresso, métricas.

| Token | Classes | Uso |
|---|---|---|
| `projectOverview.eyebrow` | `text-sm font-semibold uppercase tracking-wider text-zinc-500` | Rótulo de seção (ex.: "PROGRESSO") |
| `projectOverview.sectionDivider` | `pt-4 mt-2` | Divisor entre blocos |
| `projectOverview.dateCell` | `rounded-xl border-0 bg-zinc-100/90 px-3 py-2 min-h-[2.75rem] flex flex-col justify-center shadow-sm` | Célula de data |
| `projectOverview.dateLabel` | `text-sm font-medium text-zinc-500` | Label da data (ex.: "Início") |
| `projectOverview.dateValue` | `text-sm font-medium text-zinc-900 mt-0.5 tabular-nums` | Valor da data |
| `projectOverview.statGrid` | `grid grid-cols-2 lg:grid-cols-4 gap-2.5 w-full` | Grid de métricas |
| `projectOverview.statCard` | `flex items-center gap-2.5 rounded-xl border-0 bg-zinc-50 p-2.5 min-h-[3rem] shadow-sm hover:shadow-md` | Card de métrica |
| `projectOverview.statCardStart` | `flex items-start gap-2.5 rounded-xl border-0 bg-zinc-50 px-3 py-3 shadow-sm hover:shadow-md` | Card de métrica com alinhamento topo |
| `projectOverview.statIconWrap` | `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg` | Container do ícone da métrica |
| `projectOverview.statValue` | `text-base font-semibold tabular-nums text-zinc-900 leading-tight` | Valor da métrica |
| `projectOverview.statLabel` | `text-sm text-zinc-500 mt-0.5` | Label da métrica |
| `projectOverview.emptyScope` | `rounded-xl border-0 bg-zinc-100/60 px-4 py-6 text-center shadow-inner shadow-zinc-950/5` | Empty state de escopo |

### Exemplo de Uso

```tsx
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

function MeuCard({ title, children }) {
  return (
    <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.padding)}>
      <h2 className={DesignTokens.typography.sectionTitle}>{title}</h2>
      <p className={DesignTokens.typography.bodySmall}>{children}</p>
    </div>
  );
}
```

---

## 10. Componentes — Regras de Aplicação

### 10.1 Layout Geral

```
┌─────────────────────────────────────────────────────┐
│  Sidebar (#202121)     │  Conteúdo (#F0EFEE)        │
│  ┌───────────────────┐ │  ┌──────────────────────┐  │
│  │  Brand + Logo     │ │  │  Header (rola)       │  │
│  │  Nav Items        │ │  ├──────────────────────┤  │
│  │  ...              │ │  │                      │  │
│  │                   │ │  │  Conteúdo (scroll)   │  │
│  │  Sair             │ │  │                      │  │
│  │  Recolher         │ │  ├──────────────────────┤  │
│  └───────────────────┘ │  │  Footer (fixo)       │  │
│                        │  └──────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### 10.2 Sidebar

| Propriedade | Valor |
|---|---|
| **Background** | `#202121` (`bg-japhub-gray-dark`) |
| **Largura expandida** | `w-72` (18rem / 288px) |
| **Largura recolhida** | `w-[4.5rem]` (72px) |
| **Textura** | `circuloJapurabilidade`, `backgroundSize: 420px`, `opacity: 0.12-0.16`, `repeat` |
| **Borda** | `border-r border-white/5` |

**Estrutura obrigatória:**

| Elemento | Especificação |
|---|---|
| **Brand panel** | Logo (cubinho) + nome do módulo + subtítulo. Padding `p-5`. |
| **"Todos os Apps"** | Link para voltar ao seletor. `mt-4`, `rounded-xl`, `bg-white/10 hover:bg-white/20`. |
| **Nav items** | `gap-3`, `px-3 py-2.5`, `rounded-xl`, `text-sm font-medium`, ícones `w-5 h-5`. |
| **Item ativo** | `bg-white/20 text-white`. |
| **Item inativo** | `text-white/90 hover:bg-white/10`. |
| **Label de grupo** | `text-[10px] font-semibold text-white/50 uppercase tracking-widest`. |
| **Sair** | Obrigatório. Ícone `LogOut`, acima do Recolher. |
| **Recolher** | Último item. Toggle expandir/recolher. |

Usar componentes compartilhados: `HubSidebarBrandPanel`, `hubSidebarNavItemClass`, `hubSidebarNavSectionLabelClass`, `HubShellSidebarFooter` (de `@japhub/shared`).

### 10.3 Header / Topbar

Existem dois componentes de header, usados em contextos diferentes:

#### HubTopbar (header principal com busca e perfil)

> Componente: `HubTopbar` de `@japhub/shared`

| Propriedade | Valor |
|---|---|
| **Comportamento** | Rola com o conteúdo (dentro do scroll) |
| **Selo** | `circuloJapurabilidade`, `h-12 w-12 object-contain` |
| **Título** | `DesignTokens.typography.mainHeaderTitle` + `DesignTokens.text.primary` (truncate) |
| **Subtítulo** | `DesignTokens.typography.mainHeaderSubtitle` + `DesignTokens.text.secondary`, `mt-0.5 line-clamp-2 max-w-2xl` |
| **Gap** | `DesignTokens.spacing.gap` (gap-4) entre elementos |

**Ações à direita (obrigatórias):**

| Elemento | Especificação |
|---|---|
| **Lupinha (busca)** | Botão `h-8 w-8 rounded-lg`, ícone `Search h-6 w-6 strokeWidth={2}`. Hover: `bg-zinc-50 text-zinc-900`. |
| **Input de busca (expandido)** | `w-64`, `border-0 bg-zinc-100 py-1.5 pl-9 pr-9 rounded-lg`. Focus: `bg-white ring-2 ring-japhub-gray-dark/20`. Ícone Search `h-5 w-5` à esquerda, botão X à direita. |
| **Avatar do usuário** | Círculo `h-8 w-8 rounded-full bg-[#202121]`, ícone `User h-5 w-5 text-white`. |
| **Menu do perfil** | Dropdown `w-56 rounded-lg bg-white shadow-2xl`. Nome + email no topo (`bg-zinc-50/80`). Botão "Sair" com ícone `LogOut h-5 w-5`. |

```
┌─────────────────────────────────────────────────────────┐
│  [🏢selo]  Título da Página              🔍  👤        │
│            Subtítulo descritivo                         │
└─────────────────────────────────────────────────────────┘
```

#### HubMainHeaderBar (faixa fixa 96px)

> Componente: `HubMainHeaderBar` de `@japhub/shared`. Usado em Submission, Sistema Admin, JAPLog.

| Propriedade | Valor |
|---|---|
| **Altura** | `96px` (via CSS var `--hub-topbar-strip-height`) |
| **Padding top** | `1.75rem` (28px) |
| **Background** | `bg-japhub-gray-light` |
| **Borda inferior** | `border-b border-black/[0.07]` |
| **Sombra** | `0 2px 12px rgba(0,0,0,0.08)` |
| **Max-width** | `max-w-[1440px] mx-auto` |
| **Padding horizontal** | `px-6 lg:px-8 xl:px-10` |
| **Selo** | `h-12 w-12 object-contain` |
| **Título** | `DesignTokens.typography.mainHeaderTitle` |
| **Subtítulo** | `DesignTokens.typography.mainHeaderSubtitle`, `mt-0.5 line-clamp-2 max-w-2xl` |
| **Ações** | Slot à direita com `gap-2 sm:gap-4` |

```
┌─────────────────────────────────────────────────────────┐
│                                                   96px  │
│  [☰]  [🏢selo]  Título da Página           [ação] [ação]│
│                  Subtítulo descritivo                    │
│─────────────────────────────────────────────────────────│
│  shadow 2px 12px                                        │
└─────────────────────────────────────────────────────────┘
```

### 10.4 Footer

| Propriedade | Valor |
|---|---|
| **Comportamento** | Fixo na base (fora do scroll) |
| **Background** | `bg-japhub-gray-light` |
| **Borda** | `border-t border-gray-200/60` |
| **Padding** | `py-6`, `px-6 lg:px-8 xl:px-10` |
| **Conteúdo** | Slogan SVG "Tradição que guia, inovação que acelera" |
| **Slogan** | `h-12 w-auto max-w-[320px] object-contain opacity-90`, centralizado |

### 10.5 Tela de Loading (padrão obrigatório)

Todas as telas de carregamento full-screen devem usar este padrão:

```html
<div class="min-h-screen bg-japhub-gray-light flex items-center justify-center">
  <div class="text-center">
    <img src="{logoJaphub}" alt="" class="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" />
    <p class="text-japhub-gray-dark text-sm font-medium">Carregando</p>
  </div>
</div>
```

Regras:
- Fundo: `bg-japhub-gray-light`
- Logo girando: `w-14 h-14 animate-spin opacity-90`
- Texto: sempre "Carregando" (sem reticências, sem contexto)
- Centralizado vertical e horizontalmente

### 10.6 Cards

**Card padrão:**

```html
<div class="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
  Conteúdo
</div>
```

**Card com textura (padrão de identidade):**

```html
<div class="relative overflow-hidden rounded-xl bg-white border border-gray-200 shadow-sm p-6">
  <div class="absolute inset-0 pointer-events-none rounded-xl"
       style="background-image: url(...repeticaoLogoLateral...);
              background-repeat: repeat;
              background-size: 72px;
              opacity: 0.07;"></div>
  <div class="relative z-10">Conteúdo</div>
</div>
```

**Card com hover:**

```html
<div class="bg-white rounded-xl border border-gray-200 shadow-sm p-6
            hover:shadow-japhub-card hover:-translate-y-1 transition-all duration-200">
  Card interativo
</div>
```

### 10.7 Botões

#### Variantes

| Variante | Aparência | Classe / Token |
|---|---|---|
| **Primary** | `bg-japhub-gray-dark text-white` | `DesignTokens.japhub.button.primary` |
| **Secondary** | `bg-white border text-japhub-gray-dark` | `DesignTokens.japhub.button.secondary` |
| **Ghost** | Transparente, hover sutil | `DesignTokens.button.ghost` |
| **Danger** | `bg-red-600 text-white` | `DesignTokens.button.danger` |
| **Icon** | Só ícone, sem texto | `DesignTokens.button.icon` |
| **Icon (toolbar)** | Quadrado 40x40, fundo cinza | `DesignTokens.projectTab.iconBtn` |
| **Icon Primary (toolbar)** | Quadrado 40x40, fundo escuro | `DesignTokens.projectTab.iconBtnPrimary` |

#### Tamanhos Exatos

| Tamanho | Padding | Altura aprox. | Radius | Texto | Ícone |
|---|---|---|---|---|---|
| **Padrão** (primary/secondary/danger) | `px-4 py-2.5` | ~40px | `rounded-xl` | `text-base font-medium` | `w-5 h-5` (com `gap-2`) |
| **Ghost** | `px-3 py-2` | ~36px | `rounded-lg` | `text-base font-medium` | `w-5 h-5` (com `gap-2`) |
| **Icon inline** | `p-1.5` | ~28px | `rounded-lg` | — | `w-4 h-4` ou `w-5 h-5` |
| **Icon toolbar** | `h-10 w-10` (fixo) | 40px | `rounded-lg` | — | `w-4 h-4` a `w-5 h-5` |
| **Pill (filtro)** | `h-10 px-3` (fixo) | 40px | `rounded-lg` | `text-sm font-medium` | `w-4 h-4` (com `gap-2`) |

#### Interação

| Estado | Efeito |
|---|---|
| **Hover (primary)** | `hover:bg-zinc-800` ou `hover:bg-japhub-gray-dark/90` |
| **Hover (secondary)** | `hover:bg-zinc-200/80` ou `hover:bg-japhub-gray-light` |
| **Active** | `active:scale-[0.98]` (pills e icon buttons) |
| **Focus** | `focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/25` |
| **Disabled** | `opacity-50 cursor-not-allowed` |

### 10.8 Inputs e Formulários

#### Input padrão (com borda — sobre fundo claro)

```html
<div class="space-y-1.5">
  <label class="text-sm font-medium text-japhub-gray-dark">
    Email <span class="text-red-500">*</span>
  </label>
  <input class="w-full rounded-xl px-3 py-2.5 border border-zinc-200 bg-white
                text-japhub-gray-dark placeholder:text-japhub-gray-medium
                focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0" />
</div>
```

Token: `className={DesignTokens.japhub.form.control}`

#### Input sem borda (sobre card branco)

```html
<input class="w-full rounded-xl px-3 py-2.5 border-0 bg-zinc-100 text-zinc-900
              placeholder:text-zinc-400 focus:bg-white focus:ring-2 focus:ring-zinc-300/70" />
```

Token: `className={DesignTokens.form.control}`

#### Input com ícone (busca, etc.)

```html
<div class="relative">
  <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
  <input class="w-full rounded-lg px-3 py-2 pl-10 border-0 bg-zinc-100 text-zinc-900
                placeholder:text-zinc-400 h-10 text-sm
                focus:bg-white focus:ring-2 focus:ring-zinc-300/70" />
</div>
```

Token: `className={clsx(DesignTokens.form.controlSm, 'h-10 w-full pl-10 pr-4 text-sm')}`

#### Medidas dos inputs

| Variante | Altura | Padding | Radius | Token |
|---|---|---|---|---|
| **Padrão** | ~42px | `px-3 py-2.5` | `rounded-xl` | `form.control` / `japhub.form.control` |
| **Small** | ~36px | `px-3 py-2` | `rounded-lg` | `form.controlSm` |
| **Inline** | ~36px | `px-3 py-2` | `rounded-lg` | `form.controlInline` |
| **Com ícone** | ~42px | `py-2.5 pr-3` | `rounded-xl` | `japhub.form.controlWithIcon` + `pl-10` |

#### Select e Textarea

Mesmas classes do input padrão. Textarea adiciona `min-h-[120px] resize-y`.

### 10.9 Toolbar de Página (PageToolbar / ProjectTabToolbar)

A toolbar é a barra abaixo do header/título da página com filtros (pills), busca (lupinha) e ações. É um dos padrões visuais mais importantes do JAPHub.

#### Anatomia

```
┌─────────────────────────────────────────────────────────────────┐
│  [🏷️Todos] [📋Pendentes] [✅Concluídos]   │  [≡][⊞]  [+]  🔍 │
└─────────────────────────────────────────────────────────────────┘
   Pills de filtro (scroll horizontal)        │  Ações  │  Busca
                                              separador │
                                              vertical  │
```

#### Componentes compartilhados

| Componente | Arquivo | Uso |
|---|---|---|
| `ProjectTabCard` | `components/layout/ProjectTabToolbar.tsx` | Card container (`rounded-3xl bg-white`) |
| `ProjectTabToolbar` | `components/layout/ProjectTabToolbar.tsx` | Toolbar com pills + busca + trailing |
| `projectTabPillClass(active)` | `components/layout/ProjectTabToolbar.tsx` | Classe de pill ativo/inativo |
| `PageToolbar` | `shared/components/layout/PageToolbar.tsx` | Toolbar genérica reutilizável |

#### Pills de filtro

| Estado | Classes | Especificação |
|---|---|---|
| **Base** | `h-10 px-3 rounded-lg text-sm font-medium` | 40px altura, gap-2 entre ícone e texto |
| **Ativo** | `bg-zinc-900 text-white shadow-md` | Fundo escuro, texto branco |
| **Inativo** | `bg-zinc-50 text-zinc-900 shadow-sm hover:bg-zinc-200/70` | Fundo claro, hover sutil |
| **Ícone** | `w-4 h-4` (ativo: `text-white`, inativo: `text-zinc-600`) | Lucide React |

#### Lupinha de busca na toolbar

Dois comportamentos possíveis:

**1. Input sempre visível** (ProjectTabToolbar):

```html
<div class="relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-md">
  <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
  <input class="h-10 w-full pl-10 pr-4 text-sm rounded-lg border-0 bg-zinc-100 ..." />
</div>
```

**2. Botão que expande** (PageToolbar / HubTopbar):

```
Estado fechado:  [🔍]         → botão h-10 w-10 rounded-lg bg-zinc-50
Estado aberto:   [🔍 Buscar...]  → input min-w-[200px] rounded-lg bg-zinc-50
```

#### Segmento de visualização (view toggle)

Para alternar entre lista, grid, kanban, etc:

```html
<div class="flex h-10 items-stretch overflow-hidden rounded-xl bg-zinc-100 shadow-sm px-1">
  <button class="inline-flex items-center justify-center px-2.5 rounded-lg
                 bg-zinc-900 text-white">  <!-- ativo -->
    <List class="w-4 h-4" />
  </button>
  <button class="inline-flex items-center justify-center px-2.5 rounded-lg
                 text-zinc-600 hover:bg-zinc-200/60">  <!-- inativo -->
    <LayoutGrid class="w-4 h-4" />
  </button>
</div>
```

Cada botão: `h-8 w-8` (dentro do container `h-10`), ícones `w-4 h-4`.

### 10.10 Skeleton Loading e Componentes de Loading

> Componentes: `shared/components/LoadingSpinner.tsx`

Além do loading full-screen com cubinho (10.5), existem skeletons contextuais para diferentes áreas:

#### LoadingSpinner

```tsx
import { LoadingSpinner } from '@japhub/shared';

<LoadingSpinner size="md" color="gray" text="Carregando..." />
```

| Prop | Valores | Padrão |
|---|---|---|
| `size` | `sm` (16px), `md` (32px), `lg` (48px), `xl` (64px) | `md` |
| `color` | `blue`, `gray`, `white` | `blue` |
| `text` | String opcional | — |
| `fullScreen` | `true`/`false` | `false` |

#### LoadingCard (skeleton de card)

```tsx
import { LoadingCard } from '@japhub/shared';

<LoadingCard />
```

Renderiza um card com `animate-pulse`: bloco de avatar (48x48), duas linhas de texto, três linhas de conteúdo.

#### LoadingTable (skeleton de tabela)

```tsx
import { LoadingTable } from '@japhub/shared';

<LoadingTable rows={5} columns={4} />
```

Renderiza uma tabela com header e N linhas, tudo com `animate-pulse`.

#### LoadingList (skeleton de lista)

```tsx
import { LoadingList } from '@japhub/shared';

<LoadingList items={3} />
```

Renderiza N items de lista com avatar circular, duas linhas de texto e badge.

#### Skeleton customizado inline

Para skeletons dentro de componentes existentes:

```html
<div class="animate-pulse space-y-2">
  <div class="h-4 bg-zinc-200 rounded w-3/4"></div>
  <div class="h-4 bg-zinc-200 rounded w-1/2"></div>
  <div class="h-4 bg-zinc-200 rounded w-5/6"></div>
</div>
```

Para sidebar:

```html
<div class="space-y-2 py-2">
  <div class="h-11 rounded-xl bg-white/10 animate-pulse"></div>
  <div class="h-11 rounded-xl bg-white/10 animate-pulse"></div>
</div>
```

### 10.11 Empty States

Quando uma lista, tabela ou seção não tem dados, exibir um empty state com:

```html
<div class="text-center py-12">
  <FileText class="h-12 w-12 mx-auto mb-3 text-zinc-300 opacity-50" />
  <h3 class="text-sm font-medium text-zinc-900">Nenhum item encontrado</h3>
  <p class="text-sm text-zinc-500 mt-1">Descrição ou sugestão de ação.</p>
  <button class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl
                  bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800">
    <Plus class="h-4 w-4" /> Criar novo
  </button>
</div>
```

| Elemento | Especificação |
|---|---|
| **Ícone** | Lucide React, `h-12 w-12`, `text-zinc-300 opacity-50` |
| **Título** | `text-sm font-medium text-zinc-900` |
| **Descrição** | `text-sm text-zinc-500 mt-1` |
| **CTA (opcional)** | Botão primary small, `mt-4` |
| **Padding** | `py-12` (vertical), centralizado |

### 10.12 Badges e Tags

Badges são indicadores pequenos usados para status, contadores e categorias.

| Tipo | Exemplo | Classes |
|---|---|---|
| **Badge contador** | `3` | `inline-flex items-center justify-center w-5 h-5 rounded-full text-sm font-bold` + cor de fundo |
| **Badge de status** | `Ativo` | `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium` |
| **Tag** | `Urgente` | `inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium` |

Cores dos badges de status:

| Status | Background | Texto |
|---|---|---|
| Ativo / Aprovado | `bg-emerald-100` | `text-emerald-700` |
| Pendente / Em análise | `bg-amber-100` | `text-amber-700` |
| Erro / Rejeitado | `bg-red-100` | `text-red-700` |
| Info / Neutro | `bg-zinc-100` | `text-zinc-700` |
| Novo | `bg-blue-100` | `text-blue-700` |

### 10.13 Tabelas

Tabelas seguem o padrão de card container com linhas divisórias internas:

```html
<div class="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
  <table class="w-full">
    <thead>
      <tr class="border-b border-zinc-200 bg-zinc-50/80">
        <th class="px-4 py-3 text-left text-xs font-semibold text-zinc-600 uppercase tracking-wide">
          Nome
        </th>
        <!-- ... -->
      </tr>
    </thead>
    <tbody class="divide-y divide-zinc-100">
      <tr class="hover:bg-zinc-50 transition-colors">
        <td class="px-4 py-3 text-sm text-zinc-900">João Silva</td>
        <!-- ... -->
      </tr>
    </tbody>
  </table>
</div>
```

| Elemento | Especificação |
|---|---|
| **Container** | `bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden` |
| **Header (th)** | `px-4 py-3`, `text-xs font-semibold text-zinc-600 uppercase tracking-wide`, `bg-zinc-50/80` |
| **Célula (td)** | `px-4 py-3`, `text-sm text-zinc-900` |
| **Divisão** | `divide-y divide-zinc-100` |
| **Hover** | `hover:bg-zinc-50 transition-colors` |
| **Header borda** | `border-b border-zinc-200` |

### 10.14 Avatar / Ícone de Perfil

| Tamanho | Classe | Uso |
|---|---|---|
| **sm** | `h-6 w-6 rounded-full` | Em listas, tags |
| **md** | `h-8 w-8 rounded-full` | Topbar, comentários |
| **lg** | `h-10 w-10 rounded-full` | Cards de usuário |
| **xl** | `h-12 w-12 rounded-full` | Perfil, detalhes |

**Avatar padrão (sem foto):**

```html
<span class="flex h-8 w-8 items-center justify-center rounded-full"
      style="background-color: #202121">
  <User class="h-5 w-5 text-white" strokeWidth={2} />
</span>
```

**Avatar com iniciais:**

```html
<span class="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-700">
  JS
</span>
```

### 10.15 Dropdowns e Menus

| Propriedade | Valor |
|---|---|
| **Container** | `w-56 rounded-lg bg-white shadow-2xl border-0 py-1` |
| **Item** | `flex w-full items-center gap-2 px-4 py-2 text-base text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900` |
| **Item com ícone** | Ícone `h-5 w-5` + texto |
| **Separador** | `border-t border-zinc-100 my-1` |
| **Header do dropdown** | `px-4 py-2 bg-zinc-50/80` com nome/email |
| **Z-index** | `z-[9999]` (portal via `ReactDOM.createPortal`) |

### 10.16 Scrollbar

| Área | Classe CSS |
|---|---|
| **Main (conteúdo)** | `main-scroll-clean` — scrollbar fina (6px), track transparente, thumb cinza claro |
| **Sidebar nav** | `sidebar-nav-scroll` — scrollbar fina, thumb branco semitransparente |

Definir em `globals.css` ou `index.css`:

```css
.main-scroll-clean::-webkit-scrollbar { width: 6px; }
.main-scroll-clean::-webkit-scrollbar-track { background: transparent; }
.main-scroll-clean::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.12); border-radius: 3px; }

.sidebar-nav-scroll::-webkit-scrollbar { width: 4px; }
.sidebar-nav-scroll::-webkit-scrollbar-track { background: transparent; }
.sidebar-nav-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 2px; }
```

---

## 11. Setup para Novos Projetos

### 11.1 Instalar dependências

```bash
npm install @japhub/shared
npm install @japhub/ui react react-dom framer-motion lucide-react tailwindcss clsx
npm install react-hot-toast react-router-dom
```

### 11.2 Configurar Tailwind (OBRIGATÓRIO)

Criar `tailwind.config.js` usando o preset:

```js
const { resolve } = require('path');

module.exports = {
  presets: [require(resolve(__dirname, '../packages/ui/tailwind.preset.js'))],
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './node_modules/@japhub/ui/dist/**/*.js',
    resolve(__dirname, '../shared/designTokens.ts'),
    resolve(__dirname, '../shared/components/**/*.{js,ts,jsx,tsx}'),
  ],
};
```

> **NUNCA** redefinir cores `japhub-*` no `theme.extend.colors` local. Use o preset como fonte única.

### 11.3 Configurar ícones de marca

Criar `src/config/icons.ts`:

```ts
const base = import.meta.env.BASE_URL || '/';
const icon = (name: string) => `${base}icons/${encodeURIComponent(name)}`;

export const icons = {
  logoJaphub: icon('LOGO JAPHUB SVG.svg'),
  circuloJapurabilidade: icon('CIRCULO JAPURABILIDADE SVG.svg'),
  sloganHorizontal: icon('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
  repeticaoLogoLateral: icon('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
};
```

Copiar os SVGs de marca para `public/icons/` da nova app (mesmos arquivos usados nas outras apps).

### 11.4 Estrutura de pastas recomendada

```
src/
  components/
    layout/          # Sidebar, Layout, etc.
    ui/              # Componentes UI locais (usar @japhub/ui quando possível)
  config/
    icons.ts         # Assets de marca
  contexts/          # AuthContext, etc.
  hooks/             # Hooks customizados
  pages/             # Páginas (lazy loaded)
  services/          # API calls
  types/             # TypeScript types
  styles/
    globals.css      # Estilos globais + scrollbar
  main.tsx           # Entry point
  App.tsx            # Rotas + providers
```

### 11.5 Template de App.tsx

```tsx
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from '@japhub/shared';
import { LoadingView } from './components/ui/LoadingView';

const HomePage = lazy(() => import('./pages/HomePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen h-screen bg-japhub-gray-light">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto main-scroll-clean">
          <Header />
          <div className="pt-3 pb-6 lg:pt-4 lg:pb-8 px-6 lg:px-8 xl:px-10">
            <Suspense fallback={<LoadingView />}>
              {children}
            </Suspense>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </AppLayout>
      </AuthProvider>
    </ErrorBoundary>
  );
}
```

Pontos-chave:
- Layout (sidebar + footer) sempre visível, fora do `Suspense`
- Páginas com `React.lazy` + `Suspense` para code-splitting
- Conteúdo com padding padrão (`pt-3 pb-6 lg:pt-4 lg:pb-8 px-6 lg:px-8 xl:px-10`)
- Footer fixo, header rola com conteúdo

---

## 12. Do's and Don'ts

### DO (Faça)

| Prática | Motivo |
|---|---|
| Usar preset Tailwind de `@japhub/ui` | Fonte única de cores, radius, sombras |
| Usar `DesignTokens` do `@japhub/shared` para classes compostas | Consistência entre apps |
| Usar tokens `japhub-*` para cores (95% grayscale) | Identidade da marca |
| Usar acentos **apenas** para feedback (5%) | Cores indicam estados, não decoram |
| Usar `#202121` para cinza escuro | Token oficial |
| Usar componentes existentes antes de criar novos | Evita duplicação |
| Usar **Lucide React** para ícones | Biblioteca padrão |
| Usar **Framer Motion** para animações complexas | Performático e declarativo |
| Usar **React Hook Form** para formulários | Performático (uncontrolled) |
| Usar `React.lazy` + `Suspense` para páginas | Code-splitting |
| Manter sidebar + footer fora do `Suspense` | Evita flash de layout |
| Implementar Skeleton loading e empty states | UX profissional |
| Usar `cn()` (clsx + tailwind-merge) | Composição segura de classes |
| Usar `React Hot Toast` para notificações | Feedback visual padrão |
| Manter `rounded-xl` para cards, `rounded-lg` para inputs | Padrão visual |

### DON'T (Não faça)

| Prática | Motivo |
|---|---|
| Redefinir cores `japhub-*` no tailwind.config local | Quebra consistência; usar preset |
| Usar `#3E3F40` para cinza escuro | Legado; usar `#202121` |
| Usar cores de acento como cores principais | Quebra identidade grayscale |
| Criar componentes se já existe no `@japhub/ui` ou nas apps | Fragmenta o design system |
| Usar outras bibliotecas de ícones | Inconsistência + bundle maior |
| Usar `px` fixo para espaçamento | Usar tokens Tailwind |
| Esquecer estados de loading (Skeleton) | Layout shift, UX pobre |
| Esquecer empty states | Usuário fica perdido |
| Usar `alert()` ou `confirm()` nativos | Usar Modal + Toast |
| Hardcodar cores hex no JSX | Usar tokens definidos |
| Colocar `setTimeout` artificial para loading | Atrasa a UI sem motivo |
| Colocar `console.log` em produção | Ruído no main thread |
| Duplicar providers (AuthProvider dentro de AuthProvider) | Double-init, re-renders |
| Usar `return null` durante loading | Tela branca; usar LoadingView |

---

## 13. Checklist de Nova Tela

```
SETUP
  [ ] tailwind.config.js usa preset de @japhub/ui
  [ ] Cores japhub-* NÃO redefinidas localmente
  [ ] config/icons.ts configurado com assets de marca
  [ ] Fonte Inter carregada (Google Fonts ou local)
  [ ] DesignTokens importado de @japhub/shared

LAYOUT
  [ ] Background da página: bg-japhub-gray-light
  [ ] Sidebar com HubSidebarBrandPanel + textura (#202121)
  [ ] Sidebar tem: nome do módulo, nav items, "Sair", "Recolher"
  [ ] Header/Topbar com HubTopbar ou HubMainHeaderBar
  [ ] Topbar tem: selo, título, lupinha de busca, avatar do usuário
  [ ] Footer fixo com slogan
  [ ] Sidebar + Footer fora do Suspense
  [ ] Padding de conteúdo: pt-3 pb-6 lg:pt-4 lg:pb-8 px-6 lg:px-8 xl:px-10
  [ ] Scrollbar customizada (main-scroll-clean / sidebar-nav-scroll)

TOOLBAR (se a página tem filtros/busca)
  [ ] Toolbar dentro de ProjectTabCard (rounded-3xl)
  [ ] Pills de filtro: h-10, rounded-lg, text-sm font-medium
  [ ] Pill ativo: bg-zinc-900 text-white
  [ ] Pill inativo: bg-zinc-50 text-zinc-900
  [ ] Busca com lupinha (Search h-4 w-4, input h-10 pl-10)
  [ ] Ícones de ação: h-10 w-10, rounded-lg (iconBtn / iconBtnPrimary)
  [ ] View segment (se tem múltiplas visualizações): rounded-xl bg-zinc-100

COMPONENTES
  [ ] Cards: bg-white rounded-xl border border-gray-200 shadow-sm
  [ ] Botões: primary (px-4 py-2.5 ~40px) / secondary / ghost / danger
  [ ] Botões de ícone: p-1.5 rounded-lg (inline) ou h-10 w-10 (toolbar)
  [ ] Inputs: rounded-xl px-3 py-2.5, focus:ring-japhub-gray-dark
  [ ] Inputs com ícone: pl-10, ícone absolute left-3 h-4 w-4
  [ ] Badges/Tags com cores semânticas (emerald/amber/red/zinc/blue)
  [ ] Tabelas: container rounded-xl, th uppercase tracking-wide, hover:bg-zinc-50
  [ ] Avatar: h-8 w-8 rounded-full bg-[#202121] (ou com iniciais)
  [ ] Dropdown/Menu: w-56 rounded-lg shadow-2xl, z-[9999]
  [ ] DesignTokens usados para classes compostas

ESTADOS
  [ ] Loading full-screen: `JapHubLoadingView` (`@japhub/shared`) ou wrapper do app (ex.: JapStation `LoadingView`) com logo/cubo a girar
  [ ] Loading contextual: `LoadingSpinner`, `LoadingCard`, `LoadingTable`, `LoadingList` do shared, ou `variant="embedded"` no `JapHubLoadingView`
  [ ] Skeleton inline: animate-pulse, h-4 bg-zinc-200 rounded
  [ ] Skeleton na sidebar: h-11 rounded-xl bg-white/10 animate-pulse
  [ ] Empty state: ícone h-12 w-12 + título + descrição + CTA opcional
  [ ] Erro: toast (React Hot Toast) ou modal com cor semântica
  [ ] Páginas com React.lazy + Suspense
  [ ] Loading: `JapHubLoadingView` / `JapHubSpinningMark` / `LoadingSpinner` de `@japhub/shared` (evitar spinners circulares ad-hoc em telas inteiras)

VISUAL
  [ ] 95% grayscale (japhub-*), 5% acentos para feedback
  [ ] Tipografia Inter com pesos corretos
  [ ] Border-radius: rounded-xl (cards), rounded-lg (inputs/botões), rounded-3xl (containers de aba)
  [ ] Animações com tokens de motion (fast 120ms, base 200ms, slow 300ms)
  [ ] Hover com elevação (-translate-y-1 + shadow-japhub-card)
  [ ] active:scale-[0.98] em pills e icon buttons
  [ ] Responsivo (breakpoints sm/md/lg/xl/2xl)
  [ ] Ícones Lucide React (w-4 h-4 a w-6 h-6, strokeWidth 2)
```

---

## 14. Padrões transversais da plataforma (2026)

### 14.1 Loading e marca

- **Componentes:** `JapHubLoadingView`, `JapHubSpinningMark`, `JapHubDefaultCube` e `LoadingSpinner` exportados por **`@japhub/shared`** (`shared/components/JapHubLoadingView.tsx`, `LoadingSpinner.tsx`).
- **Uso:** telas cheias, overlays de rota/auth e blocos “Carregando…” devem reutilizar esse padrão (cubo SVG de fallback ou `logoSrc` do app) em vez de `border-* animate-spin` genérico.
- **Apps:** cada hub pode definir um wrapper fino (ex.: JapStation `LoadingView`) passando `logoSrc` e classes de tema (`bg-japhub-gray-light`, `text-japhub-text`).

### 14.2 Onde está o design system

| Camada | Caminho | Função |
|--------|---------|--------|
| Tokens (cores, tipo, radius, sombra) | `packages/ui/src/tokens/` | Fonte numérica dos valores |
| Preset Tailwind | `packages/ui/tailwind.preset.js` | `japhub-*`, semânticas, fontes |
| Classes compostas partilhadas | `shared/designTokens.ts` | Consumo em apps que usam `@japhub/shared` |
| Componentes UI | `packages/ui/src/components/` | Button, Modal, Sidebar, etc. |

### 14.3 Apps com tokens locais

Alguns módulos (ex.: **JapStation**) mantêm **`DesignTokens`** em `japstation-app/src/constants/designTokens.ts` para ritmo visual do próprio app. Devem **alinhar** com a paleta e tipografia do §2–3 deste manual (grayscale JAPHub, Inter, radius coerentes). Novos ecrãs devem preferir convergência com `@japhub/ui` quando o componente já existir.

### 14.4 Documentação por módulo

- **JapStation (UI + regras de Configurações):** `japstation-app/docs/JAPSTATION.md`
- **JapStation (API, Prisma, `japstationAuth`, matriz mock vs backend):** `backend/JAPSTATION_BACKEND_MANUAL.md`
- **Índice geral:** `docs/00-index.md`, `README.md` (raiz)

---

> **Mantenha este documento atualizado** conforme novos tokens e padrões forem criados.
> Fonte de verdade dos valores: `packages/ui/src/tokens/`.
> Classes compostas: `shared/designTokens.ts`.
> Preset Tailwind: `packages/ui/tailwind.preset.js`.
