import { Router } from 'express';
import { Request, Response } from 'express';

const router = Router();

// GET /api/admin/dashboard
router.get('/dashboard', (_req: Request, res: Response) => {
  const dashboardData = {
    stats: {
      totalForms: 12,
      totalSubmissions: 156,
      pendingSubmissions: 8,
      approvedSubmissions: 148,
      totalUsers: 24,
      activeUsers: 22
    },
    recentActivity: [
      {
        id: '1',
        type: 'submission',
        message: 'Nova submissão no formulário "Expedição"',
        timestamp: '2024-01-15T10:30:00Z',
        user: 'Maria Santos'
      },
      {
        id: '2',
        type: 'approval',
        message: 'Formulário "Entrega" aprovado por João Silva',
        timestamp: '2024-01-15T09:15:00Z',
        user: 'João Silva'
      },
      {
        id: '3',
        type: 'form',
        message: 'Novo formulário "Checklist de Carga" criado',
        timestamp: '2024-01-15T08:45:00Z',
        user: 'Administrador'
      }
    ],
    charts: {
      submissionsPerMonth: [
        { month: 'Jan', submissions: 45 },
        { month: 'Feb', submissions: 52 },
        { month: 'Mar', submissions: 48 },
        { month: 'Apr', submissions: 61 },
        { month: 'May', submissions: 55 },
        { month: 'Jun', submissions: 67 }
      ],
      formsByDepartment: [
        { department: 'Logística', forms: 5 },
        { department: 'Financeiro', forms: 3 },
        { department: 'RH', forms: 2 },
        { department: 'Comercial', forms: 2 }
      ]
    }
  };

  res.json({
    success: true,
    data: dashboardData
  });
});

// GET /api/admin/settings
router.get('/settings', (_req: Request, res: Response) => {
  const settings = {
    company: {
      name: 'Japurá Pneus',
      logo: '',
      primaryColor: '#000000',
      secondaryColor: '#808080'
    },
    email: {
      smtpHost: 'smtp.gmail.com',
      smtpPort: 587,
      smtpUser: '',
      smtpSecure: true
    },
    system: {
      maxFileSize: 10485760, // 10MB
      allowedFileTypes: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
      sessionTimeout: 3600, // 1 hour
      backupFrequency: 'daily'
    }
  };

  res.json({
    success: true,
    data: settings
  });
});

// PUT /api/admin/settings
router.put('/settings', (req: Request, res: Response) => {
  const { company, email, system } = req.body;

  const updatedSettings = {
    company,
    email,
    system,
    updatedAt: new Date().toISOString()
  };

  res.json({
    success: true,
    data: updatedSettings,
    message: 'Configurações atualizadas com sucesso'
  });
});

// GET /api/admin/logs
router.get('/logs', (req: Request, res: Response) => {
  const { page = 1, limit = 50 } = req.query;

  const logs = [
    {
      id: '1',
      timestamp: '2024-01-15T10:30:00Z',
      level: 'info',
      message: 'Usuário admin@japura.com.br fez login',
      ip: '192.168.1.100',
      userAgent: 'Mozilla/5.0...'
    },
    {
      id: '2',
      timestamp: '2024-01-15T10:25:00Z',
      level: 'warn',
      message: 'Tentativa de login com credenciais inválidas',
      ip: '192.168.1.105',
      userAgent: 'Mozilla/5.0...'
    },
    {
      id: '3',
      timestamp: '2024-01-15T10:20:00Z',
      level: 'error',
      message: 'Erro ao processar upload de arquivo',
      ip: '192.168.1.102',
      userAgent: 'Mozilla/5.0...'
    }
  ];

  res.json({
    success: true,
    data: {
      logs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: logs.length,
        pages: Math.ceil(logs.length / Number(limit))
      }
    }
  });
});

// POST /api/admin/backup
router.post('/backup', (_req: Request, res: Response) => {
  const backup = {
    id: Date.now().toString(),
    filename: `japhub-backup-${new Date().toISOString().split('T')[0]}.sql`,
    size: '2.5MB',
    createdAt: new Date().toISOString(),
    status: 'completed'
  };

  res.json({
    success: true,
    data: backup,
    message: 'Backup criado com sucesso'
  });
});

export { router as adminRoutes };
