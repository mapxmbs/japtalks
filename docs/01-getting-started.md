# 🚀 **GUIA DE INÍCIO RÁPIDO - JAPHub**

**Versão:** 3.0.0 - FormBuilder Avançado  
**Status:** ✅ **PRODUÇÃO** - Sistema 100% Funcional  
**Última Atualização:** 10 de Janeiro de 2025

---

## 📋 **VISÃO GERAL**

O **JAPHub** é uma plataforma digital interna para gerenciamento de formulários, submissões e usuários. O projeto evoluiu para um sistema robusto e competitivo, inspirado no JotForm, com funcionalidades avançadas de criação de formulários, workflows de aprovação e lógica condicional.

### **🏆 PRINCIPAIS FUNCIONALIDADES**
- ✅ **FormBuilder Avançado** - 18 tipos de campo com lógica condicional
- ✅ **Workflows de Aprovação** - Sistema completo de aprovação automatizada
- ✅ **Preview Avançado** - Modal fullscreen com simulação de envio
- ✅ **Validação Robusta** - Regras personalizáveis por campo
- ✅ **Interface Moderna** - Design responsivo e intuitivo
- ✅ **Backend Estável** - Zero erros TypeScript, API REST completa
- ✅ **3 Aplicações Frontend** - Arquitetura modular para diferentes usuários

---

## 🔧 **PRÉ-REQUISITOS**

Antes de começar, certifique-se de ter instalado:

- **Node.js** 18.x ou superior
- **PostgreSQL** 14.x ou superior
- **npm** ou **yarn**
- **Git**

---

## 🏗️ **ARQUITETURA DO PROJETO**

O JAPHub possui uma arquitetura modular com **3 aplicações frontend** separadas:

```
JAPHub/
├── backend/                 # API REST (Node.js + Express + TypeScript)
├── frontend/               # Aplicação Principal (React 18 + TypeScript)
├── dashboard-app/          # Dashboard para Aprovadores (Vite + React)
├── submission-app/         # App de Submissão de Formulários (Vite + React)
├── database/               # PostgreSQL + Prisma
└── docs/                   # Documentação Centralizada
```

---

## 🚀 **INSTALAÇÃO**

### **1. Clone o Repositório**

```bash
git clone [repository-url]
cd JAPHub
```

### **2. Instalar Dependências**

```bash
# Instalar dependências de todos os módulos (recomendado)
npm run install:all

# OU instalar individualmente:
npm install                    # Dependências da raiz
cd frontend && npm install     # Aplicação principal
cd ../dashboard-app && npm install  # Dashboard app
cd ../submission-app && npm install # Submission app
cd ../backend && npm install   # Backend API
```

### **3. Configurar Banco de Dados**

#### **3.1. Criar Banco PostgreSQL**

```bash
# Conectar ao PostgreSQL
psql -U postgres

# Criar banco de dados
CREATE DATABASE japhub;

# Sair do psql
\q
```

#### **3.2. Configurar Variáveis de Ambiente**

```bash
# Copiar arquivos de exemplo
cp backend/env.example backend/.env
cp database/env.example database/.env
cp dashboard-app/env.example dashboard-app/.env
cp submission-app/env.example submission-app/.env
```

**Exemplo de configuração do `backend/.env`:**
```env
DATABASE_URL="postgresql://postgres:sua_senha@localhost:5432/japhub"
NODE_ENV=development
PORT=3001
JWT_SECRET=sua-chave-secreta-jwt-muito-forte-aqui
GOOGLE_CLIENT_ID=seu-google-client-id
ALLOWED_DOMAINS=japura.com.br
FRONTEND_URL=http://localhost:3000
```

#### **3.3. Configurar Schema do Banco**

```bash
# Configurar schema do banco
cd database
npm run setup

# OU usando Prisma diretamente
cd backend
npx prisma generate
npx prisma db push
npx prisma db seed
```

---

## 🚀 **EXECUÇÃO**

### **OPÇÃO 1: Execução Simultânea (Recomendado)**

```bash
# Na raiz do projeto - executa frontend e backend juntos
npm run dev
```

### **OPÇÃO 2: Execução Separada**

#### **Terminal 1: Backend**
```bash
cd backend
npm run dev
```

#### **Terminal 2: Frontend Principal**
```bash
cd frontend
npm start
```

#### **Terminal 3: Dashboard App**
```bash
cd dashboard-app
npm run dev
```

#### **Terminal 4: Submission App**
```bash
cd submission-app
npm run dev
```

### **OPÇÃO 3: Aplicações Específicas**

#### **Dashboard App (Aprovadores)**
```bash
cd dashboard-app
npm run dev
# Acesse: http://localhost:5173
```

#### **Submission App (Usuários)**
```bash
cd submission-app
npm run dev
# Acesse: http://localhost:5174
```

---

## 🌐 **ACESSO ÀS APLICAÇÕES**

Após a execução bem-sucedida:

- **Frontend Principal:** http://localhost:3000
- **Backend API:** http://localhost:3001
- **Dashboard App:** http://localhost:5173
- **Submission App:** http://localhost:5174
- **Health Check:** http://localhost:3001/api/health

---

## 👤 **CREDENCIAIS DE TESTE**

### **Login Tradicional**
- **Email:** `admin@japura.com.br`
- **Senha:** `admin123`

### **Login Google (OAuth)**
- Use sua conta Google corporativa (@japura.com.br)
- Sistema valida automaticamente o domínio

---

## 🔍 **VERIFICAÇÃO DA INSTALAÇÃO**

### **1. Teste o Backend**

```bash
curl http://localhost:3001/api/health
```

**Resposta esperada:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0"
}
```

### **2. Teste o Banco de Dados**

```bash
# Verificar se as tabelas foram criadas
psql -U postgres -d japhub -c "\dt"
```

### **3. Teste as Aplicações Frontend**

- Acesse http://localhost:3000 e faça login
- Acesse http://localhost:5173 (Dashboard)
- Acesse http://localhost:5174 (Submission)

---

## 🛠️ **COMANDOS ÚTEIS**

### **Desenvolvimento**
```bash
# Instalar todas as dependências
npm run install:all

# Executar em desenvolvimento
npm run dev

# Build de produção
npm run build

# Executar testes
npm test
```

### **Banco de Dados**
```bash
# Gerar cliente Prisma
npx prisma generate

# Executar migrações
npx prisma migrate dev

# Visualizar banco
npx prisma studio

# Reset do banco
npx prisma migrate reset

# Seed do banco
npx prisma db seed
```

### **Aplicações Específicas**
```bash
# Dashboard App
cd dashboard-app
npm run dev    # Desenvolvimento
npm run build  # Build
npm run lint   # Linting

# Submission App
cd submission-app
npm run dev    # Desenvolvimento
npm run build  # Build
npm run lint   # Linting
```

---

## 🐛 **SOLUÇÃO DE PROBLEMAS**

### **Erro de Conexão com Banco**

1. Verifique se o PostgreSQL está rodando:
```bash
# Windows
net start postgresql-x64-14

# Linux/Mac
sudo systemctl start postgresql
```

2. Teste a conexão:
```bash
psql -U postgres -h localhost -p 5432 -d japhub
```

### **Erro de Porta em Uso**

```bash
# Verificar processos usando as portas
netstat -ano | findstr :3000  # Frontend principal
netstat -ano | findstr :3001  # Backend
netstat -ano | findstr :5173  # Dashboard app
netstat -ano | findstr :5174  # Submission app

# Matar processo (Windows)
taskkill /PID <PID> /F

# Matar processo (Linux/Mac)
kill -9 <PID>
```

### **Erro de Permissões**

```bash
# Limpar cache do npm
npm cache clean --force

# Reinstalar node_modules
rm -rf node_modules package-lock.json
npm install
```

### **Erro de CORS**

Certifique-se de que:
- O `FRONTEND_URL` no backend está correto
- As URLs das aplicações estão corretas nos arquivos .env
- Todos os serviços estão rodando

---

## 📚 **PRÓXIMOS PASSOS**

Após a instalação bem-sucedida:

1. **Leia a [Visão Geral do Projeto](./02-project-overview.md)** para entender a arquitetura
2. **Consulte a [Documentação da API](./api-reference/index.md)** para integração
3. **Explore as [Aplicações](./applications/)** para entender cada frontend
4. **Revise o [Guia de Contribuição](./contributing/index.md)** para desenvolvimento

---

## 📞 **SUPORTE**

Se encontrar problemas:

1. Verifique os logs do backend em `backend/logs/`
2. Abra o console do navegador para erros do frontend
3. Consulte a documentação completa em `/docs/`
4. Entre em contato com a equipe de desenvolvimento

---

**🎉 O JAPHub está pronto para produção com todas as funcionalidades principais implementadas!**
