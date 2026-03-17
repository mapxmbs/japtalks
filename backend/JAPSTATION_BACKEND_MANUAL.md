# JapStation — Manual do Backend

**Módulo:** Gestão de Projetos de Inovação  
**Versão:** 1.0  
**Data:** Março 2026  
**Status:** Planejamento / Implementação

Este documento descreve onde o JapStation se conecta ao JAPHub, quais entidades e rotas precisam ser criadas no backend, e como integrar com o sistema de permissões existente.

---

## 1. Visão geral

O **JapStation** é o módulo do JAPHub dedicado à gestão de projetos de inovação. Objetivos:

- **Para o time:** Centralizar projetos, delegação por especialidade, visibilidade de carga de trabalho.
- **Para a diretoria:** Dashboard executivo, alertas de risco, relatórios exportáveis (inclusive link somente leitura sem login).

O backend precisará expor APIs para: **Projetos**, **Milestones**, **Tarefas**, **Time (membros e capacidade)**, **Templates**, **Notificações**, **Relatórios** e **Log de atividade**.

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

Assim, no **Sistema Admin** (aba de permissões por usuário) deve existir um checkbox “JapStation”. Quem tiver esse app marcado verá o card no seletor de apps e poderá abrir o front do JapStation (ex.: `/japstation/`).

### 2.2 Autenticação

- O front do JapStation (Vite/React) roda em outra origem (ex.: porta 5179 ou path `/japstation/` atrás do proxy).
- O auth-app envia token e user via query `?auth=<base64>` ao redirecionar para o JapStation, como já faz para JAPLog e JAPFinance.
- Todas as rotas da API do JapStation devem usar o **mesmo** `authenticateToken` (JWT) do backend existente. Não é necessário novo login.

### 2.3 Proxy e URL

- No **proxy** (`proxy-server.js`): adicionar rota `/japstation` → app na porta **5179** (ou a porta escolhida).
- No **auth-app** (AppSelector): ao clicar no card “JapStation”, redirecionar para `/japstation/` (modo unificado) ou `http://localhost:5179/japstation` (modo direto).

Nenhuma alteração no backend é necessária para o proxy; apenas no front e nos scripts de start.

---

## 3. Entidades e modelo de dados (Prisma)

As entidades abaixo devem ser criadas no `schema.prisma` e aplicadas via migration (ou SQL manual no Supabase). Relacionamentos com `User` usam o modelo `User` já existente.

### 3.1 User (estender ou usar tabela separada de “perfil JapStation”)

O documento de produto fala em **especialidade principal**, **especialidades secundárias** e **capacidade semanal (horas)** por membro. Duas opções:

- **Opção A:** Adicionar colunas na tabela `User` (ou em uma tabela `UserProfile` já existente), por exemplo:  
  `japstation_specialty_main`, `japstation_specialties_secondary` (JSON array), `japstation_capacity_weekly_hours`.
- **Opção B:** Criar modelo `JapStationMember` com `userId`, `specialtyMain`, `specialtiesSecondary` (JSON), `capacityWeeklyHours`, `role` (admin | manager | member | viewer).

Recomendação: **Opção B** para não poluir o `User` global e permitir que o mesmo usuário tenha um perfil específico no JapStation.

### 3.2 Project

```prisma
model JapStationProject {
  id                    String   @id @default(uuid())
  code                  String   @unique  // ex: JAP-2026-007
  name                  String
  descriptionShort     String?  @map("description_short")
  descriptionFull      String?  @map("description_full")   // rich text
  coverUrl              String?  @map("cover_url")
  category              String?  // Produto, Infra, Processo, etc.
  tags                 String[]  // array ou JSON
  status                String   // draft | not_started | planning | in_progress | in_review | paused | completed | cancelled
  health                String?  // on_track | attention | at_risk
  startDate             DateTime @map("start_date")
  plannedEndDate        DateTime @map("planned_end_date")
  hardDeadline          DateTime? @map("hard_deadline")
  recurrence            String?  // unique | monthly | quarterly
  pauseCancelReason     String?  @map("pause_cancel_reason")
  objective             String?
  okrLinked             String?  @map("okr_linked")
  hypothesis            String?  // rich text
  successCriteria       Json?    @map("success_criteria")  // array de strings
  risks                 Json?    // array de { description, level }
  externalDependencies  String?  @map("external_dependencies")
  budgetEstimated       Decimal? @map("budget_estimated")  @db.Decimal(14, 2)
  budgetActual          Decimal? @map("budget_actual")     @db.Decimal(14, 2)
  costCenter            String?  @map("cost_center")
  pmId                  String   @map("pm_id")
  clientInternal        String?  @map("client_internal")
  customFields          Json?    @map("custom_fields")
  templateSourceId      String?  @map("template_source_id")
  createdAt             DateTime @default(now()) @map("created_at")
  updatedAt             DateTime @updatedAt @map("updated_at")

  pm                    User     @relation("JapStationProjectPM", fields: [pmId], references: [id])
  members               JapStationProjectMember[]
  milestones            JapStationMilestone[]
  tasks                 JapStationTask[]
  activityLogs          JapStationActivityLog[]

  @@map("jap_station_projects")
}
```

### 3.3 JapStationProjectMember

```prisma
model JapStationProjectMember {
  id          String   @id @default(uuid())
  projectId   String   @map("project_id")
  userId      String   @map("user_id")
  role        String   // member | stakeholder
  createdAt   DateTime @default(now()) @map("created_at")

  project     JapStationProject @relation(fields: [projectId], references: [id], onDelete: Cascade)
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([projectId, userId])
  @@map("jap_station_project_members")
}
```

### 3.4 Milestone

```prisma
model JapStationMilestone {
  id             String   @id @default(uuid())
  projectId      String   @map("project_id")
  name           String
  orderIndex     Int      @map("order_index")
  parallelWithId String?  @map("parallel_with_id")  // outro milestone para execução paralela
  startDate      DateTime? @map("start_date")
  endDate        DateTime? @map("end_date")
  status         String   // not_started | in_progress | completed
  createdAt      DateTime @default(now()) @map("created_at")
  updatedAt      DateTime @updatedAt @map("updated_at")

  project        JapStationProject @relation(fields: [projectId], references: [id], onDelete: Cascade)
  parallelWith   JapStationMilestone? @relation("ParallelMilestones", fields: [parallelWithId], references: [id])
  tasks         JapStationTask[]

  @@map("jap_station_milestones")
}
```

### 3.5 Task

```prisma
model JapStationTask {
  id                String   @id @default(uuid())
  projectId         String   @map("project_id")
  milestoneId       String   @map("milestone_id")
  parentTaskId      String?   @map("parent_task_id")  // para subtarefas
  title             String
  description       String?  // rich text
  checklist         Json?    // array de { label, done }
  status            String   // not_started | in_progress | in_review | blocked | completed | cancelled
  priority          String   // low | medium | high | critical
  assigneeId        String?   @map("assignee_id")
  reviewerId        String?   @map("reviewer_id")
  requiredSpecialty String?   @map("required_specialty")
  startDate         DateTime? @map("start_date")
  dueDate           DateTime? @map("due_date")
  estimatedHours    Decimal?  @map("estimated_hours")   @db.Decimal(10, 2)
  actualHours       Decimal?  @map("actual_hours")     @db.Decimal(10, 2)
  customFields      Json?    @map("custom_fields")
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  project           JapStationProject @relation(fields: [projectId], references: [id], onDelete: Cascade)
  milestone         JapStationMilestone @relation(fields: [milestoneId], references: [id], onDelete: Cascade)
  parentTask        JapStationTask?  @relation("Subtasks", fields: [parentTaskId], references: [id], onDelete: SetNull)
  subtasks          JapStationTask[] @relation("Subtasks")
  assignee          User?    @relation("JapStationTaskAssignee", fields: [assigneeId], references: [id])
  reviewer          User?    @relation("JapStationTaskReviewer", fields: [reviewerId], references: [id])
  dependsOn         JapStationTaskDependency[] @relation("TaskDependsOn")
  blockedBy         JapStationTaskDependency[] @relation("TaskBlockedBy")
  timeEntries       JapStationTimeEntry[]
  activityLogs      JapStationActivityLog[]

  @@map("jap_station_tasks")
}

model JapStationTaskDependency {
  id           String @id @default(uuid())
  taskId       String @map("task_id")       // tarefa que depende
  dependsOnId  String @map("depends_on_id") // tarefa da qual depende
  type         String // blocks | related
  createdAt    DateTime @default(now()) @map("created_at")

  task         JapStationTask @relation("TaskDependsOn", fields: [taskId], references: [id], onDelete: Cascade)
  dependsOn    JapStationTask @relation("TaskBlockedBy", fields: [dependsOnId], references: [id], onDelete: Cascade)

  @@unique([taskId, dependsOnId])
  @@map("jap_station_task_dependencies")
}
```

### 3.6 TimeEntry (tempo realizado)

```prisma
model JapStationTimeEntry {
  id           String   @id @default(uuid())
  taskId       String   @map("task_id")
  userId       String   @map("user_id")
  startedAt    DateTime @map("started_at")
  endedAt      DateTime? @map("ended_at")
  durationMins Int?     @map("duration_mins")
  manual       Boolean  @default(false)
  createdAt    DateTime @default(now()) @map("created_at")

  task         JapStationTask @relation(fields: [taskId], references: [id], onDelete: Cascade)
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("jap_station_time_entries")
}
```

### 3.7 ActivityLog (auditoria imutável)

```prisma
model JapStationActivityLog {
  id           String   @id @default(uuid())
  projectId    String?  @map("project_id")
  refType      String   @map("ref_type")   // project | milestone | task
  refId        String   @map("ref_id")
  action       String   // created | updated | status_changed | etc.
  authorId     String   @map("author_id")
  oldValue     Json?    @map("old_value")
  newValue     Json?    @map("new_value")
  metadata     Json?    // ex: motivo da alteração de prazo hard
  createdAt    DateTime @default(now()) @map("created_at")

  project      JapStationProject? @relation(fields: [projectId], references: [id], onDelete: SetNull)
  author       User     @relation(fields: [authorId], references: [id], onDelete: Cascade)

  @@index([projectId, createdAt])
  @@index([refType, refId])
  @@map("jap_station_activity_logs")
}
```

### 3.8 Relação com User

No modelo `User` existente, adicionar as relações inversas:

```prisma
// Dentro do model User:
japStationProjectsAsPm    JapStationProject[]     @relation("JapStationProjectPM")
japStationProjectMembers  JapStationProjectMember[]
japStationTasksAsAssignee  JapStationTask[]        @relation("JapStationTaskAssignee")
japStationTasksAsReviewer JapStationTask[]        @relation("JapStationTaskReviewer")
japStationTimeEntries     JapStationTimeEntry[]
japStationActivityLogs    JapStationActivityLog[]
```

E, se usar perfil específico:

```prisma
model JapStationMember {
  id                    String   @id @default(uuid())
  userId                String   @unique @map("user_id")
  specialtyMain         String?   @map("specialty_main")
  specialtiesSecondary  Json?     @map("specialties_secondary")  // string[]
  capacityWeeklyHours   Decimal?  @map("capacity_weekly_hours")  @db.Decimal(6, 2)
  role                  String   // admin | manager | member | viewer
  createdAt             DateTime @default(now()) @map("created_at")
  updatedAt             DateTime @updatedAt @map("updated_at")

  user                  User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("jap_station_members")
}
```

---

## 4. Rotas da API sugeridas

Todas sob o prefixo **`/api/japstation`**, com `authenticateToken` e, onde aplicável, checagem de perfil (admin | manager | member | viewer).

### 4.1 Projetos

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/projects` | Listar (filtros: status, categoria, pm, membro; ordenação; paginação) |
| GET | `/projects/:id` | Detalhe de um projeto |
| POST | `/projects` | Criar (apenas Gerente/Admin) |
| PUT | `/projects/:id` | Atualizar |
| PATCH | `/projects/:id/status` | Alterar status (com motivo se pausado/cancelado) |
| PATCH | `/projects/:id/health` | Alterar saúde (on_track | attention | at_risk) |
| DELETE | `/projects/:id` | Excluir (apenas Admin) |
| GET | `/projects/:id/activity` | Log de atividade do projeto |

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
| GET | `/projects/:projectId/tasks` | Listar tarefas (filtros: milestone, status, responsável) |
| GET | `/tasks/:id` | Detalhe de uma tarefa |
| POST | `/projects/:projectId/tasks` | Criar tarefa |
| PUT | `/tasks/:id` | Atualizar |
| PATCH | `/tasks/:id/status` | Alterar status (respeitando fluxo e revisor) |
| POST | `/tasks/:id/dependencies` | Adicionar dependência (depends_on / blocks / related) |
| DELETE | `/tasks/:id/dependencies/:depId` | Remover dependência |
| POST | `/tasks/bulk-status` | Ações em massa (status, responsável, milestone, etc.) |

### 4.4 Time / Capacidade

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/members` | Listar membros do JapStation (com especialidade e capacidade) |
| GET | `/members/occupation` | Ocupação atual por membro (horas estimadas abertas / capacidade semanal) |
| GET | `/members/:userId/occupation` | Ocupação de um membro |
| POST | `/time-entries` | Registrar tempo (manual ou início/fim do timer) |
| GET | `/tasks/:taskId/time-entries` | Tempo registrado na tarefa |

### 4.5 Templates

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/templates` | Listar templates de projeto |
| GET | `/templates/:id` | Detalhe (milestones e tarefas modelo) |
| POST | `/templates` | Criar template (Admin/Gerente) |
| POST | `/projects/from-template/:templateId` | Criar projeto a partir do template |

### 4.6 Relatórios e dashboard

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/dashboard/summary` | KPIs: projetos ativos, atrasados, tarefas abertas, prazos vencidos, sobrecarregados, marcos próximos |
| GET | `/dashboard/executive` | Dados para o dashboard executivo (pode ser consumido por link público com token) |
| GET | `/reports/project/:projectId` | Relatório por projeto |
| GET | `/reports/team-performance` | Desempenho do time (entregas no prazo, horas est. vs real) |
| GET | `/reports/export` | Exportação PDF/CSV (query params: tipo, projeto, período) |

### 4.7 Notificações

- Reutilizar o sistema de **notificações** existente do JAPHub (`/api/notifications`). Criar um **resourceType** específico, por exemplo `japstation_project`, `japstation_task`, e disparar eventos quando:
  - tarefa atribuída;
  - prazo próximo (1, 3, 7 dias);
  - tarefa atrasada;
  - dependência desbloqueada;
  - status do projeto alterado;
  - saúde do projeto → em risco;
  - milestone concluído.

### 4.8 Link somente leitura (dashboard executivo)

- Gerar um **token** por projeto ou global (ex.: UUID) armazenado em tabela `JapStationShareToken` com `projectId` (ou null = todos), `expiresAt`, `createdById`.
- Rota **pública** (sem JWT): `GET /api/japstation/public/dashboard/:token` que retorna os dados do dashboard executivo se o token for válido e não expirado.

---

## 5. Regras de negócio a implementar no backend

- **Projeto:** Só pode ser ativado (sair de rascunho) com nome, datas, ao menos um membro e ao menos um milestone. Alteração de **prazo hard** exige campo “motivo” gravado no log.
- **Conclusão de projeto:** Só permitir status “Concluído” se todos os milestones estiverem concluídos.
- **Milestone:** Só pode ser marcado como concluído se todas as tarefas estiverem Concluídas ou Canceladas. Ordem sequencial: milestone N só pode ser iniciado se N-1 estiver concluído (exceto se marcado como paralelo).
- **Tarefa:** Fluxo de status obrigatório (Não Iniciada → Em Andamento → Em Revisão → Concluída). Apenas o usuário em **Revisado por** pode mudar de Em Revisão para Concluída. Checklist obrigatório antes de ir para Em Revisão. Dependências: validar anti-ciclo; tarefa dependente fica Bloqueada até a pai ser concluída.
- **Prazos em cascata:** Prazo da tarefa ≤ prazo do milestone ≤ prazo do projeto. Data de início ≤ prazo.
- **Aviso de sobrecarga:** Ao atribuir tarefa, se ocupação do membro > 100%, retornar aviso (não bloquear).
- **Log de atividade:** Todas as ações críticas devem gerar registro imutável (quem, o quê, quando, valor anterior, valor novo).

---

## 6. Permissões granulares (opcional)

O documento de produto define perfis **Admin**, **Gerente**, **Membro** e **Visualizador**. Se quiser controle fino por permissão (como no vehicle.*), pode:

- Adicionar em `seedDefinitions` (ou equivalente) as keys `japstation.projects.create`, `japstation.projects.edit`, `japstation.tasks.create`, `japstation.reports.view`, etc.
- Usar uma tabela de perfil por usuário (ex.: `JapStationMember.role`) e, nas rotas, chamar um middleware `requireJapStationRole(['admin', 'manager'])` que lê esse perfil.

Na **primeira fase**, apenas o acesso ao app (japstation em `app_access`) pode ser suficiente; os perfis podem ser apenas “quem é PM do projeto” vs “membro” vs “visualizador” armazenados na relação projeto–usuário.

---

## 7. Ordem sugerida de implementação

1. **Permissão de app:** Incluir `japstation` em GET/POST permissions e no front (auth-app + sistema_admin). Nenhuma tabela nova.
2. **Tabelas Prisma:** JapStationMember (perfil), JapStationProject, JapStationProjectMember, JapStationMilestone, JapStationTask, JapStationTaskDependency, JapStationTimeEntry, JapStationActivityLog. Aplicar migration.
3. **Rotas básicas:** Projetos (CRUD), milestones (CRUD), tarefas (CRUD) e validações mínimas de regra de negócio.
4. **Time e capacidade:** Membros, ocupação, time entries.
5. **Templates:** Modelo de template e “criar projeto a partir de template”.
6. **Dashboard e relatórios:** Summary, executive, export.
7. **Notificações:** Integrar com `/api/notifications` e disparos nos eventos descritos.
8. **Link público:** Token e rota pública do dashboard executivo.

---

## 8. Referências

- Documento de produto: JapStation – Documento de Produto (HTML fornecido).
- Permissões atuais: `backend/src/routes/permissions.ts`, `backend/prisma/schema.prisma` (AppAccess).
- Auth e redirect: `auth-app/src/pages/AppSelector.tsx`.
- Proxy: `proxy-server.js`, `start-unified.ps1`.
