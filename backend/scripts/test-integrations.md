# Guia de Teste das Integrações

## ✅ Passos Concluídos

1. ✅ Migração SQL aplicada manualmente
2. ✅ Prisma Client atualizado (`npx prisma generate`)

## 🧪 Como Testar as Integrações

### 1. Reiniciar o Backend

```bash
cd backend
npm run dev
```

### 2. Testar no Frontend

1. **Acesse o Dashboard App**
2. **Crie ou edite um formulário**
3. **Vá na aba "Integrações"**
4. **Adicione uma integração de teste:**

#### Teste de Email:
- Tipo: Email
- Eventos: submission
- Destinatários: seu-email@exemplo.com

#### Teste de N8N:
- Tipo: N8N
- Eventos: submission
- Webhook URL: https://seu-n8n.com/webhook/...
- Método: POST

#### Teste de Slack:
- Tipo: Slack
- Eventos: submission
- Webhook URL: https://hooks.slack.com/services/...

### 3. Testar a Integração

1. Clique no botão de **teste** (ícone de tubo de ensaio) na integração
2. Verifique se recebeu:
   - **Email**: Verifique sua caixa de entrada
   - **N8N**: Verifique se o webhook foi disparado
   - **Slack**: Verifique se a mensagem apareceu no canal

### 4. Testar com Submissão Real

1. **Publique o formulário**
2. **Submeta o formulário** (via submission-app)
3. **Verifique se as integrações foram disparadas:**
   - Email deve ser enviado
   - N8N deve receber o webhook
   - Slack deve receber a mensagem

## 🔍 Verificar Logs

Se algo não funcionar, verifique os logs do backend:

```bash
# No terminal do backend, você verá logs como:
📧 Email enviado com sucesso
🔗 Webhook N8N enviado com sucesso
💬 Mensagem Slack enviada com sucesso
```

## ⚠️ Troubleshooting

### Integração não aparece na lista
- Verifique se o formulário foi salvo (tem ID)
- Verifique os logs do backend para erros

### Teste falha
- **Email**: Verifique as configurações SMTP no `.env`
- **N8N**: Verifique se a URL do webhook está correta
- **Slack**: Verifique se o webhook URL está válido

### Integração não dispara na submissão
- Verifique se a integração está **ativa** (toggle verde)
- Verifique se o evento está configurado (submission, approval, etc.)
- Verifique os logs do backend

## 📝 Próximos Passos

Após testar as integrações básicas, você pode:

1. **Configurar integrações reais** para seus formulários
2. **Implementar integrações Google Apps** (se necessário)
3. **Melhorar lógica condicional**
4. **Implementar migração do JOTFORM**
