# 🚨 Solução de Problemas - JAPHub

## 🔧 Problemas Comuns

### **🚫 "Port already in use"**

#### **Sintomas:**
- Erro ao iniciar aplicações
- Mensagem "EADDRINUSE"
- Aplicações não iniciam

#### **Solução:**
```bash
# Parar todos os processos Node.js
npm run stop-all

# Ou manualmente
Get-Process -Name "node" | Stop-Process -Force

# Verificar portas em uso
netstat -ano | findstr :3000
netstat -ano | findstr :3001
netstat -ano | findstr :3002
netstat -ano | findstr :3003
netstat -ano | findstr :3004
```

### **🗄️ "Database connection failed"**

#### **Sintomas:**
- Erro ao conectar ao banco
- Mensagem "ECONNREFUSED"
- Aplicações não carregam dados

#### **Solução:**
```bash
# Verificar se PostgreSQL está rodando
Get-Service postgresql*

# Iniciar PostgreSQL
Start-Service postgresql

# Testar conexão
psql -h localhost -U postgres -d japhub

# Verificar configurações no .env
DATABASE_URL=postgresql://postgres:password@localhost:5432/japhub
```

### **🔐 "Google OAuth failed"**

#### **Sintomas:**
- Erro ao fazer login
- Mensagem "OAuth error"
- Redirecionamento falha

#### **Solução:**
1. **Verificar Client ID:**
   ```bash
   # No arquivo backend/.env
   GOOGLE_CLIENT_ID=seu-client-id-correto
   ```

2. **Verificar URLs de redirecionamento:**
   - Google Cloud Console → Credenciais
   - Adicionar: `http://localhost:3000/auth/callback`
   - Adicionar: `http://localhost:3001/auth/callback`

3. **Verificar domínios permitidos:**
   ```bash
   ALLOWED_DOMAINS=japura.com.br,admin.japura.com.br
   ```

### **📦 "Module not found"**

#### **Sintomas:**
- Erro "Cannot find module"
- Dependências não encontradas
- Aplicações não iniciam

#### **Solução:**
```bash
# Limpar cache e reinstalar
npm cache clean --force
rm -rf node_modules
rm package-lock.json
npm install

# Para todas as aplicações
npm run install:all
```

### **🌐 "CORS error"**

#### **Sintomas:**
- Erro no console do navegador
- "Access to fetch at ... has been blocked by CORS policy"
- Frontend não consegue acessar API

#### **Solução:**
1. **Verificar URLs no .env:**
   ```bash
   FRONTEND_URL=http://localhost:3000
   DASHBOARD_URL=http://localhost:3002
   API_BASE_URL=http://localhost:3001
   ```

2. **Verificar configurações de CORS no backend**

### **🔑 "JWT token invalid"**

#### **Sintomas:**
- Erro 401 Unauthorized
- Usuário deslogado automaticamente
- API retorna erro de autenticação

#### **Solução:**
```bash
# Verificar JWT_SECRET no .env
JWT_SECRET=sua-chave-secreta-aqui

# Limpar localStorage do navegador
localStorage.clear()

# Fazer logout e login novamente
```

## 🧪 Diagnósticos

### **1. Teste de Conectividade**
```bash
# Testar se o backend está funcionando
node test-backend.js

# Deve retornar: "✅ Backend respondendo - Status: 200"
```

### **2. Teste de Banco de Dados**
```bash
# Conectar ao PostgreSQL
psql -h localhost -U postgres -d japhub

# Verificar tabelas
\dt

# Testar uma query
SELECT * FROM users LIMIT 1;
```

### **3. Teste de Portas**
```bash
# Verificar se as portas estão abertas
netstat -ano | findstr :3000
netstat -ano | findstr :3001
netstat -ano | findstr :3002
netstat -ano | findstr :3003
netstat -ano | findstr :3004
```

### **4. Teste de Dependências**
```bash
# Verificar se todas as dependências estão instaladas
npm list --depth=0

# Verificar se não há conflitos
npm audit
```

## 🔍 Logs e Debug

### **1. Logs do Backend**
```bash
# Ver logs em tempo real
cd backend
npm run dev

# Logs detalhados
DEBUG=* npm run dev
```

### **2. Logs do Frontend**
```bash
# Abrir DevTools no navegador
F12 → Console

# Verificar erros de rede
F12 → Network → XHR
```

### **3. Logs do Banco**
```bash
# Ver logs do PostgreSQL
# Windows: Event Viewer → Applications → PostgreSQL
# Linux: /var/log/postgresql/
```

## 🚀 Performance

### **Aplicações Lentas**

#### **Sintomas:**
- Carregamento lento
- Interface travando
- Timeout de requests

#### **Solução:**
```bash
# Verificar uso de memória
Get-Process -Name "node" | Select-Object ProcessName, WorkingSet

# Limpar cache
npm cache clean --force

# Reiniciar aplicações
npm run stop-all
npm run dev:all
```

### **Banco de Dados Lento**

#### **Sintomas:**
- Queries demoradas
- Timeout de conexão
- Aplicações travando

#### **Solução:**
```bash
# Verificar conexões ativas
psql -h localhost -U postgres -d japhub -c "SELECT * FROM pg_stat_activity;"

# Verificar tamanho do banco
psql -h localhost -U postgres -d japhub -c "SELECT pg_size_pretty(pg_database_size('japhub'));"
```

## 📞 Suporte

### **1. Verificar Logs**
- **Backend:** `backend/logs/app.log`
- **Frontend:** Console do navegador
- **Banco:** Logs do PostgreSQL

### **2. Informações para Suporte**
```bash
# Versão do Node.js
node --version

# Versão do npm
npm --version

# Versão do PostgreSQL
psql --version

# Status das aplicações
Get-Process -Name "node"
```

### **3. Arquivos de Configuração**
- `backend/.env`
- `frontend/.env`
- `package.json`
- `backend/package.json`
- `frontend/package.json`

## 🎯 Prevenção

### **1. Backup Regular**
```bash
# Backup do banco de dados
pg_dump -h localhost -U postgres japhub > backup_$(date +%Y%m%d).sql

# Backup dos arquivos
tar -czf backup_$(date +%Y%m%d).tar.gz .
```

### **2. Monitoramento**
```bash
# Verificar status das aplicações
Get-Service | Where-Object {$_.Name -like "*postgresql*"}

# Verificar uso de recursos
Get-Process -Name "node" | Select-Object ProcessName, CPU, WorkingSet
```

### **3. Atualizações**
```bash
# Atualizar dependências
npm update

# Verificar vulnerabilidades
npm audit
npm audit fix
```
