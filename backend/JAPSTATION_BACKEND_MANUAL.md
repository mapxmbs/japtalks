# JapStation — Manual do Backend

**Módulo:** Gestão de Projetos de Inovação  
**Versão:** 3.8  
**Data:** Março 2026  
**Status:** Manual alinhado ao **código real** em `backend/src/routes/japstation/*` e `japstationAuth.ts`; **§2.5.1** e **§2.8.3** documentam convite de membros ao módulo (`/team/access*`) + slugs `User.role` iguais à matriz de **Permissões**; **§2.8** atualiza gates da home (Membros só **admin/head**). Rotas **implementadas** separadas de **roadmap**. Inclui §3.0 (diagrama `jap_*`, cascatas, seed incl. utilizador teste DPI).

Este documento descreve onde o JapStation se conecta ao JAPHub, entidades Prisma (`JapProject`, `JapTask`, …), rotas `/api/japstation/*`, **como as permissões funcionam no backend hoje** (passo a passo), **lacunas conhecidas** entre módulos e **o que ainda é só produto/mock** no front.

---

## 1. Visão geral

O **JapStation** é o módulo do JAPHub dedicado à gestão de projetos de inovação. Objetivos:

- **Para o time:** Centralizar projetos, delegação por especialidade, visibilidade de carga de trabalho.
- **Para a diretoria:** Dashboard executivo, alertas de risco, relatórios exportáveis (inclusive link somente leitura sem login).

### 1.1 O que já existe no backend (leia isto primeiro)

| Área | Prefixo real | Arquivo principal |
|------|----------------|-------------------|
| Montagem do router | `app.use('/api/japstation', …)` | `backend/src/index.ts` |
| Sub-rotas | `/dashboard`, `/projects`, `/milestones`, `/tasks`, `/team`, `/reports`, `/notifications` | `backend/src/routes/japstation/index.ts` |
| Regras de quem entra no módulo e quem apaga projeto | — | `backend/src/routes/japstation/japstationAuth.ts` |
| Regras de negócio (marco, tarefa) | — | `backend/src/services/japstation/rules.service.ts` |

**Ainda não existem** rotas `/api/japstation` para: notas dedicadas, arquivos do projeto, papéis CRUD no banco, templates, treinamentos, base de conhecimento, `/config/*` — parte disso está na especificação das secções 4–5 como **roadmap**.

---

## 2. Onde o JapStation se liga ao JAPHub hoje

### 2.1 Permissões de acesso ao app

O JapStation aparece como um **app** na tela de módulos (auth-app). O usuário só vê e acessa o JapStation se tiver permissão.

| Onde | O que fazer |
|------|-------------|
| **Tabela `app_access`** | O `appName` para o JapStation é **`japstation`**. Não é necessário novo modelo — usar a mesma tabela. |
| **GET `/api/permissions/user/:userId/apps`** | Incluir no objeto de retorno `japstation: accessMap.has('japstation')`. Admin deve ter `japstation: true` se desejado. |
| **POST `/api/permissions/batch`** | Aceitar `apps.japstation` e fazer upsert em `AppAccess` com `appName: 'japstation'`. |
| **GET `/api/permissions/user/:userId/details`** | Incluir `japstation` no objeto `apps` retornado. |

Assim, no **Sistema Admin** (aba de permissões por usuário) deve existir um checkbox "JapStation". Quem tiver esse app marcado verá o card no seletor de apps e poderá abrir o front do JapStation (ex.: `/japstation/`).

### 2.2 Autenticação

- O front do JapStation (Vite/React) roda em outra origem (ex.: porta 5179 ou path `/japstation/` atrás do proxy).
- O auth-app envia token e user via query `?auth=<base64>` ao redirecionar para o JapStation, como já faz para JAPLog e JAPFinance.
- Todas as rotas da API do JapStation devem usar o **mesmo** `authenticateToken` (JWT) do backend existente. Não é necessário novo login.

### 2.3 Proxy e URL

- No **proxy** (`proxy-server.js`): adicionar rota `/japstation` → app na porta **5179** (ou a porta escolhida).
- No **auth-app** (AppSelector): ao clicar no card "JapStation", redirecionar para `/japstation/` (modo unificado) ou `http://localhost:5179/japstation` (modo direto).

Nenhuma alteração no backend é necessária para o proxy; apenas no front e nos scripts de start.

### 2.4 Permissões no backend (implementação real — `japstationAuth.ts`)

Toda rota em `backend/src/routes/japstation/*.routes.ts` usa, na ordem:

1. **`authenticateToken`** — JWT padrão do JAPHub; popula `req.user` (`id`, `email`, `role`, …).
2. **`requireJapStationAccess`** — decide se o usuário pode **usar qualquer** endpoint `/api/japstation/*` (exceto rotas públicas declaradas antes do `router.use`, hoje só `GET /reports/share/:token`).

#### 2.4.1 Quem passa em `requireJapStationAccess`?

| Condição | Comportamento |
|----------|----------------|
| Sem `req.user.id` | **401** — `Usuário não autenticado` |
| `isJapStationElevatedRole(req.user.role)` | **Passa** — não consulta `app_access` |
| Caso contrário | Busca `AppAccess` com `userId` + `appName: 'japstation'` e `hasAccess: true` |
| Sem registro ou `hasAccess` falso | **403** — `Acesso negado ao módulo JapStation` |

**`isJapStationElevatedRole(role)`** (case-insensitive, trim): retorna `true` se `role` for **`admin`** ou **`head`**.

Ou seja: **admin** e **head** da plataforma entram no JapStation **sempre**, desde que o JWT seja válido. Demais usuários **precisam** da linha em `app_access` com `japstation` liberado (configurável pelo Sistema Admin / batch de permissões — ver §2.1).

#### 2.4.2 Quem passa em `requireJapStationElevated`?

Usado hoje em **`DELETE /api/japstation/projects/:id`** (exclusão física do projeto no Prisma).

| Condição | Comportamento |
|----------|----------------|
| Sem usuário | **401** |
| Não é `admin` nem `head` | **403** — `Apenas administradores ou heads podem executar esta ação` |
| `admin` ou `head` | **Passa** |

**Alias:** `requireJapStationAdmin` é o **mesmo** middleware (mantido para imports antigos; o nome é enganoso — **head também pode**).

#### 2.4.3 Listagem de projetos e “ver tudo” (`projects.routes.ts`)

No **`GET /api/japstation/projects`**, a variável **`seesAllProjects`** usa **`isJapStationElevatedRole(req.user.role)`** (igual ao conjunto admin/head).

- Se **não** for elevado: só entram projetos em que o usuário é **PM** (`pmId`) ou **membro** (`jap_project_members`), com exceções por filtro (`favoritos`, `arquivo`, etc.).
- Se for **elevado**: vê **todos** os projetos raiz que passarem pelos filtros de query (sem esse recorte por membro).

#### 2.4.4 Lacuna importante: outras rotas ainda usam só `role === 'admin'`

Em **`tasks.routes.ts`**, **`team.routes.ts`**, **`dashboard.routes.ts`**, **`reports.routes.ts`** o código compara **`req.user.role === 'admin'`** para decidir se o usuário vê **todos** os IDs de projeto / tarefas.

**Consequência:** um usuário com **`role: 'head'`** (elevado no `japstationAuth`):

- **Vê** todos os projetos na listagem `GET /projects`.
- **Não** é tratado como “supervisor global” em `GET /tasks`, `GET /team`, `GET /dashboard`, `GET /reports/executive`, etc., **a menos que** também seja membro/PM dos projetos — **comportamento assimétrico**.

**Ação recomendada para o próximo PR:** trocar essas checagens para **`isJapStationElevatedRole(req.user.role)`** (importar de `japstationAuth.ts`) onde o produto quiser **paridade** com a listagem de projetos.

#### 2.4.5 O que o backend **não** valida hoje (confia no front ou falta implementar)

- **PATCH projeto**, **POST módulo**, **membros**, **arquivar**: não há middleware fino por `JapMemberRole`; qualquer usuário com `requireJapStationAccess` pode chamar a API. A **regra de produto** (só membro cria módulo; só PM/admin edita pai) está parcialmente no **POST projeto** (módulo exige membro do pai) e no **front** (`ProjetoDetalhe`, `ModalEditarProjeto`).
- **Evolutivo:** validar no backend por rota (membro do projeto, `JapMemberRole`, etc.) para ambiente multi-cliente.

#### 2.4.6 Front vs backend (resumo)

| Tema | Backend (JWT `User.role`) | Front (heurísticas nome/e-mail) |
|------|---------------------------|-----------------------------------|
| Excluir projeto | `admin` **ou** `head` | `isJapStationElevatedUser` em `japstation-app/src/utils/japstationRoles.ts` |
| Criar macro / matriz mock | — | Listas e `role` em `Projetos.tsx`, `ConfigPermissoesPage`, etc. |
| “Admin” na tela do projeto | — | `isUserAdmin` com nomes fixos (`helena`, `maira`, …) + `role === 'admin'` — **não** inclui `head` por nome; use **`role`** do token para alinhar com API |

**Produção / Supabase:** pode-se acrescentar claims ou tabela `user_japstation_profile`; até lá, **`User.role`** em `head` ou **`app_access`** são a fonte de verdade operacional no backend.

### 2.5 Perfis organizacionais (Configurações → Membros / Permissões)

Definidos no front em `mockConfiguracoes.ts` (protótipo; **espelho desejado no banco**):

| Chave (`MemberRoleKey`) | Nome exibido | Uso |
|-------------------------|--------------|-----|
| `HEAD` | Head | Permissões máximas do módulo (junto com admin plataforma). |
| `DIRETORA` | Diretora | Criar projetos, visualizar tudo, etc. (ver matriz de permissões). |
| `DESENVOLVEDOR` | Desenvolvedor | Editar em projetos designados + leitura. |
| `ESTAGIARIO` | Estagiário | Base vazia no mock — ajustar no admin. |
| `SUPORTE` | Suporte | Idem. |
| `VISUALIZADOR` | Visualizador | Somente leitura. |

**Chaves de permissão** (`PermissionKey`) por perfil (editáveis na tela Permissões — mock):

| ID | Label (resumo) |
|----|----------------|
| `gerencia_plataforma` | Gerenciar totalmente a plataforma (configurações, acessos full) |
| `configuracoes` | Acessar configurações |
| `criar_projetos` | Criar projetos |
| `visualizar_tudo` | Visualizar tudo |
| `editar_projeto_designado` | Editar itens em projetos designados |
| `excluir_itens` | Excluir itens (tarefas, notas, arquivos, etc.) |
| `somente_leitura` | Somente leitura |

**Matriz inicial mock** (`MOCK_ROLES` em `japstation-app/src/data/mockConfiguracoes.ts`): **Head** tem todas as chaves acima (incluindo `excluir_itens`); **Diretora** — `criar_projetos`, `visualizar_tudo`, `somente_leitura`; **Desenvolvedor** — `editar_projeto_designado`, `somente_leitura`; **Visualizador** — só `somente_leitura`; **Estagiário** / **Suporte** — lista vazia até configurar na UI.

**Supabase sugerido:** tabelas `japstation_roles` (id, key, name), `japstation_permissions` (id, key, label), `japstation_role_permissions` (role_id, permission_id), e `user_japstation_profile` (user_id, role_id, active).

#### 2.5.1 Slugs em `User.role` ao conceder acesso ao JapStation (matriz ↔ API)

Ao convidar alguém em **Configurações → Membros**, o `POST /api/japstation/team/access` grava **`users.role`** com um destes valores (minúsculas), alinhados às chaves **`MemberRoleKey`** da matriz em `mockConfiguracoes.ts`:

| `MemberRoleKey` | Valor em `users.role` |
|-----------------|------------------------|
| `HEAD` | `head` |
| `DIRETORA` | `diretora` |
| `DESENVOLVEDOR` | `desenvolvedor` |
| `ESTAGIARIO` | `estagiario` |
| `SUPORTE` | `suporte` |
| `VISUALIZADOR` | `visualizador` |

**Não** há perfil “Gerente” nesta matriz organizacional (diferente de **`JapMemberRole.GERENTE`** no **projeto** — §2.6).

**Código:** mapeamento `MEMBER_KEY_TO_USER_ROLE_SLUG` e opções do select em `japstation-app/src/data/mockConfiguracoes.ts`; allowlist do POST em `backend/src/routes/japstation/japstationUserRoles.ts` (`JAPSTATION_GRANTABLE_USER_ROLES`). Apenas **`admin`** da plataforma pode atribuir **`head`** a outro utilizador; **head** pode conceder os demais slugs.

### 2.6 Papéis **dentro do projeto** (`jap_project_members`)

Enum Prisma **`JapMemberRole`**: `ADMIN` | `GERENTE` | `MEMBRO` | `VISUALIZADOR`.

- **Projeto pai** (`projetoPaiId` nulo): edição forte (status, saúde, dados gerais) — **admin plataforma ou gerente de projeto** (regra de produto; front usa `isUserAdmin` / `isUserGerente`).
- **Módulo** (`projetoPaiId` preenchido): **qualquer membro** do projeto pode editar (incl. status/saúde do módulo).

Campo **`atribuicao`** (TEXT): responsabilidades (lista fixa — ver secção 3.3.1 do manual; valores em `RESPONSABILIDADE_OPCOES` no front).

### 2.7 Projetos macro (hierarquia de produto)

Implementado no **front**; **campos a adicionar no Prisma/Supabase** quando for persistir:

- `eh_projeto_macro` (boolean): agrupador (ex.: JapHub).
- `projeto_macro_id` (UUID, FK opcional para `jap_projects.id`): projeto de linha vinculado ao macro.
- **Listagem:** aba “Todos” = só projetos **pai** que **não** são macro; aba “Macros” = só `eh_projeto_macro`; dentro do macro = projetos com `projeto_macro_id = macro` e sem `projetoPaiId`.

**Regra:** criar **projeto macro** só Head/admin/gerência (não dev comum).

### 2.8 Tela **Configurações** no front (rotas, quem acessa, API vs mock)

Implementado em `japstation-app` (React). **Persistido no backend:** convites ao módulo (**`AppAccess`** + **`User.role`**) via **`/api/japstation/team/access*`** (detalhe em **§2.8.3** e tabela **§4.0**). **Matriz Permissões**, **campos customizados** e **integrações** seguem em grande parte **mock** / estado local até existir `/api/japstation/config/*`.

#### 2.8.1 Rotas (relativas a `/configuracoes`)

| Caminho | Componente | Quem acessa |
|---------|------------|-------------|
| `''` (índice) | `ConfiguracoesHome` | Qualquer utilizador com acesso ao app JapStation |
| `membros` | `ConfigMembrosPage` | **Gate:** `Navigate` para `/configuracoes` se **não** for **`isJapStationElevatedUser`** (`admin` ou `head` no JWT — `japstation-app/src/utils/japstationRoles.ts`), alinhado ao backend (`requireJapStationElevated` nas rotas de escrita de acesso) |
| `permissoes` | `ConfigPermissoesPage` | **Todos** podem **ver** a matriz; **edição** só com `useCanEditPermissoes()` |
| `campos` | `ConfigCamposPage` | **Gate:** `useIsAdminOrGerente()` (heurística UI — admin/gerente/head/nome) |
| `integracoes` | `ConfigIntegracoesPage` | Sem gate extra |
| `perfil` | `ConfigPerfilPage` | Sem gate extra |

Arquivo de rotas: `ConfiguracoesPage.tsx` (`<Routes>` interno).

#### 2.8.2 Home de configurações — faixas de cards

- **Membros (acesso ao módulo JapStation):** card **`JAPSTATION_MEMBROS_SECTION`** — só se **`isJapStationElevatedUser(user)`** (mesmo critério do backend para conceder/revogar acesso).
- **Permissões** e **Campos customizados:** `useIsAdminOrGerente()` (lista `ADMIN_SECTIONS`).

**Sua conta** (`USER_SECTIONS`): **Meu perfil**, **Integrações** — visíveis a quem tem sessão no app.

**Critério `useIsAdminOrGerente`:** e-mail/nome/`role` heurísticos (inclui `GERENTE`, `HEAD`, etc.) — **não** é o mesmo que “elevado JapStation” para o card Membros.

#### 2.8.3 Página **Membros** — **API real** (`team/access`)

Arquivo: `ConfigMembrosPage.tsx`.

- **Lista:** `GET /api/japstation/team/access` — utilizadores com registo `app_access` para `appName: 'japstation'` (colunas espelham `User` + `hasAccess`).
- **Candidatos a convite:** `GET /api/japstation/team/access/candidates` (**só** `requireJapStationElevated` / admin ou head) — utilizadores **ativos** que **não** têm `hasAccess: true` em `japstation`.
- **Conceder acesso:** `POST /api/japstation/team/access` — body `{ userId: string, role?: string }` ou `{ email, role? }`; `role` deve ser um dos slugs em **§2.5.1** / `japstationUserRoles.ts`. Cria/atualiza `AppAccess` e atualiza `User.role` (exceto se o alvo já for `admin` — papel preservado).
- **Conflito:** `409` se já existir acesso ativo ao JapStation.
- **Ativar/desativar / revogar:** `PATCH /api/japstation/team/access/:userId` (`hasAccess`), `DELETE ...` (remove linha) — middleware **`requireJapStationElevated`**.

#### 2.8.4 Página **Permissões** — matriz mock (edição restrita)

Arquivo: `ConfigPermissoesPage.tsx`.

- **`useCanEditPermissoes()`:** e-mail em `HEAD_EMAILS` (`maira.dpi@japura.com.br`, `admin@japura.com.br`) **ou** `role` `HEAD` / `ADMIN`.
- Dados: `MOCK_ROLES`, `PERMISSION_OPTIONS` — estado local; “Salvar” = toast (sem API).

**Nota QA:** um **gerente** pode ver o card Permissões na home (`useIsAdminOrGerente`) mas **não** editar a matriz sem ser HEAD/ADMIN — comportamento intencional até unificar gates.

#### 2.8.5 Página **Campos customizados** (mock + `ConfigContext`)

- Tipos: `text`, `number`, `date`, `select`, `checkbox`.
- **`CustomFieldScope`:** `um_projeto` | `varios` | `todos` + `projectIds` quando aplicável.
- **`canView` / `canEdit`:** listas de `MemberRoleKey` por campo (HEAD, DIRETORA, DESENVOLVEDOR, …).
- Seeds de exemplo: `MOCK_CUSTOM_FIELDS` no mesmo arquivo de mock.

#### 2.8.6 **Integrações** e **Meu perfil** (mock)

- **Integrações:** `MOCK_INTEGRATIONS` — Slack, Google Calendar, Google Drive (`enabled` por linha); toggles locais.
- **Perfil:** apelido, aniversário, data início empresa, mensagem de status — mock por `user.id` em `ConfigPerfilPage` / popover da home.

#### 2.8.7 Log de atividades (config)

`MOCK_ACTIVITY_LOG` descreve eventos de exemplo (`entityType`: `campo` | `membro` | `projeto` | `tarefa` | `permissao` | `integracao`). Uso em protótipos; sem tabela Prisma dedicada “config audit” no JapStation ainda.

#### 2.8.8 Evolutivo backend (checklist)

Quando existir persistência:

1. Expor CRUD seguro em `/api/japstation/config/...` com `requireJapStationAccess` e, para alterações globais de governança, **`requireJapStationElevated`** ou política explícita (head + admin).
2. **Não confundir:** matriz **Permissões** (mock) e **`jap_project_members`** (por projeto) com **`AppAccess` + convite em `/team/access`** (quem entra no app JapStation) e com **`User.role`** ao atribuir perfil organizacional no convite.
3. Replicar no servidor as regras hoje só no front (`HEAD_EMAILS`, matriz `PermissionKey`) para que o cliente não seja a única barreira.

---

## 3. Entidades e modelo de dados (Prisma)

Os modelos **`JapProject`**, **`JapTask`**, **`JapMilestone`**, **`JapNote`**, **`JapComment`**, etc. **já estão** em `backend/prisma/schema.prisma` (tabelas `jap_*`). Use esta secção como referência do **estado atual** e do que ainda é **só produto/UI** (arquivos, papéis-template, macros no `JapProject`, perfil `JapStationMember`). Relacionamentos com `User` usam o modelo `User` existente.

### 3.0 Diagrama de relações (`jap_*`), cascatas e dados de teste

**Núcleo:** `JapProject` é o aggregate root. Quase tudo “pendura” do projeto ou de tarefas do projeto. **`pmId`** é obrigatório e aponta para **`User`** (PM do projeto).

```mermaid
erDiagram
  User ||--o{ JapProject : "pmId (PM)"
  User ||--o{ JapProjectMember : "membro"
  JapProject ||--o{ JapProjectMember : "membros"
  JapProject ||--o{ JapMilestone : "marcos"
  JapProject ||--o{ JapTask : "tarefas"
  JapProject ||--o{ JapNote : "notas"
  JapProject ||--o{ JapComment : "comentários (projeto)"
  JapProject ||--o{ JapProjectUserPref : "prefs"
  JapMilestone ||--o{ JapTask : "milestone opcional"
  JapTask ||--o{ JapTask : "subtarefas (taskPai)"
  JapTask ||--o{ JapTaskDependency : "depende de"
  JapTask ||--o{ JapTaskCollaborator : "colaboradores"
  JapTask ||--o{ JapTimeEntry : "tempo"
  JapTask ||--o{ JapComment : "comentários (tarefa)"
  User ||--o{ JapTask : "responsável / revisadoPor"
  User ||--o{ JapActivityLog : "autor"
  User ||--o{ JapNotification : "destinatário"
  JapProject ||--o{ JapActivityLog : "contexto opcional"
  JapProject ||--o{ JapNotification : "contexto opcional"
  JapProject ||--o{ JapProject : "módulos (projetoPai)"
```

**Comportamento ao apagar / cascata (resumo):**

| Origem | Alvo | Comportamento no schema |
|--------|------|-------------------------|
| Apagar **`User`** | `JapProject` onde é PM | **Bloqueado** enquanto for PM (`Restrict` implícito — não há `onDelete` no lado do projeto). Na prática: troca o PM ou apaga projetos antes. |
| Apagar **`JapProject`** | Marcos, membros, prefs, tarefas (e filhos), notas, comentários ligados ao projeto | **`Cascade`** — some em cadeia. |
| Apagar **`JapTask`** | Dependências, colaboradores, time entries, comentários da tarefa | **`Cascade`**. |
| Apagar **`JapProject`** | `JapActivityLog` / `JapNotification` com `projetoId` | **Sem `onDelete: Cascade`** no Prisma — ao remover projeto, limpar antes logs/notificações desse projeto **ou** o Postgres pode impedir o delete. O seed de demo remove logs e notificações antes de apagar projetos `JAP-DEMO-*`. |
| **`JapShareLink`** | — | **Sem FK** para projeto/tarefa; `refId` é texto (integridade só na aplicação). |

**Enums usados no seed e na API:** `JapProjectStatus`, `JapProjectSaude`, `JapMilestoneStatus`, `JapTaskStatus`, `JapPrioridade`, `JapVisibilidade`, `JapMemberRole`, `JapNoteVisibilidade` — valores exatos em `schema.prisma` (não usar strings arbitrárias na gravação).

**Popular tabelas de teste (demo):**

1. Na pasta **`backend`**, com **`DATABASE_URL`** e de preferência **`DIRECT_URL`** (conexão direta ao Postgres no Supabase — o mesmo padrão do `prisma/seed.ts`, para evitar falha com pooler em scripts).
2. Seed base (cria `admin@japura.com.br`, `teste@japura.com.br`, etc.):  
   `npm run db:seed`
3. Seed JapStation (projetos `JAP-DEMO-01` … `03`, marcos, tarefas, feed, notificações, `app_access` para `japstation`):  
   `npm run db:seed:japstation`

O script **`prisma/seed-japstation.ts`** é **reexecutável**: antes de inserir, remove projetos cujo `codigo_interno` começa por **`JAP-DEMO-`**, juntamente com logs e notificações ligados a esses IDs (para não violar FK). Login sugerido após seed: **admin@japura.com.br** / **admin123** (ver mensagem final do script).

**Utilizador de teste DPI (convite JapStation):** **`maira.dpi@japura.com.br`** / **`maira123`** — criado no `seed.ts` com `app_access` a **`frontend`** e **`dashboard`** apenas (**sem** `japstation`), para validar concessão de acesso em **Configurações → Membros** (elevado) ou no Sistema Admin.

### 3.1 User (estender ou usar tabela separada de "perfil JapStation")

O documento de produto fala em **especialidade principal**, **especialidades secundárias** e **ocupação baseada em tarefas, projetos e complexidade** por membro. Duas opções:

- **Opção A:** Adicionar colunas na tabela `User` (ou em uma tabela `UserProfile` já existente), por exemplo:  
  `japstation_specialty_main`, `japstation_specialties_secondary` (JSON array), `japstation_apelido`, `japstation_data_aniversario`, `japstation_data_inicio_empresa`, `japstation_status`.
- **Opção B:** Criar modelo `JapStationMember` com `userId`, `specialtyMain`, `specialtiesSecondary` (JSON), `apelido`, `dataAniversario`, `dataInicioEmpresa`, `status`, `role` (admin | manager | member | viewer), `active` (boolean).

**Recomendação: Opção B** para não poluir o `User` global e permitir que o mesmo usuário tenha um perfil específico no JapStation.

**Nota importante:** O sistema de ocupação foi alterado de **horas semanais** para **baseado em quantidade de tarefas, projetos e nível de complexidade**. Não há mais campo de capacidade em horas.

### 3.2 Project (`JapProject`)

**Fonte de verdade:** `backend/prisma/schema.prisma` → `model JapProject` → tabela **`jap_projects`**.

- **Tipos fortes:** `status` → `JapProjectStatus`, `saude` → `JapProjectSaude`, `prioridade` → `JapPrioridade`, `visibilidade` → `JapVisibilidade` (não são strings livres na API persistida).
- **Campos usados pelo front/API (resumo):** `codigoInterno`, `nome`, `descricaoCurta` / `descricaoCompleta`, `status`, `saude`, `prioridade`, `visibilidade`, datas (`dataInicio`, `dataTerminoPlanejada`, `prazoHard`), `categoria`, `tags`, `setores`, `complexidade`, `ferramentas`, `stakeholders`, orçamentos, `objetivo`, `criteriosSucesso`, `riscos`, `clienteInterno`, `camposCustomizados` (JSON), `templateOrigemId`, `corCard`, **`projetoPaiId`** (módulo quando preenchido), `repositoriosGithub` (JSON), **`pmId`** (User), timestamps.
- **Removido do modelo:** campo **OKR** (`okr_vinculado` / `okrVinculado`) — ver migração `20250320140000_remove_okr_vinculado`.
- **Macros (produto — front já implementado; DB pendente):** `ehProjetoMacro` (boolean), `projetoMacroId` (FK opcional para outro `JapProject`). Ver §2.7. Até migrar, o JapStation pode usar mock/localStorage.

**Notas importantes:**
- **Módulos (subprojetos):** `projetoPaiId` preenchido = módulo. GET `/api/japstation/projects` em geral retorna raízes (`projetoPaiId` nulo); módulos na tela do pai.
- **Permissões de edição (regra de produto):** módulos — qualquer membro; projeto pai — admin plataforma ou **gerente** no projeto (ver §2.4 e §6).
- **Repositórios GitHub:** JSON array `{ url, descricao? }`.

### 3.3 Membro do projeto (`JapProjectMember`)

```prisma
model JapProjectMember {
  projetoId   String        @map("projeto_id")
  userId      String        @map("user_id")
  role        JapMemberRole @default(MEMBRO)
  atribuicao  String?       @map("atribuicao")

  projeto     JapProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  user        User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([projetoId, userId])
  @@map("jap_project_members")
}
```

**Nota:** Tabela real **`jap_project_members`**. `atribuicao` (TEXT): valores da lista §3.3.1; múltiplas separadas por vírgula. POST/PATCH `/api/japstation/projects/:id/members`.

#### 3.3.1 Atribuição do membro no projeto (`atribuicao`)

Define **quem faz o quê** no projeto. Valores permitidos (lista fixa — usar no dropdown e na validação da API):

| Valor |
|-------|
| Estratégia e Descoberta |
| Produto |
| UX e Design |
| Arquitetura e Planejamento Técnico |
| Desenvolvimento - Backend |
| Desenvolvimento - Frontend |
| Automações e Integrações |
| Qualidade e Testes |
| Implantação |
| Operação e Evolução |
| Executive Sponsor |
| Product Owner |
| Project Lead |

- **Campo no banco:** `jap_project_members.atribuicao` (TEXT, opcional). Pode armazenar **múltiplas responsabilidades** para a mesma pessoa, separadas por vírgula e espaço (ex.: `"Desenvolvimento - Backend, UX e Design"`). Várias pessoas podem ter a mesma responsabilidade (sem restrição de unicidade).
- **Front-end:** mesma lista em `RESPONSABILIDADE_OPCOES` (ModalNovoProjeto / configurações do projeto). O usuário escolhe uma ou mais responsabilidades por pessoa via checkboxes; ao enviar para a API, o front faz `array.join(', ')`. Ao integrar com o backend, manter essa lista como única fonte de verdade (ex.: tabela de domínio ou constante compartilhada).

### 3.4 Milestone (`JapMilestone`)

Tabela **`jap_milestones`**. `status` → enum **`JapMilestoneStatus`**. Existe `paraleloComId` (UUID opcional); **ainda não há** relação Prisma explícita `paraleloCom` no schema — pode ser evolução futura.

```prisma
model JapMilestone {
  id            String   @id @default(uuid())
  nome          String
  projetoId     String   @map("projeto_id")
  ordem         Int
  paraleloComId String?  @map("paralelo_com_id")
  dataInicio    DateTime? @map("data_inicio")
  dataFim       DateTime? @map("data_fim")
  status        JapMilestoneStatus @default(BLOQUEADO)
  criadoEm      DateTime @default(now()) @map("criado_em")
  atualizadoEm  DateTime @updatedAt @map("atualizado_em")
  projeto       JapProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  tarefas       JapTask[]

  @@map("jap_milestones")
}
```

### 3.5 Tarefa (`JapTask`), dependências e colaboradores

`status` → **`JapTaskStatus`**; `prioridade` → **`JapPrioridade`**. Subtarefas: relação **`Subtarefas`** em `taskPai` / `subtarefas`.

**Dependências:** modelo composto **`JapTaskDependency`**: chave primária `@@id([taskId, dependeDeId])`. A tarefa que **depende** usa relação **`TaskDependente`**; a tarefa **bloqueante** usa **`TaskBloqueante`**.

```prisma
model JapTaskDependency {
  taskId      String  @map("task_id")
  dependeDeId String @map("depende_de_id")
  task       JapTask @relation("TaskDependente", fields: [taskId], references: [id], onDelete: Cascade)
  dependeDe  JapTask @relation("TaskBloqueante", fields: [dependeDeId], references: [id], onDelete: Cascade)

  @@id([taskId, dependeDeId])
  @@map("jap_task_dependencies")
}

model JapTaskCollaborator {
  taskId String @map("task_id")
  userId String @map("user_id")
  task   JapTask @relation(fields: [taskId], references: [id], onDelete: Cascade)
  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([taskId, userId])
  @@map("jap_task_collaborators")
}
```

### 3.6 Comentários (`JapComment`)

**Não existe** modelo `JapTaskNote` / `jap_task_notes`. Comentários em **projeto** e/ou **tarefa** (e respostas via `parentId`) ficam em **`jap_comments`**.

```prisma
model JapComment {
  id         String   @id @default(uuid())
  conteudo   String
  autorId    String   @map("autor_id")
  projetoId  String?  @map("projeto_id")
  taskId     String?  @map("task_id")
  parentId   String?  @map("parent_id")
  criadoEm   DateTime @default(now()) @map("criado_em")
  projeto    JapProject? @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  task       JapTask?    @relation(fields: [taskId], references: [id], onDelete: Cascade)
  autor      User        @relation("JapCommentAuthor", fields: [autorId], references: [id], onDelete: Cascade)
  parent     JapComment? @relation("Replies", fields: [parentId], references: [id])
  replies    JapComment[] @relation("Replies")

  @@map("jap_comments")
}
```

### 3.7 Notas do projeto (`JapNote`)

Tabela **`jap_notes`**. `visibilidade` → enum **`JapNoteVisibilidade`**. Campos como **título, relevância, pinned** do documento de produto **não estão** no Prisma atual — podem ser extensão futura ou derivados da UI/`conteudo`.

```prisma
model JapNote {
  id           String   @id @default(uuid())
  conteudo     String
  autorId      String   @map("autor_id")
  projetoId    String   @map("projeto_id")
  visibilidade JapNoteVisibilidade @default(TODOS)
  criadoEm     DateTime @default(now()) @map("criado_em")
  atualizadoEm DateTime @updatedAt @map("atualizado_em")
  projeto      JapProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  autor        User       @relation("JapNoteAuthor", fields: [autorId], references: [id], onDelete: Cascade)

  @@map("jap_notes")
}
```

### 3.8 Arquivos e pastas

A UI tem aba **Arquivos**; **não há** modelo `JapFile` / tabela `jap_files` no `schema.prisma` atual. Implementação = **pendente** (migration + API).

**Regras de produto (quando existir tabela):** upload, pastas, drag-and-drop, validação de ciclo em hierarquia de pastas.

### 3.9 Papéis do projeto (templates na UI)

A aba **Papéis** no front descreve templates de responsabilidade no projeto. **Não há** modelo `JapRole` / `jap_roles` no Prisma atual. Atribuição real de pessoas no projeto continua em **`JapProjectMember.atribuicao`** (§3.3.1).

### 3.10 TimeEntry (`JapTimeEntry`)

```prisma
model JapTimeEntry {
  id                 String   @id @default(uuid())
  taskId             String   @map("task_id")
  userId             String   @map("user_id")
  inicio             DateTime
  fim                DateTime?
  duracaoMinutos     Int?     @map("duracao_minutos")
  lancadoManualmente Boolean  @default(false) @map("lancado_manualmente")
  task               JapTask  @relation(fields: [taskId], references: [id], onDelete: Cascade)
  user               User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("jap_time_entries")
}
```

### 3.11 ActivityLog (`JapActivityLog`)

Colunas reais: `autorId`, `tipoAcao`, **`refTipo`** (`@map("ref_tipo")`), **`refId`**, `valorAnterior`, `valorNovo`, `projetoId` opcional, `criadoEm`. **Não há** campo `metadata` no schema atual.

**Filtro por aba (convenção em `refTipo`):** alinhar com o front — ex.: `project`, `milestone`, `task`, `note`, `file`, `member`, `role`, **`custom_field`** (aba Campos customizados). Aba **Log** = sem filtro.

### 3.12 Notificação e link público

```prisma
model JapNotification {
  id             String   @id @default(uuid())
  userId         String   @map("user_id")
  tipo           String
  conteudo       String
  referenciaId   String?  @map("referencia_id")
  referenciaTipo String?  @map("referencia_tipo")
  lida           Boolean  @default(false)
  projetoId      String?  @map("projeto_id")
  criadoEm       DateTime @default(now()) @map("criado_em")
  projeto        JapProject? @relation(fields: [projetoId], references: [id])
  user           User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("jap_notifications")
}

model JapShareLink {
  id        String   @id @default(uuid())
  token     String   @unique
  tipo      String
  refId     String   @map("ref_id")
  expiresAt DateTime @map("expires_at")
  criadoEm  DateTime @default(now()) @map("criado_em")

  @@map("jap_share_links")
}
```

Usado entre outros por **`POST /api/japstation/reports/share-link`** (relatório somente leitura).

### 3.13 Preferências por projeto (`JapProjectUserPref`)

Favorito / pinned por usuário e projeto (ver **`PATCH /api/japstation/projects/:id/prefs`** no backend).

```prisma
model JapProjectUserPref {
  userId    String   @map("user_id")
  projetoId String   @map("projeto_id")
  favorito  Boolean  @default(false)
  pinned    Boolean  @default(false)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  projeto   JapProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)

  @@id([userId, projetoId])
  @@map("jap_project_user_prefs")
}
```

### 3.14 Relações `User` (como está no schema)

Trecho real em `User` (nomes dos campos no Prisma):

```prisma
  japProjectsAsPm       JapProject[]         @relation("JapProjectPM")
  japProjectMembers     JapProjectMember[]
  japProjectUserPrefs   JapProjectUserPref[]
  japTaskCollaborators  JapTaskCollaborator[]
  japComments           JapComment[]         @relation("JapCommentAuthor")
  japNotes              JapNote[]            @relation("JapNoteAuthor")
  japTimeEntries        JapTimeEntry[]
  japActivityLogs       JapActivityLog[]
  japNotifications      JapNotification[]
  japTasksResponsavel   JapTask[]            @relation("JapTaskResponsavel")
  japTasksRevisadoPor   JapTask[]            @relation("JapTaskRevisadoPor")
```

### 3.15 Perfil opcional do módulo (`JapStationMember`) — futuro

Modelo **ainda não** existe. Mantém-se a recomendação da §3.1 (Opção B) para `apelido`, aniversário, `active`, etc., em **`jap_station_members`** quando for migrado.

**Regras de negócio (alvo):**
- **`active`:** desativar sem apagar usuário.
- **Perfil pessoal:** o próprio usuário edita dados permitidos.
- **Membros do projeto** (API `/api/japstation/projects/:id/members`): regras por **`JapMemberRole`** e política de admin/gerente (§6); **membros “globais”** do módulo seguem matriz Head/admin quando houver rotas `/api/japstation/config/*`.

### 3.16 Treinamentos (blocos e participantes) — a criar no Prisma

A UI **Treinamentos** (JapStation) permite criar **blocos de treinamento**, indicar **quem ministra ou ministrou** (`ministranteNome`), convidar **usuários** (qualquer pessoa cadastrada no JAPHub — ver §4.15 e §5.12), registrar **presença**, **lojas**, **grupos** e **link de gravação**, e separar visualmente **próximos** vs **realizados/passados**. **Ainda não há** tabela no `schema.prisma`; sugestão de modelo:

```prisma
enum JapTrainingBlockStatus {
  AGENDADO
  REALIZADO
  CANCELADO
}

model JapTrainingBlock {
  id                String   @id @default(uuid())
  titulo            String
  descricao         String   @default("")
  ministranteNome   String   @default("") @map("ministrante_nome") // facilitador: agendado = quem ministra; realizado = quem ministrou
  dataInicio        DateTime @map("data_inicio") // dia do treinamento (hora fixa ou só data conforme produto)
  dataFim           DateTime? @map("data_fim")
  linkGravacao      String   @default("") @map("link_gravacao")
  gruposConvidados  Json     @default("[]") @map("grupos_convidados") // array de strings
  lojas             Json     @default("[]") // array de strings (ou FKs futuras)
  status            JapTrainingBlockStatus @default(AGENDADO)
  criadoPorId       String   @map("criado_por_id")
  criadoEm          DateTime @default(now()) @map("criado_em")
  atualizadoEm      DateTime @updatedAt @map("atualizado_em")

  criadoPor         User     @relation(fields: [criadoPorId], references: [id], onDelete: Restrict)
  participantes     JapTrainingParticipant[]

  @@map("jap_training_blocks")
}

model JapTrainingParticipant {
  blocoId   String  @map("bloco_id")
  userId    String  @map("user_id")
  presente  Boolean? // null = não marcado; true/false = presença lançada
  convidadoEm DateTime @default(now()) @map("convidado_em")

  bloco     JapTrainingBlock @relation(fields: [blocoId], references: [id], onDelete: Cascade)
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([blocoId, userId])
  @@map("jap_training_participants")
}
```

**No modelo `User`:** adicionar relação `japTrainingParticipants JapTrainingParticipant[]` (e opcionalmente `japTrainingBlocksCreated` se usar `criadoPor`).

**Front hoje:** lista de participantes mock + `localStorage`; substituir por estas rotas quando existirem.

### 3.17 Base de Conhecimento / Materiais (`JapKnowledgeMaterial`) — a criar no Prisma

A seção **Materiais** (integrada ao módulo Treinamentos no front, rota `/treinamentos/conhecimento`) permite cadastrar e categorizar materiais de referência: guias, gravações de sessões, PDFs e links úteis. Cada material tem tags para organização e busca.

```prisma
enum JapKnowledgeCategory {
  GUIA
  GRAVACAO
  PDF
  LINK
}

model JapKnowledgeMaterial {
  id           String   @id @default(uuid())
  categoria    JapKnowledgeCategory
  titulo       String
  resumo       String   @default("")
  url          String
  tags         Json     @default("[]") // array de strings
  criadoPorId  String   @map("criado_por_id")
  criadoEm     DateTime @default(now()) @map("criado_em")
  atualizadoEm DateTime @updatedAt @map("atualizado_em")

  criadoPor    User     @relation(fields: [criadoPorId], references: [id], onDelete: Restrict)

  @@map("jap_knowledge_materials")
}
```

**Categorias e uso no front:**

| Categoria | Uso | Ícone |
|-----------|-----|-------|
| `GUIA` | Manuais, passo-a-passo, Notion/Confluence/Google Docs | BookMarked |
| `GRAVACAO` | Vídeos de treinamentos, webinars, sessões gravadas (YouTube, Drive) | Video |
| `PDF` | Documentos para download ou visualização | FileText |
| `LINK` | Sites externos, wikis, ferramentas complementares | Link2 |

**Regras:**
- **Visualizador** não cria nem exclui materiais (somente leitura).
- Qualquer outro perfil do JapStation pode criar e excluir materiais.
- No front, a listagem na aba "Todos" agrupa por categoria com seções colapsáveis; nas abas específicas (Guias, Gravações, etc.) exibe todos os itens expandidos.
- Cada material é clicável e abre um modal de visualização com detalhes (título, descrição, data, tags, link de acesso).

---

## 4. Rotas da API

**Prefixo único:** `https://<host>/api/japstation`  
**Padrão:** quase todas as rotas usam `authenticateToken` + `requireJapStationAccess` (ver §2.4).

### 4.0 Inventário do que está implementado (Março 2026)

| Método | Caminho (após `/api/japstation`) | Middleware extra | Notas |
|--------|----------------------------------|------------------|-------|
| GET | `/dashboard` | — | KPIs e feeds; escopo por projetos do usuário ou **só admin** (ver §2.4.4). |
| GET | `/projects` | — | Query: `filter`, `search`. Raízes (`projetoPaiId` null). **Admin/head** veem todos (§2.4.3). |
| POST | `/projects` | — | Cria projeto ou módulo (`projetoPaiId`). Módulo: exige ser membro do pai. |
| GET | `/projects/:id/logs` | — | Activity log (ordem desc, take 200). |
| GET | `/projects/:id` | — | Projeto + `modulos`, `milestones`, `tarefas`, `membros`, `projetoPai`. |
| POST | `/projects/:id/milestones` | — | Criar marco. |
| PATCH | `/projects/:id` | — | Campos permitidos em whitelist no handler (nome, status, saude, pmId, …). |
| DELETE | `/projects/:id` | **`requireJapStationElevated`** | **Só `admin` ou `head`.** Cascade Prisma nos filhos do projeto. |
| POST | `/projects/:id/archive` | — | `status` → `CANCELADO`. |
| PATCH | `/projects/:id/prefs` | — | `favorito` / `pinned` por usuário (`jap_project_user_prefs`). |
| GET | `/projects/:id/members` | — | Membros + contagem de tarefas abertas por pessoa. |
| POST | `/projects/:id/members` | — | Body: `userId`, `role`, `atribuicao`. |
| DELETE | `/projects/:id/members/:userId` | — | Bloqueia se houver tarefas abertas do membro. |
| PATCH | `/milestones/:id` | — | Valida progressão via `rules.service` se mudar `status`. |
| PATCH | `/milestones/:id/reorder` | — | Body: `novaOrdem`. |
| POST | `/milestones/:id/reopen` | — | Reabrir marco. |
| GET | `/tasks` | — | Lista tarefas dos projetos acessíveis; query: `status`, `prioridade`, `search`, `responsavel=me`. **Escopo admin** ≠ head (§2.4.4). |
| POST | `/tasks` | — | Cria tarefa; exige `projetoId`. |
| GET | `/tasks/:id` | — | Detalhe + subtarefas, comentários, etc. |
| PATCH | `/tasks/:id` | — | Atualização geral. |
| PATCH | `/tasks/:id/status` | — | Valida transição de status (`rules.service`). |
| POST | `/tasks/:id/comments` | — | Comentário na tarefa. |
| POST | `/tasks/:id/timer/start` | — | Timer em memória (Map por `userId`). |
| POST | `/tasks/:id/timer/stop` | — | Encerra timer. |
| POST | `/tasks/:id/dependencies` | — | Dependência entre tarefas. |
| DELETE | `/tasks/:id/dependencies/:dependeDeId` | — | Remove dependência. |
| GET | `/team` | — | Membros agregados dos projetos acessíveis. **Escopo admin** ≠ head (§2.4.4). |
| GET | `/team/workload` | — | Carga por período (`period=week|2weeks|month`). |
| GET | `/team/profile` | — | Perfil do utilizador autenticado (JapStation). |
| PATCH | `/team/profile` | — | Atualiza campos permitidos do próprio perfil. |
| GET | `/team/access` | — | Lista utilizadores com `AppAccess` `japstation` (Configurações → Membros). |
| GET | `/team/access/candidates` | **`requireJapStationElevated`** | Candidatos ativos **sem** acesso ao JapStation (modal de convite). |
| POST | `/team/access` | **`requireJapStationElevated`** | Concede acesso: `{ userId, role? }` ou `{ email, role? }`; slugs §2.5.1. |
| PATCH | `/team/access/:userId` | **`requireJapStationElevated`** | Ex.: `{ hasAccess }` — ativar/desativar linha. |
| DELETE | `/team/access/:userId` | **`requireJapStationElevated`** | Remove linha `app_access` JapStation. |
| GET | `/team/:userId/profile` | — | Perfil de outro membro (dentro do escopo de acesso). |
| GET | `/team/:userId/tasks` | — | Tarefas abertas do membro. |
| GET | `/reports/share/:token` | **Pública (sem JWT)** | Primeiro handler em `reports.routes.ts`; lê `jap_share_links`. |
| GET | `/reports/executive` | — | Dashboard executivo autenticado. |
| GET | `/reports/project/:id` | — | Relatório por projeto. |
| GET | `/reports/team` | — | Desempenho do time. |
| POST | `/reports/share-link` | — | Gera token (`JapShareLink`). |
| GET | `/notifications/unread-count` | — | |
| GET | `/notifications` | — | Query: `page`, `tipo`. |
| PATCH | `/notifications/read-all` | — | |
| PATCH | `/notifications/:id/read` | — | |

**Ordem de registro importa em `projects.routes.ts`:** rotas estáticas (`/:id/logs`, `/:id/members`, …) precisam vir **antes** de `GET /:id` para não serem capturadas como `id` genérico (já está assim no código).

---

### 4.1 Projetos (especificação estendida / roadmap)

Além do que já existe na tabela 4.0, o produto pode evoluir para:

| Método | Rota | Status |
|--------|------|--------|
| GET | `/projects/:id/modules` | **Não implementado** — módulos vêm embutidos em `GET /projects/:id`. |
| PUT | `/projects/:id` | Hoje só **PATCH**; PUT pode ser alias futuro. |
| PATCH | `/projects/:id/status` ou `/health` | Hoje campos vêm no **PATCH** geral. |

**Validações desejáveis (roadmap):** restringir PATCH por papel no projeto; hoje parcialmente só no POST de módulo.

### 4.2 Milestones (especificação estendida)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/milestones` | **Não exposto** como rota separada — marcos vêm no `GET /projects/:id`. |
| POST | `/projects/:projectId/milestones` | **Implementado** como `POST /projects/:id/milestones` (tabela 4.0). |
| PUT | `/milestones/:id` | **Não** — use **PATCH** `/milestones/:id`. |
| PATCH | `/milestones/:id/status` | **Não** — status entra no **PATCH** `/milestones/:id`. |
| POST | `/milestones/:id/reopen` | **Implementado** (tabela 4.0). |

### 4.3 Tarefas (roadmap + diferenças do código)

**Já implementado:** ver tabela **§4.0** (`GET/POST /tasks`, `GET/PATCH /tasks/:id`, `PATCH .../status`, comentários, timer, dependências).

| Ideia de produto | Situação no backend |
|------------------|---------------------|
| `GET /projects/:projectId/tasks` | **Não existe** — use `GET /tasks` (filtra pelos projetos do usuário) ou carregue o projeto completo. |
| `POST /projects/:projectId/tasks` | **Não existe** — use `POST /tasks` com `projetoId` no body. |
| `PUT /tasks/:id` | **Não** — use **PATCH** `/tasks/:id`. |
| `POST /tasks/bulk-status` | **Não implementado**. |
| Filtros de data avançados (`filterData`, range) | **Não** na rota atual — só `search`, `status`, `prioridade`, `responsavel=me`. |

**Filtros de data (especificação futura):**
- `filterData`: TODAS | HOJE | ESTA_SEMANA | ESTE_MES | VENCIDAS | FUTURAS | RANGE
- Se `RANGE`: `filterDataInicio` e `filterDataFim`

### 4.4 Notas

**Estado:** rotas abaixo são **especificação / roadmap** — **não** há `router` de notas em `japstation` no backend atual (o front pode usar mock ou outro módulo).

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/notes` | Listar notas do projeto (filtros: categoria, relevância, pinned) |
| GET | `/notes/:id` | Detalhe de uma nota |
| POST | `/projects/:projectId/notes` | Criar nota (**relevância obrigatória**: ALTA | MEDIA | BAIXA) |
| PUT | `/notes/:id` | Atualizar nota |
| PATCH | `/notes/:id/pin` | Fixar/desfixar nota |
| DELETE | `/notes/:id` | Excluir nota |

### 4.5 Notas de Tarefas

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/tasks/:taskId/notes` | Listar notas de uma tarefa |
| POST | `/tasks/:taskId/notes` | Criar nota na tarefa (**relevância obrigatória**: ALTA | MEDIA | BAIXA) |
| PUT | `/task-notes/:id` | Atualizar nota |
| DELETE | `/task-notes/:id` | Excluir nota |

### 4.6 Arquivos e Pastas

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/files` | Listar arquivos e pastas (filtros: pasta, autor, tipo) |
| POST | `/projects/:projectId/files/upload` | Upload de arquivo |
| POST | `/projects/:projectId/files/folders` | Criar pasta |
| PUT | `/files/:id` | Renomear arquivo/pasta |
| PATCH | `/files/:id/move` | Mover arquivo/pasta para outra pasta (validação: não pode mover para si mesmo ou subpasta) |
| DELETE | `/files/:id` | Excluir arquivo/pasta |

**Validações:**
- Todos os usuários podem fazer upload, criar pastas, editar e excluir.
- Drag-and-drop: validar que pasta não pode ser movida para dentro de si mesma ou subpasta.

### 4.7 Papéis (Roles)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/roles` | Listar papéis do projeto |
| GET | `/roles/:id` | Detalhe de um papel |
| POST | `/projects/:projectId/roles` | Criar papel |
| PUT | `/roles/:id` | Atualizar papel |
| DELETE | `/roles/:id` | Excluir papel |

### 4.8 Time / Membros / Capacidade

**Membros por projeto (implementado):** prefixo **`/projects`** — ver **§4.0** (`GET/POST/DELETE .../members`). **Não** há `PATCH` de membro na API atual (atualização = excluir e recriar ou evoluir rota).

**Time agregado (implementado):** prefixo **`/team`** — `GET /team`, `GET /team/workload`, `GET /team/:userId/tasks` (não confundir com `/members` abaixo, que é **especificação antiga**).

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/members` | **Implementado** como em §4.0 (`projectId` = `:id`). |
| POST | `/projects/:projectId/members` | Idem. |
| PATCH | `/projects/:projectId/members/:userId` | **Não implementado** — roadmap. |
| DELETE | `/projects/:projectId/members/:userId` | Idem §4.0. |
| GET | `/members` | **Não** em `/api/japstation` — use **`GET /team`**. |
| GET | `/members/occupation` | **Não** — use **`GET /team/workload`**. |
| GET | `/members/:userId/occupation` | **Não** — workload é agregado; detalhe por usuário: **`GET /team/:userId/tasks`**. |
| POST | `/time-entries` | **Não** — timer em **`POST /tasks/:id/timer/start|stop`** (memória; não persiste `JapTimeEntry` neste fluxo sem evolução). |
| GET | `/tasks/:taskId/time-entries` | **Não** exposto — roadmap. |

**Nota:** O sistema de ocupação foi alterado de **horas semanais** para **baseado em quantidade de tarefas, projetos e nível de complexidade**. A resposta deve incluir:
- `totalTarefas`: Número total de tarefas do membro
- `totalProjetos`: Número de projetos em que o membro participa
- `complexidadeMedia`: Nível médio de complexidade (1-5, onde BAIXA=1, MEDIA=3, ALTA=5)
- `percentual`: Percentual de ocupação calculado baseado nos três fatores acima

### 4.9 Configurações do Módulo

| Método | Rota | Descrição | Permissão |
|--------|------|-----------|-----------|
| GET | `/config/members` | Listar membros do módulo | Admin, Gerente |
| POST | `/config/members` | Adicionar membro ao módulo | Admin, Gerente |
| PATCH | `/config/members/:userId` | Atualizar membro (cargo, ativar/desativar) | Admin, Gerente |
| DELETE | `/config/members/:userId` | Remover membro do módulo | Admin, Gerente |
| PATCH | `/config/members/:userId/toggle-active` | Ativar/desativar membro | Admin, Gerente |
| GET | `/config/permissions` | Listar perfis e permissões | Admin, Gerente |
| POST | `/config/permissions` | Atualizar permissões de perfil | Admin, Gerente |
| GET | `/config/integrations` | Listar integrações disponíveis | Todos |
| POST | `/config/integrations/:id/toggle` | Ativar/desativar integração | Todos |
| GET | `/config/profile` | Obter perfil pessoal do usuário | Próprio usuário |
| PUT | `/config/profile` | Atualizar perfil pessoal (apelido, aniversário, data início, status) | Próprio usuário |

### 4.10 Templates (Removido da interface)

**Nota:** A funcionalidade de Templates foi removida da sidebar e interface principal. As rotas abaixo podem ser mantidas para uso futuro, mas não são mais acessíveis via UI:

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/templates` | Listar templates de projeto |
| GET | `/templates/:id` | Detalhe (milestones e tarefas modelo) |
| POST | `/templates` | Criar template (Admin/Gerente) |
| POST | `/projects/from-template/:templateId` | Criar projeto a partir do template |

### 4.11 Relatórios e dashboard

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/dashboard/summary` | KPIs: projetos ativos, atrasados, tarefas abertas, prazos vencidos, sobrecarregados, marcos próximos |
| GET | `/dashboard/executive` | Dados para o dashboard executivo (pode ser consumido por link público com token) |
| GET | `/reports/project/:projectId` | Relatório por projeto |
| GET | `/reports/team-performance` | Desempenho do time (entregas no prazo, horas est. vs real) |
| GET | `/reports/export` | Exportação PDF/CSV (query params: tipo, projeto, período) |

### 4.12 Logs de Atividade

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/logs` | Listar logs do projeto (query param `refType` / coluna `ref_tipo`: project, task, note, file, member, role, **custom_field**, …) |
| GET | `/projects/:projectId/logs/:refType` | Listar logs filtrados por tipo (ex: `/projects/:id/logs/task`) |

**Filtros:**
- `refType` ↔ **`ref_tipo`** no banco: `project` \| `milestone` \| `task` \| `note` \| `file` \| `member` \| `role` \| `custom_field`
- Se não fornecido, retorna todos os logs (aba **Log**).

### 4.13 Notificações (Removido da interface)

**Nota:** A funcionalidade de Notificações foi removida da sidebar. O sistema de notificações do JAPHub (`/api/notifications`) continua disponível para uso futuro, mas não há mais interface dedicada no JapStation.

- Reutilizar o sistema de **notificações** existente do JAPHub (`/api/notifications`). Criar um **resourceType** específico, por exemplo `japstation_project`, `japstation_task`, e disparar eventos quando:
  - tarefa atribuída;
  - prazo próximo (1, 3, 7 dias);
  - tarefa atrasada;
  - dependência desbloqueada;
  - status do projeto alterado;
  - saúde do projeto → em risco;
  - milestone concluído.
  - convite a **treinamento** (JapStation): opcionalmente duplicar aviso in-app com `referenciaTipo` = `japstation_training` (o canal principal de produto para o convidado é o **Slack**, §4.15.3).

### 4.14 Link somente leitura (dashboard executivo)

- Implementado no Prisma como **`JapShareLink`** (`jap_share_links`: `token`, `tipo`, `refId`, `expiresAt`). Ver `POST /api/japstation/reports/share-link` e `GET /api/japstation/reports/share/:token`.
- Rota **pública** (sem JWT): `GET /api/japstation/public/dashboard/:token` que retorna os dados do dashboard executivo se o token for válido e não expirado.

### 4.15 Treinamentos e convidados (usuários JAPHub + Slack)

Prefixo sugerido: **`/api/japstation/trainings`** (alinhado ao restante do módulo). Autenticação: `authenticateToken` + `requireJapStationAccess`. **Visualizador** (`JapMemberRole` / perfil equivalente): somente leitura — não cria nem edita blocos nem presença.

#### 4.15.1 Listagem de usuários para o seletor (“Usuários”)

- O front **não** deve limitar o convite aos membros mock do JapStation.
- Expor uma rota de **diretório JAPHub** com busca e paginação, por exemplo:
  - **`GET /api/japstation/users`** ou **`GET /api/users?for=japstation-picker`** (definir contrato único no backend).
- **Resposta mínima por usuário:** `id`, `name`, `email`, `picture?`, `active?` (filtrar usuários inativos/banidos conforme política da empresa).
- **Query params sugeridos:** `q` (busca em nome/e-mail), `page`, `pageSize`, opcional `onlyActive=true`.
- **Permissão:** quem pode **criar/editar** treinamento (todos exceto visualizador) pode chamar esta listagem para montar checkboxes/autocomplete.

#### 4.15.2 CRUD de blocos e participantes

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/trainings` | Listar blocos (filtros: status, período, busca por título). |
| GET | `/trainings/:id` | Detalhe (participantes com `user`, presença, metadados). |
| POST | `/trainings` | Criar bloco + opcionalmente `participantUserIds[]`. |
| PATCH | `/trainings/:id` | Atualizar bloco; body pode incluir `addParticipantUserIds` / `removeParticipantUserIds`. |
| DELETE | `/trainings/:id` | Excluir bloco (cascade em participantes). |
| PATCH | `/trainings/:id/participants/:userId/presence` | Marcar `presente` true/false/null. |

**Regra de convite e Slack (ver §5.12):** ao **adicionar** um `userId` novo ao bloco (primeira inclusão na tabela `jap_training_participants` para aquele par bloco+usuário), disparar notificação **Slack** para o convidado, se aplicável.

#### 4.15.3 Relatório de engajamento

O front calcula métricas de engajamento a partir dos blocos realizados. Quando o backend assumir a persistência, expor rota de resumo:

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/trainings/engagement` | Retorna rankings e KPIs de engajamento. |

**Resposta sugerida:**

```json
{
  "kpis": {
    "usuariosTreinados": 12,
    "taxaMediaPresenca": 78,
    "totalBlocosAtivos": 3,
    "totalRealizados": 8
  },
  "topParticipantes": [
    { "userId": "...", "name": "Maria Silva", "presencas": 7, "convites": 8 }
  ],
  "topFaltosos": [
    { "userId": "...", "name": "João Santos", "faltas": 4, "convites": 6 }
  ],
  "topLojas": [
    { "name": "Loja Centro", "presencas": 22, "convites": 30 }
  ],
  "topGrupos": [
    { "name": "Time de Inovação", "presencas": 18, "convites": 20 }
  ]
}
```

**Lógica de cálculo (espelho do front):**
- **Usuários treinados:** contagem distinta de `userId` com pelo menos um `presente = true` em blocos realizados.
- **Taxa média de presença:** para cada bloco realizado com presença marcada, calcula `presentes / total_marcados`; média das taxas de todos os blocos.
- **Top participantes:** agrupado por `userId` nos blocos realizados, ordenado por total de presenças (desc), limitado a 10.
- **Top faltosos:** agrupado por `userId`, ordenado por total de faltas (desc), limitado a 10.
- **Top lojas:** para cada loja vinculada a um bloco realizado, soma o total de presenças e convites dos participantes daquele bloco, ordenado por presenças (desc).
- **Top grupos (setores):** mesma lógica das lojas, agrupado por `gruposConvidados`.

#### 4.15.4 Notificação Slack ao registrar participante

- **Gatilho:** inclusão de um participante **novo** no bloco (não reenviar se o mesmo usuário for removido e readicionado na mesma sessão sem regra clara — recomenda-se: notificar só na **primeira** linha `JapTrainingParticipant` criada para aquele `blocoId` + `userId`).
- **Canal:** usar integração Slack já prevista no JAPHub (§5.10): **DM ao usuário** ou webhook configurado por usuário/empresa — o backend deve resolver `slackUserId` / canal a partir do vínculo existente (tabela de integrações ou OAuth Slack).
- **Conteúdo mínimo da mensagem (PT-BR):** identificar que o treinamento foi **marcado/agendado**, **título do bloco**, **data(s)** de início (e fim se houver), **descrição resumida ou link** para o JapStation, quem convidou (`criadoPor` / último editor).
- **Resiliência:** falha ao enviar Slack **não** deve impedir `201/200` da API; registrar erro em log, opcional fila de retry e/ou registro em `JapNotification` com `referenciaTipo` = `japstation_training_invite_failed`.
- **Opt-out:** respeitar se o usuário desativou Slack em integrações (§5.10).

### 4.16 Base de Conhecimento (Materiais)

Prefixo sugerido: **`/api/japstation/knowledge`**. Autenticação: `authenticateToken` + `requireJapStationAccess`. **Visualizador** somente leitura.

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/knowledge` | Listar materiais (filtros: `categoria`, `q` busca em título/resumo/tags, paginação). |
| GET | `/knowledge/:id` | Detalhe de um material. |
| POST | `/knowledge` | Criar material (campos obrigatórios: `categoria`, `titulo`, `url`; opcionais: `resumo`, `tags`). |
| PATCH | `/knowledge/:id` | Atualizar material (título, resumo, url, tags, categoria). |
| DELETE | `/knowledge/:id` | Excluir material. |

**Filtros sugeridos (query params):**
- `categoria`: `GUIA` | `GRAVACAO` | `PDF` | `LINK` (se omitido, retorna todos).
- `q`: busca textual em `titulo`, `resumo` e elementos do array `tags`.
- `page`, `pageSize`: paginação.
- `orderBy`: `atualizadoEm` (default desc) | `titulo`.

**Regras:**
- Qualquer perfil exceto **Visualizador** pode criar, editar e excluir materiais.
- `tags` é um array JSON de strings; validar que cada tag é string não-vazia, limitar a 10 tags por material.
- `url` obrigatória; validar formato URL.
- Na resposta de listagem, incluir contagem por categoria para exibir badges no front.

---

## 5. Regras de negócio a implementar no backend

### 5.1 Projetos

- **Projeto:** Só pode ser ativado (sair de rascunho) com nome, datas, ao menos um membro e ao menos um milestone. Alteração de **prazo hard** exige campo "motivo" gravado no log.
- **Conclusão de projeto:** Só permitir status "Concluído" se todos os milestones estiverem concluídos.
- **Módulos (subprojetos):**
  - Apenas membros do projeto pai podem criar módulos.
  - Todos os membros do módulo podem editar status, saúde e outras informações.
  - Projetos raiz só podem ser criados por admin/gerente.
- **Permissões de edição:**
  - **Módulos:** Todos os membros podem editar.
  - **Projetos pai:** Apenas admin ou gerente podem editar.

### 5.2 Milestones

- Só pode ser marcado como concluído se todas as tarefas estiverem Concluídas ou Canceladas.
- Ordem sequencial: milestone N só pode ser iniciado se N-1 estiver concluído (exceto se marcado como paralelo).

### 5.3 Tarefas

- Fluxo de status obrigatório (Não Iniciada → Em Andamento → Em Revisão → Concluída).
- Apenas o usuário em **Revisado por** pode mudar de Em Revisão para Concluída.
- Checklist obrigatório antes de ir para Em Revisão.
- Dependências: validar anti-ciclo; tarefa dependente fica Bloqueada até a pai ser concluída.
- **Filtros de data:** Suportar filtros por prazo (hoje, esta semana, este mês, vencidas, futuras, período específico).

### 5.4 Notas

- **Relevância obrigatória** na criação (ALTA | MEDIA | BAIXA).
- Cards devem exibir cores baseadas na relevância:
  - **ALTA:** Vermelho
  - **MEDIA:** Amarelo
  - **BAIXA:** Verde
- Notas podem ser fixadas (`pinned: true`).
- Notas podem ser associadas a tarefas.

### 5.5 Arquivos e Pastas

- **Todos os usuários** podem fazer upload, criar pastas, editar e excluir.
- **Drag-and-drop:** Arquivos e pastas podem ser arrastados para dentro de outras pastas.
- **Validação:** Uma pasta não pode ser movida para dentro de si mesma ou de qualquer subpasta (validar recursivamente).

### 5.6 Prazos em cascata

- Prazo da tarefa ≤ prazo do milestone ≤ prazo do projeto.
- Data de início ≤ prazo.

### 5.7 Aviso de sobrecarga

- Ao atribuir tarefa, se ocupação do membro > 100% (calculada baseada em tarefas, projetos e complexidade), retornar aviso (não bloquear).

### 5.8 Gestão de Membros do Módulo

- **Rotas `/api/japstation/config/members` (pendentes):** alinhar à política global — tipicamente **admin da plataforma ou Head** (§2.4), não confundir com **membros por projeto** (`/api/japstation/projects/:id/members`), onde **GERENTE/ADMIN** do projeto aplicam.
- **Funcionalidades disponíveis:**
  - Adicionar novos membros
  - Editar cargo dos membros
  - Desativar/ativar membros (campo `active`)
  - Excluir membros (exceto o próprio usuário)
- **Membros desativados** não podem acessar o módulo, mas seus dados são preservados.

### 5.9 Perfil Pessoal

- **Todos os usuários** podem editar seu próprio perfil pessoal.
- **Campos editáveis:**
  - `apelido`: Como o usuário gostaria de ser chamado
  - `dataAniversario`: Data de aniversário
  - `dataInicioEmpresa`: Data de início na empresa (usado para calcular tempo de empresa)
  - `status`: Status pessoal do usuário (texto livre)
- **Cálculo automático:** O sistema calcula automaticamente o tempo de empresa baseado em `dataInicioEmpresa`.

### 5.10 Integrações

- **Todos os usuários** podem gerenciar suas próprias integrações.
- **Integrações disponíveis:**
  - Slack
  - Google Calendar
  - Google Drive
- Cada usuário pode ativar/desativar suas integrações individualmente.

### 5.11 Log de atividade

- Todas as ações críticas devem gerar registro imutável (quem, o quê, quando, valor anterior, valor novo).
- **Filtro por aba:** Filtrar pelo campo persistido **`ref_tipo`** (no Prisma: `refTipo`). Valores típicos: `project`, `milestone`, `task`, `note`, `file`, `member`, `role`, `custom_field`.
- **Aba Log:** Mostra todos os logs do projeto, sem filtro.

### 5.12 Treinamentos — participantes, Slack e engajamento

- **Fonte de convidados:** qualquer usuário **cadastrado no JAPHub** (`User`) elegível pela política da rota de diretório (§4.15.1), não apenas quem aparece na tela mock de “membros do módulo”.
- **Permissão:** perfil **Visualizador** do JapStation não cria blocos, não edita participantes nem presença (alinhar ao front).
- **Slack ao convidar:** na **primeira inclusão** de um usuário como participante do bloco, enviar mensagem informando que o treinamento foi marcado, com **data** (e demais dados em §4.15.4). Não duplicar notificação se o par bloco+usuário já existir (exceto se produto definir ação explícita “reenviar convite”).
- **Consistência:** alteração de data/título do bloco pode, em evolução futura, disparar **atualização** ou segundo aviso — documentar decisão de produto; v1 pode ser só “no primeiro convite”.

#### 5.12.1 Relatório de engajamento (regras de cálculo)

O front exibe 4 KPIs no topo da tela de Treinamentos e um painel “Relatório de engajamento” com 4 rankings colapsáveis. As métricas são calculadas sobre blocos com `status = REALIZADO`:

| KPI | Descrição | Cálculo |
|-----|-----------|---------|
| **Usuários treinados** | Pessoas distintas com ao menos uma presença | `COUNT(DISTINCT userId) WHERE presente = true` nos blocos realizados |
| **Taxa média de presença** | Percentual médio de presença por sessão | Para cada bloco: `presentes / marcados`; média simples dos blocos |
| **Blocos agendados** | Blocos com `status = AGENDADO` | Contagem direta |
| **Mais engajado** | Usuário com mais presenças confirmadas | Primeiro do ranking `topParticipantes` |

**Rankings (todos limitados a 10 registros, ordenados desc):**

| Ranking | Agrupamento | Ordenação | Coluna exibida |
|---------|-------------|-----------|----------------|
| Quem mais participa | `userId` | Total de `presente = true` | Presenças / Sessões |
| Ranking de faltas | `userId` | Total de `presente = false` | Faltas / Convites |
| Lojas que mais participam | Cada loja em `lojas[]` do bloco | Soma de presenças do bloco | Presenças / Convites |
| Setores que mais participam | Cada grupo em `gruposConvidados[]` | Soma de presenças do bloco | Presenças / Convites |

- **Lojas/Setores:** como um bloco pode ter múltiplas lojas e grupos, cada loja/grupo recebe a soma total de presenças e convites do bloco inteiro.
- **Percentual:** exibido como barra de progresso + número, calculado como `valor / total * 100`.
- **Medalhas:** top 3 de cada ranking recebem indicadores visuais (1º ouro, 2º prata, 3º bronze) no front.

### 5.13 Base de Conhecimento (Materiais)

- **Permissão:** perfil **Visualizador** do JapStation não cria, edita nem exclui materiais — somente leitura.
- **Categorias:** `GUIA`, `GRAVACAO`, `PDF`, `LINK` — devem ser validadas na API (enum `JapKnowledgeCategory`).
- **Tags:** array de strings; front aceita vírgula ou ponto-e-vírgula como separador; backend recebe array limpo. Máximo 10 tags por material.
- **URL obrigatória:** validar que `url` é uma string não-vazia.
- **Título obrigatório:** mínimo 2 caracteres.
- **Agrupamento no front:** na aba “Todos”, materiais agrupados por categoria em seções colapsáveis (contagem de itens por seção); nas abas de categoria específica, tudo expandido sem collapse.
- **Visualização:** ao clicar em um material, modal com detalhes completos (título, categoria, descrição, data, tags, botão de acesso ao link).
- **Busca full-text:** a API deve suportar busca em `titulo`, `resumo` e `tags` (case-insensitive).
- **Integração com Treinamentos:** no front, a Base de Conhecimento é acessível como sub-rota de Treinamentos (`/treinamentos/conhecimento`), com navegação por tabs (Blocos | Materiais). Não há dependência de dados entre as entidades.

---
## 6. Permissões granulares (consolidado)

Há **quatro níveis** complementares (detalhe do backend em **§2.4**):

| Camada | Onde vive | O que o backend faz hoje |
|--------|-----------|---------------------------|
| **Plataforma JAPHub** | `User.role`, `app_access` (`japstation`) | `requireJapStationAccess`: **admin** ou **head** entram sem `app_access`; demais precisam `AppAccess.hasAccess`. |
| **Ações elevadas (destrutivas / ver todos os projetos na listagem)** | `User.role` | `requireJapStationElevated` no **DELETE projeto**; `isJapStationElevatedRole` no **GET listagem de projetos**. **Não** replicado ainda em tasks/team/dashboard/reports (§2.4.4). |
| **Permissões “do módulo” (matriz por perfil)** | Mock no front → futuro banco | **Não** enforced no backend nas rotas JapStation; só telas (`ConfigPermissoesPage`, e-mails canônicos). |
| **Papel no projeto** | `jap_project_members.role` = `JapMemberRole` | **Parcial:** POST módulo exige membro do pai; restante confia no front ou falta validação por rota. |

### 6.1 Papéis no projeto (`JapMemberRole`)

- **ADMIN / GERENTE:** Edição forte em **projeto pai**; gerir membros conforme API.
- **MEMBRO:** Edição de **módulos** e artefatos (tarefas, notas, arquivos) nos projetos em que está.
- **VISUALIZADOR:** Leitura.

### 6.2 Perfis organizacionais (HEAD, DIRETORA, …)

Não confundir com `JapMemberRole`. São perfis de **organização** no mock (`mockConfiguracoes.ts`) com `PermissionKey` (`criar_projetos`, `gerencia_plataforma`, …). **Head + admin** editam essa matriz.

### 6.3 Configurações do módulo (UI)

- **Membros / Permissões (matriz):** reservado a **admin plataforma + Head Maira** (definição atual).
- **Integrações / Meu perfil:** todos com acesso ao app (quando rotas existirem).

### 6.4 Checklist para o desenvolvedor

1. Ler **`japstationAuth.ts`** — funções exportadas: `isJapStationElevatedRole`, `requireJapStationAccess`, `requireJapStationElevated`, alias `requireJapStationAdmin`.
2. Antes de criar rota nova em `japstation`: colocar `router.use(authenticateToken)` e `router.use(requireJapStationAccess)` (exceto endpoints públicos documentados).
3. Se a rota for **destrutiva global** ou equivalente a “só direção”: usar **`requireJapStationElevated`** (ou encadear depois do access).
4. Se a regra for “ver dados de **todos** os projetos”: usar **`isJapStationElevatedRole`** em vez de **`role === 'admin'`** para manter paridade com **head** (corrigir §2.4.4 nos arquivos citados).
5. Evolutivo: `permissions` globais + middleware por capability, ou RLS no Postgres/Supabase.

---

## 7. Ordem sugerida de implementação

1. **Permissão de app:** Incluir `japstation` em GET/POST permissions e no front (auth-app + sistema_admin). Nenhuma tabela nova.
2. **Tabelas Prisma (nomes reais — `schema.prisma`):** `JapProject`, `JapProjectMember`, `JapMilestone`, `JapTask`, `JapTaskDependency`, `JapTaskCollaborator`, `JapComment`, `JapNote`, `JapTimeEntry`, `JapActivityLog`, `JapNotification`, `JapShareLink`, `JapProjectUserPref`. Papéis no projeto = enum `JapMemberRole` em `jap_project_members`. Perfil módulo opcional `JapStationMember` quando criado. **Macros:** colunas `ehProjetoMacro`, `projetoMacroId` quando aprovado. Aplicar migrations.
3. **Rotas básicas:** Projetos (CRUD), milestones (CRUD), tarefas (CRUD) e validações mínimas de regra de negócio.
4. **Notas e arquivos:** CRUD de notas (com relevância obrigatória), arquivos e pastas (com drag-and-drop).
5. **Papéis:** CRUD de papéis do projeto.
6. **Time e capacidade:** Membros, ocupação, time entries.
7. **Logs:** Sistema de logs com filtro por `refType` para cada aba.
8. **Templates:** Modelo de template e "criar projeto a partir de template".
9. **Dashboard e relatórios:** Summary, executive, export.
10. **Notificações:** Integrar com `/api/notifications` e disparos nos eventos descritos.
11. **Link público:** Token e rota pública do dashboard executivo.

---

## 8. Referências

- **Auth e permissões JapStation:** `backend/src/routes/japstation/japstationAuth.ts` (fonte de verdade para admin/head).
- Documento de produto: JapStation – Documento de Produto (HTML fornecido).
- Permissões atuais: `backend/src/routes/permissions.ts`, `backend/prisma/schema.prisma` (AppAccess).
- Auth e redirect: `auth-app/src/pages/AppSelector.tsx`.
- Proxy: `proxy-server.js`, `start-unified.ps1`.
- Tipos TypeScript: `japstation-app/src/types/japstation.ts`.
- Manual do app (visão geral UI): `japstation-app/docs/JAPSTATION.md`.
- Implementações frontend: `japstation-app/src/pages/projeto/tabs/`.
- Design tokens: `shared/designTokens.ts` — fonte de verdade para tipografia, cards, modais, cores.
- Treinamentos (front): `japstation-app/src/pages/TreinamentosBlocosPage.tsx` — sidebar, detalhe, KPIs, rankings.
- Materiais (front): `japstation-app/src/pages/BaseConhecimentoPage.tsx` — CRUD local, categorias, layout por design system.
- Header padrão (componente): `shared/src/components/HubTopbar.tsx` — selo + título + avatar.
- Topbar JapFleet: `japfleet/src/components/layout/Topbar.tsx` — implementação do header padrão (sem notificações).
- Sidebar JapFleet: `japfleet/src/components/layout/SingleModuleView.tsx` — navegação com contraste correto.

---

## 9. Notas de implementação

### 9.1 Abas e funcionalidades removidas

- **Campos customizados globais:** A aba foi removida do frontend. O campo `camposCustomizados` (JSON) permanece no modelo de projeto para uso futuro, mas não há interface dedicada.
- **Templates:** Removido da sidebar e interface principal. As rotas podem ser mantidas para uso futuro.
- **Notificações:** Removido da sidebar. O sistema de notificações do JAPHub continua disponível, mas sem interface dedicada no JapStation.

### 9.2 Visualizações

- **Tarefas:** Suporta visualização em lista e Kanban (board). Ambas as visualizações devem exibir o mesmo container de resumo no topo.
- **Arquivos:** Suporta visualização em grid e lista.

### 9.3 Filtros

- **Tarefas:** Filtros por status, prioridade, responsável e data (hoje, esta semana, este mês, vencidas, futuras, período específico).
- **Arquivos:** Filtros por pasta, autor, tipo.

### 9.4 Drag-and-drop

- **Arquivos:** Implementar validação recursiva para evitar que uma pasta seja movida para dentro de si mesma ou de qualquer subpasta.

---

---

## 10. Mudanças recentes (Março 2026)

### 10.1 Sistema de Ocupação

**Mudança:** O sistema de ocupação foi alterado de **horas semanais** para **baseado em quantidade de tarefas, projetos e nível de complexidade**.

**Implementação:**
- Remover campos relacionados a horas (`capacityWeeklyHours`, `estimativaHoras` para cálculo de ocupação)
- Adicionar cálculo baseado em:
  - `totalTarefas`: Número total de tarefas do membro
  - `totalProjetos`: Número de projetos em que o membro participa
  - `complexidadeMedia`: Nível médio de complexidade (1-5, onde BAIXA=1, MEDIA=3, ALTA=5)
  - `percentual`: Percentual de ocupação calculado baseado nos três fatores acima

**Rota afetada:** `GET /api/japstation/team` (backend: `team.routes.ts`)

### 10.2 Configurações do Módulo

**Estrutura de permissões (atualizada v3):**
- **Matriz Permissões (módulo):** apenas **admin plataforma** + **Head** `maira.dpi@japura.com.br` (e demo `admin@japura.com.br`) — ver §2.4.
- **Membros globais (config):** conforme rota quando existir; hoje protótipo pode restringir igual à matriz.
- **Todos com acesso ao app:** Integrações e Meu Perfil (quando implementado).

**Novas rotas necessárias:**
- `GET /api/japstation/config/members` - Listar membros (Admin/Gerente)
- `POST /api/japstation/config/members` - Adicionar membro (Admin/Gerente)
- `PATCH /api/japstation/config/members/:userId` - Atualizar membro (Admin/Gerente)
- `PATCH /api/japstation/config/members/:userId/toggle-active` - Ativar/desativar (Admin/Gerente)
- `DELETE /api/japstation/config/members/:userId` - Excluir membro (Admin/Gerente)
- `GET /api/japstation/config/profile` - Obter perfil pessoal (próprio usuário)
- `PUT /api/japstation/config/profile` - Atualizar perfil pessoal (próprio usuário)
- `GET /api/japstation/config/integrations` - Listar integrações (todos)
- `POST /api/japstation/config/integrations/:id/toggle` - Ativar/desativar integração (todos)

### 10.3 Modelo de Dados Atualizado

**JapStationMember:**
- Adicionar campos: `apelido`, `dataAniversario`, `dataInicioEmpresa`, `status`, `active`
- Remover campo: `capacityWeeklyHours` (se existir)

**Compatibilidade:**
- Todas as mudanças são **retrocompatíveis** com a estrutura existente
- Campos novos são opcionais e não quebram funcionalidades anteriores
- Sistema de ocupação antigo pode ser mantido em paralelo durante transição

**Status de implementação no backend:**
- ✅ Sistema de ocupação baseado em tarefas/projetos/complexidade já implementado em `team.routes.ts`
- ✅ Rota `/api/japstation/team/workload` retorna `totalTarefas`, `totalProjetos`, `complexidadeMedia`, `percentual`
- ⚠️ Rotas de configurações (`/api/japstation/config/*`) ainda não implementadas - necessário criar
- ⚠️ Modelo `JapStationMember` com campos de perfil pessoal ainda não existe no schema - necessário adicionar

### 10.4 Projetos macro e listagem (Março 2026)

- **Front:** aba **Macros** (`Projetos.tsx`), query `?macro=<id>` para drill-down; **Todos** exclui `ehProjetoMacro` e mostra apenas pais de primeiro nível não-macro.
- **Back/DB:** persistir `eh_projeto_macro`, `projeto_macro_id` (FK) em `jap_projects` + filtros nas rotas `GET /api/japstation/projects` conforme aba do cliente.
- **Quem cria macro:** apenas perfis com poder de gerência (Head, admin plataforma, gerente na heurística atual do front).

### 10.5 Remoção de OKR

- Campo e textos de OKR removidos do app e do modelo; migração Prisma `20250320140000_remove_okr_vinculado`.

### 10.6 Permissões globais (admin + head no JWT)

- **Backend (implementado):** `User.role` **`admin`** ou **`head`** → `requireJapStationAccess` + `requireJapStationElevated` (delete projeto) + listagem completa de projetos. Ver **§2.4** e **§6**.
- **Front:** tela **Configurações → Permissões** ainda usa e-mails canônicos + `role` ( `ConfigPermissoesPage` ); botão **excluir projeto** usa `isJapStationElevatedUser` em `japstation-app/src/utils/japstationRoles.ts`.
- **Pendência:** alinhar `GET /tasks`, `/team`, `/dashboard`, `/reports/*` para tratar **head** como elevado (§2.4.4) se o produto exigir o mesmo escopo da listagem de projetos.

### 10.7 Treinamentos (resumo de implementação)

- **Schema:** criar `JapTrainingBlock`, `JapTrainingParticipant` e enum de status conforme **§3.16**; relacionar com `User`.
- **API:** implementar rotas **§4.15** (`GET` diretório de usuários JAPHub + CRUD de blocos/participantes/presença + relatório de engajamento §4.15.3).
- **Engajamento:** rota `GET /trainings/engagement` retorna KPIs (usuários treinados, taxa presença, blocos agendados, mais engajado) e rankings (top participantes, faltosos, lojas, setores) — ver §5.12.1 para regras de cálculo.
- **Slack:** no fluxo que persiste **novo** participante, chamar serviço de mensagens Slack (DM) com template **§4.15.4**; falhas assíncronas sem rollback da transação principal.
- **Front:** substituir mock/`localStorage` em `TreinamentosBlocosPage` pelos endpoints acima; manter regra “visualizador só leitura”.

### 10.8 Base de Conhecimento / Materiais (resumo de implementação)

- **Schema:** criar `JapKnowledgeMaterial` e enum `JapKnowledgeCategory` conforme **§3.17**; relacionar com `User` via `criadoPorId`.
- **API:** implementar rotas **§4.16** (CRUD de materiais com filtros por categoria, busca full-text em título/resumo/tags).
- **Front:** substituir mock/`localStorage` em `BaseConhecimentoPage`; materiais organizados em seções colapsáveis por categoria na aba “Todos”; modal de visualização ao clicar; navegação integrada ao módulo Treinamentos via tabs (Blocos | Materiais) na rota `/treinamentos/conhecimento`.
- **Regras:** visualizador somente leitura; qualquer outro perfil cria/edita/exclui; tags limitadas a 10 por material.

### 10.9 Padronização visual e design system (Março 2026)

Mudanças aplicadas em todos os apps do JAPHub para garantir consistência visual. Estas regras devem ser seguidas em qualquer novo componente ou app.

**Header padrão (Topbar):**
- O header de cada app deve conter **apenas**: selo Japurabilidade + título/subtítulo + avatar do usuário (componente `HubTopbar`).
- **Nenhum ícone extra** (notificação, busca, etc.) nos headers individuais dos apps. Notificações são tratadas a nível de plataforma JAPHub, não por app.
- Aplicado em: JapFleet (`Topbar.tsx`), JapStation, JAPFinance. Apps que ainda tenham ícone de `Bell` no header devem removê-lo.

**Sidebar (barra lateral escura):**
- Itens de navegação na sidebar escura **não** devem usar `DesignTokens.typography.body` (que inclui `text-zinc-900`), pois isso conflita com `text-white` no fundo escuro.
- Usar `text-base font-medium` diretamente + `text-white/90` para itens inativos; `text-white` + `bg-white/20` para o item ativo.
- Items desabilitados: `text-white/50 opacity-40`.
- Aplicado em: JapFleet (`SingleModuleView.tsx`). Verificar mesma regra em JAPFinance e outros apps com sidebar escura.

**Design tokens de tipografia (4 níveis):**

Os 4 níveis definidos em `shared/designTokens.ts` devem ser usados consistentemente em blocos e materiais:

| Nível | Tokens | Uso |
|-------|--------|-----|
| 1 | `mainHeaderTitle`, `sidebarHeaderTitle` | Shell (header principal, sidebar) |
| 2 | `pageTitle`, `sectionTitle`, `cardTitle`, `modalTitle` | Títulos de página/seção/card/modal |
| 3 | `pageSubtitle`, `sectionSubtitle`, `cardSubtitle` | Subtítulos, labels de seção |
| 4 | `body`, `bodySecondary`, `bodySmall`, `label` | Texto corrido, valores |

**Regra de contexto:** tokens de tipografia que incluem cor (ex.: `body` → `text-zinc-900`) **não devem** ser usados em contextos de fundo escuro (sidebar, cards escuros). Nesses casos, usar apenas a classe de tamanho (`text-base`, `text-sm`) sem o token completo.

**Modais:**
- O token `modal.container` usa `overflow-y-auto overflow-x-hidden` (não `overflow-hidden`) para não cortar focus rings dos inputs.
- Modais inline (que não usam o componente `Modal`) devem seguir a mesma regra.
- Containers internos scrolláveis: usar `-mx-1 px-1` para dar espaço visual aos focus rings.

**Cards e sombras:**
- Cards de conteúdo: `card.container` + `ring-1 ring-zinc-200/90` (padrão Blocos/Materiais).
- Sub-cards informativos: `rounded-xl bg-zinc-50 ring-1 ring-zinc-200/80` com labels em `text-xs font-semibold uppercase tracking-wider text-zinc-400`.
- Chips/tags: `rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 shadow-sm ring-1 ring-zinc-200`.
- Estado ativo de card selecionado: `bg-zinc-900 text-white shadow-lg` sem `ring-offset` grosso.

### 10.10 Atualização do manual backend (v3.5)

- **§2.4** reescrita com fluxo **passo a passo** (`requireJapStationAccess`, `requireJapStationElevated`, listagem de projetos).
- Documentada **lacuna** entre listagem de projetos (admin **+** head) e rotas que ainda usam só `role === 'admin'` (**§2.4.4**).
- **§4.0** — tabela das rotas **montadas** em `japstation/index.ts`.
- **§4.3–4.8** — especificações antigas marcadas como **roadmap** ou **redirecionadas** para paths reais (`/team` vs `/members`).
- **§6** e **§10.6** alinhados ao código; **§8** referencia `japstationAuth.ts`.

### 10.11 Gestão de acesso ao módulo (`/team/access*`, v3.8)

- **Backend:** `backend/src/routes/japstation/team.routes.ts` — `GET/PATCH /team/profile`, `GET /team/access`, `GET /team/access/candidates`, `POST /team/access`, `PATCH|DELETE /team/access/:userId`, `GET /team/:userId/profile`.
- **Regras:** escrita com **`requireJapStationElevated`**; slugs de `role` no POST em **`japstationUserRoles.ts`**; só **`admin`** da plataforma pode atribuir **`head`** a outro utilizador.
- **Front:** `ConfigMembrosPage.tsx` + `services/team.service.ts` (ou equivalente); card **Membros** na home só para **`isJapStationElevatedUser`**.
- **Prisma:** sem migration nova — reutiliza **`AppAccess`** (`appName: japstation`) e **`User.role`**.

---

## 11. Verificação de Compatibilidade e Quebras

### 11.1 Estrutura do Backend

**✅ Não quebrado:**
- Rotas existentes de projetos, tarefas, milestones continuam funcionando
- Sistema de permissões existente (`app_access`) continua válido
- Modelos Prisma existentes não foram alterados (apenas adições opcionais)

**⚠️ Pendências de implementação:**
- Rotas de configurações do módulo (`/api/japstation/config/*`) para matriz Permissões, campos customizados, integrações persistidas
- Modelo `JapStationMember` com campos de perfil pessoal (opcional; parte do perfil já em `GET/PATCH /team/profile`)
- Rotas de integrações (`/api/japstation/config/integrations/*`)
- **Treinamentos:** tabelas `jap_training_blocks` / `jap_training_participants`, rotas **§4.15**, listagem de usuários JAPHub para picker, envio Slack ao convidar (**§5.12**)
- [ ] **Base de Conhecimento (§3.17, §4.16, §10.8):** migration Prisma para `JapKnowledgeMaterial` + enum `JapKnowledgeCategory`; CRUD `/api/japstation/knowledge` com filtros por categoria e busca full-text; permissão visualizador somente leitura

### 11.2 Frontend

**✅ Compatível:**
- Todas as mudanças no frontend são compatíveis com o backend atual
- Sistema de ocupação já implementado no backend (`team.routes.ts`)
- Remoções (Templates, Notificações) não afetam o backend

**✅ Estrutura preservada:**
- Nenhuma rota existente foi removida
- Nenhum modelo Prisma foi alterado de forma quebrante
- Todas as funcionalidades existentes continuam funcionando

**✅ Padrões visuais (v3.4):**
- Header padronizado: apenas selo + título + avatar (sem ícone de notificação por app)
- Sidebar com contraste correto (sem tokens de cor escura em fundo escuro)
- Modais sem `overflow-hidden` que cortava focus rings
- Tipografia alinhada aos 4 níveis do design system em Treinamentos e Materiais

### 11.3 Checklist de Implementação Backend

Para completar a implementação, é necessário:

- [ ] Criar modelo `JapStationMember` no schema Prisma com campos:
  - `apelido`, `dataAniversario`, `dataInicioEmpresa`, `status`, `active`
- [x] **Acesso ao app JapStation (lista / convite / revogação):** implementado em **`/api/japstation/team/access*`** (§4.0, §10.11) — não exige `/config/members`.
- [ ] Criar rotas de configurações (`/api/japstation/config/*`) para o que ainda é mock:
  - [ ] (Opcional) alias documental: se no futuro existir `GET /api/japstation/config/members`, alinhar com ou substituir `GET /team/access`
  - [ ] `GET /api/japstation/config/profile` - Obter perfil pessoal (próprio usuário)
  - [ ] `PUT /api/japstation/config/profile` - Atualizar perfil pessoal (próprio usuário)
  - [ ] `GET /api/japstation/config/integrations` - Listar integrações (todos)
  - [ ] `POST /api/japstation/config/integrations/:id/toggle` - Ativar/desativar integração (todos)
- [ ] Aplicar migration do Prisma para adicionar modelo `JapStationMember`
- [ ] Implementar middleware de verificação de permissões para rotas de configurações
- [ ] **Treinamentos (§3.16, §4.15, §10.7):** migration Prisma; `GET` usuários JAPHub para seletor; CRUD `/api/japstation/trainings`; ao incluir participante novo, disparar **Slack** (conteúdo mínimo em §4.15.3); falha Slack não bloqueia persistência

**Nota:** O front já consome **`/team/access*`**; rotas **`/api/japstation/config/*`** permanecem para matriz, integrações e perfil persistidos quando existirem.

---

## 12. JapStation × Supabase (checklist de alinhamento)

Objetivo: espelhar o que já está no **Prisma** (`jap_*`) e o que está só no **protótipo** (perfis, macros).

### 12.1 Já mapeado no Prisma → tabelas `jap_*`

- `jap_projects`, `jap_project_members`, `jap_milestones`, `jap_tasks`, `jap_task_dependencies`, `jap_task_collaborators`, `jap_comments`, `jap_notes`, `jap_time_entries`, `jap_activity_logs`, `jap_notifications`, `jap_share_links`, `jap_project_user_prefs`.
- **RLS (recomendado):** políticas por `user_id` membro do projeto ou `User.role = admin`; logs e deletes críticos só service role ou admin.

### 12.2 A criar / migrar para banco

| Item | Origem hoje | Ação Supabase |
|------|-------------|----------------|
| Matriz perfil × permissão | `mockConfiguracoes.ts` | Tabelas `japstation_roles`, `japstation_permissions`, `japstation_role_permissions`, `user_japstation_profile` |
| Head canônica | Regra de produto | Seed ou `profiles.is_japstation_head` / claim JWT para `maira.dpi@japura.com.br` |
| Macros | Front + mock | Colunas `eh_projeto_macro`, `projeto_macro_id` em `jap_projects` + índices |
| Acesso ao app JapStation (lista/convite) | `ConfigMembrosPage` + `team.routes.ts` | **Implementado:** `GET/POST/PATCH/DELETE /team/access*` sobre `app_access` + `users.role` (§2.8.3, §4.0) |
| Matriz Permissões (persistência) | `ConfigPermissoesPage` mock | Tabelas `japstation_*` ou `/api/japstation/config/*` quando existir |
| Arquivos (aba UI) | Sem modelo no Prisma | Tabela `jap_files` (ou storage Supabase + metadados) quando especificado |
| Papéis-template (aba UI) | Sem `jap_roles` | Tabela de templates por `projeto_id` quando especificado |
| Treinamentos | Front + `localStorage` | Tabelas **§3.16** + rotas **§4.15**; Slack conforme **§5.12** |
| Base de Conhecimento (Materiais) | Front + `localStorage` | Tabela **§3.17** + rotas **§4.16**; permissões conforme **§5.13** |

### 12.3 Auth

- Manter **`app_access`** / `japstation` no JAPHub; no Supabase Auth, replicar claim ou join em `user_japstation_profile` para o client ler permissões sem mock.

---

**Última atualização:** Março 2026  
**Versão do documento:** 3.8
