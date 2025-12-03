# 📝 **Submission App - JAPHub**

**Porta:** `5174`  
**Tecnologia:** Vite + React 18 + TypeScript  
**Propósito:** Aplicação dedicada para submissão de formulários pelos usuários finais

---

## 🎯 **Visão Geral**

O **Submission App** é uma aplicação focada na experiência do usuário final, permitindo que pessoas preencham e submetam formulários de forma intuitiva e eficiente. É otimizada para dispositivos móveis e oferece uma interface limpa e direta.

---

## 🚀 **Inicialização**

### **Desenvolvimento**
```bash
cd submission-app
npm install
npm run dev
```

### **Produção**
```bash
cd submission-app
npm run build
npm run preview
```

**Acesso:** http://localhost:5174

---

## 🎨 **Interface e Funcionalidades**

### **Lista de Formulários**
- **Cards Visuais:** Formulários apresentados em cards atrativos
- **Filtros Simples:** Por setor, categoria, data
- **Busca Rápida:** Busca por título e descrição
- **Status Visual:** Indicadores claros de formulários ativos

### **Formulário de Submissão**
- **Interface Limpa:** Design focado no preenchimento
- **Validação em Tempo Real:** Feedback instantâneo
- **Salvamento Automático:** Rascunhos salvos automaticamente
- **Progress Bar:** Indicador de progresso do preenchimento

### **Confirmação e Feedback**
- **Tela de Sucesso:** Confirmação visual clara
- **Código de Rastreamento:** Para acompanhamento
- **Opções Adicionais:** Imprimir, compartilhar, novo formulário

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
  "framer-motion": "^10.16.16"
}
```

### **Estrutura de Pastas**
```
submission-app/
├── src/
│   ├── components/          # Componentes reutilizáveis
│   │   ├── forms/          # Componentes de formulário
│   │   │   ├── FormRenderer.tsx    # Renderizador de formulários
│   │   │   ├── FieldComponents.tsx # Componentes de campo
│   │   │   └── Validation.tsx      # Validação de campos
│   │   ├── layout/         # Layout e navegação
│   │   └── ui/             # Componentes base
│   ├── pages/              # Páginas da aplicação
│   │   ├── Home.tsx        # Lista de formulários
│   │   ├── Form.tsx        # Página de submissão
│   │   ├── Success.tsx     # Confirmação de envio
│   │   └── NotFound.tsx    # Página 404
│   ├── hooks/              # Hooks customizados
│   ├── services/           # Serviços de API
│   ├── types/              # Definições TypeScript
│   └── utils/              # Utilitários
├── public/                 # Arquivos estáticos
└── package.json
```

---

## 📝 **Componentes Principais**

### **FormRenderer**
```typescript
interface FormRendererProps {
  formSchema: FormSchema;
  onSubmit: (data: SubmissionData) => void;
  onSaveDraft?: (data: SubmissionData) => void;
  initialData?: SubmissionData;
  readonly?: boolean;
}

// Renderiza formulários dinamicamente baseado no schema
const FormRenderer: React.FC<FormRendererProps> = ({
  formSchema,
  onSubmit,
  onSaveDraft,
  initialData,
  readonly = false
}) => {
  // Implementação do renderizador
};
```

### **FieldComponents**
```typescript
// Componentes de campo disponíveis
interface FieldComponents {
  TextField: React.FC<TextFieldProps>;
  EmailField: React.FC<EmailFieldProps>;
  NumberField: React.FC<NumberFieldProps>;
  DateField: React.FC<DateFieldProps>;
  SelectField: React.FC<SelectFieldProps>;
  RadioField: React.FC<RadioFieldProps>;
  CheckboxField: React.FC<CheckboxFieldProps>;
  TextareaField: React.FC<TextareaFieldProps>;
  FileField: React.FC<FileFieldProps>;
  SignatureField: React.FC<SignatureFieldProps>;
  RatingField: React.FC<RatingFieldProps>;
  PhoneField: React.FC<PhoneFieldProps>;
  CEPField: React.FC<CEPFieldProps>;
  CPFField: React.FC<CPFFieldProps>;
  CNPJField: React.FC<CNPJFieldProps>;
  URLField: React.FC<URLFieldProps>;
  TableField: React.FC<TableFieldProps>;
}
```

### **Validação de Campos**
```typescript
interface ValidationRules {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  email?: boolean;
  phone?: boolean;
  cpf?: boolean;
  cnpj?: boolean;
  cep?: boolean;
  url?: boolean;
}

interface FieldValidation {
  fieldId: string;
  rules: ValidationRules;
  message?: string;
}
```

---

## 📡 **Integração com API**

### **Endpoints Utilizados**
```typescript
// Formulários públicos
GET /api/public/forms              // Lista formulários públicos
GET /api/public/forms/:id          // Obter formulário específico

// Submissões públicas
POST /api/public/submissions       // Criar submissão
GET /api/public/submissions/:id    // Obter submissão (se permitido)

// Autenticação (opcional)
POST /api/auth/google/verify       // Login Google
POST /api/auth/refresh             // Renovar token
```

### **Serviços de API**
```typescript
// services/publicService.ts
export const publicService = {
  // Formulários
  getForms: (params?: FormFilters) => 
    api.get('/public/forms', { params }),
  getForm: (id: string) => 
    api.get(`/public/forms/${id}`),
  
  // Submissões
  submitForm: (data: SubmissionData) => 
    api.post('/public/submissions', data),
  getSubmission: (id: string) => 
    api.get(`/public/submissions/${id}`),
  
  // Validação
  validateSubmission: (formId: string, data: SubmissionData) => 
    api.post('/public/submissions/validate', { formId, data })
};
```

---

## 🎨 **Interface e UX**

### **Design System**
- **Cores Primárias:** Azul (#3B82F6) para ações principais
- **Cores de Status:** Verde (#10B981) para sucesso, Vermelho (#EF4444) para erro
- **Tipografia:** Inter font family, legível e acessível
- **Espaçamento:** Sistema baseado em 4px para consistência

### **Componentes de UI**
```typescript
// Componentes principais
interface UIComponents {
  Button: React.FC<ButtonProps>;           // Botões com variantes
  Card: React.FC<CardProps>;               // Cards de formulário
  Input: React.FC<InputProps>;             // Campos de entrada
  Select: React.FC<SelectProps>;           // Seletores
  Modal: React.FC<ModalProps>;             // Modais e diálogos
  Progress: React.FC<ProgressProps>;       // Barra de progresso
  Loading: React.FC<LoadingProps>;         // Estados de carregamento
  Success: React.FC<SuccessProps>;         // Confirmação de sucesso
}
```

### **Responsividade**
- **Mobile First:** Design otimizado para dispositivos móveis
- **Breakpoints:** sm (640px), md (768px), lg (1024px)
- **Touch Friendly:** Botões e campos otimizados para toque
- **Orientação:** Suporte a portrait e landscape

---

## 📱 **Experiência Mobile**

### **Otimizações Mobile**
- **Touch Gestures:** Swipe para navegar entre campos
- **Keyboard Optimization:** Teclados específicos por tipo de campo
- **Auto-zoom Prevention:** Evita zoom automático em inputs
- **Fast Tap:** Reduz delay de toque para melhor responsividade

### **Funcionalidades Mobile**
```typescript
interface MobileFeatures {
  camera: {
    capturePhoto: boolean;        // Captura de fotos
    scanBarcode: boolean;         // Escaneamento de códigos
    scanDocument: boolean;        // Escaneamento de documentos
  };
  location: {
    getCurrentLocation: boolean;  // Localização atual
    selectLocation: boolean;      // Seleção de localização
  };
  device: {
    vibration: boolean;           // Feedback tátil
    sound: boolean;              // Sons de feedback
    haptic: boolean;             // Feedback háptico
  };
}
```

---

## 💾 **Sistema de Rascunhos**

### **Salvamento Automático**
```typescript
interface DraftSystem {
  autoSave: {
    enabled: boolean;            // Auto-save ativo
    interval: number;            // Intervalo em segundos
    maxDrafts: number;           // Máximo de rascunhos
  };
  storage: {
    type: 'localStorage' | 'sessionStorage' | 'indexedDB';
    encryption: boolean;         // Criptografia dos dados
  };
}

// Hook para gerenciar rascunhos
const useDraft = (formId: string, interval = 30000) => {
  const [draft, setDraft] = useState<SubmissionData | null>(null);
  const [isDraftSaved, setIsDraftSaved] = useState(false);
  
  // Implementação do auto-save
  useEffect(() => {
    const timer = setInterval(() => {
      if (draft) {
        saveDraft(formId, draft);
        setIsDraftSaved(true);
      }
    }, interval);
    
    return () => clearInterval(timer);
  }, [draft, formId, interval]);
  
  return { draft, setDraft, isDraftSaved };
};
```

### **Recuperação de Rascunhos**
```typescript
// Componente para recuperar rascunhos
const DraftRecovery: React.FC<DraftRecoveryProps> = ({
  formId,
  onRecover,
  onDiscard
}) => {
  const [draft, setDraft] = useState<SubmissionData | null>(null);
  
  useEffect(() => {
    const savedDraft = getDraft(formId);
    if (savedDraft) {
      setDraft(savedDraft);
    }
  }, [formId]);
  
  if (!draft) return null;
  
  return (
    <div className="draft-recovery">
      <p>Encontramos um rascunho não salvo. Deseja recuperar?</p>
      <div className="draft-info">
        <span>Salvo em: {formatDate(draft.savedAt)}</span>
        <span>Progresso: {calculateProgress(draft)}%</span>
      </div>
      <div className="actions">
        <Button onClick={() => onRecover(draft)}>Recuperar</Button>
        <Button variant="outline" onClick={() => onDiscard()}>
          Descartar
        </Button>
      </div>
    </div>
  );
};
```

---

## 🔍 **Validação e Feedback**

### **Validação em Tempo Real**
```typescript
interface ValidationState {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

interface ValidationError {
  fieldId: string;
  message: string;
  type: 'required' | 'format' | 'length' | 'range' | 'pattern';
}

// Hook para validação
const useValidation = (schema: FormSchema) => {
  const [validationState, setValidationState] = useState<ValidationState>({
    isValid: false,
    errors: [],
    warnings: []
  });
  
  const validateField = (fieldId: string, value: any) => {
    const field = schema.fields.find(f => f.id === fieldId);
    if (!field) return;
    
    const errors = validateFieldValue(field, value);
    setValidationState(prev => ({
      ...prev,
      errors: [...prev.errors.filter(e => e.fieldId !== fieldId), ...errors]
    }));
  };
  
  return { validationState, validateField };
};
```

### **Feedback Visual**
```typescript
// Componente de feedback
const FieldFeedback: React.FC<FieldFeedbackProps> = ({
  fieldId,
  errors,
  warnings,
  isValid
}) => {
  if (!errors.length && !warnings.length && isValid) {
    return (
      <div className="field-feedback success">
        <CheckCircle className="w-4 h-4" />
        <span>Campo válido</span>
      </div>
    );
  }
  
  return (
    <div className="field-feedback">
      {errors.map(error => (
        <div key={error.fieldId} className="error">
          <AlertCircle className="w-4 h-4" />
          <span>{error.message}</span>
        </div>
      ))}
      {warnings.map(warning => (
        <div key={warning.fieldId} className="warning">
          <AlertTriangle className="w-4 h-4" />
          <span>{warning.message}</span>
        </div>
      ))}
    </div>
  );
};
```

---

## 📊 **Analytics e Métricas**

### **Eventos Rastreados**
```typescript
interface AnalyticsEvents {
  form_viewed: {
    formId: string;
    timestamp: Date;
    userAgent: string;
  };
  field_interacted: {
    formId: string;
    fieldId: string;
    fieldType: string;
    timestamp: Date;
  };
  form_started: {
    formId: string;
    timestamp: Date;
  };
  form_completed: {
    formId: string;
    completionTime: number;
    timestamp: Date;
  };
  form_abandoned: {
    formId: string;
    lastFieldId: string;
    progress: number;
    timestamp: Date;
  };
}
```

### **Métricas de Performance**
```typescript
interface PerformanceMetrics {
  formLoadTime: number;        // Tempo de carregamento do formulário
  fieldInteractionTime: number; // Tempo médio de interação por campo
  completionRate: number;      // Taxa de conclusão
  abandonmentRate: number;     // Taxa de abandono
  averageCompletionTime: number; // Tempo médio de conclusão
}
```

---

## 🔧 **Configuração e Personalização**

### **Variáveis de Ambiente**
```env
# .env
VITE_API_URL=http://localhost:3001/api
VITE_APP_NAME=JAPHub Submission
VITE_APP_VERSION=1.0.0
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_DRAFTS=true
VITE_DRAFT_AUTO_SAVE_INTERVAL=30000
VITE_MAX_FILE_SIZE=10485760
```

### **Configurações do Formulário**
```typescript
interface FormConfig {
  appearance: {
    theme: 'light' | 'dark' | 'auto';
    primaryColor: string;
    fontFamily: string;
    showProgressBar: boolean;
  };
  behavior: {
    autoSave: boolean;
    validateOnBlur: boolean;
    showFieldHints: boolean;
    allowFileUpload: boolean;
  };
  accessibility: {
    highContrast: boolean;
    screenReader: boolean;
    keyboardNavigation: boolean;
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
npm run test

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
- **[Guia de Uso](../user-guide/submission.md)** - Como usar o app de submissão
- **[FAQ](../faq/submission.md)** - Perguntas frequentes
- **[Suporte](../support/index.md)** - Contato e suporte

---

**🎯 O Submission App é a porta de entrada para usuários finais no JAPHub, oferecendo uma experiência otimizada e intuitiva para preenchimento e submissão de formulários.**
