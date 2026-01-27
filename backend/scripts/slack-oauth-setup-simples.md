# Configuração OAuth do Slack - App Único do JAPFORM

Este guia explica como configurar o app único do JAPFORM no Slack (similar ao JOTFORM).

## Como Funciona

- **Uma única configuração**: Você cria um app Slack uma vez e configura no backend
- **Usuários apenas autorizam**: Cada usuário apenas autoriza o app do JAPFORM no workspace dele
- **Sem configuração manual**: Usuários não precisam criar apps ou configurar credenciais

## Passo 1: Criar App no Slack (Uma vez apenas)

1. Acesse [https://api.slack.com/apps](https://api.slack.com/apps)
2. Clique em **"Create New App"**
3. Selecione **"From scratch"**
4. Preencha:
   - **App Name**: JAPFORM (ou o nome que preferir)
   - **Pick a workspace**: Selecione um workspace de teste
5. Clique em **"Create App"**

## Passo 2: Configurar OAuth & Permissions

1. No menu lateral, vá em **"OAuth & Permissions"**
2. Em **"Redirect URLs"**, adicione **AMBAS** as URLs:
   ```
   http://localhost:3001/api/integrations/oauth/slack/callback
   ```
   E também (se usar porta diferente ou produção):
   ```
   https://seu-dominio.com/api/integrations/oauth/slack/callback
   ```
   
   **⚠️ IMPORTANTE:** 
   - A URL deve ser **EXATAMENTE** igual à que aparece no erro
   - Inclua `http://` ou `https://`
   - Inclua a porta se for `localhost`
   - Não adicione barra no final (`/`)
   - Clique em **"Add New Redirect URL"** e depois em **"Save URLs"**

3. Em **"Scopes"**, adicione os seguintes **Bot Token Scopes**:
   - `chat:write` - Enviar mensagens como o bot
   - `chat:write.public` - Enviar mensagens em canais públicos
   - `im:write` - Enviar mensagens diretas (DMs)
   - `channels:read` - Ver informações de canais públicos
   - `groups:read` - Ver informações de canais privados
   - `im:read` - Ver DMs
   - `mpim:read` - Ver mensagens de grupo
   - `users:read` - Ler informações de usuários

4. Clique em **"Save Changes"**

## Passo 3: Obter Credenciais

1. No menu lateral, vá em **"Basic Information"**
2. Em **"App Credentials"**, você verá:
   - **Client ID** (ex: `1234567890.1234567890`)
   - **Client Secret** (clique em "Show" para revelar)

## Passo 4: Configurar no Backend

Adicione as seguintes variáveis no arquivo `.env` do backend:

```env
SLACK_CLIENT_ID=seu_client_id_aqui
SLACK_CLIENT_SECRET=seu_client_secret_aqui
```

**⚠️ IMPORTANTE - Para Desenvolvimento Local:**

O Slack **só aceita URLs HTTPS** para Redirect URLs. Para desenvolvimento local, você tem duas opções:

### Opção 1: Usar ngrok (Recomendado)

1. Instale o ngrok: https://ngrok.com/download
2. Execute: `ngrok http 3001`
3. Copie a URL HTTPS fornecida (ex: `https://abc123.ngrok.io`)
4. Adicione no `.env`:
   ```env
   BACKEND_URL=https://abc123.ngrok.io
   ```
5. Adicione a Redirect URL no Slack: `https://abc123.ngrok.io/api/integrations/oauth/slack/callback`
6. Reinicie o backend

### Opção 2: Usar URL de Produção/Staging

Se você tem um servidor de staging/produção com HTTPS, use essa URL:
```env
BACKEND_URL=https://seu-servidor.com
```

**Para produção:**
- Certifique-se de adicionar a Redirect URI de produção no Slack App
- Use as mesmas variáveis de ambiente no servidor de produção

## Passo 5: Usar no JAPFORM

1. No FormBuilder, vá para a aba **"Integrações"**
2. Clique em **"Adicionar Integração"**
3. Selecione **"Slack"**
4. Selecione **"OAuth Bot Token (Mais Robusto)"** como método de autenticação
5. Configure os destinatários (canais e/ou usuários)
6. Clique em **"Salvar"**
7. Após salvar, clique no botão de **chave** (🔑) que aparecerá na integração
8. Você será redirecionado para o Slack para autorizar o app do JAPFORM
9. Clique em **"Allow"** para autorizar
10. Após autorizar, você será redirecionado de volta e a integração estará configurada!

## Pronto! 🎉

Agora qualquer usuário pode:
- Adicionar integração Slack
- Clicar em "Autorizar Slack"
- Autorizar o app do JAPFORM no workspace dele
- Usar a integração sem precisar criar apps ou configurar credenciais

## Troubleshooting

### Erro: "Slack OAuth não configurado"
- Verifique se `SLACK_CLIENT_ID` e `SLACK_CLIENT_SECRET` estão no `.env` do backend
- Reinicie o servidor após adicionar as variáveis

### Erro: "redirect_uri_mismatch"
- Verifique se a URL em `SLACK_REDIRECT_URI` está exatamente igual à configurada no Slack
- URLs devem corresponder exatamente (incluindo http/https, porta, etc.)

### Bot não envia mensagens
- Verifique se o bot foi autorizado no workspace
- Verifique se as permissões corretas foram concedidas
- Verifique se o canal/usuário existe e o bot tem acesso
