# 🖥️ **Sistema Admin - JAPHub**

**Porta:** `3000`  
**Tecnologia:** React 18 + TypeScript + Create React App  
**Propósito:** Administração de usuários, permissões e configurações globais do ecossistema JAPHub

---

## 🎯 **Visão Geral**

O **Sistema Admin** é o painel exclusivo para administradores do JAPHub. Nele centralizamos:

- Governança de usuários (CRUD completo, ativação/desativação e papéis)
- Controle de acesso entre aplicações (`auth-app`, `dashboard-app`, `submission-app`, `japfinance-app`)
- Métricas rápidas do ecossistema (ativos, perfis e status)
- Base para configurações e políticas corporativas

---

## 🚀 **Inicialização**

### **Desenvolvimento**
```bash
cd sistema_admin
npm install
npm run dev
```

### **Produção**
```bash
cd sistema_admin
npm run build
```

**Acesso:** http://localhost:3000

---

## 🎨 **Funcionalidades Principais**

### **Dashboard Administrativo**
- Cards dinâmicos com totais de usuários, ativos, inativos e perfis privilegiados
- Atalhos rápidos para as áreas críticas (Usuários, Permissões, Configurações)
- Atualização manual com indicador de carregamento

### **Gestão de Usuários**
- Listagem com filtros por nome, papel e status
- Modais para criação e edição com validação de campos
- Alteração de senha opcional, com hash aplicado no backend
- Troca de status (ativo/inativo) e exclusão segura

### **Gestão de Permissões**
- Seleção de usuário e exibição detalhada de acessos por aplicação
- Integração direta com as rotas `/api/permissions/*`
- Persistência de permissões via `POST /api/permissions/batch`

### **Configurações**
- Espaço reservado para ajustes globais (branding, políticas, notificações)
- Estrutura pronta para leitura/escrita de `SystemSetting`

---

## 🏗️ **Arquitetura Técnica**

### **Stack Tecnológico**
```json
{
  "react": "^18.2.0",
  "react-router-dom": "^6.20.1",
  "axios": "^1.6.2",
  "react-hook-form": "^7.48.2",
  "react-hot-toast": "^2.4.1",
  "lucide-react": "^0.294.0",
  "@japhub/shared": "workspace:*"
}
```

### **Estrutura de Pastas**
```
sistema_admin/
├── src/
│   ├── components/
│   │   ├── layout/                 # Header, Sidebar
│   │   ├── ui/                     # Botões, cards, loaders
│   │   └── users/                  # Modais e abas de usuários
│   ├── contexts/                   # Auth, Tema e Sidebar
│   ├── pages/                      # Dashboard, Users, Permissions, Settings, Login
│   ├── services/                   # apiClient + helpers de autenticação
│   ├── utils/                      # `apiConfig` e máscaras
│   ├── types/                      # Tipos compartilhados (User, Requests)
│   └── App.tsx                     # Registro das rotas protegidas
├── public/
├── package.json
└── tsconfig.json
```

---

## 🔌 **Integração com o Backend**

- **Listagem de usuários:** `GET /api/users`
- **Criação:** `POST /api/users`
- **Atualização:** `PUT /api/users/:id`
- **Exclusão:** `DELETE /api/users/:id`
- **Permissões:** `GET /api/permissions/user/:id/details` + `POST /api/permissions/batch`
- Base URL normalizada via `src/utils/apiConfig.ts`
- Autenticação por JWT, usando helpers do pacote `@japhub/shared`

---

## 🧩 **Integração com o Auth-App**

- Acesso gateado por `ProtectedRoute` + contexto de autenticação do pacote compartilhado
- Botão “Todos os Apps” redireciona para o app selector (`redirectTo.apps('frontend')`)
- Apenas usuários com role `admin` conseguem navegar nas rotas internas

---

## 📈 **Banco de Dados**

- Back-end utiliza Prisma + PostgreSQL (`users`, `appAccess`, `formPermissions`)
- Rotas atualizadas para leitura/escrita real (`backend/src/routes/users.ts`)
- Senhas armazenadas com bcrypt (hash aplicado em `hashPassword`)

---

## 🛣️ **Roadmap Próximo**

1. **Configurações Globais:** Persistir dados em `SystemSetting`
2. **Auditoria:** Exibir logs (ActivityLog) por usuário
3. **Perfis Customizados:** Presets de permissões reutilizáveis
4. **Filtros Avançados:** Ordenação e paginação em `/users`
5. **Testes Automatizados:** Cobertura com React Testing Library

---

## ✅ **Checklist Rápido**

- [x] Rotas protegidas por JWT
- [x] CRUD de usuários integrado ao banco
- [x] Gestão de permissões integrada
- [x] Sidebar simplificada para administração
- [x] Documentação atualizada (`README`, `docs/architecture/plano-aplicacoes.md`)
- [ ] Módulo de configurações persistentes
- [ ] Logs/Auditoria visíveis no frontend
  settings?: FieldSettings;
}
```

### **Lógica Condicional**
```typescript
interface ConditionalRule {
  fieldId: string;        // Campo que controla a visibilidade
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains';
  value: string | string[];
  action: 'show' | 'hide';
}

// Exemplo de uso
const conditionalField: FormField = {
  id: 'cpf',
  type: 'cpf',
  label: 'CPF',
  conditional: {
    fieldId: 'tipo_pessoa',
    operator: 'equals',
    value: 'fisica',
    action: 'show'
  }
};
```

---

## 🔐 **Sistema de Autenticação**

### **Autenticação Google (OAuth)**
```typescript
// AuthContext
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
}

// Hook de autenticação
const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
};
```

### **Proteção de Rotas**
```typescript
// Componente de rota protegida
interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string | string[];
  fallback?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
  fallback = <Navigate to="/login" />
}) => {
  const { isAuthenticated, user, isLoading } = useAuth();
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (!isAuthenticated) {
    return fallback;
  }
  
  if (requiredRole && !hasRole(user, requiredRole)) {
    return <AccessDenied />;
  }
  
  return <>{children}</>;
};
```

---

## 📊 **Gestão de Dados**

### **Hooks Customizados**
```typescript
// Hook para formulários
const useForms = () => {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fetchForms = async (params?: FormFilters) => {
    setLoading(true);
    try {
      const data = await formService.getForms(params);
      setForms(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const createForm = async (formData: CreateFormData) => {
    const newForm = await formService.createForm(formData);
    setForms(prev => [newForm, ...prev]);
    return newForm;
  };
  
  const updateForm = async (id: string, formData: UpdateFormData) => {
    const updatedForm = await formService.updateForm(id, formData);
    setForms(prev => prev.map(f => f.id === id ? updatedForm : f));
    return updatedForm;
  };
  
  const deleteForm = async (id: string) => {
    await formService.deleteForm(id);
    setForms(prev => prev.filter(f => f.id !== id));
  };
  
  return {
    forms,
    loading,
    error,
    fetchForms,
    createForm,
    updateForm,
    deleteForm
  };
};
```

### **Serviços de API**
```typescript
// FormService
export const formService = {
  getForms: (params?: FormFilters) => 
    api.get('/forms', { params }),
  
  getForm: (id: string) => 
    api.get(`/forms/${id}`),
  
  createForm: (data: CreateFormData) => 
    api.post('/forms', data),
  
  updateForm: (id: string, data: UpdateFormData) => 
    api.put(`/forms/${id}`, data),
  
  deleteForm: (id: string) => 
    api.delete(`/forms/${id}`),
  
  publishForm: (id: string) => 
    api.post(`/forms/${id}/publish`),
  
  unpublishForm: (id: string) => 
    api.post(`/forms/${id}/unpublish`),
  
  duplicateForm: (id: string) => 
    api.post(`/forms/${id}/duplicate`),
  
  getFormStats: (id: string) => 
    api.get(`/forms/${id}/stats`)
};
```

---

## 🎨 **Interface e UX**

### **Design System**
- **Cores Primárias:** Azul (#3B82F6) para ações principais
- **Cores Secundárias:** Verde (#10B981) para sucesso, Vermelho (#EF4444) para alertas
- **Tipografia:** Inter font family
- **Espaçamento:** Sistema baseado em 4px
- **Componentes:** Biblioteca consistente de componentes

### **Componentes de UI**
```typescript
// Componentes principais
interface UIComponents {
  Button: React.FC<ButtonProps>;           // Botões com variantes
  Card: React.FC<CardProps>;               // Cards informativos
  Table: React.FC<TableProps>;             // Tabelas com AG-Grid
  Modal: React.FC<ModalProps>;             // Modais e diálogos
  Form: React.FC<FormProps>;               // Formulários
  Input: React.FC<InputProps>;             // Campos de entrada
  Select: React.FC<SelectProps>;           // Seletores
  DatePicker: React.FC<DatePickerProps>;   // Seletor de data
  FileUpload: React.FC<FileUploadProps>;   // Upload de arquivos
  Loading: React.FC<LoadingProps>;         // Estados de loading
  ErrorBoundary: React.FC<ErrorBoundaryProps>; // Tratamento de erros
}
```

### **Responsividade**
- **Breakpoints:** sm (640px), md (768px), lg (1024px), xl (1280px)
- **Grid System:** CSS Grid e Flexbox
- **Mobile Optimization:** Interface adaptada para dispositivos móveis
- **Touch Support:** Suporte a gestos de toque

---

## 📈 **Dashboard e Analytics**

### **Métricas do Dashboard**
```typescript
interface DashboardStats {
  totalForms: number;
  totalSubmissions: number;
  pendingSubmissions: number;
  approvedSubmissions: number;
  totalUsers: number;
  recentActivity: ActivityItem[];
}

interface ActivityItem {
  id: string;
  type: 'submission' | 'approval' | 'form' | 'user';
  message: string;
  timestamp: string;
  userId?: string;
  userName?: string;
  formId?: string;
  formTitle?: string;
}

// Métricas calculadas dinamicamente:
interface CalculatedMetrics {
  approvalRate: number;           // Taxa de aprovação calculada
  pendingStatus: string;          // Status das pendências
  trendIndicators: {
    forms: 'up' | 'down' | 'neutral';
    submissions: 'up' | 'down' | 'neutral';
    users: 'up' | 'down' | 'neutral';
  };
}
```

### **Funcionalidades Avançadas do Dashboard**

#### **Sistema de Avisos Inteligente**
```typescript
interface Alert {
  id: string;
  type: 'warning' | 'info' | 'error';
  title: string;
  message: string;
  action: string;
  actionRoute: string;
  icon: LucideIcon;
  color: 'yellow' | 'red' | 'blue';
}

// Avisos gerados automaticamente baseados em dados:
const generateAlerts = (stats: DashboardStats) => {
  const alerts = [];
  
  // Aviso para muitas pendências
  if (stats.pendingSubmissions > 5) {
    alerts.push({
      id: 'pending-alert',
      type: 'warning',
      title: 'Muitas submissões pendentes',
      message: `${stats.pendingSubmissions} submissões aguardando aprovação`,
      action: 'Revisar pendências',
      actionRoute: '/submissions?status=pending',
      icon: AlertCircle,
      color: 'yellow'
    });
  }
  
  // Aviso para baixa taxa de aprovação
  const approvalRate = stats.totalSubmissions > 0 ? 
    Math.round((stats.approvedSubmissions / stats.totalSubmissions) * 100) : 0;
  
  if (approvalRate < 60 && stats.totalSubmissions > 0) {
    alerts.push({
      id: 'approval-alert',
      type: 'warning',
      title: 'Taxa de aprovação baixa',
      message: `Apenas ${approvalRate}% das submissões foram aprovadas`,
      action: 'Ver relatório',
      actionRoute: '/submissions',
      icon: TrendingUp,
      color: 'red'
    });
  }
  
  return alerts;
};
```

#### **Auto-Refresh e Estados de Loading**
```typescript
// Auto-refresh a cada 30 segundos
useEffect(() => {
  const loadDashboardData = async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      
      const dashboardData = await dashboardService.getDashboardData();
      setStats(dashboardData.stats);
      setRecentActivity(dashboardData.recentActivity);
      setLastUpdated(new Date());
    } catch (error) {
      setError('Erro ao carregar dados do dashboard. Tente novamente.');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      } else {
        setIsRefreshing(false);
      }
    }
  };

  // Carregar dados iniciais
  loadDashboardData();

  // Auto-refresh a cada 30 segundos
  const refreshInterval = setInterval(() => {
    loadDashboardData(false);
  }, 30000);

  return () => clearInterval(refreshInterval);
}, []);
```

#### **Animações de Números**
```typescript
// Hook para animar números com easing suave
const useAnimatedNumber = (targetValue: number, duration: number = 1000) => {
  const [currentValue, setCurrentValue] = useState(0);
  const animationRef = useRef<number>();

  useEffect(() => {
    if (targetValue === currentValue) return;

    const startValue = currentValue;
    const difference = targetValue - startValue;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function (ease-out)
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const newValue = Math.round(startValue + (difference * easeOut));
      
      setCurrentValue(newValue);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setCurrentValue(targetValue);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [targetValue, duration]);

  return { currentValue };
};

// Componente para número animado
const AnimatedNumber: React.FC<{ value: number; duration?: number }> = ({ 
  value, 
  duration = 1000 
}) => {
  const { currentValue } = useAnimatedNumber(value, duration);
  return <span>{currentValue.toLocaleString('pt-BR')}</span>;
};
```

#### **Skeleton Loading**
```typescript
// Componentes de skeleton para melhor UX
const SkeletonCard = () => (
  <div className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 bg-gray-200 rounded-lg"></div>
      <div className="flex flex-col gap-2 flex-1">
        <div className="h-3 bg-gray-200 rounded w-20"></div>
        <div className="h-6 bg-gray-200 rounded w-12"></div>
      </div>
    </div>
    <div className="mt-3">
      <div className="h-3 bg-gray-200 rounded w-24"></div>
    </div>
  </div>
);
```

### **Gráficos e Visualizações**
```typescript
// Componentes de gráfico (planejados para futuras versões)
interface ChartComponents {
  LineChart: React.FC<LineChartProps>;      // Tendências temporais
  BarChart: React.FC<BarChartProps>;        // Comparações
  PieChart: React.FC<PieChartProps>;        // Distribuições
  AreaChart: React.FC<AreaChartProps>;      // Áreas preenchidas
  DoughnutChart: React.FC<DoughnutChartProps>; // Gráfico de rosca
}
```

---

## 🔧 **Configuração e Personalização**

### **Variáveis de Ambiente**
```env
# .env
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_APP_NAME=JAPHub Admin
REACT_APP_APP_VERSION=1.0.0
REACT_APP_ENABLE_ANALYTICS=true
REACT_APP_ENABLE_DEBUG=false
REACT_APP_GOOGLE_CLIENT_ID=your-google-client-id
```

### **Configurações do Sistema**
```typescript
interface SystemConfig {
  appearance: {
    theme: 'light' | 'dark' | 'auto';
    primaryColor: string;
    sidebarCollapsed: boolean;
  };
  behavior: {
    autoSave: boolean;
    autoSaveInterval: number;
    showNotifications: boolean;
    enableKeyboardShortcuts: boolean;
  };
  security: {
    sessionTimeout: number;
    requireTwoFactor: boolean;
    passwordPolicy: PasswordPolicy;
  };
}
```

---

## 🧪 **Testes**

### **Estrutura de Testes**
```typescript
// Testes unitários
src/components/__tests__/
src/hooks/__tests__/
src/utils/__tests__/

// Testes de integração
src/pages/__tests__/

// Testes E2E
cypress/e2e/
```

### **Comandos de Teste**
```bash
# Testes unitários
npm test

# Testes com coverage
npm run test:coverage

# Testes E2E
npm run test:e2e

# Testes de acessibilidade
npm run test:a11y
```

---

## 📚 **Documentação Adicional**

### **Para Desenvolvedores**
- **[Guia de Contribuição](../contributing/index.md)** - Padrões de código e processo
- **[Guia de Testes](../contributing/testing-guide.md)** - Estratégias de teste
- **[API Reference](../api-reference/index.md)** - Documentação da API

### **Para Usuários**
- **[Guia de Uso](../user-guide/admin.md)** - Como usar o painel administrativo
- **[FAQ](../faq/admin.md)** - Perguntas frequentes
- **[Suporte](../support/index.md)** - Contato e suporte

---

**🎯 O Frontend Principal é o coração do JAPHub, oferecendo todas as ferramentas necessárias para administração, criação e gerenciamento completo do sistema.**
