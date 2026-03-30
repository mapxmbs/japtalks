# JapStation — Manual do aplicativo (front)

**Versão:** 1.3 · **Março 2026**  
**Stack:** React + Vite · Tipos em `src/types/japstation.ts`  
**API:** prefixo `/api/japstation/*` (JAPHub backend) — manual completo de permissões e dados: **`backend/JAPSTATION_BACKEND_MANUAL.md`** (v3.8+).

---

## 1. Visão geral

O JapStation é o módulo de **gestão de projetos de inovação**: projetos (pais e módulos), tarefas, marcos, notas, comentários, time, dashboards e configurações.

- **Layout:** `JapStationLayout.tsx`, toolbar `PageToolbar.tsx`.
- **Lista de projetos:** `pages/Projetos.tsx`.
- **Detalhe do projeto:** `pages/projeto/ProjetoDetalhe.tsx`.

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

- Aba **Todos:** não lista projetos com `ehProjetoMacro`; apenas pais de primeiro nível **não macro** (ex.: linha JapLog).
- Aba **Macros:** só macros.
- **Drill-down:** query `?macro=<id>` — filhos com `projetoMacroId === macro` (e sem `projetoPaiId` na regra de produto).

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

- **Toolbar:** primeira linha = abas + ações; segunda linha (fase / saúde) só na **Visão Geral**.

---

## 4. Configurações (`/configuracoes`) — regras completas

### 4.1 Estrutura de rotas

O `ConfiguracoesPage` monta um `<Routes>` interno:

| URL | Página | Observação |
|-----|--------|------------|
| `/configuracoes` | Home (cards) | Busca + popover “Meu perfil” |
| `/configuracoes/membros` | Membros | **Gate:** `isJapStationElevatedUser` (`admin` ou `head` no JWT — `utils/japstationRoles.ts`); senão redireciona para `/configuracoes` |
| `/configuracoes/permissoes` | Permissões | Todos veem; **edição** restrita (§4.5) |
| `/configuracoes/campos` | Campos customizados | **Gate:** `useIsAdminOrGerente()` (heurística UI) |
| `/configuracoes/integracoes` | Integrações | Sem gate extra |
| `/configuracoes/perfil` | Meu perfil | Sem gate extra |

### 4.2 Home — quem vê cada card

- **Membros** (acesso ao **módulo** JapStation): card da secção **`JAPSTATION_MEMBROS_SECTION`** — só se **`isJapStationElevatedUser(user)`** (alinhado ao backend `requireJapStationElevated` nas rotas de escrita).
- **Permissões** e **Campos customizados:** `useIsAdminOrGerente()` (e-mail/nome/`role` heurísticos — inclui `GERENTE`, etc.).

**Meu perfil** e **Integrações** ficam em “Sua conta” para qualquer utilizador com sessão no app.

### 4.3 Membros — API real (`team.service.ts`)

`ConfigMembrosPage` consome o backend (não é mais lista mock):

| Ação | Chamada |
|------|---------|
| Lista com acesso | `GET /api/japstation/team/access` |
| Candidatos ao convite | `GET /api/japstation/team/access/candidates` (elevado) |
| Conceder | `POST /api/japstation/team/access` — `{ userId, role? }` ou `{ email, role? }` |
| Ativar/desativar | `PATCH /api/japstation/team/access/:userId` |
| Revogar | `DELETE /api/japstation/team/access/:userId` |

Slugs de **`role`** no convite: ver `src/data/mockConfiguracoes.ts` (`MEMBER_KEY_TO_USER_ROLE_SLUG`, `JAPSTATION_GRANT_ROLE_OPTIONS`) e manual backend §2.5.1. Só **admin** da plataforma pode atribuir **`head`** a outro utilizador.

### 4.4 Campos customizados — gate duro

`ConfigCamposPage`: se falhar `useIsAdminOrGerente` / `canAccessCampos`: `<Navigate to="/configuracoes" replace />`.

### 4.5 Permissões — matriz por perfil organizacional

Arquivo: `configuracoes/ConfigPermissoesPage.tsx`.

- **Visualização:** qualquer utilizador que consiga abrir a rota.
- **Edição** (`useCanEditPermissoes`): e-mail em `HEAD_EMAILS` (`maira.dpi@japura.com.br`, `admin@japura.com.br`) **ou** `role` `HEAD` / `ADMIN`.
- Sem edição: checkboxes desabilitados + aviso de acesso restrito ao Head.

**Fonte de dados:** `src/data/mockConfiguracoes.ts` — `MOCK_ROLES`, `PERMISSION_OPTIONS`. Persistência apenas em estado React + toast ao salvar (sem API).

### 4.6 Chaves de permissão (`PermissionKey`)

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

### 4.7 Perfis organizacionais (`MemberRoleKey`)

`HEAD` | `DIRETORA` | `DESENVOLVEDOR` | `ESTAGIARIO` | `SUPORTE` | `VISUALIZADOR`

Matriz inicial em `MOCK_ROLES` (resumo):

- **Head:** todas as `PermissionKey` acima.
- **Diretora:** `criar_projetos`, `visualizar_tudo`, `somente_leitura`.
- **Desenvolvedor:** `editar_projeto_designado`, `somente_leitura`.
- **Visualizador:** `somente_leitura`.
- **Estagiário / Suporte:** sem permissões até configurar na UI.

> **Nota:** estes perfis são **organizacionais** (mock). Não confundir com **`JapMemberRole`** no projeto (ADMIN, GERENTE, MEMBRO, VISUALIZADOR no Prisma).

### 4.8 Campos customizados globais

Em `mockConfiguracoes.ts`:

- **Tipos:** `text` | `number` | `date` | `select` | `checkbox`
- **Escopo (`CustomFieldScope`):** `um_projeto` | `varios` | `todos` + `projectIds`
- **Quem vê / edita:** `canView` e `canEdit` como listas de `MemberRoleKey`

`ConfigCamposPage` usa `ConfigContext` para lista viva + log de atividades mock.

### 4.9 Integrações e perfil

- **Integrações:** `MOCK_INTEGRATIONS` (Slack, Google Calendar, Google Drive) — toggles locais.
- **Perfil:** `ConfigPerfilPage` + dados mock por utilizador; popover na home reutiliza parte dos campos.

### 4.10 Log de atividades (protótipo)

`MOCK_ACTIVITY_LOG` — tipos `entityType`: `campo` | `membro` | `projeto` | `tarefa` | `permissao` | `integracao`.

---

## 5. Permissões (como está no código)

| Camada | Onde | Resumo |
|--------|------|--------|
| **Entrar no app JapStation** | JAPHub: `app_access` + JWT; backend `requireJapStationAccess` | `admin` / `head` no `User.role` entram sem linha em `app_access`; demais precisam `japstation` em `AppAccess`. |
| **Ações elevadas (ex.: apagar projeto)** | `requireJapStationElevated` | Só `admin` ou `head` no **role da plataforma** (ver `japstationAuth.ts`). |
| **Membros (quem tem app JapStation)** | `GET/POST/PATCH/DELETE /team/access*` | Persistido: `app_access` + `User.role` no convite (ver §4.3). |
| **Matriz Configurações → Permissões** | Mock no front | **Não** aplicada pelo backend nas rotas JapStation; governança futura em `/api/japstation/config/*` (ver manual backend §2.8). |
| **Papel no projeto** | `jap_project_members.role` | `ADMIN`, `GERENTE`, `MEMBRO`, `VISUALIZADOR` — ver `types/japstation.ts` e manual backend §2.6. |

### 5.1 Quem tem poderes amplos no módulo

| Papel | Critério no front |
|--------|-------------------|
| **Admin plataforma** | `user.role === 'admin'` ou heurística nome/e-mail (ex. contém `admin`) |
| **Head** | `user.role === 'HEAD'` **ou** e-mail **`maira.dpi@japura.com.br`** |
| **Demo** | `admin@japura.com.br` |

**Configurações → Permissões** (`ConfigPermissoesPage.tsx`): `useCanEditPermissoes()` — `HEAD_EMAILS` (`maira.dpi@japura.com.br`, `admin@japura.com.br`) ou `role` HEAD/ADMIN.

### 4.2 Papéis organizacionais (mock → futuro banco)

`src/data/mockConfiguracoes.ts`:

- **Perfis:** `MemberRoleKey` = `HEAD` \| `DIRETORA` \| `DESENVOLVEDOR` \| `ESTAGIARIO` \| `SUPORTE` \| `VISUALIZADOR`.
- **Permissões:** `PermissionKey` = `gerencia_plataforma`, `configuracoes`, `criar_projetos`, `visualizar_tudo`, `editar_projeto_designado`, `somente_leitura`.
- **UI:** `PERMISSION_OPTIONS`, matriz `MOCK_ROLES`.

### 4.3 Campos customizados globais (protótipo)

No mesmo arquivo:

- **`CustomFieldScope`:** `um_projeto` \| `varios` \| `todos`.
- **Tipo de campo:** `text` \| `number` \| `date` \| `select` \| `checkbox`.
- **`canView` / `canEdit`:** listas de `MemberRoleKey` por campo.
- Dados de exemplo: `MOCK_CUSTOM_FIELDS`.

### 4.4 Integrações (mock)

`MOCK_INTEGRATIONS`: Slack, Google Calendar, Google Drive (`enabled` por item).

### 4.5 Log de atividades (config — mock)

`MockActivityLogEntry`: `entityType` = `campo` \| `membro` \| `projeto` \| `tarefa` \| `permissao` \| `integracao`.

### 4.6 Papéis dentro do projeto

`types/japstation.ts` — **`JapMemberRole`:** `ADMIN` \| `GERENTE` \| `MEMBRO` \| `VISUALIZADOR` (espelha Prisma).

- **Projeto pai:** edição forte → **admin** ou **gerente** (`isUserAdmin`, `isUserGerente` em `ProjetoDetalhe`).
- **Módulo** (`projetoPaiId`): membros com mais liberdade de edição.

### 4.7 Criar projeto vs macro

`ModalNovoProjeto` / `ModalEditarProjeto` + `Projetos.tsx`:

- **Macro:** `canUserCreateMacroProject` (Head / admin / gerência — heurística).
- **Projeto linha:** `canUserCreateProject` (lista restrita no código).

---

## 5. Tipos e enums (API / Prisma)

Definidos em `src/types/japstation.ts` (alinhar payloads com o backend):

- `JapProjectStatus`, `JapProjectSaude`, `JapMilestoneStatus`, `JapTaskStatus`, `JapPrioridade`, `JapVisibilidade`, `JapMemberRole`, `JapNoteVisibilidade`.

**Projeto:** `JapProject` inclui `ehProjetoMacro`, `projetoMacroId`, `projetoMacro` (UI); persistência no DB pode estar pendente — ver manual do backend §3.2.

---

## 6. Dados mock de projetos

`src/data/mockProjetos.ts` — hierarquia exemplo (JapHub macro, JapLog, módulos), `getMockMacroOptions()`.

---

## 7. Remoções / decisões

- **OKR:** removido; não usar `okrVinculado`.
- **Templates / notificações na sidebar:** removidos da UI (backend pode ter peças futuras).

---

## 8. Onde editar o quê

| Área | Arquivo(s) |
|------|------------|
| Lista / macros | `pages/Projetos.tsx` |
| Detalhe / abas | `pages/projeto/ProjetoDetalhe.tsx`, `components/projeto/*` |
| Tipos | `types/japstation.ts` |
| Mock projetos | `data/mockProjetos.ts` |
| Mock config (perfis, campos, integrações, log) | `data/mockConfiguracoes.ts` |
| Novo/editar projeto | `components/projeto/ModalNovoProjeto.tsx`, `ModalEditarProjeto.tsx` |
| Serviço API projetos | `services/projetos.service.ts` |
| Serviço API time / acesso ao módulo | `services/team.service.ts` |
| Regra elevado (UI) | `utils/japstationRoles.ts` |

---

## 9. Documentação backend

Rotas, Prisma, RLS Supabase, modelos reais vs pendentes: **`../backend/JAPSTATION_BACKEND_MANUAL.md`** v3.1.

---

**Última atualização:** Março 2026
