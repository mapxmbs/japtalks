# 🗄️ Guia: Ativar Prisma em Produção

**Data:** 30 de Janeiro de 2025  
**Status:** ✅ Backend com Prisma pronto

---

## 📋 Situação Atual

O backend possui dois arquivos de entrada:

1. **`backend/src/index-simple.ts`** - Usado em desenvolvimento
   - Dados mockados em memória
   - Não usa banco de dados
   - Mais rápido para desenvolvimento

2. **`backend/src/index.ts`** - Usado em produção
   - Usa Prisma Client
   - Conecta ao Supabase/PostgreSQL
   - Persiste dados no banco
   - ✅ **Alinhado com `index-simple.ts`** (30/01/2025)
   - ✅ Todas as rotas migradas (approvals, audit, permissions)
   - ✅ Funcionalidades completas integradas com Prisma

## ✅ Configuração Atual

O `package.json` já está configurado corretamente:

```json
{
  "main": "dist/index.js",  // Aponta para index.ts compilado
  "scripts": {
    "dev": "nodemon src/index-simple.ts",  // Dev usa index-simple
    "start": "node dist/index.js"           // Produção usa index.ts
  }
}
```

## 🚀 Como Ativar Prisma em Produção

### 1. Configurar Banco de Dados

Editar `backend/.env.production`:

```env
# Configurações do Supabase
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres"
SUPABASE_URL="https://[PROJECT_REF].supabase.co"
SUPABASE_ANON_KEY="[ANON_KEY]"
SUPABASE_SERVICE_ROLE_KEY="[SERVICE_ROLE_KEY]"
```

### 2. Executar Migrações do Prisma

```bash
cd backend

# Gerar Prisma Client
npm run db:generate

# Executar migrações (criar tabelas)
npm run db:migrate

# OU usar db push (desenvolvimento rápido)
npx prisma db push
```

### 3. Verificar Schema do Banco

```bash
# Abrir Prisma Studio para visualizar dados
npm run db:studio
```

### 4. Build do Backend

```bash
# Compilar TypeScript
npm run build

# Verificar se dist/index.js foi criado
ls dist/
```

### 5. Iniciar em Produção

```bash
# Definir ambiente de produção
export NODE_ENV=production  # Linux/Mac
# OU
$env:NODE_ENV="production"  # Windows PowerShell

# Iniciar servidor
npm start
```

O servidor irá:
1. Carregar `dist/index.js` (que é `index.ts` compilado)
2. Conectar ao banco via Prisma
3. Inicializar todas as rotas com dados reais

## 🔍 Verificação

### Verificar Conexão com Banco:

```bash
# Health check
curl http://localhost:3001/api/health

# Deve retornar:
# {
#   "status": "ok",
#   "database": "connected"
# }
```

### Verificar Logs:

O servidor deve mostrar:
```
✅ Conectado ao Supabase via Prisma
🚀 Servidor JAPHub rodando na porta 3001
🗄️ Banco: Supabase PostgreSQL conectado
```

## ⚠️ Importante

### Migração de Dados

Se você estava usando `index-simple.ts` em desenvolvimento com dados mockados:

1. **Exportar dados mockados** (se necessário)
2. **Criar script de migração** para importar dados
3. **Executar migração** antes de ativar produção

### Backup

**SEMPRE** fazer backup do banco antes de:
- Executar migrações
- Atualizar schema
- Deploy em produção

```bash
# Backup usando pg_dump (PostgreSQL)
pg_dump -h [HOST] -U [USER] -d japhub > backup_$(date +%Y%m%d).sql

# Backup usando Supabase CLI
supabase db dump -f backup.sql
```

## 🔄 Rollback

Se precisar voltar para `index-simple.ts`:

1. Parar servidor
2. Alterar `package.json`:
   ```json
   "start": "node dist/index-simple.js"
   ```
3. Rebuild: `npm run build`
4. Reiniciar: `npm start`

## 📝 Checklist

- [ ] Banco de dados configurado em `.env.production`
- [ ] Prisma Client gerado (`npm run db:generate`)
- [ ] Migrações executadas (`npm run db:migrate`)
- [ ] Schema verificado (`npm run db:studio`)
- [ ] Backend compilado (`npm run build`)
- [ ] `NODE_ENV=production` definido
- [ ] Servidor iniciado (`npm start`)
- [ ] Health check passando
- [ ] Logs mostrando conexão com banco
- [ ] Testes básicos funcionando

## 🐛 Troubleshooting

### Erro: "PrismaClient is not configured"
- Verificar se `DATABASE_URL` está configurado
- Executar `npm run db:generate`

### Erro: "Can't reach database server"
- Verificar credenciais do banco
- Verificar firewall/security groups
- Testar conexão manualmente

### Erro: "Migration failed"
- Verificar se banco está acessível
- Verificar permissões do usuário
- Revisar schema do Prisma

### Erro: "Table does not exist"
- Executar migrações: `npm run db:migrate`
- OU usar: `npx prisma db push`

---

## 🔗 Links Úteis

- [Prisma Documentation](https://www.prisma.io/docs)
- [Supabase Prisma Guide](https://supabase.com/docs/guides/integrations/prisma)
- [Prisma Migrate](https://www.prisma.io/docs/concepts/components/prisma-migrate)

