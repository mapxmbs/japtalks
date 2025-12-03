# 🚀 Guia de Instalação - JAPHub

## 📋 Pré-requisitos

### **Sistema Operacional**
- Windows 10/11 (recomendado)
- macOS 10.15+
- Linux Ubuntu 20.04+

### **Software Necessário**
- **Node.js 18+** - [Download](https://nodejs.org/)
- **PostgreSQL 14+** - [Download](https://www.postgresql.org/download/)
- **Git** - [Download](https://git-scm.com/)
- **PowerShell 5.1+** (Windows)

### **Contas Necessárias**
- **Google Cloud Console** - Para OAuth
- **Supabase** (opcional) - Para banco de dados em nuvem

## 🔧 Instalação Passo a Passo

### **1. Clone o Repositório**
```bash
git clone https://github.com/marcosviniciusbrasil12/JAPHub.git
cd JAPHub
```

### **2. Instale as Dependências**
```bash
# Instalar todas as dependências
npm run install:all

# Ou instalar individualmente
npm install
cd frontend && npm install
cd ../backend && npm install
cd ../dashboard-app && npm install
cd ../submission-app && npm install
cd ../auth-app && npm install
cd ../shared && npm install
```

### **3. Configure o Banco de Dados**

#### **Opção A: PostgreSQL Local**
```bash
# Criar banco de dados
createdb japhub

# Configurar variáveis de ambiente
cp backend/env.example backend/.env
# Editar backend/.env com suas configurações
```

#### **Opção B: Supabase (Recomendado)**
1. Acesse [Supabase](https://supabase.com/)
2. Crie um novo projeto
3. Copie as credenciais para o arquivo `.env`

### **4. Configure as Variáveis de Ambiente**

#### **Backend (.env)**
```bash
# Copiar arquivo de exemplo
cp backend/env.example backend/.env

# Configurar variáveis principais
DATABASE_URL=postgresql://postgres:password@localhost:5432/japhub
JWT_SECRET=sua-chave-secreta-jwt-aqui
GOOGLE_CLIENT_ID=seu-google-client-id
GOOGLE_CLIENT_SECRET=seu-google-client-secret
```

#### **Frontend (.env)**
```bash
# Copiar arquivo de exemplo
cp frontend/env.example frontend/.env

# Configurar variáveis
VITE_API_BASE_URL=http://localhost:3001
VITE_GOOGLE_CLIENT_ID=seu-google-client-id
```

### **5. Execute as Migrações**
```bash
# Executar migrações do banco
cd backend
npm run db:migrate
npm run db:seed
```

### **6. Inicie as Aplicações**

#### **Método 1: Script Automático (Recomendado)**
```bash
# Iniciar todas as aplicações
npm run dev:all
```

#### **Método 2: Manual**
```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev

# Terminal 3 - Dashboard
cd dashboard-app && npm run dev

# Terminal 4 - Submission
cd submission-app && npm run dev

# Terminal 5 - Auth
cd auth-app && npm run dev
```

## 🌐 URLs das Aplicações

Após iniciar, acesse:

- **Frontend Admin:** http://localhost:3000
- **Backend API:** http://localhost:3001
- **Dashboard App:** http://localhost:3002
- **Submission App:** http://localhost:3003
- **Auth App:** http://localhost:3004

## 🔧 Configuração do Google OAuth

### **1. Criar Projeto no Google Cloud Console**
1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um novo projeto
3. Ative a API "Google+ API"

### **2. Configurar OAuth**
1. Vá para "Credenciais" → "Criar credenciais" → "ID do cliente OAuth 2.0"
2. Configure as URLs de redirecionamento:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3001/auth/callback`
3. Copie o Client ID e Client Secret para o arquivo `.env`

## 🧪 Testando a Instalação

### **1. Teste do Backend**
```bash
# Testar se o backend está funcionando
node test-backend.js
```

### **2. Teste das Aplicações**
1. Acesse http://localhost:3000
2. Faça login com Google
3. Teste a criação de formulários
4. Teste o dashboard

## 🚨 Solução de Problemas

### **Erro: "Port already in use"**
```bash
# Parar todos os processos
npm run stop-all

# Ou manualmente
Get-Process -Name "node" | Stop-Process -Force
```

### **Erro: "Database connection failed"**
1. Verifique se o PostgreSQL está rodando
2. Confirme as credenciais no arquivo `.env`
3. Teste a conexão: `psql -h localhost -U postgres -d japhub`

### **Erro: "Google OAuth failed"**
1. Verifique se o Client ID está correto
2. Confirme se as URLs de redirecionamento estão configuradas
3. Verifique se o domínio está na lista de domínios permitidos

## 📚 Próximos Passos

Após a instalação, consulte:
- [Guia de Início Rápido](quick-start.md)
- [Configuração Avançada](configuration.md)
- [Documentação da API](../developer-guide/api-reference.md)
