export type FormFieldType = 
  | 'text' 
  | 'email' 
  | 'number' 
  | 'date' 
  | 'time'
  | 'datetime'
  | 'select' 
  | 'textarea' 
  | 'file' 
  | 'signature' 
  | 'table' 
  | 'checkbox' 
  | 'radio' 
  | 'rating' 
  | 'url' 
  | 'phone' 
  | 'cep' 
  | 'cpf' 
  | 'cnpj'
  | 'geolocation'
  | 'address'
  | 'hidden'
  | 'repeater'
  | 'header'
  | 'display_image';

/** Aparência do cabeçalho de seção (campo type header) */
export type FormHeaderStyle = 'minimal' | 'accent' | 'card';

export interface RepeaterSubField {
  id: string;
  type: 'text' | 'number' | 'email' | 'select' | 'date';
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  width?: string;
}

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  name?: string;
  placeholder?: string;
  required: boolean;
  helpText?: string;
  options?: string[];
  validation?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    message?: string;
  };
  properties?: {
    rows?: number;
    columns?: number;
    multiple?: boolean;
    accept?: string;
    maxSize?: number;
    /** Texto auxiliar / subtítulo (ex.: cabeçalho de seção) */
    helpText?: string;
    hidden?: boolean;
    readOnly?: boolean;
    className?: string;
    /** Exibir como campo de pesquisa com dropdown (padrão: true para opções, exceto Sim/Não) */
    useSearchDropdown?: boolean;
    // Time/DateTime specific
    includeTime?: boolean;
    timeFormat?: '12' | '24';
    minDate?: string;
    maxDate?: string;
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
    /** URL da imagem de orientação (type display_image) */
    imageUrl?: string;
    imageFileId?: string;
    imageAlt?: string;
  };
  conditionalLogic?: {
    fieldId: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'not_contains';
    value: string;
  };
  conditional?: {
    field?: string;
    operator?: string;
    value?: string;
    rules?: Array<{
      id: string;
      field: string;
      operator: string;
      value: string;
    }>;
    logic?: 'AND' | 'OR';
    actions?: Array<{
      type: 'show' | 'hide' | 'set_value' | 'clear_value';
      targetField: string;
      value?: string;
    }>;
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
      submitButtonText: string;
      successMessage: string;
      successPageTitle?: string;
      successPageDescription?: string;
      showProgressBar?: boolean;
      redirectUrl?: string;
      sidebarDescription?: string;
      pinnedInSidebar?: boolean;
    };
  };
  isPublished: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  sector?: {
    id: string;
    name: string;
    color: string;
    icon: string;
  };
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
  reviewNotes?: string;
  submittedAt?: string;
  reviewedAt?: string;
  isNew?: boolean;
  isTableInsert?: boolean;
  approvalHistory?: Array<{
    step: number;
    approverId: string;
    approverName?: string;
    action: 'approved' | 'rejected';
    comment?: string;
    timestamp: string;
  }>;
  createdAt: string;
  updatedAt: string;
  form?: {
    id: string;
    title: string;
    description?: string;
  };
  submitter?: {
    id: string;
    name: string;
    email: string;
  };
}
