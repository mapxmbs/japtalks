# Checklist de Testes - Sistema de Notificações JAPPAY

Checklist manual para validar notificações do fluxo de solicitações (JAPFinance/JAPPay). Rotas e cenários verificados em uso.

## 📋 Pré-requisitos
- [ ] Backend rodando na porta 3001
- [ ] **JAPFinance (japfinance-app)** rodando na porta 5176 — é o frontend onde as notificações aparecem
- [ ] Usuário logado no sistema
- [ ] Ter pelo menos 2 usuários diferentes (um para criar solicitações, outro para revisar)

---

## 🧪 Testes por Tipo de Notificação

### 1. ⚠️ Notificação de Alerta de Orçamento (BUDGET_WARNING)

**Cenário:** Criar uma solicitação que exceda o limite de orçamento

**Passos:**
1. [ ] Criar uma nova solicitação de pagamento
2. [ ] Selecionar um centro de custo que esteja próximo do limite
3. [ ] Inserir um valor que cause `BUDGET_WARNING`
4. [ ] Submeter a solicitação

**Validações:**
- [ ] Notificação aparece para o **Department Manager** do centro de custo
- [ ] Notificação aparece para os **CFOs**
- [ ] Tipo da notificação: `warning`
- [ ] Título: "⚠️ Alerta de Orçamento: Solicitação próxima do limite"
- [ ] Mensagem contém: código da solicitação, nome do requester, centro de custo, valor, percentual de utilização
- [ ] `actionUrl`: `/jappay/requests`
- [ ] Ao clicar na notificação, navega para `/jappay/requests?requestId=xxx`
- [ ] Modal de detalhes abre automaticamente na página de solicitações

---

### 2. 📋 Notificação de Compliance Pendente (COMPLIANCE_PENDING)

**Cenário A:** Criar solicitação que vai direto para compliance

**Passos:**
1. [ ] Criar uma nova solicitação de pagamento
2. [ ] Selecionar centro de custo que **não** pule compliance
3. [ ] Status inicial deve ser `COMPLIANCE_PENDING` (ou passar por budget e chegar em compliance)
4. [ ] Submeter a solicitação

**Validações:**
- [ ] Notificação aparece para **todos os usuários de Compliance**
- [ ] Tipo da notificação: `action`
- [ ] Título: "Nova solicitação aguardando Compliance"
- [ ] Mensagem contém: código da solicitação, nome do requester, valor
- [ ] `actionUrl`: `/jappay/compliance`
- [ ] Ao clicar na notificação, navega para `/jappay/compliance?requestId=xxx`
- [ ] Modal de compliance abre automaticamente na página de compliance

**Cenário B:** Atualizar solicitação rejeitada/pendente com mudanças significativas

**Passos:**
1. [ ] Ter uma solicitação que foi rejeitada ou está pendente
2. [ ] Editar a solicitação com mudanças significativas (valor, fornecedor, etc)
3. [ ] Salvar as alterações

**Validações:**
- [ ] Notificação aparece para **todos os usuários de Compliance**
- [ ] Status da solicitação volta para `COMPLIANCE_PENDING`
- [ ] Mesmas validações do Cenário A

---

### 3. ✅ Notificação de Compliance Aprovado

**Passos:**
1. [ ] Ir para a página de Compliance Review
2. [ ] Selecionar uma solicitação pendente
3. [ ] Preencher o formulário de compliance
4. [ ] Marcar como **APROVADO**
5. [ ] Salvar a revisão

**Validações:**
- [ ] Notificação aparece para o **requester** (criador da solicitação)
- [ ] Tipo da notificação: `success`
- [ ] Título: "Solicitação aprovada em Compliance"
- [ ] Mensagem contém: código da solicitação
- [ ] `actionUrl`: `/jappay/requests`
- [ ] Ao clicar na notificação, navega para `/jappay/requests?requestId=xxx`
- [ ] Modal de detalhes abre automaticamente

---

### 4. ❌ Notificação de Compliance Rejeitado

**Passos:**
1. [ ] Ir para a página de Compliance Review
2. [ ] Selecionar uma solicitação pendente
3. [ ] Preencher o formulário de compliance
4. [ ] Marcar como **REJEITADO**
5. [ ] Salvar a revisão

**Validações:**
- [ ] Notificação aparece para o **requester** (criador da solicitação)
- [ ] Tipo da notificação: `error`
- [ ] Título: "Solicitação rejeitada em Compliance"
- [ ] Mensagem contém: código da solicitação e motivo da rejeição
- [ ] `actionUrl`: `/jappay/requests`
- [ ] Ao clicar na notificação, navega para `/jappay/requests?requestId=xxx`
- [ ] Modal de detalhes abre automaticamente

---

### 5. 📅 Notificação de Agendamento (SCHEDULED)

**Cenário A:** Agendar pagamento único

**Passos:**
1. [ ] Ter uma solicitação aprovada em compliance (status: `AWAITING_SCHEDULING`)
2. [ ] Ir para a página de Scheduling
3. [ ] Selecionar a solicitação
4. [ ] Agendar o pagamento (data única)
5. [ ] Salvar o agendamento

**Validações:**
- [ ] Notificação aparece para **todos os usuários de Scheduling**
- [ ] Notificação aparece para o **requester**
- [ ] Tipo da notificação: `action`
- [ ] Título: "Pagamento agendado"
- [ ] Mensagem contém: código da solicitação, data do agendamento, valor
- [ ] `actionUrl`: `/jappay/scheduling`
- [ ] Ao clicar na notificação, navega para `/jappay/scheduling?requestId=xxx`
- [ ] Modal de detalhes abre automaticamente

**Cenário B:** Agendar pagamento com parcelas

**Passos:**
1. [ ] Ter uma solicitação aprovada em compliance
2. [ ] Ir para a página de Scheduling
3. [ ] Selecionar a solicitação
4. [ ] Agendar com múltiplas parcelas
5. [ ] Salvar o agendamento

**Validações:**
- [ ] Mesmas validações do Cenário A
- [ ] Mensagem menciona parcelas (se aplicável)

---

### 6. 💰 Notificação de Pagamento Executado (PAID)

**Passos:**
1. [ ] Ter uma solicitação agendada (status: `SCHEDULED`)
2. [ ] Ir para a página de Accounts Payable
3. [ ] Selecionar a solicitação
4. [ ] Executar o pagamento
5. [ ] Confirmar a execução

**Validações:**
- [ ] Notificação aparece para o **requester**
- [ ] Notificação aparece para **todos os usuários de Accounts Paid**
- [ ] Tipo da notificação: `success`
- [ ] Título: "Pagamento realizado"
- [ ] Mensagem para requester: "Sua solicitação #xxx foi paga com sucesso"
- [ ] Mensagem para Accounts Paid: "Solicitação #xxx de [Nome] foi paga. Valor: R$ xxx"
- [ ] `actionUrl` para requester: `/jappay/requests`
- [ ] `actionUrl` para Accounts Paid: `/jappay/accounts-paid`
- [ ] Ao clicar na notificação, navega para a página correta com `requestId`
- [ ] Modal de detalhes abre automaticamente

---

### 7. 🚫 Notificação de Cancelamento (CANCELED)

**Passos:**
1. [ ] Ter uma solicitação em qualquer status (exceto PAID ou CLOSED)
2. [ ] Ir para a página de Payment Requests
3. [ ] Selecionar a solicitação
4. [ ] Clicar em "Cancelar"
5. [ ] Confirmar o cancelamento

**Validações:**
- [ ] Notificação aparece para o **requester**
- [ ] Se status era `COMPLIANCE_PENDING`: notificação para **Compliance Users**
- [ ] Se status era `AWAITING_SCHEDULING` ou `SCHEDULED`: notificação para **Scheduling Users**
- [ ] Tipo da notificação: `warning` ou `error`
- [ ] Título: "Solicitação cancelada"
- [ ] Mensagem contém: código da solicitação e motivo (se houver)
- [ ] `actionUrl`: `/jappay/requests`
- [ ] Ao clicar na notificação, navega para `/jappay/requests?requestId=xxx`
- [ ] Modal de detalhes abre automaticamente

---

## 🔔 Testes de Funcionalidades Gerais

### 8. Contador de Não Lidas

**Validações:**
- [ ] Badge no ícone de notificação mostra o número correto de não lidas
- [ ] Badge desaparece quando não há notificações não lidas
- [ ] Contador atualiza automaticamente a cada 30 segundos
- [ ] Contador atualiza imediatamente ao marcar como lida

---

### 9. Modal de Notificações

**Validações:**
- [ ] Modal abre ao clicar no ícone de notificação
- [ ] Modal fecha ao clicar fora dele
- [ ] Modal fecha ao clicar no X
- [ ] Lista de notificações é exibida corretamente
- [ ] Notificações não lidas aparecem destacadas
- [ ] Ícones corretos por tipo (success, error, warning, action, info)
- [ ] Tempo relativo é exibido corretamente ("há 2 minutos", etc)
- [ ] Botão "Marcar todas como lidas" funciona
- [ ] Botão de deletar (lixeira) funciona para cada notificação

---

### 10. Navegação e Abertura de Modais

**Validações para cada página:**
- [ ] Payment Requests: Modal de detalhes abre automaticamente
- [ ] Compliance Review: Modal de compliance abre automaticamente
- [ ] Scheduling: Modal de detalhes abre automaticamente
- [ ] Accounts Payable: Modal de detalhes abre automaticamente
- [ ] Accounts Paid: Modal de detalhes abre automaticamente
- [ ] Query param `requestId` é removido da URL após abrir o modal
- [ ] Navegação funciona tanto para notificações antigas (com ID no path) quanto novas

---

### 11. Performance e Polling

**Validações:**
- [ ] Notificações são atualizadas a cada 30 segundos
- [ ] Não há múltiplas requisições simultâneas
- [ ] Polling para quando o modal está fechado (se implementado)
- [ ] Performance não é afetada com muitas notificações

---

### 12. Tratamento de Erros

**Validações:**
- [ ] Erro ao carregar notificações é tratado graciosamente
- [ ] Mensagem de erro é exibida se a API falhar
- [ ] Sistema continua funcionando mesmo se notificações falharem
- [ ] Logs de erro aparecem no console do backend (se aplicável)

---

## 📝 Notas de Teste

**Data do teste:** _______________
**Testador:** _______________
**Ambiente:** [ ] Desenvolvimento [ ] Produção

**Problemas encontrados:**
1. 
2. 
3. 

**Observações:**
- 
- 
- 

---

## ✅ Resultado Final

- [ ] Todos os testes passaram
- [ ] Sistema está pronto para produção
- [ ] Documentação atualizada

