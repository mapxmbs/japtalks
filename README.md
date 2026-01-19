# 🚀 JAPHub - Plataforma Modular de Operações Internas

**Versão:** 1.1.0  
**Status:** ✅ Produção  
**Última Atualização:** 30 de Janeiro de 2025

> Nota: Sistema em constante evolução com melhorias contínuas.

---

## 📋 O que é o JAPHub?

O JAPHub é uma plataforma modular para operações internas que unifica login, formulários, aprovações e finanças em múltiplos apps integrados. Oferece entrega rápida (apps separados por público, backend único), segurança e controle (login único, permissões centralizadas), escalabilidade (novos módulos sem impactar os atuais) e produtividade (aprovações automatizadas, formulários inteligentes e fluxo financeiro integrado).

**Principais funcionalidades:**
- ✅ Login único com Google OAuth
- ✅ FormBuilder avançado com 18 tipos de campo
- ✅ Workflows de aprovação automatizados
- ✅ Interface moderna e responsiva
- ✅ API REST completa (dezenas de rotas)
- ✅ Sistema de permissões granular
- ✅ **JAPFinance/JAPPay** - Sistema completo de Contas a Pagar
  - Validação orçamentária automática
  - Gestão de centros de custo
  - Compliance financeiro
  - Programação automática de pagamentos

---

## 🚀 Como Rodar o Projeto

### **Pré-requisitos**
- Node.js 18+
- npm ou yarn

### **1. Instalar Dependências**
```bash
npm run install:all
```

### **2. Executar o Sistema**
```bash
# Opção A: Executar tudo (recomendado)
npm run dev:all

# Opção B: Executar individualmente
cd backend && npm run dev      # Terminal 1
cd auth-app && npm run dev     # Terminal 2
cd sistema_admin && npm start  # Terminal 3
cd dashboard-app && npm run dev # Terminal 4
cd submission-app && npm run dev # Terminal 5
```

### **3. Acessar as Aplicações**
- 🔐 **Login Único:** http://localhost:5175 ← **INICIE AQUI**
- 📝 **JAPForm:** http://localhost:5174
- 📊 **Dashboard:** http://localhost:5173
- 💰 **JAPPay (JAPFinance):** http://localhost:5176
- 👨‍💼 **Admin:** http://localhost:3000
- 🔧 **Backend API:** http://localhost:3001

### **🔑 Credenciais de Teste**
- **Admin:** `admin@japura.com.br` / `admin123`
- **Usuário:** `teste@japura.com.br` / `teste123`

---

## 🏗️ Arquitetura

| App | Porta | Tecnologia | Propósito |
|-----|-------|------------|-----------|
| **Auth-App** | 5175 | React + Vite | Login único e seletor |
| **Submission-App** | 5174 | React + Vite | Preencher formulários |
| **Dashboard-App** | 5173 | React + Vite | Gerenciar e aprovar |
| **JAPPay (JAPFinance)** | 5176 | React + Vite | Contas a Pagar |
| **Sistema Admin** | 3000 | React + CRA | Admin do sistema |
| **Backend** | 3001 | Node + Express | API REST |

---

## 📚 Documentação

- Índice: [docs/00-index.md](./docs/00-index.md)
- Onboarding: [docs/01-getting-started.md](./docs/01-getting-started.md)
- Visão geral: [docs/02-project-overview.md](./docs/02-project-overview.md)
- Status: [docs/project-status.md](./docs/project-status.md)
- Arquitetura: [docs/architecture/overview.md](./docs/architecture/overview.md)
- Backend: [docs/backend/overview.md](./docs/backend/overview.md) · [docs/backend/security.md](./docs/backend/security.md) · [docs/backend/database.md](./docs/backend/database.md)
- Frontend: [docs/frontend/overview.md](./docs/frontend/overview.md)
- Deploy: [docs/deployment/producao.md](./docs/deployment/producao.md)
- Contribuição: [docs/contributing/index.md](./docs/contributing/index.md)
- Troubleshooting: [docs/user-guide/troubleshooting.md](./docs/user-guide/troubleshooting.md)
- API (resumo): [docs/api-reference/index.md](./docs/api-reference/index.md)

---

## 🛠️ Tecnologias

### **Frontend**
- React 18 + TypeScript
- Vite / Create React App
- Tailwind CSS
- React Router DOM

### **Backend**
- Node.js + Express
- TypeScript
- JWT + Google OAuth
- Prisma + PostgreSQL

---

## 📊 Métricas

- ✅ **6 aplicações** funcionais
- ✅ **70+ rotas API** implementadas
- ✅ **18 tipos de campo** disponíveis
- ✅ **Sistema completo de Contas a Pagar** (JAPFinance)
- ✅ **Zero erros** TypeScript
- ✅ **Performance < 2s** tempo de carregamento

---

## 🤝 Contribuição (fluxo básico provisório)

1. Crie uma branch
   ```bash
   git checkout -b feature/minha-feature
   # ou
   git checkout -b bugfix/descricao-do-bug
   ```
2. Desenvolva e teste localmente
   ```bash
   npm run dev
   ```
3. Commit seguindo Conventional Commits
   ```bash
   git commit -m "feat: adiciona funcionalidade X"
   git commit -m "fix: corrige erro no login"
   ```
4. Push e abra PR no GitHub
   ```bash
   git push origin feature/minha-feature
   ```

**Convenções de branch:** `feature/`, `bugfix/`, `hotfix/`  
**Convenções de commit:** `feat:`, `fix:`, `docs:`, `refactor:`, `style:`, `chore:`, `test:`

### Como contribuir (resumo rápido)
- Abra uma branch curta (feature/ ou bugfix/), faça commits pequenos.
- Teste localmente com `npm run dev` antes de abrir PR.
- Descreva no PR o que mudou e como testar.
- Priorize não quebrar produção: confirme flows principais (login + formulários).
- Dúvidas ou riscos: registre na descrição do PR ou abra uma issue.

---

## 📄 Licença

Este projeto está sob licença MIT.

---

**Desenvolvido com ❤️ pela Equipe Japurá Pneus**

**📚 [Documentação Completa](./docs/)**
