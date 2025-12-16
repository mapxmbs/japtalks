# 📝 Submission App - JAPForm

**Porta:** `5174`  
**Tecnologia:** Vite + React 18 + TypeScript  
**Propósito:** Interface pública para usuários preencherem e enviarem formulários

---

## 🎯 O que é?

O **Submission App** (JAPForm) é a interface para:
- ✅ **Listar formulários** disponíveis organizados por setores
- ✅ **Preencher formulários** com validação em tempo real
- ✅ **Enviar submissões** de forma segura
- ✅ **Ver histórico** de submissões próprias
- ✅ **Interface limpa** sem complexidade administrativa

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

**Acesso:** http://localhost:5174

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

---

## 📁 Estrutura

```
submission-app/
├── src/
│   ├── components/
│   │   ├── forms/         # Renderização de formulários
│   │   ├── layout/        # Header, Loading
│   │   └── ui/            # Componentes reutilizáveis
│   ├── pages/
│   │   ├── Home.tsx      # Lista de formulários
│   │   ├── FormFill.tsx   # Preencher formulário
│   │   └── SubmissionHistory.tsx
│   ├── services/         # APIs
│   └── hooks/             # Hooks customizados
├── package.json
└── vite.config.ts
```

---

## 👥 Público

**Todos os usuários** (com ou sem login, dependendo da configuração do formulário)

---

## 🔐 Autenticação

- **Google OAuth 2.0** para login
- Apenas usuários com domínio `@japura.com.br` são autorizados
- Alguns formulários podem ser públicos (sem login)

---

## 📱 Funcionalidades

### ✅ Implementadas
- [x] Listagem de formulários públicos
- [x] Renderização dinâmica de formulários
- [x] Validação de formulários em tempo real
- [x] Submissão de formulários
- [x] Página de confirmação
- [x] Interface responsiva
- [x] Histórico de submissões

### 🚧 Em Desenvolvimento
- [ ] Salvamento automático de rascunho
- [ ] Upload de arquivos
- [ ] Assinatura digital
- [ ] Tabelas dinâmicas

---

## 🛠️ Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Preview do build de produção
- `npm run lint` - Executa linter

---

## 📚 Documentação Completa

Para documentação técnica detalhada, consulte:
- **[Documentação Técnica](../../docs/applications/submission-app.md)**
- **[API Reference](../../docs/api-reference/)**
- **[Arquitetura](../../docs/architecture/)**

---

## 🔗 Integração

O Submission App integra com:
- **Backend API** - Via `/api/public/*`
- **Shared Package** - Componentes compartilhados
- **Auth App** - Autenticação unificada

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025
