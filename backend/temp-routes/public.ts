import express from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticateToken } from '../middleware/auth'
import { rateLimiter } from '../middleware/rateLimiting'
import { validateRequest } from '../middleware/validation'
import { z } from 'zod'

const router = express.Router()
const prisma = new PrismaClient()

// Schema de validação para submissão
const submissionSchema = z.object({
  formId: z.string().uuid(),
  submissionData: z.record(z.any()),
  submittedBy: z.string().uuid()
})

// GET /api/public/forms - Listar formulários públicos
router.get('/forms', async (_req, res) => {
  try {
    const forms = await prisma.form.findMany({
      where: {
        isPublished: true,
        isActive: true
      },
      select: {
        id: true,
        title: true,
        description: true,
        formSchema: true,
        createdAt: true,
        updatedAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        } as any,
        sector: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: forms
    })
  } catch (error) {
    console.error('Erro ao buscar formulários públicos:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/public/forms/:id - Buscar formulário específico
router.get('/forms/:id', async (req, res) => {
  try {
    const { id } = req.params

    const form = await prisma.form.findFirst({
      where: {
        id,
        isPublished: true,
        isActive: true
      },
      select: {
        id: true,
        title: true,
        description: true,
        formSchema: true,
        createdAt: true,
        updatedAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        } as any,
        sector: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        }
      }
    })

    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      })
    }

    res.json({
      success: true,
      data: form
    })
  } catch (error) {
    console.error('Erro ao buscar formulário:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// POST /api/public/submissions - Submeter formulário
router.post('/submissions', 
  rateLimiter,
  authenticateToken,
  validateRequest(submissionSchema),
  async (req, res) => {
    try {
      const { formId, submissionData, submittedBy } = req.body

      // Verificar se o formulário existe e está ativo
      const form = await prisma.form.findFirst({
        where: {
          id: formId,
          isPublished: true,
          isActive: true
        }
      })

      if (!form) {
        return res.status(404).json({
          success: false,
          message: 'Formulário não encontrado ou inativo'
        })
      }

      // Verificar se o usuário existe
      const user = await prisma.user.findUnique({
        where: { id: submittedBy }
      })

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado'
        })
      }

      // Criar submissão
      const submission = await prisma.formSubmission.create({
        data: {
          formId,
          submittedBy,
          submissionData,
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
      })

      res.status(201).json({
        success: true,
        data: submission,
        message: 'Formulário enviado com sucesso'
      })
    } catch (error) {
      console.error('Erro ao submeter formulário:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// GET /api/public/submissions/:id - Buscar submissão específica
router.get('/submissions/:id', 
  authenticateToken,
  async (req, res) => {
    try {
      const { id } = req.params
      const userId = (req as any).user?.id

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Usuário não autenticado'
        })
      }

      const submission = await prisma.formSubmission.findFirst({
        where: {
          id: id,
          submittedBy: userId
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
      })

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: 'Submissão não encontrada'
        })
      }

      res.json({
        success: true,
        data: submission
      })
    } catch (error) {
      console.error('Erro ao buscar submissão:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

// GET /api/public/submissions/user/:userId - Listar submissões do usuário
router.get('/submissions/user/:userId', 
  authenticateToken,
  async (req, res) => {
    try {
      const { userId } = req.params
      const currentUserId = (req as any).user?.id

      if (!currentUserId) {
        return res.status(401).json({
          success: false,
          message: 'Usuário não autenticado'
        })
      }

      // Verificar se o usuário pode acessar as submissões
      if (currentUserId !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      const submissions = await prisma.formSubmission.findMany({
        where: {
          submittedBy: userId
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
      console.error('Erro ao buscar submissões do usuário:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
)

export default router