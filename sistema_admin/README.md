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

## 📚 Documentação Completa

Para documentação técnica detalhada, consulte:
- **[Documentação Técnica](../../docs/applications/frontend.md)**
- **[API Reference](../../docs/api-reference/)**
- **[Arquitetura](../../docs/architecture/)**

---

## 🔗 Integração

O Sistema Admin integra com:
- **Backend API** - Todas as operações via REST
- **Shared Package** - Componentes compartilhados
- **Auth App** - Autenticação unificada

---

## 🔑 Credenciais de Teste

**Super Admin:**
- Email: `admin@japura.com.br`
- Senha: `admin123`

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025
