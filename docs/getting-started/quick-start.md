# ⚡ Início Rápido - JAPHub

## 🎯 Objetivo
Este guia te levará do zero ao primeiro formulário funcionando em **menos de 10 minutos**.

## 🚀 Início Super Rápido

### **1. Instalação Automática**
```bash
# Clone e instale tudo
git clone https://github.com/marcosviniciusbrasil12/JAPHub.git
cd JAPHub
npm run install:all
```

### **2. Configuração Mínima**
```bash
# Copiar arquivos de configuração
cp backend/env.example backend/.env
cp frontend/env.example frontend/.env

# Editar apenas estas variáveis no backend/.env:
DATABASE_URL=postgresql://postgres:password@localhost:5432/japhub
JWT_SECRET=minha-chave-secreta-123
GOOGLE_CLIENT_ID=seu-google-client-id
GOOGLE_CLIENT_SECRET=seu-google-client-secret
```

### **3. Iniciar Tudo**
```bash
# Iniciar todas as aplicações
npm run dev:all
```

### **4. Acessar**
- **Frontend:** http://localhost:3000
- **Dashboard:** http://localhost:3002
- **Submission:** http://localhost:3003

## 🎨 Primeiro Formulário

### **1. Acesse o Frontend**
1. Vá para http://localhost:3000
2. Faça login com Google
3. Clique em "Criar Formulário"

### **2. Crie um Formulário Simples**
1. **Nome:** "Formulário de Teste"
2. **Adicione campos:**
   - Campo de texto: "Nome"
   - Campo de email: "Email"
   - Campo de data: "Data de Nascimento"
3. **Salve** o formulário

### **3. Teste o Formulário**
1. Vá para http://localhost:3003
2. Preencha o formulário
3. Submeta

### **4. Veja os Resultados**
1. Vá para http://localhost:3002
2. Veja as submissões no dashboard

## 🔧 Configuração Rápida do Google OAuth

### **1. Google Cloud Console**
1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um projeto
3. Vá para "Credenciais" → "Criar credenciais" → "ID do cliente OAuth 2.0"

### **2. URLs de Redirecionamento**
Adicione estas URLs:
- `http://localhost:3000/auth/callback`
- `http://localhost:3001/auth/callback`

### **3. Copiar Credenciais**
1. Copie o Client ID e Client Secret
2. Cole no arquivo `backend/.env`

## 🧪 Teste Rápido

### **Verificar se Tudo Está Funcionando**
```bash
# Testar backend
node test-backend.js

# Deve mostrar: "✅ Backend respondendo - Status: 200"
```

### **URLs de Teste**
- **API Health:** http://localhost:3001/api/health
- **Frontend:** http://localhost:3000
- **Dashboard:** http://localhost:3002

## 🚨 Problemas Comuns

### **"Port already in use"**
```bash
# Parar tudo
npm run stop-all
# Ou
Get-Process -Name "node" | Stop-Process -Force
```

### **"Database connection failed"**
1. Verifique se o PostgreSQL está rodando
2. Confirme a URL no arquivo `.env`
3. Teste: `psql -h localhost -U postgres -d japhub`

### **"Google OAuth failed"**
1. Verifique se o Client ID está correto
2. Confirme as URLs de redirecionamento
3. Verifique se o domínio está permitido

## 📚 Próximos Passos

Após o início rápido, explore:
- [Configuração Completa](installation.md)
- [Funcionalidades Avançadas](../user-guide/features/)
- [Documentação da API](../developer-guide/api-reference.md)
- [Guia de Deploy](../deployment/production.md)
