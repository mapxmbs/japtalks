# JapBudget — Manual para o time de Backend

Este documento descreve o que o **frontend** já consome e o que o **backend** precisa implementar para o módulo JapBudget (controle orçamentário: orçado vs. realizado, integrado ao JAPPay).

---

## 1. Visão geral

- **Objetivo:** Cruzar orçamento (planilha Excel importada) com pagamentos lançados no JAPPay, usando como chave o **código do centro de custo** (e, quando aplicável, **nome do item** e **mês de competência**).
- **Regra de ouro:** A comparação é **sempre acumulada** (janeiro até o mês atual). Nunca comparar “realizado do mês” vs “orçado do mês” — isso gera alertas falsos.
- **Realizado:** Somar apenas pagamentos JAPPay com **status = Pago**, agrupados por código CC + item + mês de competência.

---

## 2. Rotas a implementar

Base path sugerida: **`/api/budget`** (ou sob o router existente de cost-centers, ex.: `/api/cost-centers/budget/*`). O front chama `japBudgetApi` em `japfinance-app/src/services/japBudgetApi.ts` com base em `/api/budget`.

| Método | Rota | Descrição |
|--------|------|-----------|
| **GET** | `/api/budget/summary` | Resumo orçado × realizado por centro de custo e período. Query: `period` (month \| quarter \| year), `year`, `month` (opcional), `costCenterIds` (opcional, array). Retorno: `totalOrcado`, `totalRealizado`, `totalSaldo`, `pctConsumido`, `byCostCenter[]` (por CC: orcadoAcumulado, realizadoAcumulado, saldoDisponivel, pctConsumido, status ok \| atencao \| estouro; opcional: metaEconomiaPct, metaEconomiaR$, economiaRealizada, statusMeta). |
| **GET** | `/api/budget/lines` | Linhas de orçado vs. realizado por item. Query: `costCenterId` ou `costCenterIds`, `year`, `month`, `category`, `statusConsumo` (ok \| atencao \| estouro). Retorno: array de `{ itemNome, codigoCentroCusto, categoria, orcadoAcumulado, realizadoAcumulado, saldo, pctConsumido, status }`. |
| **GET** | `/api/budget/top-suppliers` | Ranking de fornecedores por volume realizado. Query: `costCenterIds`, `year`, `month`, `period`, `category`. Retorno: array de `{ supplierName, supplierCnpj?, category?, valorTotal, numeroPagamentos, ultimoPagamento? }`. |
| **GET** | `/api/budget/top-items` | Ranking de itens (maior consumo e desvio vs. orçado). Query: `costCenterIds`, `year`, `month`. Retorno: array de `{ itemNome, categoria, orcadoAcumulado, realizadoAcumulado, desvioR, desvioPct }`. |
| **GET** | `/api/budget/payments` | Pagamentos JAPPay vinculados ao centro de custo. Query: `costCenterId` ou `costCenterIds`, `year`, `month`, `status[]`, `category`, `supplierName`, `page`, `limit`. Retorno: `{ data: PaymentItem[], pagination: { page, limit, total } }`. |
| **GET** | `/api/budget/alerts` | Alertas ativos. Query: `costCenterIds`, `year`, `month`. Retorno: array de `{ id, tipo, codigoCentroCusto?, itemNome?, mes?, valorOrcado?, valorRealizado?, pct?, resolvidoEm?, createdAt }`. Tipos: `estouro`, `pagamento_sem_orcamento`, `saldo_inativo`. |
| **PATCH** | `/api/budget/alerts/:id` | Marcar alerta como resolvido. Body: `{ observation? }`. |
| **POST** | `/api/budget/import` | Upload da planilha Excel (multipart/form-data, campo `file`). Formato: colunas Item, Código CC, Categoria, Jan–Dez (valores). Validar código CC na base de centros de custo; rejeitar linhas inválidas. Retorno: `{ success, processed, rejected, errors?: [{ row, message }] }`. Versionar importação (nova não apaga a anterior; manter histórico). |
| **GET** | `/api/budget/history` | Histórico de importações. Query: `year` (opcional). Retorno: array de `{ id, importedAt, importedBy, processed, rejected }`. |
| **GET** | `/api/budget/export` | Exportação Excel ou PDF. Query: `format` (excel \| pdf), `year`, `period`, `month`, `costCenterIds`. Retorno: blob (application/vnd.openxmlformats-officedocument.spreadsheetml.sheet ou application/pdf). |

---

## 3. Regras de negócio obrigatórias

- **Permissões:** Gestor vê apenas o(s) centro(s) de custo do seu perfil; ADM vê todos. Validar no backend em **todas** as rotas (não confiar só no front).
- **Cálculo acumulado:** Para qualquer item e mês:  
  - `orcado_acumulado = SOMA(orcado[jan] .. orcado[mes_atual])`  
  - `realizado_acumulado = SOMA(pagamentos JAPPay Pago com competência <= mes_atual)`  
  - `saldo = orcado_acumulado - realizado_acumulado`  
  - `pct_consumido = realizado_acumulado / orcado_acumulado * 100`
- **Alertas:**  
  - 80%: `pct_consumido >= 80` → status “atencao”.  
  - Estouro: `pct_consumido >= 100` → status “estouro”.  
  - Pagamento sem orçamento: lançamento JAPPay sem linha correspondente (código CC + item) na planilha.  
  - Saldo inativo: item orçado sem nenhum pagamento há 45+ dias.
- **Código do centro de custo:** Case-sensitive, sem espaços; validar na importação e no cruzamento com JAPPay.
- **Importação:** Versionada; log de auditoria (quem importou, quando, linhas processadas/rejeitadas).

---

## 4. Meta de economia (opcional na v1)

- Meta padrão 10% por setor (configurável 0–30%).  
- `meta_economia_R$ = orcado_anual * (meta_pct / 100)`  
- `economia_realizada = orcado_anual - realizado_acumulado`  
- Status: META BATIDA / NO CAMINHO / ABAIXO (conforme economia realizada vs meta em R$).  
- Se implementar, expor em `summary.byCostCenter` os campos: `metaEconomiaPct`, `metaEconomiaR$`, `economiaRealizada`, `statusMeta`.

---

## 5. Modelos de dados sugeridos

- **BudgetPlan:** id, centroCustoId (ou ano global), ano, importadoPor, importadoEm, versao.
- **BudgetLine:** id, budgetPlanId, itemNome, codigoCentroCusto, categoria, jan…dez (valores), totalAnual.
- **BudgetRealizado:** view ou query que cruza BudgetLine com pagamentos JAPPay (por código CC + item + mês), retornando orçado/realizado/saldo/pct em base **acumulada**.
- **BudgetAlerta:** id, tipo, codigoCentroCusto?, itemNome?, mes?, valorOrcado?, valorRealizado?, pct?, resolvidoEm?, observacao?, createdAt.
- **Permissões:** Reaproveitar estrutura existente (usuário × centro de custo / departamento); gestor só acessa seu CC; ADM acessa todos.

---

## 6. Integração com JAPPay

- Fonte do “realizado”: pagamentos (schedules/requests) com status **Pago**, usando código do centro de custo (e item, quando existir) do lançamento.  
- Mês de competência: usar data de execução do pagamento (ou data do schedule) para agrupar por mês/ano.  
- Garantir que o código de centro de custo no JAPPay seja o mesmo da planilha de orçamento (mesma chave em ambos os lados).

---

## 7. Respostas enquanto as rotas não existem

- O front trata **404** e **501** como “rota não implementada” e exibe listas vazias ou mensagens amigáveis.  
- Pode devolver 501 com corpo `{ message: "Not implemented" }` nas rotas ainda não desenvolvidas, para facilitar debug.

---

## 8. Referência do frontend

- **API client e tipos:** `japfinance-app/src/services/japBudgetApi.ts`  
- **Páginas:** `japfinance-app/src/modules/cost-centers/pages/Budget*.tsx` e `DepartmentsPage.tsx` / `DepartmentDetailPage.tsx` (estas já usam `costCentersApi` em `/api/cost-centers/*`).

Com isso o front está pronto para consumir as rotas assim que o backend estiver disponível.
