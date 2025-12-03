import express from 'express';
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = express.Router();

// POST /api/audit - Criar entrada de audit log
router.post('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { submissionId, formId, userId, userName, action, entityType, fieldChanged, oldValue, newValue, metadata } = req.body;
    
    if (!formId || !userId || !action || !entityType) {
      return res.status(400).json({
        success: false,
        message: 'Dados incompletos para criar audit log'
      });
    }
    
    // Criar log de atividade
    const userIdString: string | null = userId ? String(userId) : null;
    const actionString: string = String(action);
    const resourceTypeString: string = String(entityType);
    const resourceIdString: string | null = (submissionId || formId) ? String(submissionId || formId) : null;
    
    const activityLog = await prisma.activityLog.create({
      data: {
        userId: userIdString,
        action: actionString,
        resourceType: resourceTypeString,
        resourceId: resourceIdString,
        details: {
          submissionId: submissionId || null,
          formId,
          userName,
          fieldChanged,
          oldValue,
          newValue,
          ...metadata
        },
        ipAddress: req.ip || null,
        userAgent: req.get('User-Agent') || null
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // Mapear para formato esperado pelo frontend
    const entry = {
      id: activityLog.id,
      submissionId: submissionId || null,
      formId,
      userId,
      userName: (activityLog as any).user?.name || userName,
      action,
      entityType,
      fieldChanged,
      oldValue,
      newValue,
      timestamp: activityLog.createdAt.toISOString(),
      metadata
    };
    
    return res.json({
      success: true,
      data: entry
    });
  } catch (error) {
    logger.error('Erro ao criar audit log:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

export default router;
