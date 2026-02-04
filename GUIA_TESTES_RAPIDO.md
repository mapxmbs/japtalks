# 🚀 Guia Rápido de Testes - Sistema de Notificações

Guia enxuto para validar notificações (API, fluxo e checklist visual). Para checklist completo por tipo de notificação, use `TESTES_NOTIFICACOES.md`.

## ⚡ Início Rápido

### 1. Verificar se os serviços estão rodando

**Backend:**
```bash
# Verificar se está rodando na porta 3001
curl http://localhost:3001/api/health
```

**Frontend (JAPFinance/JAPPay – onde as notificações aparecem):**
- Abrir http://localhost:5176 (japfinance-app) no navegador
- Verificar se está logado

---

## 🧪 Teste Rápido #1: Verificar API de Notificações

### Passo 1: Verificar se a API está acessível
1. Abrir o navegador
2. Abrir DevTools (F12) → Console
3. Executar no console:
```javascript
// Verificar se o token está disponível (chave usada pelo JAPHub)
localStorage.getItem('japhub_token')
```

### Passo 2: Testar endpoint de notificações
No console do navegador:
```javascript
fetch('http://localhost:3001/api/notifications', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('japhub_token')}`
  }
})
.then(r => r.json())
.then(data => console.log('Notificações:', data))
.catch(err => console.error('Erro:', err))
```

**Resultado esperado:** Array de notificações ou array vazio `[]`

---

## 🧪 Teste Rápido #2: Criar uma Notificação de Teste

### Via Backend (se tiver acesso ao Prisma Studio ou banco)

```sql
-- Inserir notificação de teste diretamente no banco (tabela: notifications)
INSERT INTO notifications (
  id,
  user_id,
  title,
  message,
  type,
  is_read,
  data,
  created_at
) VALUES (
  gen_random_uuid(),
  'SEU_USER_ID_AQUI', -- Substituir pelo ID do usuário logado
  'Teste de Notificação',
  'Esta é uma notificação de teste',
  'info',
  false,
  '{"resourceType": "payment_request", "resourceId": "test-123", "actionUrl": "/jappay/requests"}'::jsonb,
  NOW()
);
```

### Ou criar via API (se tiver endpoint de admin)

---

## 🧪 Teste Rápido #3: Testar Fluxo Completo

### Cenário Simples: Criar Solicitação → Compliance

1. **Criar uma solicitação de pagamento:**
   - Ir para `/jappay/requests`
   - Clicar em "Nova Solicitação"
   - Preencher os dados obrigatórios
   - Selecionar um centro de custo que **não** pule compliance
   - Submeter

2. **Verificar notificação:**
   - Verificar se o badge de notificações aparece no topbar
   - Clicar no ícone de notificação
   - Verificar se aparece notificação de "Nova solicitação aguardando Compliance"
   - Clicar na notificação
   - Verificar se navega para `/jappay/compliance?requestId=xxx`
   - Verificar se o modal de compliance abre automaticamente

3. **Aprovar em Compliance:**
   - Preencher o formulário de compliance
   - Marcar como aprovado
   - Salvar

4. **Verificar notificação de aprovação:**
   - Verificar se o requester recebeu notificação de "Solicitação aprovada"
   - Clicar na notificação
   - Verificar se navega para `/jappay/requests?requestId=xxx`
   - Verificar se o modal de detalhes abre

---

## 🔍 Checklist Visual Rápido

### No Topbar:
- [ ] Ícone de sino aparece
- [ ] Badge com número aparece quando há notificações não lidas
- [ ] Badge desaparece quando não há notificações não lidas

### No Modal de Notificações:
- [ ] Abre ao clicar no ícone
- [ ] Lista de notificações é exibida
- [ ] Notificações não lidas aparecem destacadas (fundo diferente)
- [ ] Ícones corretos por tipo (✓ success, ⚠ warning, ✗ error, ℹ info)
- [ ] Tempo relativo aparece ("há 2 minutos")
- [ ] Botão "Marcar todas como lidas" funciona
- [ ] Botão de deletar (lixeira) funciona

### Na Navegação:
- [ ] Ao clicar em notificação, navega para a página correta
- [ ] Query param `requestId` é adicionado à URL
- [ ] Modal abre automaticamente na página de destino
- [ ] Query param é removido após abrir o modal

---

## 🐛 Debugging

### Se as notificações não aparecem:

1. **Verificar console do navegador:**
   - Abrir DevTools (F12) → Console
   - Procurar por erros relacionados a `notifications` ou `notificationApi`

2. **Verificar console do backend:**
   - Verificar se há erros ao criar notificações
   - Verificar logs de `NotificationService`

3. **Verificar permissões:**
   - Verificar se o usuário tem permissão para o módulo `jappay`
   - Verificar se o usuário está nos grupos corretos (compliance, scheduling, etc)

4. **Verificar banco de dados:**
   - Verificar se a tabela `Notification` existe
   - Verificar se há notificações no banco:
   ```sql
   SELECT * FROM notifications WHERE user_id = 'SEU_USER_ID' ORDER BY created_at DESC LIMIT 10;
   ```

### Se a navegação não funciona:

1. **Verificar console do navegador:**
   - Verificar se há erros de navegação
   - Verificar se o `actionUrl` está correto

2. **Verificar URL:**
   - Verificar se a URL está sendo construída corretamente
   - Verificar se o `requestId` está sendo passado como query param

3. **Verificar rotas:**
   - Verificar se as rotas estão configuradas corretamente no `App.tsx`
   - Verificar se não há conflitos com rotas catch-all

---

## 📊 Métricas de Sucesso

Após os testes, você deve ter:
- ✅ Todas as notificações aparecendo no momento correto
- ✅ Navegação funcionando para todas as páginas
- ✅ Modais abrindo automaticamente
- ✅ Contador de não lidas atualizando em tempo real
- ✅ Sem erros no console

---

## 🎯 Próximos Passos Após Testes

1. Se tudo funcionar: Fazer commit e merge para main
2. Se houver problemas: Documentar e corrigir
3. Se precisar melhorias: Adicionar ao backlog

