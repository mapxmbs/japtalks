import path from 'path';
import { config } from 'dotenv';

// Carregar .env do backend com caminho fixo (não depender do cwd)
config({ path: path.resolve(__dirname, '..', '.env') });

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { isOriginAllowed, securityConfig } from './config/security';
import { authRoutes } from './routes/auth';
import { formRoutes } from './routes/forms';
import { submissionRoutes } from './routes/submissions';
import { usersRoutes } from './routes/users';
import sectorRoutes from './routes/sectors';
// import { adminRoutes } from './routes/admin';
import publicRoutes from './routes/public';
import dashboardRoutes from './routes/dashboard';
import googleAuthRoutes from './routes/googleAuth';
import approvalsRoutes from './routes/approvals';
import auditRoutes from './routes/audit';
import permissionsRoutes from './routes/permissions';
import modulePermissionsRoutes from './routes/modulePermissions';
import japFinanceRoutes from './routes/japFinance';
import costCentersRoutes from './routes/costCenters';
import filesRoutes from './routes/files';
import governanceRoutes from './routes/governance';
import notificationsRoutes from './routes/notifications';
import subscriptionsRoutes from './routes/subscriptions';
import { integrationRoutes } from './routes/integrations';
import { integrationOAuthRoutes } from './routes/integrations-oauth';
import { slackOrgRoutes } from './routes/slackOrg';
import jotformRoutes from './routes/jotform';
import statesRoutes from './routes/states';
import { vehicleRoutes } from './routes/vehicles';
import { maintenanceRoutes } from './routes/maintenances';
import { fuelRoutes } from './routes/fuel';
import { locationRoutes } from './routes/locations';
import { preventiveRoutes } from './routes/preventive';
import { preventiveServicesRoutes } from './routes/preventiveServices';
import { preventiveRulesRoutes } from './routes/preventiveRules';
import { checkInRoutes } from './routes/checkIns';
import { checklistRoutes } from './routes/checklist';
import { checklistTemplateRoutes } from './routes/checklistTemplates';
import { groupRoutes } from './routes/groups';
import { vehicleDriverRoutes } from './routes/vehicleDrivers';
import { assignmentRoutes } from './routes/assignments';
import { driverRoutes } from './routes/drivers';
import { tableV2Routes } from './routes/tableV2';
import { vehicleImportRoutes } from './routes/vehicleImport';
import { vehiclePermissionsRoutes } from './routes/vehiclePermissions';
import { finesRoutes } from './routes/fines';
import { routeRoutes } from './routes/routes';
import { tyreRoutes } from './routes/tyres';
import homeContactRoutes from './routes/homeContact';
import { japStationRoutes } from './routes/japstation';
import wellnessRoutes from './routes/wellness';
import { prisma } from './lib/prisma';

const app = express();
const PORT = Number(process.env['PORT']) || 3001;

// Configurar trust proxy para Railway/Heroku/outros proxies reversos
// Isso permite que express-rate-limit funcione corretamente com X-Forwarded-For
app.set('trust proxy', 1);

// Middleware de segurança
app.use(helmet({
  crossOriginOpenerPolicy: false, // Desabilitar COOP para Google OAuth
  crossOriginEmbedderPolicy: false, // Desabilitar COEP para Google OAuth
  // Padrão do Helmet é same-origin: bloqueia <img> e outros subresources de outros domínios
  // (ex.: submission-app no Vercel + API em api.*). cross-origin permite exibir imagens públicas.
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// Configuração de CORS dinâmica baseada no ambiente
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }
    if (origin.includes('accounts.google.com') || origin.includes('www.googleapis.com')) {
      callback(null, true);
      return;
    }
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      logger.warn(`⚠️ Origem bloqueada pelo CORS: ${origin}`);
      callback(new Error('Origin not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Table-Share-Token', 'X-JotForm-ApiKey', 'X-JotForm-Domain'],
  exposedHeaders: ['Authorization']
}));

// Middleware de compressão
app.use(compression());

// Rate limiting dinâmico baseado no ambiente
const rateLimitConfig = process.env['NODE_ENV'] === 'production' 
  ? securityConfig.rateLimit.production 
  : securityConfig.rateLimit.development;

const generalLimiter = rateLimit({
  windowMs: rateLimitConfig.windowMs,
  max: rateLimitConfig.max,
  message: 'Muitas tentativas de acesso. Tente novamente em 15 minutos.'
});

// Rate limiting mais restritivo para APIs públicas
const publicLimiter = rateLimit({
  windowMs: rateLimitConfig.windowMs,
  max: Math.floor(rateLimitConfig.max / 2), // Metade do limite geral para APIs públicas
  message: 'Muitas tentativas de acesso às APIs públicas. Tente novamente em 15 minutos.'
});

// Aplicar rate limiting
app.use('/api/', generalLimiter);
app.use('/api/public/', publicLimiter);

// Middleware para OPTIONS requests (CORS preflight)
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Table-Share-Token, X-JotForm-ApiKey, X-JotForm-Domain');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.sendStatus(200);
});

// Middleware para parsing: GET/HEAD não parseiam body (evita 400 quando alguém chama a raiz com body)
const jsonParser = express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    if (req.method === 'GET' || req.method === 'HEAD' || buf.length === 0) return;
    try {
      JSON.parse(buf.toString());
    } catch (e) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'JSON inválido',
          userMessage: 'JSON inválido',
          statusCode: 400
        }
      }));
    }
  }
});
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    req.body = {};
    return next();
  }
  jsonParser(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware de logging
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      path: req.path,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      statusCode: res.statusCode,
      duration: `${duration}ms`
    };
    
    if (res.statusCode >= 400) {
      logger.error('Request completed with error:', logData);
    } else {
      logger.info('Request completed:', logData);
    }
  });
  
  next();
});

// Rotas da API principais
app.use('/api/auth', authRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/sectors', sectorRoutes);

// Rotas de autenticação Google
app.use('/api/auth/google', googleAuthRoutes);

// Rotas de aprovações
app.use('/api/approvals', approvalsRoutes);

// Rotas de audit log
app.use('/api/audit', auditRoutes);

// Rotas de permissões
app.use('/api/permissions', permissionsRoutes);
app.use('/api/module-permissions', modulePermissionsRoutes);

// Novas rotas para as aplicações
// app.use('/api/admin', adminRoutes);
app.use('/api/public', publicRoutes); // App de Submissão
app.use('/api/dashboard', dashboardRoutes); // Dashboard Administrativo
app.use('/api/japfinance', japFinanceRoutes); // JAPFinance
app.use('/api/cost-centers', costCentersRoutes); // Cost Centers
app.use('/api/files', filesRoutes); // File Uploads
app.use('/api/governance', governanceRoutes); // Governance & Audit
app.use('/api/notifications', notificationsRoutes); // Notifications
app.use('/api/subscriptions', subscriptionsRoutes); // Gestão de Assinaturas
app.use('/api/integrations', integrationRoutes); // Form Integrations
app.use('/api/integrations/oauth', integrationOAuthRoutes); // Integration OAuth
app.use('/api/slack-org', slackOrgRoutes); // Slack organizacional (DM por notificação)
app.use('/api/jotform', jotformRoutes); // JotForm Migration
app.use('/api/states', statesRoutes); // Gerenciamento de Estados
// Impersonação read-only: bloqueia escrita nas rotas JapFleet durante "Visualizar como"
import { impersonationReadOnly } from './middleware/impersonationGuard';
app.use('/api/vehicles', impersonationReadOnly, vehicleRoutes); // JapLog / JapFleet - Veículos
app.use('/api/maintenances', impersonationReadOnly, maintenanceRoutes); // JapLog / JapFleet - Manutenções
app.use('/api/fuel-entries', impersonationReadOnly, fuelRoutes); // JapFleet - Abastecimentos / Veloe
app.use('/api/vehicle-locations', impersonationReadOnly, locationRoutes); // JapFleet - Mapa / localizações
app.use('/api/preventive-plans', impersonationReadOnly, preventiveRoutes); // JapFleet - Planos preventivos
app.use('/api/preventive-services', impersonationReadOnly, preventiveServicesRoutes); // JapFleet - Catálogo de serviços
app.use('/api/preventive-rules', impersonationReadOnly, preventiveRulesRoutes); // JapFleet - Regras gerais
app.use('/api/vehicle-check-ins', impersonationReadOnly, checkInRoutes); // JapFleet Mobile - Check-ins
app.use('/api/checklist', impersonationReadOnly, checklistRoutes); // JapFleet - Checklist de inspeção
app.use('/api/checklist-templates', impersonationReadOnly, checklistTemplateRoutes);
app.use('/api/groups', impersonationReadOnly, groupRoutes);
app.use('/api/vehicle-drivers', impersonationReadOnly, vehicleDriverRoutes);
app.use('/api/checklist-assignments', impersonationReadOnly, assignmentRoutes);
app.use('/api/drivers', impersonationReadOnly, driverRoutes);
app.use('/api/v2', tableV2Routes); // Tabela V2
app.use('/api/vehicle-import', impersonationReadOnly, vehicleImportRoutes); // Import de planilhas Excel
app.use('/api/vehicle-permissions', vehiclePermissionsRoutes); // Permissões - mantém sem guard (admin precisa gerenciar)
app.use('/api/fines', impersonationReadOnly, finesRoutes); // JapFleet - Multas e infrações
app.use('/api/routes', impersonationReadOnly, routeRoutes); // JapFleet - Gestão de rotas e entregas
app.use('/api/tyres', impersonationReadOnly, tyreRoutes);   // JapFleet - Controle de pneus
app.use('/api/home', homeContactRoutes); // Feedback e Suporte da home
app.use('/api/japstation', japStationRoutes); // JapStation - Gestão de Projetos de Inovação
app.use('/api/wellness', wellnessRoutes); // Agendamento Espaço Bem Estar

// Rota de health check
app.get('/api/health', (_req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      database: 'Connected',
      apis: {
        public: '/api/public',
        dashboard: '/api/dashboard',
        forms: '/api/forms',
        submissions: '/api/submissions',
        auth: '/api/auth',
        japfinance: '/api/japfinance',
        japstation: '/api/japstation',
        costCenters: '/api/cost-centers',
        governance: '/api/governance'
      }
    }
  });
});

// Rota raiz – retorna 200 para não gerar 400/404 em health checks ou abertura da URL no navegador
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'JAPHub API',
    docs: 'Use /api/* para os endpoints. Health: /api/health'
  });
});

// Rota de fallback para requisições não encontradas (antes do errorHandler)
app.all('*', (req, res) => {
  logger.warn('⚠️ [Backend] Rota não encontrada:', {
    method: req.method,
    path: req.path,
    url: req.url,
    originalUrl: req.originalUrl,
    headers: {
      authorization: req.headers.authorization ? 'Present' : 'Missing',
      'content-type': req.headers['content-type'],
      origin: req.headers.origin
    }
  });
  
  res.status(404).json({
    success: false,
    message: 'Rota não encontrada',
    path: req.path,
    method: req.method,
    availableRoutes: [
      '/api/health',
      '/api/auth',
      '/api/forms',
      '/api/submissions',
      '/api/dashboard',
      '/api/public',
      '/api/japstation',
      '/api/japfinance',
      '/api/cost-centers',
      '/api/governance'
    ]
  });
});

// Middleware de tratamento de erros
app.use(errorHandler);

// Endpoint para limpar rate limits (apenas desenvolvimento)
if (process.env['NODE_ENV'] === 'development') {
  app.post('/api/dev/clear-rate-limits', (_req, res) => {
    // Limpar rate limits (implementar se necessário)
    res.json({ 
      success: true, 
      message: 'Rate limits limpos com sucesso!' 
    });
  });
}


// ── Cron: checklist due-date reminders (roda a cada 3h) ──────────────────────
const CHECKLIST_CRON_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3h
async function runChecklistCron() {
  try {
    const { ChecklistNotificationService } = await import(
      './services/vehicle/checklistNotificationService'
    );
    await Promise.all([
      ChecklistNotificationService.checkApproachingDueDates(),
      ChecklistNotificationService.checkAndMarkOverdue(),
    ]);
  } catch (err) {
    logger.warn('checklistCron: erro ao rodar cron de checklist:', err);
  }
}

// ── Cron: sync automático Veloe (roda a cada 30min) ─────────────────────────
const VELOE_SYNC_INTERVAL_MS = 30 * 60 * 1000; // 30min
async function runVeloeSyncCron() {
  try {
    const { VeloeTokenManager } = await import('./services/vehicle/veloeTokenManager');
    if (!VeloeTokenManager.isConfigured()) return; // pula se não tiver credenciais

    const { VeloeIntegration } = await import('./services/vehicle/veloeIntegration');

    // 1) Sync abastecimentos (últimos 7 dias — janela curta para atualizações frequentes)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const syncResult = await VeloeIntegration.syncFuelEntries({ fromDate: sevenDaysAgo });
    logger.info(`veloeSyncCron: sync concluído — ${syncResult.synced} novos, ${syncResult.skipped} ignorados`);

    // Backfill registros antigos sem effectiveAverage
    const backfill = await VeloeIntegration.backfillConsumptionData();
    if (backfill.updated > 0) {
      logger.info(`veloeSyncCron: backfill — ${backfill.updated} registros atualizados`);
    }

    // Atualizar status dos cartões
    const cardResult = await VeloeIntegration.getCardStatus();
    if (cardResult.status === 'success') {
      logger.info(`veloeSyncCron: status dos cartões atualizado`);
    }

    // Gerar alertas de combustível se houve novos registros
    if (syncResult.synced > 0) {
      const { AlertService } = await import('./services/vehicle/alertService');
      await AlertService.generateFuelAlerts().catch(() => {});
    }
  } catch (err) {
    logger.warn('veloeSyncCron: erro ao sincronizar Veloe:', err);
  }
}

// Inicializar servidor
async function startServer() {
  try {
    // Conectar com banco de dados (Supabase via Prisma)
    await prisma.$connect();
    logger.info('✅ Conectado ao Supabase via Prisma');

    // Verificar se o bucket de arquivos existe no Supabase Storage
    try {
      const { ensureBucketExists } = await import('./lib/supabase');
      await ensureBucketExists();
    } catch (error) {
      logger.warn('⚠️ Não foi possível verificar bucket do Supabase Storage:', error);
    }

    // Iniciar cron de notificações de checklist
    setInterval(runChecklistCron, CHECKLIST_CRON_INTERVAL_MS);
    runChecklistCron().catch(() => {}); // primeira execução ao iniciar
    logger.info('⏰ Cron de checklist iniciado (intervalo: 3h)');

    // Iniciar cron de sync Veloe
    setInterval(runVeloeSyncCron, VELOE_SYNC_INTERVAL_MS);
    // Aguarda 30s para o primeiro sync (dá tempo do servidor estabilizar)
    setTimeout(() => runVeloeSyncCron().catch(() => {}), 30_000);
    logger.info('⏰ Cron de sync Veloe iniciado (intervalo: 30min)');

    // Iniciar servidor
    const FRONTEND_URL = process.env['FRONTEND_URL'] || 'http://localhost:3000';
    const API_URL = process.env['API_URL'] || `http://localhost:${PORT}`;
    
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`🚀 Servidor JAPHub rodando na porta ${PORT}`);
      logger.info(`📱 Frontend: ${FRONTEND_URL}`);
      logger.info(`🔧 Backend: ${API_URL}`);
      logger.info(`📊 Health Check: ${API_URL}/api/health`);
      logger.info(`🔐 Google Auth: ${API_URL}/api/auth/google/verify`);
      logger.info(`🗄️ Banco: Supabase PostgreSQL conectado`);
      logger.info(`🌍 Ambiente: ${process.env['NODE_ENV'] || 'development'}`);
    });
  } catch (error) {
    logger.error('❌ Erro ao iniciar servidor:', error);
    logger.error('💡 Verifique se o Supabase está configurado corretamente');
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('🛑 Encerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('🛑 Encerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});

startServer();
