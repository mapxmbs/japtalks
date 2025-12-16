# 📊 Dashboard App - JAPForm Interno

**Porta:** `5173`  
**Tecnologia:** Vite + React 18 + TypeScript  
**Propósito:** Gerenciamento completo de formulários, aprovações e relatórios

---

## 🎯 O que é?

O **Dashboard App** (JAPForm Interno) é o módulo para:
- ✅ **Criar formulários** com FormBuilder drag-and-drop
- ✅ **Gerenciar formulários** (editar, publicar, deletar)
- ✅ **Aprovar/Rejeitar** submissões no Inbox
- ✅ **Visualizar respostas** em tabelas interativas
- ✅ **Configurar workflows** de aprovação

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

**Acesso:** http://localhost:5173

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
dashboard-app/
├── src/
│   ├── components/
│   │   ├── forms/          # FormBuilder e componentes
│   │   ├── approval/       # Aprovações
│   │   ├── dashboard/      # Dashboard principal
│   │   └── ui/            # Componentes reutilizáveis
│   ├── pages/
│   │   ├── FormBuilder.tsx
│   │   ├── InboxPage.tsx
│   │   └── MainDashboard.tsx
│   ├── services/          # APIs
│   └── hooks/             # Hooks customizados
├── package.json
└── vite.config.ts
```

---

## 👥 Público

- **Aprovadores:** Podem aprovar/rejeitar e visualizar
- **Admins:** Podem fazer tudo (criar, gerenciar, aprovar)

---

## 🔐 Permissões

| Funcionalidade | Admin | Aprovador | Visualizador |
|----------------|-------|-----------|--------------|
| Criar Formulários | ✅ | ❌ | ❌ |
| Aprovar Submissões | ✅ | ✅ | ❌ |
| Visualizar Relatórios | ✅ | ✅ | ✅ |
| Exportar Dados | ✅ | ✅ | ❌ |

---

## 🛠️ Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Preview do build de produção
- `npm run lint` - Executa linter

---

## 📚 Documentação Completa

Para documentação técnica detalhada, consulte:
- **[Documentação Técnica](../../docs/applications/dashboard-app.md)**
- **[API Reference](../../docs/api-reference/)**
- **[Arquitetura](../../docs/architecture/)**

---

## 🔗 Integração

O Dashboard App integra com:
- **Backend API** - Todas as operações via REST
- **Shared Package** - Componentes compartilhados
- **Auth App** - Autenticação unificada

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025
