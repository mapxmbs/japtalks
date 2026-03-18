import express from 'express'
import { prisma } from '../lib/prisma'
import { logger } from '../utils/logger'
import { authenticateToken, requireRole } from '../middleware/auth'

const router = express.Router()

// Middleware de autenticação para todas as rotas do dashboard
router.use(authenticateToken)

// GET /api/dashboard/stats - Estatísticas gerais do dashboard
router.get('/stats', requireRole(['admin']), async (_req, res) => {
  try {
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)

    const [
      totalForms,
      publishedForms,
      totalSubmissions,
      pendingSubmissions,
      approvedSubmissions,
      totalUsers,
      activeUsers,
      totalSectors,
      submissionsToday
    ] = await Promise.all([
      prisma.form.count(),
      prisma.form.count({ where: { isPublished: true } }),
      prisma.formSubmission.count({ where: { source: { not: 'table' } } }),
      prisma.formSubmission.count({ where: { status: 'pending', source: { not: 'table' } } }),
      prisma.formSubmission.count({ where: { isApproved: true, source: { not: 'table' } } }),
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.sector.count({ where: { isActive: true } }),
      prisma.formSubmission.count({ where: { createdAt: { gte: startOfToday }, source: { not: 'table' } } })
    ])

    // Estatísticas de submissões por mês (últimos 6 meses)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    // Agrupar por mês usando raw query para melhor performance
    const submissionsByMonth = await prisma.$queryRaw`
      SELECT 
        DATE_TRUNC('month', "created_at") as month,
        COUNT(*)::int as count
      FROM "form_submissions"
      WHERE "created_at" >= ${sixMonthsAgo}
      GROUP BY DATE_TRUNC('month', "created_at")
      ORDER BY month ASC
    `

    // Estatísticas de formulários mais populares
    const popularForms = await prisma.form.findMany({
      where: { isPublished: true },
      include: {
        _count: {
          select: {
            submissions: true
          }
        }
      },
      orderBy: {
        submissions: {
          _count: 'desc'
        }
      },
      take: 5
    })

    res.json({
      success: true,
      data: {
        // Formato esperado pelo frontend (nível superior)
        totalForms: Number(totalForms),
        totalSubmissions: Number(totalSubmissions),
        pendingApprovals: Number(pendingSubmissions),
        approvedToday: Number(approvedSubmissions),
        responsesToday: Number(submissionsToday),
        newToday: Number(submissionsToday),
        totalUsers: Number(totalUsers),
        activeUsers: Number(activeUsers),
        overview: {
          totalForms: Number(totalForms),
          publishedForms: Number(publishedForms),
          totalSubmissions: Number(totalSubmissions),
          pendingSubmissions: Number(pendingSubmissions),
          approvedSubmissions: Number(approvedSubmissions),
          totalUsers: Number(totalUsers),
          activeUsers: Number(activeUsers),
          totalSectors: Number(totalSectors)
        },
        submissionsByMonth: submissionsByMonth as any[],
        popularForms: popularForms.map((form: any) => ({
          id: form.id,
          title: form.title,
          submissionCount: Number(form._count.submissions)
        }))
      }
    })
  } catch (error) {
    logger.error('Erro ao buscar estatísticas do dashboard:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/dashboard/recent-submissions - Submissões recentes
router.get('/recent-submissions', requireRole(['admin']), async (req, res) => {
  try {
    const { limit = 10 } = req.query

    const submissions = await prisma.formSubmission.findMany({
      where: { source: { not: 'table' } },
      take: Number(limit),
      include: {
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
    })

    // Mapear createdAt para submittedAt para compatibilidade com o frontend
    const submissionsWithMapping = submissions.map((sub: any) => ({
      ...sub,
      submittedAt: sub.createdAt,
      reviewedAt: sub.approvedAt
    }))

    res.json({
      success: true,
      data: submissionsWithMapping
    })
  } catch (error) {
    logger.error('Erro ao buscar submissões recentes:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/dashboard/forms - Listar formulários para o dashboard
router.get('/forms', requireRole(['admin']), async (req, res) => {
  try {
    const { page = 1, limit, isPublished, isActive, sector } = req.query
    
    // Se limit não for especificado, buscar todos os formulários (sem limite)
    const limitValue = limit ? Number(limit) : undefined;
    const skip = limitValue ? (Number(page) - 1) * limitValue : 0;
    
    // Construir filtros
    const where: any = {}
    if (isPublished !== undefined) where.isPublished = isPublished === 'true'
    if (isActive !== undefined) where.isActive = isActive === 'true'
    if (sector) where.sectorId = sector
    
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
        },
        sector: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        },
        _count: {
          select: {
            submissions: true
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
    ])

    res.json({
      success: true,
      data: forms,
      pagination: {
        page: Number(page),
        limit: limitValue || total,
        total: Number(total),
        pages: limitValue ? Math.ceil(Number(total) / limitValue) : 1
      }
    })
  } catch (error) {
    logger.error('Erro ao buscar formulários do dashboard:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/dashboard/submissions - Listar submissões para o dashboard
router.get('/submissions', requireRole(['admin']), async (req, res) => {
  try {
    const { page = 1, limit = 10, status, formId, userId, search } = req.query
    
    const skip = (Number(page) - 1) * Number(limit)
    const take = Number(limit)
    
    // Construir filtros — excluir entradas criadas diretamente na tabela
    const where: any = { source: { not: 'table' } }
    if (status) where.status = status
    if (formId) where.formId = formId
    if (userId) where.submittedBy = userId

    if (search && typeof search === 'string' && search.trim()) {
      where.submitter = {
        OR: [
          { name: { contains: search.trim(), mode: 'insensitive' } },
          { email: { contains: search.trim(), mode: 'insensitive' } },
        ],
      }
    }
    
    // Buscar submissões com paginação
    const [submissions, total] = await Promise.all([
      prisma.formSubmission.findMany({
        where,
        skip,
        take,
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
          },
          approver: {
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
      }),
      prisma.formSubmission.count({ where })
    ])

    // Mapear createdAt para submittedAt e usar dados originais para inbox
    const submissionsWithMapping = submissions.map((sub: any) => ({
      ...sub,
      submissionData: sub.originalSubmissionData ?? sub.submissionData,
      submittedAt: sub.createdAt,
      reviewedAt: sub.approvedAt
    }))

    res.json({
      success: true,
      data: submissionsWithMapping,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: Number(total),
        pages: Math.ceil(Number(total) / Number(limit))
      }
    })
  } catch (error) {
    logger.error('Erro ao buscar submissões do dashboard:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// PUT /api/dashboard/submissions/:id/approve - Aprovar submissão
router.put('/submissions/:id/approve', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params
    const { comments } = req.body
    const userId = (req as any).user.id

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      })
    }

    const submission = await prisma.formSubmission.update({
      where: { id },
      data: {
        status: 'approved',
        isApproved: true,
        approvedBy: userId,
        approvedAt: new Date(),
        comments
      },
      include: {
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
      }
    })

    return res.json({
      success: true,
      data: submission,
      message: 'Submissão aprovada com sucesso'
    })
  } catch (error) {
    logger.error('Erro ao aprovar submissão:', error)
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// PUT /api/dashboard/submissions/:id/reject - Rejeitar submissão
router.put('/submissions/:id/reject', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params
    const { comments } = req.body
    const userId = (req as any).user.id

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      })
    }

    const submission = await prisma.formSubmission.update({
      where: { id },
      data: {
        status: 'rejected',
        isApproved: false,
        approvedBy: userId,
        approvedAt: new Date(),
        comments
      },
      include: {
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
      }
    })

    return res.json({
      success: true,
      data: submission,
      message: 'Submissão rejeitada com sucesso'
    })
  } catch (error) {
    logger.error('Erro ao rejeitar submissão:', error)
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/dashboard/activity - Atividades recentes
router.get('/activity', requireRole(['admin']), async (req, res) => {
  try {
    const { limit = 20 } = req.query

    // Buscar atividades recentes (formulários criados, submissões, aprovações)
    const [recentForms, recentSubmissions, recentApprovals] = await Promise.all([
      // Formulários criados recentemente
      prisma.form.findMany({
        take: Number(limit),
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
      }),
      // Submissões recentes
      prisma.formSubmission.findMany({
        where: { source: { not: 'table' } },
        take: Number(limit),
        include: {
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
      }),
      // Aprovações recentes
      prisma.formSubmission.findMany({
        where: {
          isApproved: true,
          approvedAt: {
            not: null
          },
          source: { not: 'table' },
        },
        take: Number(limit),
        include: {
          form: {
            select: {
              id: true,
              title: true
            }
          },
          approver: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: {
          approvedAt: 'desc'
        }
      })
    ])

    // Combinar e formatar atividades
    const activities: any[] = []

    // Adicionar formulários criados
    recentForms.forEach(form => {
      activities.push({
        id: `form-${form.id}`,
        type: 'form_created',
        title: `Formulário "${form.title}" criado`,
        description: form.description || '',
        userId: form.createdBy,
        userName: (form as any).creator?.name || 'Desconhecido',
        userEmail: (form as any).creator?.email || '',
        timestamp: form.createdAt.toISOString(),
        metadata: {
          formId: form.id,
          formTitle: form.title
        }
      })
    })

    // Adicionar submissões
    recentSubmissions.forEach(submission => {
      activities.push({
        id: `submission-${submission.id}`,
        type: 'submission_created',
        title: `Nova submissão em "${(submission as any).form?.title}"`,
        description: `Status: ${submission.status}`,
        userId: submission.submittedBy,
        userName: (submission as any).submitter?.name || 'Desconhecido',
        userEmail: (submission as any).submitter?.email || '',
        timestamp: submission.createdAt.toISOString(),
        metadata: {
          submissionId: submission.id,
          formId: submission.formId,
          formTitle: (submission as any).form?.title,
          status: submission.status
        }
      })
    })

    // Adicionar aprovações
    recentApprovals.forEach(submission => {
      activities.push({
        id: `approval-${submission.id}`,
        type: 'submission_approved',
        title: `Submissão aprovada em "${(submission as any).form?.title}"`,
        description: submission.comments || '',
        userId: submission.approvedBy || '',
        userName: (submission as any).approver?.name || 'Desconhecido',
        userEmail: (submission as any).approver?.email || '',
        timestamp: submission.approvedAt?.toISOString() || submission.updatedAt.toISOString(),
        metadata: {
          submissionId: submission.id,
          formId: submission.formId,
          formTitle: (submission as any).form?.title
        }
      })
    })

    // Ordenar por timestamp (mais recente primeiro) e limitar
    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    const limitedActivities = activities.slice(0, Number(limit))

    res.json({
      success: true,
      data: limitedActivities
    })
  } catch (error) {
    logger.error('Erro ao buscar atividades recentes:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

export default router
