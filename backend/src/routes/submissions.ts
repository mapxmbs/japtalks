import { Router } from 'express';
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, Permission } from '../middleware/auth';
import { validateBody, validateParams, validateQuery } from '../middleware/validation';
import { CreateSubmissionSchema, UpdateSubmissionSchema, ApproveSubmissionSchema, RejectSubmissionSchema } from '../validation/schemas';
import { SubmissionValidator } from '../services/submissionValidator';
import { AutoIncrementService } from '../services/autoIncrementService';
import { z } from 'zod';
import { logger } from '../utils/logger';
import { submissionStreamService } from '../services/submissionStreamService';

const router = Router();

/**
 * Valida se o userId tem permissão para aprovar/rejeitar a submissão,
 * baseado na lista de aprovadores configurada no approvalWorkflow do formulário.
 * Retorna null se autorizado, ou uma mensagem de erro se não autorizado.
 */
function validateApprover(
  submission: { submittedBy: string | null; form: { createdBy: string; formSchema: any } | null },
  userId: string
): string | null {
  const formSchema = submission.form?.formSchema as any;
  const workflow = formSchema?.approvalWorkflow;

  if (!workflow || !workflow.requiresApproval) {
    return 'Este formulário não possui fluxo de aprovação configurado';
  }

  const isFormCreator = submission.form?.createdBy === userId;
  const isInApproverList = Array.isArray(workflow.approvers) && workflow.approvers.includes(userId);

  if (!isInApproverList && !isFormCreator) {
    return 'Você não está na lista de aprovadores deste formulário';
  }

  if (!workflow.allowSelfApproval && submission.submittedBy !== null && submission.submittedBy === userId) {
    return 'Autoavaliação não é permitida neste formulário';
  }

  return null;
}

// Schema para validação de parâmetros
const ParamsSchema = z.object({
  id: z.string().min(1, 'ID é obrigatório')
});

// Schema para validação de query parameters
// Nota: O validateQuery espera um schema que valide diretamente req.query, não um objeto aninhado
const QuerySchema = z.object({
  formId: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  submittedBy: z.string().optional(),
  userId: z.string().optional()
});

// GET /api/submissions
router.get('/', validateQuery(QuerySchema), authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { formId, page = 1, limit = 10, status, submittedBy } = req.query;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);
    
    // Construir filtros — excluir entradas criadas diretamente na tabela
    const where: any = { source: { not: 'table' } };
    
    if (formId) where.formId = formId;
    if (status) where.status = status;
    if (submittedBy) where.submittedBy = submittedBy;
    
    // Controle de acesso baseado em permissões configuradas
    // Verificar se tem permissão para ver todas as submissões
    const userPermissions = (req as any).user?.permissions || [];
    const canViewAll = userPermissions.includes(Permission.VIEW_SUBMISSIONS);
    
    if (!canViewAll) {
      const [createdForms, sharedForms] = await Promise.all([
        prisma.form.findMany({
          where: { createdBy: userId },
          select: { id: true }
        }),
        prisma.formTableAccess.findMany({
          where: { userId },
          select: { formId: true }
        })
      ]);
      
      const userFormIds = [
        ...createdForms.map((f: any) => f.id),
        ...sharedForms.map((f: any) => f.formId)
      ];
      
      if (userFormIds.length > 0) {
        where.OR = [
          { submittedBy: userId },
          { formId: { in: userFormIds } }
        ];
      } else {
        where.submittedBy = userId;
      }
    }
    
    // Buscar submissões com paginação
    const [submissions, total, viewedSubmissions] = await Promise.all([
      prisma.formSubmission.findMany({
        where,
        skip,
        take,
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
          },
          approver: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          rejector: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        } as any,
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.formSubmission.count({ where }),
      prisma.activityLog.findMany({
        where: {
          resourceType: 'submission',
          userId,
          action: 'view'
        },
        select: { resourceId: true }
      })
    ]);

    const viewedIds = new Set(viewedSubmissions.map(view => view.resourceId));
    
    logger.info('Submissões listadas', {
      total,
      page: Number(page),
      limit: Number(limit),
      userId,
      userRole,
      filters: { formId, status, submittedBy }
    });
    
    // Serializar formSchema corretamente para o frontend
    // Mapear createdAt para submittedAt para compatibilidade com o frontend
    const submissionsWithSchema = submissions.map((sub: any) => {
      const parsedSchema = sub.form?.formSchema
        ? typeof sub.form.formSchema === 'string'
          ? JSON.parse(sub.form.formSchema)
          : sub.form.formSchema
        : null;

      return {
        ...sub,
        submissionData: (sub as any).originalSubmissionData ?? sub.submissionData,
        submittedAt: sub.createdAt,
        reviewedAt: sub.approvedAt,
        isNew: !viewedIds.has(sub.id),
        form: sub.form
          ? {
              ...sub.form,
              formSchema: parsedSchema,
              approvalWorkflow: parsedSchema?.approvalWorkflow || null
            }
          : null
      };
    });
    
    res.json({
      success: true,
      data: submissionsWithSchema,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: Number(total),
        totalPages: Math.ceil(Number(total) / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Erro ao listar submissões:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/submissions/unread-count - Contador de não lidas
router.get('/unread-count', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }
    
    const userRole = (req as any).user?.role;

    const submissionWhere: any = { status: { not: 'draft' }, source: { not: 'table' } };
    if (userRole !== 'admin') {
      const [userPermissions, createdForms, sharedForms] = await Promise.all([
        prisma.permission.findMany({
          where: { userId },
          select: { formId: true },
        }),
        prisma.form.findMany({
          where: { createdBy: userId },
          select: { id: true },
        }),
        prisma.formTableAccess.findMany({
          where: { userId },
          select: { formId: true },
        })
      ]);
      const allowedFormIds = [
        ...new Set([
          ...userPermissions.map(p => p.formId),
          ...createdForms.map(f => f.id),
          ...sharedForms.map(f => f.formId)
        ])
      ];
      submissionWhere.formId = { in: allowedFormIds };
    }

    const allSubmissions = await prisma.formSubmission.findMany({
      where: submissionWhere,
      select: { id: true }
    });

    // Buscar submissões já visualizadas pelo usuário
    const viewedSubmissions = await prisma.activityLog.findMany({
      where: {
        resourceType: 'submission',
        userId,
        action: 'view',
        resourceId: { in: allSubmissions.map(s => s.id) }
      },
      select: { resourceId: true }
    });
    
    const viewedIds = new Set(viewedSubmissions.map(v => v.resourceId));
    const unreadCount = allSubmissions.filter(s => !viewedIds.has(s.id)).length;
    
    return res.json({
      success: true,
      data: {
        unreadCount,
        total: allSubmissions.length
      }
    });
  } catch (error) {
    logger.error('Erro ao contar submissões não lidas:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/submissions/selection - Carregar seleções do usuário
router.get('/selection', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
      return;
    }
    
    // Buscar seleções salvas
    const selectionLog = await prisma.activityLog.findFirst({
      where: {
        userId,
        action: 'selection_saved',
        resourceType: 'inbox_preferences'
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    if (!selectionLog || !selectionLog.details) {
      res.json({
        success: true,
        data: {
          selectedIds: [],
          starredIds: []
        }
      });
      return;
    }
    
    const details = selectionLog.details as any;
    
    res.json({
      success: true,
      data: {
        selectedIds: details.selectedIds || [],
        starredIds: details.starredIds || []
      }
    });
  } catch (error) {
    logger.error('Erro ao carregar seleções:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/submissions/:id
router.get('/:id', validateParams(ParamsSchema), authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
      return;
    }
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    
    const submission = await prisma.formSubmission.findUnique({
      where: { id },
      include: {
        form: {
          select: {
            id: true,
            title: true,
            description: true,
            formSchema: true,
            createdBy: true
          }
        },
        submitter: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        approver: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        rejector: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      } as any
    });
    
    if (!submission) {
      res.status(404).json({
        success: false,
        message: 'Submissão não encontrada'
      });
      return;
    }
    
    // Controle de acesso baseado em permissões configuradas e propriedade
    const userPermissions = (req as any).user?.permissions || [];
    const canViewAll = userPermissions.includes(Permission.VIEW_SUBMISSIONS);
    
    const submissionWithForm = submission as typeof submission & { form?: { createdBy?: string; formSchema?: unknown } | null };
    const canView =
      canViewAll || // Admin com permissão pode ver tudo
      submission.submittedBy === userId || // Usuário pode ver suas próprias submissões
      submissionWithForm.form?.createdBy === userId; // Criador do formulário pode ver submissões
    
    if (!canView) {
      res.status(403).json({
        success: false,
        message: 'Você não tem permissão para visualizar esta submissão'
      });
      return;
    }
    
    logger.info('Submissão visualizada', {
      submissionId: id,
      userId,
      userRole,
      submittedBy: submission.submittedBy,
      formId: submission.formId
    });
    
    // Mapear createdAt para submittedAt para compatibilidade com o frontend
    const rawFormSchema = submissionWithForm.form?.formSchema as any;
    const parsedSchema = rawFormSchema
      ? typeof rawFormSchema === 'string'
        ? JSON.parse(rawFormSchema)
        : rawFormSchema
      : null;

    const submissionWithMapping = {
      ...submission,
      submissionData: (submission as any).originalSubmissionData ?? submission.submissionData,
      submittedAt: submission.createdAt,
      reviewedAt: submission.approvedAt,
      form: submissionWithForm.form
        ? {
            ...submissionWithForm.form,
            formSchema: parsedSchema,
            approvalWorkflow: parsedSchema?.approvalWorkflow || null
          }
        : null
    };
    
    res.json({
      success: true,
      data: submissionWithMapping
    });
  } catch (error) {
    logger.error('Erro ao buscar submissão:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/submissions
router.post('/', authenticateToken, validateBody(CreateSubmissionSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { formId, submissionData } = req.body;
    const userId = (req as any).user.id;
    
    // Buscar formulário e verificar se existe e está ativo
    const form = await prisma.form.findUnique({
      where: { id: formId },
      include: { creator: true }
    });
    
    if (!form) {
      res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
      return;
    }
    
    if (!form?.isActive) {
      res.status(400).json({
        success: false,
        message: 'Formulário não está ativo'
      });
      return;
    }
    
    if (!form?.isPublished) {
      res.status(400).json({
        success: false,
        message: 'Formulário não está publicado'
      });
      return;
    }
    
    // Validar submissão contra o schema do formulário
    const formSchema = form.formSchema as any;
    const validationResult = SubmissionValidator.validateSubmission(
      formSchema,
      submissionData
    );
    
    if (!validationResult.isValid) {
      res.status(400).json({
        success: false,
        message: 'Dados da submissão inválidos',
        errors: validationResult.errors
      });
      return;
    }
    
    // Verificar se usuário já submeteu este formulário (se não permitir múltiplas submissões)
    // Por padrão, permitir múltiplas submissões se a configuração não estiver definida
    const allowMultiple = formSchema?.settings?.allowMultipleSubmissions !== false;
    
    if (!allowMultiple) {
      const existingSubmission = await prisma.formSubmission.findFirst({
        where: {
          formId,
          submittedBy: userId
        }
      });
      
      if (existingSubmission) {
        res.status(409).json({
          success: false,
          message: 'Você já submeteu este formulário. Este formulário não permite múltiplas submissões.'
        });
        return;
      }
    }
    
    // Injetar valores de campos auto-increment
    const finalSubmissionData = await AutoIncrementService.injectAutoIncrementValues(
      formId,
      formSchema,
      submissionData
    );

    const newSubmission = await prisma.formSubmission.create({
      data: {
        formId,
        submittedBy: userId,
        submissionData: finalSubmissionData,
        originalSubmissionData: finalSubmissionData,
        status: 'pending',
        isApproved: false
      },
      include: {
        form: {
          select: {
            id: true,
            title: true,
            description: true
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
    
    logger.info('Submissão criada', {
      submissionId: newSubmission.id,
      formId,
      userId,
      fieldsCount: Object.keys(submissionData).length
    });

    submissionStreamService.notify(formId, 'submission:new', {
      id: newSubmission.id,
      status: newSubmission.status,
      source: 'form',
      submittedBy: newSubmission.submittedBy,
      submissionData: newSubmission.submissionData,
      createdAt: newSubmission.createdAt?.toISOString?.() || new Date().toISOString(),
    });

    // Executar integrações e notificações de forma assíncrona
    (async () => {
      try {
        const { IntegrationService } = await import('../services/integrations/integrationService');
        await IntegrationService.executeSubmissionIntegrations(newSubmission);
        logger.info('Integrações de submissão executadas', { submissionId: newSubmission.id });
      } catch (error: any) {
        logger.error('Erro ao executar integrações (não crítico):', {
          submissionId: newSubmission.id,
          error: error.message,
        });
      }

      // Notificar aprovadores se o form requer aprovação
      try {
        const workflow = formSchema?.approvalWorkflow;
        if (workflow?.requiresApproval && workflow.approvers?.length > 0 && workflow.notifyApprovers !== false) {
          const { NotificationService } = await import('../services/notificationService');
          const submitterName = newSubmission.submitter?.name || 'Alguém';
          const formTitle = newSubmission.form?.title || 'Formulário';
          await NotificationService.notifyApproversOfNewSubmission(
            workflow.approvers,
            submitterName,
            formTitle,
            newSubmission.id
          );
        }
      } catch (error: any) {
        logger.error('Erro ao notificar aprovadores (não crítico):', { error: error.message });
      }
    })();
    
    res.status(201).json({
      success: true,
      data: newSubmission
    });
  } catch (error) {
    logger.error('Erro ao criar submissão:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/submissions/:id
router.put('/:id', validateParams(ParamsSchema), authenticateToken, validateBody(UpdateSubmissionSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
      return;
    }
    const updates = req.body;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    
    logger.info('Atualizando submissão', {
      submissionId: id,
      userId,
      userRole,
      updates: JSON.stringify(updates, null, 2)
    });
    
    // Buscar submissão e verificar permissões
    const existingSubmission = await prisma.formSubmission.findUnique({
      where: { id },
      include: {
        form: {
          select: {
            createdBy: true
          }
        }
      }
    });
    
    if (!existingSubmission) {
      res.status(404).json({
        success: false,
        message: 'Submissão não encontrada'
      });
      return;
    }
    
    // Verificar se usuário pode editar baseado em permissões configuradas e propriedade
    const userPermissions = (req as any).user?.permissions || [];
    const canEditAll = userPermissions.includes(Permission.EDIT_SUBMISSIONS);
    
    const canEdit = 
      canEditAll || // Admin com permissão pode editar tudo
      existingSubmission.submittedBy === userId || // Usuário pode editar suas próprias submissões
      (existingSubmission as any).form?.createdBy === userId; // Criador do formulário pode editar submissões
    
    if (!canEdit) {
      res.status(403).json({
        success: false,
        message: 'Você não tem permissão para editar esta submissão'
      });
      return;
    }
    
    // Validar dados se for atualização de submissionData
    if (updates.submissionData) {
      // Buscar o formulário para validação
      const form = await prisma.form.findUnique({
        where: { id: existingSubmission.formId },
        select: { formSchema: true }
      });
      
      if (form) {
        const formSchema = form.formSchema as any;
        
        // CORREÇÃO: Fazer merge dos dados existentes com os novos antes de validar
        // Isso permite editar campos individuais sem precisar enviar todos os campos
        const existingData = (existingSubmission.submissionData as any) || {};
        const mergedData = { ...existingData, ...updates.submissionData };
        
        logger.info('Validando dados com merge', {
          submissionId: id,
          existingData: JSON.stringify(existingData, null, 2),
          newData: JSON.stringify(updates.submissionData, null, 2),
          mergedData: JSON.stringify(mergedData, null, 2)
        });
        
        // 🔍 DEBUG: Log específico para colunas customizadas
        Object.keys(updates.submissionData).forEach(key => {
          if (key.startsWith('col_')) {
            logger.info('🔍 [Backend] Processando coluna customizada:', {
              key: key,
              value: updates.submissionData[key],
              valueType: typeof updates.submissionData[key],
              isStringEmpty: updates.submissionData[key] === '',
              isUndefined: updates.submissionData[key] === undefined,
              isNull: updates.submissionData[key] === null
            });
          }
        });
        
        // CORREÇÃO: Filtrar apenas campos do formulário para validação
        // Colunas customizadas não devem ser validadas pelo SubmissionValidator
        const formFields = formSchema.fields || [];
        const formFieldIds = formFields.map((field: any) => field.id);
        const dataToValidate = Object.keys(mergedData)
          .filter(key => formFieldIds.includes(key))
          .reduce((obj, key) => {
            obj[key] = mergedData[key];
            return obj;
          }, {} as any);
        
        logger.info('Validando apenas campos do formulário', {
          submissionId: id,
          formFieldIds,
          dataToValidate: JSON.stringify(dataToValidate, null, 2),
          allData: JSON.stringify(mergedData, null, 2)
        });
        
        const validationResult = SubmissionValidator.validateSubmission(
          formSchema,
          dataToValidate
        );
        
        if (!validationResult.isValid) {
          logger.warn('Validação falhou para submissão', {
            submissionId: id,
            errors: validationResult.errors
          });
          
          res.status(400).json({
            success: false,
            message: 'Dados da submissão inválidos',
            errors: validationResult.errors
          });
          return;
        }
        
        // IMPORTANTE: Atualizar o updates.submissionData com os dados completos após merge
        updates.submissionData = mergedData;
      }
    }
    
    // Atualizar submissão
    logger.info('Executando update no Prisma', {
      submissionId: id,
      updateData: JSON.stringify(updates, null, 2)
    });
    
    const updatedSubmission = await prisma.formSubmission.update({
      where: { id },
      data: updates,
      include: {
        form: {
          select: {
            id: true,
            title: true,
            description: true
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
    
    logger.info('Submissão atualizada com sucesso', {
      submissionId: id,
      updatedSubmission: JSON.stringify(updatedSubmission, null, 2)
    });
    
    logger.info('Submissão atualizada', {
      submissionId: id,
      userId,
      userRole,
      updates: Object.keys(updates)
    });

    submissionStreamService.notify(updatedSubmission.formId, 'submission:updated', {
      id: updatedSubmission.id,
      status: updatedSubmission.status,
      submissionData: updatedSubmission.submissionData,
      isApproved: updatedSubmission.isApproved,
      updatedAt: updatedSubmission.updatedAt?.toISOString?.() || new Date().toISOString(),
    });
    
    res.json({
      success: true,
      data: updatedSubmission
    });
  } catch (error) {
    logger.error('Erro ao atualizar submissão:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/submissions/:id/approve
router.post('/:id/approve', validateParams(ParamsSchema), authenticateToken, validateBody(ApproveSubmissionSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      res.status(400).json({ success: false, message: 'ID é obrigatório' });
      return;
    }
    const { comments } = req.body;
    const userId = (req as any).user.id;
    
    const existingSubmission = await prisma.formSubmission.findUnique({
      where: { id },
      include: {
        form: {
          select: { createdBy: true, title: true, formSchema: true }
        }
      }
    });
    
    if (!existingSubmission) {
      res.status(404).json({ success: false, message: 'Submissão não encontrada' });
      return;
    }
    
    if (existingSubmission.status !== 'pending') {
      const statusLabel: Record<string, string> = {
        approved: 'aprovada',
        rejected: 'rejeitada',
        draft: 'ainda em rascunho',
      };
      res.status(400).json({
        success: false,
        message: `Não é possível aprovar: submissão ${statusLabel[existingSubmission.status] ?? `com status "${existingSubmission.status}"`}`
      });
      return;
    }

    const validationError = validateApprover(existingSubmission, userId);
    if (validationError) {
      res.status(403).json({ success: false, message: validationError });
      return;
    }
    
    const userName = (req as any).user.name || (req as any).user.email || 'Usuário';
    const { processApprovalAction } = await import('../services/approvalService');

    // Envolve o processamento e a persistência em transação SERIALIZABLE
    // para evitar race condition em workflows multi-aprovação simultâneos.
    const { result, updatedSubmission } = await prisma.$transaction(async (tx) => {
      // Re-lê a submissão dentro da transação (garante leitura consistente sob Serializable)
      const freshSubmission = await tx.formSubmission.findUnique({
        where: { id },
        select: { status: true, approvalHistory: true, submittedBy: true },
      });

      if (!freshSubmission || freshSubmission.status !== 'pending') {
        throw new Error('Submissão já foi processada por outro aprovador');
      }

      const txResult = await processApprovalAction(id, userId, userName, 'approved', comments);

      const updateData: any = {
        approvalHistory: txResult.updatedHistory as any,
        comments,
      };

      if (txResult.finalStatus === 'approved') {
        updateData.status = 'approved';
        updateData.isApproved = true;
        updateData.approvedBy = userId;
        updateData.approvedAt = new Date();
      }

      const txUpdated = await tx.formSubmission.update({
        where: { id },
        data: updateData,
        include: {
          form: { select: { id: true, title: true, description: true } },
          submitter: { select: { id: true, name: true, email: true } },
          approver: { select: { id: true, name: true, email: true } }
        }
      });

      return { result: txResult, updatedSubmission: txUpdated };
    }, { isolationLevel: 'Serializable' });
    
    logger.info('Ação de aprovação registrada', {
      submissionId: id,
      formId: existingSubmission.formId,
      approverId: userId,
      finalStatus: result.finalStatus,
    });

    submissionStreamService.notify(existingSubmission.formId, 'submission:updated', {
      id: updatedSubmission.id,
      status: updatedSubmission.status,
      isApproved: updatedSubmission.isApproved,
      approvedBy: (updatedSubmission as any).approvedBy,
      approvedAt: (updatedSubmission as any).approvedAt?.toISOString?.(),
      submissionData: updatedSubmission.submissionData,
      updatedAt: updatedSubmission.updatedAt?.toISOString?.() || new Date().toISOString(),
    });

    // Notificações e integrações assíncronas
    (async () => {
      try {
        const { NotificationService } = await import('../services/notificationService');
        const formSchema = existingSubmission.form?.formSchema as any;
        const workflow = formSchema?.approvalWorkflow;
        const formTitle = existingSubmission.form?.title || 'Formulário';

        if (result.finalStatus === 'approved') {
          const { IntegrationService } = await import('../services/integrations/integrationService');
          IntegrationService.executeApprovalIntegrations(updatedSubmission, true).catch(e => {
            logger.error('Erro ao executar integrações de aprovação (não crítico):', e);
          });

          if (workflow?.notifySubmitter !== false && existingSubmission.submittedBy) {
            const titleLower = formTitle.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const isCreditForm = titleLower === 'credito';

            await NotificationService.notifySubmitterOfDecision(
              existingSubmission.submittedBy, userName, formTitle, id, true, isCreditForm
            );

            if (isCreditForm) {
              const rawData = (existingSubmission as any).submissionData as Record<string, any> || {};
              NotificationService.sendCreditAnalysisSlackDm(
                existingSubmission.submittedBy, formSchema, rawData, true, comments
              ).catch(e => logger.error('Erro Slack DM crédito (não crítico):', e));
            }
          }
        } else if (result.finalStatus === 'pending' && workflow?.approvalType === 'sequential') {
          const nextStepIdx = result.updatedHistory.length;
          const nextApproverId = workflow.approvers?.[nextStepIdx];
          if (nextApproverId) {
            await NotificationService.notifyNextSequentialApprover(
              nextApproverId, formTitle, id, nextStepIdx + 1, workflow.approvers.length
            );
          }
        }
      } catch (e: any) {
        logger.error('Erro nas notificações pós-aprovação (não crítico):', e);
      }
    })();
    
    res.json({ success: true, data: updatedSubmission, message: result.message });
  } catch (error: any) {
    logger.error('Erro ao aprovar submissão:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro interno do servidor' });
  }
});

// POST /api/submissions/:id/reject
router.post('/:id/reject', validateParams(ParamsSchema), authenticateToken, validateBody(RejectSubmissionSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      res.status(400).json({ success: false, message: 'ID é obrigatório' });
      return;
    }
    const { comments } = req.body;
    const userId = (req as any).user.id;
    
    const existingSubmission = await prisma.formSubmission.findUnique({
      where: { id },
      include: {
        form: {
          select: { createdBy: true, title: true, formSchema: true }
        }
      }
    });
    
    if (!existingSubmission) {
      res.status(404).json({ success: false, message: 'Submissão não encontrada' });
      return;
    }
    
    if (existingSubmission.status !== 'pending') {
      const statusLabel: Record<string, string> = {
        approved: 'aprovada',
        rejected: 'rejeitada',
        draft: 'ainda em rascunho',
      };
      res.status(400).json({
        success: false,
        message: `Não é possível rejeitar: submissão ${statusLabel[existingSubmission.status] ?? `com status "${existingSubmission.status}"`}`
      });
      return;
    }

    const validationError = validateApprover(existingSubmission, userId);
    if (validationError) {
      res.status(403).json({ success: false, message: validationError });
      return;
    }
    
    const userName = (req as any).user.name || (req as any).user.email || 'Usuário';
    const { processApprovalAction } = await import('../services/approvalService');

    // Envolve o processamento e a persistência em transação SERIALIZABLE
    // para evitar race condition em workflows multi-rejeição simultâneos.
    const { result, updatedSubmission } = await prisma.$transaction(async (tx) => {
      const freshSubmission = await tx.formSubmission.findUnique({
        where: { id },
        select: { status: true, approvalHistory: true, submittedBy: true },
      });

      if (!freshSubmission || freshSubmission.status !== 'pending') {
        throw new Error('Submissão já foi processada por outro aprovador');
      }

      const txResult = await processApprovalAction(id, userId, userName, 'rejected', comments);

      const updateData: any = {
        approvalHistory: txResult.updatedHistory as any,
        comments,
      };

      if (txResult.finalStatus === 'rejected') {
        updateData.status = 'rejected';
        updateData.isApproved = false;
        updateData.rejectedBy = userId;
        updateData.rejectedAt = new Date();
      }

      const txUpdated = await tx.formSubmission.update({
        where: { id },
        data: updateData,
        include: {
          form: { select: { id: true, title: true, description: true } },
          submitter: { select: { id: true, name: true, email: true } },
          rejector: { select: { id: true, name: true, email: true } }
        }
      });

      return { result: txResult, updatedSubmission: txUpdated };
    }, { isolationLevel: 'Serializable' });
    
    logger.info('Ação de rejeição registrada', {
      submissionId: id,
      formId: existingSubmission.formId,
      rejectorId: userId,
      finalStatus: result.finalStatus,
    });

    submissionStreamService.notify(existingSubmission.formId, 'submission:updated', {
      id: updatedSubmission.id,
      status: updatedSubmission.status,
      isApproved: updatedSubmission.isApproved,
      rejectedBy: (updatedSubmission as any).rejectedBy,
      rejectedAt: (updatedSubmission as any).rejectedAt?.toISOString?.(),
      submissionData: updatedSubmission.submissionData,
      updatedAt: updatedSubmission.updatedAt?.toISOString?.() || new Date().toISOString(),
    });

    // Notificações e integrações assíncronas
    (async () => {
      try {
        const { NotificationService } = await import('../services/notificationService');
        const formSchema = existingSubmission.form?.formSchema as any;
        const workflow = formSchema?.approvalWorkflow;
        const formTitle = existingSubmission.form?.title || 'Formulário';

        if (result.finalStatus === 'rejected') {
          const { IntegrationService } = await import('../services/integrations/integrationService');
          IntegrationService.executeApprovalIntegrations(updatedSubmission, false).catch(e => {
            logger.error('Erro ao executar integrações de rejeição (não crítico):', e);
          });

          if (workflow?.notifySubmitter !== false && existingSubmission.submittedBy) {
            const titleLower = formTitle.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const isCreditForm = titleLower === 'credito';

            await NotificationService.notifySubmitterOfDecision(
              existingSubmission.submittedBy, userName, formTitle, id, false, isCreditForm
            );

            if (isCreditForm) {
              const rawData = (existingSubmission as any).submissionData as Record<string, any> || {};
              NotificationService.sendCreditAnalysisSlackDm(
                existingSubmission.submittedBy, formSchema, rawData, false, comments
              ).catch(e => logger.error('Erro Slack DM crédito (não crítico):', e));
            }
          }
        }
      } catch (e: any) {
        logger.error('Erro nas notificações pós-rejeição (não crítico):', e);
      }
    })();
    
    res.json({ success: true, data: updatedSubmission, message: result.message });
  } catch (error: any) {
    logger.error('Erro ao rejeitar submissão:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro interno do servidor' });
  }
});

// DELETE /api/submissions/:id
router.delete('/:id', validateParams(ParamsSchema), authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
      return;
    }
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    
    // Buscar submissão e verificar permissões
    const existingSubmission = await prisma.formSubmission.findUnique({
      where: { id },
      include: {
        form: {
          select: {
            createdBy: true,
            title: true
          }
        }
      }
    });
    
    if (!existingSubmission) {
      res.status(404).json({
        success: false,
        message: 'Submissão não encontrada'
      });
      return;
    }
    
    // Verificar se usuário pode deletar baseado em permissões, propriedade ou ACL da tabela
    const userPermissions = (req as any).user?.permissions || [];
    const canDeleteAll = userPermissions.includes(Permission.DELETE_SUBMISSIONS);
    
    // Verificar acesso via FormTableAccess (ACL) — editor/admin podem deletar
    const tableAccess = await prisma.formTableAccess.findFirst({
      where: { formId: existingSubmission.formId, userId },
      select: { role: true },
    });
    const hasTableDeleteAccess = tableAccess?.role === 'admin' || tableAccess?.role === 'editor';
    
    const canDelete = 
      canDeleteAll ||
      existingSubmission?.submittedBy === userId ||
      (existingSubmission as any).form?.createdBy === userId ||
      hasTableDeleteAccess;
    
    if (!canDelete) {
      res.status(403).json({
        success: false,
        message: 'Você não tem permissão para deletar esta submissão'
      });
      return;
    }
    
    // Deletar submissão
    await prisma.formSubmission.delete({
      where: { id }
    });
    
    logger.info('Submissão deletada', {
      submissionId: id,
      formId: existingSubmission?.formId,
      userId,
      userRole,
      submittedBy: existingSubmission?.submittedBy
    });

    submissionStreamService.notify(existingSubmission.formId, 'submission:deleted', { id });
    
    res.json({
      success: true,
      message: 'Submissão deletada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao deletar submissão:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/submissions/:id/mark-read - Marcar submissão como lida
router.post('/:id/mark-read', authenticateToken, async (req: Request, res: Response) => {
  try {
    const submissionId = req.params['id'];
    const userId = (req as any).user?.id;
    
    if (!submissionId) {
      return res.status(400).json({
        success: false,
        message: 'ID da submissão é obrigatório'
      });
    }
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }
    
    // Verificar se submissão existe
    const submission = await prisma.formSubmission.findUnique({
      where: { id: submissionId }
    });
    
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submissão não encontrada'
      });
    }
    
    // Verificar se já foi visualizada
    const existingView = await prisma.activityLog.findFirst({
      where: {
        resourceType: 'submission',
        resourceId: submissionId,
        userId,
        action: 'view'
      }
    });
    
    if (!existingView) {
      // Criar log de visualização
      const userIdString: string | null = userId ? String(userId) : null;
      await prisma.activityLog.create({
        data: {
          userId: userIdString,
          action: 'view',
          resourceType: 'submission',
          resourceId: submissionId,
          details: {
            formId: submission.formId
          },
          ipAddress: req.ip || null,
          userAgent: req.get('User-Agent') || null
        }
      });
      
      logger.info('✅ Submissão marcada como lida:', {
        submissionId,
        userId
      });
    }
    
    return res.json({
      success: true,
      message: 'Submissão marcada como lida'
    });
  } catch (error) {
    logger.error('Erro ao marcar submissão como lida:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/submissions/mark-all-read - Marcar todas como lidas
router.post('/mark-all-read', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }
    
    const userRole = (req as any).user?.role;

    // Filtrar apenas submissões acessíveis ao usuário (excluir entradas da tabela)
    const submissionWhere: any = { status: { not: 'draft' }, source: { not: 'table' } };
    if (userRole !== 'admin') {
      const userPermissions = await prisma.permission.findMany({
        where: { userId },
        select: { formId: true },
      });
      submissionWhere.formId = { in: userPermissions.map(p => p.formId) };
    }

    const allSubmissions = await prisma.formSubmission.findMany({
      where: submissionWhere,
      select: { id: true, formId: true }
    });

    // Buscar submissões já visualizadas
    const viewedSubmissions = await prisma.activityLog.findMany({
      where: {
        resourceType: 'submission',
        userId,
        action: 'view',
        resourceId: { in: allSubmissions.map(s => s.id) }
      },
      select: { resourceId: true }
    });
    
    const viewedIds = new Set(viewedSubmissions.map(v => v.resourceId));
    
    // Marcar todas as não visualizadas em uma única operação
    const unreadSubmissions = allSubmissions.filter(s => !viewedIds.has(s.id));
    const markedCount = unreadSubmissions.length;
    const userIdString: string | null = userId ? String(userId) : null;

    if (markedCount > 0) {
      await prisma.activityLog.createMany({
        data: unreadSubmissions.map(submission => ({
          userId: userIdString,
          action: 'view',
          resourceType: 'submission',
          resourceId: submission.id,
          details: { formId: submission.formId },
          ipAddress: req.ip || null,
          userAgent: req.get('User-Agent') || null
        })),
        skipDuplicates: true,
      });
    }
    
    logger.info('✅ Todas submissões marcadas como lidas:', {
      userId,
      markedCount,
      total: allSubmissions.length
    });
    
    return res.json({
      success: true,
      message: `${markedCount} submissão(ões) marcada(s) como lida(s)`
    });
  } catch (error) {
    logger.error('Erro ao marcar todas como lidas:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/submissions/:submissionId/history - Histórico de uma submissão
router.get('/:submissionId/history', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { submissionId } = req.params;
    
    if (!submissionId) {
      return res.status(400).json({ success: false, message: 'submissionId é obrigatório' });
    }
    
    const history = await prisma.activityLog.findMany({
      where: { resourceType: 'submission', resourceId: submissionId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' }
    });
    
    const mappedHistory = history.map(log => ({
      id: log.id,
      submissionId: log.resourceId,
      formId: (log.details as any)?.formId || null,
      userId: log.userId || '',
      userName: (log as any).user?.name || (log.details as any)?.editorName || 'Sistema',
      action: log.action,
      entityType: 'submission' as const,
      field: (log.details as any)?.field || (log.details as any)?.fieldChanged,
      oldValue: (log.details as any)?.oldValue,
      newValue: (log.details as any)?.newValue,
      editorName: (log.details as any)?.editorName,
      timestamp: log.createdAt.toISOString(),
      metadata: log.details as any
    }));
    
    return res.json({ success: true, data: mappedHistory });
  } catch (error) {
    logger.error('Erro ao buscar histórico de submissão:', error);
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

// GET /api/submissions/:submissionId/changes - Apenas edições de campos feitas via tabela
router.get('/:submissionId/changes', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { submissionId } = req.params;
    if (!submissionId) {
      return res.status(400).json({ success: false, message: 'submissionId é obrigatório' });
    }

    const logs = await prisma.activityLog.findMany({
      where: {
        resourceType: 'submission',
        resourceId: submissionId,
        action: 'field_edit',
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const changes = logs.map(log => {
      const d = (log.details as any) || {};
      return {
        id: log.id,
        field: d.field ?? null,
        oldValue: d.oldValue ?? null,
        newValue: d.newValue ?? null,
        changedBy: (log as any).user?.name || d.editorName || 'Usuário',
        changedById: log.userId,
        changedAt: log.createdAt.toISOString(),
      };
    });

    return res.json({ success: true, data: changes });
  } catch (error) {
    logger.error('Erro ao buscar alterações de submissão:', error);
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

// POST /api/submissions/draft - Salvar rascunho
router.post('/draft', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { formId, submissionData } = req.body;
    const userId = (req as any).user.id;
    
    if (!formId) {
      res.status(400).json({
        success: false,
        message: 'formId é obrigatório'
      });
      return;
    }
    
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
      return;
    }
    
    // Verificar se formulário existe
    const form = await prisma.form.findUnique({
      where: { id: formId }
    });
    
    if (!form) {
      res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
      return;
    }
    
    // Buscar rascunho existente para este usuário e formulário
    const existingDraft = await prisma.formSubmission.findFirst({
      where: {
        formId,
        submittedBy: userId,
        status: 'draft'
      }
    });
    
    let draft;
    
    if (existingDraft) {
      // Atualizar rascunho existente
      draft = await prisma.formSubmission.update({
        where: { id: existingDraft.id },
        data: {
          submissionData: submissionData || {},
          updatedAt: new Date()
        },
        include: {
          form: {
            select: {
              id: true,
              title: true
            }
          }
        }
      });
      
      logger.info('Rascunho atualizado', {
        draftId: draft.id,
        formId,
        userId
      });
    } else {
      // Criar novo rascunho
      draft = await prisma.formSubmission.create({
        data: {
          formId,
          submittedBy: userId,
          submissionData: submissionData || {},
          status: 'draft',
          isApproved: false
        },
        include: {
          form: {
            select: {
              id: true,
              title: true
            }
          }
        }
      });
      
      logger.info('Rascunho criado', {
        draftId: draft.id,
        formId,
        userId
      });
    }
    
    res.json({
      success: true,
      data: draft,
      message: 'Rascunho salvo com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao salvar rascunho:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/submissions/draft/:formId - Carregar rascunho
router.get('/draft/:formId', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { formId } = req.params;
    const userId = (req as any).user.id;
    
    if (!formId) {
      res.status(400).json({
        success: false,
        message: 'formId é obrigatório'
      });
      return;
    }
    
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
      return;
    }
    
    // Buscar rascunho do usuário para este formulário
    const draft = await prisma.formSubmission.findFirst({
      where: {
        formId,
        submittedBy: userId,
        status: 'draft'
      },
      include: {
        form: {
          select: {
            id: true,
            title: true,
            description: true
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });
    
    if (!draft) {
      res.json({
        success: true,
        data: null,
        message: 'Nenhum rascunho encontrado'
      });
      return;
    }
    
    res.json({
      success: true,
      data: draft
    });
  } catch (error) {
    logger.error('Erro ao carregar rascunho:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// DELETE /api/submissions/draft/:formId - Deletar rascunho
router.delete('/draft/:formId', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { formId } = req.params;
    const userId = (req as any).user.id;
    
    if (!formId) {
      res.status(400).json({
        success: false,
        message: 'formId é obrigatório'
      });
      return;
    }
    
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
      return;
    }
    
    // Buscar e deletar rascunho
    const draft = await prisma.formSubmission.findFirst({
      where: {
        formId,
        submittedBy: userId,
        status: 'draft'
      }
    });
    
    if (draft) {
      await prisma.formSubmission.delete({
        where: { id: draft.id }
      });
      
      logger.info('Rascunho deletado', {
        draftId: draft.id,
        formId,
        userId
      });
    }
    
    res.json({
      success: true,
      message: 'Rascunho deletado com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao deletar rascunho:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/submissions/selection - Salvar seleções do usuário
router.post('/selection', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { selectedIds, starredIds } = req.body;
    const userId = (req as any).user.id;
    
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
      return;
    }
    
    // Salvar seleções no ActivityLog como preferência do usuário
    const selectionData = {
      selectedIds: Array.isArray(selectedIds) ? selectedIds : [],
      starredIds: Array.isArray(starredIds) ? starredIds : [],
      timestamp: new Date().toISOString()
    };
    
    // Buscar seleção existente
    const existingSelection = await prisma.activityLog.findFirst({
      where: {
        userId,
        action: 'selection_saved',
        resourceType: 'inbox_preferences'
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    if (existingSelection) {
      // Atualizar seleção existente
      await prisma.activityLog.update({
        where: { id: existingSelection.id },
        data: {
          details: selectionData as any,
          createdAt: new Date()
        }
      });
    } else {
      // Criar nova seleção
      const userIdString: string | null = userId ? String(userId) : null;
      await prisma.activityLog.create({
        data: {
          userId: userIdString,
          action: 'selection_saved',
          resourceType: 'inbox_preferences',
          details: selectionData as any,
          ipAddress: req.ip || null,
          userAgent: req.get('User-Agent') || null
        }
      });
    }
    
    logger.info('Seleções salvas', {
      userId,
      selectedCount: selectionData.selectedIds.length,
      starredCount: selectionData.starredIds.length
    });
    
    res.json({
      success: true,
      message: 'Seleções salvas com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao salvar seleções:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/submissions/:id/comments - Listar comentários de uma submissão
router.get('/:id/comments', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;

    const comments = await prisma.submissionComment.findMany({
      where: { submissionId: id },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json({ success: true, data: comments });
  } catch (error) {
    logger.error('Erro ao listar comentários:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

// POST /api/submissions/:id/comments - Adicionar comentário a uma submissão
router.post('/:id/comments', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const userId = (req as any).user?.id as string;
    const { text } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Usuário não autenticado' });
      return;
    }

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ success: false, message: 'Texto do comentário é obrigatório' });
      return;
    }

    const submission = await prisma.formSubmission.findUnique({ where: { id } });
    if (!submission) {
      res.status(404).json({ success: false, message: 'Submissão não encontrada' });
      return;
    }

    const comment = await prisma.submissionComment.create({
      data: {
        submissionId: id,
        userId,
        text: text.trim(),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    logger.info('Comentário adicionado', { submissionId: id, userId, commentId: comment.id });

    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    logger.error('Erro ao adicionar comentário:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

export { router as submissionRoutes };
