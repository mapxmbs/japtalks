# JapStation — Manual do aplicativo (front)

**Versão:** 1.1 · **Março 2026**  
**Stack:** React + Vite · Tipos em `src/types/japstation.ts`  
**API:** prefixo `/api/japstation/*` (JAPHub backend) — ver **`JAPHub/backend/JAPSTATION_BACKEND_MANUAL.md`** (v3.1).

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

## 4. Permissões (como está no código)

### 4.1 Quem tem poderes amplos no módulo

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
| Serviço API | `services/projetos.service.ts` |

---

## 9. Documentação backend

Rotas, Prisma, RLS Supabase, modelos reais vs pendentes: **`../backend/JAPSTATION_BACKEND_MANUAL.md`** v3.1.

---

**Última atualização:** Março 2026
