import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

// Middleware que permite acesso a admin global, criador do formulário OU admin da tabela (via ACL)
const requireAdminOrFormOwner = async (req: Request, res: Response, next: NextFunction) => {
  const user = (req as AuthRequest).user;
  if (!user) return res.status(401).json({ success: false, message: 'Não autenticado' });
  if (user.role === 'admin') return next();
  const formId = req.params['formId'];
  if (!formId) return res.status(400).json({ success: false, message: 'formId inválido' });
  try {
    const form = await prisma.form.findUnique({ where: { id: formId }, select: { createdBy: true } });
    if (form?.createdBy === user.id) return next();

    const acl = await (prisma as any).formTableAccess.findUnique({
      where: { formId_userId: { formId, userId: user.id } },
    });
    if (acl?.role === 'admin') return next();

    return res.status(403).json({ success: false, message: 'Acesso negado. Apenas o criador do formulário ou um administrador pode gerenciar colunas.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
};

const router = Router();

// GET /api/forms
router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { page = 1, limit, isPublished, isActive, include } = req.query;
    
    // Se limit não for especificado, buscar todos os formulários (sem limite)
    const limitValue = limit ? Number(limit) : undefined;
    const skip = limitValue ? (Number(page) - 1) * limitValue : 0;
    const includeStats = include === 'stats';
    
    // Construir filtros
    const where: any = {};
    if (isPublished !== undefined) where.isPublished = isPublished === 'true';
    if (isActive !== undefined) where.isActive = isActive === 'true';
    
    // Construir query do Prisma (sem take se não houver limite)
    const findManyOptions: any = {
      where,
      skip,
      include: {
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
    };
    
    if (limitValue !== undefined) {
      findManyOptions.take = limitValue;
    }
    
    // Buscar formulários com paginação
    const [forms, total] = await Promise.all([
      prisma.form.findMany(findManyOptions),
      prisma.form.count({ where })
    ]);

    // Se include=stats, buscar estatísticas de todas as submissões de uma vez
    let formsWithStats = forms;
    if (includeStats && forms.length > 0) {
      const formIds = forms.map(f => f.id);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayEnd = new Date(today);
      todayEnd.setHours(23, 59, 59, 999);

      // Query otimizada: buscar todas as estatísticas de uma vez
      const statsData = await prisma.formSubmission.groupBy({
        by: ['formId', 'status'],
        where: {
          formId: { in: formIds }
        },
        _count: {
          id: true
        }
      });

      // Contar submissões de hoje
      const todaySubmissions = await prisma.formSubmission.groupBy({
        by: ['formId'],
        where: {
          formId: { in: formIds },
          createdAt: {
            gte: today,
            lte: todayEnd
          }
        },
        _count: {
          id: true
        }
      });

      // Criar mapas para acesso rápido
      const statsMap = new Map<string, { pending: number; approved: number; rejected: number; total: number }>();
      const todayMap = new Map<string, number>();

      // Inicializar mapas
      formIds.forEach(id => {
        statsMap.set(id, { pending: 0, approved: 0, rejected: 0, total: 0 });
        todayMap.set(id, 0);
      });

      // Preencher estatísticas por status
      statsData.forEach(stat => {
        const formStats = statsMap.get(stat.formId);
        if (formStats) {
          formStats.total += stat._count.id;
          if (stat.status === 'pending') formStats.pending = stat._count.id;
          if (stat.status === 'approved') formStats.approved = stat._count.id;
          if (stat.status === 'rejected') formStats.rejected = stat._count.id;
        }
      });

      // Preencher submissões de hoje
      todaySubmissions.forEach(stat => {
        todayMap.set(stat.formId, stat._count.id);
      });

      // Calcular unread com uma única query SQL eficiente (LEFT JOIN)
      const unreadRows: { form_id: string; unread_count: bigint }[] = await prisma.$queryRawUnsafe(`
        SELECT fs.form_id, COUNT(fs.id)::bigint AS unread_count
        FROM form_submissions fs
        LEFT JOIN activity_logs al
          ON al.resource_id = fs.id
          AND al.resource_type = 'submission'
          AND al.action = 'view'
        WHERE fs.form_id = ANY($1)
          AND al.id IS NULL
        GROUP BY fs.form_id
      `, formIds);
      const unreadByForm = new Map<string, number>();
      for (const row of unreadRows) {
        unreadByForm.set(row.form_id, Number(row.unread_count));
      }

      // Adicionar stats aos forms
      formsWithStats = forms.map(form => {
        const stats = statsMap.get(form.id) || { pending: 0, approved: 0, rejected: 0, total: 0 };
        const formSchema = form.formSchema as any;
        return {
          ...form,
          stats: {
            total: stats.total,
            pending: stats.pending,
            approved: stats.approved,
            rejected: stats.rejected,
            unread: unreadByForm.get(form.id) || 0,
            todaySubmissions: todayMap.get(form.id) || 0,
            requiresApproval: formSchema?.approvalWorkflow?.requiresApproval || false
          }
        };
      });
    }

    return res.json({
      success: true,
      data: formsWithStats,
      pagination: {
        page: Number(page),
        limit: limitValue || total,
        total: Number(total),
        pages: limitValue ? Math.ceil(Number(total) / limitValue) : 1
      }
    });
  } catch (error) {
    logger.error('Erro ao buscar formulários:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/forms/:id
router.get('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
    }

    const formId = id as string;

    const form = await prisma.form.findUnique({
      where: { id: formId },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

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
  } catch (error) {
    logger.error('Erro ao buscar formulário:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/forms
router.post('/', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { title, description, formSchema, isPublished = false, sectorId } = req.body;
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    // Validação de campos obrigatórios
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Título do formulário é obrigatório'
      });
    }

    if (!formSchema) {
      return res.status(400).json({
        success: false,
        message: 'Schema do formulário é obrigatório'
      });
    }

    // Validar estrutura básica do formSchema
    if (!formSchema.fields || !Array.isArray(formSchema.fields)) {
      return res.status(400).json({
        success: false,
        message: 'Schema do formulário deve conter um array de campos (fields)'
      });
    }

    // Regra: Estado(s) e Setor são obrigatórios para organização por filtros
    if (!sectorId || !String(sectorId).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Setor é obrigatório. Selecione o setor ao qual o formulário pertence.'
      });
    }
    const stateIds = formSchema?.settings?.stateIds;
    if (!Array.isArray(stateIds) || stateIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pelo menos um estado é obrigatório. Selecione o(s) estado(s) ao(s) qual(is) o formulário pertence.'
      });
    }

    logger.info('Criando formulário', {
      title,
      userId,
      fieldsCount: formSchema.fields?.length || 0
    });

    const form = await prisma.form.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        formSchema,
        isPublished,
        isActive: true,
        createdBy: userId,
        sectorId: sectorId || null
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    logger.info('Formulário criado com sucesso', {
      formId: form.id,
      title: form.title
    });

    return res.status(201).json({
      success: true,
      data: form
    });
  } catch (error: any) {
    logger.error('Erro ao criar formulário:', {
      error: error.message,
      stack: error.stack,
      body: req.body
    });

    // Retornar mensagem de erro mais específica
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Já existe um formulário com este título'
      });
    }

    if (error.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Usuário criador não encontrado'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro ao criar formulário',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined
    });
  }
});

// PUT /api/forms/:id
router.put('/:id', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
    }

    // Remover campos que não devem ser atualizados
    delete updates.id;
    delete updates.createdBy;
    delete updates.createdAt;

    const formId = id as string;

    // ✅ VERIFICAR SE O FORMULÁRIO EXISTE ANTES DE TENTAR ATUALIZAR
    const existingForm = await prisma.form.findUnique({
      where: { id: formId }
    });

    if (!existingForm) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }

    // Regra: quando sectorId ou formSchema são enviados, Estado(s) e Setor são obrigatórios
    if (updates.sectorId !== undefined && (!updates.sectorId || !String(updates.sectorId).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Setor é obrigatório. Selecione o setor ao qual o formulário pertence.'
      });
    }
    if (updates.formSchema) {
      const stateIds = (updates.formSchema as any)?.settings?.stateIds;
      if (!Array.isArray(stateIds) || stateIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Pelo menos um estado é obrigatório. Selecione o(s) estado(s) ao(s) qual(is) o formulário pertence.'
        });
      }

      // Preservar dados do schema existente que são gerenciados por outros endpoints
      // e não devem ser sobrescritos ao editar o formulário no FormBuilder
      const existingSchema = existingForm.formSchema as any;
      const newSchema = updates.formSchema as any;

      const PRESERVED_KEYS = ['metadata', 'columnConfig', 'columnOrder', 'customColumns'] as const;
      for (const key of PRESERVED_KEYS) {
        if (existingSchema?.[key] && !newSchema[key]) {
          newSchema[key] = existingSchema[key];
        }
      }

      if (existingSchema?.metadata && newSchema.metadata) {
        newSchema.metadata = { ...existingSchema.metadata, ...newSchema.metadata };
      }

      updates.formSchema = newSchema;
    }

    const form = await prisma.form.update({
      where: { id: formId },
      data: {
        ...updates,
        updatedAt: new Date()
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return res.json({
      success: true,
      data: form
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar formulário:', error);
    
    // ✅ VERIFICAR SE A RESPOSTA JÁ FOI ENVIADA
    if (res.headersSent) {
      return;
    }

    // ✅ TRATAR ERRO P2025 (Record not found) DO PRISMA
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/forms/:id/publish
router.post('/:id/publish', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
    }

    const formId = id as string;

    // ✅ VERIFICAR SE O FORMULÁRIO EXISTE ANTES DE TENTAR ATUALIZAR
    const existingForm = await prisma.form.findUnique({
      where: { id: formId }
    });

    if (!existingForm) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }

    const form = await prisma.form.update({
      where: { id: formId },
      data: {
        isPublished: true,
        updatedAt: new Date()
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return res.json({
      success: true,
      data: form,
      message: 'Formulário publicado com sucesso'
    });
  } catch (error: any) {
    logger.error('Erro ao publicar formulário:', error);
    
    // ✅ VERIFICAR SE A RESPOSTA JÁ FOI ENVIADA
    if (res.headersSent) {
      return;
    }

    // ✅ TRATAR ERRO P2025 (Record not found) DO PRISMA
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/forms/:id/unpublish
router.post('/:id/unpublish', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
    }

    const formId = id as string;

    // ✅ VERIFICAR SE O FORMULÁRIO EXISTE ANTES DE TENTAR ATUALIZAR
    const existingForm = await prisma.form.findUnique({
      where: { id: formId }
    });

    if (!existingForm) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }

    const form = await prisma.form.update({
      where: { id: formId },
      data: {
        isPublished: false,
        updatedAt: new Date()
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return res.json({
      success: true,
      data: form,
      message: 'Formulário despublicado com sucesso'
    });
  } catch (error: any) {
    logger.error('Erro ao despublicar formulário:', error);
    
    // ✅ VERIFICAR SE A RESPOSTA JÁ FOI ENVIADA
    if (res.headersSent) {
      return;
    }

    // ✅ TRATAR ERRO P2025 (Record not found) DO PRISMA
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PATCH /api/forms/:id/assignment — atualiza setor e/ou estados do formulário (layout builder)
router.patch('/:id/assignment', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { sectorId, stateIds } = req.body;

    if (!id) {
      return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    }

    const existingForm = await prisma.form.findUnique({ where: { id } });
    if (!existingForm) {
      return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
    }

    const updateData: any = { updatedAt: new Date() };

    if (sectorId !== undefined) {
      updateData.sectorId = sectorId || null;
    }

    if (stateIds !== undefined) {
      if (!Array.isArray(stateIds)) {
        return res.status(400).json({ success: false, message: 'stateIds deve ser um array de strings' });
      }
      const currentSchema = (existingForm.formSchema as any) || { fields: [], settings: {} };
      updateData.formSchema = {
        ...currentSchema,
        settings: {
          ...(currentSchema.settings || {}),
          stateIds,
        },
      };
    }

    const updated = await prisma.form.update({
      where: { id },
      data: updateData,
      include: {
        creator: { select: { id: true, name: true, email: true } },
        sector: { select: { id: true, name: true, color: true, icon: true } },
      },
    });

    return res.json({ success: true, data: updated });
  } catch (error: any) {
    logger.error('Erro ao atualizar assignment do formulário:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
    }
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

// DELETE /api/forms/:id
router.delete('/:id', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
    }

    const formId = id as string;

    await prisma.form.delete({
      where: { id: formId }
    });

    return res.json({
      success: true,
      message: 'Formulário excluído com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao excluir formulário:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/forms/:id/stats - Estatísticas de um formulário específico
router.get('/:id/stats', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
    }
    
    const formId = id as string;
    
    const form = await prisma.form.findUnique({
      where: { id: formId }
    });
    
    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }
    
    // Buscar submissões deste formulário
    const formSubmissions = await prisma.formSubmission.findMany({
      where: { formId: formId }
    });
    
    // Calcular estatísticas
    const total = formSubmissions.length;
    const pending = formSubmissions.filter(s => s.status === 'pending').length;
    const approved = formSubmissions.filter(s => s.status === 'approved').length;
    const rejected = formSubmissions.filter(s => s.status === 'rejected').length;
    
    // Contar submissões de hoje
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySubmissions = formSubmissions.filter(s => 
      s.createdAt >= today
    ).length;
    
    // Contar submissões não lidas (usando ActivityLog)
    const viewedSubmissions = await prisma.activityLog.findMany({
      where: {
        resourceType: 'submission',
        action: 'view',
        resourceId: { in: formSubmissions.map(s => s.id) }
      },
      select: { resourceId: true }
    });
    const viewedIds = new Set(viewedSubmissions.map(v => v.resourceId));
    const unread = formSubmissions.filter(s => !viewedIds.has(s.id)).length;
    
    const formSchema = form.formSchema as any;
    const stats = {
      total,
      pending,
      approved,
      rejected,
      unread,
      todaySubmissions,
      requiresApproval: formSchema?.approvalWorkflow?.requiresApproval || false
    };
    
    return res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Erro ao buscar estatísticas do formulário:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/forms/:id/submissions - Submissões de um formulário específico
router.get('/:id/submissions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, userId } = req.query;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
    }
    
    const formId = id as string;

    const form = await prisma.form.findUnique({
      where: { id: formId }
    });
    
    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }
    
    // Construir filtros
    const where: any = { formId: formId };
    if (status) where.status = status;
    if (userId) where.submittedBy = userId as string;
    
    // Buscar submissões
    const formSubmissions = await prisma.formSubmission.findMany({
      where,
      include: {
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
    
    // Mapear createdAt para submittedAt
    const mappedSubmissions = formSubmissions.map(sub => ({
      ...sub,
      submittedAt: sub.createdAt,
      reviewedAt: sub.approvedAt
    }));
    
    return res.json({
      success: true,
      data: mappedSubmissions
    });
  } catch (error) {
    logger.error('Erro ao buscar submissões do formulário:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/forms/stats/batch - Estatísticas de múltiplos formulários
router.get('/stats/batch', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formIds } = req.query;
    
    // Log para debug
    logger.debug('Stats batch request', {
      formIds,
      formIdsType: typeof formIds,
      isArray: Array.isArray(formIds),
      query: req.query
    });
    
    if (!formIds) {
      logger.warn('Stats batch: formIds não fornecido');
      return res.status(400).json({
        success: false,
        message: 'formIds é obrigatório'
      });
    }
    
    // Normalizar formIds para array
    let formIdsArray: string[] = [];
    
    if (Array.isArray(formIds)) {
      formIdsArray = formIds as string[];
    } else if (typeof formIds === 'string') {
      // Se for string, pode ser separada por vírgula ou ser um único ID
      formIdsArray = formIds.split(',').map(id => id.trim()).filter(id => id.length > 0);
    } else {
      logger.warn('Stats batch: formIds em formato inválido', {
        formIds,
        type: typeof formIds
      });
      return res.status(400).json({
        success: false,
        message: 'formIds deve ser um array ou string separada por vírgulas'
      });
    }
    
    if (formIdsArray.length === 0) {
      logger.warn('Stats batch: formIds vazio após normalização');
      return res.status(400).json({
        success: false,
        message: 'formIds não pode estar vazio'
      });
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Buscar forms para saber quais existem e extrair requiresApproval
    const forms = await prisma.form.findMany({
      where: { id: { in: formIdsArray } },
      select: { id: true, formSchema: true }
    });
    const formsMap = new Map(forms.map(f => [f.id, f]));

    // 2. Contar submissões agrupadas por formId + status (1 query)
    const statusCounts = await prisma.formSubmission.groupBy({
      by: ['formId', 'status'],
      where: { formId: { in: formIdsArray } },
      _count: { id: true }
    });

    // 3. Contar submissões de hoje agrupadas por formId (1 query)
    const todayCounts = await prisma.formSubmission.groupBy({
      by: ['formId'],
      where: {
        formId: { in: formIdsArray },
        createdAt: { gte: today }
      },
      _count: { id: true }
    });
    const todayMap = new Map(todayCounts.map(t => [t.formId, t._count.id]));

    // 4. Calcular unread com uma única query SQL (LEFT JOIN)
    const unreadRows: { form_id: string; unread_count: bigint }[] = await prisma.$queryRawUnsafe(`
      SELECT fs.form_id, COUNT(fs.id)::bigint AS unread_count
      FROM form_submissions fs
      LEFT JOIN activity_logs al
        ON al.resource_id = fs.id
        AND al.resource_type = 'submission'
        AND al.action = 'view'
      WHERE fs.form_id = ANY($1)
        AND al.id IS NULL
      GROUP BY fs.form_id
    `, formIdsArray);
    const unreadByForm = new Map<string, number>();
    for (const row of unreadRows) {
      unreadByForm.set(row.form_id, Number(row.unread_count));
    }

    // 6. Montar resultado final
    const statsMap: Record<string, any> = {};
    for (const formId of formIdsArray) {
      const form = formsMap.get(formId);
      const formSchema = form?.formSchema as any;

      const counts = statusCounts.filter(c => c.formId === formId);
      const total = counts.reduce((sum, c) => sum + c._count.id, 0);
      const pending = counts.find(c => c.status === 'pending')?._count.id || 0;
      const approved = counts.find(c => c.status === 'approved')?._count.id || 0;
      const rejected = counts.find(c => c.status === 'rejected')?._count.id || 0;

      statsMap[formId] = {
        total,
        pending,
        approved,
        rejected,
        unread: unreadByForm.get(formId) || 0,
        todaySubmissions: todayMap.get(formId) || 0,
        requiresApproval: formSchema?.approvalWorkflow?.requiresApproval || false
      };
    }

    return res.json({
      success: true,
      data: statsMap
    });
  } catch (error) {
    logger.error('Erro ao buscar estatísticas em lote:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/forms/:formId/columns - Obter colunas customizadas de um formulário
router.get('/:formId/columns', authenticateToken, async (req: Request, res: Response) => {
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
      where: { id: formIdString },
      select: { formSchema: true }
    });
    
    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }
    
    const formSchema = form.formSchema as any;
    const columns = formSchema?.customColumns || [];
    
    return res.json({
      success: true,
      data: columns
    });
  } catch (error) {
    logger.error('Erro ao buscar colunas customizadas:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/forms/:formId/columns - Adicionar coluna customizada
router.post('/:formId/columns', authenticateToken, requireAdminOrFormOwner, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const columnData = req.body;
    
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
    const customColumns = formSchema?.customColumns || [];
    
    // Sanitizar key para evitar conflito com campos do sistema
    const RESERVED_KEYS = new Set(['id', 'approvalStatus', 'submittedAt', 'submitter.name', 'submitter.email']);
    let safeKey: string = columnData.key || `col_${Date.now()}`;
    if (RESERVED_KEYS.has(safeKey)) safeKey = `custom_${safeKey}`;

    const newColumn = {
      id: columnData.id || `col_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      formId: formId,
      label: columnData.label,
      key: safeKey,
      type: columnData.type || 'text',
      width: columnData.width || 150,
      visible: columnData.visible !== undefined ? columnData.visible : true,
      sortable: columnData.sortable !== undefined ? columnData.sortable : true,
      editable: columnData.editable !== undefined ? columnData.editable : true,
      pinned: columnData.pinned || false,
      options: columnData.options,
      colorConfig: columnData.colorConfig,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    customColumns.push(newColumn);
    
    // Atualizar formulário
    await prisma.form.update({
      where: { id: formIdString },
      data: {
        formSchema: {
          ...formSchema,
          customColumns
        }
      }
    });
    
    // Adicionar campo vazio para a nova coluna em todas as submissões existentes
    const submissions = await prisma.formSubmission.findMany({
      where: { formId: formIdString }
    });
    
    for (const submission of submissions) {
      const submissionData = submission.submissionData as any;
      if (!submissionData[newColumn.id]) {
        submissionData[newColumn.id] = '';
        await prisma.formSubmission.update({
          where: { id: submission.id },
          data: { submissionData }
        });
      }
    }
    
    logger.info('✅ [Backend] Coluna criada:', {
      id: newColumn.id,
      label: newColumn.label,
      type: newColumn.type
    });
    
    return res.status(201).json({
      success: true,
      data: newColumn,
      message: 'Coluna customizada criada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao criar coluna customizada:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/forms/:formId/columns/:columnId - Atualizar coluna customizada
router.put('/:formId/columns/:columnId', authenticateToken, requireAdminOrFormOwner, async (req: Request, res: Response) => {
  try {
    const { formId, columnId } = req.params;
    const updates = req.body;
    
    if (!formId || !columnId) {
      return res.status(400).json({
        success: false,
        message: 'formId e columnId são obrigatórios'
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
    const customColumns = formSchema?.customColumns || [];
    
    const columnIndex = customColumns.findIndex((col: any) => col.id === columnId);
    
    if (columnIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Coluna não encontrada'
      });
    }
    
    const oldColumn = customColumns[columnIndex];
    const updatedColumn = {
      ...oldColumn,
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    customColumns[columnIndex] = updatedColumn;
    
    await prisma.form.update({
      where: { id: formIdString },
      data: {
        formSchema: {
          ...formSchema,
          customColumns
        }
      }
    });
    
    return res.json({
      success: true,
      data: updatedColumn,
      message: 'Coluna atualizada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao atualizar coluna customizada:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// DELETE /api/forms/:formId/columns/:columnId - Remover coluna customizada
router.delete('/:formId/columns/:columnId', authenticateToken, requireAdminOrFormOwner, async (req: Request, res: Response) => {
  try {
    const { formId, columnId } = req.params;
    
    if (!formId || !columnId) {
      return res.status(400).json({
        success: false,
        message: 'formId e columnId são obrigatórios'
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
    const customColumns = formSchema?.customColumns || [];
    
    const columnIndex = customColumns.findIndex((col: any) => col.id === columnId);
    
    if (columnIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Coluna não encontrada'
      });
    }
    
    customColumns.splice(columnIndex, 1);
    
    await prisma.form.update({
      where: { id: formIdString },
      data: {
        formSchema: {
          ...formSchema,
          customColumns
        }
      }
    });
    
    return res.json({
      success: true,
      message: 'Coluna removida com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao remover coluna customizada:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PATCH /api/forms/:formId/columns/:columnId/width - Atualizar apenas largura da coluna
router.patch('/:formId/columns/:columnId/width', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId, columnId } = req.params;
    const { width } = req.body;
    
    if (!formId || !columnId) {
      return res.status(400).json({
        success: false,
        message: 'formId e columnId são obrigatórios'
      });
    }
    
    if (!width || typeof width !== 'number' || width < 50 || width > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Largura deve ser um número entre 50 e 1000 pixels'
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
    const customColumns = formSchema?.customColumns || [];
    
    const columnIndex = customColumns.findIndex((col: any) => col.id === columnId);
    
    if (columnIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Coluna não encontrada'
      });
    }
    
    const oldWidth = customColumns[columnIndex].width;
    customColumns[columnIndex].width = width;
    customColumns[columnIndex].updatedAt = new Date().toISOString();
    
    await prisma.form.update({
      where: { id: formIdString },
      data: {
        formSchema: {
          ...formSchema,
          customColumns
        }
      }
    });
    
    logger.info('✅ [Backend] Largura da coluna atualizada:', {
      columnId,
      formId,
      oldWidth,
      newWidth: width
    });
    
    return res.json({
      success: true,
      data: customColumns[columnIndex],
      message: 'Largura da coluna atualizada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao atualizar largura da coluna:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/forms/:formId/history - Histórico de um formulário
router.get('/:formId/history', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    
    if (!formId) {
      return res.status(400).json({
        success: false,
        message: 'formId é obrigatório'
      });
    }
    
    // Buscar logs de atividade relacionados ao formulário
    const formIdString = formId as string;
    const history = await prisma.activityLog.findMany({
      where: {
        resourceType: 'form',
        resourceId: formIdString
      },
      include: {
        user: {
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
    
    // Mapear para formato esperado pelo frontend
    const mappedHistory = history.map(log => ({
      id: log.id,
      submissionId: null,
      formId: log.resourceId || '',
      userId: log.userId || '',
      userName: (log as any).user?.name || 'Sistema',
      action: log.action,
      entityType: 'form' as const,
      fieldChanged: (log.details as any)?.fieldChanged,
      oldValue: (log.details as any)?.oldValue,
      newValue: (log.details as any)?.newValue,
      timestamp: log.createdAt.toISOString(),
      metadata: log.details as any
    }));
    
    return res.json({
      success: true,
      data: mappedHistory
    });
  } catch (error) {
    logger.error('Erro ao buscar histórico do formulário:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

export { router as formRoutes };