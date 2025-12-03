import express from 'express';
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = express.Router();

// GET /api/approvals/approvers - Lista usuários que podem ser aprovadores
router.get('/approvers', authenticateToken, async (_req: Request, res: Response) => {
  try {
    logger.info('🔍 [Backend] Carregando aprovadores...');
    
    // Buscar todos os usuários ativos
    const users = await prisma.user.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true
      }
    });
    
    logger.info('✅ [Backend] Aprovadores encontrados:', {
      total: users.length,
      approvers: users.map(a => ({ id: a.id, name: a.name, email: a.email, role: a.role }))
    });
    
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    logger.error('Erro ao buscar aprovadores:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/approvals/configure/:formId - Configurar aprovação de um formulário
router.post('/configure/:formId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { approvalWorkflow } = req.body;
    
    if (!formId) {
      return res.status(400).json({
        success: false,
        message: 'formId é obrigatório'
      });
    }
    
    const formIdString = formId as string;
    
    // Verificar se formulário existe
    const form = await prisma.form.findUnique({
      where: { id: formIdString }
    });
    
    if (!form) {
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
    // Nota: approvalWorkflow pode ser armazenado no formSchema ou em uma tabela separada
    // Por enquanto, vamos armazenar no formSchema como metadata
    const currentFormSchema = form.formSchema as any;
    const updatedFormSchema = {
      ...currentFormSchema,
      approvalWorkflow
    };
    
    const updatedForm = await prisma.form.update({
      where: { id: formIdString },
      data: {
        formSchema: updatedFormSchema
      }
    });
    
    return res.json({
      success: true,
      data: updatedForm,
      message: 'Configuração de aprovação atualizada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao configurar aprovação:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/approvals/configure/:formId - Obter configuração de aprovação de um formulário
router.get('/configure/:formId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    
    if (!formId) {
      return res.status(400).json({
        success: false,
        message: 'formId é obrigatório'
      });
    }
    
    const formIdString = formId as string;
    
    const form = await prisma.form.findUnique({
      where: { id: formIdString }
    });
    
    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }
    
    const formSchema = form.formSchema as any;
    const approvalWorkflow = formSchema?.approvalWorkflow || {
      requiresApproval: false,
      approvers: [],
      approvalType: 'single',
      allowSelfApproval: false,
      notifyApprovers: false,
      notifySubmitter: false
    };
    
    return res.json({
      success: true,
      data: {
        formId: form.id,
        formTitle: form.title,
        approvalWorkflow
      }
    });
  } catch (error) {
    logger.error('Erro ao buscar configuração de aprovação:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// DELETE /api/approvals/configure/:formId - Remover aprovação de um formulário
router.delete('/configure/:formId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    
    if (!formId) {
      return res.status(400).json({
        success: false,
        message: 'formId é obrigatório'
      });
    }
    
    const formIdString = formId as string;
    
    const form = await prisma.form.findUnique({
      where: { id: formIdString }
    });
    
    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }
    
    // Remover configurações de aprovação do formSchema
    const formSchema = form.formSchema as any;
    delete formSchema.approvalWorkflow;
    
    await prisma.form.update({
      where: { id: formIdString },
      data: {
        formSchema: formSchema
      }
    });
    
    return res.json({
      success: true,
      message: 'Configuração de aprovação removida com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao remover configuração de aprovação:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/approvals/my-pending - Aprovações pendentes do usuário logado
router.get('/my-pending', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }
    
    // Buscar todas as submissões pendentes
    const pendingSubmissions = await prisma.formSubmission.findMany({
      where: { status: 'pending' },
      include: {
        form: {
          select: {
            id: true,
            title: true,
            description: true,
            formSchema: true
          }
        },
        submitter: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // Filtrar submissões onde o usuário é aprovador
    const userPendingApprovals = pendingSubmissions.filter(submission => {
      const formSchema = submission.form.formSchema as any;
      const approvalWorkflow = formSchema?.approvalWorkflow;
      
      if (!approvalWorkflow || !approvalWorkflow.requiresApproval) {
        return false;
      }
      
      // Verificar se o usuário está na lista de aprovadores
      return approvalWorkflow.approvers?.includes(userId);
    });
    
    // Mapear createdAt para submittedAt para compatibilidade
    const mappedApprovals = userPendingApprovals.map(sub => ({
      ...sub,
      submittedAt: sub.createdAt,
      reviewedAt: sub.approvedAt
    }));
    
    return res.json({
      success: true,
      data: mappedApprovals
    });
  } catch (error) {
    logger.error('Erro ao buscar aprovações pendentes:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/approvals/stats - Estatísticas de aprovações
router.get('/stats', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }
    
    // Buscar todos os formulários
    const allForms = await prisma.form.findMany({
      select: {
        id: true,
        formSchema: true
      }
    });
    
    // Contar formulários que requerem aprovação
    const formsWithApproval = allForms.filter(form => {
      const formSchema = form.formSchema as any;
      return formSchema?.approvalWorkflow?.requiresApproval === true;
    });
    
    // Buscar submissões pendentes
    const pendingSubmissions = await prisma.formSubmission.findMany({
      where: { status: 'pending' },
      include: {
        form: {
          select: {
            id: true,
            formSchema: true
          }
        }
      }
    });
    
    // Filtrar submissões onde o usuário é aprovador
    const myPendingApprovals = pendingSubmissions.filter(submission => {
      const formSchema = submission.form.formSchema as any;
      const approvalWorkflow = formSchema?.approvalWorkflow;
      
      if (!approvalWorkflow || !approvalWorkflow.requiresApproval) {
        return false;
      }
      
      return approvalWorkflow.approvers?.includes(userId);
    });
    
    // Contar aprovações do dia
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const approvedToday = await prisma.formSubmission.count({
      where: {
        status: 'approved',
        approvedAt: {
          gte: today
        }
      }
    });
    
    const rejectedToday = await prisma.formSubmission.count({
      where: {
        status: 'rejected',
        approvedAt: {
          gte: today
        }
      }
    });
    
    const totalPending = await prisma.formSubmission.count({
      where: { status: 'pending' }
    });
    
    const stats = {
      totalFormsWithApproval: formsWithApproval.length,
      totalPendingApprovals: Number(totalPending),
      myPendingApprovals: myPendingApprovals.length,
      approvedToday: Number(approvedToday),
      rejectedToday: Number(rejectedToday),
      averageApprovalTime: 24, // TODO: Calcular baseado em dados reais
      overdueApprovals: 0 // TODO: Implementar cálculo de atrasos
    };
    
    return res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Erro ao buscar estatísticas de aprovações:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

export default router;

