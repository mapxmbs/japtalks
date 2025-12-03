# Admin do Sistema - JAPHub

**Versão:** 2.0  
**Data de Atualização:** 20 de Outubro de 2025

Este é o **Admin do Sistema**, o centro de controle do ecossistema JAPHub. Aqui super administradores gerenciam usuários, permissões e configurações globais que afetam TODOS os módulos.

## 🎯 Propósito

Sistema centralizado para:
- ✅ **Gerenciar Usuários** - CRUD completo de usuários de todos os módulos
- ✅ **Configurar Permissões** - Controlar quem acessa qual módulo (JAPForm, JAPFinance, etc)
- ✅ **Configurações Globais** - Domínio, email, integrações que afetam todo o sistema
- ✅ **Dashboard Geral** - Visão consolidada de estatísticas de todos módulos
- ✅ **Logs e Auditoria** - Monitorar segurança e ações no sistema

## 👥 Público

**Apenas Super Administradores** - Usuários com role `admin`

## 🚫 O Que NÃO Está Aqui

Este app **NÃO** gerencia funcionalidades específicas de módulos:
- ❌ Criar formulários → Está no JAPForm Interno
- ❌ Aprovar submissões → Está no JAPForm Interno
- ❌ Configurar finanças → Estará no JAPFinance (futuro)

**Foco:** Apenas gerenciamento de **usuários e sistema**

## 🚀 Tecnologias

- **React 18** + TypeScript
- **Create React App** (CRA)
- **Tailwind CSS** (estilização)
- **React Router** (navegação)
- **Axios** (API calls)
- **Lucide React** (ícones)

## 📁 Estrutura do Projeto

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── auth/          # Autenticação
│   │   ├── layout/        # Header, Sidebar
│   │   ├── users/         # CRUD de usuários
│   │   └── ui/            # Componentes reutilizáveis
│   ├── contexts/
│   │   ├── AuthContext.tsx
│   │   └── ThemeContext.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx  # Dashboard geral do sistema
│   │   ├── Users.tsx      # Gerenciar usuários
│   │   ├── Settings.tsx   # Configurações globais
│   │   └── Login.tsx
│   ├── services/
│   │   └── api.ts         # Cliente API
│   └── types/
│       └── user.ts        # Tipos de usuários
├── package.json
└── tsconfig.json
```

## 🌐 Acesso

- **URL Desenvolvimento:** http://localhost:3000
- **URL Produção:** https://admin.japhub.com.br

## 🔑 Credenciais de Teste

**Super Admin:**
- Email: `admin@japura.com.br`
- Senha: `admin123`

## 🚀 Como Executar

### Pré-requisitos
- Node.js 18+
- Backend rodando (porta 3001)

### Comandos

```bash
# Instalar dependências
npm install

# Executar em desenvolvimento
npm start

# Build para produção
npm run build

# Executar testes
npm test
```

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

### Configurações
- ✅ Configurações gerais do sistema
- ✅ Integrações (Google OAuth, etc)
- ✅ Configurações de email
- ✅ Segurança e auditoria

## 🔗 Integração com Outros Apps

### Links Externos
- **JAPForm Interno** - Link na sidebar para gerenciar formulários
- **JAPHub Core** - Botão "Todos os Apps" para voltar ao seletor

### APIs Utilizadas
- `GET /api/users` - Listar usuários
- `POST /api/users` - Criar usuário
- `PUT /api/users/:id` - Atualizar usuário
- `DELETE /api/users/:id` - Deletar usuário
- `GET /api/permissions/*` - Gerenciar permissões

## 🎨 Menu Lateral

- 📊 Dashboard Geral
- 👥 Usuários
- ⚙️ Configurações
- ─────────
- 📝 JAPForm Interno ↗ (link externo)

## 📚 Documentação Relacionada

- [ARCHITECTURE_DECISION.md](../ARCHITECTURE_DECISION.md) - Decisão arquitetural
- [MIGRATION_HISTORY.md](../MIGRATION_HISTORY.md) - Histórico da migração
- [GUIA_PERMISSOES.md](../GUIA_PERMISSOES.md) - Sistema de permissões

---

**Mantido por:** Equipe de Desenvolvimento JAPHub  
**Última Atualização:** 20 de Outubro de 2025

