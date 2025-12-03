# 🔒 DOCUMENTAÇÃO DE SEGURANÇA - JAPHUB

**Versão:** 2.0.0  
**Data:** 17 de Outubro de 2025  
**Branch:** feature/security-improvements  
**Status:** ✅ Implementado  

---

## 📋 ÍNDICE

1. [Resumo das Melhorias](#resumo-das-melhorias)
2. [Sistema de Tokens](#sistema-de-tokens)
3. [Autenticação](#autenticação)
4. [Proteções Implementadas](#proteções-implementadas)
5. [Configuração](#configuração)
6. [Testes de Segurança](#testes-de-segurança)
7. [Troubleshooting](#troubleshooting)

---

## 🎯 RESUMO DAS MELHORIAS

### **O que foi implementado:**

✅ **Refresh Tokens** - Tokens de curta duração (15 min) com renovação automática  
✅ **Bcrypt** - Hashing seguro de senhas com salt  
✅ **CORS Dinâmico** - Configuração diferente para dev/produção  
✅ **Rate Limiting** - Proteção contra força bruta e DDoS  
✅ **Security Headers** - HSTS, CSP, XSS Protection, etc  
✅ **Force HTTPS** - Redirect automático HTTP → HTTPS em produção  
✅ **Auditoria** - Logs de eventos críticos de segurança  
✅ **Validação de Ambiente** - Verifica configurações ao iniciar  

---

## 🔑 SISTEMA DE TOKENS

### **Access Token:**
- **Duração:** 15 minutos
- **Uso:** Autenticação de requisições API
- **Armazenamento:** localStorage (`japhub_token`)
- **Renovação:** Automática via refresh token

### **Refresh Token:**
- **Duração:** 7 dias
- **Uso:** Renovar access token expirado
- **Armazenamento:** localStorage (`japhub_refresh_token`)
- **Segurança:** Revogável ao fazer logout

### **Fluxo de Autenticação:**

```
1. Login → Backend retorna accessToken + refreshToken
2. Frontend armazena ambos no localStorage
3. Requisições usam accessToken
4. Quando accessToken expira (15 min):
   - Frontend detecta automaticamente
   - Chama /api/auth/refresh com refreshToken
   - Recebe novo accessToken
   - Continua requisição normalmente
5. Logout revoga refreshToken no backend
```

---

## 🔐 AUTENTICAÇÃO

### **Endpoints:**

#### **POST /api/auth/login**
Faz login com email/senha.

**Request:**
```json
{
  "email": "usuario@japura.com.br",
  "password": "senha123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "email": "usuario@japura.com.br",
      "name": "Nome",
      "role": "user"
    },
    "token": "eyJhbGci...",
    "accessToken": "eyJhbGci...",
    "refreshToken": "eyJhbGci..."
  }
}
```

#### **POST /api/auth/refresh**
Renova access token expirado.

**Request:**
```json
{
  "refreshToken": "eyJhbGci..."
}
```

**Response:**
```json
{
  "success": true,
  "accessToken": "eyJhbGci..."
}
```

#### **POST /api/auth/logout**
Revoga refresh token e faz logout.

**Request:**
```json
{
  "refreshToken": "eyJhbGci..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Logout realizado com sucesso"
}
```

---

## 🛡️ PROTEÇÕES IMPLEMENTADAS

### **1. Hash de Senhas (Bcrypt)**

**Como funciona:**
```typescript
// Ao criar/atualizar senha
const hashedPassword = await hashPassword('senha123');
// Resultado: $2b$10$YourHashHere...

// Ao fazer login
const isValid = await comparePassword('senha123', hashedPassword);
// Compara de forma segura
```

**Segurança:**
- Salt único para cada senha
- 10 rounds de hashing (2^10 = 1024 iterações)
- Resistente a rainbow tables
- Resistente a brute force (lento propositalmente)

### **2. Rate Limiting**

**Configuração:**

| Endpoint | Dev | Produção | Janela |
|----------|-----|----------|--------|
| **Login** | 100 req | 5 req | 15 min |
| **API Geral** | 1000 req | 100 req | 15 min |
| **Criação** | 100 req | 10 req | 1 min |

**Proteção contra:**
- Força bruta em login
- DDoS
- Spam de criação de recursos

### **3. CORS (Cross-Origin Resource Sharing)**

**Desenvolvimento:**
```
http://localhost:3000    (Frontend)
http://localhost:5173    (Dashboard)
http://localhost:5174    (Submission)
http://localhost:5175    (Auth)
```

**Produção:**
```
https://admin.japhub.com.br
https://dashboard.japhub.com.br
https://forms.japhub.com.br
https://auth.japhub.com.br
```

**Proteção:**
- Bloqueia origens não autorizadas
- Permite credentials (cookies/tokens)
- Methods permitidos: GET, POST, PUT, DELETE, PATCH

### **4. Security Headers**

**Headers aplicados:**

```http
Content-Security-Policy: default-src 'self'; ...
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
```

**Proteção contra:**
- XSS (Cross-Site Scripting)
- Clickjacking
- MIME sniffing
- Downgrade de HTTPS

### **5. Force HTTPS**

**Em produção:**
- Todas as requisições HTTP são redirecionadas para HTTPS (301)
- HSTS força navegador a usar sempre HTTPS por 1 ano
- Logs de alerta se detectar HTTP em produção

### **6. Auditoria de Segurança**

**Eventos registrados:**
- `LOGIN` - Tentativas de login
- `LOGIN_SUCCESS` - Login bem-sucedido
- `TOKEN_REFRESH` - Renovação de token
- `LOGOUT` - Logout do sistema
- `APPROVE_SUBMISSION` - Aprovação de submissão
- `REJECT_SUBMISSION` - Rejeição de submissão

**Informações capturadas:**
```typescript
{
  timestamp: Date,
  userId: string,
  action: string,
  resource: string,
  ip: string,
  userAgent: string,
  success: boolean,
  details: any
}
```

---

## ⚙️ CONFIGURAÇÃO

### **Variáveis de Ambiente Necessárias:**

```bash
# backend/.env

# Segurança - JWT (OBRIGATÓRIAS)
JWT_SECRET=your-super-secret-key-min-32-chars-here
JWT_REFRESH_SECRET=another-different-secret-min-32-chars

# CORS - Produção (OBRIGATÓRIO em produção)
CORS_ORIGINS=https://admin.japhub.com.br,https://dashboard.japhub.com.br,https://forms.japhub.com.br,https://auth.japhub.com.br

# Rate Limiting (OPCIONAL)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Bcrypt (OPCIONAL)
BCRYPT_SALT_ROUNDS=10

# Migração (executar uma vez)
RUN_SECURITY_MIGRATION=true
```

### **Gerar Secrets Seguros:**

```bash
# No terminal (Node.js)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Ou online
https://generate-secret.vercel.app/32
```

### **Primeira Execução (Migração de Senhas):**

```bash
# 1. Adicionar ao .env
RUN_SECURITY_MIGRATION=true

# 2. Iniciar backend
npm run dev

# 3. Verificar logs
# ✅ Você deve ver: "🎉 Migração concluída! X senhas migradas."

# 4. IMPORTANTE: Desabilitar migração
RUN_SECURITY_MIGRATION=false

# 5. Reiniciar backend
```

⚠️ **IMPORTANTE:** Execute a migração apenas UMA VEZ! Depois, desabilite para evitar re-hash.

---

## 🧪 TESTES DE SEGURANÇA

### **1. Testar Login com Bcrypt**

```bash
# Endpoint
POST http://localhost:3001/api/auth/login

# Body
{
  "email": "admin@japura.com.br",
  "password": "admin123"
}

# Resposta esperada
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "...",        # Access token (15 min)
    "accessToken": "...",  # Same as token
    "refreshToken": "..."  # Refresh token (7 dias)
  }
}
```

### **2. Testar Refresh Token**

```bash
# Aguardar 15 minutos OU modificar expiresIn para '10s' em tokenManager.ts

# Endpoint
POST http://localhost:3001/api/auth/refresh

# Body
{
  "refreshToken": "seu-refresh-token-aqui"
}

# Resposta esperada
{
  "success": true,
  "accessToken": "novo-access-token"
}
```

### **3. Testar Rate Limiting**

```bash
# Fazer 6 requisições de login com senha errada

# 1ª a 5ª tentativa: 401 Unauthorized
# 6ª tentativa: 429 Too Many Requests
{
  "success": false,
  "message": "Muitas tentativas de login. Tente novamente em 15 minutos."
}
```

### **4. Testar Logout**

```bash
# Endpoint
POST http://localhost:3001/api/auth/logout

# Headers
Authorization: Bearer seu-access-token

# Body
{
  "refreshToken": "seu-refresh-token"
}

# Resposta esperada
{
  "success": true,
  "message": "Logout realizado com sucesso"
}

# Verificar: Refresh token não funciona mais
```

### **5. Testar CORS**

```bash
# Em desenvolvimento - deve funcionar
curl -H "Origin: http://localhost:3000" http://localhost:3001/api/health

# Origem não permitida - deve bloquear
curl -H "Origin: http://malicious-site.com" http://localhost:3001/api/health
# Resposta: Error: Origin not allowed by CORS
```

### **6. Testar Force HTTPS (Produção)**

```bash
# Configurar NODE_ENV=production

# Tentar acessar via HTTP
curl http://api.japhub.com.br/api/health

# Resultado esperado: Redirect 301 para HTTPS
```

---

## 🚨 TROUBLESHOOTING

### **Problema: "JWT_SECRET não configurado"**

**Causa:** Falta definir JWT_SECRET no .env

**Solução:**
```bash
# Adicionar ao backend/.env
JWT_SECRET=generate-random-secret-here
JWT_REFRESH_SECRET=another-random-secret-here
```

### **Problema: "Refresh token inválido"**

**Causas possíveis:**
1. Token expirou (>7 dias)
2. Token foi revogado (logout)
3. Servidor foi reiniciado (tokens em memória perdidos)

**Solução:** Fazer login novamente

### **Problema: "Muitas tentativas de login"**

**Causa:** Rate limiting ativado após 5 tentativas

**Solução:** Aguardar 15 minutos OU limpar rate limit:
```typescript
// Temporariamente aumentar limite em rateLimiting.ts
max: isDev ? 100 : 100  // Ambos com 100
```

### **Problema: "Origin not allowed by CORS"**

**Causa:** Origem não está na lista de permitidas

**Solução:**
```typescript
// Adicionar em backend/src/config/security.ts
production: [
  'https://sua-nova-origem.com',
  ...
]
```

### **Problema: Senhas não funcionam após migração**

**Causa:** Migração executou mais de uma vez

**Solução:** Resetar senhas ou restaurar backup

---

## 📊 AUDITORIA E LOGS

### **Visualizar Logs de Auditoria:**

Os logs ficam em memória durante execução. Para visualizar:

```typescript
// No código backend
import { getAuditLogs } from './middleware/securityAudit';

// Buscar todos os logs
const allLogs = getAuditLogs();

// Filtrar por usuário
const userLogs = getAuditLogs({ userId: '1' });

// Filtrar por ação
const loginLogs = getAuditLogs({ action: 'LOGIN' });

// Filtrar por período
const recentLogs = getAuditLogs({
  startDate: new Date('2025-10-17'),
  endDate: new Date()
});
```

### **Endpoint Admin (futuro):**

```bash
# GET /api/admin/audit-logs
# Retorna logs de auditoria (apenas para admins)
```

---

## 🔒 BOAS PRÁTICAS

### **Para Desenvolvedores:**

1. **NUNCA commite secrets no Git**
   - Use `.env` (já no .gitignore)
   - Use secrets manager em produção

2. **NUNCA desabilite rate limiting em produção**
   - Apenas em desenvolvimento para testes

3. **SEMPRE valide entrada do usuário**
   - Backend já tem validação
   - Adicione validação no frontend também

4. **SEMPRE use HTTPS em produção**
   - Middleware já força
   - Certifique-se que deploy usa SSL

5. **SEMPRE teste rate limiting**
   - Antes de deploy
   - Com ferramentas de load test

### **Para Produção:**

1. **Antes de deploy:**
   - [ ] Gerar secrets fortes (32+ chars)
   - [ ] Configurar CORS_ORIGINS
   - [ ] Configurar domínios HTTPS
   - [ ] Executar migração de senhas UMA VEZ
   - [ ] Desabilitar RUN_SECURITY_MIGRATION
   - [ ] Testar todos os endpoints

2. **Após deploy:**
   - [ ] Verificar HTTPS funcionando
   - [ ] Verificar CORS permitindo apenas domínios corretos
   - [ ] Testar login/logout
   - [ ] Testar refresh token
   - [ ] Verificar rate limiting
   - [ ] Monitorar logs

---

## 📚 ARQUIVOS IMPLEMENTADOS

### **Backend:**
```
backend/src/
├── config/
│   ├── security.ts         # Configurações CORS e rate limit
│   └── validateEnv.ts      # Validação de variáveis de ambiente
├── middleware/
│   ├── auth.ts             # Atualizado: validação melhorada
│   ├── rateLimiting.ts     # Atualizado: limites dinâmicos
│   ├── securityHeaders.ts  # NOVO: Headers HTTP de segurança
│   ├── securityAudit.ts    # NOVO: Logs de auditoria
│   └── forceHttps.ts       # NOVO: Force HTTPS em produção
└── utils/
    ├── tokenManager.ts     # NOVO: Gerenciamento de tokens
    ├── passwordHash.ts     # NOVO: Bcrypt utilities
    └── migrateSecurity.ts  # NOVO: Migração de senhas
```

### **Frontend (Shared):**
```
shared/utils/
├── config.ts               # Atualizado: logout helper
└── tokenValidation.ts      # NOVO: Auto-refresh de tokens

shared/services/
└── ApiClient.ts            # Atualizado: usa ensureValidToken
```

---

## 🔍 CÓDIGOS DE ERRO

### **Autenticação:**
- `NO_TOKEN` (401) - Token não fornecido
- `TOKEN_EXPIRED` (401) - Token expirado (frontend deve renovar)
- `INVALID_TOKEN` (403) - Token inválido ou corrompido
- `INVALID_USER` (403) - Usuário não existe ou inativo
- `AUTH_ERROR` (500) - Erro interno de autenticação

### **Rate Limiting:**
- `429 Too Many Requests` - Limite excedido

### **CORS:**
- `Origin not allowed by CORS` - Origem bloqueada

---

## 🎓 PERGUNTAS FREQUENTES

### **Q: Por que 15 minutos para access token?**
**A:** Balance entre segurança e UX. Curto o suficiente para limitar janela de ataque, longo o suficiente para não incomodar usuário.

### **Q: E se o servidor reiniciar?**
**A:** Refresh tokens em memória são perdidos. Em produção, use Redis/PostgreSQL para persistência.

### **Q: Como testar em desenvolvimento sem esperar 15 min?**
**A:** Temporariamente mude `expiresIn: '15m'` para `'30s'` em `tokenManager.ts`.

### **Q: Usuários precisam fazer login novamente?**
**A:** Sim, na primeira vez após deploy desta atualização.

### **Q: Senhas antigas funcionam?**
**A:** Sim, a migração automaticamente converte para bcrypt sem perder senhas.

### **Q: Como adicionar novo domínio em produção?**
**A:** Adicionar em `backend/src/config/security.ts` no array `production`.

---

## 🚀 PRÓXIMOS PASSOS DE SEGURANÇA

### **Curto Prazo:**
- [ ] Implementar bloqueio de conta após N tentativas
- [ ] Adicionar 2FA (autenticação de dois fatores)
- [ ] Implementar session timeout por inatividade

### **Médio Prazo:**
- [ ] Migrar refresh tokens para Redis/PostgreSQL
- [ ] Implementar rotação automática de secrets
- [ ] Adicionar notificação de login suspeito

### **Longo Prazo:**
- [ ] Auditoria de segurança externa
- [ ] Penetration testing
- [ ] Certificação de segurança

---

## 📞 CONTATOS

**Dúvidas sobre segurança:** security@japhub.com.br  
**Reportar vulnerabilidade:** security-report@japhub.com.br  
**Documentação:** Este arquivo  

---

## ⚠️ AVISO DE SEGURANÇA

**Este sistema agora possui melhorias críticas de segurança implementadas. Nunca:**

❌ Desabilite rate limiting em produção  
❌ Use secrets fracos ou padrão  
❌ Exponha endpoints sem autenticação  
❌ Armazene senhas em texto plano  
❌ Permita HTTP em produção  

---

**🔒 JapHub agora possui segurança enterprise-grade! 🚀**

---

**Criado:** 17 de Outubro de 2025  
**Autor:** Equipe JapHub  
**Versão:** 2.0.0  
**Status:** ✅ Produção-ready com segurança implementada  


