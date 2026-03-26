import { z } from 'zod';

// Schema para validação de campos de formulário
export const FieldSchema = z.object({
  id: z.string().min(1, 'ID do campo é obrigatório'),
  type: z.enum([
    'text', 'email', 'number', 'radio', 'select', 'checkbox',
    'textarea', 'date', 'time', 'datetime', 'file', 'signature',
    'table', 'rating', 'url', 'phone', 'cep', 'cpf', 'cnpj',
    'geolocation', 'address', 'hidden', 'repeater', 'header', 'display_image'
  ], {
    errorMap: () => ({ message: 'Tipo de campo inválido' })
  }),
  label: z.string().min(1, 'Label é obrigatório').max(100, 'Label muito longo'),
  name: z.string().optional(),
  placeholder: z.string().optional(),
  required: z.boolean().optional().default(false),
  validation: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
    message: z.string().optional()
  }).optional(),
  options: z.array(z.string()).optional(),
  properties: z.object({
    rows: z.number().min(1).max(20).optional(),
    columns: z.number().min(1).max(10).optional(),
    multiple: z.boolean().optional(),
    accept: z.string().optional(),
    maxSize: z.number().optional(),
    helpText: z.string().max(200).optional(),
    hidden: z.boolean().optional(),
    readOnly: z.boolean().optional(),
    className: z.string().max(100).optional(),
    // Propriedades para datetime/time
    includeTime: z.boolean().optional(),
    timeFormat: z.enum(['12', '24']).optional(),
    minDate: z.string().optional(),
    maxDate: z.string().optional(),
    // Propriedades para geolocation
    autoCapture: z.boolean().optional(),
    allowManualInput: z.boolean().optional(),
    // Propriedades para signature
    signatureWidth: z.number().optional(),
    signatureHeight: z.number().optional(),
    // Repeater
    subFields: z.array(z.object({
      id: z.string(),
      type: z.enum(['text', 'number', 'email', 'select', 'date']),
      label: z.string(),
      placeholder: z.string().optional(),
      required: z.boolean().optional(),
      options: z.array(z.string()).optional(),
      width: z.string().optional()
    })).optional(),
    minRows: z.number().optional(),
    maxRows: z.number().optional(),
    // Auto-increment
    autoIncrement: z.boolean().optional(),
    autoIncrementStartFrom: z.number().optional(),
    // Cabeçalho de seção (type header)
    headerStyle: z.enum(['minimal', 'accent', 'card']).optional(),
    // Imagem estática de orientação (type display_image)
    imageUrl: z.string().max(2000).optional(),
    imageAlt: z.string().max(500).optional(),
    imageFileId: z.string().uuid().optional()
  }).optional(),
  conditionalLogic: z.object({
    fieldId: z.string(),
    operator: z.string(),
    value: z.string()
  }).optional(),
  conditional: z.object({
    field: z.string().optional(),
    operator: z.string().optional(),
    value: z.string().optional(),
    rules: z.array(z.object({
      id: z.string(),
      field: z.string(),
      operator: z.string(),
      value: z.string()
    })).optional(),
    logic: z.enum(['AND', 'OR']).optional(),
    actions: z.array(z.object({
      type: z.enum(['show', 'hide', 'set_value', 'clear_value']),
      targetField: z.string(),
      value: z.string().optional()
    })).optional()
  }).optional(),
  defaultValue: z.string().optional()
});

// Schema para validação de configurações do formulário
export const FormSettingsSchema = z.object({
  allowMultipleSubmissions: z.boolean().optional().default(true),
  requireAuthentication: z.boolean().optional().default(false),
  showProgressBar: z.boolean().optional().default(false),
  submitButtonText: z.string().optional().default('Enviar'),
  successMessage: z.string().optional().default('Formulário enviado com sucesso!'),
  redirectUrl: z.string().url().optional()
});

// Schema para validação do schema do formulário
export const FormSchemaValidation = z.object({
  fields: z.array(FieldSchema).min(1, 'Formulário deve ter pelo menos 1 campo'),
  settings: FormSettingsSchema.optional().default({})
});

// Schema para validação de criação de formulário
export const CreateFormSchema = z.object({
  title: z.string().min(3, 'Título deve ter pelo menos 3 caracteres').max(100, 'Título muito longo'),
  description: z.string().max(500, 'Descrição muito longa').optional(),
  formSchema: FormSchemaValidation
});

// Schema para validação de atualização de formulário
export const UpdateFormSchema = z.object({
  title: z.string().min(3, 'Título deve ter pelo menos 3 caracteres').max(100, 'Título muito longo').optional(),
  description: z.string().max(500, 'Descrição muito longa').optional(),
  formSchema: FormSchemaValidation.optional(),
  isPublished: z.boolean().optional(),
  isActive: z.boolean().optional()
});

// Schema para validação de submissão
export const SubmissionDataSchema = z.record(z.any()); // Objeto com chaves dinâmicas

export const CreateSubmissionSchema = z.object({
  formId: z.string().min(1, 'ID do formulário é obrigatório'),
  submissionData: SubmissionDataSchema
});

// Schema para validação de atualização de submissão
export const UpdateSubmissionSchema = z.object({
  submissionData: SubmissionDataSchema.optional(),
  status: z.enum(['pending', 'approved', 'rejected', 'draft']).optional(),
  isApproved: z.boolean().optional(),
  comments: z.string().max(500, 'Comentário muito longo').optional()
});

// Schema para validação de aprovação/rejeição
export const ApproveSubmissionSchema = z.object({
  comments: z.string().max(500, 'Comentário muito longo').optional(),
  approverId: z.string().min(1, 'approverId inválido').optional()
});

export const RejectSubmissionSchema = z.object({
  comments: z.string().max(500, 'Comentário muito longo').optional(),
  approverId: z.string().min(1, 'approverId inválido').optional()
});

// Schema para validação de usuário
export const CreateUserSchema = z.object({
  email: z.string().email('E-mail inválido'),
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100, 'Nome muito longo'),
  role: z.enum(['admin', 'manager', 'user']).optional().default('user'),
  department: z.string().max(50, 'Departamento muito longo').optional(),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres')
});

export const UpdateUserSchema = z.object({
  email: z.string().email('E-mail inválido').optional(),
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100, 'Nome muito longo').optional(),
  role: z.enum(['admin', 'manager', 'user']).optional(),
  department: z.string().max(50, 'Departamento muito longo').optional(),
  isActive: z.boolean().optional()
});

// Schema para validação de login
export const LoginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'Senha é obrigatória')
});

// Tipos TypeScript derivados dos schemas
export type Field = z.infer<typeof FieldSchema>;
export type FormSettings = z.infer<typeof FormSettingsSchema>;
export type FormSchema = z.infer<typeof FormSchemaValidation>;
export type CreateForm = z.infer<typeof CreateFormSchema>;
export type UpdateForm = z.infer<typeof UpdateFormSchema>;
export type SubmissionData = z.infer<typeof SubmissionDataSchema>;
export type CreateSubmission = z.infer<typeof CreateSubmissionSchema>;
export type UpdateSubmission = z.infer<typeof UpdateSubmissionSchema>;
export type ApproveSubmission = z.infer<typeof ApproveSubmissionSchema>;
export type RejectSubmission = z.infer<typeof RejectSubmissionSchema>;
export type CreateUser = z.infer<typeof CreateUserSchema>;
export type UpdateUser = z.infer<typeof UpdateUserSchema>;
export type Login = z.infer<typeof LoginSchema>;
