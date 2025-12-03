# 🚀 **MIGRAÇÃO PARA PRODUÇÃO - Supabase + Prisma**

**Data de Criação:** 19 de Janeiro de 2025  
**Versão:** 1.0  
**Status:** 🟢 Ativa  
**Objetivo:** Migrar de desenvolvimento (index-simple.ts) para produção (Supabase + Prisma)

---

## 📋 **ÍNDICE**

1. [Visão Geral da Migração](#-visão-geral-da-migração)
2. [Configuração do Supabase](#-configuração-do-supabase)
3. [Configuração do Prisma](#-configuração-do-prisma)
4. [Migração de Dados](#-migração-de-dados)
5. [Configuração de Produção](#-configuração-de-produção)
6. [Deploy e Validação](#-deploy-e-validação)
7. [Monitoramento](#-monitoramento)
8. [Rollback Plan](#-rollback-plan)

---

## 🎯 **VISÃO GERAL DA MIGRAÇÃO**

### **📊 Situação Atual vs Futura**

| Aspecto | Desenvolvimento | Produção |
|---------|-----------------|----------|
| **Backend** | `index-simple.ts` | `index.ts` |
| **Dados** | Mockados em memória | Supabase PostgreSQL |
| **Autenticação** | JWT customizado | Supabase Auth + JWT |
| **Storage** | Local | Supabase Storage |
| **Real-time** | Polling manual | Supabase Realtime |
| **Segurança** | Básica | Row Level Security (RLS) |

### **🏗️ Arquitetura de Produção**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Dashboard     │    │   Submission    │
│   (Admin)       │    │   App           │    │   App           │
│   (Porta 3000)  │    │   (Porta 5173)  │    │   (Porta 5174)  │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────▼─────────────┐
                    │    Backend Produção        │
                    │    (index.ts)              │
                    │    (Porta 3001)           │
                    └─────────────┬─────────────┘
                                  │
                    ┌─────────────▼─────────────┐
                    │    Supabase PostgreSQL     │
                    │    + Prisma ORM           │
                    │    + Supabase Auth        │
                    │    + Supabase Storage     │
                    │    + Supabase Realtime    │
                    └───────────────────────────┘
```

### **✅ Vantagens da Migração**

1. **🗄️ Persistência Real:** Dados não se perdem ao reiniciar
2. **🔐 Segurança Avançada:** RLS + Supabase Auth
3. **⚡ Performance:** CDN global + otimizações
4. **🔄 Real-time:** Atualizações automáticas
5. **📊 Monitoramento:** Logs estruturados + métricas
6. **🌐 Escalabilidade:** Infraestrutura gerenciada

---

## 🛠️ **CONFIGURAÇÃO DO SUPABASE**

### **1. 📝 Criar Projeto no Supabase**

```bash
# 1. Acessar https://supabase.com
# 2. Criar novo projeto
# 3. Escolher região (São Paulo - sa-east-1)
# 4. Definir senha do banco
# 5. Aguardar provisionamento (2-3 minutos)
```

### **2. 🔑 Configurar Variáveis de Ambiente**

```bash
# .env.production
NODE_ENV=production

# Supabase
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Database
DATABASE_URL=postgresql://postgres:[SENHA]@db.seu-projeto.supabase.co:5432/postgres

# JWT (manter para compatibilidade)
JWT_SECRET=seu-jwt-secret-super-seguro-64-chars
JWT_REFRESH_SECRET=seu-refresh-secret-diferente-64-chars

# CORS
CORS_ORIGINS=https://admin.japhub.com.br,https://dashboard.japhub.com.br,https://forms.japhub.com.br

# Google OAuth (se usar)
GOOGLE_CLIENT_ID=seu-google-client-id
ALLOWED_DOMAINS=japura.com.br,empresa.com.br
```

### **3. 📦 Instalar Dependências**

```bash
# Backend
cd backend/
npm install @supabase/supabase-js
npm install @supabase/auth-helpers-nodejs

# Frontend (cada app)
cd frontend/
npm install @supabase/supabase-js
npm install @supabase/auth-helpers-react

cd dashboard-app/
npm install @supabase/supabase-js
npm install @supabase/auth-helpers-react

cd submission-app/
npm install @supabase/supabase-js
npm install @supabase/auth-helpers-react
```

---

## 🔧 **CONFIGURAÇÃO DO PRISMA**

### **1. 📝 Atualizar Schema Prisma**

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  directUrl = env("DATABASE_URL")
}

// Manter schema existente, mas adicionar:
model RefreshToken {
  id        String   @id @default(uuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  createdAt DateTime @default(now())
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@map("refresh_tokens")
}

// Adicionar relação em User
model User {
  // ... campos existentes ...
  refreshTokens RefreshToken[]
}
```

### **2. 🗄️ Executar Migrations**

```bash
# Gerar cliente Prisma
npx prisma generate

# Executar migrations no Supabase
npx prisma migrate deploy

# Verificar schema
npx prisma studio
```

### **3. 🔄 Configurar Cliente Supabase**

```typescript
// backend/src/config/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Cliente para frontend (com anon key)
export const supabaseClient = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);
```

---

## 📊 **MIGRAÇÃO DE DADOS**

### **1. 📝 Script de Migração**

```typescript
// scripts/migrate-to-supabase.ts
import { PrismaClient } from '@prisma/client';
import { supabase } from '../backend/src/config/supabase';

const prisma = new PrismaClient();

// Dados mockados do index-simple.ts
const mockForms = [/* seus dados mockados */];
const mockSubmissions = [/* seus dados mockados */];
const mockUsers = [/* seus dados mockados */];

async function migrateToSupabase() {
  console.log('🚀 Iniciando migração para Supabase...');
  
  try {
    // 1. Migrar usuários
    console.log('👥 Migrando usuários...');
    for (const user of mockUsers) {
      await prisma.user.create({
        data: {
          id: user.id,
          email: user.email,
          name: user.name,
          passwordHash: user.passwordHash,
          role: user.role,
          department: user.department,
          isActive: user.isActive,
          googleId: user.googleId,
          picture: user.picture,
          locale: user.locale,
          createdAt: new Date(user.createdAt),
          updatedAt: new Date(user.updatedAt)
        }
      });
    }
    
    // 2. Migrar formulários
    console.log('📝 Migrando formulários...');
    for (const form of mockForms) {
      await prisma.form.create({
        data: {
          id: form.id,
          title: form.title,
          description: form.description,
          formSchema: form.formSchema,
          isPublished: form.isPublished,
          isActive: form.isActive,
          createdBy: form.createdBy,
          sectorId: form.sectorId,
          createdAt: new Date(form.createdAt),
          updatedAt: new Date(form.updatedAt)
        }
      });
    }
    
    // 3. Migrar submissões
    console.log('📋 Migrando submissões...');
    for (const submission of mockSubmissions) {
      await prisma.formSubmission.create({
        data: {
          id: submission.id,
          formId: submission.formId,
          submittedBy: submission.submittedBy,
          submissionData: submission.submissionData,
          status: submission.status,
          isApproved: submission.isApproved,
          approvedBy: submission.approvedBy,
          approvedAt: submission.approvedAt ? new Date(submission.approvedAt) : null,
          comments: submission.comments,
          createdAt: new Date(submission.createdAt),
          updatedAt: new Date(submission.updatedAt)
        }
      });
    }
    
    // 4. Configurar Row Level Security
    console.log('🔐 Configurando Row Level Security...');
    await setupRLS();
    
    console.log('✅ Migração concluída com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

async function setupRLS() {
  // Configurar políticas RLS para segurança
  const { error } = await supabase.rpc('setup_rls_policies');
  if (error) {
    console.warn('⚠️ Erro ao configurar RLS:', error);
  }
}

// Executar migração
migrateToSupabase().catch(console.error);
```

### **2. 🔄 Executar Migração**

```bash
# Executar script de migração
npx ts-node scripts/migrate-to-supabase.ts

# Verificar dados migrados
npx prisma studio
```

---

## 🚀 **CONFIGURAÇÃO DE PRODUÇÃO**

### **1. 🔧 Atualizar Backend (index.ts)**

```typescript
// backend/src/index.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { supabase } from './config/supabase';

// Carregar variáveis de ambiente
dotenv.config();

// Inicializar Prisma Client
export const prisma = new PrismaClient();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware de segurança
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"]
    }
  }
}));

// CORS para produção
app.use(cors({
  origin: process.env.CORS_ORIGINS?.split(',') || [],
  credentials: true
}));

// Rate limiting
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100 // 100 requests por IP
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));

// Rotas existentes (já implementadas)
app.use('/api/auth', authRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/sectors', sectorRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/public', publicRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV 
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`🌍 Ambiente: ${process.env.NODE_ENV}`);
  console.log(`🗄️ Banco: Supabase PostgreSQL`);
});
```

### **2. 🔐 Configurar Autenticação Supabase**

```typescript
// backend/src/middleware/supabaseAuth.ts
import { Request, Response, NextFunction } from 'express';
import { supabase } from '../config/supabase';

interface SupabaseRequest extends Request {
  user?: any;
}

export const authenticateSupabase = async (
  req: SupabaseRequest, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token não fornecido' 
      });
    }
    
    // Verificar token com Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token inválido' 
      });
    }
    
    req.user = user;
    next();
    
  } catch (error) {
    console.error('Erro na autenticação:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro interno do servidor' 
    });
  }
};
```

### **3. 📱 Atualizar Frontend (Supabase Auth)**

```typescript
// shared/contexts/SupabaseAuthContext.tsx
import { createContext, useContext, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { User, Session } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL!,
  process.env.REACT_APP_SUPABASE_ANON_KEY!
);

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const SupabaseAuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verificar sessão existente
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Escutar mudanças de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useSupabaseAuth = () => useContext(AuthContext);
```

---

## 🚀 **DEPLOY E VALIDAÇÃO**

### **1. 🏗️ Configuração do Servidor**

```bash
# Instalar PM2 para gerenciamento de processos
npm install -g pm2

# Criar arquivo de configuração PM2
# ecosystem.config.js
module.exports = {
  apps: [{
    name: 'japhub-backend',
    script: 'dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

### **2. 🌐 Configuração Nginx**

```nginx
# /etc/nginx/sites-available/japhub
server {
    listen 443 ssl;
    server_name api.japhub.com.br;
    
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# Redirecionar HTTP para HTTPS
server {
    listen 80;
    server_name api.japhub.com.br;
    return 301 https://$server_name$request_uri;
}
```

### **3. 🔄 Script de Deploy**

```bash
#!/bin/bash
# deploy.sh

echo "🚀 Iniciando deploy do JAPHub..."

# 1. Backup do banco atual
echo "📦 Fazendo backup do banco..."
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# 2. Build do backend
echo "🔨 Fazendo build do backend..."
cd backend/
npm run build

# 3. Executar migrations
echo "🗄️ Executando migrations..."
npx prisma migrate deploy

# 4. Reiniciar aplicação
echo "🔄 Reiniciando aplicação..."
pm2 restart japhub-backend

# 5. Verificar saúde
echo "🏥 Verificando saúde da aplicação..."
curl -f http://localhost:3001/api/health || exit 1

echo "✅ Deploy concluído com sucesso!"
```

---

## 📊 **MONITORAMENTO**

### **1. 📈 Métricas de Performance**

```typescript
// backend/src/middleware/metrics.ts
import { Request, Response, NextFunction } from 'express';

export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.headers['user-agent'],
      ip: req.ip
    }));
  });
  
  next();
};
```

### **2. 🔍 Logs Estruturados**

```typescript
// backend/src/utils/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

export { logger };
```

### **3. 🚨 Alertas de Erro**

```typescript
// backend/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.error('Erro na aplicação:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.headers['user-agent']
  });

  res.status(500).json({
    success: false,
    message: 'Erro interno do servidor',
    ...(process.env.NODE_ENV === 'development' && { 
      error: error.message,
      stack: error.stack 
    })
  });
};
```

---

## 🔄 **ROLLBACK PLAN**

### **1. 📦 Backup Automático**

```bash
#!/bin/bash
# backup.sh

# Backup do banco
pg_dump $DATABASE_URL > backups/backup_$(date +%Y%m%d_%H%M%S).sql

# Backup dos arquivos
tar -czf backups/files_$(date +%Y%m%d_%H%M%S).tar.gz /var/www/japhub/

# Manter apenas últimos 7 backups
find backups/ -name "backup_*.sql" -mtime +7 -delete
find backups/ -name "files_*.tar.gz" -mtime +7 -delete
```

### **2. 🔄 Script de Rollback**

```bash
#!/bin/bash
# rollback.sh

echo "🔄 Iniciando rollback..."

# 1. Parar aplicação
pm2 stop japhub-backend

# 2. Restaurar banco
echo "🗄️ Restaurando banco de dados..."
psql $DATABASE_URL < backups/backup_latest.sql

# 3. Voltar para versão anterior
echo "📦 Restaurando arquivos..."
tar -xzf backups/files_latest.tar.gz -C /

# 4. Reiniciar aplicação
pm2 start japhub-backend

echo "✅ Rollback concluído!"
```

---

## 📅 **CRONOGRAMA DE MIGRAÇÃO**

### **📊 Fases da Migração**

| Fase | Duração | Atividades | Responsável |
|------|---------|------------|-------------|
| **1. Preparação** | 1 dia | Configurar Supabase + Prisma | Dev |
| **2. Migração** | 1 dia | Script de migração + testes | Dev |
| **3. Configuração** | 1 dia | Backend + Frontend + Auth | Dev |
| **4. Deploy** | 1 dia | Servidor + Nginx + SSL | DevOps |
| **5. Validação** | 1 dia | Testes + Monitoramento | QA |

### **⏱️ Tempo Total: 5 dias**

---

## ✅ **CHECKLIST DE MIGRAÇÃO**

### **📋 Pré-requisitos**
- [ ] Conta Supabase criada
- [ ] Projeto Supabase configurado
- [ ] Servidor de produção preparado
- [ ] SSL configurado
- [ ] Backup do sistema atual

### **🔧 Configuração**
- [ ] Variáveis de ambiente configuradas
- [ ] Dependências instaladas
- [ ] Schema Prisma atualizado
- [ ] Cliente Supabase configurado

### **📊 Migração**
- [ ] Script de migração executado
- [ ] Dados validados
- [ ] RLS configurado
- [ ] Testes de integridade

### **🚀 Deploy**
- [ ] Backend buildado
- [ ] PM2 configurado
- [ ] Nginx configurado
- [ ] SSL funcionando

### **✅ Validação**
- [ ] Health check funcionando
- [ ] Autenticação funcionando
- [ ] APIs respondendo
- [ ] Frontend conectando
- [ ] Monitoramento ativo

---

## 🎯 **RESULTADO ESPERADO**

Após a migração, você terá:

- ✅ **Sistema robusto** em produção
- ✅ **Dados persistentes** no Supabase
- ✅ **Autenticação avançada** com RLS
- ✅ **Real-time** automático
- ✅ **Performance otimizada**
- ✅ **Monitoramento completo**
- ✅ **Escalabilidade** garantida

---

**📅 Data de Criação:** 19 de Janeiro de 2025  
**👨‍💻 Criado por:** Assistente de Desenvolvimento  
**🔄 Última Atualização:** 19 de Janeiro de 2025  
**📊 Status:** 🟢 Ativa e Pronta para Uso  
**🎯 Objetivo:** Migração completa para Supabase + Prisma

