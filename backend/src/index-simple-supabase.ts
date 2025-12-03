import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Carregar variáveis de ambiente
dotenv.config();

const app = express();
const PORT = process.env['PORT'] || 3001;

// Inicializar Prisma
const prisma = new PrismaClient();

// Middleware de segurança
app.use(helmet());
app.use(cors({
  origin: process.env['FRONTEND_URL'] || 'http://localhost:3000',
  credentials: true
}));

// Middleware de compressão
app.use(compression());

// Middleware para parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rota de health check
app.get('/api/health', (_req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Rota de teste do Supabase
app.get('/api/test-supabase', async (_req, res) => {
  try {
    // Testar conexão com Supabase
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true
      },
      take: 5
    });

    res.json({
      success: true,
      message: 'Conexão com Supabase funcionando!',
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao conectar com Supabase',
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
});

// Rota de usuários
app.get('/api/users', async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        department: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar usuários',
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
});

// Rota de formulários
app.get('/api/forms', async (_req, res) => {
  try {
    const forms = await prisma.form.findMany({
      select: {
        id: true,
        title: true,
        description: true,
        isPublished: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      success: true,
      data: forms
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar formulários',
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
});

// Rota de submissões
app.get('/api/submissions', async (_req, res) => {
  try {
    const submissions = await prisma.formSubmission.findMany({
      select: {
        id: true,
        status: true,
        isApproved: true,
        createdAt: true,
        form: {
          select: {
            id: true,
            title: true
          }
        },
        submitter: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      success: true,
      data: submissions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar submissões',
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔗 Teste Supabase: http://localhost:${PORT}/api/test-supabase`);
  console.log(`👥 Usuários: http://localhost:${PORT}/api/users`);
  console.log(`📝 Formulários: http://localhost:${PORT}/api/forms`);
  console.log(`📋 Submissões: http://localhost:${PORT}/api/submissions`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Encerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Encerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});
