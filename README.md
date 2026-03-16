# JAPHub - Plataforma Modular de Operacoes Internas

**Versao:** 1.1.0  
**Status:** Producao  
**Ultima Atualizacao:** Janeiro de 2026

---

## O que e o JAPHub?

O JAPHub e uma plataforma modular para operacoes internas que unifica login, formularios, aprovacoes e financas em multiplos apps integrados.

**Principais funcionalidades:**
- Login unico com Google OAuth
- FormBuilder avancado com 18 tipos de campo
- Workflows de aprovacao automatizados
- Interface moderna e responsiva
- API REST completa (70+ rotas)
- Sistema de permissoes granular
- **JAPFinance/JAPPay** - Sistema completo de Contas a Pagar
  - Validacao orcamentaria automatica
  - Gestao de centros de custo
  - Compliance financeiro
  - Programacao automatica de pagamentos

---

## 🚀 Como Rodar o Projeto

### **Pré-requisitos**
- Node.js 18+
- npm ou yarn

### **1. Instalar e Buildar Tudo**
```bash
# Opcao A: Script PowerShell (recomendado)
.\install-build-all.ps1

# Opcao B: Via npm
npm run install:all
npm run build:all
```

### **2. Executar o Sistema**
```bash
# Executar tudo (recomendado)
npm run dev:all

# Ou individualmente (cada um em um terminal):
cd backend && npm run dev       # Terminal 1
cd auth-app && npm run dev      # Terminal 2
cd sistema_admin && npm start   # Terminal 3
cd dashboard-app && npm run dev # Terminal 4
cd submission-app && npm run dev # Terminal 5
cd japfinance-app && npm run dev # Terminal 6
```

### **3. Acessar as Aplicacoes**

| App | URL | Descricao |
|-----|-----|-----------|
| **Login Unico** | http://localhost:5175 | **INICIE AQUI** |
| **JAPForm** | http://localhost:5174 | Preencher formularios |
| **Dashboard** | http://localhost:5173 | Gerenciar e aprovar |
| **JAPPay** | http://localhost:5176 | Contas a Pagar |
| **Admin** | http://localhost:3000 | Administracao |
| **Backend API** | http://localhost:3001 | API REST |

### **Credenciais de Teste**
- **Admin:** `admin@japura.com.br` / `admin123`
- **Usuario:** `teste@japura.com.br` / `teste123`

---

## Arquitetura

| App | Porta | Tecnologia | Proposito |
|-----|-------|------------|-----------|
| **auth-app** | 5175 | React + Vite | Login unico e seletor |
| **submission-app** | 5174 | React + Vite | Preencher formularios |
| **dashboard-app** | 5173 | React + Vite | Gerenciar e aprovar |
| **japfinance-app** | 5176 | React + Vite | Contas a Pagar (JAPPay) |
| **sistema_admin** | 3000 | React + CRA | Admin do sistema |
| **backend** | 3001 | Node + Express | API REST |
| **shared** | - | TypeScript | Biblioteca compartilhada |
| **packages/ui** | - | React + Tailwind | **Design system** (@japhub/ui) — componentes e tokens oficiais |

---

## Design system

A interface da plataforma segue o **design system JAPHub**. A biblioteca oficial é **`@japhub/ui`** (`packages/ui`). Todos os apps devem utilizar seus componentes e tokens para manter consistência visual.

- **Guia completo:** [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- **Biblioteca e uso:** [packages/ui/README.md](./packages/ui/README.md)

---

## Documentacao

| Topico | Link |
|--------|------|
| **Design system** | [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) · [@japhub/ui](./packages/ui/README.md) |
| Indice | [docs/00-index.md](./docs/00-index.md) |
| Onboarding | [docs/01-getting-started.md](./docs/01-getting-started.md) |
| Visao geral | [docs/02-project-overview.md](./docs/02-project-overview.md) |
| Arquitetura | [docs/architecture/overview.md](./docs/architecture/overview.md) |
| Backend | [docs/backend/overview.md](./docs/backend/overview.md) |
| Banco de Dados | [docs/backend/database.md](./docs/backend/database.md) |
| Deploy | [docs/deployment/producao.md](./docs/deployment/producao.md) |
| Troubleshooting | [docs/user-guide/troubleshooting.md](./docs/user-guide/troubleshooting.md) |

---

## Tecnologias

**Frontend:** React 18 + TypeScript, Vite / CRA, Tailwind CSS, React Router DOM. **Design system:** [@japhub/ui](./packages/ui/README.md) (componentes e tokens oficiais).

**Backend:** Node.js + Express, TypeScript, JWT + Google OAuth, Prisma + PostgreSQL

---

## Contribuicao

1. Crie uma branch: `git checkout -b feature/minha-feature`
2. Teste localmente: `npm run dev:all`
3. Commit: `git commit -m "feat: descricao"`
4. Push e abra PR: `git push origin feature/minha-feature`

**Convencoes de branch:** `feature/`, `bugfix/`, `hotfix/`  
**Convencoes de commit:** `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`

---

**Desenvolvido pela Equipe Japura Pneus**
