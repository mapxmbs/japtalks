# 🔗 **INTEGRAÇÃO ENTRE APPS JAPHUB**

**Data de Criação:** 06 de Janeiro de 2025  
**Última Atualização:** 20 de Outubro de 2025  
**Versão:** 2.0  
**Status:** 🟢 Ativa  
**Ambiente:** Desenvolvimento  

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

### **📊 Arquitetura dos 4 Apps - OUTUBRO 2025**

```
┌────────────────────────────────────────────────────────────────────────┐
│                      JAPHub - Sistema Integrado                        │
│                         (Modelo JotForm)                               │
├──────────────┬──────────────┬──────────────┬──────────────────────────┤
│  Auth App    │  Submission  │  Dashboard   │  Frontend                │
│  (Core)      │  (JAPForm)   │  (Interno)   │  (Admin Sistema)         │
├──────────────┼──────────────┼──────────────┼──────────────────────────┤
│  • Login     │  • Preencher │  • Criar     │  • Gerenciar             │
│    único     │    forms     │    forms     │    usuários              │
│  • Seletor   │  • Listar    │  • Gerenciar │  • Gerenciar             │
│    módulos   │    forms     │    forms     │    permissões            │
│  • Controle  │  • Visualizar│  • Aprovar   │  • Dashboard             │
│    acesso    │    submissões│    submissões│    geral                 │
│  • Redirecio │  • Submeter  │  • Visualizar│  • Configurações         │
│    namento   │    dados     │    tabelas   │    sistema               │
└──────────────┴──────────────┴──────────────┴──────────────────────────┘
                                    │
                          ┌─────────▼─────────┐
                          │  Backend Central  │
                          │  (Fonte Única)    │
                          │                   │
                          │  • Usuários       │
                          │  • Roles          │
                          │  • Formulários    │
                          │  • Submissões     │
                          │  • Setores        │
                          │  • Permissões     │
                          │  • Dashboard      │
                          └───────────────────┘
```

### **🎯 Princípios da Integração**

1. **🔒 Centralização:** Backend é a única fonte de verdade
2. **🚫 Isolamento:** Apps nunca se comunicam diretamente
3. **🔄 Sincronização:** Dados sempre atualizados via APIs
4. **🛡️ Segurança:** Autenticação e autorização centralizadas
5. **📈 Escalabilidade:** Novos apps se integram facilmente

---

## 🔐 **SISTEMA DE ROLES E PERMISSÕES**

### **👥 Definição de Roles**

| Role | Descrição | Apps com Acesso | Permissões Principais |
|------|-----------|-----------------|----------------------|
| **👨‍💼 Admin** | Administrador do sistema | Todos os 4 apps | Acesso total |
| **✅ Aprovador** | Pode aprovar workflows | Auth + JAPForm + JAPForm Interno | Aprovar + Visualizar |
| **👁️ Visualizador** | Pode ver relatórios | Auth + JAPForm + JAPForm Interno | Apenas visualizar |
| **✍️ Usuário** | Usuário final | Auth + JAPForm | Apenas submeter |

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
    DA->>BE: PUT /api/submissions/:id/approve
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

### **1. Backend - Definição de Roles**

```typescript
// backend/src/middleware/auth.ts
export enum Permission {
  // Formulários
  VIEW_FORMS = 'view_forms',
  CREATE_FORMS = 'create_forms',
  EDIT_FORMS = 'edit_forms',
  DELETE_FORMS = 'delete_forms',
  PUBLISH_FORMS = 'publish_forms',
  
  // Submissões
  VIEW_SUBMISSIONS = 'view_submissions',
  EDIT_SUBMISSIONS = 'edit_submissions',
  DELETE_SUBMISSIONS = 'delete_submissions',
  APPROVE_SUBMISSIONS = 'approve_submissions',
  REJECT_SUBMISSIONS = 'reject_submissions',
  
  // Relatórios
  VIEW_REPORTS = 'view_reports',
  EXPORT_REPORTS = 'export_reports',
  CREATE_REPORTS = 'create_reports',
  
  // Usuários
  VIEW_USERS = 'view_users',
  CREATE_USERS = 'create_users',
  EDIT_USERS = 'edit_users',
  DELETE_USERS = 'delete_users',
  MANAGE_PERMISSIONS = 'manage_permissions',
  
  // Sistema
  MANAGE_SETTINGS = 'manage_settings',
  BACKUP_DATA = 'backup_data',
}

// Mapeamento de roles para permissões
const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  admin: Object.values(Permission),
  approver: [
    Permission.VIEW_FORMS,
    Permission.VIEW_SUBMISSIONS,
    Permission.EDIT_SUBMISSIONS,
    Permission.APPROVE_SUBMISSIONS,
    Permission.REJECT_SUBMISSIONS,
    Permission.VIEW_REPORTS,
    Permission.EXPORT_REPORTS,
  ],
  viewer: [
    Permission.VIEW_FORMS,
    Permission.VIEW_SUBMISSIONS,
    Permission.VIEW_REPORTS,
    Permission.EXPORT_REPORTS,
  ],
  user: []
};
```

### **2. Backend - Proteção de Rotas**

```typescript
// Exemplos de proteção de rotas
router.get('/dashboard/stats', 
  authenticateToken, 
  requireRole(['admin', 'approver', 'viewer']), 
  getDashboardStats
);

router.post('/forms', 
  authenticateToken, 
  requireRole(['admin']), 
  createForm
);

router.put('/submissions/:id/approve', 
  authenticateToken, 
  requireRole(['admin', 'approver']), 
  approveSubmission
);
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

### **📱 Frontend Principal (Sistema Administrativo)**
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
**👨‍💻 Criado por:** Assistente de Desenvolvimento  
**🔄 Última Atualização:** 06 de Janeiro de 2025 - 18:45  
**📊 Status:** 🟢 Ativa  

**🎯 Objetivo:** Documentar completamente a integração entre os 3 apps do JAPHub  
**🚀 Próximo Marco:** Implementação da refatoração do Dashboard App  

---

*Esta documentação deve ser atualizada sempre que houver mudanças na integração entre aplicações ou no sistema de roles e permissões.*
