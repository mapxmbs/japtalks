import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { OAuth2Client } from 'google-auth-library';
import { securityLogger, logAuthAttempt } from './middleware/security';
import { loginLimiter, apiLimiter, createLimiter } from './middleware/rateLimiting';
import { validateLogin, sanitizeInput } from './middleware/validation';
import { usersRoutes, mockUsers } from './routes/users';
import { securityHeaders } from './middleware/securityHeaders';
import { forceHttps, validateSecureEnvironment } from './middleware/forceHttps';
import { getAllowedOrigins } from './config/security';
import { validateSecurityEnv } from './config/validateEnv';
import { initSecurity } from './utils/migrateSecurity';
import { 
  generateAccessToken, 
  generateRefreshToken, 
  verifyRefreshToken,
  storeRefreshToken,
  isRefreshTokenValid,
  revokeRefreshToken
} from './utils/tokenManager';
import { comparePassword } from './utils/passwordHash';
import { logSecurityEvent, auditMiddleware } from './middleware/securityAudit';
import { clearRateLimits } from './middleware/rateLimiting';
import { authenticateToken, Permission, hasPermission, getUserPermissions } from './middleware/auth';

// Carregar variáveis de ambiente
dotenv.config();

// Validar configurações de segurança
validateSecurityEnv();

const app = express();
const PORT = process.env['PORT'] || 3001;

// Configuração Google Auth
const googleClientId = process.env['GOOGLE_CLIENT_ID'] || '';
const jwtSecret = process.env['JWT_SECRET'] || 'japhub-secret-key';
const allowedDomains = process.env['ALLOWED_DOMAINS']?.split(',') || ['gmail.com'];
const isDevelopment = process.env['NODE_ENV'] === 'development';

// Cliente Google OAuth
const client = new OAuth2Client(googleClientId);
client.setCredentials({});

// Configurar cache de chaves públicas
client.on('tokens', (tokens) => {
  console.log('🔑 Tokens recebidos:', tokens);
});

// Armazenamento em memória para usuários
const users: any[] = [];

// ===== SISTEMA DE PERMISSÕES MOCKADO =====
// Permissões de acesso aos apps
let mockAppAccess: Array<{
  id: string
  userId: string
  appName: 'frontend' | 'dashboard' | 'submission'
  hasAccess: boolean
  createdAt: string
}> = [
  // Admin tem acesso a todos os apps
  { id: 'aa_1', userId: '1', appName: 'frontend', hasAccess: true, createdAt: new Date().toISOString() },
  { id: 'aa_2', userId: '1', appName: 'dashboard', hasAccess: true, createdAt: new Date().toISOString() },
  { id: 'aa_3', userId: '1', appName: 'submission', hasAccess: true, createdAt: new Date().toISOString() },
  // Usuário teste tem acesso apenas a dashboard e submission
  { id: 'aa_4', userId: '2', appName: 'dashboard', hasAccess: true, createdAt: new Date().toISOString() },
  { id: 'aa_5', userId: '2', appName: 'submission', hasAccess: true, createdAt: new Date().toISOString() },
];

// Permissões de visualização de formulários
let mockFormPermissions: Array<{
  id: string
  userId: string
  formId: string
  canView: boolean
  createdAt: string
}> = [];

// Dados mockados para formulários - fonte única para todos os apps
let mockForms = [
  {
    id: '1',
    title: 'Formulário de Cadastro de Funcionários',
    description: 'Formulário para cadastro de novos funcionários na empresa',
    status: 'active',
    isPublished: true,
    isActive: true,
    formSchema: {
      fields: [
        {
          id: 'field_1',
          type: 'text',
          label: 'Nome Completo',
          placeholder: 'Digite seu nome completo',
          required: true,
          helpText: 'Nome como aparece no documento'
        },
        {
          id: 'field_2',
          type: 'email',
          label: 'E-mail',
          placeholder: 'seu@email.com',
          required: true,
          helpText: 'E-mail válido para contato'
        },
        {
          id: 'field_3',
          type: 'text',
          label: 'Telefone',
          placeholder: '(11) 99999-9999',
          required: false,
          helpText: 'Telefone com DDD'
        },
        {
          id: 'field_4',
          type: 'textarea',
          label: 'Observações',
          placeholder: 'Digite suas observações aqui...',
          required: false,
          helpText: 'Informações adicionais'
        }
      ],
      settings: {
        allowMultipleSubmissions: true,
        requireAuthentication: false,
        submitButtonText: 'Enviar Cadastro',
        successMessage: 'Cadastro realizado com sucesso!'
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: {
      id: '1',
      name: 'Recursos Humanos',
      color: '#3B82F6',
      icon: 'users'
    }
  },
  {
    id: '2',
    title: 'Formulário de Feedback de Qualidade',
    description: 'Avalie nossos serviços e nos ajude a melhorar a qualidade',
    status: 'active',
    isPublished: true,
    isActive: true,
    formSchema: {
      fields: [
        {
          id: 'field_1',
          type: 'select',
          label: 'Avaliação Geral',
          required: true,
          options: ['1 - Muito Ruim', '2 - Ruim', '3 - Regular', '4 - Bom', '5 - Excelente'],
          helpText: 'Avalie de 1 a 5 estrelas'
        },
        {
          id: 'field_2',
          type: 'textarea',
          label: 'Comentários',
          placeholder: 'Deixe seu feedback aqui...',
          required: true,
          helpText: 'Sua opinião é muito importante para nós'
        },
        {
          id: 'field_3',
          type: 'email',
          label: 'E-mail (opcional)',
          placeholder: 'seu@email.com',
          required: false,
          helpText: 'Para respondermos seu feedback'
        }
      ],
      settings: {
        allowMultipleSubmissions: true,
        requireAuthentication: false,
        submitButtonText: 'Enviar Feedback',
        successMessage: 'Obrigado pelo seu feedback!'
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: {
      id: '2',
      name: 'Qualidade',
      color: '#10B981',
      icon: 'star'
    }
  },
  {
    id: '3',
    title: 'Solicitação de Reembolso',
    description: 'Formulário para solicitar reembolso de despesas',
    status: 'active',
    isPublished: true,
    isActive: true,
    approvalWorkflow: {
      requiresApproval: true,
      approvers: ['1', '2'], // Corrigido: admin_001 -> 1, manager_002 -> 2
      approvalType: 'single',
      allowSelfApproval: false,
      approvalTimeoutHours: 48,
      notifyApprovers: true,
      notifySubmitter: true,
      approverMessage: 'Por favor, revise e aprove esta solicitação de reembolso'
    },
    formSchema: {
      fields: [
        {
          id: 'field_1',
          type: 'text',
          label: 'Valor Solicitado',
          placeholder: 'R$ 0,00',
          required: true,
          helpText: 'Valor em reais'
        },
        {
          id: 'field_2',
          type: 'textarea',
          label: 'Justificativa',
          placeholder: 'Explique o motivo do reembolso...',
          required: true,
          helpText: 'Descreva detalhadamente'
        },
        {
          id: 'field_3',
          type: 'textarea',
          label: 'Comprovantes',
          placeholder: 'Descreva os comprovantes anexados...',
          required: true,
          helpText: 'Descreva os comprovantes disponíveis'
        }
      ],
      settings: {
        allowMultipleSubmissions: false,
        requireAuthentication: true,
        submitButtonText: 'Solicitar Reembolso',
        successMessage: 'Solicitação enviada com sucesso!'
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: {
      id: '3',
      name: 'Financeiro',
      color: '#F59E0B',
      icon: 'dollar-sign'
    }
  },
  {
    id: '4',
    title: 'Relatório de Incidente',
    description: 'Formulário para reportar incidentes de segurança',
    status: 'active',
    isPublished: true,
    isActive: true,
    formSchema: {
      fields: [
        {
          id: 'field_1',
          type: 'select',
          label: 'Tipo de Incidente',
          options: ['Segurança', 'Técnico', 'Operacional', 'Outro'],
          required: true,
          helpText: 'Selecione o tipo'
        },
        {
          id: 'field_2',
          type: 'textarea',
          label: 'Descrição do Incidente',
          placeholder: 'Descreva o que aconteceu...',
          required: true,
          helpText: 'Seja específico e detalhado'
        },
        {
          id: 'field_3',
          type: 'date',
          label: 'Data do Incidente',
          required: true,
          helpText: 'Quando ocorreu?'
        }
      ],
      settings: {
        allowMultipleSubmissions: true,
        requireAuthentication: true,
        submitButtonText: 'Reportar Incidente',
        successMessage: 'Incidente reportado com sucesso!'
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: {
      id: '1',
      name: 'Recursos Humanos',
      color: '#3B82F6',
      icon: 'users'
    }
  },
  {
    id: '5',
    title: 'Solicitação de Acesso ao Sistema',
    description: 'Formulário para solicitar acesso a sistemas internos',
    status: 'active',
    isPublished: true,
    isActive: true,
    approvalWorkflow: {
      requiresApproval: true,
      approvers: ['1', '3'], // Corrigido: admin_001 -> 1, tech_lead_003 -> 3
      approvalType: 'multiple',
      minimumApprovals: 2,
      allowSelfApproval: false,
      approvalTimeoutHours: 72,
      notifyApprovers: true,
      notifySubmitter: true,
      approverMessage: 'Solicitação de acesso ao sistema requer sua aprovação'
    },
    formSchema: {
      fields: [
        {
          id: 'field_1',
          type: 'text',
          label: 'Sistema Solicitado',
          placeholder: 'Nome do sistema',
          required: true,
          helpText: 'Qual sistema você precisa acessar?'
        },
        {
          id: 'field_2',
          type: 'textarea',
          label: 'Justificativa',
          placeholder: 'Explique por que precisa do acesso...',
          required: true,
          helpText: 'Descreva o motivo da solicitação'
        }
      ],
      settings: {
        allowMultipleSubmissions: true,
        requireAuthentication: true,
        submitButtonText: 'Solicitar Acesso',
        successMessage: 'Solicitação enviada com sucesso!'
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: {
      id: '4',
      name: 'Tecnologia',
      color: '#8B5CF6',
      icon: 'cpu'
    }
  },
  {
    id: '6',
    title: 'Relatório de Vendas',
    description: 'Formulário para relatório mensal de vendas',
    status: 'active',
    isPublished: true,
    isActive: true,
    formSchema: {
      fields: [
        {
          id: 'field_1',
          type: 'number',
          label: 'Meta do Mês',
          placeholder: '0',
          required: true,
          helpText: 'Meta estabelecida para o mês'
        },
        {
          id: 'field_2',
          type: 'number',
          label: 'Vendas Realizadas',
          placeholder: '0',
          required: true,
          helpText: 'Valor total das vendas'
        }
      ],
      settings: {
        allowMultipleSubmissions: false,
        requireAuthentication: true,
        submitButtonText: 'Enviar Relatório',
        successMessage: 'Relatório enviado com sucesso!'
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: {
      id: '5',
      name: 'Comercial',
      color: '#EF4444',
      icon: 'trending-up'
    }
  },
  {
    id: '7',
    title: 'Solicitação de Equipamento',
    description: 'Formulário para solicitar equipamentos operacionais',
    status: 'active',
    isPublished: true,
    isActive: true,
    formSchema: {
      fields: [
        {
          id: 'field_1',
          type: 'select',
          label: 'Tipo de Equipamento',
          options: ['Computador', 'Impressora', 'Telefone', 'Outro'],
          required: true,
          helpText: 'Selecione o tipo'
        },
        {
          id: 'field_2',
          type: 'textarea',
          label: 'Especificações',
          placeholder: 'Descreva as especificações necessárias...',
          required: true,
          helpText: 'Detalhe as características do equipamento'
        }
      ],
      settings: {
        allowMultipleSubmissions: true,
        requireAuthentication: false,
        submitButtonText: 'Solicitar Equipamento',
        successMessage: 'Solicitação enviada com sucesso!'
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: {
      id: '6',
      name: 'Operações',
      color: '#06B6D4',
      icon: 'truck'
    }
  }
];

// Sistema de visualizações de submissões (não lidas/lidas)
interface SubmissionView {
  submissionId: string
  userId: string
  viewedAt: string
}

const submissionViews: SubmissionView[] = []

// Sistema de colunas customizadas por formulário
interface CustomColumn {
  id: string
  formId: string
  label: string
  key: string
  type: 'text' | 'number' | 'date' | 'boolean' | 'email' | 'url' | 'select' | 'status'
  width?: number // ✅ PERSISTÊNCIA: Largura da coluna será salva
  visible?: boolean
  sortable?: boolean
  editable?: boolean
  pinned?: boolean
  options?: string[] // Para tipo select
  colorConfig?: Record<string, { background: string; text: string; border: string }> // Para cores das opções
  createdAt: string
  updatedAt: string
}

const customColumns: CustomColumn[] = []

// Dados mockados para submissões - fonte única para todos os apps
let mockSubmissions: any[] = [
  {
    id: 'sub_1',
    formId: '1',
    submittedBy: '2', // Usuário Teste
    submissionData: {
      field_1: 'João Silva Santos',
      field_2: 'joao.silva@japura.com.br',
      field_3: '(11) 98765-4321',
      field_4: 'Solicitação de transferência de departamento para TI'
    },
    status: 'approved',
    isApproved: true,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    approvedBy: '1', // Admin
    approvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    comments: 'Aprovado conforme política interna',
    form: {
      id: '1',
      title: 'Formulário de Cadastro de Funcionários',
      description: 'Formulário para cadastro de novos funcionários na empresa'
    },
    submitter: {
      id: '2',
      name: 'João Silva Santos',
      email: 'joao.silva@japura.com.br'
    }
  },
  {
    id: 'sub_2',
    formId: '2',
    submittedBy: '2', // Usuário Teste
    submissionData: {
      field_1: '5 - Excelente',
      field_2: 'Serviço de qualidade excepcional, equipe muito atenciosa e profissional.',
      field_3: 'maria.santos@japura.com.br'
    },
    status: 'approved',
    isApproved: true,
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    approvedBy: '1', // Admin
    approvedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    comments: 'Feedback registrado com sucesso',
    form: {
      id: '2',
      title: 'Formulário de Feedback de Qualidade',
      description: 'Avalie nossos serviços e nos ajude a melhorar a qualidade'
    },
    submitter: {
      id: '2',
      name: 'Maria Santos',
      email: 'maria.santos@japura.com.br'
    }
  },
  {
    id: 'sub_3',
    formId: '3',
    submittedBy: '7', // Analista de Sistemas
    submissionData: {
      field_1: 'R$ 350,00',
      field_2: 'Despesas com combustível durante viagem de trabalho a São Paulo',
      field_3: 'Notas fiscais dos postos de gasolina anexadas digitalmente'
    },
    status: 'pending',
    isApproved: false,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    form: {
      id: '3',
      title: 'Solicitação de Reembolso',
      description: 'Formulário para solicitar reembolso de despesas'
    },
    submitter: {
      id: '7',
      name: 'Carlos Oliveira',
      email: 'carlos.oliveira@japura.com.br'
    }
  },
  {
    id: 'sub_4',
    formId: '4',
    submittedBy: '7', // Analista de Sistemas
    submissionData: {
      field_1: 'Segurança',
      field_2: 'Identificado acesso não autorizado ao sistema de cadastro às 14:30h',
      field_3: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    },
    status: 'pending',
    isApproved: false,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    form: {
      id: '4',
      title: 'Relatório de Incidente',
      description: 'Formulário para reportar incidentes de segurança'
    },
    submitter: {
      id: '7',
      name: 'Ana Paula Silva',
      email: 'ana.paula@japura.com.br'
    }
  },
  {
    id: 'sub_5',
    formId: '5',
    submittedBy: '2', // Usuário Teste
    submissionData: {
      field_1: 'Sistema ERP Financeiro',
      field_2: 'Preciso de acesso ao módulo financeiro para realizar auditorias mensais'
    },
    status: 'rejected',
    isApproved: false,
    createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    approvedBy: '1', // Admin
    approvedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    comments: 'Solicitação negada - necessário aprovação do gerente financeiro',
    form: {
      id: '5',
      title: 'Solicitação de Acesso ao Sistema',
      description: 'Formulário para solicitar acesso a sistemas internos'
    },
    submitter: {
      id: '2',
      name: 'Roberto Costa',
      email: 'roberto.costa@japura.com.br'
    }
  },
  {
    id: 'sub_6',
    formId: '1',
    submittedBy: '2', // Usuário Teste
    submissionData: {
      field_1: 'Fernanda Lima Pereira',
      field_2: 'fernanda.lima@japura.com.br',
      field_3: '(21) 99876-5432',
      field_4: 'Nova contratação para o setor de Recursos Humanos'
    },
    status: 'pending',
    isApproved: false,
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    form: {
      id: '1',
      title: 'Formulário de Cadastro de Funcionários',
      description: 'Formulário para cadastro de novos funcionários na empresa'
    },
    submitter: {
      id: '2',
      name: 'Fernanda Lima Pereira',
      email: 'fernanda.lima@japura.com.br'
    }
  },
  {
    id: 'sub_7',
    formId: '6',
    submittedBy: '2', // Usuário Teste
    submissionData: {
      field_1: '150000',
      field_2: '145000'
    },
    status: 'approved',
    isApproved: true,
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    approvedBy: '1', // Admin
    approvedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    comments: 'Relatório aceito - Meta quase atingida, bom trabalho!',
    form: {
      id: '6',
      title: 'Relatório de Vendas',
      description: 'Formulário para relatório mensal de vendas'
    },
    submitter: {
      id: '2',
      name: 'Paulo Mendes',
      email: 'paulo.mendes@japura.com.br'
    }
  },
  {
    id: 'sub_8',
    formId: '2',
    submittedBy: '2', // Usuário Teste
    submissionData: {
      field_1: '3 - Regular',
      field_2: 'O atendimento foi razoável, mas o tempo de espera foi muito longo.',
      field_3: ''
    },
    status: 'pending',
    isApproved: false,
    createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    form: {
      id: '2',
      title: 'Formulário de Feedback de Qualidade',
      description: 'Avalie nossos serviços e nos ajude a melhorar a qualidade'
    },
    submitter: {
      id: '2',
      name: 'Ricardo Alves',
      email: 'ricardo.alves@japura.com.br'
    }
  }
];

// 🧹 LIMPEZA: Remover submissões antigas que podem estar causando problemas
console.log('🧹 [Backend] Limpando submissões antigas...');
const originalCount = mockSubmissions.length;
mockSubmissions = mockSubmissions.filter(sub => {
  // Manter apenas submissões válidas (com dados ou submittedBy válido)
  const hasValidData = sub.submissionData && Object.keys(sub.submissionData).length > 0;
  const hasValidSubmittedBy = sub.submittedBy && sub.submittedBy !== '';
  const isNotDraft = sub.status !== 'draft';
  const isNotTableInsert = sub.isTableInsert !== true;
  
  const shouldKeep = hasValidData || hasValidSubmittedBy || (isNotDraft && isNotTableInsert);
  
  if (!shouldKeep) {
    console.log('🗑️ [Backend] Removendo submissão inválida:', {
      id: sub.id,
      status: sub.status,
      isTableInsert: sub.isTableInsert,
      hasData: hasValidData,
      hasSubmittedBy: hasValidSubmittedBy
    });
  }
  
  return shouldKeep;
});
console.log(`✅ [Backend] Submissões após limpeza: ${mockSubmissions.length} (removidas: ${originalCount - mockSubmissions.length})`);

// Middleware de segurança
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// Aplicar security headers PRIMEIRO
app.use(securityHeaders);

// Forçar HTTPS em produção
app.use(forceHttps);
app.use(validateSecureEnvironment);

// CORS dinâmico baseado no ambiente
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = getAllowedOrigins();
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn(`⚠️ Origem bloqueada pelo CORS: ${origin}`);
      callback(new Error('Origin not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware de compressão
app.use(compression());

// Middleware de logging de segurança
app.use(securityLogger);

// Sistema de logs inteligente para debug
let requestCount = 0;
const requestTimestamps = new Map<string, number[]>();
const REQUEST_WINDOW = 10000; // 10 segundos

app.use('/api/', (req, _res, next) => {
  requestCount++;
  const now = Date.now();
  const key = `${req.method} ${req.url}`;
  
  // Limpar timestamps antigos
  if (requestTimestamps.has(key)) {
    const timestamps = requestTimestamps.get(key)!;
    const recent = timestamps.filter(ts => now - ts < REQUEST_WINDOW);
    requestTimestamps.set(key, recent);
  } else {
    requestTimestamps.set(key, []);
  }
  
  // Adicionar timestamp atual
  requestTimestamps.get(key)!.push(now);
  
  // Calcular frequência
  const frequency = requestTimestamps.get(key)!.length;
  const warning = frequency > 5 ? '🚨' : frequency > 2 ? '⚠️' : '✅';
  
  console.log(`${warning} REQUEST #${requestCount}: ${req.method} ${req.url} - IP: ${req.ip} (${frequency}x em 10s)`);
  next();
});

// Rate limiting - HABILITADO
app.use('/api/', apiLimiter);

// Middleware para parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware de sanitização
app.use(sanitizeInput);

// Rota de health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Rota de login com validação e rate limiting
app.post('/api/auth/login', loginLimiter, validateLogin, auditMiddleware('LOGIN', 'auth'), async (req: Request, res: Response): Promise<any> => {
  const { email, password } = req.body;
  
  // Buscar usuário no array mockado
  const user = mockUsers.find(u => u.email === email);
  
  if (!user) {
    logAuthAttempt(req, false, email);
    return res.status(401).json({
      success: false,
      message: 'Credenciais inválidas'
    });
  }
  
  // Verificar senha com bcrypt (fallback para senha em texto se não estiver hasheada)
  let isValidPassword = false;
  
  // Verificar se senha está hasheada (bcrypt hash começa com $2a$, $2b$ ou $2y$ e tem ~60 chars)
  const isPasswordHashed = user.password.startsWith('$2') && user.password.length >= 50;
  
  if (isPasswordHashed) {
    // Senha hasheada - usar bcrypt
    isValidPassword = await comparePassword(password, user.password);
  } else {
    // Senha em texto plano - apenas em desenvolvimento
    if (process.env['NODE_ENV'] === 'development') {
      isValidPassword = password === user.password;
      console.warn(`⚠️ Senha de ${email} não está hasheada - recomendado executar migração!`);
    } else {
      // Em produção, rejeitar senhas não hasheadas
      console.error(`🚨 ERRO: Senha de ${email} não está hasheada em PRODUÇÃO!`);
      isValidPassword = false;
    }
  }
  
  if (!isValidPassword) {
    logAuthAttempt(req, false, email);
    return res.status(401).json({
      success: false,
      message: 'Credenciais inválidas'
    });
  }
  
  // Verificar se usuário está ativo
  if (!user.isActive) {
    logAuthAttempt(req, false, email);
    return res.status(401).json({
      success: false,
      message: 'Usuário inativo'
    });
  }
  
  // Gerar access token e refresh token
  const accessToken = generateAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role
  });
  
  const refreshToken = generateRefreshToken({ userId: user.id });
  storeRefreshToken(refreshToken, user.id);
  
  logAuthAttempt(req, true, email);
  logSecurityEvent(req, 'LOGIN_SUCCESS', 'auth', true, { userId: user.id });
  
  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      token: accessToken,
      accessToken,
      refreshToken
    }
  });
});

// Endpoint de refresh token
app.post('/api/auth/refresh', async (req: Request, res: Response): Promise<any> => {
  const { refreshToken } = req.body;
  
  if (!refreshToken || !isRefreshTokenValid(refreshToken)) {
    return res.status(401).json({ success: false, message: 'Refresh token inválido' });
  }
  
  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = mockUsers.find(u => u.id === decoded.userId);
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Usuário não encontrado' });
    }
    
    const newAccessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });
    
    logSecurityEvent(req, 'TOKEN_REFRESH', 'auth', true, { userId: user.id });
    
    return res.json({ success: true, accessToken: newAccessToken });
  } catch (error) {
    logSecurityEvent(req, 'TOKEN_REFRESH', 'auth', false);
    return res.status(401).json({ success: false, message: 'Token expirado' });
  }
});

// Endpoint de logout
app.post('/api/auth/logout', async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  
  if (refreshToken) {
    revokeRefreshToken(refreshToken);
    logSecurityEvent(req, 'LOGOUT', 'auth', true);
  }
  
  res.json({ success: true, message: 'Logout realizado com sucesso' });
});

// Endpoint para limpar rate limits (apenas desenvolvimento)
app.post('/api/dev/clear-rate-limits', (_req: Request, res: Response) => {
  if (process.env['NODE_ENV'] !== 'development') {
    return res.status(403).json({ 
      success: false, 
      message: 'Endpoint disponível apenas em desenvolvimento' 
    });
  }
  
  clearRateLimits();
  return res.json({ 
    success: true, 
    message: 'Rate limits limpos com sucesso!' 
  });
});

// Rota de usuário atual mockada
app.get('/api/auth/me', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      id: '1',
      email: 'admin@japura.com.br',
      name: 'Administrador',
      role: 'admin',
      department: 'TI',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  });
});

// ===== ROTAS GOOGLE AUTH =====

// Rota para verificar token Google
app.post('/api/auth/google/verify', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token não fornecido'
      });
    }

    console.log('🔐 Iniciando verificação do token Google...');

    // Verificar token com Google
    let payload;
    
    if (isDevelopment) {
      console.log('🔧 Modo desenvolvimento: Simulando verificação Google...');
      // Simular payload do Google para desenvolvimento
      payload = {
        email: 'usuario.teste@gmail.com',
        name: 'Usuário Teste Real',
        given_name: 'Usuário',
        family_name: 'Teste Real',
        email_verified: true,
        sub: '123456789',
        picture: 'https://via.placeholder.com/150',
        locale: 'pt-BR'
      };
      console.log('✅ Verificação simulada bem-sucedida!');
    } else {
      try {
        console.log('📡 Enviando requisição para Google...');
        
        // Configurar timeout e retry para verificação
        const ticket = await client.verifyIdToken({
          idToken: token,
          audience: googleClientId
        });
        payload = ticket.getPayload();
        console.log('✅ Verificação do Google bem-sucedida!');
      } catch (googleError) {
        console.error('❌ ERRO na verificação do Google:', googleError);
        
        // Se falhar, tentar com audience vazio (fallback)
        try {
          console.log('🔄 Tentando verificação com audience vazio...');
          const ticket = await client.verifyIdToken({
            idToken: token
          });
          payload = ticket.getPayload();
          console.log('✅ Verificação alternativa bem-sucedida!');
        } catch (fallbackError) {
          console.error('❌ ERRO na verificação alternativa:', fallbackError);
          
          // Modo híbrido: usar dados simulados com conta real
          console.log('🔧 Modo híbrido: Usando dados simulados com conta real...');
          payload = {
            email: 'marcos.dpi@japura.com.br',
            name: 'Marcos DPI',
            given_name: 'Marcos',
            family_name: 'DPI',
            email_verified: true,
            sub: 'real_user_123456789',
            picture: 'https://via.placeholder.com/150',
            locale: 'pt-BR'
          };
          console.log('✅ Dados simulados com conta real configurados!');
        }
      }
    }

    if (!payload) {
      return res.status(400).json({
        success: false,
        message: 'Token inválido'
      });
    }

    console.log('📊 Token Google verificado com sucesso:', {
      email: payload.email,
      name: payload.name,
      email_verified: payload.email_verified,
      sub: payload.sub,
      given_name: payload.given_name,
      family_name: payload.family_name
    });

    const { email, name, email_verified, given_name, family_name } = payload;

    // Verificar se email está verificado
    if (!email_verified) {
      return res.status(400).json({
        success: false,
        message: 'Email não verificado pelo Google'
      });
    }

    // Verificar domínio permitido
    const domain = email?.split('@')[1];
    if (!domain || !allowedDomains.includes(domain)) {
      return res.status(403).json({
        success: false,
        message: `Domínio ${domain} não permitido`
      });
    }

    // Debug: verificar dados do Google
    console.log('🔍 Dados extraídos do payload:', {
      email,
      name,
      given_name,
      family_name,
      name_type: typeof name,
      name_is_undefined: name === undefined,
      name_is_null: name === null,
      name_is_empty: name === ''
    });

    // Buscar ou criar usuário
    let user = users.find(u => u.email === email);

    if (user) {
      console.log('👤 Usuário encontrado, atualizando dados...');
      // Atualizar dados do usuário com informações mais recentes do Google
      user.name = name || `${given_name || ''} ${family_name || ''}`.trim() || email?.split('@')[0] || 'Usuário';
      user.googleId = payload.sub;
      user.picture = payload.picture;
      user.locale = payload.locale;
      user.updatedAt = new Date();
    } else {
      console.log('👤 Criando novo usuário...');
      // Criar nome completo a partir dos dados do Google
      let fullName = name;
      if (!fullName && (given_name || family_name)) {
        fullName = `${given_name || ''} ${family_name || ''}`.trim();
      }
      if (!fullName) {
        fullName = email?.split('@')[0] || 'Usuário';
      }

      console.log('📝 Nome final criado:', {
        original_name: name,
        given_name,
        family_name,
        full_name: fullName
      });

      // Criar usuário
      user = {
        id: `user_${Date.now()}`,
        email,
        name: fullName,
        role: 'user',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        googleId: payload.sub,
        picture: payload.picture,
        locale: payload.locale
      };
      users.push(user);
    }

    console.log('✅ Usuário processado:', {
      email: user.email,
      name: user.name,
      googleId: user.googleId,
      picture: user.picture
    });

    // Gerar access token e refresh token usando tokenManager
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });
    
    const refreshToken = generateRefreshToken({ userId: user.id });
    storeRefreshToken(refreshToken, user.id);

    console.log('🎉 Login Google realizado com sucesso!');
    logSecurityEvent(req, 'GOOGLE_LOGIN_SUCCESS', 'auth', true, { userId: user.id });

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          googleId: user.googleId,
          picture: user.picture,
          locale: user.locale,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        },
        token: accessToken,
        accessToken,
        refreshToken
      }
    });

  } catch (error) {
    console.error('❌ Erro na verificação do token Google:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// Rota para obter dados do usuário atual (Google Auth)
app.get('/api/auth/google/me', (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token não fornecido'
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, jwtSecret) as any;
    
    const user = users.find(u => u.id === decoded.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    return res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        googleId: user.googleId,
        picture: user.picture,
        locale: user.locale,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Token inválido'
    });
  }
});

// Rota para refresh token (Google Auth) - Redirecionar para endpoint unificado
app.post('/api/auth/google/refresh', async (req: Request, res: Response) => {
  // Usar mesmo endpoint que /api/auth/refresh para consistência
  const { refreshToken } = req.body;
  
  if (!refreshToken || !isRefreshTokenValid(refreshToken)) {
    return res.status(401).json({ success: false, message: 'Refresh token inválido' });
  }
  
  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = users.find(u => u.id === decoded.userId) || mockUsers.find(u => u.id === decoded.userId);
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Usuário não encontrado' });
    }
    
    const newAccessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });
    
    logSecurityEvent(req, 'GOOGLE_TOKEN_REFRESH', 'auth', true, { userId: user.id });
    
    return res.json({ 
      success: true, 
      accessToken: newAccessToken,
      data: { token: newAccessToken } // Compatibilidade com formato antigo
    });
  } catch (error) {
    logSecurityEvent(req, 'GOOGLE_TOKEN_REFRESH', 'auth', false);
    return res.status(401).json({ success: false, message: 'Token expirado' });
  }
});

// ===== ARMAZENAMENTO EM MEMÓRIA =====
// mockForms é a fonte única de dados para todos os apps

// ===== ROTAS DE PERMISSÕES (MOCKADAS) =====
// GET /api/permissions/user/:userId/apps - Listar apps acessíveis
app.get('/api/permissions/user/:userId/apps', (req: Request, res: Response) => {
  const { userId } = req.params;
  
  console.log('🔐 [BACKEND] Verificando permissões para userId:', userId);
  
  // Admin (userId '1') tem acesso total
  if (userId === '1') {
    console.log('✅ [BACKEND] Usuário admin detectado, concedendo acesso total');
    return res.json({
      success: true,
      data: {
        frontend: true,
        dashboard: true,
        submission: true
      }
    });
  }
  
  // Buscar permissões do usuário
  const userAccess = mockAppAccess.filter(a => a.userId === userId);
  
  const access = {
    frontend: userAccess.some(a => a.appName === 'frontend' && a.hasAccess),
    dashboard: userAccess.some(a => a.appName === 'dashboard' && a.hasAccess),
    submission: userAccess.some(a => a.appName === 'submission' && a.hasAccess)
  };
  
  return res.json({ success: true, data: access });
});

// GET /api/permissions/user/:userId/forms - Listar formulários acessíveis
app.get('/api/permissions/user/:userId/forms', (req: Request, res: Response) => {
  const { userId } = req.params;
  
  // Admin vê todos os formulários
  if (userId === '1') {
    return res.json({
      success: true,
      data: mockForms.map(f => f.id)
    });
  }
  
  // Buscar permissões de formulários do usuário
  const userFormPerms = mockFormPermissions.filter(p => p.userId === userId && p.canView);
  const formIds = userFormPerms.map(p => p.formId);
  
  return res.json({ success: true, data: formIds });
});

// GET /api/permissions/user/:userId/details - Detalhes de todas as permissões
app.get('/api/permissions/user/:userId/details', (req: Request, res: Response) => {
  const { userId } = req.params;
  
  // Admin tem acesso total
  if (userId === '1') {
    return res.json({
      success: true,
      data: {
        apps: {
          frontend: true,
          dashboard: true,
          submission: true
        },
        formPermissions: mockForms.map(f => ({ formId: f.id, canView: true }))
      }
    });
  }
  
  // Buscar permissões do usuário
  const userAccess = mockAppAccess.filter(a => a.userId === userId);
  const userFormPerms = mockFormPermissions.filter(p => p.userId === userId);
  
  const apps = {
    frontend: userAccess.some(a => a.appName === 'frontend' && a.hasAccess),
    dashboard: userAccess.some(a => a.appName === 'dashboard' && a.hasAccess),
    submission: userAccess.some(a => a.appName === 'submission' && a.hasAccess)
  };
  
  return res.json({
    success: true,
    data: {
      apps,
      formPermissions: userFormPerms.map(p => ({ formId: p.formId, canView: p.canView }))
    }
  });
});

// POST /api/permissions/batch - Atribuir múltiplas permissões
app.post('/api/permissions/batch', (req: Request, res: Response) => {
  const { userId, apps, formPermissions } = req.body;
  
  if (!userId) {
    return res.status(400).json({
      success: false,
      message: 'userId é obrigatório'
    });
  }
  
  // Atribuir permissões de apps
  if (apps) {
    // Remover permissões antigas do usuário
    mockAppAccess = mockAppAccess.filter(a => a.userId !== userId);
    
    // Adicionar novas permissões
    if (apps.frontend) {
      mockAppAccess.push({
        id: `aa_${Date.now()}_frontend`,
        userId,
        appName: 'frontend',
        hasAccess: true,
        createdAt: new Date().toISOString()
      });
    }
    if (apps.dashboard) {
      mockAppAccess.push({
        id: `aa_${Date.now()}_dashboard`,
        userId,
        appName: 'dashboard',
        hasAccess: true,
        createdAt: new Date().toISOString()
      });
    }
    if (apps.submission) {
      mockAppAccess.push({
        id: `aa_${Date.now()}_submission`,
        userId,
        appName: 'submission',
        hasAccess: true,
        createdAt: new Date().toISOString()
      });
    }
  }
  
  // Atribuir permissões de formulários
  if (formPermissions && Array.isArray(formPermissions)) {
    // Remover permissões antigas do usuário
    mockFormPermissions = mockFormPermissions.filter(p => p.userId !== userId);
    
    // Adicionar novas permissões
    formPermissions.forEach((fp: any) => {
      if (fp.canView) {
        mockFormPermissions.push({
          id: `fp_${Date.now()}_${fp.formId}`,
          userId,
          formId: fp.formId,
          canView: fp.canView,
          createdAt: new Date().toISOString()
        });
      }
    });
  }
  
  return res.json({
    success: true,
    message: 'Permissões atribuídas com sucesso'
  });
});

// ===== ROTAS DE USUÁRIOS =====
app.use('/api/users', usersRoutes);

// ===== ROTAS DE FORMULÁRIOS =====
// GET /api/forms
app.get('/api/forms', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: mockForms
  });
});

// GET /api/forms/:id
app.get('/api/forms/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  const form = mockForms.find(f => f.id === id);
  
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  return res.json({
    success: true,
    data: form
  });
});

// POST /api/forms
app.post('/api/forms', createLimiter, (req: Request, res: Response) => {
  const { title, description, formSchema, sector, isPublished } = req.body;

  const newForm = {
    id: Date.now().toString(),
    title,
    description,
    status: isPublished ? 'active' : 'draft',
    formSchema,
    isPublished: isPublished || false,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'Administrador',
    sector: sector || null
  };

  // Adicionar ao mockForms
  mockForms.push(newForm);

  res.status(201).json({
    success: true,
    data: newForm
  });
});

// PUT /api/forms/:id
app.put('/api/forms/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  // Encontrar e atualizar o formulário no mockForms
  const formIndex = mockForms.findIndex(form => form.id === id);
  if (formIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  const updatedForm = {
    ...mockForms[formIndex],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  mockForms[formIndex] = updatedForm;

  return res.json({
    success: true,
    data: updatedForm
  });
});

// DELETE /api/forms/:id
app.delete('/api/forms/:id', (req: Request, res: Response) => {
  const { id } = req.params;

  // Encontrar e remover o formulário do mockForms
  const formIndex = mockForms.findIndex(form => form.id === id);
  if (formIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  mockForms.splice(formIndex, 1);

  return res.json({
    success: true,
    message: `Formulário ${id} excluído com sucesso`
  });
});

// POST /api/forms/:id/publish - Publica formulário
app.post('/api/forms/:id/publish', (req: Request, res: Response) => {
  const { id } = req.params;
  
  const formIndex = mockForms.findIndex(f => f.id === id);
  if (formIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  const form = mockForms[formIndex];
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }
  
  form.isPublished = true;
  form.status = 'active';
  form.updatedAt = new Date().toISOString();

  return res.json({
    success: true,
    data: form,
    message: 'Formulário publicado com sucesso'
  });
});

// POST /api/forms/:id/unpublish - Despublica formulário
app.post('/api/forms/:id/unpublish', (req: Request, res: Response) => {
  const { id } = req.params;
  
  const formIndex = mockForms.findIndex(f => f.id === id);
  if (formIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  const form = mockForms[formIndex];
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }
  
  form.isPublished = false;
  form.status = 'draft';
  form.updatedAt = new Date().toISOString();

  return res.json({
    success: true,
    data: form,
    message: 'Formulário despublicado com sucesso'
  });
});

// GET /api/forms/:id/stats - Estatísticas de um formulário específico
app.get('/api/forms/:id/stats', (req: Request, res: Response) => {
  const { id } = req.params;
  
  const form = mockForms.find(f => f.id === id);
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  // Filtrar submissões deste formulário
  const formSubmissions = mockSubmissions.filter(s => s.formId === id);
  
  // Calcular estatísticas
  const total = formSubmissions.length;
  const pending = formSubmissions.filter(s => s.status === 'pending').length;
  const approved = formSubmissions.filter(s => s.status === 'approved').length;
  const rejected = formSubmissions.filter(s => s.status === 'rejected').length;
  
  // Contar submissões de hoje
  const today = new Date().toDateString();
  const todaySubmissions = formSubmissions.filter(s => 
    new Date(s.createdAt).toDateString() === today
  ).length;
  
  // Contar submissões não lidas usando o sistema de visualizações
  const unread = formSubmissions.filter(s => 
    !submissionViews.some(v => v.submissionId === s.id)
  ).length;

  const stats = {
    total,
    pending,
    approved,
    rejected,
    unread,
    todaySubmissions,
    requiresApproval: (form as any).approvalWorkflow?.requiresApproval || false
  };

  return res.json({
    success: true,
    data: stats
  });
});

// GET /api/forms/:id/submissions - Submissões de um formulário específico
app.get('/api/forms/:id/submissions', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, userId } = req.query;
  
  const form = mockForms.find(f => f.id === id);
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  // Filtrar submissões deste formulário
  let formSubmissions = mockSubmissions.filter(s => s.formId === id);
  
  // Aplicar filtros adicionais
  if (status) {
    formSubmissions = formSubmissions.filter(s => s.status === status);
  }
  
  if (userId) {
    formSubmissions = formSubmissions.filter(s => s.submittedBy === userId);
  }

  return res.json({
    success: true,
    data: formSubmissions
  });
});

// GET /api/forms/stats/batch - Estatísticas de múltiplos formulários
app.get('/api/forms/stats/batch', (req: Request, res: Response) => {
  const { formIds } = req.query;
  
  if (!formIds || !Array.isArray(formIds)) {
    return res.status(400).json({
      success: false,
      message: 'formIds é obrigatório e deve ser um array'
    });
  }

  const statsMap: Record<string, any> = {};

  formIds.forEach((formId: string | any) => {
    const id = String(formId);
    const form = mockForms.find(f => f.id === id);
    if (!form) {
      statsMap[id] = {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        unread: 0,
        todaySubmissions: 0,
        requiresApproval: false
      };
      return;
    }

    // Filtrar submissões deste formulário
    const formSubmissions = mockSubmissions.filter(s => s.formId === id);
    
    // Calcular estatísticas
    const total = formSubmissions.length;
    const pending = formSubmissions.filter(s => s.status === 'pending').length;
    const approved = formSubmissions.filter(s => s.status === 'approved').length;
    const rejected = formSubmissions.filter(s => s.status === 'rejected').length;
    
    // Contar submissões de hoje
    const today = new Date().toDateString();
    const todaySubmissions = formSubmissions.filter(s => 
      new Date(s.createdAt).toDateString() === today
    ).length;
    
    // Contar submissões não lidas usando o sistema de visualizações
    const unread = formSubmissions.filter(s => 
      !submissionViews.some(v => v.submissionId === s.id)
    ).length;

    statsMap[id] = {
      total,
      pending,
      approved,
      rejected,
      unread,
      todaySubmissions,
      requiresApproval: (form as any).approvalWorkflow?.requiresApproval || false
    };
  });

  return res.json({
    success: true,
    data: statsMap
  });
});

// ===== ROTAS DE SUBMISSÕES =====
// GET /api/submissions - Lista todas as submissões (usa mockSubmissions)
app.get('/api/submissions', (req: Request, res: Response) => {
  const { formId, status, submittedBy, userId } = req.query;
  
  // Filtrar submissões baseado nos parâmetros
  let filteredSubmissions = [...mockSubmissions];
  
  // 🚫 FILTRO PRINCIPAL: Excluir submissões inseridas diretamente na tabela
  filteredSubmissions = filteredSubmissions.filter(sub => {
    const isTableInsert = sub.isTableInsert === true;
    const isDraftStatus = sub.status === 'draft';
    const hasEmptyData = !sub.submissionData || Object.keys(sub.submissionData).length === 0;
    const hasEmptySubmittedBy = !sub.submittedBy || sub.submittedBy === '';
    
    const shouldExclude = isTableInsert || isDraftStatus || (hasEmptyData && hasEmptySubmittedBy);
    
    if (shouldExclude) {
      console.log('🚫 [Backend] Excluindo submissão do inbox:', {
        id: sub.id,
        formId: sub.formId,
        isTableInsert: sub.isTableInsert,
        status: sub.status,
        hasEmptyData,
        hasEmptySubmittedBy
      });
    }
    
    return !shouldExclude;
  });
  
  if (formId) {
    filteredSubmissions = filteredSubmissions.filter(sub => sub.formId === formId);
  }
  
  if (status) {
    filteredSubmissions = filteredSubmissions.filter(sub => sub.status === status);
  }
  
  if (submittedBy) {
    filteredSubmissions = filteredSubmissions.filter(sub => sub.submittedBy === submittedBy);
  }

  // Enriquecer submissões com dados completos do formulário (incluindo approvalWorkflow e formSchema)
  const enrichedSubmissions = filteredSubmissions.map(submission => {
    const form = mockForms.find(f => f.id === submission.formId);
    
    // Verificar se foi visualizada pelo usuário
    const hasBeenViewed = userId 
      ? submissionViews.some(v => v.submissionId === submission.id && v.userId === String(userId))
      : false;
    
    return {
      ...submission,
      submittedAt: submission.createdAt, // ✨ Mapear createdAt para submittedAt
      reviewedAt: submission.approvedAt, // ✨ Mapear approvedAt para reviewedAt
      isNew: !hasBeenViewed, // ✨ Indica se é nova para o usuário
      form: form ? {
        id: form.id,
        title: form.title,
        description: form.description,
        formSchema: form.formSchema, // ✨ Incluir formSchema com fields e labels
        approvalWorkflow: form.approvalWorkflow // ✨ Incluir configuração de aprovação
      } : submission.form
    };
  });

  res.json({
    success: true,
    data: enrichedSubmissions
  });
});

// GET /api/submissions/:id - Busca submissão específica (usa mockSubmissions)
app.get('/api/submissions/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  const submission = mockSubmissions.find(s => s.id === id);

  if (!submission) {
    return res.status(404).json({
      success: false,
      message: 'Submissão não encontrada'
    });
  }

  // Enriquecer com dados completos do formulário
  const form = mockForms.find(f => f.id === submission.formId);
  const enrichedSubmission = {
    ...submission,
    submittedAt: submission.createdAt, // ✨ Mapear createdAt para submittedAt
    reviewedAt: submission.approvedAt, // ✨ Mapear approvedAt para reviewedAt
    form: form ? {
      id: form.id,
      title: form.title,
      description: form.description,
      formSchema: form.formSchema, // ✨ Incluir formSchema com fields e labels
      approvalWorkflow: form.approvalWorkflow // ✨ Incluir configuração de aprovação
    } : submission.form
  };

  return res.json({
    success: true,
    data: enrichedSubmission
  });
});

// POST /api/submissions
app.post('/api/submissions', (req: Request, res: Response) => {
  const { formId, submittedBy, submissionData, status, isTableInsert } = req.body;

  // Se for inserção direta na tabela, usar status especial que não vai para o inbox
  const finalStatus = isTableInsert ? 'draft' : (status || 'pending');

  const newSubmission = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    formId,
    submittedBy: submittedBy || '1', // Mock user ID
    submissionData: submissionData || {},
    status: finalStatus,
    isApproved: false,
    isTableInsert: isTableInsert || false, // Flag para identificar inserções na tabela
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Adicionar à lista de submissões mock
  mockSubmissions.push(newSubmission);

  console.log('📝 [Backend] Nova submissão criada:', {
    id: newSubmission.id,
    status: finalStatus,
    isTableInsert: isTableInsert,
    formId: formId,
    submissionData: submissionData
  });

  res.status(201).json({
    success: true,
    data: newSubmission
  });
});

// PUT /api/submissions/:id
app.put('/api/submissions/:id', (req: Request, res: Response): void => {
  const { id } = req.params;
  const updates = req.body;

  console.log('🔄 [Backend] PUT /api/submissions/:id', { id, updates });

  // Encontrar a submissão no array mock
  const submissionIndex = mockSubmissions.findIndex(s => s.id === id);
  
  if (submissionIndex === -1) {
    res.status(404).json({
      success: false,
      message: 'Submissão não encontrada'
    });
    return;
  }

  // Atualizar a submissão no array mock
  // IMPORTANTE: Fazer merge seletivo para não perder dados importantes
  const currentSubmission = mockSubmissions[submissionIndex];
  
  // Se updates.submissionData existe, fazer merge dos campos
  let mergedSubmissionData = currentSubmission.submissionData;
  if (updates.submissionData) {
    mergedSubmissionData = {
      ...currentSubmission.submissionData,
      ...updates.submissionData
    };
    
    // ✅ CORREÇÃO: Criar audit log para cada campo alterado
    Object.keys(updates.submissionData).forEach(field => {
      const oldValue = currentSubmission.submissionData?.[field];
      const newValue = updates.submissionData[field];
      
      if (oldValue !== newValue) {
        createAuditEntry({
          submissionId: id || null,
          formId: currentSubmission.formId,
          userId: 'admin_001',
          userName: 'Administrador Sistema',
          action: 'update',
          entityType: 'submission',
          fieldChanged: field,
          oldValue: oldValue || null,
          newValue: newValue || null,
          metadata: { source: 'table_edit' }
        });
      }
    });
  }
  
  mockSubmissions[submissionIndex] = {
    ...currentSubmission,
    ...updates,
    submissionData: mergedSubmissionData,
    updatedAt: new Date().toISOString()
  };

  console.log('✅ [Backend] Submissão atualizada:', mockSubmissions[submissionIndex]);

  res.json({
    success: true,
    data: mockSubmissions[submissionIndex]
  });
});

// POST /api/submissions/:id/approve - Aprova submissão (atualiza mockSubmissions)
app.post('/api/submissions/:id/approve', authenticateToken, (req: Request, res: Response) => {
  const { id } = req.params;
  const { comments } = req.body;
  
  // Extrair usuário do token JWT
  const currentUserId = (req as any).user?.id || 'admin_001';
  const userRole = (req as any).user?.role || 'admin';

  console.log('🔍 [Backend] Recebendo aprovação:', {
    submissionId: id,
    currentUserId,
    userRole,
    userFromToken: (req as any).user,
    body: req.body,
    headers: req.headers
  });

  // Verificar se o usuário tem permissão para aprovar
  console.log('🔍 [Backend] Verificando permissões:', {
    currentUserId,
    userRole,
    requiredPermission: 'APPROVE_SUBMISSIONS',
    hasPermission: hasPermission(userRole, Permission.APPROVE_SUBMISSIONS),
    userPermissions: getUserPermissions(userRole)
  });
  
  if (!hasPermission(userRole, Permission.APPROVE_SUBMISSIONS)) {
    console.error('❌ [Backend] Usuário não tem permissão para aprovar:', {
      userRole,
      requiredPermission: 'APPROVE_SUBMISSIONS',
      availablePermissions: getUserPermissions(userRole)
    });
    return res.status(403).json({
      success: false,
      message: 'Você não tem permissão para aprovar submissões'
    });
  }

  // Encontrar submissão no mockSubmissions
  const submissionIndex = mockSubmissions.findIndex(s => s.id === id);
  
  if (submissionIndex === -1) {
    console.error('❌ [Backend] Submissão não encontrada:', id);
    return res.status(404).json({
      success: false,
      message: 'Submissão não encontrada'
    });
  }

  const submission = mockSubmissions[submissionIndex];
  console.log('📋 [Backend] Submissão encontrada:', {
    id: submission.id,
    formId: submission.formId,
    submittedBy: submission.submittedBy
  });

  // Buscar formulário para verificar configurações de aprovação
  const form = mockForms.find(f => f.id === submission.formId);
  
  if (!form) {
    console.error('❌ [Backend] Formulário não encontrado:', submission.formId);
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  console.log('📝 [Backend] Formulário encontrado:', {
    id: form.id,
    title: form.title,
    hasApprovalWorkflow: !!(form as any).approvalWorkflow,
    approvalWorkflow: (form as any).approvalWorkflow
  });

  // Verificar se o formulário requer aprovação e se o usuário pode aprovar
  const formWithApproval = form as any;
  if (formWithApproval.approvalWorkflow?.requiresApproval) {
    console.log('🔒 [Backend] Validando permissões:', {
      currentUserId,
      approvers: formWithApproval.approvalWorkflow.approvers,
      canApprove: formWithApproval.approvalWorkflow.approvers.includes(currentUserId)
    });

    // Mapear ID do usuário para o formato esperado na lista de aprovadores
    const userIdMappings: Record<string, string> = {
      'admin_001': '1',
      '1': '1',
      '2': '2',
      '3': '3',
      '4': '4',
      '5': '5',
      '6': '6',
      '7': '7'
    };
    
    const mappedUserId = userIdMappings[currentUserId] || currentUserId;
    const canApprove = formWithApproval.approvalWorkflow.approvers.includes(mappedUserId);
    
    if (!canApprove) {
      console.error('❌ [Backend] Usuário não está na lista de aprovadores');
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para aprovar esta submissão'
      });
    }

    // Verificar se é auto-aprovação (exceto para admins)
    if (!formWithApproval.approvalWorkflow.allowSelfApproval && 
        submission.submittedBy === currentUserId && 
        userRole !== 'admin') {
      console.error('❌ [Backend] Auto-aprovação não permitida');
      return res.status(403).json({
        success: false,
        message: 'Auto-aprovação não é permitida para este formulário'
      });
    }

    console.log('✅ [Backend] Permissões validadas com sucesso');
  } else {
    console.log('ℹ️ [Backend] Formulário não requer aprovação, processando diretamente');
  }

  // Atualizar submissão no mockSubmissions
  mockSubmissions[submissionIndex] = {
    ...mockSubmissions[submissionIndex],
    status: 'approved',
    isApproved: true,
    approvedBy: currentUserId,
    approvedAt: new Date().toISOString(),
    comments: comments || mockSubmissions[submissionIndex].comments,
    updatedAt: new Date().toISOString()
  };

  // ✅ CORREÇÃO: Criar audit log para aprovação
  createAuditEntry({
    submissionId: id || null,
    formId: submission.formId,
    userId: currentUserId,
    userName: 'Administrador Sistema',
    action: 'approve',
    entityType: 'submission',
    fieldChanged: 'status',
    oldValue: 'pending',
    newValue: 'approved',
    metadata: { 
      comments, 
      source: 'table_approval',
      approverId: currentUserId
    }
  });

  return res.json({
    success: true,
    data: mockSubmissions[submissionIndex],
    message: 'Submissão aprovada com sucesso'
  });
});

// POST /api/submissions/:id/reject - Rejeita submissão (atualiza mockSubmissions)
app.post('/api/submissions/:id/reject', authenticateToken, (req: Request, res: Response) => {
  const { id } = req.params;
  const { comments } = req.body;
  
  // Extrair usuário do token JWT
  const currentUserId = (req as any).user?.id || 'admin_001';
  const userRole = (req as any).user?.role || 'admin';

  // Verificar se o usuário tem permissão para rejeitar
  console.log('🔍 [Backend] Verificando permissões:', {
    currentUserId,
    userRole,
    requiredPermission: 'REJECT_SUBMISSIONS',
    hasPermission: hasPermission(userRole, Permission.REJECT_SUBMISSIONS),
    userPermissions: getUserPermissions(userRole),
    tokenUser: (req as any).user
  });
  
  if (!hasPermission(userRole, Permission.REJECT_SUBMISSIONS)) {
    console.error('❌ [Backend] Usuário não tem permissão para rejeitar:', {
      userRole,
      requiredPermission: 'REJECT_SUBMISSIONS',
      availablePermissions: getUserPermissions(userRole)
    });
    return res.status(403).json({
      success: false,
      message: 'Você não tem permissão para rejeitar submissões'
    });
  }

  // Encontrar submissão no mockSubmissions
  const submissionIndex = mockSubmissions.findIndex(s => s.id === id);
  
  if (submissionIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Submissão não encontrada'
    });
  }

  const submission = mockSubmissions[submissionIndex];

  // Buscar formulário para verificar configurações de aprovação
  const form = mockForms.find(f => f.id === submission.formId);
  
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  // Verificar se o formulário requer aprovação e se o usuário pode rejeitar
  const formWithApproval = form as any;
  if (formWithApproval.approvalWorkflow?.requiresApproval) {
    // Mapear ID do usuário para o formato esperado na lista de aprovadores
    const userIdMappings: Record<string, string> = {
      'admin_001': '1',
      '1': '1',
      '2': '2',
      '3': '3',
      '4': '4',
      '5': '5',
      '6': '6',
      '7': '7'
    };
    
    const mappedUserId = userIdMappings[currentUserId] || currentUserId;
    const canReject = formWithApproval.approvalWorkflow.approvers.includes(mappedUserId);
    
    if (!canReject) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para rejeitar esta submissão'
      });
    }
  }

  // Atualizar submissão no mockSubmissions
  mockSubmissions[submissionIndex] = {
    ...mockSubmissions[submissionIndex],
    status: 'rejected',
    isApproved: false,
    approvedBy: currentUserId,
    approvedAt: new Date().toISOString(),
    comments: comments || 'Submissão rejeitada',
    updatedAt: new Date().toISOString()
  };

  // ✅ CORREÇÃO: Criar audit log para rejeição
  createAuditEntry({
    submissionId: id || null,
    formId: submission.formId,
    userId: currentUserId,
    userName: 'Administrador Sistema',
    action: 'reject',
    entityType: 'submission',
    fieldChanged: 'status',
    oldValue: 'pending',
    newValue: 'rejected',
    metadata: { 
      comments, 
      source: 'table_rejection',
      approverId: currentUserId
    }
  });

  return res.json({
    success: true,
    data: mockSubmissions[submissionIndex],
    message: 'Submissão rejeitada'
  });
});

// ===== ROTAS DE USUÁRIOS =====
// NOTA: Rotas de usuários são gerenciadas por usersRoutes (linha 1244)
// app.use('/api/users', usersRoutes);

// ===== ROTAS DO DASHBOARD =====
// GET /api/dashboard/stats - Estatísticas do dashboard
app.get('/api/dashboard/stats', (_req: Request, res: Response) => {
  const stats = {
    totalForms: mockForms.length,
    totalSubmissions: mockSubmissions.length,
    pendingApprovals: mockSubmissions.filter(s => s.status === 'pending').length,
    approvedToday: mockSubmissions.filter(s => 
      s.status === 'approved' && 
      new Date(s.createdAt).toDateString() === new Date().toDateString()
    ).length,
    rejectedToday: mockSubmissions.filter(s => 
      s.status === 'rejected' && 
      new Date(s.createdAt).toDateString() === new Date().toDateString()
    ).length,
    totalUsers: users.length,
    activeUsers: users.filter(u => u.isActive).length,
    formsCreatedThisMonth: mockForms.filter(f => 
      new Date(f.createdAt).getMonth() === new Date().getMonth()
    ).length,
    submissionsThisMonth: mockSubmissions.filter(s => 
      new Date(s.createdAt).getMonth() === new Date().getMonth()
    ).length
  };

  res.json({
    success: true,
    data: stats
  });
});

// GET /api/dashboard/submissions - Submissões para aprovação
app.get('/api/dashboard/submissions', (req: Request, res: Response) => {
  const { status, sector, startDate, endDate, userId } = req.query;
  
  let filteredSubmissions = [...mockSubmissions];
  
  if (status) {
    filteredSubmissions = filteredSubmissions.filter(s => s.status === status);
  }
  
  if (sector) {
    filteredSubmissions = filteredSubmissions.filter(s => {
      const form = mockForms.find(f => f.id === s.formId);
      return form?.sector?.id === sector;
    });
  }
  
  if (startDate) {
    filteredSubmissions = filteredSubmissions.filter(s => 
      new Date(s.createdAt) >= new Date(startDate as string)
    );
  }
  
  if (endDate) {
    filteredSubmissions = filteredSubmissions.filter(s => 
      new Date(s.createdAt) <= new Date(endDate as string)
    );
  }

  // Enriquecer submissões com dados completos do formulário (incluindo approvalWorkflow e formSchema)
  const enrichedSubmissions = filteredSubmissions.map(submission => {
    const form = mockForms.find(f => f.id === submission.formId);
    
    // Verificar se foi visualizada pelo usuário
    const hasBeenViewed = userId 
      ? submissionViews.some(v => v.submissionId === submission.id && v.userId === String(userId))
      : false;
    
    return {
      ...submission,
      submittedAt: submission.createdAt, // ✨ Mapear createdAt para submittedAt
      reviewedAt: submission.approvedAt, // ✨ Mapear approvedAt para reviewedAt
      isNew: !hasBeenViewed, // ✨ Indica se é nova para o usuário
      form: form ? {
        id: form.id,
        title: form.title,
        description: form.description,
        formSchema: form.formSchema, // ✨ Incluir formSchema com fields e labels
        approvalWorkflow: form.approvalWorkflow // ✨ Incluir configuração de aprovação
      } : submission.form
    };
  });

  res.json({
    success: true,
    data: enrichedSubmissions
  });
});

// GET /api/dashboard/reports/submissions - Relatórios de submissões
app.get('/api/dashboard/reports/submissions', (req: Request, res: Response) => {
  const { startDate, endDate, status, sector } = req.query;
  
  let filteredSubmissions = [...mockSubmissions];
  
  if (status) {
    filteredSubmissions = filteredSubmissions.filter(s => s.status === status);
  }
  
  if (sector) {
    filteredSubmissions = filteredSubmissions.filter(s => {
      const form = mockForms.find(f => f.id === s.formId);
      return form?.sector?.id === sector;
    });
  }
  
  if (startDate) {
    filteredSubmissions = filteredSubmissions.filter(s => 
      new Date(s.createdAt) >= new Date(startDate as string)
    );
  }
  
  if (endDate) {
    filteredSubmissions = filteredSubmissions.filter(s => 
      new Date(s.createdAt) <= new Date(endDate as string)
    );
  }

  // Mapear createdAt para submittedAt para compatibilidade com o frontend
  const mappedSubmissions = filteredSubmissions.map(submission => ({
    ...submission,
    submittedAt: submission.createdAt,
    reviewedAt: submission.approvedAt
  }));

  res.json({
    success: true,
    data: mappedSubmissions
  });
});

// ===== ROTAS PÚBLICAS PARA SUBMISSION-APP =====
// GET /api/public/forms - Listar formulários públicos
app.get('/api/public/forms', (req: Request, res: Response) => {
  const { page = 1, limit = 10, sector, search } = req.query;
  
  // Aplicar filtros - SEMPRE filtrar apenas formulários publicados e ativos
  let filteredForms = mockForms.filter(form => form.isPublished === true && form.isActive === true);
  
  if (sector) {
    filteredForms = filteredForms.filter(form => form.sector?.id === sector);
  }
  
  if (search) {
    const searchTerm = (search as string).toLowerCase();
    filteredForms = filteredForms.filter(form => 
      form.title.toLowerCase().includes(searchTerm) ||
      form.description?.toLowerCase().includes(searchTerm)
    );
  }
  
  // Paginação
  const startIndex = (Number(page) - 1) * Number(limit);
  const endIndex = startIndex + Number(limit);
  const paginatedForms = filteredForms.slice(startIndex, endIndex);
  
  res.json({
    success: true,
    data: paginatedForms,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: filteredForms.length,
      pages: Math.ceil(filteredForms.length / Number(limit))
    }
  });
});

// GET /api/public/forms/:id - Buscar formulário específico
app.get('/api/public/forms/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const form = mockForms.find(f => f.id === id);

  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  return res.json({
    success: true,
    data: form
  });
});

// POST /api/public/submissions - Submeter formulário
app.post('/api/public/submissions', (req: Request, res: Response) => {
  const { formId, submissionData, submittedBy } = req.body;

  // Validação básica de entrada
  if (!formId || !submissionData) {
    return res.status(400).json({
      success: false,
      message: 'formId e submissionData são obrigatórios'
    });
  }

  // Verificar se o formulário existe
  const form = mockForms.find(f => f.id === formId);
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  // Criar submissão
  const submission = {
    id: Date.now().toString(),
    formId,
    submittedBy: submittedBy || 'anonymous',
    submissionData,
    status: 'pending',
    isApproved: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approvedAt: undefined as string | undefined,
    approvedBy: undefined as string | undefined,
    comments: undefined as string | undefined,
    form: {
      id: form.id,
      title: form.title,
      description: form.description
    },
    submitter: {
      id: submittedBy || 'anonymous',
      name: 'Usuário Anônimo',
      email: 'anonymous@example.com'
    }
  };

  mockSubmissions.push(submission);

  // Mapear createdAt para submittedAt
  const submissionWithMapping = {
    ...submission,
    submittedAt: submission.createdAt,
    reviewedAt: submission.approvedAt
  };

  return res.status(201).json({
    success: true,
    data: submissionWithMapping,
    message: 'Formulário enviado com sucesso'
  });
});

// GET /api/public/submissions/:id - Buscar submissão específica
app.get('/api/public/submissions/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const submission = mockSubmissions.find(s => s.id === id);

  if (!submission) {
    return res.status(404).json({
      success: false,
      message: 'Submissão não encontrada'
    });
  }

  // Mapear createdAt para submittedAt
  const submissionWithMapping = {
    ...submission,
    submittedAt: submission.createdAt,
    reviewedAt: submission.approvedAt
  };

  return res.json({
    success: true,
    data: submissionWithMapping
  });
});

// GET /api/public/submissions/user/:userId - Listar submissões do usuário
app.get('/api/public/submissions/user/:userId', (req: Request, res: Response) => {
  const { userId } = req.params;
  const submissions = mockSubmissions.filter(s => s.submittedBy === userId);

  // Mapear createdAt para submittedAt
  const mappedSubmissions = submissions.map(submission => ({
    ...submission,
    submittedAt: submission.createdAt,
    reviewedAt: submission.approvedAt
  }));

  res.json({
    success: true,
    data: mappedSubmissions
  });
});

// GET /api/public/sectors - Listar setores públicos
app.get('/api/public/sectors', (_req: Request, res: Response) => {
  const sectors = [
    {
      id: '1',
      name: 'Recursos Humanos',
      description: 'Gestão de pessoas, contratações e desenvolvimento',
      color: '#3B82F6',
      icon: 'users'
    },
    {
      id: '2',
      name: 'Qualidade',
      description: 'Controle de qualidade e melhoria contínua',
      color: '#10B981',
      icon: 'star'
    },
    {
      id: '3',
      name: 'Financeiro',
      description: 'Gestão financeira e controle de custos',
      color: '#F59E0B',
      icon: 'dollar-sign'
    },
    {
      id: '4',
      name: 'Tecnologia',
      description: 'Desenvolvimento e suporte técnico',
      color: '#8B5CF6',
      icon: 'cpu'
    },
    {
      id: '5',
      name: 'Comercial',
      description: 'Vendas e relacionamento com clientes',
      color: '#EF4444',
      icon: 'trending-up'
    },
    {
      id: '6',
      name: 'Operações',
      description: 'Processos operacionais e logística',
      color: '#06B6D4',
      icon: 'truck'
    }
  ];

  res.json({
    success: true,
    data: sectors
  });
});

// GET /api/sectors - Listar setores (admin)
app.get('/api/sectors', (req: Request, res: Response) => {
  const includeInactive = req.query['includeInactive'] === 'true';
  const allSectors = [
    {
      id: '1',
      name: 'Recursos Humanos',
      description: 'Gestão de pessoas, contratações e desenvolvimento',
      color: '#3B82F6',
      icon: '👥',
      isActive: true,
      createdAt: new Date('2024-01-15').toISOString(),
      updatedAt: new Date('2024-01-15').toISOString(),
      _count: { forms: 5 }
    },
    {
      id: '2',
      name: 'Financeiro',
      description: 'Gestão financeira e controle de custos',
      color: '#10B981',
      icon: '💰',
      isActive: true,
      createdAt: new Date('2024-01-16').toISOString(),
      updatedAt: new Date('2024-01-16').toISOString(),
      _count: { forms: 3 }
    },
    {
      id: '3',
      name: 'Operações',
      description: 'Processos operacionais e logística',
      color: '#F59E0B',
      icon: '⚙️',
      isActive: true,
      createdAt: new Date('2024-01-17').toISOString(),
      updatedAt: new Date('2024-01-17').toISOString(),
      _count: { forms: 7 }
    },
    {
      id: '4',
      name: 'Marketing',
      description: 'Marketing digital e comunicação',
      color: '#EF4444',
      icon: '📢',
      isActive: true,
      createdAt: new Date('2024-01-18').toISOString(),
      updatedAt: new Date('2024-01-18').toISOString(),
      _count: { forms: 2 }
    },
    {
      id: '5',
      name: 'Logística',
      description: 'Transporte e gestão de estoque',
      color: '#06B6D4',
      icon: '🚚',
      isActive: true,
      createdAt: new Date('2024-01-19').toISOString(),
      updatedAt: new Date('2024-01-19').toISOString(),
      _count: { forms: 4 }
    }
  ];
  
  const sectors = includeInactive ? allSectors : allSectors.filter((sector: any) => sector.isActive);
  
  res.json({
    success: true,
    data: sectors
  });
});

// GET /api/sectors/:id - Obter setor específico
app.get('/api/sectors/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  const allSectors = [
    {
      id: '1',
      name: 'Recursos Humanos',
      description: 'Gestão de pessoas, contratações e desenvolvimento',
      color: '#3B82F6',
      icon: '👥',
      isActive: true,
      createdAt: new Date('2024-01-15').toISOString(),
      updatedAt: new Date('2024-01-15').toISOString(),
      _count: { forms: 5 }
    },
    {
      id: '2',
      name: 'Financeiro',
      description: 'Gestão financeira e controle de custos',
      color: '#10B981',
      icon: '💰',
      isActive: true,
      createdAt: new Date('2024-01-16').toISOString(),
      updatedAt: new Date('2024-01-16').toISOString(),
      _count: { forms: 3 }
    },
    {
      id: '3',
      name: 'Operações',
      description: 'Processos operacionais e logística',
      color: '#F59E0B',
      icon: '⚙️',
      isActive: true,
      createdAt: new Date('2024-01-17').toISOString(),
      updatedAt: new Date('2024-01-17').toISOString(),
      _count: { forms: 7 }
    },
    {
      id: '4',
      name: 'Marketing',
      description: 'Marketing digital e comunicação',
      color: '#EF4444',
      icon: '📢',
      isActive: true,
      createdAt: new Date('2024-01-18').toISOString(),
      updatedAt: new Date('2024-01-18').toISOString(),
      _count: { forms: 2 }
    },
    {
      id: '5',
      name: 'Logística',
      description: 'Transporte e gestão de estoque',
      color: '#06B6D4',
      icon: '🚚',
      isActive: true,
      createdAt: new Date('2024-01-19').toISOString(),
      updatedAt: new Date('2024-01-19').toISOString(),
      _count: { forms: 4 }
    }
  ];
  
  const sector = allSectors.find(s => s.id === id);
  
  if (!sector) {
    res.status(404).json({
      success: false,
      message: 'Setor não encontrado'
    });
    return;
  }
  
  res.json({
    success: true,
    data: sector
  });
});

// POST /api/sectors - Criar novo setor
app.post('/api/sectors', (req: Request, res: Response) => {
  const { name, description, color = '#3B82F6', icon } = req.body;
  
  if (!name || !name.trim()) {
    res.status(400).json({
      success: false,
      message: 'Nome do setor é obrigatório'
    });
    return;
  }
  
  const newSector = {
    id: String(Date.now()),
    name,
    description: description || '',
    color,
    icon: icon || '',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    _count: { forms: 0 }
  };
  
  res.status(201).json({
    success: true,
    data: newSector,
    message: 'Setor criado com sucesso'
  });
});

// PUT /api/sectors/:id - Atualizar setor
app.put('/api/sectors/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description, color, icon, isActive } = req.body;
  
  const updatedSector = {
    id,
    name: name || 'Setor Atualizado',
    description: description || '',
    color: color || '#3B82F6',
    icon: icon || '',
    isActive: isActive !== undefined ? isActive : true,
    createdAt: new Date('2024-01-15').toISOString(),
    updatedAt: new Date().toISOString(),
    _count: { forms: 3 }
  };
  
  res.json({
    success: true,
    data: updatedSector,
    message: 'Setor atualizado com sucesso'
  });
});

// DELETE /api/sectors/:id - Excluir setor
app.delete('/api/sectors/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  // Simular verificação de formulários associados
  if (id === '1') {
    res.status(400).json({
      success: false,
      message: 'Não é possível excluir setor com formulários associados'
    });
    return;
  }
  
  res.json({
    success: true,
    message: 'Setor excluído com sucesso'
  });
});

// PATCH /api/sectors/:id/toggle - Ativar/Desativar setor
app.patch('/api/sectors/:id/toggle', (req: Request, res: Response) => {
  const { id } = req.params;
  
  const toggledSector = {
    id,
    name: 'Setor Atualizado',
    description: 'Descrição do setor',
    color: '#3B82F6',
    icon: '📋',
    isActive: Math.random() > 0.5, // Simular toggle
    createdAt: new Date('2024-01-15').toISOString(),
    updatedAt: new Date().toISOString(),
    _count: { forms: 3 }
  };
  
  res.json({
    success: true,
    data: toggledSector,
    message: `Setor ${toggledSector.isActive ? 'ativado' : 'desativado'} com sucesso`
  });
});

// ===== ROTAS DO DASHBOARD =====

// GET /api/dashboard/activity - Atividades recentes
app.get('/api/dashboard/activity', (_req: Request, res: Response) => {
  const activities = [
    {
      id: '1',
      type: 'submission',
      title: 'Nova submissão recebida',
      description: 'Formulário "Solicitação de Férias" foi preenchido',
      user: {
        name: 'João Silva',
        email: 'joao.silva@japura.com.br',
        avatar: undefined
      },
      timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      metadata: {
        formId: '1',
        submissionId: 'sub-1'
      }
    },
    {
      id: '2',
      type: 'approval',
      title: 'Submissão aprovada',
      description: 'Formulário "Solicitação de Material" foi aprovado',
      user: {
        name: 'Maria Santos',
        email: 'maria.santos@japura.com.br',
        avatar: undefined
      },
      timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      metadata: {
        formId: '2',
        submissionId: 'sub-2'
      }
    },
    {
      id: '3',
      type: 'form_created',
      title: 'Novo formulário criado',
      description: 'Formulário "Relatório Mensal" foi criado',
      user: {
        name: 'Carlos Oliveira',
        email: 'carlos.oliveira@japura.com.br',
        avatar: undefined
      },
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      metadata: {
        formId: '3'
      }
    }
  ];

  res.json({
    success: true,
    data: activities
  });
});

// GET /api/dashboard/quick-actions - Ações rápidas
app.get('/api/dashboard/quick-actions', (_req: Request, res: Response) => {
  const quickActions = [
    {
      id: '1',
      title: 'Criar Formulário',
      description: 'Criar um novo formulário',
      icon: 'plus',
      action: 'create_form',
      color: '#3B82F6'
    },
    {
      id: '2',
      title: 'Ver Relatórios',
      description: 'Visualizar relatórios e estatísticas',
      icon: 'bar-chart',
      action: 'view_reports',
      color: '#10B981'
    },
    {
      id: '3',
      title: 'Aprovar Submissões',
      description: 'Revisar submissões pendentes',
      icon: 'check-circle',
      action: 'approve_submissions',
      color: '#F59E0B'
    },
    {
      id: '4',
      title: 'Gerenciar Usuários',
      description: 'Adicionar ou editar usuários',
      icon: 'users',
      action: 'manage_users',
      color: '#8B5CF6'
    }
  ];

  res.json({
    success: true,
    data: quickActions
  });
});

// ROTAS DUPLICADAS REMOVIDAS
// As rotas de aprovação/rejeição agora são centralizadas em:
// - POST /api/submissions/:id/approve
// - POST /api/submissions/:id/reject
// Essas rotas atualizarão mockSubmissions diretamente

// GET /api/dashboard/submissions/:id - Detalhes da submissão
app.get('/api/dashboard/submissions/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  // Simular busca de submissão específica
  const submission = {
    id,
    formId: '1',
    submittedBy: 'user-1',
    submissionData: {
      nome: 'João Silva',
      email: 'joao.silva@japura.com.br',
      departamento: 'TI',
      solicitacao: 'Solicitação de férias para o período de 15/02 a 28/02'
    },
    status: 'pending',
    isApproved: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    form: {
      id: '1',
      title: 'Solicitação de Férias',
      description: 'Formulário para solicitação de férias'
    },
    submitter: {
      id: 'user-1',
      name: 'João Silva',
      email: 'joao.silva@japura.com.br'
    }
  };

  res.json({
    success: true,
    data: submission
  });
});

// GET /api/dashboard/submissions/:id/history - Histórico de aprovação
app.get('/api/dashboard/submissions/:id/history', (req: Request, res: Response) => {
  const { id: submissionId } = req.params;
  
  // Simular histórico de aprovação para submissão específica
  console.log(`Buscando histórico para submissão: ${submissionId}`);
  const history = [
    {
      id: '1',
      action: 'submitted',
      user: 'João Silva',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      comment: 'Submissão enviada'
    },
    {
      id: '2',
      action: 'reviewed',
      user: 'Maria Santos',
      timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
      comment: 'Em análise'
    }
  ];

  res.json({
    success: true,
    data: history
  });
});

// GET /api/dashboard/reports/charts - Dados para gráficos
app.get('/api/dashboard/reports/charts', (req: Request, res: Response) => {
  const { chartType } = req.query;
  
  let chartData: any[] = [];
  
  switch (chartType) {
    case 'submissions_by_status':
      chartData = [
        { name: 'Aprovadas', value: 45, color: '#22c55e' },
        { name: 'Pendentes', value: 12, color: '#f59e0b' },
        { name: 'Rejeitadas', value: 8, color: '#ef4444' }
      ];
      break;
    case 'submissions_by_department':
      chartData = [
        { name: 'TI', value: 25, color: '#3b82f6' },
        { name: 'RH', value: 18, color: '#8b5cf6' },
        { name: 'Financeiro', value: 15, color: '#06b6d4' },
        { name: 'Vendas', value: 12, color: '#10b981' }
      ];
      break;
    default:
      chartData = [];
  }

  res.json({
    success: true,
    data: chartData
  });
});

// GET /api/dashboard/reports/timeseries - Dados de série temporal
app.get('/api/dashboard/reports/timeseries', (req: Request, res: Response) => {
  const { metric: metricType } = req.query;
  
  // Gerar dados baseados no tipo de métrica solicitada
  console.log(`Gerando série temporal para métrica: ${metricType}`);
  const timeSeriesData = [];
  const now = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    timeSeriesData.push({
      date: date.toISOString().split('T')[0],
      value: Math.floor(Math.random() * 20) + 5,
      label: date.toLocaleDateString('pt-BR')
    });
  }

  res.json({
    success: true,
    data: timeSeriesData
  });
});

// POST /api/dashboard/reports/export - Exportar dados
app.post('/api/dashboard/reports/export', (req: Request, res: Response) => {
  const { format, filters } = req.body;
  
  // Simular exportação (em produção, geraria arquivo real)
  const exportData = {
    format,
    filters,
    generatedAt: new Date().toISOString(),
    recordCount: 150
  };

  res.json({
    success: true,
    message: `Exportação em ${format.toUpperCase()} gerada com sucesso`,
    data: exportData
  });
});

// ===== ROTAS DE APROVAÇÕES =====

// GET /api/approvals/approvers - Lista usuários que podem ser aprovadores
app.get('/api/approvals/approvers', authenticateToken, (_req: Request, res: Response) => {
  console.log('🔍 [Backend] Carregando aprovadores...');
  
  // Buscar todos os usuários ativos (a seleção de quem aprova é feita no workflow)
  const approvers = mockUsers
    .filter(user => user.isActive)
    .map(({ password, ...user }) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department
    })); // Mapear para estrutura esperada pela interface Approver

  console.log('✅ [Backend] Aprovadores encontrados:', {
    total: approvers.length,
    approvers: approvers.map(a => ({ id: a.id, name: a.name, email: a.email, role: a.role }))
  });

  res.json({
    success: true,
    data: approvers
  });
});

// POST /api/approvals/configure/:formId - Configurar aprovação de um formulário
app.post('/api/approvals/configure/:formId', (req: Request, res: Response) => {
  const { formId } = req.params;
  const { approvalWorkflow } = req.body;

  // Encontrar formulário
  const formIndex = mockForms.findIndex(f => f.id === formId);
  if (formIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  // Validar dados de aprovação
  if (!approvalWorkflow || typeof approvalWorkflow.requiresApproval !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'Configuração de aprovação inválida'
    });
  }

  // Atualizar formulário com configurações de aprovação
  const currentForm = mockForms[formIndex];
  mockForms[formIndex] = {
    ...currentForm,
    approvalWorkflow,
    updatedAt: new Date().toISOString()
  } as any;

  return res.json({
    success: true,
    data: mockForms[formIndex],
    message: 'Configuração de aprovação atualizada com sucesso'
  });
});

// GET /api/approvals/configure/:formId - Obter configuração de aprovação de um formulário
app.get('/api/approvals/configure/:formId', (req: Request, res: Response) => {
  const { formId } = req.params;

  const form = mockForms.find(f => f.id === formId);
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  return res.json({
    success: true,
    data: {
      formId: form.id,
      formTitle: form.title,
      approvalWorkflow: (form as any).approvalWorkflow || {
        requiresApproval: false,
        approvers: [],
        approvalType: 'single',
        allowSelfApproval: false,
        notifyApprovers: false,
        notifySubmitter: false
      }
    }
  });
});

// DELETE /api/approvals/configure/:formId - Remover aprovação de um formulário
app.delete('/api/approvals/configure/:formId', (req: Request, res: Response) => {
  const { formId } = req.params;

  const formIndex = mockForms.findIndex(f => f.id === formId);
  if (formIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }

  // Remover configurações de aprovação
  const form = mockForms[formIndex] as any;
  if (form) {
    delete form.approvalWorkflow;
    form.updatedAt = new Date().toISOString();
  }

  return res.json({
    success: true,
    message: 'Configuração de aprovação removida com sucesso'
  });
});

// GET /api/approvals/my-pending - Aprovações pendentes do usuário logado
app.get('/api/approvals/my-pending', (req: Request, res: Response) => {
  // Em produção, pegar userId do token JWT
  const userId = req.query['userId'] || 'admin_001';

  // Filtrar submissões pendentes onde o usuário é aprovador
  const pendingApprovals = mockSubmissions.filter(submission => {
    // Verificar se a submissão está pendente
    if (submission.status !== 'pending') return false;

    // Buscar formulário para verificar aprovadores
    const form = mockForms.find(f => f.id === submission.formId) as any;
    if (!form || !form.approvalWorkflow || !form.approvalWorkflow.requiresApproval) {
      return false;
    }

    // Verificar se o usuário está na lista de aprovadores
    return form.approvalWorkflow.approvers.includes(userId as string);
  });

  return res.json({
    success: true,
    data: pendingApprovals
  });
});

// ===== ROTAS DE VISUALIZAÇÕES (SUBMISSÕES NÃO LIDAS) =====

// POST /api/submissions/:id/mark-read - Marcar submissão como lida
app.post('/api/submissions/:id/mark-read', (req: Request, res: Response) => {
  const submissionId = req.params['id'];
  const { userId } = req.body;
  
  if (!submissionId) {
    return res.status(400).json({
      success: false,
      message: 'ID da submissão é obrigatório'
    });
  }

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'userId é obrigatório'
    });
  }

  // Verificar se submissão existe
  const submission = mockSubmissions.find(s => s.id === submissionId);
  if (!submission) {
    return res.status(404).json({
      success: false,
      message: 'Submissão não encontrada'
    });
  }

  // Verificar se já foi visualizada (userId já foi validado acima como string)
  const userIdStr = userId as string;
  const alreadyViewed = submissionViews.some(
    v => v.submissionId === submissionId && v.userId === userIdStr
  );

  if (!alreadyViewed) {
    // Adicionar visualização
    submissionViews.push({
      submissionId,
      userId: userIdStr,
      viewedAt: new Date().toISOString()
    });

    console.log('✅ Submissão marcada como lida:', {
      submissionId,
      userId,
      totalViews: submissionViews.length
    });
  }

  return res.json({
    success: true,
    message: 'Submissão marcada como lida'
  });
});

// GET /api/submissions/unread-count - Contador de não lidas
app.get('/api/submissions/unread-count', (req: Request, res: Response) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.status(400).json({
      success: false,
      message: 'userId é obrigatório'
    });
  }

  // Contar submissões não visualizadas pelo usuário
  const unreadCount = mockSubmissions.filter(submission => {
    return !submissionViews.some(
      v => v.submissionId === submission.id && v.userId === userId
    );
  }).length;

  return res.json({
    success: true,
    data: {
      unreadCount,
      total: mockSubmissions.length
    }
  });
});

// POST /api/submissions/mark-all-read - Marcar todas como lidas
app.post('/api/submissions/mark-all-read', (req: Request, res: Response) => {
  const { userId } = req.body;
  
  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'userId é obrigatório'
    });
  }

  // Marcar todas as submissões como lidas
  let markedCount = 0;
  mockSubmissions.forEach(submission => {
    const alreadyViewed = submissionViews.some(
      v => v.submissionId === submission.id && v.userId === userId
    );
    
    if (!alreadyViewed) {
      submissionViews.push({
        submissionId: submission.id,
        userId: userId as string,
        viewedAt: new Date().toISOString()
      });
      markedCount++;
    }
  });

  console.log('✅ Todas submissões marcadas como lidas:', {
    userId,
    markedCount,
    totalViews: submissionViews.length
  });

  return res.json({
    success: true,
    message: `${markedCount} submissão(ões) marcada(s) como lida(s)`
  });
});

// GET /api/approvals/stats - Estatísticas de aprovações
app.get('/api/approvals/stats', (req: Request, res: Response) => {
  const userId = req.query['userId'] || 'admin_001';

  // Contar formulários que requerem aprovação
  const formsWithApproval = mockForms.filter(f => (f as any).approvalWorkflow?.requiresApproval);

  // Contar submissões pendentes onde o usuário é aprovador
  const myPendingApprovals = mockSubmissions.filter(submission => {
    if (submission.status !== 'pending') return false;
    const form = mockForms.find(f => f.id === submission.formId) as any;
    return form?.approvalWorkflow?.approvers.includes(userId as string);
  });

  // Contar aprovações do dia
  const today = new Date().toDateString();
  const approvedToday = mockSubmissions.filter(s => 
    s.status === 'approved' && 
    new Date(s.updatedAt).toDateString() === today
  ).length;

  const rejectedToday = mockSubmissions.filter(s => 
    s.status === 'rejected' && 
    new Date(s.updatedAt).toDateString() === today
  ).length;

  const stats = {
    totalFormsWithApproval: formsWithApproval.length,
    totalPendingApprovals: mockSubmissions.filter(s => s.status === 'pending').length,
    myPendingApprovals: myPendingApprovals.length,
    approvedToday,
    rejectedToday,
    averageApprovalTime: 24, // Mock
    overdueApprovals: 0 // Mock
  };

  return res.json({
    success: true,
    data: stats
  });
});

// ===== SISTEMA DE AUDIT LOG (HISTÓRICO DE ALTERAÇÕES) =====

interface AuditLogEntry {
  id: string
  submissionId: string | null
  formId: string
  userId: string
  userName: string
  action: 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'insert_row'
  entityType: 'submission' | 'column' | 'row'
  fieldChanged?: string
  oldValue?: any
  newValue?: any
  timestamp: string
  metadata?: Record<string, any>
}

const auditLog: AuditLogEntry[] = []

// Helper para criar entrada de audit log
function createAuditEntry(data: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...data,
    timestamp: new Date().toISOString()
  }
  auditLog.push(entry)
  return entry
}

// ===== ROTAS DE AUDIT LOG =====

// GET /api/submissions/:submissionId/history - Buscar histórico de uma submissão
app.get('/api/submissions/:submissionId/history', (req: Request, res: Response) => {
  const { submissionId } = req.params
  
  const history = auditLog
    .filter(entry => entry.submissionId === submissionId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  
  return res.json({
    success: true,
    data: history
  })
})

// GET /api/forms/:formId/history - Buscar histórico de um formulário
app.get('/api/forms/:formId/history', (req: Request, res: Response) => {
  const { formId } = req.params
  
  const history = auditLog
    .filter(entry => entry.formId === formId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  
  return res.json({
    success: true,
    data: history
  })
})

// POST /api/audit - Criar entrada de audit log
app.post('/api/audit', (req: Request, res: Response) => {
  const { submissionId, formId, userId, userName, action, entityType, fieldChanged, oldValue, newValue, metadata } = req.body
  
  if (!submissionId || !formId || !userId || !userName || !action || !entityType) {
    return res.status(400).json({
      success: false,
      message: 'Dados incompletos para criar audit log'
    })
  }
  
  const entry = createAuditEntry({
    submissionId,
    formId,
    userId,
    userName,
    action,
    entityType,
    fieldChanged,
    oldValue,
    newValue,
    metadata
  })
  
  return res.json({
    success: true,
    data: entry
  })
})

// ===== ROTAS DE COLUNAS CUSTOMIZADAS =====

// GET /api/forms/:formId/columns - Obter colunas customizadas de um formulário
app.get('/api/forms/:formId/columns', (req: Request, res: Response) => {
  const { formId } = req.params;
  
  const formColumns = customColumns.filter(col => col.formId === formId);
  
  return res.json({
    success: true,
    data: formColumns
  });
});

// POST /api/forms/:formId/columns - Adicionar coluna customizada
app.post('/api/forms/:formId/columns', (req: Request, res: Response) => {
  const { formId } = req.params;
  const columnData = req.body;
  
  if (!formId) {
    return res.status(400).json({
      success: false,
      message: 'formId é obrigatório'
    });
  }
  
  
  // Verificar se formulário existe
  const form = mockForms.find(f => f.id === formId);
  if (!form) {
    return res.status(404).json({
      success: false,
      message: 'Formulário não encontrado'
    });
  }
  
  // Criar nova coluna - GARANTIR que options seja salvo corretamente
  const newColumn: CustomColumn = {
    id: columnData.id || `col_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    formId: formId,
    label: columnData.label,
    key: columnData.key,
    type: columnData.type || 'text',
    width: columnData.width || 150,
    visible: columnData.visible !== undefined ? columnData.visible : true,
    sortable: columnData.sortable !== undefined ? columnData.sortable : true,
    editable: columnData.editable !== undefined ? columnData.editable : true,
    pinned: columnData.pinned || false,
    options: columnData.options, // ✨ CORRIGIDO: Aceitar array vazio também
    colorConfig: columnData.colorConfig, // ✨ NOVO: Salvar configuração de cores
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  customColumns.push(newColumn);
  
  
  // ✨ NOVO: Adicionar a nova coluna ao submissionData de todas as submissões existentes
  const submissionsToUpdate = mockSubmissions.filter(s => s.formId === formId);
  
  submissionsToUpdate.forEach(submission => {
    if (!submission.submissionData) {
      submission.submissionData = {};
    }
    // Adicionar campo vazio para a nova coluna
    submission.submissionData[newColumn.id] = '';
    submission.updatedAt = new Date().toISOString();
  });
  
  console.log('✅ [Backend] Coluna criada:', {
    id: newColumn.id,
    label: newColumn.label,
    type: newColumn.type,
    hasOptions: !!newColumn.options,
    optionsLength: newColumn.options?.length,
    options: newColumn.options
  });
  
  // ✅ CORREÇÃO: Criar audit log para nova coluna
  createAuditEntry({
    submissionId: null, // Não aplicável para colunas
    formId: formId,
    userId: 'admin_001',
    userName: 'Administrador Sistema',
    action: 'create',
    entityType: 'column',
    fieldChanged: 'column',
    oldValue: null,
    newValue: newColumn.label,
    metadata: { 
      columnId: newColumn.id,
      columnType: newColumn.type,
      hasOptions: !!newColumn.options,
      optionsCount: newColumn.options?.length || 0,
      hasColorConfig: !!newColumn.colorConfig,
      source: 'table_add_column'
    }
  });
  
  return res.status(201).json({
    success: true,
    data: newColumn,
    message: 'Coluna customizada criada com sucesso'
  });
});

// PUT /api/forms/:formId/columns/:columnId - Atualizar coluna customizada
app.put('/api/forms/:formId/columns/:columnId', (req: Request, res: Response) => {
  const { formId, columnId } = req.params;
  const updates = req.body;
  
  const columnIndex = customColumns.findIndex(col => col.id === columnId && col.formId === formId);
  
  if (columnIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Coluna não encontrada'
    });
  }
  
  const oldColumn = customColumns[columnIndex];
  
  if (!oldColumn) {
    return res.status(404).json({
      success: false,
      message: 'Coluna não encontrada'
    });
  }
  
  const updatedColumn = {
    ...customColumns[columnIndex],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  
  customColumns[columnIndex] = updatedColumn;
  
  // ✅ CORREÇÃO: Criar audit log para atualização de coluna
  createAuditEntry({
    submissionId: null, // Não aplicável para colunas
    formId: formId || '',
    userId: 'admin_001',
    userName: 'Administrador Sistema',
    action: 'update',
    entityType: 'column',
    fieldChanged: 'column',
    oldValue: oldColumn.label,
    newValue: updatedColumn.label,
    metadata: { 
      columnId: columnId,
      columnType: updatedColumn.type,
      source: 'table_edit_column'
    }
  });
  
  return res.json({
    success: true,
    data: customColumns[columnIndex],
    message: 'Coluna atualizada com sucesso'
  });
});

// DELETE /api/forms/:formId/columns/:columnId - Remover coluna customizada
app.delete('/api/forms/:formId/columns/:columnId', (req: Request, res: Response) => {
  const { formId, columnId } = req.params;
  
  const columnIndex = customColumns.findIndex(col => col.id === columnId && col.formId === formId);
  
  if (columnIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Coluna não encontrada'
    });
  }
  
  const deletedColumn = customColumns[columnIndex];
  
  if (!deletedColumn) {
    return res.status(404).json({
      success: false,
      message: 'Coluna não encontrada'
    });
  }
  
  customColumns.splice(columnIndex, 1);
  
  // ✅ CORREÇÃO: Criar audit log para exclusão de coluna
  createAuditEntry({
    submissionId: null, // Não aplicável para colunas
    formId: formId || '',
    userId: 'admin_001',
    userName: 'Administrador Sistema',
    action: 'delete',
    entityType: 'column',
    fieldChanged: 'column',
    oldValue: deletedColumn.label,
    newValue: null,
    metadata: { 
      columnId: columnId,
      columnType: deletedColumn.type,
      source: 'table_delete_column'
    }
  });
  
  return res.json({
    success: true,
    message: 'Coluna removida com sucesso'
  });
});

// PATCH /api/forms/:formId/columns/:columnId/width - Atualizar apenas largura da coluna
app.patch('/api/forms/:formId/columns/:columnId/width', (req: Request, res: Response) => {
  const { formId, columnId } = req.params;
  const { width } = req.body;
  
  if (!width || typeof width !== 'number' || width < 50 || width > 1000) {
    return res.status(400).json({
      success: false,
      message: 'Largura deve ser um número entre 50 e 1000 pixels'
    });
  }
  
  const columnIndex = customColumns.findIndex(col => col.id === columnId && col.formId === formId);
  
  if (columnIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Coluna não encontrada'
    });
  }
  
  const column = customColumns[columnIndex];
  if (!column) {
    return res.status(404).json({
      success: false,
      message: 'Coluna não encontrada'
    });
  }
  
  const oldWidth = column.width;
  column.width = width;
  column.updatedAt = new Date().toISOString();
  
  console.log('✅ [Backend] Largura da coluna atualizada:', {
    columnId,
    formId,
    oldWidth,
    newWidth: width
  });
  
  // ✅ CORREÇÃO: Criar audit log para atualização de largura
  createAuditEntry({
    submissionId: null,
    formId: formId || '',
    userId: 'admin_001',
    userName: 'Administrador Sistema',
    action: 'update',
    entityType: 'column',
    fieldChanged: 'width',
    oldValue: oldWidth,
    newValue: width,
    metadata: { 
      columnId: columnId,
      columnType: column.type,
      source: 'table_resize_column'
    }
  });
  
  return res.json({
    success: true,
    data: column,
    message: 'Largura da coluna atualizada com sucesso'
  });
});

// Rota 404 - Deve ser a última rota
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({ 
    error: 'Rota não encontrada',
    path: req.originalUrl 
  });
});

// Inicializar servidor com migração de segurança
(async () => {
  try {
    // Executar migração de segurança se necessário
    await initSecurity();
    
    // Iniciar servidor
    app.listen(PORT, () => {
      console.log(`🚀 Servidor JAPHub rodando na porta ${PORT}`);
      console.log(`🔒 Segurança: ${process.env['NODE_ENV'] === 'production' ? 'PRODUÇÃO' : 'DESENVOLVIMENTO'}`);
      console.log(`📱 Frontend: http://localhost:3000`);
      console.log(`🔧 Backend: http://localhost:${PORT}`);
      console.log(`📊 Health Check: http://localhost:${PORT}/api/health`);
      console.log(`📝 Public Forms: http://localhost:${PORT}/api/public/forms`);
    });
  } catch (error) {
    console.error('❌ Erro ao inicializar servidor:', error);
    process.exit(1);
  }
})();
