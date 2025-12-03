// Constantes da aplicação

export const APP_CONFIG = {
  name: 'JAPHub',
  version: '1.0.0',
  description: 'Sistema de Formulários JAPHub',
  author: 'JAPHub Team',
  supportEmail: 'suporte@japura.com.br'
}

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

export const API_CONFIG = {
  baseURL: getApiBaseURL(),
  timeout: 10000,
  retryAttempts: 3
}

export const GOOGLE_CONFIG = {
  clientId: '',
  redirectUri: 'http://localhost:3000/auth/callback',
  scope: 'openid email profile',
  allowedDomains: ['japura.com.br']
}

export const FORM_FIELD_TYPES = {
  TEXT: 'text',
  EMAIL: 'email',
  NUMBER: 'number',
  DATE: 'date',
  SELECT: 'select',
  TEXTAREA: 'textarea',
  FILE: 'file',
  SIGNATURE: 'signature',
  TABLE: 'table',
  CHECKBOX: 'checkbox',
  RADIO: 'radio',
  RATING: 'rating',
  URL: 'url',
  PHONE: 'phone',
  CEP: 'cep',
  CPF: 'cpf',
  CNPJ: 'cnpj'
} as const

export const SUBMISSION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
} as const

export const USER_ROLES = {
  ADMIN: 'admin',
  APPROVER: 'approver',
  VIEWER: 'viewer',
  USER: 'user'
} as const

export const VALIDATION_MESSAGES = {
  REQUIRED: 'Este campo é obrigatório',
  INVALID_EMAIL: 'Email inválido',
  INVALID_PHONE: 'Telefone inválido',
  INVALID_CPF: 'CPF inválido',
  INVALID_CNPJ: 'CNPJ inválido',
  INVALID_CEP: 'CEP inválido',
  INVALID_URL: 'URL inválida',
  MIN_LENGTH: 'Deve ter pelo menos {min} caracteres',
  MAX_LENGTH: 'Deve ter no máximo {max} caracteres',
  INVALID_NUMBER: 'Deve ser um número válido',
  INVALID_DATE: 'Data inválida',
  FUTURE_DATE: 'Data deve ser futura',
  PAST_DATE: 'Data deve ser passada'
} as const

export const FILE_CONFIG = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx', '.xls', '.xlsx']
}

export const PAGINATION_CONFIG = {
  defaultPageSize: 10,
  pageSizeOptions: [10, 25, 50, 100],
  maxVisiblePages: 5
}

export const ANIMATION_CONFIG = {
  duration: 300,
  easing: 'ease-in-out'
}

export const TOAST_CONFIG = {
  duration: 4000,
  position: 'top-right' as const,
  maxToasts: 5
}

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  FORM: '/form',
  SUCCESS: '/success',
  LOADING: '/loading'
} as const

export const STORAGE_KEYS = {
  TOKEN: 'japhub_token',
  REFRESH_TOKEN: 'japhub_refresh_token',
  USER: 'japhub_user',
  THEME: 'japhub_theme',
  LANGUAGE: 'japhub_language'
} as const

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500
} as const

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Erro de conexão. Verifique sua internet.',
  SERVER_ERROR: 'Erro interno do servidor. Tente novamente.',
  UNAUTHORIZED: 'Sessão expirada. Faça login novamente.',
  FORBIDDEN: 'Você não tem permissão para esta ação.',
  NOT_FOUND: 'Recurso não encontrado.',
  VALIDATION_ERROR: 'Dados inválidos. Verifique os campos.',
  UNKNOWN_ERROR: 'Erro desconhecido. Tente novamente.'
} as const

export const SUCCESS_MESSAGES = {
  FORM_SUBMITTED: 'Formulário enviado com sucesso!',
  LOGIN_SUCCESS: 'Login realizado com sucesso!',
  LOGOUT_SUCCESS: 'Logout realizado com sucesso!',
  DATA_SAVED: 'Dados salvos com sucesso!',
  DATA_UPDATED: 'Dados atualizados com sucesso!',
  DATA_DELETED: 'Dados excluídos com sucesso!'
} as const

export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536
} as const

export const Z_INDEX = {
  DROPDOWN: 1000,
  STICKY: 1020,
  FIXED: 1030,
  MODAL_BACKDROP: 1040,
  MODAL: 1050,
  POPOVER: 1060,
  TOOLTIP: 1070,
  TOAST: 1080
} as const
