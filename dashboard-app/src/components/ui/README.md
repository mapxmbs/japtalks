# 🎨 Componentes Reutilizáveis - JapHub Design System

**Criado em:** Janeiro 2025  
**Versão:** 1.0  
**Localização:** `dashboard-app/src/components/ui/`

---

## 📚 Índice

1. [Visão Geral](#visão-geral)
2. [Instalação e Uso](#instalação-e-uso)
3. [Componentes](#componentes)
   - [StatsCard](#statscard)
   - [SearchBar](#searchbar)
   - [FilterTabs](#filtertabs)
   - [Badge](#badge)
   - [Button](#button)
   - [Card](#card)
   - [EmptyState](#emptystate)
4. [Padrões de Uso](#padrões-de-uso)
5. [Paleta de Cores](#paleta-de-cores)

---

## 🎯 Visão Geral

Biblioteca de componentes reutilizáveis baseada no **Design System JapHub**, implementando a identidade visual híbrida (95% tons de cinza + 5% acentos contextuais).

### Características

- ✅ **Consistência Visual:** Todos os componentes seguem a mesma paleta de cores
- ✅ **TypeScript:** Totalmente tipado para melhor DX
- ✅ **Acessível:** Implementado com boas práticas de a11y
- ✅ **Responsivo:** Funciona em todos os tamanhos de tela
- ✅ **Tailwind CSS:** Estilização com Tailwind v3
- ✅ **Lucide Icons:** Ícones consistentes em todos os componentes

---

## 📦 Instalação e Uso

### Importação Individual

```tsx
import { StatsCard } from '@/components/ui/StatsCard'
import { Button } from '@/components/ui/Button'
```

### Importação em Lote

```tsx
import { StatsCard, Button, Badge, SearchBar } from '@/components/ui'
```

---

## 🧩 Componentes

### StatsCard

Card de estatísticas para exibir métricas importantes.

#### Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `icon` | `LucideIcon` | - | Ícone a ser exibido (obrigatório) |
| `label` | `string` | - | Label descritivo (obrigatório) |
| `value` | `string \| number` | - | Valor da estatística (obrigatório) |
| `variant` | `'neutral' \| 'success' \| 'error' \| 'info'` | `'neutral'` | Variante de cor |
| `className` | `string` | `''` | Classes CSS adicionais |

#### Exemplo

```tsx
<StatsCard
  icon={FileText}
  label="Total de Formulários"
  value={42}
  variant="neutral"
/>

<StatsCard
  icon={CheckCircle}
  label="Aprovados"
  value={30}
  variant="success"
/>
```

#### Variantes de Cor

- **neutral:** Cinza escuro (`#3E3F40`) - Uso geral
- **success:** Verde (`#059669`) - Métricas positivas
- **error:** Vermelho (`#DC2626`) - Alertas/erros
- **info:** Azul (`#2563EB`) - Informações

---

### SearchBar

Barra de busca com ícone e botão para limpar.

#### Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `value` | `string` | - | Valor atual da busca (obrigatório) |
| `onChange` | `(value: string) => void` | - | Callback quando valor muda (obrigatório) |
| `placeholder` | `string` | `'Buscar...'` | Texto do placeholder |
| `onClear` | `() => void` | - | Callback ao limpar (opcional) |
| `className` | `string` | `''` | Classes CSS adicionais |

#### Exemplo

```tsx
const [searchTerm, setSearchTerm] = useState('')

<SearchBar
  value={searchTerm}
  onChange={setSearchTerm}
  placeholder="Buscar formulários..."
  onClear={() => console.log('Busca limpa')}
/>
```

---

### FilterTabs

Abas de filtro com contadores opcionais.

#### Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `tabs` | `FilterTab[]` | - | Array de tabs (obrigatório) |
| `activeTab` | `string` | - | ID da tab ativa (obrigatório) |
| `onChange` | `(tabId: string) => void` | - | Callback ao mudar tab (obrigatório) |
| `className` | `string` | `''` | Classes CSS adicionais |

#### Tipo FilterTab

```typescript
interface FilterTab {
  id: string
  label: string
  count?: number
  variant?: 'neutral' | 'success' | 'info' | 'warning'
}
```

#### Exemplo

```tsx
<FilterTabs
  tabs={[
    { id: 'all', label: 'Todos', count: 10, variant: 'neutral' },
    { id: 'active', label: 'Ativos', count: 7, variant: 'success' },
    { id: 'pending', label: 'Pendentes', count: 3, variant: 'warning' }
  ]}
  activeTab={activeFilter}
  onChange={setActiveFilter}
/>
```

---

### Badge

Badges contextuais para status e estados.

#### Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `variant` | `'neutral' \| 'success' \| 'error' \| 'info' \| 'warning'` | `'neutral'` | Variante de cor |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho do badge |
| `icon` | `LucideIcon` | - | Ícone opcional |
| `children` | `ReactNode` | - | Conteúdo (obrigatório) |
| `className` | `string` | `''` | Classes CSS adicionais |

#### Exemplo

```tsx
<Badge variant="success" icon={CheckCircle}>
  Aprovado
</Badge>

<Badge variant="error" size="sm">
  Erro
</Badge>

<Badge variant="neutral" size="lg">
  Neutro
</Badge>
```

---

### Button

Botão contextual seguindo o Design System.

#### Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `variant` | `'primary' \| 'success' \| 'error' \| 'info' \| 'outline' \| 'ghost'` | `'primary'` | Variante de estilo |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho do botão |
| `loading` | `boolean` | `false` | Estado de loading |
| `disabled` | `boolean` | `false` | Botão desabilitado |
| `icon` | `LucideIcon` | - | Ícone opcional |
| `iconPosition` | `'left' \| 'right'` | `'left'` | Posição do ícone |
| `children` | `ReactNode` | - | Conteúdo (obrigatório) |
| `onClick` | `(e: MouseEvent) => void` | - | Callback ao clicar |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | Tipo HTML |
| `className` | `string` | `''` | Classes CSS adicionais |

#### Exemplo

```tsx
<Button variant="primary" icon={Save}>
  Salvar
</Button>

<Button variant="success" loading={isSubmitting}>
  Aprovar
</Button>

<Button variant="outline" size="sm" icon={Edit} iconPosition="right">
  Editar
</Button>
```

---

### Card

Card base reutilizável com header opcional.

#### Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `title` | `string` | - | Título opcional |
| `icon` | `LucideIcon` | - | Ícone opcional no header |
| `variant` | `'neutral' \| 'success' \| 'error' \| 'info'` | `'neutral'` | Afeta cor da borda no hover |
| `children` | `ReactNode` | - | Conteúdo (obrigatório) |
| `onClick` | `() => void` | - | Callback ao clicar |
| `clickable` | `boolean` | `false` | Se o card é clicável |
| `className` | `string` | `''` | Classes CSS adicionais |

#### Exemplo

```tsx
<Card 
  title="Estatísticas" 
  icon={BarChart} 
  variant="info"
  clickable
  onClick={() => navigate('/stats')}
>
  <p>Conteúdo do card</p>
</Card>

<Card variant="success">
  <h3>Card sem título</h3>
  <p>Conteúdo aqui</p>
</Card>
```

---

### EmptyState

Estado vazio para listas, tabelas, etc.

#### Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `icon` | `LucideIcon` | `Inbox` | Ícone a ser exibido |
| `title` | `string` | - | Título (obrigatório) |
| `description` | `string` | - | Descrição opcional |
| `action` | `{ label, onClick, icon? }` | - | Ação opcional (botão) |
| `className` | `string` | `''` | Classes CSS adicionais |

#### Exemplo

```tsx
<EmptyState
  icon={FileText}
  title="Nenhum formulário encontrado"
  description="Tente ajustar sua busca ou filtros"
  action={{
    label: "Criar Novo",
    onClick: () => navigate('/forms/new'),
    icon: Plus
  }}
/>

<EmptyState
  title="Lista vazia"
  description="Nenhum item para exibir no momento"
/>
```

---

## 🎨 Padrões de Uso

### Quando usar cada componente

#### StatsCard
- Dashboards principais
- Métricas importantes (KPIs)
- Cards de resumo numérico

#### SearchBar
- Filtros de busca em listas
- Campos de pesquisa em tempo real
- Busca em tabelas

#### FilterTabs
- Filtros de categorias
- Navegação entre estados
- Tabs com contadores

#### Badge
- Status de itens (aprovado, pendente, etc.)
- Tags e categorias
- Indicadores visuais pequenos

#### Button
- Ações primárias e secundárias
- Formulários
- CTAs (Call to Actions)

#### Card
- Containers de conteúdo
- Listagens de itens
- Seções destacadas

#### EmptyState
- Listas vazias
- Resultados de busca sem match
- Estados iniciais sem dados

---

## 🎨 Paleta de Cores

### Base (95% do design)

```css
--japhub-black: #000000;        /* Texto principal */
--japhub-gray-dark: #3E3F40;    /* Elementos ativos */
--japhub-gray-medium: #827F7F;  /* Texto secundário */
--japhub-gray-light: #F0EFEE;   /* Background */
--japhub-white: #FFFFFF;        /* Cards */
```

### Acentos Contextuais (5% do design)

```css
--accent-success: #059669;  /* Verde - Sucesso */
--accent-error: #DC2626;    /* Vermelho - Erro */
--accent-info: #2563EB;     /* Azul - Informação */
```

### Aplicação

- **95% do design:** Use apenas cores da base (cinzas)
- **5% do design:** Use acentos contextuais para:
  - Estados de aprovação/sucesso (verde)
  - Erros e exclusões (vermelho)
  - Informações e links (azul)

---

## ✅ Checklist de Implementação

Ao usar os componentes em uma nova página:

- [ ] Background da página: `bg-japhub-gray-light`
- [ ] Títulos principais: `text-japhub-black`
- [ ] Texto secundário: `text-japhub-gray-medium`
- [ ] Cards/containers: `bg-japhub-white`
- [ ] Bordas: `border-japhub-gray-medium/20`
- [ ] Elementos ativos: `bg-japhub-gray-dark` + `text-japhub-white`
- [ ] Acentos contextuais: Usar apenas 5% do tempo
- [ ] Hover states: Consistentes com Design System
- [ ] Focus states: `focus:ring-accent-info`

---

## 📚 Recursos Relacionados

- **Design system oficial:** biblioteca **@japhub/ui** (`packages/ui`) — componentes e tokens. Ver [README do pacote](../../../../packages/ui/README.md) e guia [DESIGN_SYSTEM.md](../../../../DESIGN_SYSTEM.md) na raiz do repositório.
- **Design Tokens (dashboard):** `src/styles/design-tokens.ts`
- **Tailwind Config:** `tailwind.config.js` (preset de `@japhub/ui` quando disponível)

---

**Mantido por:** Equipe JapHub  
**Última Atualização:** Janeiro 2025  
**Versão:** 1.0




