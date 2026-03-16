# @japhub/ui

Biblioteca de componentes de UI e **design system oficial** da plataforma JAPHub.

## Design system — uso obrigatório

**Esta biblioteca deve ser usada** em todos os projetos da plataforma JAPHub para garantir:

- **Consistência visual** — cores, tipografia, espaçamento e componentes alinhados ao padrão JAPHub
- **Acessibilidade e responsividade** — componentes já preparados para diferentes telas e boas práticas
- **Manutenção centralizada** — evolução do design em um único pacote, sem duplicar implementações

Ao construir telas, fluxos ou novos produtos no ecossistema JAPHub, utilize **sempre** os componentes, tokens e preset Tailwind de `@japhub/ui`. Evite criar componentes de UI próprios para elementos já cobertos pelo design system (botões, cards, modais, tabelas, sidebar, etc.).

---

## Tecnologias

- **React** 18
- **TypeScript**
- **Tailwind CSS**
- **Lucide React** (ícones)
- **Framer Motion** (animações)

Build: **tsup** (CJS + ESM + tipos).

---

## Instalação

```bash
npm install @japhub/ui react react-dom framer-motion lucide-react tailwindcss
```

---

## Uso do preset Tailwind

No seu `tailwind.config.js` use o preset e inclua o pacote em `content`:

```js
module.exports = {
  presets: [require('@japhub/ui/tailwind.preset.js')],
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './node_modules/@japhub/ui/dist/**/*.js',
  ],
};
```

O preset expõe: **colors**, **radius**, **spacing**, **typography**, **motion**, **shadows**, **animations** e **keyframes** do JAPHub. A **fonte de verdade** para esses valores são os tokens em `src/tokens/`; ao evoluir o design system, altere os tokens e mantenha o preset alinhado.

---

## Estrutura do pacote

```
packages/ui/src/
  components/
    forms/         # Button, Input, Textarea, Select, Checkbox, Switch
    data-display/  # Card, MetricCard, Table, Badge, Tag, Pagination, etc.
    layout/        # Sidebar, SidebarHeader, SidebarNavigation, SidebarFooter, Topbar, PageHeader, Footer
    navigation/    # NavLink, Breadcrumb, SidebarItem, SidebarGroup
    primitives/    # Box, Stack, Grid, Text
    feedback/      # Modal, Drawer, EmptyState, Spinner, Skeleton, ToastNotification
  hooks/           # useBreakpoint, useSidebar, useToast
  tokens/          # colors, spacing, motion, radius, shadows, typography, breakpoints (fonte única)
  styles/
  utils/           # cn()
```

---

## Design tokens

Os tokens em `src/tokens/` são a **fonte de verdade** para cores, espaçamento, radius, motion, sombras e tipografia. O preset Tailwind espelha esses valores para uso em classes; ao alterar o design system, atualize primeiro os tokens e depois o `tailwind.preset.js`.

| Categoria | Tokens |
|-----------|--------|
| **Cores** | `japhub-black`, `japhub-gray-dark`, `japhub-gray-medium`, `japhub-gray-light`, `japhub-white` + success, error, warning, info (50–900) |
| **Espaçamento** | Grade base 4px |
| **Radius** | `japhub-sm` (8px), `japhub-md` (12px), `japhub-lg` (16px), `japhub-xl` (20px), `japhub-2xl` (24px), `japhub-full` (999px) |
| **Tipografia** | Inter, pesos 400–800 |
| **Motion** | `motion-fast` (120ms), `motion-base` (200ms), `motion-slow` (300ms), `motion-page` (250ms) |
| **Shadows** | `shadow-soft-lg`, `shadow-japhub-card`, etc. |

O preset Tailwind expõe ainda **transitionDuration** (motion), **keyframes** e **animation** (ex.: `animate-[japhub-spin]`, `animate-[japhub-fade-in]`).

---

## Exemplos de uso

### Button

```tsx
import { Button } from '@japhub/ui';

<Button variant="primary" size="md">Salvar</Button>
<Button variant="ghost" isLoading>Carregando...</Button>
```

### Card

```tsx
import { Card } from '@japhub/ui';

<Card variant="outline" className="p-6">Conteúdo</Card>
```

### Sidebar (composição)

```tsx
import {
  Sidebar,
  SidebarHeader,
  SidebarNavigation,
  SidebarFooter,
  SidebarItem,
  SidebarGroup,
} from '@japhub/ui';

<Sidebar
  header={<SidebarHeader>Logo / marca</SidebarHeader>}
  navigation={
    <SidebarNavigation>
      <SidebarGroup label="Principal">
        <SidebarItem icon={Home} href="/" active>Dashboard</SidebarItem>
        <SidebarItem icon={FileText} href="/requests">Solicitações</SidebarItem>
      </SidebarGroup>
    </SidebarNavigation>
  }
  footer={<SidebarFooter>Rodapé</SidebarFooter>}
  variant="dark"
/>
```

**Sidebar com botão recolher/expandir (variante dark):** passe `collapsed` e `onCollapsedChange` (por exemplo com o hook `useSidebar`) para exibir o botão de toggle na própria sidebar:

```tsx
import {
  Sidebar,
  SidebarHeader,
  SidebarNavigation,
  SidebarFooter,
  SidebarItem,
  SidebarGroup,
  useSidebar,
} from '@japhub/ui';
import { Home, FileText } from 'lucide-react';

function App() {
  const { collapsed, setCollapsed, toggle } = useSidebar(false);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        variant="dark"
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        header={<SidebarHeader>Minha App</SidebarHeader>}
        navigation={
          <SidebarNavigation>
            <SidebarItem icon={Home} href="/" active>Início</SidebarItem>
            <SidebarItem icon={FileText} href="/docs">Docs</SidebarItem>
          </SidebarNavigation>
        }
        footer={<SidebarFooter>v1.0</SidebarFooter>}
      />
      <main className="flex-1 p-6">...</main>
    </div>
  );
}
```

### PageHeader

```tsx
import { PageHeader, Button } from '@japhub/ui';

<PageHeader
  title="Dashboard"
  description="Visão geral do período"
  icon={<Wallet className="h-6 w-6" />}
  actions={<Button>Atualizar</Button>}
/>
```

### Table

```tsx
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@japhub/ui';

<Table>
  <TableHeader>
    <TableRow><TableHead>Nome</TableHead><TableHead>Status</TableHead></TableRow>
  </TableHeader>
  <TableBody>
    <TableRow><TableCell>Item 1</TableCell><TableCell>Ativo</TableCell></TableRow>
  </TableBody>
</Table>
```

### Modal

```tsx
import { Modal, Button } from '@japhub/ui';

<Modal
  isOpen={open}
  onClose={() => setOpen(false)}
  title="Título"
  description="Descrição opcional"
  footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button>OK</Button></>}
>
  Conteúdo
</Modal>
```

### Primitives

```tsx
import { Box, Stack, Grid, Text } from '@japhub/ui';

<Stack gap={4} direction="row">
  <Box className="p-4 rounded-japhub-md bg-japhub-gray-light">
    <Text variant="h3">Título</Text>
    <Text variant="bodySmall">Descrição</Text>
  </Box>
</Stack>

<Grid cols={3} colsLg={4} gap={6}>
  {items.map(item => <Card key={item.id}>...</Card>)}
</Grid>
```

### Hooks

```tsx
import { useBreakpoint, useSidebar, useToast } from '@japhub/ui';

const breakpoint = useBreakpoint(); // 'sm' | 'md' | 'lg' | 'xl' | '2xl'
const { collapsed, setCollapsed, toggle } = useSidebar(false);
const { toast, isVisible, show, hide } = useToast();

show({ title: 'Sucesso', message: 'Salvo.', variant: 'success' });
```

---

## Storybook

Documentação interativa dos componentes:

```bash
cd packages/ui
npm run storybook
```

Abre em `http://localhost:6006`. Histórias disponíveis para:

- **Forms:** Button (default, variants, sizes, loading, disabled)
- **Data Display:** Card, MetricCard, NavigationCard, Table, Badge
- **Layout:** Sidebar (light/dark), PageHeader
- **Feedback:** Modal, Drawer, EmptyState, Spinner

Cada história inclui uso padrão, variantes, tamanhos e estados quando aplicável.

---

## Spinner com logo JAPHub

Para o padrão de loading com logo girando:

```tsx
import { Spinner } from '@japhub/ui';

<Spinner size="md">
  <img src={logoUrl} alt="" className="h-10 w-10" />
</Spinner>
```

Sem `children`, é exibido um spinner circular.

---

## Compatibilidade

Imports existentes continuam válidos:

```tsx
import { Button, Card, Sidebar } from '@japhub/ui';
```

Novos exports: primitives (`Box`, `Stack`, `Grid`, `Text`), navigation (`NavLink`, `Breadcrumb`, `SidebarItem`, `SidebarGroup`), layout (`SidebarHeader`, `SidebarNavigation`, `SidebarFooter`) e hooks.

---

## Overrides e tree-shaking

- **className:** todos os componentes aceitam `className` para sobrepor estilos.
- **Tree-shakeable:** o build (tsup) gera ESM e CJS; bundlers que suportam tree-shaking (Vite, Webpack, etc.) incluem apenas os componentes que você importa.
- **Tipos:** os arquivos `.d.ts` são gerados em `dist/`; use o campo `types` do `package.json`.
