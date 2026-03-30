# 📚 Guia Completo de Instalação - Para Desenvolvedores Júnior

**Bem-vindo ao JAPHub!** 🎉

Este guia foi criado especialmente para desenvolvedores que estão começando. Vamos explicar cada passo com detalhes e conceitos básicos para você entender o que está fazendo.

---

## 📖 Índice

1. [O que é o JAPHub?](#o-que-é-o-japhub)
2. [Conceitos Básicos](#conceitos-básicos)
3. [Pré-requisitos](#pré-requisitos)
4. [Instalação Passo a Passo](#instalação-passo-a-passo)
5. [Configuração Detalhada](#configuração-detalhada)
6. [Primeira Execução](#primeira-execução)
7. [Verificação e Testes](#verificação-e-testes)
8. [Solução de Problemas](#solução-de-problemas)
9. [Próximos Passos](#próximos-passos)

---

## 🎯 O que é o JAPHub?

O **JAPHub** é uma plataforma modular que reúne várias aplicações em um único sistema:

- **Auth-App**: Sistema de login único (você faz login uma vez e acessa tudo)
- **Dashboard-App**: Onde você cria e gerencia formulários
- **Submission-App**: Onde os usuários preenchem formulários
- **JAPFinance**: Sistema de contas a pagar
- **Sistema Admin**: Administração geral do sistema
- **Backend**: A API que conecta tudo (o "cérebro" do sistema)

**Pense assim:** É como um shopping center - cada loja (app) é independente, mas todas compartilham o mesmo estacionamento (backend) e sistema de segurança (auth).

---

## 📚 Conceitos Básicos

Antes de começar, vamos entender alguns termos que você vai encontrar:

### **Node.js e npm**
- **Node.js**: É um ambiente que permite rodar JavaScript fora do navegador (no servidor)
- **npm**: É o gerenciador de pacotes do Node.js. Ele baixa e instala bibliotecas que o projeto precisa
- **Comando para verificar**: `node --version` e `npm --version`

### **Banco de Dados (PostgreSQL)**
- É onde os dados são armazenados (usuários, formulários, etc.)
- Pode ser local (na sua máquina) ou remoto (Supabase, por exemplo)
- **Prisma**: É uma ferramenta que facilita trabalhar com o banco de dados

### **Variáveis de Ambiente (.env)**
- São configurações secretas ou específicas do ambiente
- Exemplo: senha do banco, chaves de API, URLs
- **NUNCA** commite arquivos `.env` no Git (eles contêm informações sensíveis)

### **Portas**
- Cada aplicação roda em uma "porta" diferente (como portas de um navio)
- Exemplo: Backend na porta 3001, Frontend na porta 5175
- É assim que o computador sabe qual aplicação você quer acessar

### **Git e GitHub**
- **Git**: Sistema de controle de versão (salva histórico do código)
- **GitHub**: Plataforma online onde o código fica armazenado
- **Comando: Git Clone**: Baixar o código do GitHub para sua máquina

---

## ✅ Pré-requisitos

Antes de começar, você precisa ter instalado:

### 1. **Node.js (versão 18 ou superior)**

**Como verificar se já tem:**
```bash
node --version
```

**Se não tiver, instale:**
1. Acesse: https://nodejs.org/
2. Baixe a versão **LTS** (Long Term Support - mais estável)
3. Execute o instalador
4. Siga as instruções (aceite tudo padrão)
5. Reinicie o terminal/PowerShell

**Verificar instalação:**
```bash
node --version   # Deve mostrar algo como: v18.17.0
npm --version    # Deve mostrar algo como: 9.6.7
```

### 2. **PostgreSQL (ou usar Supabase)**

**Opção A: PostgreSQL Local (mais complexo)**
- Download: https://www.postgresql.org/download/
- Durante instalação, anote a senha do usuário `postgres`
- Porta padrão: 5432

**Opção B: Supabase (recomendado para iniciantes)**
- Acesse: https://supabase.com/
- Crie uma conta gratuita
- Crie um novo projeto
- Anote as credenciais (URL, senha, chaves)

**Como verificar PostgreSQL local:**
```bash
psql --version
```

### 3. **Git**

**Como verificar se já tem:**
```bash
git --version
```

**Se não tiver, instale:**
- Windows: https://git-scm.com/download/win
- Mac: `brew install git`
- Linux: `sudo apt install git`

### 4. **Editor de Código (recomendado)**

- **Visual Studio Code**: https://code.visualstudio.com/
- Extensões úteis: ESLint, Prettier, Prisma

---

## 🚀 Instalação Passo a Passo

### **Passo 1: Clonar o Repositório**

**O que é "clonar"?** É baixar o código do projeto do GitHub para sua máquina.

1. Abra o **PowerShell** (Windows) ou **Terminal** (Mac/Linux)
2. Navegue até a pasta onde quer salvar o projeto:
   ```bash
   cd Documents
   # ou
   cd Desktop
   ```
3. Clone o repositório:
   ```bash
   git clone <URL_DO_REPOSITORIO>
   ```
   > **Nota**: Substitua `<URL_DO_REPOSITORIO>` pela URL real do repositório Git
   
4. Entre na pasta do projeto:
   ```bash
   cd JapHub-restored
   ```

**✅ Verificação:** Você deve ver várias pastas como `backend`, `auth-app`, `dashboard-app`, etc.

---

### **Passo 2: Instalar Dependências**

**O que são "dependências"?** São bibliotecas e ferramentas que o projeto precisa para funcionar (como peças de um quebra-cabeça).

**Por que instalar?** O Git não salva as dependências (só o código). Você precisa baixá-las na sua máquina.

1. Na raiz do projeto (pasta `JapHub-restored`), execute:
   ```bash
   npm run install:all
   ```

**O que esse comando faz?**
- Instala dependências da raiz
- Entra em cada pasta (`backend`, `auth-app`, etc.)
- Instala as dependências de cada uma
- Isso pode levar **5-15 minutos** na primeira vez

**⚠️ Possíveis erros:**
- **"npm não encontrado"**: Node.js não está instalado ou não está no PATH
- **"EACCES" ou "permissão negada"**: Execute o terminal como administrador
- **Timeout**: Sua internet pode estar lenta, tente novamente

**✅ Verificação:** No final, você deve ver mensagens de sucesso. Não deve ter erros em vermelho.

---

### **Passo 3: Configurar Variáveis de Ambiente**

**O que são variáveis de ambiente?** São configurações que cada aplicação precisa para funcionar (como senhas, URLs, chaves).

**Por que usar `.env`?** Para não colocar informações sensíveis diretamente no código.

#### **3.1. Configurar Backend**

1. Entre na pasta do backend:
   ```bash
   cd backend
   ```

2. Copie o arquivo de exemplo:
   ```bash
   # Windows PowerShell
   copy env.example .env
   
   # Linux/Mac
   cp env.example .env
   ```

3. Abra o arquivo `.env` no editor de código (VS Code):
   ```bash
   code .env
   ```

4. Configure as variáveis. **Exemplo mínimo para começar:**

   **Se usando PostgreSQL local:**
   ```env
   DATABASE_URL="postgresql://postgres:SUA_SENHA@localhost:5432/japhub"
   NODE_ENV=development
   PORT=3001
   JWT_SECRET=qualquer-texto-secreto-aqui-123456
   FRONTEND_URL=http://localhost:5175
   ```

   **Se usando Supabase:**
   ```env
   DATABASE_URL="postgresql://postgres:[SENHA]@db.[PROJECT_REF].supabase.co:5432/postgres"
   SUPABASE_URL="https://[PROJECT_REF].supabase.co"
   SUPABASE_ANON_KEY="[ANON_KEY]"
   SUPABASE_SERVICE_ROLE_KEY="[SERVICE_ROLE_KEY]"
   NODE_ENV=development
   PORT=3001
   JWT_SECRET=qualquer-texto-secreto-aqui-123456
   FRONTEND_URL=http://localhost:5175
   ```

   **Onde encontrar essas informações?**
   - **Supabase**: No dashboard do seu projeto, vá em Settings > API
   - **PostgreSQL local**: Use a senha que você definiu na instalação

5. **Salve o arquivo** (Ctrl+S)

**⚠️ IMPORTANTE:**
- **NUNCA** commite o arquivo `.env` no Git
- O arquivo `.env` já está no `.gitignore` (não será enviado acidentalmente)

#### **3.2. Configurar Outros Apps (se necessário)**

Alguns apps podem ter seus próprios arquivos `.env`. Verifique se existem arquivos `env.example` em:
- `auth-app/env.example`
- `dashboard-app/env.example`
- `submission-app/env.example`
- `japfinance-app/env.example`

Se existirem, copie e configure da mesma forma:
```bash
cd ../auth-app
copy env.example .env  # (se existir)
# Configure conforme necessário
```

---

### **Passo 4: Configurar o Banco de Dados**

**O que é "migração"?** É como criar as tabelas e estruturas do banco de dados pela primeira vez.

#### **Opção A: Usando Prisma (Recomendado)**

1. Volte para a pasta do backend:
   ```bash
   cd ../backend
   ```

2. Gere o cliente Prisma:
   ```bash
   npx prisma generate
   ```
   **O que isso faz?** Cria código TypeScript para você trabalhar com o banco de dados.

3. Execute as migrações:
   ```bash
   npx prisma migrate dev
   ```
   **O que isso faz?** Cria todas as tabelas no banco de dados.

   **Se pedir um nome para a migração**, digite algo como: `initial_setup`

4. (Opcional) Popular com dados iniciais:
   ```bash
   npx prisma db seed
   ```
   **O que isso faz?** Insere dados de exemplo (usuários, formulários, etc.)

**✅ Verificação:** Você deve ver mensagens de sucesso. Se houver erro de conexão, verifique o `DATABASE_URL` no `.env`.

#### **Opção B: Usando Script SQL (Alternativa)**

Se o Prisma não funcionar, você pode usar o script SQL:

1. Entre na pasta `database`:
   ```bash
   cd ../database
   ```

2. Instale dependências:
   ```bash
   npm install
   ```

3. Configure o `.env` na pasta `database` (se existir `env.example`)

4. Execute o setup:
   ```bash
   npm run setup
   ```

---

### **Passo 5: Compilar Biblioteca Compartilhada**

**O que é "shared"?** É uma biblioteca de código que várias aplicações usam (componentes, funções, etc.).

**Por que compilar?** O código TypeScript precisa ser convertido para JavaScript antes de ser usado.

1. Entre na pasta `shared`:
   ```bash
   cd ../shared
   ```

2. Compile:
   ```bash
   npm run build
   ```

**✅ Verificação:** Deve criar uma pasta `dist` com os arquivos compilados.

---

## 🎬 Primeira Execução

Agora vamos iniciar o sistema pela primeira vez!

### **Opção A: Iniciar Tudo de Uma Vez (Recomendado)**

1. Volte para a raiz do projeto:
   ```bash
   cd ..
   ```

2. Execute o script de inicialização:
   ```bash
   npm run dev:all
   ```
   
   **OU no Windows PowerShell:**
   ```powershell
   .\start-all-with-auth.ps1
   ```

**O que acontece?**
- Abre várias janelas do PowerShell/Terminal
- Cada uma roda uma aplicação diferente
- Você verá mensagens de "rodando em http://localhost:XXXX"

**⚠️ Aguarde:** Pode levar 30-60 segundos para tudo iniciar. Não feche as janelas!

### **Opção B: Iniciar Individualmente (Para Entender Melhor)**

Se quiser ver cada aplicação iniciando separadamente:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
Aguarde ver: "Backend rodando em http://localhost:3001"

**Terminal 2 - Auth-App:**
```bash
cd auth-app
npm run dev
```
Aguarde ver: "Local: http://localhost:5175"

**Terminal 3 - Dashboard:**
```bash
cd dashboard-app
npm run dev
```
Aguarde ver: "Local: http://localhost:5173"

**E assim por diante...**

---

## 🌐 Acessar as Aplicações

Após iniciar, abra seu navegador e acesse:

| Aplicação | URL | O que é? |
|-----------|-----|----------|
| 🔐 **Login Único** | http://localhost:5175 | **COMECE AQUI!** Sistema de autenticação |
| 📊 **Dashboard** | http://localhost:5173 | Criar e gerenciar formulários |
| 📝 **Submission** | http://localhost:5174 | Preencher formulários |
| 💰 **JAPFinance** | http://localhost:5176 | Sistema de contas a pagar |
| 👨‍💼 **Sistema Admin** | http://localhost:3000 | Administração geral |
| 🔧 **Backend API** | http://localhost:3001 | API REST (teste: `/api/health`) |

### **Credenciais de Teste**

Use estas credenciais para fazer login:

```
Email: admin@japura.com.br
Senha: admin123
```

**OU**

```
Email: teste@japura.com.br
Senha: teste123
```

---

## ✅ Verificação e Testes

Vamos verificar se tudo está funcionando corretamente:

### **1. Testar Backend (API)**

Abra um novo terminal e execute:

```bash
curl http://localhost:3001/api/health
```

**Resposta esperada:**
```json
{
  "status": "OK",
  "timestamp": "2025-01-XX...",
  "version": "1.1.0"
}
```

**Se não tiver `curl` no Windows:**
- Abra o navegador e acesse: http://localhost:3001/api/health
- Deve mostrar um JSON com status "OK"

### **2. Testar Banco de Dados (Prisma Studio)**

1. No terminal, entre na pasta do backend:
   ```bash
   cd backend
   ```

2. Abra o Prisma Studio:
   ```bash
   npx prisma studio
   ```

3. Abre automaticamente em: http://localhost:5555

4. Você deve ver todas as tabelas do banco de dados
5. Clique em uma tabela para ver os dados

**✅ Se conseguir ver as tabelas, o banco está funcionando!**

### **3. Testar Frontend**

1. Acesse http://localhost:5175
2. Faça login com as credenciais de teste
3. Você deve ser redirecionado para o seletor de aplicações
4. Tente acessar o Dashboard (http://localhost:5173)

**✅ Se conseguir fazer login e ver as aplicações, está tudo funcionando!**

---

## 🐛 Solução de Problemas

### **Problema 1: "Node.js não encontrado"**

**Sintoma:**
```
'node' não é reconhecido como comando...
```

**Solução:**
1. Verifique se o Node.js está instalado: `node --version`
2. Se não estiver, instale de https://nodejs.org/
3. **Reinicie o terminal** após instalar
4. Se ainda não funcionar, adicione Node.js ao PATH do sistema

---

### **Problema 2: "Porta já em uso"**

**Sintoma:**
```
Error: listen EADDRINUSE: address already in use :::3001
```

**Solução:**

**Windows:**
```powershell
# Ver qual processo está usando a porta
netstat -ano | findstr :3001

# Anote o PID (último número)
# Mate o processo
taskkill /PID <PID> /F
```

**Mac/Linux:**
```bash
# Ver qual processo está usando a porta
lsof -i :3001

# Mate o processo
kill -9 <PID>
```

**OU:** Feche todas as janelas do terminal e reinicie.

---

### **Problema 3: "Erro de conexão com banco de dados"**

**Sintoma:**
```
Can't reach database server
```

**Solução:**

1. **Verifique se o PostgreSQL está rodando:**
   - Windows: Abra "Serviços" e procure "PostgreSQL"
   - Ou execute: `net start postgresql-x64-14`

2. **Verifique o `DATABASE_URL` no `.env`:**
   - Certifique-se de que a senha está correta
   - Certifique-se de que o host está correto
   - Para Supabase: verifique se copiou todas as credenciais corretamente

3. **Teste a conexão manualmente:**
   ```bash
   psql -U postgres -h localhost -p 5432 -d japhub
   ```

---

### **Problema 4: "Módulo não encontrado"**

**Sintoma:**
```
Cannot find module 'express'
```

**Solução:**

1. Certifique-se de que executou `npm run install:all`
2. Se ainda não funcionar, reinstale:
   ```bash
   # Limpar cache
   npm cache clean --force
   
   # Reinstalar
   npm run install:all
   ```

---

### **Problema 5: "Prisma não gerado"**

**Sintoma:**
```
@prisma/client did not initialize yet
```

**Solução:**

```bash
cd backend
npx prisma generate
npx prisma migrate dev
```

---

### **Problema 6: "CORS Error" no navegador**

**Sintoma:**
```
Access to fetch at 'http://localhost:3001/...' from origin 'http://localhost:5175' has been blocked by CORS policy
```

**Solução:**

1. Verifique o `FRONTEND_URL` no `backend/.env`
2. Certifique-se de que todas as URLs estão corretas
3. Reinicie o backend após alterar o `.env`

---

### **Problema 7: "Shared não compilado"**

**Sintoma:**
```
Cannot find module '@japhub/shared'
```

**Solução:**

```bash
cd shared
npm run build
cd ..
```

---

## 📚 Próximos Passos

Agora que você tem o projeto rodando, aqui estão os próximos passos de aprendizado:

### **1. Entender a Estrutura do Projeto**

Leia os documentos:
- `docs/02-project-overview.md` - Visão geral do projeto
- `docs/architecture/overview.md` - Como tudo se conecta

### **2. Explorar o Código**

- **Backend**: Comece por `backend/src/index.ts` (ponto de entrada)
- **Frontend**: Explore `auth-app/src/App.tsx` (componente principal)
- **Rotas**: Veja `backend/src/routes/` para entender as APIs

### **3. Fazer Sua Primeira Alteração**

**Desafio simples:**
1. Abra `auth-app/src/pages/AppSelector.tsx`
2. Encontre o texto "Bem-vindo"
3. Altere para "Bem-vindo ao JAPHub!"
4. Salve e veja a mudança no navegador (hot reload)

### **4. Aprender as Tecnologias**

- **React**: https://react.dev/learn
- **TypeScript**: https://www.typescriptlang.org/docs/
- **Prisma**: https://www.prisma.io/docs/
- **Express**: https://expressjs.com/

### **5. Ler a Documentação da API**

- `docs/api-reference/index.md` - Todas as rotas disponíveis

### **6. Contribuir**

- `docs/contributing/index.md` - Como fazer contribuições
- Crie uma branch: `git checkout -b feature/minha-feature`
- Faça suas alterações
- Teste localmente
- Abra um Pull Request

---

## 💡 Dicas Importantes

### **1. Sempre Leia os Erros**

Os erros no terminal geralmente dizem exatamente o que está errado. Leia com calma!

### **2. Use o Console do Navegador**

- Pressione **F12** no navegador
- Vá na aba **Console** para ver erros do frontend
- Vá na aba **Network** para ver requisições à API

### **3. Verifique os Logs**

- Backend: `backend/logs/` contém logs de erro
- Terminal: Os logs aparecem em tempo real quando você roda `npm run dev`

### **4. Git: Commits Pequenos**

Faça commits frequentes e pequenos:
```bash
git add .
git commit -m "feat: adiciona botão de salvar"
```

### **5. Nunca Commite .env**

O arquivo `.env` contém informações sensíveis. Ele já está no `.gitignore`, mas sempre verifique antes de commitar.

### **6. Peça Ajuda**

Não tenha medo de perguntar! A equipe está aqui para ajudar.

---

## 🎓 Glossário Rápido

| Termo | Significado |
|-------|-------------|
| **API** | Interface que permite comunicação entre aplicações |
| **Backend** | Parte do servidor (lógica, banco de dados) |
| **Frontend** | Parte do cliente (interface que o usuário vê) |
| **Migration** | Mudanças no banco de dados (criar tabelas, etc.) |
| **Hot Reload** | Recarrega automaticamente quando você salva o código |
| **Porta** | Número que identifica qual aplicação você quer acessar |
| **Localhost** | Seu computador local (127.0.0.1) |
| **npm** | Gerenciador de pacotes do Node.js |
| **Prisma** | Ferramenta para trabalhar com banco de dados |
| **TypeScript** | JavaScript com tipos (mais seguro) |

---

## 📞 Precisa de Ajuda?

Se você está travado:

1. **Leia os logs**: Eles geralmente dizem o que está errado
2. **Consulte a documentação**: `docs/` tem muita informação
3. **Pergunte à equipe**: Não hesite em pedir ajuda!
4. **Google é seu amigo**: Pesquise a mensagem de erro exata

---

## 🎉 Parabéns!

Se você chegou até aqui e conseguiu rodar o projeto, você já deu um grande passo! 

Agora é hora de explorar, aprender e contribuir. Boa sorte! 🚀

---

**Última atualização:** Janeiro 2025  
**Versão do guia:** 1.0  
**Mantido por:** Equipe JAPHub





