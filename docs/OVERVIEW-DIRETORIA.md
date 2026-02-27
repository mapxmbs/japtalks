# JAPHUB — Documento de Overview para Diretoria e Gestao

**Versao do Documento:** 1.0  
**Data:** Fevereiro de 2026  
**Versao da Plataforma:** 1.1.0  
**Status:** Producao  
**Publico-alvo:** Diretoria, Gestao e Stakeholders

---

## 1. O que e o JAPHUB?

O JAPHUB e a **plataforma digital de operacoes internas** da Japura Pneus. Ele centraliza e automatiza processos internos que antes eram manuais, dispersos ou dependiam de ferramentas terceirizadas, unificando-os em um ecossistema modular, seguro e integrado.

**Em uma frase:** o JAPHUB e o sistema operacional digital da Japura Pneus — onde formularios, aprovacoes, financas e administracao coexistem em uma unica plataforma.

### 1.1 Problemas que o JAPHUB Resolve

| Antes (sem JAPHUB) | Depois (com JAPHUB) |
|---------------------|----------------------|
| Formularios em papel ou ferramentas externas (JotForm) | Formularios digitais proprios com 18+ tipos de campo |
| Aprovacoes por e-mail ou WhatsApp sem rastreabilidade | Workflows de aprovacao automatizados e auditaveis |
| Controle financeiro em planilhas | Sistema completo de Contas a Pagar com compliance |
| Permissoes de acesso informais | Sistema de permissoes granular por modulo, formulario e funcao |
| Dados espalhados em multiplas ferramentas | Base de dados centralizada com dashboards em tempo real |
| Sem historico ou auditoria de processos | Logs de atividade, auditoria e rastreabilidade completa |

### 1.2 Diferenciais Estrategicos

- **Plataforma propria:** Nao depende de SaaS terceiros, sem custos recorrentes de licenca por usuario.
- **Modular e escalavel:** Novos modulos podem ser adicionados sem impactar os existentes.
- **Dados sob controle:** Todos os dados residem em infraestrutura propria (Supabase/PostgreSQL).
- **Integravel:** Conecta-se com Google Workspace, Slack e ferramentas de automacao (N8N).
- **Seguro:** Autenticacao OAuth, JWT, controle de acesso granular e auditoria de acoes.

---

## 2. Visao Geral da Arquitetura

O JAPHUB e composto por **6 aplicacoes frontend especializadas**, um **backend centralizado** e uma **biblioteca compartilhada**, todos integrados por uma API REST com 70+ endpoints.

```
                          ┌─────────────────────┐
                          │   Login Unico        │
                          │   (auth-app)         │
                          └─────────┬───────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
             ┌──────▼──────┐ ┌─────▼─────┐ ┌──────▼──────┐
             │  JAPForm    │ │ Dashboard  │ │  JAPPay     │
             │ (submission)│ │ (gestao)   │ │ (financeiro)│
             └──────┬──────┘ └─────┬─────┘ └──────┬──────┘
                    │              │               │
                    └──────────────┼───────────────┘
                                   │
                          ┌────────▼────────┐
                          │  Backend API    │
                          │  (70+ rotas)    │
                          └────────┬────────┘
                                   │
                          ┌────────▼────────┐
                          │  PostgreSQL     │
                          │  (Supabase)     │
                          └─────────────────┘
```

### Mapa de Aplicacoes

| Aplicacao | Funcao | Usuarios-alvo |
|-----------|--------|---------------|
| **auth-app** | Login unico e seletor de apps | Todos |
| **submission-app** (JAPForm) | Preencher formularios | Todos os colaboradores |
| **dashboard-app** (Dashboard) | Gerenciar formularios, aprovar e analisar | Gestores e admins |
| **japfinance-app** (JAPPay) | Contas a pagar e financeiro | Equipe financeira |
| **sistema_admin** (Admin) | Administracao geral do sistema | Administradores TI |
| **backend** | API e logica de negocios | Interno (nao acessado diretamente) |

---

## 3. Modulos Detalhados

### 3.1 Modulo de Autenticacao (auth-app)

**Objetivo:** Prover um ponto unico de entrada para toda a plataforma, garantindo seguranca e controle de acesso.

**Funcionalidades:**
- Login com email e senha corporativos
- Login com conta Google (OAuth 2.0)
- Seletor visual de aplicacoes disponiveis com base nas permissoes do usuario
- Redirecionamento automatico para o app selecionado
- Sessoes com token JWT (expiracao de 8 horas) com refresh automatico

**Valor para o negocio:** Cada colaborador acessa apenas os modulos para os quais tem permissao. Um unico login para todo o ecossistema, eliminando senhas multiplas e reduzindo riscos de seguranca.

---

### 3.2 Modulo de Formularios — JAPForm (submission-app)

**Objetivo:** Permitir que qualquer colaborador preencha e envie formularios digitais, substituindo processos em papel ou ferramentas terceirizadas.

**Funcionalidades:**
- Listagem de formularios disponíveis, organizados por setor
- Preenchimento passo a passo com barra de progresso
- 18+ tipos de campos suportados (texto, numeros, datas, selecao, upload de arquivos, assinatura digital, geolocalizacao, etc.)
- Logica condicional — campos aparecem ou desaparecem com base em respostas anteriores
- Validacao em tempo real (campos obrigatorios, formatos, limites)
- Salvamento automatico de rascunhos (nao perde dados se fechar o navegador)
- Historico de submissoes do usuario
- Interface responsiva (funciona bem em celular e tablet)
- Menu de acessibilidade (alto contraste, navegacao por teclado)

**Valor para o negocio:** Digitalizacao completa de qualquer processo baseado em formularios. Os 18 tipos de campo cobrem desde solicitacoes simples ate processos complexos com upload de documentos e assinatura. O salvamento automatico garante que dados nao sejam perdidos.

---

### 3.3 Modulo de Gestao — Dashboard (dashboard-app)

**Objetivo:** Centralizar a gestao de formularios, aprovacoes, analise de dados e integrações para gestores e administradores.

**Funcionalidades:**

#### Gestao de Formularios
- Construtor visual de formularios (FormBuilder) com drag-and-drop
- Configuracao de 18+ tipos de campo
- Logica condicional entre campos
- Publicacao e despublicacao de formularios
- Gerenciamento de setores

#### Workflows de Aprovacao
- Configuracao de fluxos de aprovacao (simples, multiplo, sequencial)
- Inbox global de submissoes pendentes
- Aprovacao/rejeicao com comentarios
- Notificacoes automaticas para aprovadores
- Historico completo de decisoes

#### Tabela V2 (Visualizacao de Dados)
- Visualizacao tabulada de todas as submissoes de cada formulario
- Filtros avancados, ordenacao e busca
- Edicao inline de registros
- Exportacao para Excel e PDF
- Compartilhamento com links publicos (tokens seguros)
- Controle de acesso granular (viewer, editor, admin)

#### Integrações
- Google Sheets — envio automatico de respostas para planilhas
- Google Drive — armazenamento automatico de submissoes
- Google Calendar — criacao de eventos a partir de submissoes
- Slack — notificacoes automaticas em canais
- N8N — webhooks para automacoes customizadas
- Email — notificacoes por e-mail

#### Migracao do JotForm
- Importacao de formularios existentes do JotForm
- Mapeamento automatico de campos e logica condicional

**Valor para o negocio:** Os gestores tem visibilidade total sobre todos os processos baseados em formularios. Workflows de aprovacao eliminam gargalos e garantem rastreabilidade. As integrações com Google Workspace e Slack inserem o JAPHUB no fluxo de trabalho diario sem exigir mudanca de habitos. A migracao do JotForm permitiu a transicao sem perda de dados.

---

### 3.4 Modulo Financeiro — JAPFinance/JAPPay (japfinance-app)

**Objetivo:** Gerenciar o ciclo completo de contas a pagar, desde a solicitacao ate o pagamento, com validacao orcamentaria e compliance integrados.

**Funcionalidades:**

#### Solicitacoes de Pagamento
- Criacao de solicitacoes com itens detalhados, fornecedores e valores
- Suporte a parcelas e pagamentos unicos
- 13 status de acompanhamento (rascunho, pendente, em analise, aprovado, agendado, pago, etc.)
- Anexacao de documentos comprobatorios
- Historico completo de status

#### Validacao Orcamentaria Automatica (Budget Engine)
- Verificacao automatica contra o orcamento do centro de custo
- Alertas de excedente orcamentario
- Transacoes orcamentarias registradas

#### Compliance Financeiro
- Revisao obrigatoria de compliance antes da aprovacao
- Checklist de conformidade
- Registro de aprovacoes e rejeicoes de compliance

#### Programacao de Pagamentos
- Agendamento de pagamentos por data
- Gerenciamento de parcelas
- Marcacao de faturas como pagas

#### Centros de Custo
- Gestao de centros de custo e departamentos
- Saldos e consumo em tempo real
- Analytics de gastos por departamento

#### Gestao de Assinaturas e Cartoes
- Cadastro de cartoes corporativos
- Gestao de assinaturas (software, servicos)
- Renovacoes automaticas
- Controle de despesas de cartao
- Cotacao automatica USD/BRL para assinaturas internacionais

#### Dashboard Financeiro
- Metricas em tempo real (total a pagar, pipeline, consumo)
- Graficos de timeline e evolucao
- Indicadores de compliance e saude orcamentaria

#### Governanca Financeira
- Auditoria de acoes financeiras
- Politicas de liquidez
- Alertas de orcamento automaticos
- Solicitacoes de governanca com aprovacao

**Valor para o negocio:** Controle financeiro completo e rastreavel. A validacao orcamentaria automatica previne gastos nao autorizados. O compliance garante conformidade com politicas internas. Os dashboards dao visibilidade em tempo real do panorama financeiro. A gestao de assinaturas evita renovacoes esquecidas e controla gastos com servicos recorrentes.

---

### 3.5 Modulo de Administracao (sistema_admin)

**Objetivo:** Gerenciar usuarios, permissoes, departamentos e configuracoes globais da plataforma.

**Funcionalidades:**
- CRUD completo de usuarios (criar, editar, desativar)
- Atribuicao de permissoes por formulario e por modulo
- Controle de acesso aos apps da plataforma
- Gestao de departamentos e centros de custo
- Configuracoes de governanca financeira
- Gestao de unidades de despesa
- Tema claro e escuro
- Tabelas avancadas com filtros e exportacao

**Valor para o negocio:** Controle total sobre quem acessa o que na plataforma. Permissoes granulares garantem que cada colaborador ve e faz apenas o que deve. A gestao de departamentos e centros de custo apoia a estrutura organizacional.

---

### 3.6 Biblioteca Compartilhada (shared)

**Objetivo:** Garantir consistencia de codigo, tipos e componentes entre todas as aplicacoes.

**Conteudo:**
- Cliente HTTP unificado (ApiClient)
- Tratamento padronizado de erros
- Componentes visuais reutilizaveis (ErrorBoundary, LoadingSpinner, etc.)
- Tipos TypeScript compartilhados
- Utilitarios de autenticacao e configuracao

**Valor para o negocio:** Reduz duplicacao de codigo, acelera o desenvolvimento de novos modulos e garante que todas as aplicacoes se comportem de forma consistente.

---

## 4. Seguranca e Conformidade

### Autenticacao e Controle de Acesso

| Camada | Mecanismo |
|--------|-----------|
| **Autenticacao** | JWT + Google OAuth 2.0 |
| **Sessao** | Tokens com expiracao de 8h + refresh automatico |
| **Acesso a apps** | Permissoes por aplicacao (AppAccess) |
| **Acesso a modulos** | Permissoes por modulo (ModulePermission) |
| **Acesso a formularios** | Permissoes por formulario (viewer, editor, admin) |
| **Acesso a dados** | ACL granular na Tabela V2 |

### Seguranca Tecnica

- Headers de seguranca (Helmet)
- Rate limiting para protecao contra abusos
- CORS configurado por ambiente
- Validacao de entrada em todas as rotas (Zod)
- HTTPS forcado em producao
- Logs de auditoria para acoes sensiveis
- Criptografia de senhas (bcrypt)

### Auditoria e Rastreabilidade

- Log de atividades para todas as acoes relevantes
- Historico de status em processos financeiros
- Auditoria de governanca financeira
- Registro de aprovacoes e rejeicoes com responsavel e data

---

## 5. Infraestrutura e Tecnologia

### Stack Tecnologica

| Camada | Tecnologia |
|--------|------------|
| **Frontend** | React 18, TypeScript, Tailwind CSS |
| **Build** | Vite (apps modernos), Create React App (admin) |
| **Backend** | Node.js, Express, TypeScript |
| **Banco de Dados** | PostgreSQL (via Supabase) |
| **ORM** | Prisma |
| **Armazenamento** | Supabase Storage (arquivos e documentos) |
| **Autenticacao** | JWT + Google OAuth 2.0 |
| **Integrações** | Google APIs, Slack, N8N, SMTP |

### Banco de Dados

O banco de dados possui **35+ tabelas** organizadas em dominios:

- **Usuarios e Acesso:** User, AppAccess, Permission, ModulePermission
- **Formularios:** Form, FormSubmission, Sector, ApprovalWorkflow
- **Financeiro:** PaymentRequest, CostCenter, BudgetTransaction, Subscription
- **Governanca:** GovernanceAudit, LiquidityPolicy, BudgetAlert
- **Veiculos:** Vehicle, Maintenance, MaintenanceWarranty
- **Sistema:** Notification, ActivityLog, File, SystemSetting

### Ambientes

- **Desenvolvimento local:** Cada app roda em uma porta separada (5173-5176, 3000-3001)
- **Producao:** Deploy via Vercel (frontend) e servidor Node.js (backend)

---

## 6. Numeros e Metricas da Plataforma

| Metrica | Valor |
|---------|-------|
| Aplicacoes frontend | 5 |
| Backend API | 1 (centralizado) |
| Rotas da API | 70+ |
| Modelos de banco de dados | 35+ |
| Tipos de campos no FormBuilder | 18+ |
| Servicos de backend | 41 |
| Middlewares de seguranca | 10+ |
| Integrações de terceiros | 6 (Google, Slack, N8N, Email, JotForm, Supabase) |
| Status de pagamento no JAPPay | 13 |
| Componentes frontend (total) | 170+ |

---

## 7. Fluxos Operacionais Principais

### 7.1 Fluxo de Formularios

```
Colaborador          Gestor/Aprovador          Sistema
    │                      │                      │
    ├─ Acessa JAPForm ─────┤                      │
    ├─ Preenche formulario ┤                      │
    ├─ Submete ────────────┼──────────────────────►│
    │                      │ ◄── Notificacao ──────┤
    │                      ├─ Analisa na Inbox     │
    │                      ├─ Aprova/Rejeita ──────►│
    │ ◄── Notificacao ─────┤                      │
    │                      │    Dado registrado ───►│
    │                      │    Integracoes ───────►│
    │                      │    (Sheets, Slack...) │
```

### 7.2 Fluxo Financeiro (JAPPay)

```
Solicitante        Financeiro         Compliance        Sistema
    │                  │                  │                │
    ├─ Cria solicitacao─►                 │                │
    │                  │ ◄── Validacao orcamentaria ──────│
    │                  ├─ Analisa ────────►                │
    │                  │                  ├─ Revisa        │
    │                  │                  ├─ Aprova/Rejeita►│
    │                  ├─ Agenda pagamento─────────────────►│
    │                  ├─ Executa pagamento────────────────►│
    │ ◄── Notificacao ─┤                  │                │
    │                  │     Auditoria completa ──────────►│
```

### 7.3 Fluxo de Administracao

```
Admin TI                              Sistema
    │                                    │
    ├─ Cadastra usuario ────────────────►│
    ├─ Define permissoes por app ───────►│
    ├─ Define permissoes por modulo ────►│
    ├─ Define permissoes por formulario ►│
    ├─ Configura departamentos ─────────►│
    ├─ Configura centros de custo ──────►│
    │                                    │
    │   Usuario acessa apenas o que ◄────┤
    │   foi autorizado                   │
```

---

## 8. Roadmap e Evolucao

### Modulos Atuais (Producao)

- [x] Autenticacao unica (Google OAuth + email)
- [x] JAPForm — Formularios digitais com 18+ tipos de campo
- [x] Dashboard — Gestao, aprovacoes e Tabela V2
- [x] JAPPay/JAPFinance — Contas a pagar completo
- [x] Administracao — Usuarios, permissoes e configuracoes
- [x] Integrações — Google, Slack, N8N, Email
- [x] Migracao do JotForm

### Capacidades Tecnicas Ja Disponíveis

- [x] Gestao de veiculos e manutencoes (modelos de dados prontos)
- [x] Notificacoes em tempo real (SSE)
- [x] Exportacao Excel e PDF
- [x] Compartilhamento de dados com links publicos
- [x] Auditoria e governanca financeira

### Potenciais Expansoes Futuras

- [ ] App mobile nativo (React Native)
- [ ] Modulo de gestao de veiculos (frontend dedicado)
- [ ] Dashboards de BI com graficos avancados
- [ ] Automacoes internas (agendamento de tarefas)
- [ ] Integracao com ERP / sistema contabil
- [ ] Assinatura digital certificada (ICP-Brasil)

---

## 9. Glossario

| Termo | Significado |
|-------|-------------|
| **JAPForm** | Modulo de formularios digitais (submission-app) |
| **JAPPay** | Modulo de contas a pagar (japfinance-app) |
| **JAPFinance** | Nome do sistema financeiro completo |
| **Dashboard** | Interface de gestao para administradores e gestores |
| **FormBuilder** | Construtor visual de formularios com drag-and-drop |
| **Tabela V2** | Visualizacao avancada de dados de formularios |
| **Workflow** | Fluxo automatizado de aprovacao |
| **Compliance** | Revisao de conformidade com politicas internas |
| **Budget Engine** | Motor de validacao orcamentaria automatica |
| **ACL** | Lista de controle de acesso (Access Control List) |
| **SSE** | Server-Sent Events — notificacoes em tempo real |
| **JWT** | JSON Web Token — mecanismo de autenticacao |
| **OAuth** | Protocolo de autenticacao (login com Google) |
| **Prisma** | ORM para interacao com o banco de dados |
| **Supabase** | Plataforma de banco de dados e armazenamento |

---

## 10. Contato e Suporte

**Equipe responsavel:** Equipe de Tecnologia da Japura Pneus  
**Repositorio:** JapHub-restored  
**Documentacao tecnica completa:** Pasta `docs/` no repositorio do projeto

---

*Documento gerado em Fevereiro de 2026. Para informacoes tecnicas detalhadas, consulte a documentacao completa no repositorio do projeto.*
