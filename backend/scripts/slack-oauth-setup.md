# Configuração OAuth do Slack

Este guia explica como configurar a integração OAuth do Slack para o JAPFORM.

## Pré-requisitos

1. Acesso ao workspace do Slack
2. Permissões para criar apps no Slack

## Passo 1: Criar App no Slack

1. Acesse [https://api.slack.com/apps](https://api.slack.com/apps)
2. Clique em **"Create New App"**
3. Selecione **"From scratch"**
4. Preencha:
   - **App Name**: JAPFORM (ou o nome que preferir)
   - **Pick a workspace**: Selecione seu workspace
5. Clique em **"Create App"**

## Passo 2: Configurar OAuth & Permissions

1. No menu lateral, vá em **"OAuth & Permissions"**
2. Em **"Redirect URLs"**, adicione:
   ```
   http://localhost:3001/api/integrations/oauth/slack/callback
   ```
   (Para produção, use a URL do seu servidor)

3. Em **"Scopes"**, adicione os seguintes **Bot Token Scopes**:
   - `chat:write` - Enviar mensagens como o bot
   - `chat:write.public` - Enviar mensagens em canais públicos
   - `channels:read` - Ver informações de canais públicos
   - `groups:read` - Ver informações de canais privados
   - `im:read` - Ver DMs
   - `mpim:read` - Ver mensagens de grupo

4. Clique em **"Save Changes"**

## Passo 3: Instalar App no Workspace

1. No menu lateral, vá em **"Install App"** (ou **"Install to Workspace"**)
2. Revise as permissões solicitadas
3. Clique em **"Allow"**
4. Você será redirecionado de volta e verá:
   - **Bot User OAuth Token** (começa com `xoxb-`)
   - **Client ID**
   - **Client Secret**

## Passo 4: Configurar Variáveis de Ambiente

Adicione as seguintes variáveis no arquivo `.env` do backend:

```env
SLACK_CLIENT_ID=seu_client_id_aqui
SLACK_CLIENT_SECRET=seu_client_secret_aqui
SLACK_REDIRECT_URI=http://localhost:3001/api/integrations/oauth/slack/callback
```

**Para produção:**
```env
SLACK_REDIRECT_URI=https://seu-dominio.com/api/integrations/oauth/slack/callback
```

## Passo 5: Usar no JAPFORM

1. No FormBuilder, vá para a aba **"Integrações"**
2. Clique em **"Adicionar Integração"**
3. Selecione **"Slack"**
4. Selecione **"OAuth Bot Token (Mais Robusto)"** como método de autenticação
5. (Opcional) Configure o canal onde as mensagens serão enviadas
6. Clique em **"Salvar"**
7. Após salvar, clique no botão de **chave** (🔑) que aparecerá na integração
8. Você será redirecionado para o Slack para autorizar
9. Após autorizar, você será redirecionado de volta e a integração estará configurada

## Diferenças entre Webhook e OAuth

### Webhook (Mais Simples)
- ✅ Fácil de configurar
- ✅ Não requer OAuth
- ❌ Limitado a um canal específico
- ❌ Menos seguro (URL pública)

### OAuth Bot Token (Mais Robusto)
- ✅ Pode enviar para qualquer canal
- ✅ Mais seguro
- ✅ Permite listar canais
- ✅ Melhor para uso em produção
- ❌ Requer configuração OAuth

## Troubleshooting

### Erro: "invalid_client"
- Verifique se `SLACK_CLIENT_ID` e `SLACK_CLIENT_SECRET` estão corretos
- Certifique-se de que copiou os valores corretos do Slack

### Erro: "redirect_uri_mismatch"
- Verifique se a URL em `SLACK_REDIRECT_URI` está exatamente igual à configurada no Slack
- URLs devem corresponder exatamente (incluindo http/https, porta, etc.)

### Erro: "invalid_code"
- O código de autorização expirou (válido por alguns minutos)
- Tente autorizar novamente

### Bot não envia mensagens
- Verifique se o bot foi instalado no workspace
- Verifique se as permissões corretas foram concedidas
- Verifique se o canal existe e o bot tem acesso

## Referências

- [Slack API Documentation](https://api.slack.com/)
- [OAuth 2.0 Flow](https://api.slack.com/authentication/oauth-v2)
