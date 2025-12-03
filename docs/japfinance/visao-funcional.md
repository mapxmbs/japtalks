---
title: JAPFinance • Visão Funcional
last_updated: 2025-11-11
status: Em desenvolvimento
---

# JAPFinance — Sistema Integrado de Contas a Pagar

O JAPFinance centraliza o fluxo completo de contas a pagar da JAPURÁ PNEUS S.A., digitalizando a jornada desde a solicitação até a comprovação do pagamento. O módulo foi concebido para substituir processos manuais, garantir rastreabilidade e oferecer indicadores em tempo real para as áreas solicitantes, controladoria e contas a pagar.

## Objetivos

- **Centralizar** solicitações de pagamento em um único sistema padronizado.
- **Automatizar** a validação orçamentária e o checklist de compliance.
- **Reduzir** retrabalho e tempo de aprovação com notificações e logs automáticos.
- **Oferecer** dashboards executivos com indicadores de fluxo de caixa, SLAs e gargalos.
- **Garantir** transparência e governança financeira com trilha de auditoria completa.

## Módulos do Fluxo

| Etapa | Responsável principal | Resultado |
|-------|-----------------------|-----------|
| 1. Solicitação de Pagamento | Área solicitante | Requisição registrada e validada contra duplicidades |
| 2. Validação Orçamentária | Controladoria (automático + analista) | Aprovação, alerta ou reprovação do orçamento |
| 3. Compliance | Controladoria / Compliance | Checklist manual concluído, pendências formalizadas |
| 4. Programação de Pagamento | Contas a Pagar | Pagamento programado, executado e comprovante anexado |
| 5. Dashboard & Auditoria | Gestão financeira | Indicadores em tempo real, logs e histórico de decisões |

### 1. Solicitação de Pagamento

- Tipos suportados: **Interno** (obrigatório orçamento) e **Fornecedor/Contas** (vai direto para compliance).
- Campos principais: 
  - Tipo de gasto, centro de custo (select com opções existentes)
  - Fornecedor/CNPJ (obrigatório para tipo SUPPLIER)
  - **Valor único** (campo simplificado, substituindo valor bruto/líquido)
  - **Data limite de pagamento** (obrigatória)
  - Descrição, nº do documento
- Uploads aceitos: nota fiscal, contrato, comprovantes, boletos.
- Possui validação automática de duplicidades (documento, CNPJ, valor, data).
- **Validação orçamentária automática** executada na criação.

### 2. Validação Orçamentária

| Etapa | Descrição |
|-------|-----------|
| **Execução Automática** | Executada automaticamente na criação da solicitação de pagamento. |
| Consulta automática | Calcula saldo disponível, comprometido e pendente por centro de custo. |
| Avaliação | Classifica como **APPROVED** (aprovado), **WARNING** (alerta - ultrapassou threshold) ou **REJECTED** (reprovado). |
| Transição de Status | Se APPROVED ou WARNING → transição para `COMPLIANCE_PENDING`. Se REJECTED → mantém `BUDGET_REJECTED`. |
| Logs | Campos analisados, analista responsável, timestamp e observações são armazenados em `budgetChecks`. |

### 3. Compliance Financeiro

Checklist manual contemplando documentação, regularidade fiscal e aderência às políticas. Os itens avaliados geram status **Aprovado**, **Pendente** ou **Reprovado** com notas para rastreabilidade.

### 4. Programação de Pagamento

- **Criação Manual:** Programação criada manualmente na página de Programação de Pagamentos após aprovação de compliance.
- Formas suportadas: PIX, TED, TEF, transferência, boleto.
- Campos: banco, agência, conta, chave PIX, data programada, responsável, notas.
- Gera histórico de status: **SCHEDULED** (programado), **PAID** (pago), **CANCELED** (cancelado).
- Permite anexar comprovantes e registrar execução com data e protocolo.

### 5. Dashboard e Auditoria

- Painel em tempo real com volume por tipo, total solicitado/aprovado, despesas por centro de custo, SLAs e tempos médios.
- Logs automáticos para cada mudança de status com usuário, data e comentários.

## Perfis Envolvidos

- **Solicitante**: cadastra requisições (qualquer área autorizada).
- **Controller**: valida orçamentos e executa compliance.
- **Contas a Pagar**: programa e executa pagamentos.
- **Gestores / Diretoria**: acompanham indicadores e aprovam exceções.
- **Auditoria**: consulta trilhas e logs para compliance.

## Benefícios

- Processo unificado para internos e fornecedores.
- Eliminação de planilhas paralelas e e-mails dispersos.
- Alertas automáticos de orçamento e compliance.
- Indicadores e dashboards integrados ao ecossistema JAPHub.
- Governança financeira com rastreabilidade ponta a ponta.

---

> **Próximos passos:** consultar o [Guia de UX](./ux-guidelines.md) para referências visuais, componentes e micro-interações do novo módulo. A especificação técnica da API está disponível em `docs/api-reference/japfinance.md`.

