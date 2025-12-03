import express from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticateToken } from '../middleware/auth'
import { requirePermission, Permission } from '../middleware/auth'
import { rateLimiter } from '../middleware/rateLimiting'
import { validateRequest } from '../middleware/validation'
import { z } from 'zod'

const router = express.Router()
const prisma = new PrismaClient()

// Schema de validação para aprovação
const approvalSchema = z.object({
  submissionId: z.string().uuid(),
  approved: z.boolean(),
  comments: z.string().optional()
})

// Schema de validação para filtros
const filterSchema = z.object({
  status: z.string().optional(),
  sector: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional()
})

// GET /api/dashboard/stats - Estatísticas do dashboard
router.get('/stats', 
  authenticateToken,
  async (_req, res) => {
    try {
      const [
        totalForms,
        totalSubmissions,
        pendingApprovals,
        approvedToday,
        rejectedToday,
        totalUsers,
        activeUsers,
        formsCreatedThisMonth,
        submissionsThisMonth
      ] = await Promise.all([
        // Total de formulários
        prisma.form.count({
          where: { isPublished: true }
        }),
        
        // Total de submissões
        prisma.formSubmission.count(),
        
        // Submissões pendentes
        prisma.formSubmission.count({
          where: { status: 'pending' }
        }),
        
        // Aprovadas hoje
        prisma.formSubmission.count({
          where: {
            status: 'approved',
            approvedAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0))
            }
          }
        }),
        
        // Rejeitadas hoje
        prisma.formSubmission.count({
          where: {
            status: 'rejected',
            approvedAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0))
            }
          }
        }),
        
        // Total de usuários
        prisma.user.count(),
        
        // Usuários ativos (últimos 30 dias)
        prisma.user.count({
          where: {
            updatedAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            }
          }
        }),
        
        // Formulários criados este mês
        prisma.form.count({
          where: {
            createdAt: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            }
          }
        }),
        
        // Submissões este mês
        prisma.formSubmission.count({
          where: {
            createdAt: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            }
          }
        })
      ])

      res.json({
        success: true,
        data: {
          totalForms,
          totalSubmissions,
          pendingApprovals,
          approvedToday,
          rejectedToday,
          totalUsers,
          activeUsers,
          formsCreatedThisMonth,
          submissionsThisMonth
        }
      })
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// GET /api/dashboard/activity - Atividades recentes
router.get('/activity', 
  authenticateToken,
  async (_req, res) => {
    try {
      const activities = await prisma.formSubmission.findMany({
        take: 10,
        orderBy: {
          createdAt: 'desc'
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

      const formattedActivities = activities.map(submission => ({
        id: submission.id,
        type: 'submission',
        title: 'Nova submissão recebida',
        description: `Formulário "${submission.form.title}" foi preenchido`,
        user: {
          name: submission.submitter.name,
          email: submission.submitter.email
        },
        timestamp: submission.createdAt,
        metadata: {
          formId: submission.form.id,
          submissionId: submission.id
        }
      }))

      res.json({
        success: true,
        data: formattedActivities
      })
    } catch (error) {
      console.error('Erro ao buscar atividades recentes:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// GET /api/dashboard/submissions - Listar submissões para aprovação
router.get('/submissions', 
  authenticateToken,
  requirePermission(Permission.APPROVE_SUBMISSIONS),
  validateRequest(filterSchema),
  async (req, res) => {
    try {
      const { status, sector, startDate, endDate, page = '1', limit = '10' } = req.query
      const pageNum = parseInt(page as string)
      const limitNum = parseInt(limit as string)
      const skip = (pageNum - 1) * limitNum

      const where: any = {}

      if (status) {
        where.status = status
      }

      if (startDate || endDate) {
        where.createdAt = {}
        if (startDate) {
          where.createdAt.gte = new Date(startDate as string)
        }
        if (endDate) {
          where.createdAt.lte = new Date(endDate as string)
        }
      }

      if (sector) {
        where.form = {
          sector: {
            id: sector
          }
        }
      }

      const [submissions, total] = await Promise.all([
        prisma.formSubmission.findMany({
          where,
          skip,
          take: limitNum,
          include: {
            form: {
              select: {
                id: true,
                title: true,
                description: true,
                sector: {
                  select: {
                    id: true,
                    name: true,
                    color: true
                  }
                }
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
        prisma.formSubmission.count({ where })
      ])

      res.json({
        success: true,
        data: submissions,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      })
    } catch (error) {
      console.error('Erro ao buscar submissões:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// POST /api/dashboard/approve - Aprovar submissão
router.post('/approve', 
  authenticateToken,
  requirePermission(Permission.APPROVE_SUBMISSIONS),
  rateLimiter,
  validateRequest(approvalSchema),
  async (req, res) => {
    try {
      const { submissionId, approved, comments } = req.body
      const approverId = (req as any).user?.id

      const submission = await prisma.formSubmission.findUnique({
        where: { id: submissionId }
      })

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: 'Submissão não encontrada'
        })
      }

      if (submission.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Submissão já foi processada'
        })
      }

      const updatedSubmission = await prisma.formSubmission.update({
        where: { id: submissionId },
        data: {
          status: approved ? 'approved' : 'rejected',
          isApproved: approved,
          approvedBy: approverId,
          approvedAt: new Date(),
          comments: comments || null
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

      res.json({
        success: true,
        data: updatedSubmission,
        message: `Submissão ${approved ? 'aprovada' : 'rejeitada'} com sucesso`
      })
    } catch (error) {
      console.error('Erro ao aprovar submissão:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// GET /api/dashboard/reports/submissions - Dados para relatórios
router.get('/reports/submissions', 
  authenticateToken,
  requirePermission(Permission.VIEW_REPORTS),
  validateRequest(filterSchema),
  async (req, res) => {
    try {
      const { startDate, endDate, status, sector } = req.query

      const where: any = {}

      if (status) {
        where.status = status
      }

      if (startDate || endDate) {
        where.createdAt = {}
        if (startDate) {
          where.createdAt.gte = new Date(startDate as string)
        }
        if (endDate) {
          where.createdAt.lte = new Date(endDate as string)
        }
      }

      if (sector) {
        where.form = {
          sector: {
            id: sector
          }
        }
      }

      const submissions = await prisma.formSubmission.findMany({
        where,
        include: {
          form: {
            select: {
              id: true,
              title: true,
              sector: {
                select: {
                  id: true,
                  name: true
                }
              }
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

      res.json({
        success: true,
        data: submissions
      })
    } catch (error) {
      console.error('Erro ao buscar dados de relatórios:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// GET /api/dashboard/reports/charts - Dados para gráficos
router.get('/reports/charts', 
  authenticateToken,
  requirePermission(Permission.VIEW_REPORTS),
  async (req, res) => {
    try {
      const { chartType, startDate, endDate } = req.query

      const where: any = {}
      if (startDate || endDate) {
        where.createdAt = {}
        if (startDate) {
          where.createdAt.gte = new Date(startDate as string)
        }
        if (endDate) {
          where.createdAt.lte = new Date(endDate as string)
        }
      }

      let chartData: any[] = []

      switch (chartType) {
        case 'submissions_by_status':
          const statusData = await prisma.formSubmission.groupBy({
            by: ['status'],
            where,
            _count: {
              status: true
            }
          })
          chartData = statusData.map(item => ({
            name: item.status === 'approved' ? 'Aprovadas' : 
                  item.status === 'rejected' ? 'Rejeitadas' : 'Pendentes',
            value: item._count.status
          }))
          break

        case 'submissions_by_department':
          const departmentData = await prisma.formSubmission.findMany({
            where,
            include: {
              form: {
                select: {
                  sector: {
                    select: {
                      name: true
                    }
                  }
                }
              }
            }
          })
          
          const departmentCounts = departmentData.reduce((acc, submission) => {
            const department = submission.form.sector?.name || 'Sem setor'
            acc[department] = (acc[department] || 0) + 1
            return acc
          }, {} as Record<string, number>)

          chartData = Object.entries(departmentCounts).map(([name, value]) => ({
            name,
            value
          }))
          break

        default:
          chartData = []
      }

      res.json({
        success: true,
        data: chartData
      })
    } catch (error) {
      console.error('Erro ao buscar dados dos gráficos:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// POST /api/dashboard/reports/export - Exportar dados
router.post('/reports/export', 
  authenticateToken,
  requirePermission(Permission.EXPORT_REPORTS),
  rateLimiter,
  async (req, res) => {
    try {
      const { format } = req.body

      // Implementar lógica de exportação baseada no formato
      // Por enquanto, retornar dados em JSON
      const submissions = await prisma.formSubmission.findMany({
        include: {
          form: {
            select: {
              id: true,
              title: true,
              sector: {
                select: {
                  name: true
                }
              }
            }
          },
          submitter: {
            select: {
              name: true,
              email: true
            }
          }
        }
      })

      res.json({
        success: true,
        data: submissions,
        message: `Dados exportados em formato ${format}`
      })
    } catch (error) {
      console.error('Erro ao exportar dados:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

export default router