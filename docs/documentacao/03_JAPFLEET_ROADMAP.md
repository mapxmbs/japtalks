# JapFleet — Roadmap: O que Ainda Falta Implementar

**Pendências e Funcionalidades Planejadas**
Última atualização: Março de 2026

---

## Contexto

O JapFleet possui todos os módulos core funcionando: frota, manutenções, preventiva, combustível, mapa, inspeções/checklist (com backend, detalhe, rascunho e criar OS), relatórios, motoristas e arquivos.

Este documento descreve o que ainda falta, organizado por prioridade e tema.

---

## Prioridade Alta

---

### 1. Validação de Orçamentos de Terceiros (funcionalidade ex-JapInspect)

**O problema:**
O responsável pela frota (Gustavo) fecha um orçamento com uma oficina por R$ 2.000. O prestador de serviço então entra em contato diretamente com o financeiro e envia uma cobrança de R$ 3.000. O financeiro, sem acesso ao orçamento original no sistema, aceita o valor diferente.

**O que precisa ser construído:**
Um controle de divergência entre o valor aprovado para uma manutenção e o valor da nota/cobrança recebida.

**Fluxo planejado:**
1. O responsável cria e aprova uma manutenção com o custo combinado (ex.: R$ 2.000)
2. Quando a manutenção é concluída, o sistema registra o valor real cobrado
3. Se o valor real divergir do aprovado além de uma tolerância configurável, o sistema marca a manutenção como "divergência de valor" e bloqueia a conclusão sem uma justificativa ou reaprovação
4. O financeiro vê no sistema o valor aprovado ao receber a cobrança do prestador, podendo questionar imediatamente

**Impacto:** Direto na redução de pagamentos indevidos e no controle financeiro da frota.

**Status:** A planejar — requer definição do fluxo de aprovação com o time

---

### 2. Ajustes Pendentes no Módulo de Checklist (UI)

O backend e a tela de detalhe do checklist estão completos. Ainda faltam alguns ajustes na interface do wizard (o formulário de execução da inspeção):

#### 2a. Validação por etapa
**Situação atual:** O botão "Próximo" só bloqueia quando fotos obrigatórias estão faltando.

**O que falta:** Antes de avançar para a próxima etapa, o sistema deve também verificar que:
- Todos os itens da etapa atual têm resultado marcado (PASSOU ou FALHOU)
- Itens marcados como FALHOU têm uma descrição preenchida

Itens pendentes devem ser destacados visualmente (borda vermelha, mensagem explicativa) para o usuário saber exatamente o que está faltando.

#### 2b. Botão "Salvar Rascunho" na interface
**Situação atual:** O backend de rascunho está implementado (`POST /executions/draft` e `PUT /executions/:id`), mas a interface do wizard não expõe o botão "Salvar Rascunho" explicitamente para o usuário.

**O que falta:** Adicionar o botão no rodapé do wizard, ao lado dos botões de Anterior/Próximo, para que o usuário possa salvar o progresso intencionalmente e sair.

#### 2c. Assinatura digital no wizard
**Situação atual:** O backend aceita `signatureFileId` no endpoint de conclusão (`POST /executions/:id/complete`), e o campo existe no banco de dados. Mas a etapa de revisão do wizard não possui o componente de assinatura.

**O que falta:**
- Adicionar campo de assinatura por toque/mouse na etapa de revisão
- Adicionar checkbox "Declaro que as informações acima são verdadeiras"
- Capturar a assinatura como imagem, fazer upload e enviar o `signatureFileId` ao concluir

#### 2d. Nomenclatura dos itens padrão
**Situação atual:** Os itens e seções padrão do template de inspeção (`DEFAULT_SECTIONS` no código do frontend) usam nomes resumidos ("Faróis", "Espelhos", "Pneus") que divergem do design original planejado ("Faróis e Sinalização", "Espelhos e Vidros", "Painéis da Carroceria").

**O que falta:** Atualizar os nomes padrão para seguir o design definido.

---

## Prioridade Média

---

### 3. Integração Veloe Go — Completar e Estabilizar

**Situação atual:** A integração com o cartão Veloe está implementada para vinculação do cartão ao veículo, visualização de saldo e sincronização manual de transações. A base funciona.

**O que falta:**

- **Sincronização automática periódica:** Hoje a sincronização é disparada manualmente. O objetivo é que as transações Veloe sejam importadas automaticamente em intervalos regulares (ex.: a cada hora), sem precisar que alguém clique em "sincronizar".

- **Deduplicação:** Garantir que uma transação já registrada manualmente pelo responsável não seja importada novamente como duplicata quando sincronizada pelo Veloe.

- **Tratamento de erros de sincronização:** Quando a API do Veloe está fora do ar ou o token expira, o sistema deve notificar o responsável em vez de falhar silenciosamente.

- **Notificação de nova transação importada:** Quando um abastecimento é importado automaticamente do Veloe, o responsável deve receber uma notificação para revisão.

---

### 4. Rastreador GPS — Validação e Histórico

**Situação atual:** O código de integração com rastreadores GPS existe no backend. A posição atual dos veículos é exibida no mapa.

**O que falta:**

- **Validação com hardware real:** A integração precisa ser testada e validada com o modelo específico de rastreador GPS que a empresa usa ou planeja usar.

- **Histórico de trajeto no mapa:** Atualmente o mapa exibe apenas a posição atual de cada veículo. O objetivo é que seja possível selecionar um veículo e um período e visualizar o trajeto percorrido como uma linha no mapa.

- **Geofencing (delimitação de área):** Alertas automáticos quando um veículo sai de uma área geográfica definida (ex.: saiu do raio de operação esperado).

---

### 5. Notificações — Conectar ao JapFleet

**Situação atual:** A infraestrutura de notificações do JAPLOG existe e funciona. O JapFleet ainda não está totalmente conectado a ela.

**O que falta — eventos que devem gerar notificações:**
- Novo alerta preventivo gerado (serviço vencido ou vencendo)
- Manutenção aprovada ou rejeitada
- Manutenção com divergência de valor detectada (item 1 deste roadmap)
- Inspeção com falhas concluída
- Documento de veículo próximo do vencimento
- Transação Veloe importada automaticamente

---

### 6. Exportação de Relatórios

**Situação atual:** Os relatórios estão disponíveis na tela mas não podem ser exportados.

**O que falta:**
- Exportar relatório de combustível do período para PDF ou Excel
- Exportar histórico de manutenções para CSV/Excel
- Exportar relatório de inspeções com pontuações para PDF
- Exportar relatório consolidado de custos da frota por período

---

### 7. Relatório por Motorista

**Situação atual:** Os relatórios são agrupados por veículo.

**O que falta:**
Um relatório que agrupe dados por motorista:
- Total de combustível consumido por motorista
- Número de abastecimentos
- Eficiência média (km/litro)
- Inspeções realizadas e média de pontuação
- Ocorrências (itens reprovados em inspeções)

---

## Prioridade Baixa — Novas Funcionalidades

---

### 8. Controle de Documentos do Veículo com Vencimento

**O que é:**
Cada veículo possui documentos que vencem periodicamente: CRLV (licenciamento), seguro obrigatório (DPVAT), seguro opcional, revisão técnica do DETRAN, tacógrafo (para veículos obrigados).

**O que está planejado:**
- Campos dedicados para cada tipo de documento com data de vencimento
- Upload do documento digitalizado
- Alertas automáticos configuráveis: X dias antes do vencimento
- Painel de documentos da frota mostrando o que está vencido ou vencendo

---

### 9. Controle de Pneus

**O que é:**
Controle específico do ciclo de vida dos pneus — uma das maiores fontes de custo e risco na frota.

**O que está planejado:**
- Registro de qual pneu está em qual posição de cada veículo (dianteiro esquerdo, traseiro direito, etc.)
- Registro de troca e rodízio com data e quilometragem
- Alerta automático baseado em quilometragem desde a última troca (ex.: alertar aos 40.000 km)
- Histórico de pneus por veículo

---

### 10. Controle de Multas e Infrações

**O que é:**
Registro e acompanhamento de autuações de trânsito recebidas pelos veículos da frota.

**O que está planejado:**
- Registro de multa com data, tipo de infração, valor, prazo e veículo
- Identificação do motorista no momento da infração (se disponível)
- Acompanhamento de processo de recurso (interposto, em julgamento, deferido, indeferido)
- Registro de pagamento
- Relatório de multas por veículo e por motorista

---

## Resumo das Pendências

### Alta Prioridade

| # | O que | Impacto |
|---|---|---|
| 1 | Validação de orçamentos de terceiros | Evita pagamentos indevidos ao financeiro |
| 2a | Validação por etapa no wizard do checklist | Inspeções incompletas não deveriam ser salvas |
| 2b | Botão "Salvar Rascunho" na UI do wizard | Backend pronto, falta expor na interface |
| 2c | Assinatura digital no wizard | Inspeções sem assinatura carecem de valor documental |

### Média Prioridade

| # | O que | Impacto |
|---|---|---|
| 3 | Veloe — sync automático e deduplicação | Reduz trabalho manual de conciliação |
| 4 | GPS — histórico de trajeto | Rastreabilidade de rotas |
| 5 | Notificações conectadas ao JapFleet | Alertas chegam até o responsável |
| 6 | Exportação de relatórios | Relatórios fora do sistema (compartilhar, arquivar) |
| 7 | Relatório por motorista | Gestão de responsabilidade por condutor |

### Baixa Prioridade (novas funcionalidades)

| # | O que | Impacto |
|---|---|---|
| 8 | Documentos com vencimento | Evita licenciamentos e seguros vencidos |
| 9 | Controle de pneus | Redução de custo e risco de acidente |
| 10 | Controle de multas | Acompanhamento de infrações e recursos |
| 11 | Integração SISPRO | Unificação dos sistemas |
| 12 | App mobile para motoristas | Autonomia e rastreamento em tempo real |

---

## Ordem de Implementação Sugerida

### Fase 1 — Fechar o checklist e validação de orçamentos
1. Assinatura digital no wizard
2. Validação por etapa no wizard
3. Botão "Salvar Rascunho" na UI
4. Nomenclatura padrão dos itens do template
5. Validação de orçamentos de terceiros (fluxo de divergência de valor)

### Fase 2 — Integrações e notificações
6. Veloe — sincronização automática e deduplicação
7. GPS — histórico de trajeto
8. Notificações — conectar eventos do JapFleet

### Fase 3 — Relatórios e gestão avançada
9. Exportação de relatórios (PDF/Excel)
10. Relatório por motorista
11. Controle de documentos com vencimento

### Fase 4 — Novas funcionalidades
12. Controle de pneus
13. Controle de multas
