# 📊 **Dashboard App - JAPHub**

**Porta:** `5173`  
**Tecnologia:** Vite + React 18 + TypeScript  
**Propósito:** Dashboard centralizado para aprovadores e visualizadores

---

## 🎯 **Visão Geral**

O **Dashboard App** é uma aplicação dedicada para usuários que precisam de uma visão centralizada das submissões, aprovações e relatórios. É otimizada para gestores, supervisores e administradores que precisam tomar decisões baseadas em dados.

---

## 🚀 **Inicialização**

### **Desenvolvimento**
```bash
cd dashboard-app
npm install
npm run dev
```

### **Produção**
```bash
cd dashboard-app
npm run build
npm run preview
```

**Acesso:** http://localhost:5173

---

## 🎨 **Interface e Funcionalidades**

### **Dashboard Principal**
- **Estatísticas em Tempo Real:** Total de formulários, submissões, pendências
- **Gráficos Interativos:** Visualização de dados com Recharts
- **Filtros Avançados:** Por período, setor, status
- **Cards Informativos:** Métricas-chave em destaque

### **Gestão de Submissões**
- **Lista Unificada:** Todas as submissões em uma única tela
- **Filtros Rápidos:** Por status, formulário, usuário
- **Ações em Lote:** Aprovar/rejeitar múltiplas submissões
- **Busca Inteligente:** Busca por texto em todos os campos

### **Relatórios e Analytics**
- **Relatórios Personalizados:** Configuração de métricas
- **Exportação de Dados:** CSV, Excel, PDF
- **Gráficos Dinâmicos:** Tendências e comparações
- **Agendamento:** Relatórios automáticos por email

---

## 🏗️ **Arquitetura Técnica**

### **Stack Tecnológico**
```typescript
// Dependências principais
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.20.1",
  "react-hook-form": "^7.48.2",
  "axios": "^1.6.2",
  "lucide-react": "^0.294.0",
  "framer-motion": "^10.16.16",
  "recharts": "^2.8.0",
  "date-fns": "^2.30.0"
}
```

### **Estrutura de Pastas**
```
dashboard-app/
├── src/
│   ├── components/          # Componentes reutilizáveis
│   │   ├── charts/         # Gráficos e visualizações
│   │   ├── filters/        # Componentes de filtro
│   │   ├── tables/         # Tabelas de dados
│   │   └── ui/             # Componentes base
│   ├── pages/              # Páginas da aplicação
│   │   ├── Dashboard.tsx   # Dashboard principal
│   │   ├── Submissions.tsx # Gestão de submissões
│   │   ├── Reports.tsx     # Relatórios
│   │   └── Settings.tsx    # Configurações
│   ├── hooks/              # Hooks customizados
│   ├── services/           # Serviços de API
│   ├── types/              # Definições TypeScript
│   └── utils/              # Utilitários
├── public/                 # Arquivos estáticos
└── package.json
```

---

## 📊 **Componentes Principais**

### **Dashboard Principal**
```typescript
interface DashboardProps {
  user: User;
  permissions: Permission[];
}

// Métricas exibidas
interface DashboardMetrics {
  totalForms: number;
  totalSubmissions: number;
  pendingSubmissions: number;
  approvedSubmissions: number;
  rejectedSubmissions: number;
  submissionsToday: number;
  submissionsThisWeek: number;
  submissionsThisMonth: number;
}
```

### **Gráficos e Visualizações**
```typescript
// Componentes de gráfico disponíveis
interface ChartComponents {
  LineChart: React.FC<LineChartProps>;      // Tendências temporais
  BarChart: React.FC<BarChartProps>;        // Comparações
  PieChart: React.FC<PieChartProps>;        // Distribuições
  AreaChart: React.FC<AreaChartProps>;      // Áreas preenchidas
  ScatterChart: React.FC<ScatterChartProps>; // Correlações
}
```

### **Tabelas de Dados**
```typescript
interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  filters?: FilterConfig[];
  pagination?: PaginationConfig;
  sorting?: SortingConfig;
  onRowClick?: (row: T) => void;
  onBulkAction?: (selectedRows: T[], action: string) => void;
}
```

---

## 🔐 **Sistema de Permissões**

### **Roles Suportados**
- **admin:** Acesso total a todas as funcionalidades
- **manager:** Gestão de submissões e relatórios
- **supervisor:** Visualização e aprovação limitada
- **viewer:** Apenas visualização de dados

### **Controle de Acesso**
```typescript
interface Permission {
  resource: string;        // 'submissions', 'reports', 'settings'
  action: string;         // 'read', 'write', 'delete', 'approve'
  condition?: string;     // Condições específicas
}

// Exemplo de verificação
const canApprove = checkPermission(user, 'submissions', 'approve');
const canViewReports = checkPermission(user, 'reports', 'read');
```

---

## 📡 **Integração com API**

### **⚠️ Importante: Padrão de URLs**

Todos os serviços seguem o padrão:
- **`baseURL` sempre termina com `/api`** (ex: `http://localhost:3001/api`)
- **Endpoints NUNCA começam com `/api`** (ex: `/forms`, `/dashboard/stats`)

### **Endpoints Utilizados**
```typescript
// Base URL: http://localhost:3001/api

// Dashboard
GET /dashboard/stats              // Métricas gerais
GET /dashboard/activity           // Atividades recentes
GET /dashboard/submissions        // Submissões do dashboard

// Formulários
GET /forms                        // Lista de formulários
POST /forms                       // Criar formulário
PUT /forms/:id                    // Atualizar formulário
DELETE /forms/:id                 // Excluir formulário

// Submissões
GET /submissions                  // Lista de submissões
POST /submissions                 // Criar submissão
POST /submissions/:id/approve     // Aprovar submissão
POST /submissions/:id/reject      // Rejeitar submissão

// Aprovações
GET /approvals/my-pending         // Aprovações pendentes
GET /approvals/stats              // Estatísticas de aprovações
POST /approvals/configure/:id     // Configurar aprovação

// Setores
GET /sectors                      // Lista de setores
POST /sectors                     // Criar setor
PUT /sectors/:id                  // Atualizar setor
DELETE /sectors/:id               // Excluir setor
```

### **Serviços de API**

Todos os serviços usam a função auxiliar `getApiBaseURL()` para garantir consistência:

```typescript
// Função auxiliar (usada em todos os serviços)
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  if (envURL) {
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  return 'http://localhost:3001/api';
};

// Exemplo: services/dashboardApi.ts
const API_BASE_URL = getApiBaseURL(); // Sempre termina com /api

async getStats(): Promise<DashboardStats> {
  return this.makeRequest<DashboardStats>('/dashboard/stats'); // Sem /api no início
  // URL final: http://localhost:3001/api/dashboard/stats
}

// Exemplo: services/formService.ts
async getForms(): Promise<Form[]> {
  const response = await sharedApiClient.get<Form[]>('/forms'); // Sem /api no início
  // URL final: http://localhost:3001/api/forms
  return response || [];
}
```

### **Variáveis de Ambiente**

```bash
# .env
# ⚠️ IMPORTANTE: Deve terminar com /api
VITE_API_BASE_URL=http://localhost:3001/api
```

**Nota:** Para informações sobre correções e melhorias, consulte o CHANGELOG.md na raiz do projeto.

---

## 🎨 **Interface e UX**

### **Design System**
- **Cores Primárias:** Azul (#3B82F6) para ações principais
- **Cores Secundárias:** Verde (#10B981) para sucesso, Vermelho (#EF4444) para alertas
- **Tipografia:** Inter font family
- **Espaçamento:** Sistema baseado em 4px (4, 8, 12, 16, 24, 32...)

### **Componentes de UI**
```typescript
// Componentes principais
interface UIComponents {
  Button: React.FC<ButtonProps>;           // Botões com variantes
  Card: React.FC<CardProps>;               // Cards informativos
  Table: React.FC<TableProps>;             // Tabelas responsivas
  Modal: React.FC<ModalProps>;             // Modais e diálogos
  Filter: React.FC<FilterProps>;           // Componentes de filtro
  Chart: React.FC<ChartProps>;             // Wrapper para gráficos
  Loading: React.FC<LoadingProps>;         // Estados de carregamento
  Empty: React.FC<EmptyProps>;             // Estados vazios
}
```

### **Responsividade**
- **Mobile First:** Design otimizado para dispositivos móveis
- **Breakpoints:** sm (640px), md (768px), lg (1024px), xl (1280px)
- **Grid System:** CSS Grid e Flexbox para layouts
- **Touch Friendly:** Botões e elementos otimizados para toque

---

## 📊 **Funcionalidades Específicas**

### **Dashboard Inteligente**
- **Widgets Personalizáveis:** Usuário pode reordenar e configurar widgets
- **Filtros Globais:** Aplicação de filtros em todos os widgets
- **Atualização em Tempo Real:** WebSocket para dados ao vivo
- **Exportação Rápida:** Exportar dashboard como PDF/PNG

### **Gestão Avançada de Submissões**
- **Visualização em Kanban:** Submissões organizadas por status
- **Filtros Múltiplos:** Combinação de filtros para busca precisa
- **Histórico de Ações:** Log completo de aprovações/rejeições
- **Comentários Ricos:** Sistema de comentários com formatação

### **Relatórios Personalizados**
- **Builder de Relatórios:** Interface visual para criar relatórios
- **Templates Pré-definidos:** Relatórios padrão para casos comuns
- **Agendamento:** Envio automático de relatórios por email
- **Comparações:** Comparar períodos e métricas

---

## 🔧 **Configuração e Personalização**

### **Variáveis de Ambiente**
```env
# .env
VITE_API_URL=http://localhost:3001/api
VITE_APP_NAME=JAPHub Dashboard
VITE_APP_VERSION=1.0.0
VITE_ENABLE_ANALYTICS=true
VITE_DEFAULT_REFRESH_INTERVAL=30000
```

### **Configurações do Usuário**
```typescript
interface UserPreferences {
  dashboard: {
    widgets: string[];           // Widgets ativos
    layout: 'grid' | 'list';     // Layout preferido
    refreshInterval: number;     // Intervalo de atualização
  };
  filters: {
    defaultDateRange: string;    // Período padrão
    defaultSector: string;       // Setor padrão
    savedFilters: Filter[];      // Filtros salvos
  };
  notifications: {
    email: boolean;              // Notificações por email
    browser: boolean;            // Notificações do navegador
    sound: boolean;              // Som de notificação
  };
}
```

---

## 🚀 **Performance e Otimização**

### **Estratégias de Performance**
- **Lazy Loading:** Carregamento sob demanda de componentes
- **Virtual Scrolling:** Para listas grandes de dados
- **Memoização:** React.memo e useMemo para otimização
- **Code Splitting:** Divisão do código por rotas
- **Caching:** Cache inteligente de dados da API

### **Métricas de Performance**
```typescript
interface PerformanceMetrics {
  firstContentfulPaint: number;    // < 1.5s
  largestContentfulPaint: number;  // < 2.5s
  cumulativeLayoutShift: number;   // < 0.1
  timeToInteractive: number;       // < 3s
  bundleSize: number;              // < 500KB gzipped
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
npm run test

# Testes com coverage
npm run test:coverage

# Testes E2E
npm run test:e2e

# Testes em modo watch
npm run test:watch
```

---

## 📚 **Documentação Adicional**

### **Para Desenvolvedores**
- **[Guia de Contribuição](../contributing/index.md)** - Padrões de código e processo
- **[Guia de Testes](../contributing/testing-guide.md)** - Estratégias de teste
- **[API Reference](../api-reference/index.md)** - Documentação da API

### **Para Usuários**
- **[Guia de Uso](../user-guide/dashboard.md)** - Como usar o dashboard
- **[FAQ](../faq/dashboard.md)** - Perguntas frequentes
- **[Suporte](../support/index.md)** - Contato e suporte

---

**🎯 O Dashboard App é a ferramenta central para gestão e análise de dados no JAPHub, oferecendo uma experiência otimizada para tomada de decisões baseada em dados.**
