export type FormFieldType = 
  | 'text' 
  | 'email' 
  | 'number' 
  | 'date' 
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
  | 'cnpj';

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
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
    hidden?: boolean;
    readOnly?: boolean;
    className?: string;
  };
  conditionalLogic?: {
    fieldId: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'not_contains';
    value: string;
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
      redirectUrl?: string;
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
  status: 'pending' | 'approved' | 'rejected';
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  comments?: string;
  createdAt: string;
  updatedAt: string;
  form: {
    id: string;
    title: string;
    description?: string;
  };
  submitter: {
    id: string;
    name: string;
    email: string;
  };
}
