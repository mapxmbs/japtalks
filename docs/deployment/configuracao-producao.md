# Guia de Configuracao para Producao

**Atualizacao**: Janeiro 2026

---

## Checklist de Configuracao

### 1. Arquivos `.env.production`

Os seguintes arquivos devem ser configurados:
- `backend/.env.production`
- `sistema_admin/.env.production`
- `dashboard-app/.env.production`
- `submission-app/.env.production`
- `auth-app/.env.production`
- `japfinance-app/.env.production`

### 2. 🔑 Configurar Chaves Secretas

**IMPORTANTE:** Gerar novas chaves secretas para produção. **NÃO usar as chaves de desenvolvimento!**

#### Gerar JWT_SECRET:
```bash
# Opção 1: Usar Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"

# Opção 2: Usar OpenSSL
openssl rand -base64 64

# Opção 3: Usar PowerShell (Windows)
[Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

#### Gerar JWT_REFRESH_SECRET:
```bash
# Mesmo processo, mas gerar uma chave diferente
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"
```

**Aplicar em:** `backend/.env.production`
- Substituir `[GERAR_NOVA_CHAVE_SECRETA_FORTE_AQUI]` por chaves geradas

### 3. 🗄️ Configurar Banco de Dados

#### Opção A: Supabase (Recomendado)

1. Acessar [Supabase Dashboard](https://app.supabase.com)
2. Criar novo projeto ou usar existente
3. Copiar credenciais:
   - `DATABASE_URL`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Aplicar em `backend/.env.production`

#### Opção B: PostgreSQL Dedicado

1. Configurar servidor PostgreSQL
2. Criar banco de dados: `CREATE DATABASE japhub_production;`
3. Configurar `DATABASE_URL` no formato:
   ```
   postgresql://usuario:senha@host:5432/japhub_production
   ```

### 4. 🔐 Configurar Google OAuth

1. Acessar [Google Cloud Console](https://console.cloud.google.com)
2. Criar credenciais OAuth 2.0 ou usar existentes
3. Configurar **Authorized redirect URIs**:
   - `https://admin.japhub.com.br/auth/callback`
   - `https://auth.japhub.com.br/auth/callback`
4. Copiar `Client ID` e `Client Secret`
5. Aplicar em:
   - `backend/.env.production`
   - `sistema_admin/.env.production`
   - `dashboard-app/.env.production`
   - `submission-app/.env.production`
   - `auth-app/.env.production`
   - `japfinance-app/.env.production`

### 5. 📧 Configurar Email SMTP

1. Configurar conta de email (Gmail, SendGrid, etc.)
2. Para Gmail:
   - Ativar "Senhas de app" na conta Google
   - Gerar senha de app
3. Aplicar em `backend/.env.production`:
   ```
   EMAIL_SMTP_USER=seu-email@gmail.com
   EMAIL_SMTP_PASS=senha-de-app-gerada
   ```

### 6. 🌐 Configurar Domínios

**IMPORTANTE:** Substituir `japhub.com.br` pelos domínios reais de produção.

Atualizar URLs em todos os arquivos `.env.production`:
- `https://api.japhub.com.br` → URL real da API
- `https://admin.japhub.com.br` → URL real do Admin
- `https://dashboard.japhub.com.br` → URL real do Dashboard
- `https://forms.japhub.com.br` → URL real do Forms
- `https://auth.japhub.com.br` → URL real do Auth

### 7. 🔒 Configurar SSL/HTTPS

1. Obter certificados SSL (Let's Encrypt, Cloudflare, etc.)
2. Configurar no servidor web (Nginx, Apache, etc.)
3. Redirecionar HTTP → HTTPS

### 8. Build e Deploy

#### Build de todas as aplicacoes:
```bash
npm run build:all

# Ou via script PowerShell (instala + builda)
.\install-build-all.ps1
```

Isso ira compilar (na ordem):
1. `shared` (biblioteca compartilhada)
2. `backend` (API)
3. `sistema_admin` (Admin - CRA)
4. `dashboard-app` (Dashboard)
5. `submission-app` (Forms)
6. `auth-app` (Auth)
7. `japfinance-app` (JAPPay)

#### Estrutura de pastas apos build:
```
backend/dist/          # Backend compilado
sistema_admin/build/   # Admin compilado (CRA)
dashboard-app/dist/    # Dashboard compilado
submission-app/dist/   # Submission compilado
auth-app/dist/         # Auth compilado
japfinance-app/dist/   # JAPFinance compilado
```

### 9. 📦 Deploy

#### Backend:
```bash
cd backend
npm install --production
npm start
```

#### Frontends (servir arquivos estáticos):
- Usar Nginx, Apache ou serviço de hospedagem estática
- Configurar para servir as pastas `build/` ou `dist/`

### 10. ✅ Verificações Pós-Deploy

- [ ] Backend responde em `/api/health`
- [ ] Frontends carregam corretamente
- [ ] Login funciona
- [ ] CORS configurado corretamente
- [ ] SSL/HTTPS funcionando
- [ ] Banco de dados conectado
- [ ] Logs sendo gerados

---

## 🔍 Troubleshooting

### Erro: "Origin not allowed by CORS"
- Verificar `CORS_ORIGINS` em `backend/.env.production`
- Adicionar domínio faltante

### Erro: "JWT_SECRET is required"
- Verificar se `JWT_SECRET` e `JWT_REFRESH_SECRET` estão configurados
- Não podem estar vazios ou com valores padrão

### Erro: "Database connection failed"
- Verificar `DATABASE_URL` em `backend/.env.production`
- Testar conexão manualmente
- Verificar firewall/security groups

### Frontend não carrega
- Verificar se build foi executado
- Verificar se variáveis de ambiente estão corretas
- Verificar console do navegador para erros

---

## 📝 Notas Importantes

1. **NUNCA** commitar arquivos `.env.production` com valores reais no Git
2. Usar gerenciador de secrets (AWS Secrets Manager, Azure Key Vault, etc.) em produção
3. Fazer backup do banco de dados regularmente
4. Monitorar logs em produção
5. Configurar alertas para erros críticos

---

## 🔗 Links Úteis

- [Supabase Documentation](https://supabase.com/docs)
- [Google OAuth Setup](https://developers.google.com/identity/protocols/oauth2)
- [Let's Encrypt SSL](https://letsencrypt.org/)
- [Nginx Configuration](https://nginx.org/en/docs/)

