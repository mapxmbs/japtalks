# JapHub — Design System

> Documento de referência para desenvolvimento de módulos no monorepo JapHub.
> Baseado no **Manual de Identidade Visual Japurá Pneus 2025**.
> Consulte este arquivo antes de criar qualquer tela, componente ou módulo novo.

---

## Sumário

1. [Identidade Visual](#1-identidade-visual)
2. [Cores](#2-cores)
3. [Tipografia](#3-tipografia)
4. [Espaçamento](#4-espaçamento)
5. [Bordas e Sombras](#5-bordas-e-sombras)
6. [Animações e Transições](#6-animações-e-transições)
7. [Classes Utilitárias CSS](#7-classes-utilitárias-css)
8. [Catálogo de Componentes](#8-catálogo-de-componentes)
9. [Padrões de Layout](#9-padrões-de-layout)
10. [Padrões de Formulário](#10-padrões-de-formulário)
11. [Padrões de Tabela](#11-padrões-de-tabela)
12. [Do's and Don'ts](#12-dos-and-donts)

---

## 1. Identidade Visual

A **Japurá Pneus** é uma rede automotiva com atuação em toda a Região Norte do Brasil, fundada em 1973. Sua identidade visual 2025 é construída sobre:

- **Minimalismo e solidez** — linhas suaves, sem ornamentos desnecessários
- **Paleta monocromática como base** — 95% cinzas, transmitindo firmeza, estabilidade e confiança
- **Acentos contextuais (5%)** — cor apenas para feedback funcional (sucesso, erro, informação)
- **Tipografia com peso** — OldSansBlack para títulos (força e tradição); Inter para corpo (legibilidade e modernidade)

> **Princípio fundamental:** A interface deve parecer **sólida e confiável**, não colorida ou divertida. Cada cor adicionada precisa de justificativa funcional.

---

## 2. Cores

### 2.1 Paleta de Marca (Tailwind: `japhub.*`)

Estas são as únicas cores que devem compor a estrutura visual das telas.

| Token Tailwind         | Hex       | Uso                                              |
|------------------------|-----------|--------------------------------------------------|
| `japhub-black`         | `#000000` | Títulos principais, texto de alto contraste      |
| `japhub-gray-dark`     | `#3E3F40` | Botões primários, elementos ativos, ícones       |
| `japhub-gray-medium`   | `#827F7F` | Texto secundário, labels, bordas, placeholders   |
| `japhub-white`         | `#FFFFFF` | Background de cards, texto sobre fundo escuro    |
| `japhub-gray-light`    | `#F0EFEE` | Background geral de páginas, hover de itens      |

**Exemplo de uso:**
```tsx
<div className="bg-japhub-gray-light">
  <h1 className="text-japhub-black">Título</h1>
  <p className="text-japhub-gray-medium">Texto secundário</p>
  <button className="bg-japhub-gray-dark text-white">Ação</button>
</div>
```

### 2.2 Acentos Contextuais (Tailwind: `accent.*`)

Usar **somente para feedback funcional**. Nunca como elemento decorativo.

| Token Tailwind   | Hex       | Uso exclusivo                           |
|------------------|-----------|-----------------------------------------|
| `accent-success` | `#059669` | Aprovado, pago, concluído, salvo        |
| `accent-error`   | `#DC2626` | Erro, rejeitado, cancelado, excluído    |
| `accent-info`    | `#2563EB` | Informação, link, pendente de atenção   |

### 2.3 Escalas Semânticas

Para uso em badges, alertas e estados onde é preciso variar intensidade:

| Escala         | Disponível em          | Referência principal          |
|----------------|------------------------|-------------------------------|
| `success-*`    | `50` → `900`           | `success-600` = `#059669`     |
| `warning-*`    | `50` → `900`           | `warning-600` = `#D97706`     |
| `danger-*`     | `50` → `900`           | `danger-600` = `#DC2626`      |
| `primary-*`    | `50` → `900`           | `primary-800` = `#3E3F40`     |
| `gray-*`       | `50` → `900`           | Escala neutra genérica        |

### 2.4 Gradientes disponíveis (classes CSS)

```css
.bg-gradient-primary   /* #3E3F40 → #000000 — fundo de destaque escuro */
.bg-gradient-success   /* #059669 → #10b981 */
.bg-gradient-danger    /* #DC2626 → #ef4444 */
.bg-gradient-info      /* #2563EB → #3b82f6 */
```

---

## 3. Tipografia

### 3.1 Famílias

| Família         | Peso(s)         | Uso                                              | Status no projeto |
|-----------------|-----------------|--------------------------------------------------|-------------------|
| **OldSansBlack**| Black (único)   | Títulos de módulo, headings de destaque, hero    | ⚠️ A implementar  |
| **Inter**       | 300–800         | Todo o restante: labels, corpo, UI geral         | ✅ Em uso          |

> OldSansBlack está no manual de identidade mas ainda não foi adicionada ao projeto. Ao criar módulos que precisem de headings de destaque, reservar o espaço para ela. Enquanto isso, usar `font-bold` com Inter como fallback.

### 3.2 Hierarquia recomendada

| Elemento    | Classes Tailwind                                    | Fonte alvo        |
|-------------|-----------------------------------------------------|-------------------|
| `h1` / Hero | `text-3xl font-bold text-japhub-black`              | OldSansBlack      |
| `h2`        | `text-2xl font-bold text-japhub-black`              | OldSansBlack      |
| `h3`        | `text-xl font-semibold text-japhub-black`           | Inter Semibold    |
| `h4`        | `text-base font-semibold text-japhub-gray-dark`     | Inter Semibold    |
| Corpo       | `text-sm text-japhub-black`                         | Inter Regular     |
| Secundário  | `text-sm text-japhub-gray-medium`                   | Inter Regular     |
| Label       | `text-xs font-medium text-japhub-gray-medium uppercase tracking-wide` | Inter Medium |
| Caption     | `text-xs text-japhub-gray-medium`                   | Inter Regular     |

### 3.3 Pesos de fonte Inter disponíveis

`font-light` (300) · `font-normal` (400) · `font-medium` (500) · `font-semibold` (600) · `font-bold` (700) · `font-extrabold` (800)

---

## 4. Espaçamento

O projeto usa a escala padrão do Tailwind (base 4px) com dois tokens extras:

| Token        | Valor   | Uso                  |
|--------------|---------|----------------------|
| `spacing-18` | `4.5rem` (72px) | Sidebar, headers largos |
| `spacing-88` | `22rem` (352px) | Largura de sidebars  |

### Padrão de padding de cards e seções

| Contexto           | Classes                |
|--------------------|------------------------|
| Card interno       | `p-4` ou `p-6`         |
| Seção de página    | `px-6 py-4`            |
| Modal              | `p-6`                  |
| Item de lista      | `px-4 py-3`            |
| Espaço entre cards | `gap-4` ou `gap-6`     |

---

## 5. Bordas e Sombras

### Bordas

```tsx
border border-gray-200          // borda padrão de card
border-2 border-japhub-gray-medium  // borda de input
rounded-lg                      // cantos padrão (8px)
rounded-xl                      // cards e modais (12px)
rounded-2xl                     // cards maiores no japfinance (24px)
rounded-full                    // badges e avatares
```

### Sombras

| Token / Classe Tailwind   | Uso                                       |
|---------------------------|-------------------------------------------|
| `shadow-sm`               | Cards padrão, inputs                      |
| `shadow-md`               | Cards elevados, dropdowns                 |
| `shadow-lg`               | Hover de cards interativos                |
| `shadow-soft-lg`          | `0 15px 40px rgba(0,0,0,0.08)` — japfinance |
| `shadow-card`             | `0 8px 30px rgba(130,127,127,0.18)` — japfinance |

---

## 6. Animações e Transições

### 6.1 Animações disponíveis (classes Tailwind)

| Classe Tailwind          | Efeito                              | Duração |
|--------------------------|-------------------------------------|---------|
| `animate-fade-in`        | Opacidade 0 → 1                     | 400ms   |
| `animate-slide-up`       | Sobe 10–20px enquanto aparece       | 300ms   |
| `animate-slide-in`       | Desliza da esquerda                 | 300ms   |
| `animate-bounce-in`      | Escala com bounce                   | 600ms   |
| `animate-pulse-slow`     | Pulsa suavemente (skeleton/loading) | 3s loop |
| `animate-scale-in`       | Escala 0.96 → 1 (japfinance)        | 250ms   |
| `animate-shimmer`        | Efeito shimmer para skeletons       | 2s loop |

### 6.2 Classes utilitárias de hover

```css
.hover-lift      /* translateY(-4px) + sombra ao hover */
.hover-scale     /* scale(1.02) ao hover, scale(0.98) ao active */
```

### 6.3 Transição padrão

Para elementos interativos, usar sempre:
```tsx
className="transition-all duration-200"
// ou para cores apenas:
className="transition-colors duration-150"
```

### 6.4 Framer Motion (quando usar)

Use `motion.*` do Framer Motion apenas para:
- Componentes do catálogo UI (Button, Modal, Card) — já encapsulado nos componentes
- Animações de entrada de lista com `staggerChildren`
- Transições de página com `PageTransition`

Não use Framer Motion diretamente em componentes de negócio — prefira as classes CSS acima.

---

## 7. Classes Utilitárias CSS

Definidas em `dashboard-app/src/styles/globals.css`. Use estas classes antes de criar estilos inline.

### Botões (`.btn-*`)

```tsx
// Estrutura de qualquer botão via classes CSS:
<button className="btn btn-primary btn-sm">Ação</button>

// Variantes disponíveis:
.btn-primary       // cinza escuro (#3E3F40) — ação principal
.btn-secondary     // cinza claro — ação secundária
.btn-success       // verde — confirmar, aprovar
.btn-danger        // vermelho — excluir, rejeitar
.btn-info          // azul — informacional
.btn-warning       // amarelo/âmbar — alerta
.btn-outline       // borda cinza, fundo transparente
.btn-outline-primary // borda escura, fundo transparente
.btn-ghost         // sem borda, sem fundo — ação terciária
.btn-gradient      // gradiente escuro — destaques especiais

// Tamanhos:
.btn-sm            // px-3 py-1.5 text-xs
(padrão)           // px-4 py-2.5 text-sm
.btn-lg            // px-6 py-3 text-base
.btn-xl            // px-8 py-4 text-lg
```

**Preferência:** Use o componente `<Button>` de `dashboard-app/src/components/ui/Button.tsx` em vez das classes diretas — ele já inclui estados de loading e animações.

### Inputs (`.input-*`)

```tsx
<input className="input" />             // padrão
<input className="input-success" />     // borda verde (campo válido)
<input className="input-error" />       // borda vermelha (campo inválido)
<input className="input-warning" />     // borda âmbar
```

### Cards (`.card-*`)

```tsx
<div className="card p-6">...</div>           // card padrão
<div className="card-elevated p-6">...</div>  // com sombra maior
<div className="card-hover p-6">...</div>     // com hover lift (clicável)
<div className="card-interactive p-6">...</div> // hover sutil
<div className="card-gradient p-6">...</div>  // fundo gradiente escuro
```

### Formulários (`.form-*`)

```tsx
<div className="form-field">
  <label className="form-label">
    Nome <span className="form-required">*</span>
  </label>
  <input className="input" />
  <p className="form-error">Campo obrigatório</p>
  <p className="form-help">Texto de ajuda</p>
</div>
```

### Sidebar (`.sidebar-*`)

```tsx
<nav className="sidebar">
  <a className="sidebar-item-active">Ativo</a>
  <a className="sidebar-item-inactive">Inativo</a>
</nav>
```

### Badges (`.badge-*`)

```tsx
<span className="badge badge-success">Aprovado</span>
<span className="badge badge-danger">Rejeitado</span>
<span className="badge badge-warning">Pendente</span>
<span className="badge badge-gray">Rascunho</span>
<span className="badge badge-primary">Destaque</span>
```

### Alertas (`.alert-*`)

```tsx
<div className="alert alert-success">Operação realizada com sucesso.</div>
<div className="alert alert-danger">Erro ao processar requisição.</div>
<div className="alert alert-warning">Atenção: prazo se aproximando.</div>
<div className="alert alert-info">Informação importante.</div>
```

### Tabela (`.table-*`)

```tsx
<table className="table">
  <thead className="table-header">
    <tr><th className="table-header-cell">Coluna</th></tr>
  </thead>
  <tbody className="table-body">
    <tr className="table-row">
      <td className="table-cell">Valor</td>
    </tr>
  </tbody>
</table>
```

### Glassmorphism

```tsx
<div className="glass">...</div>        // branco translúcido
<div className="glass-dark">...</div>   // cinza escuro translúcido
```

### Estados de foco

```tsx
<button className="focus-ring">...</button>        // ring externo
<button className="focus-ring-inset">...</button>  // ring interno
```

### Utilitários de scrollbar

```tsx
<div className="scrollbar-hide">...</div>   // sem scrollbar visível
<div className="scrollbar-thin">...</div>   // scrollbar fina (japfinance)
```

---

## 8. Catálogo de Componentes

Todos os componentes abaixo existem no projeto e **devem ser reutilizados**. Não crie variantes paralelas.

### 8.1 Button

**Arquivo:** `dashboard-app/src/components/ui/Button.tsx`

```tsx
import { Button } from '../components/ui'

<Button variant="primary" size="md">Salvar</Button>
<Button variant="success" icon={Check} loading={isSaving}>Aprovar</Button>
<Button variant="error" icon={Trash2}>Excluir</Button>
<Button variant="outline" icon={Filter} iconPosition="right">Filtros</Button>
<Button variant="ghost">Cancelar</Button>
```

| Prop           | Tipo                                              | Padrão      |
|----------------|---------------------------------------------------|-------------|
| `variant`      | `primary` `success` `error` `info` `outline` `ghost` | `primary` |
| `size`         | `sm` `md` `lg`                                    | `md`        |
| `loading`      | `boolean`                                         | `false`     |
| `disabled`     | `boolean`                                         | `false`     |
| `icon`         | `LucideIcon`                                      | —           |
| `iconPosition` | `left` `right`                                    | `left`      |

### 8.2 Badge

**Arquivo:** `dashboard-app/src/components/ui/Badge.tsx`

```tsx
import { Badge } from '../components/ui'

<Badge variant="success">Aprovado</Badge>
<Badge variant="error" size="sm">Cancelado</Badge>
<Badge variant="warning" icon={Clock}>Pendente</Badge>
```

| Prop      | Tipo                                           | Padrão    |
|-----------|------------------------------------------------|-----------|
| `variant` | `neutral` `success` `error` `info` `warning`   | `neutral` |
| `size`    | `sm` `md` `lg`                                 | `md`      |
| `icon`    | `LucideIcon`                                   | —         |

### 8.3 Card

**Arquivo:** `dashboard-app/src/components/ui/Card.tsx`

```tsx
import { Card } from '../components/ui'

<Card title="Relatório" icon={BarChart2} variant="neutral" clickable onClick={...}>
  Conteúdo do card
</Card>
```

| Prop       | Tipo                                  | Padrão    |
|------------|---------------------------------------|-----------|
| `title`    | `string`                              | —         |
| `icon`     | `LucideIcon`                          | —         |
| `variant`  | `neutral` `success` `error` `info`    | `neutral` |
| `clickable`| `boolean`                             | `false`   |

### 8.4 Modal

**Arquivo:** `dashboard-app/src/components/ui/Modal.tsx`

```tsx
import { Modal, ConfirmModal } from '../components/ui'

// Modal genérico
<Modal isOpen={open} onClose={() => setOpen(false)} title="Editar item" size="md">
  <p>Conteúdo</p>
</Modal>

// Modal de confirmação
<ConfirmModal
  isOpen={open}
  onClose={() => setOpen(false)}
  onConfirm={handleDelete}
  title="Excluir item"
  message="Esta ação não pode ser desfeita."
  type="danger"
/>
```

| Prop (Modal)  | Tipo                              | Padrão  |
|---------------|-----------------------------------|---------|
| `size`        | `sm` `md` `lg` `xl` `full`        | `md`    |
| `showCloseButton` | `boolean`                     | `true`  |

| Prop (ConfirmModal) | Tipo                          |
|---------------------|-------------------------------|
| `type`              | `danger` `warning` `info`     |
| `onConfirm`         | `() => void`                  |

### 8.5 SearchBar

**Arquivo:** `dashboard-app/src/components/ui/SearchBar.tsx`

```tsx
import { SearchBar } from '../components/ui'

<SearchBar
  value={search}
  onChange={setSearch}
  placeholder="Buscar formulários..."
  onClear={() => setSearch('')}
/>
```

### 8.6 FilterTabs

**Arquivo:** `dashboard-app/src/components/ui/FilterTabs.tsx`

```tsx
import { FilterTabs } from '../components/ui'

<FilterTabs
  tabs={[
    { id: 'all', label: 'Todos', count: 42 },
    { id: 'pending', label: 'Pendentes', count: 8, variant: 'warning' },
    { id: 'approved', label: 'Aprovados', count: 34, variant: 'success' },
  ]}
  activeTab={activeTab}
  onChange={setActiveTab}
/>
```

### 8.7 StatsCard

**Arquivo:** `dashboard-app/src/components/ui/StatsCard.tsx`

```tsx
import { StatsCard } from '../components/ui'

<StatsCard
  icon={FileText}
  label="Total de formulários"
  value={142}
  variant="neutral"
  trend="up"
  trendValue="12%"
  index={0}
/>
```

| Prop        | Tipo                              | Notas                         |
|-------------|-----------------------------------|-------------------------------|
| `variant`   | `neutral` `success` `error` `info` | Define a cor do ícone         |
| `trend`     | `up` `down`                       | Exibe indicador de tendência  |
| `index`     | `number`                          | Delay de animação de entrada  |

### 8.8 EmptyState

**Arquivo:** `dashboard-app/src/components/ui/EmptyState.tsx`

```tsx
import { EmptyState } from '../components/ui'

<EmptyState
  icon={Inbox}
  title="Nenhum resultado"
  description="Tente ajustar os filtros ou criar um novo item."
  action={{ label: 'Criar novo', onClick: handleCreate, icon: Plus }}
/>
```

### 8.9 Dropdown / DropdownButton

**Arquivo:** `dashboard-app/src/components/ui/Dropdown.tsx`

```tsx
import { Dropdown, DropdownButton } from '../components/ui'

// Controlado manualmente
<Dropdown
  isOpen={open}
  onClose={() => setOpen(false)}
  options={[
    { value: 'edit', label: 'Editar', icon: Pencil },
    { value: 'delete', label: 'Excluir', icon: Trash2 },
  ]}
  value={selected}
  onChange={setSelected}
  trigger={<button>Opções</button>}
  align="right"
/>

// Com botão integrado
<DropdownButton
  options={options}
  value={value}
  onChange={setValue}
  align="left"
/>
```

### 8.10 Skeletons

**Arquivo:** `dashboard-app/src/components/ui/SkeletonLoader.tsx`

```tsx
import {
  Skeleton,
  FormCardSkeleton,
  FormCardSkeletonGrid,
  StatsCardSkeleton,
  StatsCardSkeletonGrid,
  TableSkeleton,
  ListSkeleton,
  ChartSkeleton,
} from '../components/ui'

// Durante carregamento de lista de formulários:
{isLoading ? <FormCardSkeletonGrid /> : <FormList />}

// Durante carregamento de tabela:
{isLoading ? <TableSkeleton rows={10} columns={5} /> : <DataTable />}
```

### 8.11 Toast / Notificações

**Arquivo compartilhado:** `shared/components/ui/Toast.tsx`
**Arquivo dashboard:** `dashboard-app/src/components/ui/EnhancedToast.tsx`

```tsx
// Via hook (preferencial em qualquer app):
import { useToast } from '@japhub/shared'

const { showToast } = useToast()

showToast({ type: 'success', title: 'Salvo!', message: 'Formulário salvo com sucesso.' })
showToast({ type: 'error', title: 'Erro', message: 'Não foi possível salvar.' })
showToast({ type: 'info', title: 'Atenção', message: 'Sua sessão expira em 5 minutos.' })
```

Tipos disponíveis: `success` · `error` · `warning` · `info`

### 8.12 Drawer (japfinance-app)

**Arquivo:** `japfinance-app/src/components/ui/Drawer.tsx`

```tsx
import { Drawer } from '../components/ui'

<Drawer
  isOpen={open}
  onClose={() => setOpen(false)}
  title="Detalhes da solicitação"
  side="right"
  size="lg"
  footer={<Button onClick={handleSave}>Salvar</Button>}
>
  Conteúdo
</Drawer>
```

| Prop    | Tipo                    | Padrão  |
|---------|-------------------------|---------|
| `side`  | `left` `right`          | `right` |
| `size`  | `sm` `md` `lg` `xl`     | `md`    |

### 8.13 Tooltip (japfinance-app)

**Arquivo:** `japfinance-app/src/components/ui/Tooltip.tsx`

```tsx
import { Tooltip } from '../components/ui'

<Tooltip content="Clique para ver detalhes" position="top">
  <button>Info</button>
</Tooltip>
```

Posições: `top` · `bottom` · `left` · `right`

### 8.14 DueDatePill (japfinance-app)

**Arquivo:** `japfinance-app/src/components/ui/DueDatePill.tsx`

Exibe data de vencimento com cores automáticas:
- Vermelho: atrasado
- Âmbar: vence em breve
- Verde: prazo confortável

```tsx
<DueDatePill date={dueDate} paymentMethod={PaymentMethod.BOLETO} />
```

### 8.15 DateRangePicker (japfinance-app)

**Arquivo:** `japfinance-app/src/components/ui/DateRangePicker.tsx`

```tsx
<DateRangePicker
  dueDateRange={dueDateRange}
  createdDateRange={createdDateRange}
  onDueDateRangeChange={setDueDateRange}
  onCreatedDateRangeChange={setCreatedDateRange}
/>
```

---

## 9. Padrões de Layout

### 9.1 Estrutura de página (dashboard-app)

```
┌─────────────────────────────────────────┐
│  Sidebar (w-64)  │  Conteúdo principal  │
│  bg-white        │  bg-japhub-gray-light│
│  border-r        │  flex-1              │
│                  │  overflow-y-auto     │
└─────────────────────────────────────────┘
```

```tsx
// Estrutura típica de página
<div className="flex h-screen bg-japhub-gray-light">
  <Sidebar />
  <main className="flex-1 overflow-y-auto">
    <div className="p-6 space-y-6">
      {/* Header da página */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-japhub-black">Título</h1>
          <p className="text-sm text-japhub-gray-medium mt-1">Subtítulo ou breadcrumb</p>
        </div>
        <Button variant="primary" icon={Plus}>Nova ação</Button>
      </div>

      {/* Stats (quando aplicável) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatsCard ... />
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-3">
        <SearchBar ... />
        <FilterTabs ... />
      </div>

      {/* Conteúdo principal */}
      <div className="card">
        ...
      </div>
    </div>
  </main>
</div>
```

### 9.2 Estrutura de página (japfinance-app)

```tsx
// Usa FinanceLayout + TablePageLayout
import { FinanceLayout, TablePageLayout } from '../components/layout'

<FinanceLayout>
  <TablePageLayout title="Contas a Pagar" actions={<Button>Nova</Button>}>
    ...
  </TablePageLayout>
</FinanceLayout>
```

### 9.3 Grid de cards

```tsx
// Grid responsivo padrão:
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
  {items.map(item => <Card key={item.id} ... />)}
</div>
```

### 9.4 Loading de página

Sempre mostrar skeleton ao carregar, nunca spinner de página inteira (a menos que seja transição de rota):

```tsx
if (isLoading) return <FormCardSkeletonGrid />
if (isError) return <EmptyState icon={AlertCircle} title="Erro ao carregar" ... />
if (!data?.length) return <EmptyState icon={Inbox} title="Nenhum item" ... />
return <ConteudoReal />
```

---

## 10. Padrões de Formulário

### 10.1 Estrutura padrão

```tsx
<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
  <div className="form-field">
    <label className="form-label">
      Nome <span className="form-required">*</span>
    </label>
    <input
      {...register('name', { required: 'Campo obrigatório' })}
      className={errors.name ? 'input-error' : 'input'}
      placeholder="Digite o nome..."
    />
    {errors.name && (
      <p className="form-error">
        <AlertCircle className="w-3.5 h-3.5" />
        {errors.name.message}
      </p>
    )}
  </div>

  <div className="flex items-center gap-3 pt-2">
    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
    <Button type="submit" variant="primary" loading={isSubmitting}>Salvar</Button>
  </div>
</form>
```

### 10.2 Regras

- Use sempre **React Hook Form** — já é dependência de todos os apps
- Validação inline com `form-error`, nunca alert/toast isolado para erros de campo
- Botão de submit com `loading={isSubmitting}` — não desabilitar manualmente
- Ações do formulário: cancelar (ghost) à esquerda, confirmar (primary) à direita

---

## 11. Padrões de Tabela

### 11.1 Tabela simples (HTML)

```tsx
<div className="card overflow-hidden">
  <table className="table">
    <thead className="table-header">
      <tr>
        <th className="table-header-cell">Nome</th>
        <th className="table-header-cell">Status</th>
        <th className="table-header-cell">Data</th>
      </tr>
    </thead>
    <tbody className="table-body">
      {items.map(item => (
        <tr key={item.id} className="table-row">
          <td className="table-cell">{item.name}</td>
          <td className="table-cell">
            <Badge variant={item.status === 'active' ? 'success' : 'neutral'}>
              {item.statusLabel}
            </Badge>
          </td>
          <td className="table-cell text-japhub-gray-medium">{item.date}</td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

### 11.2 DataGrid avançado

Para tabelas com edição inline, virtualização, ordenação e filtros avançados, use o componente `DataGridV2`:

```tsx
import { DataGridV2 } from '../components/table-v2'
```

Disponível apenas no `dashboard-app`. Consulte `dashboard-app/src/components/table-v2/` para documentação detalhada.

---

## 12. Do's and Don'ts

### Cores

| ✅ Fazer | ❌ Não fazer |
|----------|-------------|
| Usar tokens `japhub-*` e `accent-*` | Usar hex hardcoded: `#3E3F40` |
| Usar `accent-success` apenas para aprovação/sucesso | Usar verde como cor decorativa |
| Manter 95% da interface em cinzas | Adicionar cores de marca novas sem aprovação |
| Usar gradientes apenas em elementos de destaque | Abusar de gradientes em cards comuns |

### Tipografia

| ✅ Fazer | ❌ Não fazer |
|----------|-------------|
| Usar Inter para todo o texto de UI | Importar outras fontes sem necessidade |
| Seguir a hierarquia h1→h4 definida | Usar `text-2xl font-medium` em título principal |
| Reservar headings para OldSansBlack (futura) | Usar `font-black` do Inter como substituto permanente |

### Componentes

| ✅ Fazer | ❌ Não fazer |
|----------|-------------|
| Reutilizar `Button`, `Badge`, `Modal` do catálogo | Criar `MyButton.tsx` com estilos similares |
| Usar `EmptyState` para listas vazias | Escrever `<p>Nenhum resultado</p>` inline |
| Usar `SkeletonLoader` durante carregamento | Usar `loading && <div>Carregando...</div>` |
| Mostrar `ConfirmModal` para ações destrutivas | Usar `window.confirm()` |

### Layout

| ✅ Fazer | ❌ Não fazer |
|----------|-------------|
| Seguir a estrutura de página com `space-y-6` | Misturar `margin` e `padding` arbitrários |
| Usar `gap-4` em grids de cards | Usar `mr-4` em todos os filhos |
| Envolver páginas com `overflow-y-auto` no main | Deixar scroll no `body` |

### Interação

| ✅ Fazer | ❌ Não fazer |
|----------|-------------|
| Usar `transition-all duration-200` em hover | Sem transição em elementos clicáveis |
| Usar `active:scale-95` em botões interativos | Animações de bounce em tabelas |
| Toast para feedback de ação do usuário | Alert/confirm nativo do browser |

---

*Última atualização: Fev 2026 — Manual de Identidade Visual Japurá Pneus 2025*
