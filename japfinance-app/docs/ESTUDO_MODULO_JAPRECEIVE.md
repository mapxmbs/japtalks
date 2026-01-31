# Estudo: Estrutura e Integração do Módulo JAPReceive no japfinance-app

Este documento descreve a estrutura atual dos módulos (cost-centers e jappay), rotas, permissões e integrações no japfinance-app, para que o novo módulo **japreceive** seja implementado no mesmo padrão. Foco em **frontend**; backend/banco virão depois.

---

## 1. Estrutura de pastas dos módulos

```
japfinance-app/src/
├── modules/
│   ├── cost-centers/
│   │   ├── components/          # Componentes específicos do módulo
│   │   │   └── CostCenterExpenses.tsx
│   │   └── pages/
│   │       ├── DepartmentDetailPage.tsx
│   │       └── DepartmentsPage.tsx
│   │   # cost-centers não tem index.ts
│   │
│   ├── jappay/
│   │   ├── index.ts             # Re-exporta páginas (opcional)
│   │   └── pages/
│   │       ├── AccountsPaidPage.tsx
│   │       ├── AccountsPayablePage.tsx
│   │       ├── CardExpensesPage.tsx
│   │       ├── ComplianceReviewPage.tsx
│   │       ├── DashboardPage.tsx
│   │       ├── PaymentRequestsPage.tsx
│   │       ├── PaymentRequestsTablePage.tsx
│   │       └── SchedulingPage.tsx
│   │
│   └── japreceive/              # NOVO MÓDULO (a criar)
│       ├── index.ts            # Opcional: export { AdminPage, UserPage }
│       ├── pages/
│       │   ├── JapReceiveAdminPage.tsx   # Tela do administrador
│       │   └── JapReceiveUserPage.tsx    # Tela do usuário (teste)
│       └── components/         # Opcional: componentes só do japreceive
```

**Padrão para japreceive:**
- Criar `src/modules/japreceive/`
- Colocar as duas telas em `pages/` (admin e usuário)
- Opcional: `index.ts` re-exportando as páginas; `components/` se precisar de componentes próprios

---

## 2. Rotas (App.tsx)

**Como funciona hoje:**
- Rotas são declaradas em `App.tsx` dentro de `<FinanceLayout>` e `<Routes>`.
- Cada rota usa `<ModulePermissionGuard>` com `moduleName` e, quando aplicável, `requiredPermission`.
- **JAPPay:** prefixo `/jappay/` (ex.: `/jappay/dashboard`, `/jappay/requests`, `/jappay/compliance`, etc.).
- **Cost-centers:** `/cost-centers` e `/cost-centers/departments/:id`.
- Cost-centers usa `moduleName="japfinance"` e `requireAccess={true}`.
- JAPPay usa `moduleName="jappay"` e permissões específicas (`canAccessDashboard`, `canAccessCompliance`, etc.).

**Para japreceive (sugestão inicial):**
- Prefixo: `/japreceive/`
- Rotas sugeridas (a ajustar quando você enviar as telas):
  - `/japreceive` ou `/japreceive/admin` → tela do administrador
  - `/japreceive/user` → tela do usuário (teste)
- Por enquanto, usar **japfinance** para permissão (como cost-centers): quem tem acesso ao JAPFinance vê o JAPReceive.
- Exemplo de declaração no `App.tsx`:

```tsx
{/* JapReceive Module Routes */}
<Route
  path="/japreceive"
  element={
    <ModulePermissionGuard requireAccess moduleName="japfinance">
      <JapReceiveAdminPage />  {/* ou redirect para /japreceive/admin */}
    </ModulePermissionGuard>
  }
/>
<Route
  path="/japreceive/admin"
  element={
    <ModulePermissionGuard requireAccess moduleName="japfinance">
      <JapReceiveAdminPage />
    </ModulePermissionGuard>
  }
/>
<Route
  path="/japreceive/user"
  element={
    <ModulePermissionGuard requireAccess moduleName="japfinance">
      <JapReceiveUserPage />
    </ModulePermissionGuard>
  }
/>
```

- Imports no topo do `App.tsx`:  
  `import { JapReceiveAdminPage } from './modules/japreceive/pages/JapReceiveAdminPage';`  
  `import { JapReceiveUserPage } from './modules/japreceive/pages/JapReceiveUserPage';`

---

## 3. Lista de módulos e rotas no sidebar (useModuleSidebar.ts)

**Arquivo:** `src/hooks/useModuleSidebar.ts`

**O que faz:**
- Array `MODULES` define todos os módulos: `id`, `label`, `routes` (cada rota: `to`, `label`, `description`, `requiredPermission?`).
- `getActiveModule()`: devolve qual módulo está ativo conforme `location.pathname`.
- `filteredModules`: módulos que o usuário pode ver (por permissão).
- `getFirstAvailableRoute(module)`: primeira rota acessível do módulo (usada ao clicar no card no seletor de módulos).

**O que adicionar para japreceive:**
1. Novo objeto no array `MODULES`:

```ts
{
  id: 'japreceive',
  label: 'JAPReceive',
  routes: [
    { to: '/japreceive/admin', label: 'Administração', description: 'Tela do administrador', requiredPermission: null },
    { to: '/japreceive/user', label: 'Área do usuário', description: 'Tela do usuário', requiredPermission: null },
  ],
},
```

2. Em `getActiveModule()`:  
   `if (location.pathname.startsWith('/japreceive')) return 'japreceive';`

3. Na função que monta `filteredModules`: para `module.id === 'japreceive'` usar a mesma regra de cost-centers (ex.: `japfinance?.canAccess || isAdmin`).

4. Em `getFirstAvailableRoute`, no branch que trata módulos que não são jappay: incluir `japreceive` usando a mesma lógica de cost-centers (primeira rota disponível ou `module.routes[0].to`).

Assim o JAPReceive aparece no seletor de módulos e no sidebar com as duas rotas.

---

## 4. Seletor de módulos (ModuleSelectorPage.tsx)

**Arquivo:** `src/pages/ModuleSelectorPage.tsx`

**O que ajustar:**
- `MODULE_ICONS`: adicionar `'japreceive': Package` (ou `Inbox` / ícone que combinar com o módulo).
- `MODULE_COLORS`: adicionar entrada para `japreceive` (gradient, border, bar) no mesmo formato das outras.
- `MODULE_DESCRIPTIONS`: adicionar `japreceive: 'Descrição curta do módulo JAPReceive.'`
- No `handleModuleClick`, no objeto `colors` usado no confetti: adicionar `'japreceive': ['#cor1', '#cor2', '#cor3']`.

Os cards do seletor usam `filteredModules` do `useModuleSidebar`, então ao incluir japreceive em `MODULES` (item 3) o card já aparece; ícone, cores e descrição vêm dessas constantes.

---

## 5. Layout e metadados da página (FinanceLayout.tsx)

**Arquivo:** `src/components/layout/FinanceLayout.tsx`

**O que faz:**
- `PAGE_METADATA` associa path (ou prefixo) a `title` e `subtitle` exibidos no layout.
- A lógica usa `location.pathname.startsWith(path)` para achar o metadata.

**O que adicionar:**
- `'/japreceive': { title: 'JAPReceive', subtitle: '...' }`  
  (e, se quiser títulos diferentes por rota, entradas como `'/japreceive/admin'` e `'/japreceive/user'`).

---

## 6. Sidebar: ícones de rotas e módulos

**Arquivos:**
- `src/components/layout/SingleModuleView.tsx`
- `src/components/layout/ModuleDropdown.tsx`

**O que fazer:**
- Em `ROUTE_ICONS`: mapear cada rota do japreceive para um ícone (ex.: `'/japreceive/admin': Settings`, `'/japreceive/user': User`).
- Em `MODULE_ICONS`: `'japreceive': Package` (ou o mesmo ícone usado no ModuleSelectorPage).
- Em `SingleModuleView`, no texto que descreve o módulo (ex.: “Módulo de pagamentos” / “Área de centro de custo”): adicionar caso `module.id === 'japreceive'` com descrição curta (ex.: “Recebimentos e controle”).

Assim o sidebar mostra o módulo JAPReceive e as rotas com ícones e textos corretos.

---

## 7. Permissões e ModulePermissionGuard

**Arquivo:** `src/components/auth/ModulePermissionGuard.tsx`

**Como está:**
- `moduleName` aceita `'jappay' | 'japfinance'`.
- Se não for passado, o guard infere pela rota: `pathname.startsWith('/cost-centers')` → japfinance; senão → jappay.
- Japfinance e jappay têm fluxos próprios de busca de permissão (japfinance: canAccess + departmentIds; jappay: várias flags).

**Para japreceive (só frontend por enquanto):**
- **Opção A (recomendada):** não adicionar `'japreceive'` no tipo; nas rotas `/japreceive/*` usar sempre `moduleName="japfinance"` e `requireAccess`. Assim quem tem acesso ao JAPFinance vê o JAPReceive, sem alterar backend.
- **Opção B (futuro):** quando houver permissão específica no backend (ex. `canAccessJapReceive`), aí sim:
  - Incluir `'japreceive'` em `moduleName`.
  - Tratar `pathname.startsWith('/japreceive')` em `targetModule`.
  - Buscar permissões para `japreceive` (ex. `/api/module-permissions/check/japreceive`) e usar no guard.

Por agora, **usar Opção A** em todas as rotas do japreceive.

---

## 8. Contexto de permissões (ModulePermissionContext e useModulePermissionsForSidebar)

**Arquivos:**
- `src/contexts/ModulePermissionContext.tsx` — hoje só `japfinance` e `jappay`.
- `src/hooks/useModulePermissionsForSidebar.ts` — retorna `jappay` e `japfinance` para o sidebar.

Para japreceive **só frontend** e usando permissão japfinance:
- Não é obrigatório criar provider/contexto específico para japreceive.
- No `useModuleSidebar`, ao tratar `japreceive`, usar `japfinance` (como para cost-centers): `hasAccess = japfinance?.canAccess || isAdmin`.

Quando no futuro existir permissão específica para japreceive no backend, aí sim pode ser criado um provider/check para `japreceive` e usado no sidebar e no guard.

---

## 9. Padrão das páginas (ex.: jappay e cost-centers)

**JAPPay (ex.: DashboardPage):**
- Importa serviços (`japFinanceApi`), tipos, componentes de UI (`MetricCard`, `Button`, etc.), hooks.
- Usa `useState`, `useEffect`, `useCallback`/`useMemo` conforme necessidade.
- Layout: containers, grids, cards; navegação com `Link`/`useNavigate` para outras rotas do jappay.

**Cost-centers (ex.: DepartmentsPage):**
- Importa `costCentersApi` (de `japFinanceApi`), `MetricCard`, `EmptyState`, `formatCurrencyBRL`, etc.
- Lista departamentos, resumo, links para `/cost-centers/departments/:id` e botão “Voltar” para `/cost-centers`.

**Para as páginas do japreceive:**
- Seguir o mesmo estilo: mesmo layout (cards, espaçamento, cores do tema).
- Por enquanto, **sem chamadas de API**; botões e links apenas navegam para outras rotas (ex.: admin ↔ user, ou futuras subtelas).
- Quando você enviar as duas telas (admin e usuário), as páginas serão preenchidas com esse conteúdo e os botões ficarão clicáveis levando às novas telas.

---

## 10. Resumo: checklist para implementar o módulo japreceive

| # | Onde | O que fazer |
|---|------|-------------|
| 1 | `src/modules/japreceive/` | Criar pasta do módulo. |
| 2 | `src/modules/japreceive/pages/` | Criar `JapReceiveAdminPage.tsx` e `JapReceiveUserPage.tsx` (placeholders ou com conteúdo das telas que você enviar). |
| 3 | `src/modules/japreceive/index.ts` | (Opcional) Re-exportar as páginas. |
| 4 | `App.tsx` | Importar as duas páginas; adicionar rotas `/japreceive`, `/japreceive/admin`, `/japreceive/user` com `ModulePermissionGuard requireAccess moduleName="japfinance"`. |
| 5 | `useModuleSidebar.ts` | Adicionar japreceive em `MODULES` (id, label, routes); em `getActiveModule`; na lógica de `filteredModules` e `getFirstAvailableRoute` (usar japfinance como cost-centers). |
| 6 | `ModuleSelectorPage.tsx` | Adicionar japreceive em `MODULE_ICONS`, `MODULE_COLORS`, `MODULE_DESCRIPTIONS` e no objeto `colors` do confetti. |
| 7 | `FinanceLayout.tsx` | Adicionar `PAGE_METADATA` para `/japreceive` (e opcionalmente para `/japreceive/admin` e `/japreceive/user`). |
| 8 | `SingleModuleView.tsx` | Adicionar em `ROUTE_ICONS` e `MODULE_ICONS`; descrição do módulo para `japreceive`. |
| 9 | `ModuleDropdown.tsx` | Adicionar em `MODULE_ICONS` e `ROUTE_ICONS` (se o dropdown for usado para japreceive). |
| 10 | Páginas | Garantir que botões/links nas telas admin e usuário naveguem para as rotas corretas (frontend ligado, clicável). |

---

## 11. Usuário de teste

Você mencionou atribuir a **tela do usuário** ao usuário de teste. No frontend isso pode ser feito de duas formas (sem backend por enquanto):

1. **Por rota:** usuário teste acessa diretamente `/japreceive/user`; admin acessa `/japreceive/admin`. Navegação e sidebar mostram as duas opções (quem tem acesso ao japfinance vê ambos).
2. **Por role no cliente:** nas páginas, usar `getUser()` (de `@japhub/shared`) e, se `user.role === 'admin'`, redirecionar para `/japreceive/admin` ou mostrar conteúdo de admin; senão, redirecionar para `/japreceive/user` ou mostrar conteúdo de usuário. Assim o usuário teste (role `user`) cai sempre na tela de usuário.

Quando você enviar os dois arquivos das telas (administrador e usuário), a próxima etapa é encaixar esse conteúdo nas páginas e manter os botões clicáveis e as rotas conforme este estudo.
