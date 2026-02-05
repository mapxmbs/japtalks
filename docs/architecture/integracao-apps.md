# 🔗 **INTEGRAÇÃO ENTRE APPS JAPHUB**

**Data de Criação:** 06 de Janeiro de 2025  
**Última Atualização:** Janeiro de 2026  
**Versão:** 2.1  
**Status:** 🟢 Ativa  
**Ambiente:** Desenvolvimento / Produção  

---

## 📋 **ÍNDICE**

1. [Visão Geral da Integração](#-visão-geral-da-integração)
2. [Sistema de Roles e Permissões](#-sistema-de-roles-e-permissões)
3. [Arquitetura de Comunicação](#-arquitetura-de-comunicação)
4. [Fluxos de Dados Detalhados](#-fluxos-de-dados-detalhados)
5. [Implementação Técnica](#-implementação-técnica)
6. [Distribuição de Funcionalidades](#-distribuição-de-funcionalidades)
7. [Vantagens da Arquitetura](#-vantagens-da-arquitetura)
8. [Boas Práticas](#-boas-práticas)

---

## 🏗️ **VISÃO GERAL DA INTEGRAÇÃO**

### **📊 Arquitetura dos 5 Apps - Atual**

```
┌──────────────────────────────────────────────────────────────────────┐
│                      JAPHub - Sistema Integrado                      │
│                    (Monorepo monolito modular)                       │
├──────────────┬──────────────┬──────────────┬──────────────┬──────────┤
│  Auth App    │  Submission  │  Dashboard   │  JAPFinance  │  Admin   │
│  (5175)      │  (5174)      │  (5173)      │  (5176)      │  (3000)  │
├──────────────┼──────────────┼──────────────┼──────────────┼──────────┤
│  • Login     │  • Preencher │  • Criar     │  • JAPPay:   │  • Users │
│    único     │    forms     │    forms     │    Pagamentos│  • Roles │
│  • Seletor   │  • Listar    │  • Gerenciar │ • JAPReceive:│  • Config│
│    módulos   │    forms     │    forms     │   Cobrança   │   sistema│
│  • Controle  │  • Submeter  │  • Aprovar   │  • Centros   │ • Permissões│
│    acesso    │    dados     │    submissões│   de Custo   │por módulo│
└──────────────┴──────────────┴──────────────┴──────────────┴──────────┘
                                    │
                          ┌─────────▼─────────┐
                          │  Backend Central  │
                          │(3001 - Fonte Única) │
                          │                   │
                          │  • Usuários/Roles │
                          │  • Formulários    │
                          │  • Submissões     │
                          │  • Setores        │
                          │  • Permissões     │
                          │  • Financeiro     │
                          │  • JAPReceive     │
                          └───────────────────┘
```

**Nota:** O **japfinance-app** inclui os módulos **JAPPay** (Contas a Pagar) e **JAPReceive** (Cobrança). O acesso a cada um é controlado por permissões granulares no Sistema Admin (`module_permissions`: Centros de Custo, JAPPay, JAPReceive).

### **🎯 Princípios da Integração**

1. **🔒 Centralização:** Backend é a única fonte de verdade
2. **🚫 Isolamento:** Apps nunca se comunicam diretamente
3. **🔄 Sincronização:** Dados sempre atualizados via APIs
4. **🛡️ Segurança:** Autenticação e autorização centralizadas
5. **📈 Escalabilidade:** Novos apps se integram facilmente

---

## 🔐 **SISTEMA DE ROLES E PERMISSÕES**

### **👥 Definição de Roles (exemplo)**

| Role | Apps | Principais Permissões |
|------|------|-----------------------|
| **Admin** | Todos | Acesso total, gestão de usuários/roles e permissões por módulo |
| **Aprovador** | Dashboard | Aprovar/rejeitar, visualizar submissões |
| **Visualizador** | Dashboard | Visualizar relatórios/submissões |
| **Usuário** | Submission | Preencher/submeter formulários |
| **Financeiro** | JAPFinance (japfinance-app) | JAPPay (contas a pagar), Centros de Custo; opcionalmente JAPReceive (cobrança) via `canAccessJapReceive` |

**Permissões por módulo:** O acesso ao JAPFinance/JAPPay/JAPReceive é configurado no Sistema Admin (Permissões), via tabela `module_permissions`, e não apenas por role. Admin sempre tem acesso; demais usuários conforme atribuição (ex.: `canAccessJapReceive` para o módulo Cobrança).

### **🔐 Matriz de Permissões Detalhada**

| Funcionalidade | Admin | Aprovador | Visualizador | Usuário |
|----------------|-------|-----------|--------------|---------|
| **Criar Formulários** | ✅ | ❌ | ❌ | ❌ |
| **Editar Formulários** | ✅ | ❌ | ❌ | ❌ |
| **Deletar Formulários** | ✅ | ❌ | ❌ | ❌ |
| **Publicar Formulários** | ✅ | ❌ | ❌ | ❌ |
| **Visualizar Formulários** | ✅ | ✅ | ✅ | ✅ |
| **Aprovar Submissões** | ✅ | ✅ | ❌ | ❌ |
| **Rejeitar Submissões** | ✅ | ✅ | ❌ | ❌ |
| **Visualizar Submissões** | ✅ | ✅ | ✅ | ❌ |
| **Editar Submissões** | ✅ | ✅ | ❌ | ❌ |
| **Deletar Submissões** | ✅ | ❌ | ❌ | ❌ |
| **Visualizar Relatórios** | ✅ | ✅ | ✅ | ❌ |
| **Exportar Relatórios** | ✅ | ✅ | ❌ | ❌ |
| **Criar Relatórios** | ✅ | ❌ | ❌ | ❌ |
| **Gerenciar Usuários** | ✅ | ❌ | ❌ | ❌ |
| **Gerenciar Permissões** | ✅ | ❌ | ❌ | ❌ |
| **Configurações Sistema** | ✅ | ❌ | ❌ | ❌ |

---

## 📡 **ARQUITETURA DE COMUNICAÇÃO**

### **🔄 Regra Fundamental**
> **NUNCA** uma aplicação comunica diretamente com outra. **SEMPRE** através do backend.

### **🌐 Tipos de APIs**

#### **1. APIs Públicas (`/api/public/*`)**
- **Acesso:** Sem autenticação
- **Usadas por:** Submission App
- **Dados:** Limitados (apenas formulários ativos)
- **Exemplos:**
  - `GET /api/public/forms` - Lista formulários públicos
  - `POST /api/public/submissions` - Cria submissão

#### **2. APIs Privadas (`/api/*`)**
- **Acesso:** Requer autenticação
- **Usadas por:** Frontend Principal e Dashboard
- **Dados:** Completos (todas as operações CRUD)
- **Exemplos:**
  - `GET /api/forms` - Lista todos os formulários
  - `POST /api/forms` - Cria formulário
  - `PUT /api/submissions/:id/approve` - Aprova submissão

### **🔐 Fluxo de Autenticação**

```mermaid
sequenceDiagram
    participant U as Usuário
    participant A as App (Qualquer)
    participant BE as Backend
    participant DB as Dados

    U->>A: Acessa app
    A->>BE: POST /api/auth/login
    BE->>DB: Valida credenciais
    DB-->>BE: Dados do usuário + role
    BE->>BE: Gera JWT token
    BE-->>A: { token, user, role, permissions }
    A->>A: Armazena dados localmente
    A->>A: Aplica permissões na UI
```

---

## 🔄 **FLUXOS DE DADOS DETALHADOS**

### **📋 Cenário 1: Admin cria formulário**

```mermaid
sequenceDiagram
    participant A as Admin
    participant FP as Frontend Principal
    participant BE as Backend
    participant SA as Submission App
    participant DA as Dashboard App

    A->>FP: Cria novo formulário
    FP->>BE: POST /api/forms
    BE->>BE: Valida dados + permissões
    BE->>BE: Adiciona em mockForms[]
    BE-->>FP: 201 Created + dados do formulário
    
    Note over SA,DA: Apps não são notificados automaticamente
    
    SA->>BE: GET /api/public/forms
    BE-->>SA: Lista atualizada (inclui novo formulário)
    
    DA->>BE: GET /api/dashboard/stats
    BE->>BE: Recalcula estatísticas
    BE-->>DA: Stats atualizadas (novo formulário contabilizado)
```

### **📋 Cenário 2: Usuário submete formulário**

```mermaid
sequenceDiagram
    participant U as Usuário
    participant SA as Submission App
    participant BE as Backend
    participant DA as Dashboard App
    participant FP as Frontend Principal

    U->>SA: Preenche formulário
    SA->>BE: POST /api/public/submissions
    BE->>BE: Valida dados + formulário ativo
    BE->>BE: Adiciona em mockSubmissions[]
    BE-->>SA: 201 Created + confirmação
    
    Note over DA,FP: Apps não são notificados automaticamente
    
    DA->>BE: GET /api/dashboard/submissions
    BE-->>DA: Lista atualizada (inclui nova submissão)
    
    FP->>BE: GET /api/submissions
    BE-->>FP: Lista atualizada (admin vê nova submissão)
```

### **📋 Cenário 3: Aprovador aprova submissão**

```mermaid
sequenceDiagram
    participant AP as Aprovador
    participant DA as Dashboard App
    participant BE as Backend
    participant SA as Submission App
    participant FP as Frontend Principal

    AP->>DA: Clica em "Aprovar"
    DA->>BE: POST /api/submissions/:id/approve (ou PUT /api/dashboard/submissions/:id/approve)
    BE->>BE: Valida permissões + dados
    BE->>BE: Atualiza status da submissão
    BE-->>DA: 200 OK + submissão atualizada
    
    Note over SA,FP: Apps não são notificados automaticamente
    
    SA->>BE: GET /api/public/submissions/:id
    BE-->>SA: Status atualizado (usuário vê aprovação)
    
    FP->>BE: GET /api/submissions
    BE-->>FP: Lista atualizada (admin vê aprovação)
```

---

## 🔧 **IMPLEMENTAÇÃO TÉCNICA**

### **1. Backend - Autenticação e Permissões**

O backend usa **JWT** (`authenticateToken`) e dois mecanismos de autorização:

- **Roles e permissões (formulários/dashboard):** `requireRole(['admin', 'approver', ...])` e `requirePermission(Permission.APPROVE_SUBMISSIONS)` em rotas de forms, submissions e dashboard. As permissões efetivas vêm do banco (configuradas no Sistema Admin), não de um mapeamento fixo no código.
- **Permissões por módulo (JAPFinance/JAPReceive):** middlewares como `requireModuleAccess('jappay')` e `requireJapReceiveAccess` consultam a tabela `module_permissions` (ex.: `canAccessJapReceive` para o módulo Cobrança).

```typescript
// backend/src/middleware/auth.ts - Enum de permissões (formulários/submissões)
export enum Permission {
  VIEW_FORMS = 'view_forms',
  CREATE_FORMS = 'create_forms',
  EDIT_FORMS = 'edit_forms',
  DELETE_FORMS = 'delete_forms',
  PUBLISH_FORMS = 'publish_forms',
  VIEW_SUBMISSIONS = 'view_submissions',
  EDIT_SUBMISSIONS = 'edit_submissions',
  DELETE_SUBMISSIONS = 'delete_submissions',
  APPROVE_SUBMISSIONS = 'approve_submissions',
  REJECT_SUBMISSIONS = 'reject_submissions',
  VIEW_REPORTS = 'view_reports',
  EXPORT_REPORTS = 'export_reports',
  CREATE_REPORTS = 'create_reports',
  VIEW_USERS = 'view_users',
  CREATE_USERS = 'create_users',
  EDIT_USERS = 'edit_users',
  DELETE_USERS = 'delete_users',
  MANAGE_PERMISSIONS = 'manage_permissions',
  VIEW_SYSTEM_LOGS = 'view_system_logs',
  MANAGE_SETTINGS = 'manage_settings',
  BACKUP_DATA = 'backup_data',
}

// backend/src/middleware/modulePermission.ts - Acesso por módulo
// requireModuleAccess('japfinance' | 'jappay'), requireJapReceiveAccess
// Consultam module_permissions (canAccess, canAccessJapReceive, etc.)
```

### **2. Backend - Proteção de Rotas**

```typescript
// Rotas de formulários/dashboard: requireRole ou requirePermission
router.get('/dashboard/stats', authenticateToken, requireRole(['admin']), getDashboardStats);
router.post('/forms', authenticateToken, requireRole(['admin']), createForm);
router.post('/submissions/:id/approve', authenticateToken, requirePermission(Permission.APPROVE_SUBMISSIONS), approveSubmission);

// Rotas JAPFinance/JAPReceive: requireModuleAccess ou requireJapReceiveAccess
router.get('/japfinance/requests', authenticateToken, requireModuleAccess('jappay'), listRequests);
router.get('/japreceive/health', authenticateToken, requireJapReceiveAccess, getJapReceiveHealth);
```

### **3. Frontend - Aplicação de Permissões**

```typescript
// Em cada app (Frontend, Dashboard, Submission)
const { user } = useAuth()
const { hasPermission } = usePermissions()

// Proteção de rota
const ProtectedRoute = ({ children, permission }) => {
  if (!hasPermission(permission)) {
    return <AccessDenied />
  }
  return children
}

// Componente condicional
const ApproveButton = () => {
  if (!hasPermission('approve_submissions')) {
    return null
  }
  
  return (
    <button onClick={handleApprove}>
      Aprovar
    </button>
  )
}
```

### **4. Sincronização de Dados**

```typescript
// Hook personalizado para sincronização
const useDataSync = (endpoint, interval = 30000) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const response = await fetch(endpoint)
      const result = await response.json()
      setData(result)
    } catch (error) {
      console.error('Erro ao sincronizar dados:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const intervalId = setInterval(fetchData, interval)
    return () => clearInterval(intervalId)
  }, [endpoint, interval])

  return { data, loading, refetch: fetchData }
}
```

---

## 🎭 **DISTRIBUIÇÃO DE FUNCIONALIDADES**

### **📱 Sistema Admin (Sistema Administrativo)**
**URL:** `http://localhost:3000`  
**Acesso:** Apenas **Administradores**

#### **Funcionalidades:**
- ✅ **Gerenciamento de Formulários**
  - Criar, editar, deletar formulários
  - Publicar/despublicar formulários
  - Configurar campos e validações
- ✅ **Gerenciamento de Usuários**
  - Criar, editar, deletar usuários
  - Atribuir roles e permissões
  - **Permissões por módulo:** Centros de Custo (japfinance), JAPPay, JAPReceive (cobrança) — ativar/desativar por usuário
  - Ativar/desativar contas
- ✅ **Aprovação de Submissões**
  - Visualizar todas as submissões
  - Aprovar/rejeitar submissões
  - Comentar e justificar decisões
- ✅ **Relatórios Completos**
  - Estatísticas detalhadas
  - Exportação de dados
  - Análises avançadas

### **📝 Submission App (App de Submissão)**
**URL:** `http://localhost:5174`  
**Acesso:** **Todos os usuários** (com permissões diferentes)

#### **Funcionalidades por Role:**
- **Admin/Aprovador/Visualizador:**
  - Visualizar formulários disponíveis
  - Preencher e submeter formulários
  - Acompanhar status das submissões
  - Visualizar histórico de submissões
- **Usuário:**
  - Apenas preencher e submeter formulários
  - Acompanhar status das próprias submissões

### **📊 Dashboard App (Plataforma Centralizada)**
**URL:** `http://localhost:5173`  
**Acesso:** **Aprovadores, Visualizadores e Administradores**

#### **Funcionalidades por Role:**
- **Admin:**
  - Acesso total ao dashboard
  - Todas as funcionalidades disponíveis
- **Aprovador:**
  - Aprovar/rejeitar submissões
  - Visualizar relatórios
  - Exportar dados
  - Monitorar atividades
- **Visualizador:**
  - Apenas visualizar relatórios
  - Exportar dados (limitado)
  - Monitorar atividades (somente leitura)

---

## 🎯 **VANTAGENS DA ARQUITETURA**

### **✅ Centralização**
- **Uma única fonte** de verdade (backend)
- **Roles definidas** em um lugar só
- **Consistência** entre todos os apps
- **Manutenção** simplificada

### **✅ Segurança**
- **Autenticação centralizada** no backend
- **Permissões validadas** no servidor
- **Controle granular** de acesso
- **Auditoria** centralizada

### **✅ Manutenibilidade**
- **Mudança de role** afeta todos os apps automaticamente
- **Novos apps** herdam o sistema de permissões
- **Debugging** centralizado
- **Atualizações** coordenadas

### **✅ Escalabilidade**
- **Novos apps** se integram facilmente
- **Novas permissões** adicionadas no backend
- **Performance** otimizada com cache
- **Distribuição** de carga

### **✅ Flexibilidade**
- **Apps independentes** mas integrados
- **Deploy** separado de cada app
- **Tecnologias** diferentes por app
- **Evolução** independente

---

## 📚 **BOAS PRÁTICAS**

### **🔒 Segurança**
1. **Sempre validar** permissões no backend
2. **Nunca confiar** apenas na validação do frontend
3. **Usar HTTPS** em produção
4. **Implementar rate limiting** nas APIs
5. **Logar todas** as ações sensíveis

### **🔄 Sincronização**
1. **Implementar cache** local nos apps
2. **Usar refresh** automático com intervalos
3. **Detectar conflitos** de dados
4. **Implementar retry** para falhas de rede
5. **Notificar usuário** sobre atualizações

### **🎨 UX/UI**
1. **Mostrar loading** durante sincronização
2. **Indicar permissões** insuficientes claramente
3. **Implementar feedback** visual para ações
4. **Usar componentes** consistentes entre apps
5. **Manter estado** da aplicação

### **🔧 Desenvolvimento**
1. **Usar TypeScript** para type safety
2. **Implementar testes** para integração
3. **Documentar APIs** completamente
4. **Versionar APIs** adequadamente
5. **Monitorar performance** e erros

---

**📅 Data de Criação:** 06 de Janeiro de 2025  
**🔄 Última Atualização:** Janeiro de 2026  
**📊 Status:** 🟢 Ativa  

**🎯 Objetivo:** Documentar a integração entre os apps do JAPHub (Auth, Submission, Dashboard, JAPFinance/japfinance-app, Sistema Admin) e o backend único (monolito modular).  

**Atualizações nesta versão:** Inclusão do módulo JAPReceive (Cobrança) no japfinance-app; permissões por módulo (`module_permissions`, `canAccessJapReceive`); correção de exemplos de API (POST para approve/reject em submissions); alinhamento com backend atual (requireJapReceiveAccess, rotas `/api/japreceive`).  

---

*Esta documentação deve ser atualizada sempre que houver mudanças na integração entre aplicações, novos módulos (ex.: novos submódulos no japfinance-app) ou no sistema de roles e permissões.*
