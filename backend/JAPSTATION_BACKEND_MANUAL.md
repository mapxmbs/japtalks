# JapStation — Manual do Backend

**Módulo:** Gestão de Projetos de Inovação  
**Versão:** 2.0  
**Data:** Março 2026  
**Status:** Implementação em andamento

Este documento descreve onde o JapStation se conecta ao JAPHub, quais entidades e rotas precisam ser criadas no backend, e como integrar com o sistema de permissões existente. **Atualizado com base nas implementações reais do frontend e regras de negócio definidas.**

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

---

## 3. Entidades e modelo de dados (Prisma)

As entidades abaixo devem ser criadas no `schema.prisma` e aplicadas via migration (ou SQL manual no Supabase). Relacionamentos com `User` usam o modelo `User` já existente.

### 3.1 User (estender ou usar tabela separada de "perfil JapStation")

O documento de produto fala em **especialidade principal**, **especialidades secundárias** e **ocupação baseada em tarefas, projetos e complexidade** por membro. Duas opções:

- **Opção A:** Adicionar colunas na tabela `User` (ou em uma tabela `UserProfile` já existente), por exemplo:  
  `japstation_specialty_main`, `japstation_specialties_secondary` (JSON array), `japstation_apelido`, `japstation_data_aniversario`, `japstation_data_inicio_empresa`, `japstation_status`.
- **Opção B:** Criar modelo `JapStationMember` com `userId`, `specialtyMain`, `specialtiesSecondary` (JSON), `apelido`, `dataAniversario`, `dataInicioEmpresa`, `status`, `role` (admin | manager | member | viewer), `active` (boolean).

**Recomendação: Opção B** para não poluir o `User` global e permitir que o mesmo usuário tenha um perfil específico no JapStation.

**Nota importante:** O sistema de ocupação foi alterado de **horas semanais** para **baseado em quantidade de tarefas, projetos e nível de complexidade**. Não há mais campo de capacidade em horas.

### 3.2 Project

```prisma
model JapStationProject {
  id                    String   @id @default(uuid())
  codigoInterno         String   @unique @map("codigo_interno")  // ex: JAP-2026-007
  nome                  String
  descricaoCurta        String?  @map("descricao_curta")
  descricaoCompleta     String?  @map("descricao_completa")   // rich text
  status                String   // BACKLOG_IDEIAS | ANALISE_MAPEAMENTO_DOR | ARQUITETURA_SOLUCAO | DESIGN_UX_PROTOTIPACAO | PLANEJAMENTO_TECNICO | DESENVOLVIMENTO | AUTOMACOES_INTEGRACOES | CODE_REVIEW | TESTES | DEPLOY | MONITORAMENTO_MELHORIAS | PAUSADO | CANCELADO
  saude                 String?  // NO_TRILHO | ATENCAO | EM_RISCO
  prioridade            String   @default("MEDIA")  // BAIXA | MEDIA | ALTA | CRITICA
  visibilidade          String   @default("TIME")  // TIME | RESTRITO | ADMINS
  dataInicio            DateTime? @map("data_inicio")
  dataTerminoPlanejada  DateTime? @map("data_termino_planejada")
  prazoHard             DateTime? @map("prazo_hard")
  categoria              String?  // Produto, Infra, Processo, etc.
  tags                   String[]  // array ou JSON
  setores                String[]  // array ou JSON
  complexidade           String?  // Baixa, Média, Alta
  ferramentas            String[]  // array ou JSON
  stakeholders           String[]  // array ou JSON
  orcamentoLancamento    Decimal? @map("orcamento_lancamento")  @db.Decimal(14, 2)
  custoManutencao        Decimal? @map("custo_manutencao")     @db.Decimal(14, 2)
  objetivo               String?
  okrVinculado           String?  @map("okr_vinculado")
  criteriosSucesso       Json?    @map("criterios_sucesso")  // array de strings
  riscos                 Json?    // array de { description, level }
  orcamentoEstimado      Decimal? @map("orcamento_estimado")  @db.Decimal(14, 2)
  orcamentoRealizado     Decimal? @map("orcamento_realizado")     @db.Decimal(14, 2)
  clienteInterno         String?  @map("cliente_interno")
  camposCustomizados     Json?    @map("campos_customizados")
  templateOrigemId       String?  @map("template_origem_id")
  corCard                String?  @map("cor_card")  // yellow, green, blue, red, purple, pink, orange
  projetoPaiId           String?  @map("projeto_pai_id")  // Para módulos (subprojetos)
  repositoriosGithub     Json?    @map("repositorios_github")  // array de { url: string, descricao?: string }
  pmId                   String   @map("pm_id")
  criadoEm               DateTime @default(now()) @map("criado_em")
  atualizadoEm           DateTime @updatedAt @map("atualizado_em")

  pm                    User     @relation("JapStationProjectPM", fields: [pmId], references: [id])
  projetoPai            JapStationProject? @relation("ProjectModules", fields: [projetoPaiId], references: [id])
  modulos                JapStationProject[] @relation("ProjectModules")
  members               JapStationProjectMember[]
  milestones            JapStationMilestone[]
  tasks                 JapStationTask[]
  notes                 JapStationNote[]
  files                 JapStationFile[]
  activityLogs          JapStationActivityLog[]

  @@map("jap_projects")
}
```

**Notas importantes:**
- **Módulos (subprojetos):** Quando `projetoPaiId` está preenchido, o projeto é um módulo. A listagem GET `/api/jap/projects` retorna apenas projetos raiz (`projetoPaiId` nulo). Módulos são listados na tela do projeto pai.
- **Permissões de edição:**
  - **Módulos:** Todos os membros do projeto podem editar status, saúde e outras informações.
  - **Projetos pai:** Apenas admin ou gerente podem editar.
- **Repositórios GitHub:** Array JSON opcional de objetos `{ url: string, descricao?: string }`.

### 3.3 JapStationProjectMember

```prisma
model JapStationProjectMember {
  id          String   @id @default(uuid())
  projetoId   String   @map("projeto_id")
  userId      String   @map("user_id")
  role        String   @default("MEMBRO")  // ADMIN | GERENTE | MEMBRO | VISUALIZADOR
  atribuicao  String?  // Responsabilidades do membro (pode conter múltiplas, separadas por vírgula)
  createdAt   DateTime @default(now()) @map("created_at")

  projeto     JapStationProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([projetoId, userId])
  @@map("jap_project_members")
}
```

**Nota para implementação atual (JAPHub):** A tabela real em uso é `jap_project_members`, com coluna opcional `atribuicao` (TEXT). O front-end envia um dos valores da lista de responsabilidades abaixo ao adicionar/editar membro (POST/PATCH `/api/jap/projects/:id/members`). Esses valores são **dados reais** e devem ser mantidos quando o backend estiver completo.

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

### 3.4 Milestone

```prisma
model JapStationMilestone {
  id             String   @id @default(uuid())
  projetoId      String   @map("projeto_id")
  nome           String
  ordem          Int      @default(0)
  paraleloComId  String?  @map("paralelo_com_id")  // outro milestone para execução paralela
  dataInicio     DateTime? @map("data_inicio")
  dataFim        DateTime? @map("data_fim")
  status         String   @default("NAO_INICIADO")  // BLOQUEADO | NAO_INICIADO | EM_ANDAMENTO | CONCLUIDO
  criadoEm       DateTime @default(now()) @map("criado_em")
  atualizadoEm   DateTime @updatedAt @map("atualizado_em")

  projeto        JapStationProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  paraleloCom    JapStationMilestone? @relation("ParallelMilestones", fields: [paraleloComId], references: [id])
  tasks         JapStationTask[]

  @@map("jap_milestones")
}
```

### 3.5 Task

```prisma
model JapStationTask {
  id                String   @id @default(uuid())
  projetoId         String   @map("projeto_id")
  milestoneId       String?  @map("milestone_id")
  taskPaiId         String?  @map("task_pai_id")  // para subtarefas
  titulo            String
  descricao         String?  // rich text
  checklist         Json?    // array de { id?: string, label: string, done: boolean }
  status            String   @default("NAO_INICIADA")  // NAO_INICIADA | EM_ANDAMENTO | EM_REVISAO | BLOQUEADA | CONCLUIDA | CANCELADA
  prioridade        String   @default("MEDIA")  // BAIXA | MEDIA | ALTA | CRITICA
  responsavelId     String?  @map("responsavel_id")
  revisadoPorId     String?  @map("revisado_por_id")
  especialidadeRequerida String? @map("especialidade_requerida")
  dataInicio        DateTime? @map("data_inicio")
  prazo             DateTime? @map("prazo")
  estimativaHoras   Decimal?  @map("estimativa_horas")   @db.Decimal(10, 2)
  horasRealizadas   Decimal?  @map("horas_realizadas")     @db.Decimal(10, 2)
  camposCustomizados Json?    @map("campos_customizados")
  tags              String[]  // array ou JSON
  criadoEm          DateTime @default(now()) @map("criado_em")
  atualizadoEm      DateTime @updatedAt @map("atualizado_em")

  projeto           JapStationProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  milestone         JapStationMilestone? @relation(fields: [milestoneId], references: [id], onDelete: SetNull)
  taskPai           JapStationTask?  @relation("Subtasks", fields: [taskPaiId], references: [id], onDelete: SetNull)
  subtasks          JapStationTask[] @relation("Subtasks")
  responsavel       User?    @relation("JapStationTaskResponsavel", fields: [responsavelId], references: [id])
  revisadoPor       User?    @relation("JapStationTaskRevisadoPor", fields: [revisadoPorId], references: [id])
  dependsOn         JapStationTaskDependency[] @relation("TaskDependsOn")
  blockedBy         JapStationTaskDependency[] @relation("TaskBlockedBy")
  timeEntries       JapStationTimeEntry[]
  notes             JapStationTaskNote[]
  activityLogs      JapStationActivityLog[]

  @@map("jap_tasks")
}

model JapStationTaskDependency {
  id           String @id @default(uuid())
  taskId       String @map("task_id")       // tarefa que depende
  dependeDeId  String @map("depende_de_id") // tarefa da qual depende
  tipo         String @default("blocks")  // blocks | related
  criadoEm     DateTime @default(now()) @map("criado_em")

  task         JapStationTask @relation("TaskDependsOn", fields: [taskId], references: [id], onDelete: Cascade)
  dependeDe    JapStationTask @relation("TaskBlockedBy", fields: [dependeDeId], references: [id], onDelete: Cascade)

  @@unique([taskId, dependeDeId])
  @@map("jap_task_dependencies")
}
```

### 3.6 Note (Notas do projeto)

```prisma
model JapStationNote {
  id           String   @id @default(uuid())
  projetoId    String   @map("projeto_id")
  autorId      String   @map("autor_id")
  titulo       String?
  conteudo     String   // rich text
  visibilidade String   @default("TODOS")  // TODOS | TIME_INTERNO | PRIVADO
  relevancia   String   @default("MEDIA")  // ALTA | MEDIA | BAIXA (OBRIGATÓRIO na criação)
  pinned       Boolean  @default(false)
  categoria    String?
  criadoEm     DateTime @default(now()) @map("criado_em")
  atualizadoEm DateTime @updatedAt @map("atualizado_em")

  projeto      JapStationProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  autor        User     @relation(fields: [autorId], references: [id], onDelete: Cascade)

  @@map("jap_notes")
}
```

**Regras de negócio:**
- **Relevância é obrigatória** na criação da nota (ALTA, MEDIA ou BAIXA).
- Cards de notas devem exibir cores baseadas na relevância:
  - **ALTA:** Vermelho (bg-red-50, border-red-200)
  - **MEDIA:** Amarelo (bg-amber-50, border-amber-200)
  - **BAIXA:** Verde (bg-emerald-50, border-emerald-200)
- Notas podem ser fixadas (`pinned: true`).
- Notas podem ser associadas a tarefas (ver `JapStationTaskNote` abaixo).

### 3.7 TaskNote (Notas dentro de tarefas)

```prisma
model JapStationTaskNote {
  id           String   @id @default(uuid())
  taskId       String   @map("task_id")
  autorId      String   @map("autor_id")
  conteudo     String
  relevancia   String   @default("MEDIA")  // ALTA | MEDIA | BAIXA (OBRIGATÓRIO na criação)
  criadoEm     DateTime @default(now()) @map("criado_em")

  task         JapStationTask @relation(fields: [taskId], references: [id], onDelete: Cascade)
  autor        User     @relation(fields: [autorId], references: [id], onDelete: Cascade)

  @@map("jap_task_notes")
}
```

**Regras de negócio:**
- **Relevância é obrigatória** na criação da nota de tarefa.
- Mesmas cores de exibição que as notas do projeto.

### 3.8 File (Arquivos e pastas)

```prisma
model JapStationFile {
  id           String   @id @default(uuid())
  projetoId    String   @map("projeto_id")
  nome         String
  tipo         String   // documento | imagem | codigo | arquivo | pasta
  tamanho      String?  // ex: "2.4 MB"
  pastaId      String?  @map("pasta_id")  // ID da pasta pai (null = raiz)
  fileUrl      String?  @map("file_url")  // URL do arquivo (null para pastas)
  autorId      String   @map("autor_id")
  criadoEm     DateTime @default(now()) @map("criado_em")
  atualizadoEm DateTime @updatedAt @map("atualizado_em")

  projeto      JapStationProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)
  autor        User     @relation(fields: [autorId], references: [id], onDelete: Cascade)
  pasta        JapStationFile? @relation("FileFolders", fields: [pastaId], references: [id], onDelete: SetNull)
  arquivos     JapStationFile[] @relation("FileFolders")

  @@map("jap_files")
}
```

**Regras de negócio:**
- **Todos os usuários** podem fazer upload, criar pastas, editar e excluir arquivos/pastas.
- **Drag-and-drop:** Arquivos e pastas podem ser arrastados para dentro de outras pastas.
- **Validação:** Uma pasta não pode ser movida para dentro de si mesma ou de qualquer subpasta.
- **Tipos de arquivo:** documento, imagem, codigo, arquivo, pasta.

### 3.9 Role (Papéis do projeto)

```prisma
model JapStationRole {
  id                String   @id @default(uuid())
  projetoId         String   @map("projeto_id")
  titulo            String
  objetivo          String?
  responsabilidades String[]  // array de strings
  entregaveis       String[]  // array de strings
  categoria         String?  // estrategia | design | tecnico | desenvolvimento | operacao | gestao
  criadoEm          DateTime @default(now()) @map("criado_em")
  atualizadoEm      DateTime @updatedAt @map("atualizado_em")

  projeto           JapStationProject @relation(fields: [projetoId], references: [id], onDelete: Cascade)

  @@map("jap_roles")
}
```

**Nota:** Os papéis são templates/configurações do projeto, não atribuições de membros. As atribuições de membros são feitas via `JapStationProjectMember.atribuicao`.

### 3.10 TimeEntry (tempo realizado)

```prisma
model JapStationTimeEntry {
  id           String   @id @default(uuid())
  taskId       String   @map("task_id")
  userId       String   @map("user_id")
  inicio       DateTime @map("inicio")
  fim          DateTime? @map("fim")
  duracaoMinutos Int?     @map("duracao_minutos")
  lancadoManualmente Boolean  @default(false) @map("lancado_manualmente")
  criadoEm     DateTime @default(now()) @map("criado_em")

  task         JapStationTask @relation(fields: [taskId], references: [id], onDelete: Cascade)
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("jap_time_entries")
}
```

### 3.11 ActivityLog (auditoria imutável)

```prisma
model JapStationActivityLog {
  id           String   @id @default(uuid())
  projetoId    String?  @map("projeto_id")
  refType      String   @map("ref_type")   // project | milestone | task | note | file | member | role
  refId        String   @map("ref_id")
  tipoAcao     String   @map("tipo_acao")  // criacao | edicao | exclusao | conclusao | atribuicao | alteracao
  autorId      String   @map("autor_id")
  valorAnterior Json?    @map("valor_anterior")
  valorNovo    Json?    @map("valor_novo")
  metadata     Json?    // ex: motivo da alteração de prazo hard
  criadoEm     DateTime @default(now()) @map("criado_em")

  projeto      JapStationProject? @relation(fields: [projetoId], references: [id], onDelete: SetNull)
  autor        User     @relation(fields: [autorId], references: [id], onDelete: Cascade)

  @@index([projetoId, criadoEm])
  @@index([refType, refId])
  @@map("jap_activity_logs")
}
```

**Regras de negócio:**
- **Filtro por aba:** Os logs devem ser filtrados por `refType` para exibir apenas os logs relevantes a cada aba:
  - `project`, `milestone` → Visão Geral
  - `task` → Tarefas
  - `note` → Notas
  - `file` → Arquivos
  - `member` → Time
  - `role` → Papéis
- **Aba Log:** Mostra todos os logs do projeto, sem filtro.

### 3.12 Relação com User

No modelo `User` existente, adicionar as relações inversas:

```prisma
// Dentro do model User:
japStationProjectsAsPm    JapStationProject[]     @relation("JapStationProjectPM")
japStationProjectMembers  JapStationProjectMember[]
japStationTasksAsResponsavel  JapStationTask[]        @relation("JapStationTaskResponsavel")
japStationTasksAsRevisadoPor JapStationTask[]        @relation("JapStationTaskRevisadoPor")
japStationNotes           JapStationNote[]
japStationTaskNotes       JapStationTaskNote[]
japStationFiles           JapStationFile[]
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
  apelido               String?   // Apelido do usuário
  dataAniversario       DateTime? @map("data_aniversario")
  dataInicioEmpresa     DateTime? @map("data_inicio_empresa")
  status                String?   // Status pessoal do usuário
  role                  String   @default("MEMBER")  // ADMIN | GERENTE | MEMBRO | VISUALIZADOR
  active                Boolean  @default(true)  // true = ativo, false = desativado
  criadoEm              DateTime @default(now()) @map("criado_em")
  atualizadoEm          DateTime @updatedAt @map("atualizado_em")

  user                  User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("jap_station_members")
}
```

**Regras de negócio:**
- **Campo `active`:** Permite desativar membros sem excluí-los. Membros desativados não podem acessar o módulo.
- **Perfil pessoal:** Todos os usuários podem editar seus próprios dados (`apelido`, `dataAniversario`, `dataInicioEmpresa`, `status`).
- **Gestão de membros:** Apenas Admin e Gerente podem adicionar, editar cargo, desativar/ativar ou excluir membros.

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
| GET | `/projects/:projectId/logs` | Listar logs do projeto (query param `refType` para filtrar por aba: project, task, note, file, member, role) |
| GET | `/projects/:projectId/logs/:refType` | Listar logs filtrados por tipo (ex: `/projects/:id/logs/task` retorna apenas logs de tarefas) |

**Filtros:**
- `refType`: project | milestone | task | note | file | member | role
- Se não fornecido, retorna todos os logs (para a aba Log).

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

- Gerar um **token** por projeto ou global (ex.: UUID) armazenado em tabela `JapStationShareToken` com `projectId` (ou null = todos), `expiresAt`, `createdById`.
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

- **Apenas Admin e Gerente** podem gerenciar membros do módulo.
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
- **Filtro por aba:** Logs devem ser filtrados por `refType` para exibir apenas os relevantes a cada aba.
- **Aba Log:** Mostra todos os logs do projeto, sem filtro.

---

## 6. Permissões granulares

O documento de produto define perfis **Admin**, **Gerente**, **Membro** e **Visualizador**. 

### 6.1 Perfis de sistema

- **Admin:** Acesso total, pode criar projetos raiz, excluir projetos, gerenciar membros e permissões do módulo.
- **Gerente:** Pode criar projetos raiz, editar projetos pai, gerenciar membros e permissões do módulo.
- **Membro:** Pode criar módulos (se membro do projeto pai), editar módulos, criar/editar tarefas, notas, arquivos. Pode gerenciar integrações e editar perfil pessoal.
- **Visualizador:** Apenas leitura. Pode gerenciar integrações e editar perfil pessoal.

### 6.2 Permissões por projeto

- **Projetos pai:**
  - Edição de status/saúde: apenas admin/gerente.
  - Edição de outras informações: apenas admin/gerente.
- **Módulos (subprojetos):**
  - Todos os membros podem editar status, saúde e outras informações.
  - Todos os membros podem criar/editar tarefas, notas, arquivos.

### 6.3 Permissões de Configurações do Módulo

**Acesso restrito a Admin e Gerente:**
- **Membros:** Gestão completa de membros (adicionar, editar cargo, desativar/ativar, excluir)
- **Permissões:** Gerenciar perfis e permissões do módulo

**Acesso para todos os usuários:**
- **Integrações:** Gerenciar integrações (Slack, Google Calendar, Google Drive)
- **Meu Perfil:** Editar informações pessoais (apelido, aniversário, data de início na empresa, status)

**Nota:** A seção "Campos customizados globais" foi removida da interface, mas o campo `camposCustomizados` (JSON) permanece no modelo de projeto para uso futuro.

### 6.4 Implementação

Na **primeira fase**, apenas o acesso ao app (japstation em `app_access`) pode ser suficiente; os perfis podem ser apenas "quem é PM do projeto" vs "membro" vs "visualizador" armazenados na relação projeto–usuário (`JapStationProjectMember.role`).

Se quiser controle fino por permissão (como no vehicle.*), pode:
- Adicionar em `seedDefinitions` (ou equivalente) as keys `japstation.projects.create`, `japstation.projects.edit`, `japstation.tasks.create`, `japstation.reports.view`, etc.
- Usar uma tabela de perfil por usuário (ex.: `JapStationMember.role`) e, nas rotas, chamar um middleware `requireJapStationRole(['admin', 'manager'])` que lê esse perfil.

---

## 7. Ordem sugerida de implementação

1. **Permissão de app:** Incluir `japstation` em GET/POST permissions e no front (auth-app + sistema_admin). Nenhuma tabela nova.
2. **Tabelas Prisma:** JapStationMember (perfil), JapStationProject, JapStationProjectMember, JapStationMilestone, JapStationTask, JapStationTaskDependency, JapStationNote, JapStationTaskNote, JapStationFile, JapStationRole, JapStationTimeEntry, JapStationActivityLog. Aplicar migration.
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

**Estrutura de permissões:**
- **Admin e Gerente:** Acesso completo a Membros e Permissões
- **Todos os usuários:** Acesso a Integrações e Meu Perfil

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
  - [ ] `GET /api/jap/config/members` - Listar membros (Admin/Gerente)
  - [ ] `POST /api/jap/config/members` - Adicionar membro (Admin/Gerente)
  - [ ] `PATCH /api/jap/config/members/:userId` - Atualizar membro (Admin/Gerente)
  - [ ] `PATCH /api/jap/config/members/:userId/toggle-active` - Ativar/desativar (Admin/Gerente)
  - [ ] `DELETE /api/jap/config/members/:userId` - Excluir membro (Admin/Gerente)
  - [ ] `GET /api/jap/config/profile` - Obter perfil pessoal (próprio usuário)
  - [ ] `PUT /api/jap/config/profile` - Atualizar perfil pessoal (próprio usuário)
  - [ ] `GET /api/jap/config/integrations` - Listar integrações (todos)
  - [ ] `POST /api/jap/config/integrations/:id/toggle` - Ativar/desativar integração (todos)
- [ ] Aplicar migration do Prisma para adicionar modelo `JapStationMember`
- [ ] Implementar middleware de verificação de permissões para rotas de configurações

**Nota:** O frontend já está preparado para consumir essas rotas quando forem implementadas.

---

**Última atualização:** Março 2026  
**Versão do documento:** 2.1
