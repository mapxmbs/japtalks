# JapStation — Manual do aplicativo (front)

**Versão:** 1.2 · **Março 2026**  
**Stack:** React + Vite · Tipos em `src/types/japstation.ts`  
**API:** prefixo `/api/japstation/*` (JAPHub backend) — manual completo de permissões e dados: **`backend/JAPSTATION_BACKEND_MANUAL.md`** (v3.7+).

---

## 1. Visão geral

O JapStation é o módulo de **gestão de projetos de inovação**: projetos (pais e módulos), tarefas, marcos, time, dashboards, relatórios, treinamentos (UI), base de conhecimento (UI) e **Configurações**.

- **Layout:** `JapStationLayout.tsx`, toolbar `PageToolbar.tsx`.
- **Lista de projetos:** `pages/Projetos.tsx`.
- **Detalhe do projeto:** `pages/projeto/ProjetoDetalhe.tsx`.
- **Configurações:** `pages/ConfiguracoesPage.tsx` e subpáginas em `pages/configuracoes/`.

---

## 2. Lista de projetos (`Projetos.tsx`)

### 2.1 Abas de filtro

| ID | Label |
|----|--------|
| `todos` | Todos |
| `macros` | Macros |
| `meus` | Meus |
| `atrasados` | Atrasados |
| `favoritos` | Favoritos |
| `arquivo` | Arquivo |

### 2.2 Modo de visualização

- **Grid** ou **Lista** (`VIEWS` no arquivo).

### 2.3 Macros

- Aba **Todos:** não lista projetos com `ehProjetoMacro`; apenas pais de primeiro nível **não macro**.
- Aba **Macros:** só macros.
- **Drill-down:** query `?macro=<id>` — filhos com `projetoMacroId === macro` (regra de produto no código).

---

## 3. Detalhe do projeto — rotas / abas

Definidas em `ProjetoDetalhe.tsx` (`PROJECT_TABS`):

| Rota (relativa a `/projeto/:id`) | Label |
|----------------------------------|--------|
| `''` | Visão Geral |
| `tarefas` | Tarefas |
| `time` | Time |
| `papeis` | Papéis |
| `notas` | Notas |
| `arquivos` | Arquivos |
| `campos-customizados` | Campos |
| `log` | Log |

---

## 4. Configurações (`/configuracoes`) — regras completas

### 4.1 Estrutura de rotas

O `ConfiguracoesPage` monta um `<Routes>` interno:

| URL | Página | Observação |
|-----|--------|------------|
| `/configuracoes` | Home (cards) | Busca + popover “Meu perfil” |
| `/configuracoes/membros` | Membros | Redireciona para `/configuracoes` se sem permissão |
| `/configuracoes/permissoes` | Permissões | Todos veem; **edição** restrita (§4.4) |
| `/configuracoes/campos` | Campos customizados | Mesmo gate que Membros |
| `/configuracoes/integracoes` | Integrações | Sem gate extra |
| `/configuracoes/perfil` | Meu perfil | Sem gate extra |

### 4.2 Home — quem vê “Equipe e governança”

Três cards (**Membros**, **Permissões**, **Campos customizados**) aparecem só se `useIsAdminOrGerente()` retornar `true` (`ConfiguracoesPage.tsx`):

- E-mail `admin@japura.com.br` **ou** e-mail contendo `admin`
- **Ou** `role` (maiúsculo): `ADMIN`, `GERENTE`, `HEAD`, `ADMINISTRADOR`
- **Ou** nome contendo `admin` ou `gerente`

**Meu perfil** e **Integrações** ficam na secção “Sua conta” para qualquer utilizador com sessão no app.

### 4.3 Membros e Campos — gate duro

`ConfigMembrosPage` e `ConfigCamposPage` usam a **mesma ideia** que a home (funções `isAdminOrGerente` / `canAccessCampos`). Se falhar: `<Navigate to="/configuracoes" replace />`.

### 4.4 Permissões — matriz por perfil organizacional

Arquivo: `configuracoes/ConfigPermissoesPage.tsx`.

- **Visualização:** qualquer utilizador que consiga abrir a rota.
- **Edição** (`useCanEditPermissoes`): e-mail em `HEAD_EMAILS` (`maira.dpi@japura.com.br`, `admin@japura.com.br`) **ou** `role` `HEAD` / `ADMIN`.
- Sem edição: checkboxes desabilitados + aviso de acesso restrito ao Head.

**Fonte de dados:** `src/data/mockConfiguracoes.ts` — `MOCK_ROLES`, `PERMISSION_OPTIONS`. Persistência apenas em estado React + toast ao salvar (sem API).

### 4.5 Chaves de permissão (`PermissionKey`)

Lista canónica em `PERMISSION_OPTIONS`:

| ID | Label (UI) |
|----|------------|
| `gerencia_plataforma` | Gerenciar totalmente a plataforma (configurações, acessos full) |
| `configuracoes` | Acessar configurações |
| `criar_projetos` | Criar projetos |
| `visualizar_tudo` | Visualizar tudo |
| `editar_projeto_designado` | Editar itens em projetos designados |
| `excluir_itens` | Excluir itens (tarefas, notas, arquivos, etc.) |
| `somente_leitura` | Somente leitura |

### 4.6 Perfis organizacionais (`MemberRoleKey`)

`HEAD` | `DIRETORA` | `DESENVOLVEDOR` | `ESTAGIARIO` | `SUPORTE` | `VISUALIZADOR`

Matriz inicial em `MOCK_ROLES` (resumo):

- **Head:** todas as `PermissionKey` acima.
- **Diretora:** `criar_projetos`, `visualizar_tudo`, `somente_leitura`.
- **Desenvolvedor:** `editar_projeto_designado`, `somente_leitura`.
- **Visualizador:** `somente_leitura`.
- **Estagiário / Suporte:** sem permissões até configurar na UI.

> **Nota:** estes perfis são **organizacionais** (mock). Não confundir com **`JapMemberRole`** no projeto (ADMIN, GERENTE, MEMBRO, VISUALIZADOR no Prisma).

### 4.7 Campos customizados globais

Em `mockConfiguracoes.ts`:

- **Tipos:** `text` | `number` | `date` | `select` | `checkbox`
- **Escopo (`CustomFieldScope`):** `um_projeto` | `varios` | `todos` + `projectIds`
- **Quem vê / edita:** `canView` e `canEdit` como listas de `MemberRoleKey`

`ConfigCamposPage` usa `ConfigContext` para lista viva + log de atividades mock.

### 4.8 Integrações e perfil

- **Integrações:** `MOCK_INTEGRATIONS` (Slack, Google Calendar, Google Drive) — toggles locais.
- **Perfil:** `ConfigPerfilPage` + dados mock por utilizador; popover na home reutiliza parte dos campos.

### 4.9 Log de atividades (protótipo)

`MOCK_ACTIVITY_LOG` — tipos `entityType`: `campo` | `membro` | `projeto` | `tarefa` | `permissao` | `integracao`.

---

## 5. Permissões: plataforma vs projeto vs backend

| Camada | Onde | Resumo |
|--------|------|--------|
| **Entrar no app JapStation** | JAPHub: `app_access` + JWT; backend `requireJapStationAccess` | `admin` / `head` no `User.role` entram sem linha em `app_access`; demais precisam `japstation` em `AppAccess`. |
| **Ações elevadas (ex.: apagar projeto)** | `requireJapStationElevated` | Só `admin` ou `head` no **role da plataforma** (ver `japstationAuth.ts`). |
| **Matriz Configurações → Permissões** | Mock no front | **Não** aplicada pelo backend nas rotas JapStation; governança futura em `/api/japstation/config/*` (ver manual backend §2.8). |
| **Papel no projeto** | `jap_project_members.role` | `ADMIN`, `GERENTE`, `MEMBRO`, `VISUALIZADOR` — ver `types/japstation.ts` e manual backend §2.6. |

**Front alinhado ao DELETE projeto:** `isJapStationElevatedUser` em `src/utils/japstationRoles.ts` (`admin` ou `head` no token).

---

## 6. Tipos e enums (API / Prisma)

`src/types/japstation.ts`:

- `JapProjectStatus`, `JapProjectSaude`, `JapMilestoneStatus`, `JapTaskStatus`, `JapPrioridade`, `JapVisibilidade`, `JapMemberRole`, `JapNoteVisibilidade`.

**Projeto:** `JapProject` pode incluir `ehProjetoMacro`, `projetoMacroId` na UI; persistência no DB conforme migrações — ver manual backend.

---

## 7. Design e loading

- **Tokens locais:** `src/constants/designTokens.ts` (alinhar com identidade JAPHub; ver `DESIGN_SYSTEM.md` na raiz do monorepo).
- **Loading padronizado:** `LoadingView` em `components/ui/LoadingView.tsx` delega em **`JapHubLoadingView`** (`@japhub/shared`) com logo do app.

---

## 8. Dados mock de projetos

`src/data/mockProjetos.ts` — hierarquia exemplo, `getMockMacroOptions()`.

---

## 9. Decisões / remoções

- **OKR:** removido; não usar `okrVinculado`.
- **Notificações na sidebar:** removidas da UI JapStation (API JAPHub `/api/notifications` pode ser reutilizada no futuro).

---

## 10. Onde editar o quê

| Área | Arquivo(s) |
|------|------------|
| Lista / macros | `pages/Projetos.tsx` |
| Detalhe / abas | `pages/projeto/ProjetoDetalhe.tsx`, `components/projeto/*` |
| Configurações (rotas) | `pages/ConfiguracoesPage.tsx` |
| Membros / Permissões / Campos / Integrações / Perfil | `pages/configuracoes/*.tsx` |
| Mock perfis + permissões + campos | `data/mockConfiguracoes.ts` |
| Tipos | `types/japstation.ts` |
| Mock projetos | `data/mockProjetos.ts` |
| Novo/editar projeto | `components/projeto/ModalNovoProjeto.tsx`, `ModalEditarProjeto.tsx` |
| Serviço API | `services/projetos.service.ts` |
| Regra elevado (UI) | `utils/japstationRoles.ts` |

---

## 11. Documentação backend

Rotas, Prisma, seeds, `japstationAuth`, lacunas admin vs head em tasks/team: **`backend/JAPSTATION_BACKEND_MANUAL.md`**.

---

**Última atualização:** Março 2026
