# JapStation — Manual do Backend

**Módulo:** Gestão de Projetos de Inovação  
**Versão:** 3.1  
**Data:** Março 2026  
**Status:** Modelos `Jap*` alinhados ao `schema.prisma` atual; permissões globais (Admin **ou** Head); macros e pendências explícitas.

Este documento descreve onde o JapStation se conecta ao JAPHub, entidades Prisma reais (`JapProject`, `JapTask`, …), rotas `/api/jap/*`, **matriz de permissões** (plataforma × projeto × protótipo) e **o que migrar para o Supabase** (perfis, papéis, `app_access`, macros).

---

## 1. Visão geral

O **JapStation** é o módulo do JAPHub dedicado à gestão de projetos de inovação. Objetivos:

- **Para o time:** Centralizar projetos, delegação por especialidade, visibilidade de carga de trabalho.
- **Para a diretoria:** Dashboard executivo, alertas de risco, relatórios exportáveis (inclusive link somente leitura sem login).

O backend precisará expor APIs para: **Projetos**, **Milestones**, **Tarefas**, **Time (membros e capacidade)**, **Notas**, **Arquivos**, **Papéis**, **Templates**, **Notificações**, **Relatórios** e **Log de atividade**.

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

### 2.4 Permissões globais do módulo (quem manda no “sistema”)

Regra de produto **definida em Março/2026**:

| Nível | Quem | O que pode |
|--------|------|------------|
| **Plataforma — permissões amplas** | **`User.role === 'admin'`** no JAPHub **ou** a **Head operacional** com e-mail canônico **`maira.dpi@japura.com.br`** (e, em demo, **`admin@japura.com.br`**) — *cada um destes grupos*, isoladamente | Alterar **matriz de permissões por perfil** (tela Configurações → Permissões), políticas que afetam **todos** os usuários do JapStation, e equivalentes no backend quando existirem. **Somente esses perfis** devem poder conceder/revocar “gerência da plataforma” no módulo. |
| **Acesso ao app** | Qualquer usuário com `app_access` / `appName: 'japstation'` **ou** `role === 'admin'` | Entrar no JapStation (`requireJapStationAccess` em `japstationAuth.ts`). |
| **Ações destrutivas globais** | Hoje: **`requireJapStationAdmin`** = apenas `req.user.role === 'admin'` | Ex.: `DELETE /api/jap/projects/:id`. **Recomendação:** evoluir para “admin **ou** Head (Maira)” quando o JWT trouxer claim `japstation_global_admin` ou `org_role === HEAD`. |

**Implementação atual no front (protótipo):**

- `ConfigPermissoesPage`: edição liberada para e-mails em lista canônica (`maira.dpi@japura.com.br`, `admin@japura.com.br`) **ou** `role` HEAD/ADMIN.
- `Projetos.tsx`: **criar projeto macro** só para Head/admin/gerente (heurística nome + e-mail + `role`); **criar projeto** “normal” para lista restrita (ex.: helena, maira, admin).
- `ProjetoDetalhe.tsx`: **admin** heurístico (`helena`, `maira`, `admin` no nome/e-mail ou `role === 'admin'`); **gerente** para editar projeto pai; **membros** editam módulos.

**Para Supabase / produção:** persistir um claim ou tabela `japstation_org_role` (`HEAD`, `MEMBER`, …) ligada ao `user_id`, e **não** depender só de string no e-mail. A Head Maira deve ser **seed** ou **flag** explícita.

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
| `somente_leitura` | Somente leitura |

**Matriz inicial mock** (`MOCK_ROLES`): Head tem todas; Diretora cria projeto + ver tudo; Desenvolvedor edita designado + leitura; Visualizador só leitura; Estagiário/Suporte sem flags até configurar.

**Supabase sugerido:** tabelas `japstation_roles` (id, key, name), `japstation_permissions` (id, key, label), `japstation_role_permissions` (role_id, permission_id), e `user_japstation_profile` (user_id, role_id, active).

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

---

## 3. Entidades e modelo de dados (Prisma)

Os modelos **`JapProject`**, **`JapTask`**, **`JapMilestone`**, **`JapNote`**, **`JapComment`**, etc. **já estão** em `backend/prisma/schema.prisma` (tabelas `jap_*`). Use esta secção como referência do **estado atual** e do que ainda é **só produto/UI** (arquivos, papéis-template, macros no `JapProject`, perfil `JapStationMember`). Relacionamentos com `User` usam o modelo `User` existente.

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
- **Módulos (subprojetos):** `projetoPaiId` preenchido = módulo. GET `/api/jap/projects` em geral retorna raízes (`projetoPaiId` nulo); módulos na tela do pai.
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

**Nota:** Tabela real **`jap_project_members`**. `atribuicao` (TEXT): valores da lista §3.3.1; múltiplas separadas por vírgula. POST/PATCH `/api/jap/projects/:id/members`.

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

Usado entre outros por **`POST /api/jap/reports/share-link`** (relatório somente leitura).

### 3.13 Preferências por projeto (`JapProjectUserPref`)

Favorito / pinned por usuário e projeto (ver **`PATCH /api/jap/projects/:id/prefs`** no backend).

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
- **Membros do projeto** (API `/api/jap/projects/:id/members`): regras por **`JapMemberRole`** e política de admin/gerente (§6); **membros “globais”** do módulo seguem matriz Head/admin quando houver rotas `/api/jap/config/*`.

---

## 4. Rotas da API sugeridas

Todas sob o prefixo **`/api/jap/projects`** ou **`/api/japstation`**, com `authenticateToken` e, onde aplicável, checagem de perfil (admin | manager | member | viewer).

### 4.1 Projetos

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects` | Listar (filtros: status, categoria, pm, membro; ordenação; paginação). Retorna apenas projetos raiz (`projetoPaiId` nulo). |
| GET | `/projects/:id` | Detalhe de um projeto (inclui módulos, membros, tarefas, notas, arquivos) |
| GET | `/projects/:id/modules` | Listar módulos (subprojetos) de um projeto |
| POST | `/projects` | Criar (apenas Gerente/Admin para projetos raiz; membros podem criar módulos) |
| PUT | `/projects/:id` | Atualizar (validação de permissão: módulos = todos membros; projetos pai = admin/gerente) |
| PATCH | `/projects/:id/status` | Alterar status (com motivo se pausado/cancelado) |
| PATCH | `/projects/:id/health` | Alterar saúde (NO_TRILHO | ATENCAO | EM_RISCO) |
| DELETE | `/projects/:id` | Excluir (apenas Admin) |
| GET | `/projects/:id/logs` | Log de atividade do projeto (filtrado por `refType` se fornecido) |

**Validações:**
- Projetos raiz só podem ser criados por admin/gerente.
- Módulos só podem ser criados por membros do projeto pai.
- Edição de status/saúde: módulos = todos membros; projetos pai = admin/gerente.

### 4.2 Milestones

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/milestones` | Listar milestones do projeto |
| POST | `/projects/:projectId/milestones` | Criar milestone |
| PUT | `/milestones/:id` | Atualizar (incl. reordenar) |
| PATCH | `/milestones/:id/status` | Marcar como concluído (se todas as tarefas estiverem concluídas) |
| POST | `/milestones/:id/reopen` | Reabrir (apenas Gerente/Admin, com justificativa) |

### 4.3 Tarefas

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/tasks` | Listar tarefas (filtros: milestone, status, prioridade, responsável, data; ordenação; paginação) |
| GET | `/tasks/:id` | Detalhe de uma tarefa (inclui notas, arquivos, dependências) |
| POST | `/projects/:projectId/tasks` | Criar tarefa |
| PUT | `/tasks/:id` | Atualizar |
| PATCH | `/tasks/:id/status` | Alterar status (respeitando fluxo e revisor) |
| POST | `/tasks/:id/dependencies` | Adicionar dependência (depends_on / blocks / related) |
| DELETE | `/tasks/:id/dependencies/:depId` | Remover dependência |
| POST | `/tasks/bulk-status` | Ações em massa (status, responsável, milestone, etc.) |

**Filtros de data:**
- `filterData`: TODAS | HOJE | ESTA_SEMANA | ESTE_MES | VENCIDAS | FUTURAS | RANGE
- Se `RANGE`: `filterDataInicio` e `filterDataFim` (datas)

### 4.4 Notas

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

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects/:projectId/members` | Listar membros do projeto (com estatísticas de tarefas ativas) |
| POST | `/projects/:projectId/members` | Adicionar membro ao projeto |
| PATCH | `/projects/:projectId/members/:userId` | Atualizar membro (role, atribuicao) |
| DELETE | `/projects/:projectId/members/:userId` | Remover membro do projeto |
| GET | `/members` | Listar membros do JapStation (com especialidade e ocupação) |
| GET | `/members/occupation` | Ocupação atual por membro (baseada em tarefas, projetos e complexidade) |
| GET | `/members/:userId/occupation` | Ocupação de um membro |
| POST | `/time-entries` | Registrar tempo (manual ou início/fim do timer) |
| GET | `/tasks/:taskId/time-entries` | Tempo registrado na tarefa |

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

### 4.14 Link somente leitura (dashboard executivo)

- Implementado no Prisma como **`JapShareLink`** (`jap_share_links`: `token`, `tipo`, `refId`, `expiresAt`). Ver `POST /api/jap/reports/share-link` e `GET /api/jap/reports/share/:token`.
- Rota **pública** (sem JWT): `GET /api/japstation/public/dashboard/:token` que retorna os dados do dashboard executivo se o token for válido e não expirado.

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

- **Rotas `/api/jap/config/members` (pendentes):** alinhar à política global — tipicamente **admin da plataforma ou Head** (§2.4), não confundir com **membros por projeto** (`/api/jap/projects/:id/members`), onde **GERENTE/ADMIN** do projeto aplicam.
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

---

## 6. Permissões granulares (consolidado)

Há **três camadas** (ver também §2.4–2.7):

| Camada | Onde vive | Quem decide |
|--------|-----------|-------------|
| **Plataforma JAPHub** | `User.role`, `app_access` (app `japstation`) | `requireJapStationAccess`, `requireJapStationAdmin` em `japstationAuth.ts` |
| **Permissões “do módulo” (matriz por perfil)** | Mock → futuro Supabase (`japstation_roles`, `user_japstation_profile`, …) | **Somente** admin da plataforma **ou** Head **`maira.dpi@japura.com.br`** (e demo `admin@japura.com.br`) — tela `ConfigPermissoesPage` |
| **Papel no projeto** | `jap_project_members.role` = `JapMemberRole` | Por projeto; regras de edição pai vs módulo no front (`ProjetoDetalhe`, `Projetos`) |

### 6.1 Papéis no projeto (`JapMemberRole`)

- **ADMIN / GERENTE:** Edição forte em **projeto pai**; gerir membros conforme API.
- **MEMBRO:** Edição de **módulos** e artefatos (tarefas, notas, arquivos) nos projetos em que está.
- **VISUALIZADOR:** Leitura.

### 6.2 Perfis organizacionais (HEAD, DIRETORA, …)

Não confundir com `JapMemberRole`. São perfis de **organização** no mock (`mockConfiguracoes.ts`) com `PermissionKey` (`criar_projetos`, `gerencia_plataforma`, …). **Head + admin** editam essa matriz.

### 6.3 Configurações do módulo (UI)

- **Membros / Permissões (matriz):** reservado a **admin plataforma + Head Maira** (definição atual).
- **Integrações / Meu perfil:** todos com acesso ao app (quando rotas existirem).

### 6.4 Implementação backend

- Hoje: **`requireJapStationAdmin`** em deletes globais = só `role === 'admin'`. **Evoluir** para incluir claim de Head quando o auth expuser isso.
- Controle fino: seeds `japstation.*` em `permissions` + middleware por rota, ou RLS no Supabase lendo `user_japstation_profile`.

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

- Documento de produto: JapStation – Documento de Produto (HTML fornecido).
- Permissões atuais: `backend/src/routes/permissions.ts`, `backend/prisma/schema.prisma` (AppAccess).
- Auth e redirect: `auth-app/src/pages/AppSelector.tsx`.
- Proxy: `proxy-server.js`, `start-unified.ps1`.
- Tipos TypeScript: `japstation-app/src/types/japstation.ts`.
- Manual do app (visão geral UI): `japstation-app/docs/JAPSTATION.md`.
- Implementações frontend: `japstation-app/src/pages/projeto/tabs/`.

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

**Rota afetada:** `GET /api/jap/team` (backend: `team.routes.ts`)

### 10.2 Configurações do Módulo

**Estrutura de permissões (atualizada v3):**
- **Matriz Permissões (módulo):** apenas **admin plataforma** + **Head** `maira.dpi@japura.com.br` (e demo `admin@japura.com.br`) — ver §2.4.
- **Membros globais (config):** conforme rota quando existir; hoje protótipo pode restringir igual à matriz.
- **Todos com acesso ao app:** Integrações e Meu Perfil (quando implementado).

**Novas rotas necessárias:**
- `GET /api/jap/config/members` - Listar membros (Admin/Gerente)
- `POST /api/jap/config/members` - Adicionar membro (Admin/Gerente)
- `PATCH /api/jap/config/members/:userId` - Atualizar membro (Admin/Gerente)
- `PATCH /api/jap/config/members/:userId/toggle-active` - Ativar/desativar (Admin/Gerente)
- `DELETE /api/jap/config/members/:userId` - Excluir membro (Admin/Gerente)
- `GET /api/jap/config/profile` - Obter perfil pessoal (próprio usuário)
- `PUT /api/jap/config/profile` - Atualizar perfil pessoal (próprio usuário)
- `GET /api/jap/config/integrations` - Listar integrações (todos)
- `POST /api/jap/config/integrations/:id/toggle` - Ativar/desativar integração (todos)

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
- ✅ Rota `/api/jap/team/workload` retorna `totalTarefas`, `totalProjetos`, `complexidadeMedia`, `percentual`
- ⚠️ Rotas de configurações (`/api/jap/config/*`) ainda não implementadas - necessário criar
- ⚠️ Modelo `JapStationMember` com campos de perfil pessoal ainda não existe no schema - necessário adicionar

### 10.4 Projetos macro e listagem (Março 2026)

- **Front:** aba **Macros** (`Projetos.tsx`), query `?macro=<id>` para drill-down; **Todos** exclui `ehProjetoMacro` e mostra apenas pais de primeiro nível não-macro.
- **Back/DB:** persistir `eh_projeto_macro`, `projeto_macro_id` (FK) em `jap_projects` + filtros nas rotas `GET /api/jap/projects` conforme aba do cliente.
- **Quem cria macro:** apenas perfis com poder de gerência (Head, admin plataforma, gerente na heurística atual do front).

### 10.5 Remoção de OKR

- Campo e textos de OKR removidos do app e do modelo; migração Prisma `20250320140000_remove_okr_vinculado`.

### 10.6 Permissões globais (Admin + Head Maira)

- Documentado em **§2.4** e **§6**. Tela **Configurações → Permissões:** edição apenas para **`maira.dpi@japura.com.br`**, **`admin@japura.com.br`**, `role` HEAD ou ADMIN (front: `ConfigPermissoesPage`).
- Backend: alinhar `requireJapStationAdmin` / rotas sensíveis a claims Supabase quando migrar.

---

## 11. Verificação de Compatibilidade e Quebras

### 11.1 Estrutura do Backend

**✅ Não quebrado:**
- Rotas existentes de projetos, tarefas, milestones continuam funcionando
- Sistema de permissões existente (`app_access`) continua válido
- Modelos Prisma existentes não foram alterados (apenas adições opcionais)

**⚠️ Pendências de implementação:**
- Rotas de configurações do módulo (`/api/jap/config/*`)
- Modelo `JapStationMember` com campos de perfil pessoal
- Rotas de integrações (`/api/jap/config/integrations/*`)

### 11.2 Frontend

**✅ Compatível:**
- Todas as mudanças no frontend são compatíveis com o backend atual
- Sistema de ocupação já implementado no backend (`team.routes.ts`)
- Remoções (Templates, Notificações) não afetam o backend

**✅ Estrutura preservada:**
- Nenhuma rota existente foi removida
- Nenhum modelo Prisma foi alterado de forma quebrante
- Todas as funcionalidades existentes continuam funcionando

### 11.3 Checklist de Implementação Backend

Para completar a implementação, é necessário:

- [ ] Criar modelo `JapStationMember` no schema Prisma com campos:
  - `apelido`, `dataAniversario`, `dataInicioEmpresa`, `status`, `active`
- [ ] Criar rotas de configurações (`/api/jap/config/*`):
  - [ ] `GET /api/jap/config/members` - Listar membros (**admin plataforma ou Head** — §2.4)
  - [ ] `POST /api/jap/config/members` - Adicionar membro (idem)
  - [ ] `PATCH /api/jap/config/members/:userId` - Atualizar membro (idem)
  - [ ] `PATCH /api/jap/config/members/:userId/toggle-active` - Ativar/desativar (idem)
  - [ ] `DELETE /api/jap/config/members/:userId` - Excluir membro (idem)
  - [ ] `GET /api/jap/config/profile` - Obter perfil pessoal (próprio usuário)
  - [ ] `PUT /api/jap/config/profile` - Atualizar perfil pessoal (próprio usuário)
  - [ ] `GET /api/jap/config/integrations` - Listar integrações (todos)
  - [ ] `POST /api/jap/config/integrations/:id/toggle` - Ativar/desativar integração (todos)
- [ ] Aplicar migration do Prisma para adicionar modelo `JapStationMember`
- [ ] Implementar middleware de verificação de permissões para rotas de configurações

**Nota:** O frontend já está preparado para consumir essas rotas quando forem implementadas.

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
| Config membros globais | `ConfigMembrosPage` | Rotas `/api/jap/config/members` ou tabela + RLS |
| Arquivos (aba UI) | Sem modelo no Prisma | Tabela `jap_files` (ou storage Supabase + metadados) quando especificado |
| Papéis-template (aba UI) | Sem `jap_roles` | Tabela de templates por `projeto_id` quando especificado |

### 12.3 Auth

- Manter **`app_access`** / `japstation` no JAPHub; no Supabase Auth, replicar claim ou join em `user_japstation_profile` para o client ler permissões sem mock.

---

**Última atualização:** Março 2026  
**Versão do documento:** 3.1
