# Plano de implementação – Área de Centros de Custo por Setor

## 1. Contexto e objetivos

- Centralizar a visão de orçamento por setor/centro de custo, dando autonomia aos gestores e aderência ao briefing “JapFinance coloca o caixa no centro”.
- Automatizar a validação orçamentária com base em limites anuais carregados via planilha (ou outra fonte) e expor consumo em tempo real.
- Integrar governança e permissões através do `system-admin`, mantendo o JapFinance como camada operacional/analítica.
- Preparar o terreno para link com JapPay e para o motor de fluxo de caixa inteligente.

## 2. Escopo funcional

- **Visão do gestor por departamento**: dashboards, saldos, pipeline de solicitações e criação de novos pedidos.
- **Cadastro/edição de centros de custo**: importação anual, ajustes pontuais e associação a departamentos/gestores.
- **Validação orçamentária automática**: reserva de orçamento durante a aprovação, liberação em cancelamentos e atualização em pagamentos.
- **Histórico e auditoria**: trilha de mudanças em limites, políticas e decisões automáticas.
- **Integração com JapPay**: exibição do status de execução e acesso rápido ao comprovante.

## 3. Arquitetura de dados e integrações

### 3.1. Modelagem sugerida (banco / backend)

- `departments`
  - `id`, `name`, `manager_user_id`, `active`, `metadata`.
- `department_users`
  - Relaciona usuários a departamentos (papel: gestor, analista, viewer).
- `cost_centers`
  - `id`, `code`, `description`, `department_id`, `budget_year`, `budget_total`, `tolerance_percentage`, `priority`, `metadata`.
- `cost_center_balances`
  - `id`, `cost_center_id`, `budget_year`, `budget_total`, `budget_committed`, `budget_spent`, `budget_available`, `updated_at`.
- `budget_transactions`
  - Registro de eventos: solicitação criada, aprov. orçamento, cancelamento, reforço, ajuste manual.
- `governance_audit`
  - Log de alterações em políticas, permissões e uploads.

> Nota: Se preferir simplificar, `cost_center_balances` pode ser um conjunto de colunas dentro de `cost_centers`, mantendo histórico em uma tabela de snapshots (`cost_center_balance_snapshots`).

### 3.2. Integração com `system-admin`

- Expandir telas existentes:
  - **Usuários**: adicionar seleção de papéis financeiros e departamentos.
  - **Permissões**: criar grupo “Governança Financeira” com granularidade (configurar orçamento, políticas de caixa, alertas).
- Criar seção “Finanças / Governança”:
  - Upload de planilha de centros de custo (CSV/XLSX).
  - Editor de limites/tolerâncias por centro.
  - Cadastro de departamentos e vínculo com gestores.
  - Configuração de políticas de liquidez.
  - Monitoramento de integrações JapPay/bancos.
- Expor API REST (ou GraphQL) consumida pelo JapFinance:
  - `GET /governance/finance/departments`, `GET /governance/finance/cost-centers`.
  - `POST /governance/finance/cost-centers/upload`.
  - `GET /governance/finance/policies/liquidity`.

### 3.3. Fluxo de dados orçamento ↔ JapFinance

1. Upload anual da planilha → `system-admin` processa e grava `cost_centers` + `cost_center_balances`.
2. JapFinance consome via API os centros, limites e tolerâncias.
3. Na criação/atualização de solicitações:
   - Backend JapFinance roda transação:
     - Bloqueia centro (`SELECT ... FOR UPDATE`).
     - Calcula `novo_disponivel = budget_total - (budget_committed + budget_spent + valor_solicitado)`.
     - Decide status (`APPROVED`, `WARNING`, `REJECTED`), registra `BudgetCheck`, atualiza `budget_committed`.
4. Quando pagamento é executado (JapPay ou módulo scheduling):
   - Backend JapFinance move valor de `budget_committed` para `budget_spent` e recalcula `budget_available`.
5. Cancelamentos/ajustes liberam reservas (diminuindo `budget_committed`).

## 4. Interface JapFinance – nova área “Departamentos”

- **Nova rota**: `/departments/:departmentId`.
- **Seções**:
  - Cabeçalho com métricas (`saldo disponível`, `% comprometido`, `valor em aprovação`, `alertas`).
  - Lista de solicitações do setor (filtros por status/período).
  - Tabela/cards dos centros de custo com limites, gasto, tolerância, próximas faturas.
  - Aba “Orçamento” com gráfico de consumo ao longo do ano.
  - Aba “Pagamentos” com link/atualizações do JapPay.
  - Botão “Nova solicitação” pré-preenchendo centros do departamento e exibindo saldo disponível.
- **Componentes reutilizáveis**: `MetricCard`, `PaymentRequestCard`, novos componentes para gráficos/saldos.
- **Permissões**:
  - Checar papéis/escopos via claims da API (ex.: `roles: ['DEPT_MANAGER']`, `departments: ['TI', 'MKT']`).
  - Controller/CFO visualizam todos; gestores apenas seu departamento.

## 5. Governança e auditoria

- Alterações em limites/políticas registradas em `governance_audit` com `user_id`, `timestamp`, `before/after`, `justification`.
- Toda reserva/liberação de orçamento gera entrada em `budget_transactions`.
- Painel de governança exibe “últimas alterações” e “alertas pendentes”.
- Possibilidade de aprovações encadeadas: alteração crítica aguardando aval do CFO (workflow simples em `governance_requests`).

## 6. Plano de implementação por fases

### Fase 1 – Fundamentos (2-3 sprints)

1. **Modelagem & migrações**: criar tabelas `departments`, `cost_centers`, `cost_center_balances`, `budget_transactions`.
2. **Importação inicial**: endpoint/script para carregar planilha CSV e popular dados.
3. **Permissões no system-admin**: campos extras em usuários e papéis financeiros.
4. **API de consulta**: `GET /departments`, `GET /departments/:id/cost-centers`, `GET /cost-centers/:id/balance`.
5. **Validação automática**: adaptar backend JapFinance para usar saldos reais na criação de solicitações.
6. **UI básica departamento**: listar centros com saldos e exibir tabela de solicitações filtrada.

### Fase 2 – Governança ampliada (2 sprints)

1. Página “Finanças / Governança” no system-admin (upload, edição individual, tolerâncias).
2. Log de auditoria + justificativa de mudanças.
3. Alertas automáticos (saldo abaixo da tolerância, warning pendente de controller).
4. Integração com JapPay (exibir status de execução nas solicitações do departamento).

### Fase 3 – Experiência avançada (2-3 sprints)

1. Gráficos de consumo e pipeline completo (Solicitado → Autorizado → Pago).
2. Simulador simples (“e se adiar X pagamento?”) usando motor de projeção (quando disponível).
3. Configuração de políticas de liquidez na governança e consumo no motor de fluxo de caixa.
4. Workflows de aprovação para mudanças críticas de orçamento.
5. Webhooks/notificações (e-mail, Slack) para gestores e controller.

## 7. Requisitos técnicos

- **Backend**:
  - Rotas protegidas, uso intensivo de transações/locking para evitar race conditions.
  - Testes unitários e de integração cobrindo: importação de planilha, reserva, cancelamento, recalculo, auditoria.
  - Scripts/batch para snapshots anuais e reset controlado.
- **Frontend (JapFinance)**:
  - Novas páginas com `React Router`/`FinanceLayout`.
  - Hooks para buscar dados por departamento e exibir saldos.
  - Controle de acesso baseado em claims do usuário (trazer info via hook `useAuthGuard`).
- **System-admin**:
  - Componentes de upload com preview/validação (leitura XLSX → conversão para JSON).
  - Formulários para editar limites com validação e exibição do histórico.
  - API para expor configurações de política.
- **DevOps**:
  - Variáveis de ambiente para governança (feature flags).
  - Rotinas de backup e logs de auditoria (especialmente antes de cargas).

## 8. Dependências e riscos

- Precisamos confirmar estrutura atual dos schemas no backend para evitar conflitos.
- Volume de dados (número de centros de custo) pode exigir otimização em consultas agregadas.
- Importação de planilha exige tratamento de dados inconsistentes (códigos duplicados, valores negativos).
- Governança precisa de alinhamento com equipe responsável pelo `system-admin` para evitar sobreposição de features.

## 9. Próximos passos imediatos

1. Validar com stakeholders o modelo de dados proposto e se a planilha anual cobre todos os campos.
2. Definir quem ficará responsável pela governança no `system-admin` (time e prioridade).
3. Criar issues/tarefas por fase no tracker do projeto, com estimativas e dependências.
4. Iniciar Fase 1: preparar migrações e endpoints básicos, depois evoluir para UI.

---

Este documento serve como guia inicial para implementação. Ajustes finos (nomenclaturas, campos adicionais, fluxo de aprovação) podem ser detalhados nas issues específicas de cada etapa.

