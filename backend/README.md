# 🔧 Backend API - JAPHub

**Porta:** `3001`  
**Tecnologia:** Node.js + Express + TypeScript + Prisma  
**Propósito:** API REST unificada para todo o ecossistema JAPHub

Documentação **JapStation:** [`JAPSTATION_BACKEND_MANUAL.md`](./JAPSTATION_BACKEND_MANUAL.md) · [`prisma/JAPSTATION_MIGRATION.md`](./prisma/JAPSTATION_MIGRATION.md).

---

## 🎯 O que é?

O **Backend** é a API central que fornece:
- ✅ **70+ rotas API** para todos os módulos
- ✅ **Autenticação JWT** com refresh tokens
- ✅ **Validação orçamentária** automática (JAPFinance)
- ✅ **Sistema de permissões** granular
- ✅ **Upload de arquivos** e processamento

---

## 🚀 Quick Start

### Pré-requisitos
- Node.js 18+
- PostgreSQL (via Supabase ou local)
- Variáveis de ambiente configuradas

### Instalação

```bash
# Instalar dependências
npm install

# Gerar Prisma Client
npm run db:generate

# Executar em desenvolvimento
npm run dev
```

**API:** http://localhost:3001

### Build para Produção

```bash
npm run build
npm start
```

---

## 🔧 Variáveis de Ambiente

Copie `env.example` para `.env` e configure:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/japhub
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# JWT
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Server
NODE_ENV=development
PORT=3001
```

---

## 🗄️ Banco de Dados

### Migrações

```bash
# Criar nova migração
npm run db:migrate

# Resetar banco (CUIDADO: apaga dados)
npm run db:reset

# Popular banco com dados iniciais
npm run db:seed
```

### Prisma Studio

```bash
# Interface visual do banco
npm run db:studio
```

---

## 📁 Estrutura

```
backend/
├── src/
│   ├── routes/          # Rotas da API
│   ├── services/        # Lógica de negócio
│   ├── middleware/     # Auth, validação, etc
│   ├── config/         # Configurações
│   └── index.ts        # Entry point
├── prisma/
│   ├── schema.prisma   # Schema do banco
│   └── migrations/     # Migrações
└── package.json
```

---

## 🔐 Segurança

- ✅ **JWT Access/Refresh tokens** separados
- ✅ **Bcrypt** para hash de senhas
- ✅ **CORS** configurado por ambiente
- ✅ **Rate limiting** configurável
- ✅ **Security headers** (HSTS, CSP, XSS)
- ✅ **HTTPS enforcement** em produção

---

## 📊 Rotas Principais

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Usuário atual

### Formulários
- `GET /api/forms` - Listar formulários
- `POST /api/forms` - Criar formulário
- `PUT /api/forms/:id` - Atualizar formulário

### Submissões
- `GET /api/submissions` - Listar submissões
- `POST /api/submissions` - Criar submissão
- `PUT /api/submissions/:id/approve` - Aprovar

### JAPFinance
- `GET /api/japfinance/requests` - Solicitações de pagamento
- `POST /api/japfinance/requests` - Criar solicitação
- `PATCH /api/japfinance/requests/:id/status` - Atualizar status

> **Ver documentação completa:** `docs/api-reference/`

---

## 🛠️ Scripts Disponíveis

- `npm run dev` - Desenvolvimento com hot reload
- `npm run build` - Compilar TypeScript
- `npm start` - Executar build de produção
- `npm run db:migrate` - Executar migrações
- `npm run db:seed` - Popular banco
- `npm run db:studio` - Abrir Prisma Studio
- `npm test` - Executar testes

---

## 📚 Documentação Completa

- **[Documentação Técnica](../docs/backend/)**
- **[API Reference](../docs/api-reference/)**
- **[Segurança](../docs/backend/security.md)**
- **[Migrações](../docs/migration/)**

---

## 🐛 Troubleshooting

### Erro de conexão com banco
- Verifique `DATABASE_URL` no `.env`
- Confirme que o PostgreSQL está rodando
- Teste conexão: `npm run db:studio`

### Erro de autenticação
- Verifique `JWT_SECRET` e `JWT_REFRESH_SECRET`
- Confirme que `GOOGLE_CLIENT_ID` está correto
- Verifique logs: `backend/logs/`

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025

