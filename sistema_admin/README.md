# 👨‍💼 Sistema Admin - JAPHub

**Porta:** `3000`  
**Tecnologia:** Create React App + React 18 + TypeScript  
**Propósito:** Centro de controle para gerenciar usuários, permissões e configurações globais

---

## 🎯 O que é?

O **Sistema Admin** é o módulo centralizado para:
- ✅ **Gerenciar Usuários** - CRUD completo de usuários de todos os módulos
- ✅ **Configurar Permissões** - Controlar quem acessa qual módulo
- ✅ **Configurações Globais** - Domínio, email, integrações
- ✅ **Dashboard Geral** - Visão consolidada de estatísticas
- ✅ **Logs e Auditoria** - Monitorar segurança e ações

---

## 🚀 Quick Start

### Pré-requisitos
- Node.js 18+
- Backend rodando na porta 3001

### Instalação

```bash
# Instalar dependências
npm install

# Executar em desenvolvimento
npm start
```

**Acesso:** http://localhost:3000

### Build para Produção

```bash
npm run build
```

---

## 🔧 Variáveis de Ambiente

Configure as variáveis no `.env` ou via sistema:

```env
REACT_APP_API_BASE_URL=http://localhost:3001
REACT_APP_GOOGLE_CLIENT_ID=seu-google-client-id
```

---

## 📁 Estrutura

```
sistema_admin/
├── src/
│   ├── components/
│   │   ├── users/         # CRUD de usuários
│   │   ├── cost-centers/  # Centros de custo
│   │   ├── departments/   # Departamentos
│   │   └── ui/            # Componentes reutilizáveis
│   ├── pages/
│   │   ├── Dashboard.tsx  # Dashboard geral
│   │   ├── Users.tsx      # Gerenciar usuários
│   │   └── Settings.tsx   # Configurações
│   ├── services/         # APIs
│   └── hooks/             # Hooks customizados
├── package.json
└── tsconfig.json
```

---

## 👥 Público

**Apenas Super Administradores** - Usuários com role `admin`

---

## 🚫 O Que NÃO Está Aqui

Este app **NÃO** gerencia funcionalidades específicas de módulos:
- ❌ Criar formulários → Está no JAPForm Interno (dashboard-app)
- ❌ Aprovar submissões → Está no JAPForm Interno
- ❌ Configurar finanças → Está no JAPFinance

**Foco:** Apenas gerenciamento de **usuários e sistema**

---

## 📊 Funcionalidades

### Dashboard Geral
- Estatísticas consolidadas de todos os módulos
- Métricas de usuários ativos
- Logs recentes do sistema
- Links rápidos para módulos

### Gerenciar Usuários
- ✅ Listar todos os usuários
- ✅ Criar novo usuário
- ✅ Editar usuário existente
- ✅ Deletar usuário
- ✅ Ativar/Desativar usuário
- ✅ Configurar role (admin, manager, user)
- ✅ Definir permissões de acesso aos módulos

### Gestão Financeira
- ✅ Centros de custo
- ✅ Departamentos
- ✅ Unidades de despesa
- ✅ Políticas de governança

---

## 🛠️ Scripts Disponíveis

- `npm start` - Executa em modo desenvolvimento
- `npm run build` - Gera build de produção
- `npm test` - Executa testes

---

## Documentacao

Para documentacao tecnica detalhada, consulte:
- [Frontend Overview](../../docs/frontend/overview.md)
- [Arquitetura](../../docs/architecture/overview.md)
- [Backend](../../docs/backend/overview.md)

---

## 🔗 Integração

O Sistema Admin integra com:
- **Backend API** - Todas as operações via REST
- **Shared Package** - Componentes compartilhados
- **Auth App** - Autenticação unificada

### Conexão com o Backend e Permissões

- **URL da API:** `REACT_APP_API_BASE_URL` (ex.: `http://localhost:3001`); o cliente adiciona `/api` automaticamente.
- **Autenticação:** token em `localStorage` (`japhub_token`) enviado como `Authorization: Bearer <token>` em todas as requisições.
- **Acesso ao Sistema Admin:** ao carregar, o app chama `GET /api/permissions/user/:userId/apps` e exige `data.frontend === true` (ou usuário admin). Quem não tem permissão é redirecionado.
- **Páginas de permissões:**
  - **Permissões** (`/permissions`): usa `GET /api/permissions/user/:id/details` e `GET /api/module-permissions/user/:id?moduleName=japfinance|jappay`; salva com `POST /api/permissions/batch` e `POST /api/module-permissions`. Apenas **admin** pode acessar essas rotas no backend.
  - **Permissões por Módulo** (`/module-permissions`): usa `GET /api/module-permissions/user/:id?moduleName=...` e `POST /api/module-permissions`. Apenas **admin** pode listar/editar.
- **Segurança:** as rotas de detalhes e edição de permissões (`/user/:id/details`, `/user/:id/forms`, `/batch`, `/module-permissions`) exigem role **admin** no backend.

---

## 🔑 Credenciais de Teste

**Super Admin:**
- Email: `admin@japura.com.br`
- Senha: `admin123`

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025
