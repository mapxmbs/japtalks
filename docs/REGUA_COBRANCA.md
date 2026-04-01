# Régua de Cobrança e Integrações (SISPRO, Marketing Cloud, GoTo) — v2 (alinhado para backend)

Especificação executável da régua de cobrança (17 etapas) e integrações SISPRO (títulos), Marketing Cloud (disparos automáticos) e GoTo (cobrança manual/voz), com governança, idempotência, auditoria e regras de canal.

---

## 0) Visão executiva (decisões-chave)

- **SISPRO** é o *system of record* (títulos/clientes/status financeiro).
- O **sistema de cobrança** é o *system of engagement* (motor da régua, agenda, auditoria, fila do cobrador).
- **Marketing Cloud** executa **somente** disparos automáticos (e-mail/WhatsApp) nas etapas definidas.
- **GoTo** é o cockpit operacional do cobrador: **ligações + registro/auditoria** e **mensagens manuais** (sem automação de envio pelo backend, salvo se o contrato/API suportar).

> Diretriz: **a régua decide** (quando, quem, canal, template). **Os provedores executam** e devolvem status.

---

## 1) Papel das integrações

| Sistema                        | Função                                                                 |
|--------------------------------|------------------------------------------------------------------------|
| **SISPRO**                     | API para obter **títulos a vencer/vencidos**, status (pago/aberto/renegociado) e dados do cliente/contato. |
| **Salesforce Marketing Cloud** | **Disparos automáticos** (e-mail + WhatsApp) e eventos de entrega/falha. |
| **GoTo**                       | **Ligações** e **mensagens manuais** do cobrador, com registro de atividades e telemetria de chamadas. |

---

## 2) Regras Gerais (obrigatórias)

### 2.1 Regra de canal automático (Marketing Cloud)

- **Valor do título > R$ 20.000** → **WhatsApp automático**
- **Valor do título ≤ R$ 20.000** → **E-mail automático**

### 2.2 Regras de governança e compliance (LGPD/boas práticas)

- **Consentimento por canal** (whatsapp/email) deve ser respeitado.
- Se **WhatsApp sem consentimento** ou número inválido → **fallback para E-mail** (se consentido) ou gerar **Tarefa Manual**.
- Se **E-mail bounce/invalid** → gerar **Tarefa Manual**.
- **Janelas de envio** (recomendado): horário comercial e “quiet hours” configuráveis.
- **Dias sem contato**: D+30 e D+48 (apenas ação administrativa; sem mensagens e sem ligações).

### 2.3 Idempotência (evitar duplicidade)

Cada etapa executada deve ter uma **chave única**:

- `idempotency_key = titulo_id + etapa_code + versao_regua`

Sem isso, job reprocessado = cliente recebe mensagens duplicadas.

---

## 3) Régua de cobrança (17 etapas) — tabela “codificável”

**Legenda:**

- **Tipo**: AUTO (MC) | MANUAL (GoTo) | ADMIN (sem contato)
- **Canal AUTO**: aplicado pela regra dos R$20k + consentimento + fallback
- **Canal MANUAL**: decidido pelo cobrador (whatsapp/ligação/e-mail formal)

| # | Etapa | Dia | Tipo | Objetivo | Canal | Responsável |
|---|------|-----|------|----------|-------|-------------|
| 1 | Lembrete antecipado | D-7 | AUTO | Alertar vencimento em 7 dias | AUTO: E-mail/WhatsApp | Marketing Cloud |
| 2 | Lembrete de proximidade | D-3 | AUTO | Reforço amigável da proximidade | AUTO: E-mail/WhatsApp | Marketing Cloud |
| 3 | Vencimento hoje | D0 | AUTO | Aviso de vencimento hoje | AUTO: E-mail/WhatsApp | Marketing Cloud |
| 4 | Pós-vencimento 1 | D+1 | AUTO | Primeira mensagem pós-vencimento | AUTO: E-mail/WhatsApp | Marketing Cloud |
| 5 | Mensagem gentil | D+5 | AUTO | Oferta de suporte | AUTO: E-mail/WhatsApp | Marketing Cloud |
| 6 | Cobrança leve | D+10 | AUTO | Buscar previsão de pagamento mantendo relacionamento | AUTO: E-mail/WhatsApp | Marketing Cloud |
| 7 | Reforço pessoal | D+15 | MANUAL | Cobrança humana, clara e acolhedora | WhatsApp/E-mail formal/Ligação | Cobrador (GoTo) |
| 8 | Cuidado e proximidade | D+20 | MANUAL | Proximidade e cuidado com cliente | WhatsApp/Ligação | Cobrador (GoTo) |
| 9 | Aviso pré-Serasa/SPC | D+27 | MANUAL | Aviso crítico com transparência | WhatsApp/Ligação | Cobrador (GoTo) |
| 10 | Serasa/SPC - hibernação | D+30 | ADMIN | Envio para Serasa + início hibernação (18 dias) | Sem contato | Sistema/Financeiro |
| 11 | Comunicação hibernação | D+33 | MANUAL | Informar status (hibernação) com cuidado | WhatsApp | Cobrador (GoTo) |
| 12 | Reforço orientador | D+40 | MANUAL | Ainda há tempo; suporte disponível | WhatsApp/Ligação leve | Cobrador (GoTo) |
| 13 | Aviso final hibernação | D+47 | MANUAL (recomendado) | Último aviso antes da negativação | WhatsApp + E-mail (formal) | Cobrador (GoTo) |
| 14 | Negativação efetiva | D+48 | ADMIN | Negativação + bloqueio compras a prazo | Sem contato | Sistema/Financeiro |
| 15 | Acompanhamento respeitoso | D+60 | MANUAL | Pós-negativação; postura colaborativa | WhatsApp | Cobrador (GoTo) |
| 16 | Última tentativa | D+75 | MANUAL | Última oportunidade antes jurídico | WhatsApp/Ligação | Cobrador (GoTo) |
| 17 | Encaminhamento jurídico | D+90 | MANUAL (recomendado) | Encaminhar jurídico e manter canal aberto | WhatsApp + E-mail formal | Cobrador/Financeiro |

**Decisão recomendada:** etapas 13 e 17 como **MANUAL** por serem sensíveis (risco reputacional/jurídico). Se quiser automatizar, use **human approval** (aprovação antes do envio).

---

## 4) Onde integrar as APIs no backend (pontos de acoplamento)

### 4.1 SISPRO (Ingestão e sincronismo)

**Integração no ERP Adapter**, com rotinas:

- **Pull/Delta**: buscar títulos abertos e seus vencimentos (a vencer/vencidos).
- **Status**: pago, cancelado, renegociado, parcial.
- **Contato**: e-mail/telefone/whatsapp do cliente e preferências (se existir).
- (Opcional) **Bloqueio**: sinalizar bloqueio de compras a prazo após negativação.

**Saída para o motor da régua:** eventos internos e atualização de base local.

### 4.2 Motor da Régua (core do sistema)

- Calcula `dias_relativos` por título (D-7…D+90).
- Gera/atualiza **Execuções de Etapa** (ledger) + **Tarefas do cobrador**.
- Decide canal automático (20k + consentimento + fallback).
- Publica evento para disparo automático (Marketing Cloud).
- Registra auditoria e timeline por título.

### 4.3 Marketing Cloud (Disparo automático)

**Integração no Dispatch Service:**

- Enviar evento para Journey (recomendado para cadência e governança).
- Receber webhooks/eventos de entrega/falha e atualizar a execução da etapa.

### 4.4 GoTo (Operação manual + telemetria)

**Integração no Cockpit do Cobrador:**

- Click-to-call (ação do usuário)
- Registro automático via eventos de chamada (answered/ended/duration).
- Mensagens manuais: o sistema fornece **scripts/templates** e registra o “outcome” (feito/não feito).

---

## 5) APIs necessárias (contrato por provedor)

Resumo do que o backend precisa **consumir** ou **expor** para a régua funcionar. Os contratos exatos (URLs, payloads, autenticação) devem ser alinhados com cada provedor.

### 5.1 SISPRO (Cobrança — títulos a vencer e vencidos)

> **Nota:** O documento `docs/REQUISITOS_INTEGRACAO_SISPRO.md` cobre integração com o Sispro para **Notas Fiscais / Solicitações de Pagamento**. Para a **régua de cobrança** são necessárias APIs específicas de **títulos/recebíveis** (a receber do cliente). Podem ser do mesmo ERP, com endpoints ou módulo diferente.

| Necessidade | Descrição | Observação |
|-------------|-----------|------------|
| **Listar títulos a vencer e vencidos** | GET (ou POST com filtros) para obter títulos em aberto com vencimento em intervalo (ex.: D-7 a D+90). Campos mínimos: `titulo_id`, `cliente_id`, `valor`, `vencimento`, `status`, `saldo`. | Pull/Delta para alimentar o motor da régua. |
| **Status do título** | Saber se está pago, cancelado, renegociado, parcial. | Atualização periódica ou webhook para não disparar para título já pago. |
| **Dados do cliente/contato** | Por cliente ou por título: `email`, `telefone`, `whatsapp`; idealmente `consent_whatsapp`, `consent_email` (ou equivalente). | Necessário para canal (regra 20k + fallback) e para GoTo (ligar/mensagem). |
| **(Opcional) Bloqueio pós-negativação** | Sinalizar no ERP bloqueio de compras a prazo após D+48. | Pode ser via API ou processo manual; definir com Sispro. |

**Campos sugeridos no contrato SISPRO (resposta de títulos):** `titulo_id`, `cliente_id`, `cliente_nome`, `cliente_doc`, `valor`, `vencimento`, `status`, `saldo`, `dias_atraso`; e em contato: `email`, `telefone`, `whatsapp`, `consent_email`, `consent_whatsapp`.

### 5.2 Salesforce Marketing Cloud

| Necessidade | Descrição | Observação |
|-------------|-----------|------------|
| **Disparo automático (e-mail)** | Enviar e-mail transacional ou acionar Journey com variáveis (nome, valor, vencimento, etapa_code, link/linha digitável). | Autenticação: Server-to-Server ou OAuth; API REST (ex.: Send Single Email, Triggered Sends, ou evento para Journey). |
| **Disparo automático (WhatsApp)** | Enviar mensagem WhatsApp via canal integrado ao MC (ex.: WhatsApp Business API). | Templates aprovados; variáveis dinâmicas conforme etapa. |
| **Eventos de retorno (entrega/falha)** | Webhooks ou eventos: entregue, bounce, falha, opt-out. | Para atualizar `ExecucaoEtapa` (ENTREGUE/FALHOU) e gerar Tarefa Manual em fallback. |
| **Idempotência** | Enviar com chave única (`idempotency_key` ou equivalente) para evitar duplicidade. | Se o MC não suportar, tratar no nosso backend (não reenviar mesma etapa já DISPARADO/ENTREGUE). |

**Nosso backend:** publica evento (titulo_id, etapa_code, canal, template_id, variáveis) → serviço de integração chama a API do MC e persiste o resultado.

### 5.3 GoTo (GoTo Connect / comunicação)

| Necessidade | Descrição | Observação |
|-------------|-----------|------------|
| **Click-to-call** | Iniciar chamada a partir do sistema (cobrador clica em "Ligar" para o telefone do cliente). | API de voz (ex.: Devices and Calls); o backend pode expor um endpoint que o front chama com `cliente_id`/telefone e o GoTo inicia a chamada. |
| **Eventos de chamada** | Notificações: chamada atendida, encerrada, duração. | Para auditoria e registro em `Interacao` (origem MANUAL, canal LIGACAO). Webhook ou polling conforme documentação GoTo. |
| **Mensagens manuais** | Se a GoTo oferecer API de envio de SMS/WhatsApp: o cobrador dispara a mensagem pela nossa tela e o backend registra o outcome. | Caso contrário: apenas scripts/templates na tela e registro manual do outcome (feito/não feito) pelo cobrador. |

**Nosso backend:** expõe endpoints como `POST /api/japreceive/actions/call` (click-to-call) e, se houver, `POST /api/japreceive/actions/send-message`; consome webhooks/eventos do GoTo para preencher `Interacao` e telemetria.

### 5.4 Resumo — quem fornece o quê

| Provedor | APIs que **eles** fornecem (precisamos consumir) | APIs que **nós** podemos expor (para o front / webhooks) |
|----------|---------------------------------------------------|----------------------------------------------------------|
| **SISPRO** | GET (ou equivalente) títulos a vencer/vencidos + contatos; eventualmente webhook de status. | — |
| **Marketing Cloud** | REST para disparo (e-mail/WhatsApp) e opcionalmente idempotency; webhooks de entrega/falha. | Webhook URL para o MC chamar em eventos de entrega/falha. |
| **GoTo** | API de voz (click-to-call), eventos de chamada; eventualmente API de mensagem. | Webhook URL para eventos de chamada (se suportado). |

---

## 6) Modelo de dados mínimo (para não quebrar depois)

**Entidades:**

- **Cliente** (id, nome, doc)
- **ContatoCliente** (email, whatsapp, telefone, consent_whatsapp, consent_email, preferencia_canal)
- **Titulo** (id, cliente_id, valor, vencimento, status, saldo, dias_atraso)
- **CicloCobranca** (titulo_id, versao_regua, status: ATIVO/PAUSADO/ENCERRADO)
- **ExecucaoEtapa** (titulo_id, etapa_code, data_prevista, status: PENDENTE/DISPARADO/ENTREGUE/FALHOU/CANCELADO)
- **Interacao** (titulo_id, canal, origem AUTO/MANUAL, provider_id, status, timestamps)
- **TarefaCobrador** (titulo_id, etapa_code, responsavel, status, observacao/outcome)

**Chave única:**

- `unique(titulo_id, etapa_code, versao_regua)`

---

## 7) Jobs/Scheduler (como a régua roda)

- **Job diário** (ex.: 05:00): recalcular dias/etapas e criar ExecucaoEtapa do dia.
- **Job contínuo** (5–15 min): executar ExecucaoEtapa PENDENTE quando `data_prevista <= agora`:
  - se AUTO → publicar disparo MC
  - se MANUAL → garantir tarefa na fila do cobrador
  - se ADMIN → executar ação administrativa e registrar

---

## 8) Observabilidade e controle (não-negociável)

- Métricas por etapa: disparos, entregas, falhas, conversão em pagamento.
- Logs com correlação: `titulo_id`, `cliente_id`, `etapa_code`, `provider_message_id`.
- Retentativas com backoff em integrações (MC/GoTo/Sispro).
- Dead-letter queue para eventos que falharem.

---

## 9) Próximos passos (checklist)

1. Confirmar contrato técnico SISPRO (endpoints + campos: titulo_id, vencimento, valor, status, contatos).
2. Definir no Marketing Cloud:
   - Journeys por etapa (ou uma Journey com switch por `etapa_code`)
   - templates e variáveis (nome, valor, vencimento, link/linha digitável)
   - eventos de retorno (delivery/failure).
3. Confirmar GoTo:
   - click-to-call e eventos de chamada
   - se existe suporte/integração para mensagens manuais via interface e como registrar outcome.
4. Implementar base local + ExecucaoEtapa (idempotência) + timeline.
5. Implementar Job diário + Job contínuo + fila do cobrador.
