# Configuração de Integrações com OAuth

## ✅ O que foi implementado

### 1. **N8N** - Webhook (sem autenticação)
- ✅ Implementado e funcional
- Usa webhook URL simples

### 2. **Slack** - Webhook OU OAuth
- ✅ Suporta dois métodos:
  - **Webhook**: Mais simples, apenas URL do webhook
  - **OAuth**: Mais robusto, usa Bot Token do Slack

### 3. **Google Apps** - OAuth 2.0 (obrigatório)
- ✅ Google Drive: Salvar arquivos JSON com submissões
- ✅ Google Sheets: Adicionar linhas em planilhas
- ✅ Google Calendar: Criar eventos para submissões

## 🔧 Configuração Necessária

### Variáveis de Ambiente (.env)

```env
# Google OAuth (já configurado)
GOOGLE_CLIENT_ID=seu-client-id
GOOGLE_CLIENT_SECRET=seu-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/callback

# Email SMTP (para integração de email)
EMAIL_SMTP_HOST=smtp.gmail.com
EMAIL_SMTP_PORT=587
EMAIL_SMTP_USER=seu-email@gmail.com
EMAIL_SMTP_PASS=sua-senha-app
```

### Google Cloud Console

1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um projeto ou selecione um existente
3. Ative as APIs necessárias:
   - **Google Drive API** (para Google Drive)
   - **Google Sheets API** (para Google Sheets)
   - **Google Calendar API** (para Google Calendar)
4. Configure OAuth consent screen:
   - Tipo: Interno (se for workspace) ou Externo
   - Adicione os scopes necessários:
     - `https://www.googleapis.com/auth/drive.file`
     - `https://www.googleapis.com/auth/spreadsheets`
     - `https://www.googleapis.com/auth/calendar.events`
5. Crie credenciais OAuth 2.0:
   - Tipo: Aplicativo Web
   - URIs de redirecionamento autorizados:
     - `http://localhost:3000/auth/callback` (desenvolvimento)
     - `https://seu-dominio.com/auth/callback` (produção)

## 📝 Como Usar

### 1. Adicionar Integração N8N
1. Vá em FormBuilder > Aba Integrações
2. Clique em "Adicionar Integração"
3. Selecione "N8N"
4. Configure:
   - Webhook URL
   - Método (POST, PUT, PATCH)
   - Eventos (submission, approval, rejection)

### 2. Adicionar Integração Slack

#### Opção A: Webhook (Mais Simples)
1. No Slack, vá em Apps > Incoming Webhooks
2. Crie um webhook para o canal desejado
3. Copie a URL do webhook
4. No JAPForm, selecione "Slack" e configure:
   - Método: Webhook
   - Webhook URL: cole a URL
   - Canal (opcional)
   - Eventos

#### Opção B: OAuth (Mais Robusto)
1. No Slack, vá em [api.slack.com/apps](https://api.slack.com/apps)
2. Crie um novo app
3. Vá em "OAuth & Permissions"
4. Adicione scopes:
   - `chat:write`
   - `channels:read` (se quiser listar canais)
5. Instale o app no workspace
6. Copie o "Bot User OAuth Token" (começa com `xoxb-`)
7. No JAPForm, selecione "Slack" e configure:
   - Método: OAuth
   - Bot Token: cole o token
   - Canal: nome do canal (ex: `#geral`) ou ID
   - Eventos

### 3. Adicionar Integração Google Apps

#### Google Drive
1. No FormBuilder > Integrações, selecione "Google Drive"
2. Configure:
   - **Pasta ID**: ID da pasta no Google Drive (obtenha da URL)
   - **Eventos**: quando salvar arquivos
3. Salve a integração
4. Clique no botão de **chave** (🔑) para autorizar
5. Você será redirecionado para o Google
6. Autorize o acesso
7. Você será redirecionado de volta e os tokens serão salvos

#### Google Sheets
1. No FormBuilder > Integrações, selecione "Google Sheets"
2. Configure:
   - **Planilha ID**: ID da planilha (obtenha da URL)
   - **Aba**: Nome da aba (padrão: "Sheet1")
   - **Eventos**: quando adicionar linhas
3. Salve e autorize (mesmo processo do Drive)

#### Google Calendar
1. No FormBuilder > Integrações, selecione "Google Calendar"
2. Configure:
   - **Calendário ID**: `primary` (calendário principal) ou email do calendário compartilhado
   - **Eventos**: quando criar eventos
3. Salve e autorize

## 🔄 Renovação Automática de Tokens

Os tokens OAuth do Google expiram após 1 hora. O sistema renova automaticamente usando o refresh token quando necessário.

## 🧪 Testar Integrações

1. Clique no botão de **teste** (🧪) na integração
2. Verifique:
   - **Email**: Verifique sua caixa de entrada
   - **N8N**: Verifique se o webhook foi disparado
   - **Slack**: Verifique se a mensagem apareceu no canal
   - **Google Apps**: Verifique se o arquivo/linha/evento foi criado

## ⚠️ Troubleshooting

### Google OAuth não funciona
- Verifique se as APIs estão ativadas no Google Cloud Console
- Verifique se o redirect URI está configurado corretamente
- Verifique se os scopes estão corretos

### Slack não envia mensagens
- **Webhook**: Verifique se a URL está correta
- **OAuth**: Verifique se o bot token está correto e se o bot foi instalado no workspace

### Google Drive/Sheets/Calendar não funciona
- Verifique se você autorizou a integração (botão de chave)
- Verifique se os IDs (pasta, planilha, calendário) estão corretos
- Verifique os logs do backend para erros

## 📚 Próximos Passos

- [ ] Implementar criptografia para tokens OAuth armazenados
- [ ] Adicionar interface para gerenciar tokens OAuth
- [ ] Implementar revogação de tokens
- [ ] Adicionar logs detalhados de execução de integrações
