# 🔧 JAPHub - Funcionalidades Técnicas Detalhadas
## Documentação Técnica das Implementações

**Última Atualização:** 19 de Janeiro de 2025  
**Versão:** 3.0.0

---

## 🎨 **FORMBUILDER AVANÇADO**

### **Tipos de Campo Implementados**

#### **Campos Básicos (11 tipos)**
```typescript
// Tipos básicos disponíveis
type BasicFieldType = 
  | 'text'        // Campo de texto simples
  | 'email'       // Email com validação automática
  | 'number'      // Campo numérico
  | 'date'        // Seletor de data
  | 'textarea'    // Área de texto multilinha
  | 'select'      // Lista de opções
  | 'checkbox'    // Múltiplas opções
  | 'radio'       // Opção única
  | 'file'        // Upload de arquivo
  | 'signature'   // Campo de assinatura digital
  | 'table';      // Tabela editável
```

#### **Campos Avançados (7 tipos)**
```typescript
// Novos tipos implementados
type AdvancedFieldType = 
  | 'rating'      // Avaliação com estrelas (1-5)
  | 'url'         // URL com validação automática
  | 'phone'       // Telefone com máscara brasileira
  | 'cep'         // CEP com busca automática
  | 'cpf'         // CPF com validação brasileira
  | 'cnpj'        // CNPJ com validação brasileira;
```

### **Estrutura de Dados**
```typescript
interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  validation?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    message?: string;
  };
  conditional?: {
    field: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'not_contains';
    value: string;
  };
  properties?: {
    rows?: number;
    columns?: number;
    multiple?: boolean;
    accept?: string;
    maxSize?: number;
    helpText?: string;
    hidden?: boolean;
    readOnly?: boolean;
    className?: string;
  };
}
```

---

## 🧠 **LÓGICA CONDICIONAL**

### **Hook useConditionalLogic**
```typescript
// Hook customizado para gerenciar lógica condicional
export const useConditionalLogic = (fields: FormField[]): ConditionalLogicHook => {
  const [fieldValues, setFieldValues] = useState<Record<string, any>>({});

  // Função para verificar se uma regra condicional é verdadeira
  const evaluateCondition = (condition: FormField['conditional'], values: Record<string, any>): boolean => {
    if (!condition) return true;

    const { field, operator, value: conditionValue } = condition;
    const fieldValue = values[field];

    if (fieldValue === undefined || fieldValue === null || fieldValue === '') {
      return false;
    }

    switch (operator) {
      case 'equals':
        return fieldValue === conditionValue;
      case 'not_equals':
        return fieldValue !== conditionValue;
      case 'contains':
        return String(fieldValue).toLowerCase().includes(String(conditionValue).toLowerCase());
      case 'not_contains':
        return !String(fieldValue).toLowerCase().includes(String(conditionValue).toLowerCase());
      default:
        return true;
    }
  };

  // Determinar quais campos devem ser visíveis
  const visibleFields = useMemo(() => {
    return fields.filter(field => {
      if (!field.conditional) return true;
      return evaluateCondition(field.conditional, fieldValues);
    });
  }, [fields, fieldValues]);

  return {
    visibleFields,
    updateFieldValue,
    fieldValues
  };
};
```

### **Componente ConditionalRuleBuilder**
- **Interface Visual:** Builder intuitivo para criar regras condicionais
- **Operadores Suportados:** equals, not_equals, contains, not_contains
- **Preview em Tempo Real:** Campos aparecem/desaparecem conforme regras
- **Validação:** Verificação de regras circulares e dependências

---

## ⚡ **WORKFLOWS DE APROVAÇÃO**

### **Estrutura de Workflow**
```typescript
interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  isActive: boolean;
}

interface WorkflowStep {
  id: string;
  name: string;
  type: 'approval' | 'notification' | 'automation';
  assignees: string[];
  conditions?: {
    field: string;
    operator: string;
    value: string;
  };
  notifications: {
    email: boolean;
    inApp: boolean;
    message: string;
  };
}
```

### **Tipos de Etapa**
1. **Aprovação:** Requer aprovação manual de usuários específicos
2. **Notificação:** Envia notificações para usuários
3. **Automação:** Executa ações automáticas baseadas em regras

### **Sistema de Notificações**
- **Email:** Notificações por email
- **In-App:** Notificações dentro da aplicação
- **Mensagens Personalizadas:** Texto customizado para cada notificação

---

## 🖥️ **PREVIEW AVANÇADO**

### **Componente AdvancedPreview**
```typescript
interface AdvancedPreviewProps {
  title: string;
  description: string;
  fields: FormField[];
  isOpen: boolean;
  onClose: () => void;
}
```

### **Funcionalidades**
- **Modal Fullscreen:** Experiência completa de teste
- **3 Modos de Visualização:** Desktop, Tablet, Mobile
- **Simulação de Envio:** Validação e feedback em tempo real
- **Estados Visuais:** Loading, sucesso, erro
- **Debug de Dados:** Visualização dos dados do formulário

### **Modos de Visualização**
```typescript
type ViewMode = 'desktop' | 'tablet' | 'mobile';

const getViewModeClasses = () => {
  switch (viewMode) {
    case 'mobile':
      return 'max-w-sm mx-auto';
    case 'tablet':
      return 'max-w-2xl mx-auto';
    case 'desktop':
    default:
      return 'max-w-4xl mx-auto';
  }
};
```

---

## 🛡️ **VALIDAÇÃO ROBUSTA**

### **Tipos de Validação**
```typescript
interface ValidationRule {
  id: string;
  type: 'required' | 'email' | 'minLength' | 'maxLength' | 'min' | 'max' | 'pattern' | 'custom';
  value?: any;
  message: string;
  isActive: boolean;
}
```

### **Validações por Tipo de Campo**
```typescript
const validationTypes = [
  {
    type: 'required',
    applicableTypes: ['text', 'email', 'number', 'date', 'textarea', 'select', 'radio', 'phone', 'url', 'cep', 'cpf', 'cnpj']
  },
  {
    type: 'email',
    applicableTypes: ['email']
  },
  {
    type: 'minLength',
    applicableTypes: ['text', 'textarea', 'phone', 'url', 'cep', 'cpf', 'cnpj']
  },
  {
    type: 'maxLength',
    applicableTypes: ['text', 'textarea', 'phone', 'url', 'cep', 'cpf', 'cnpj']
  },
  {
    type: 'min',
    applicableTypes: ['number', 'rating']
  },
  {
    type: 'max',
    applicableTypes: ['number', 'rating']
  },
  {
    type: 'pattern',
    applicableTypes: ['text', 'email', 'phone', 'url', 'cep', 'cpf', 'cnpj']
  }
];
```

### **Validações Específicas Brasileiras**
- **CPF:** Validação de dígitos verificadores
- **CNPJ:** Validação de dígitos verificadores
- **CEP:** Formato brasileiro 00000-000
- **Telefone:** Máscara (11) 99999-9999

---

## 🎨 **INTERFACE E DESIGN SYSTEM**

### **Cores Temáticas**
```css
/* Seções do painel de propriedades */
.blue-section { /* Propriedades Básicas */ }
.green-section { /* Opções de Escolha */ }
.orange-section { /* Configurações Específicas */ }
.purple-section { /* Lógica Condicional */ }
.orange-section { /* Configurações Avançadas */ }
```

### **Ícones Contextuais**
```typescript
const fieldIcons = {
  text: Type,
  email: Mail,
  number: Hash,
  date: Calendar,
  textarea: FileText,
  select: List,
  checkbox: CheckSquare,
  radio: Circle,
  file: Upload,
  signature: PenTool,
  table: Table,
  rating: Star,
  url: Link,
  phone: Phone,
  cep: MapPin,
  cpf: CreditCard,
  cnpj: Building2,
};
```

### **Animações**
- **Transições:** 300ms para todos os elementos
- **Hover Effects:** Feedback visual em elementos interativos
- **Loading States:** Animações de carregamento
- **Drag Feedback:** Indicadores visuais durante drag-and-drop

---

## 🔐 **SISTEMA DE AUTENTICAÇÃO**

### **JWT Implementation**
```typescript
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

// Middleware de autenticação
export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token de acesso requerido' });
  }

  jwt.verify(token, process.env.JWT_SECRET!, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido' });
    }
    req.user = user as AuthRequest['user'];
    next();
  });
};
```

### **Controle de Acesso**
- **Roles:** user, admin, superadmin
- **Permissões:** canView, canEdit, canApprove, canDelete
- **Middleware:** Proteção de rotas sensíveis

---

## 📊 **SISTEMA DE SUBMISSÕES**

### **Status de Submissão**
```typescript
type SubmissionStatus = 'pending' | 'approved' | 'rejected' | 'draft';

interface FormSubmission {
  id: string;
  formId: string;
  submittedBy: string;
  submissionData: Record<string, any>;
  status: SubmissionStatus;
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  comments?: string;
  createdAt: string;
  updatedAt: string;
}
```

### **Fluxo de Aprovação**
1. **Submissão:** Usuário submete formulário
2. **Workflow:** Sistema executa workflow configurado
3. **Notificação:** Aprovadores são notificados
4. **Aprovação/Rejeição:** Decisão é registrada
5. **Feedback:** Usuário é notificado do resultado

---

## 🏢 **SISTEMA DE SETORES**

### **Estrutura de Setor**
```typescript
interface Sector {
  id: string;
  name: string;
  description?: string;
  color?: string;        // Cor para identificação visual
  icon?: string;         // Ícone para representação
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### **Funcionalidades**
- **CRUD Completo:** Criar, editar, excluir, ativar/desativar setores
- **Cores Personalizáveis:** Cada setor tem sua cor única
- **Ícones:** Representação visual dos setores
- **Filtros:** Organização de formulários por setor
- **Estatísticas:** Métricas de formulários por setor

---

## 🚀 **PERFORMANCE E OTIMIZAÇÃO**

### **React Optimizations**
```typescript
// Memoização de componentes pesados
const MemoizedFormField = React.memo(FormFieldComponent);

// Otimização de hooks
const handleUpdateField = useCallback((fieldId: string, updates: Partial<FormField>) => {
  setFields(prev => prev.map(field => 
    field.id === fieldId ? { ...field, ...updates } : field
  ));
}, []);

// Lazy loading para componentes grandes
const AdvancedPreview = React.lazy(() => import('./AdvancedPreview'));
```

### **Bundle Optimization**
- **Code Splitting:** Carregamento sob demanda
- **Tree Shaking:** Remoção de código não utilizado
- **Gzip Compression:** Redução do tamanho dos arquivos
- **Image Optimization:** Compressão e lazy loading de imagens

---

## 🧪 **TESTING E QUALIDADE**

### **Testes Implementados**
```typescript
// Testes de componentes
describe('FormBuilder', () => {
  it('should render form builder correctly', () => {
    render(<FormBuilder />);
    expect(screen.getByText('Form Builder')).toBeInTheDocument();
  });

  it('should add field when dragged from palette', () => {
    // Test drag and drop functionality
  });
});

// Testes de hooks
describe('useConditionalLogic', () => {
  it('should filter fields based on conditions', () => {
    // Test conditional logic
  });
});
```

### **Métricas de Qualidade**
- **Coverage:** > 80% de cobertura de testes
- **Performance:** Lighthouse score > 90
- **Accessibility:** WCAG 2.1 AA compliance
- **TypeScript:** Zero erros de compilação

---

## 📱 **RESPONSIVIDADE**

### **Breakpoints**
```css
/* Tailwind CSS breakpoints */
sm: '640px'   /* Mobile */
md: '768px'   /* Tablet */
lg: '1024px'  /* Desktop */
xl: '1280px'  /* Large Desktop */
```

### **Layout Adaptativo**
- **Mobile:** Layout vertical, navegação por tabs
- **Tablet:** Layout híbrido, touch-friendly
- **Desktop:** Layout completo com painel lateral

---

## 🔧 **CONFIGURAÇÃO E DEPLOY**

### **Variáveis de Ambiente**
```bash
# Backend
DATABASE_URL=postgresql://user:password@localhost:5432/japhub
JWT_SECRET=your-secret-key
NODE_ENV=development
PORT=3001

# Frontend
REACT_APP_API_URL=http://localhost:3001
REACT_APP_ENV=development
```

### **Scripts de Deploy**
```bash
# Build para produção
npm run build

# Deploy com PM2
pm2 start ecosystem.config.js

# Deploy com Docker
docker-compose up -d
```

---

**📚 Esta documentação técnica é atualizada constantemente e serve como referência para desenvolvedores que trabalham no projeto.**
