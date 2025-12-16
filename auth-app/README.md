# 🔐 Auth App - JAPHub Core

**Porta:** `5175`  
**Tecnologia:** Vite + React 18 + TypeScript  
**Propósito:** Login único e seletor de módulos do ecossistema JAPHub

---

## 🎯 O que é?

O **Auth App** é o ponto de entrada central do JAPHub. Ele fornece:
- ✅ **Login único** com Google OAuth 2.0
- ✅ **Seletor de módulos** baseado em permissões do usuário
- ✅ **Autenticação unificada** para todos os apps do ecossistema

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
npm run dev
```

**Acesso:** http://localhost:5175

### Build para Produção

```bash
npm run build
npm run preview
```

---

## 🔧 Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
VITE_GOOGLE_CLIENT_ID=seu-google-client-id
VITE_API_BASE_URL=http://localhost:3001
```

> **Nota:** O Google Client ID também pode ser configurado via `shared` package.

---

## 📁 Estrutura

```
auth-app/
├── src/
│   ├── pages/
│   │   ├── Login.tsx          # Página de login
│   │   └── AppSelector.tsx    # Seletor de módulos
│   ├── App.tsx
│   └── main.tsx
├── package.json
└── vite.config.ts
```

---

## 🔗 Módulos Disponíveis

Após login, o usuário vê apenas os módulos que tem permissão:

- **JAPForm** (submission-app) - Preencher formulários
- **JAPForm Interno** (dashboard-app) - Gerenciar e aprovar
- **JAPFinance** (japfinance-app) - Contas a pagar
- **Admin do Sistema** (sistema_admin) - Gerenciar usuários

---

## 🛠️ Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Preview do build de produção

---

## 📚 Documentação Completa

Para documentação técnica detalhada, consulte:
- **[Documentação Técnica](../../docs/applications/auth-app.md)** (se existir)
- **[Arquitetura do Sistema](../../docs/architecture/)**

---

## 🔐 Autenticação

O app utiliza:
- **Google OAuth 2.0** para login
- **JWT tokens** para autenticação entre apps
- **Permissões baseadas em roles** para controle de acesso

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025

