# 💰 JAPFinance App - Contas a Pagar

**Porta:** `5176`  
**Tecnologia:** Vite + React 18 + TypeScript  
**Propósito:** Sistema completo de gestão de contas a pagar

---

## 🎯 O que é?

O **JAPFinance** é um módulo especializado para:
- ✅ **Solicitações de pagamento** com workflow completo
- ✅ **Validação orçamentária** automática
- ✅ **Gestão de centros de custo** e departamentos
- ✅ **Compliance financeiro** e aprovações
- ✅ **Programação de pagamentos** automática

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

**Acesso:** http://localhost:5176

### Build para Produção

```bash
npm run build
npm run preview
```

---

## 🔧 Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
VITE_API_BASE_URL=http://localhost:3001
VITE_APP_NAME=JAPFinance
VITE_APP_VERSION=1.0.0
```

---

## 📁 Estrutura

```
japfinance-app/
├── src/
│   ├── modules/
│   │   └── jappay/        # Módulo principal
│   ├── components/
│   ├── hooks/
│   ├── services/
│   └── utils/
├── package.json
└── vite.config.ts
```

---

## 🔐 Permissões

O módulo requer permissão específica:
- **Acesso ao módulo:** `japfinance:access`
- **Criar solicitações:** `japfinance:create`
- **Aprovar pagamentos:** `japfinance:approve`
- **Visualizar todos:** `japfinance:view_all`

---

## 📊 Funcionalidades Principais

### Solicitações de Pagamento
- Criar nova solicitação
- Anexar documentos
- Definir centro de custo
- Validação orçamentária automática

### Workflow de Aprovação
1. **Submetido** → Validação orçamentária
2. **Aprovado Orçamentariamente** → Compliance
3. **Aprovado Compliance** → Agendamento
4. **Agendado** → Pagamento
5. **Pago** → Finalizado

### Gestão
- Centros de custo
- Departamentos
- Unidades de despesa
- Políticas de governança

---

## 🛠️ Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Preview do build
- `npm run lint` - Executa linter

---

## 📚 Documentação Completa

Para documentação técnica detalhada, consulte:
- **[Documentação Técnica](../../docs/applications/japfinance-app.md)**
- **[Visão Funcional](../../docs/japfinance/visao-funcional.md)**
- **[Guia de UX](../../docs/japfinance/ux-guidelines.md)**
- **[API Reference](../../docs/api-reference/japfinance.md)**

---

## 🔗 Integração

O JAPFinance integra com:
- **Backend API** - Todas as operações via REST
- **Shared Package** - Componentes e utilitários compartilhados
- **Auth App** - Autenticação unificada

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025

