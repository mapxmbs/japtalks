export type FormFieldType = 'text' | 'email' | 'number' | 'date' | 'time' | 'datetime' | 'select' | 'textarea' | 'file' | 'signature' | 'table' | 'checkbox' | 'radio' | 'rating' | 'url' | 'phone' | 'cep' | 'cpf' | 'cnpj' | 'geolocation' | 'address' | 'repeater' | 'header' | 'display_image';

export interface RepeaterSubField {
  id: string;
  type: 'text' | 'number' | 'email' | 'select' | 'date';
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  width?: string;
}

export type MaskType = 'cpf' | 'cnpj' | 'cep' | 'phone' | 'date' | 'time' | 'currency' | 'none';

/** Aparência do cabeçalho de seção (campo type header) */
export type FormHeaderStyle = 'minimal' | 'accent' | 'card';

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  name?: string; // Nome único do campo (usado para popular campos via URL e passar dados entre formulários)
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
  // Suporte a lógica condicional (retrocompatível)
  conditional?: {
    // Estrutura antiga (single rule) - ainda suportada
    field?: string;
    operator?: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty' | 'starts_with' | 'ends_with';
    value?: string;
    // Nova estrutura (multiple rules)
    rules?: Array<{
      id: string;
      field: string;
      operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty' | 'starts_with' | 'ends_with';
      value: string;
    }>;
    logic?: 'AND' | 'OR'; // Como combinar as regras (default: AND)
    // Ações a serem executadas quando as condições são atendidas
    actions?: Array<{
      type: 'show' | 'hide' | 'set_value' | 'clear_value';
      targetField: string;
      value?: string; // Para ações de set_value
    }>;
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
    defaultValue?: string;
    mask?: MaskType;
    width?: string; // Largura do campo (33%, 50%, 100%)
    // Number specific
    step?: number;
    prefix?: string;
    suffix?: string;
    numberFormat?: 'decimal' | 'integer' | 'currency';
    // Date specific
    minDate?: string;
    maxDate?: string;
    disableWeekends?: boolean;
    disabledDates?: string[];
    // Time/DateTime specific
    includeTime?: boolean;
    timeFormat?: '12' | '24';
    // Select/Radio/Checkbox specific
    allowOther?: boolean;
    sortAlphabetically?: boolean;
    minSelections?: number;
    maxSelections?: number;
    /** Exibir como campo de pesquisa com dropdown em vez de lista estática (padrão: true, exceto Sim/Não) */
    useSearchDropdown?: boolean;
    // Geolocation specific
    autoCapture?: boolean;
    allowManualInput?: boolean;
    // Signature specific
    signatureWidth?: number;
    signatureHeight?: number;
    // Repeater specific
    subFields?: RepeaterSubField[];
    minRows?: number;
    maxRows?: number;
    // Auto-increment
    autoIncrement?: boolean;
    autoIncrementStartFrom?: number;
    /** Aparência do cabeçalho de seção (apenas type header) */
    headerStyle?: FormHeaderStyle;
    /** URL da imagem de orientação (apenas type display_image) — https, http ou caminho absoluto /... */
    imageUrl?: string;
    /** ID do arquivo no JAPHub após upload (preferido em relação à URL manual) */
    imageFileId?: string;
    /** Texto alternativo da imagem (acessibilidade) */
    imageAlt?: string;
  };
}

export interface Form {
  id: string;
  title: string;
  description?: string;
  formSchema: {
    fields: FormField[];
    settings: {
      allowMultipleSubmissions: boolean;
      requireAuthentication: boolean;
      showProgressBar: boolean;
      submitButtonText: string;
      successMessage: string;
      redirectUrl?: string;
      successPageTitle?: string;
      successPageDescription?: string;
      stateIds?: string[];
    };
  };
  isPublished: boolean;
  isActive: boolean;
  createdBy: string;
  sectorId?: string;
  createdAt: string;
  updatedAt: string;
  approvalWorkflow?: {
    requiresApproval: boolean;
    approvers: string[];
    approvalType: 'single' | 'multiple' | 'sequential';
    allowSelfApproval: boolean;
    notifyApprovers: boolean;
    notifySubmitter: boolean;
    approvalTimeoutHours?: number;
    approverMessage?: string;
  };
  stats?: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    unread: number;
    todaySubmissions: number;
    requiresApproval?: boolean;
  };
}

export interface FormCreateRequest {
  title: string;
  description?: string;
  formSchema: Form['formSchema'];
  sectorId?: string;
}

export interface FormUpdateRequest {
  title?: string;
  description?: string;
  formSchema?: Form['formSchema'];
  isPublished?: boolean;
  isActive?: boolean;
  sectorId?: string;
}

export interface ApprovalHistoryEntry {
  userId: string;
  userName: string;
  action: 'approved' | 'rejected';
  comments?: string;
  timestamp: string;
  stepOrder?: number;
}

export interface FormSubmission {
  id: string;
  formId: string;
  submittedBy: string;
  submissionData: Record<string, any>;
  status: 'pending' | 'approved' | 'rejected' | 'draft';
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  comments?: string;
  approvalHistory?: ApprovalHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  isTableInsert?: boolean;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNotes?: string;
  isNew?: boolean;
  submitter?: {
    id?: string;
    name: string;
    email: string;
  };
  approver?: {
    id?: string;
    name: string;
    email: string;
  };
  rejector?: {
    id?: string;
    name: string;
    email: string;
  };
  form?: {
    id: string;
    title: string;
    description?: string;
    formSchema?: {
      fields?: FormField[];
      settings?: any;
    };
    approvalWorkflow?: {
      requiresApproval: boolean;
      approvers: string[];
      approvalType: 'single' | 'multiple' | 'sequential';
      allowSelfApproval: boolean;
      notifyApprovers: boolean;
      notifySubmitter: boolean;
      approvalTimeoutHours?: number;
      approverMessage?: string;
      minimumApprovals?: number;
    };
  };
}

export interface SubmissionComment {
  id: string;
  submissionId: string;
  userId: string;
  text: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface FormSubmissionCreateRequest {
  formId: string;
  submissionData: Record<string, any>;
}

export interface FormSubmissionUpdateRequest {
  submissionData?: Record<string, any>;
  status?: string;
  isApproved?: boolean;
  comments?: string;
}

export interface FilterOptions {
  search: string;
  status: 'all' | 'published' | 'draft';
  dateRange: {
    start: string;
    end: string;
  };
  creator: string;
  sector: string;
  sortBy: 'title' | 'createdAt' | 'updatedAt' | 'submissions';
  sortOrder: 'asc' | 'desc';
  savedFilter?: string;
}
