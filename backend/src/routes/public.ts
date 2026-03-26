import express from 'express'
import { prisma } from '../lib/prisma'
import { logger } from '../utils/logger'
import { ESTADOS_BR, readActiveStates } from './states'
import { SubmissionValidator } from '../services/submissionValidator'
import { submissionStreamService } from '../services/submissionStreamService'
import { AutoIncrementService } from '../services/autoIncrementService'
import { FileService } from '../services/fileService'

const router = express.Router()

// GET /api/public/forms - Listar formulários públicos
router.get('/forms', async (req, res) => {
  try {
    const { page = 1, limit, sector, search, state } = req.query
    
    // Se limit não for especificado, buscar todos os formulários (sem limite)
    const limitValue = limit ? Number(limit) : undefined;
    const skip = limitValue ? (Number(page) - 1) * limitValue : 0;
    
    // Construir filtros
    const where: any = {
      isPublished: true,
      isActive: true
    }
    
    if (sector) {
      where.sectorId = sector
    }

    if (state) {
      where.formSchema = {
        path: ['settings', 'stateIds'],
        array_contains: state as string
      }
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } }
      ]
    }
    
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
    logger.error('Erro ao buscar formulários públicos:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/public/pinned-forms - Formulários fixados na sidebar
router.get('/pinned-forms', async (_req, res) => {
  try {
    const forms = await prisma.form.findMany({
      where: { isPublished: true, isActive: true },
      select: { id: true, title: true, description: true, formSchema: true }
    })

    const pinned = forms
      .filter((f: any) => (f.formSchema as any)?.settings?.pinnedInSidebar === true)
      .map((f: any) => ({
        id: f.id,
        title: f.title,
        description: f.description,
      }))

    return res.json({ success: true, data: pinned })
  } catch (error) {
    logger.error('Erro ao buscar formulários fixados:', error)
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' })
  }
})

/**
 * Imagem de orientação (campo display_image) — sem autenticação, apenas se o formulário
 * estiver publicado e o campo referenciar o arquivo pelo id.
 */
router.get('/forms/:formId/instruction-image/:fieldId', async (req, res) => {
  try {
    const { formId, fieldId } = req.params
    const form = await prisma.form.findFirst({
      where: { id: formId, isPublished: true, isActive: true },
      select: { id: true, formSchema: true },
    })
    if (!form) {
      return res.status(404).json({ success: false, message: 'Formulário não encontrado' })
    }
    const fields = (form.formSchema as { fields?: unknown })?.fields
    if (!Array.isArray(fields)) {
      return res.status(404).json({ success: false, message: 'Campo não encontrado' })
    }
    const field = fields.find(
      (f: { id?: string; type?: string }) => f?.id === fieldId && f?.type === 'display_image'
    ) as { properties?: { imageFileId?: string } } | undefined
    if (!field?.properties?.imageFileId || typeof field.properties.imageFileId !== 'string') {
      return res.status(404).json({ success: false, message: 'Imagem não configurada' })
    }
    const file = await FileService.getFile(field.properties.imageFileId)
    if (!file.mimeType?.toLowerCase().startsWith('image/')) {
      return res.status(400).json({ success: false, message: 'Arquivo não é uma imagem' })
    }
    const buffer = await FileService.getFileBuffer(file.id)
    res.setHeader('Content-Type', file.mimeType)
    res.setHeader('Cache-Control', 'public, max-age=86400')
    return res.send(buffer)
  } catch (error: any) {
    logger.error('Erro ao servir imagem de orientação:', error)
    return res.status(404).json({
      success: false,
      message: error?.message || 'Imagem não encontrada',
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
        }
      }
    })

    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      })
    }

    return res.json({
      success: true,
      data: form
    })
  } catch (error) {
    logger.error('Erro ao buscar formulário:', error)
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// POST /api/public/submissions - Submeter formulário
router.post('/submissions', async (req, res) => {
  try {
    const { formId, submissionData, submittedBy } = req.body

    // Validação básica de entrada
    if (!formId || !submissionData) {
      return res.status(400).json({
        success: false,
        message: 'formId e submissionData são obrigatórios'
      })
    }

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
        message: 'Formulário não encontrado ou não está disponível'
      })
    }

    // Normalizar submittedBy: usar null para envios anônimos (evita violação de FK com tabela users)
    const formSchema = form.formSchema as any
    const resolvedSubmittedBy = (submittedBy && submittedBy !== 'anonymous') ? String(submittedBy) : null

    // Validar submissionData contra o schema do formulário
    if (formSchema?.fields && Array.isArray(formSchema.fields)) {
      const validationResult = SubmissionValidator.validateSubmission(formSchema, submissionData)
      if (!validationResult.isValid) {
        logger.warn('Validação de submissão falhou', {
          formId,
          errors: validationResult.errors,
          submittedFields: Object.keys(submissionData),
          schemaFieldIds: formSchema.fields.map((f: any) => f.id)
        })
        return res.status(400).json({
          success: false,
          message: 'Dados da submissão inválidos',
          errors: validationResult.errors
        })
      }
    }

    // Verificar se usuário já submeteu este formulário (se não permitir múltiplas submissões)
    if (!formSchema?.settings?.allowMultipleSubmissions && resolvedSubmittedBy) {
      const existingSubmission = await prisma.formSubmission.findFirst({
        where: {
          formId,
          submittedBy: resolvedSubmittedBy
        }
      })
      
      if (existingSubmission) {
        return res.status(409).json({
          success: false,
          message: 'Você já submeteu este formulário'
        })
      }
    }

    // Injetar valores de campos auto-increment
    const finalSubmissionData = await AutoIncrementService.injectAutoIncrementValues(
      formId,
      formSchema,
      submissionData
    );

    const submission = await prisma.formSubmission.create({
      data: {
        formId,
        ...(resolvedSubmittedBy != null ? { submittedBy: resolvedSubmittedBy } : {}),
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
    })

    logger.info('Submissão criada (pública)', {
      submissionId: submission.id,
      formId,
      submittedBy: submittedBy || 'anonymous',
      fieldsCount: Object.keys(submissionData).length
    });

    submissionStreamService.notify(formId, 'submission:new', {
      id: submission.id,
      status: submission.status,
      source: 'form',
      submittedBy: submission.submittedBy,
      submissionData: submission.submissionData,
      createdAt: submission.createdAt?.toISOString?.() || new Date().toISOString(),
    });

    // Executar integrações de forma assíncrona (não bloquear resposta)
    logger.info('Iniciando execução de integrações (pública)', {
      submissionId: submission.id,
      formId: submission.formId
    });
    
    // Usar import dinâmico para evitar dependência circular
    (async () => {
      try {
        const { IntegrationService } = await import('../services/integrations/integrationService');
        logger.info('IntegrationService importado com sucesso (pública)');
        await IntegrationService.executeSubmissionIntegrations(submission);
        logger.info('Execução de integrações concluída (pública)', {
          submissionId: submission.id
        });
      } catch (error: any) {
        logger.error('Erro ao executar integrações (não crítico - pública):', {
          submissionId: submission.id,
          error: error.message,
          stack: error.stack
        });
      }
    })();

    return res.status(201).json({
      success: true,
      data: submission,
      message: 'Formulário enviado com sucesso'
    })
  } catch (error) {
    logger.error('Erro ao submeter formulário:', error)
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/public/submissions/:id - Buscar submissão específica
router.get('/submissions/:id', async (req, res) => {
  try {
    const { id } = req.params
    
    const submission = await prisma.formSubmission.findUnique({
      where: { id },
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

    return res.json({
      success: true,
      data: submission
    })
  } catch (error) {
    logger.error('Erro ao buscar submissão:', error)
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/public/submissions/user/:userId - Listar submissões do usuário
router.get('/submissions/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 10, status, startDate, endDate, formId, search, sortBy, sortOrder } = req.query

    const skip = (Number(page) - 1) * Number(limit)
    const take = Number(limit)

    const where: any = {
      submittedBy: userId,
      status: { not: 'draft' }
    }

    if (status && status !== 'all') {
      where.status = status
    }

    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) where.createdAt.gte = new Date(startDate as string)
      if (endDate) where.createdAt.lte = new Date(endDate as string)
    }

    if (formId) {
      where.formId = formId
    }

    if (search) {
      where.form = {
        title: {
          contains: search as string,
          mode: 'insensitive'
        }
      }
    }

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
          }
        },
        orderBy: {
          [(['createdAt', 'updatedAt', 'status'].includes(sortBy as string) ? sortBy as string : 'createdAt')]: sortOrder === 'asc' ? 'asc' : 'desc'
        }
      }),
      prisma.formSubmission.count({ where })
    ])

    const totalPages = Math.ceil(total / Number(limit))

    return res.json({
      success: true,
      data: {
        submissions,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages
        }
      }
    })
  } catch (error) {
    logger.error('Erro ao buscar submissões do usuário:', error)
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/public/forms/:formId/next-sequence/:fieldId - Próximo número sequencial
router.get('/forms/:formId/next-sequence/:fieldId', async (req, res) => {
  try {
    const { formId, fieldId } = req.params

    const form = await prisma.form.findFirst({
      where: { id: formId, isPublished: true, isActive: true }
    })

    if (!form) {
      return res.status(404).json({ success: false, message: 'Formulário não encontrado' })
    }

    const formSchema = form.formSchema as any
    const field = formSchema?.fields?.find((f: any) => f.id === fieldId)

    if (!field || !field.properties?.autoIncrement) {
      return res.status(400).json({ success: false, message: 'Campo não é auto-incremento' })
    }

    const startFrom = field.properties.autoIncrementStartFrom ?? 1
    const nextNumber = await AutoIncrementService.getNextSequentialNumber(formId, fieldId, startFrom)

    return res.json({ success: true, data: { nextNumber } })
  } catch (error) {
    logger.error('Erro ao buscar próximo número sequencial:', error)
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' })
  }
})

// GET /api/public/states - Listar estados ativos para o submission-app
router.get('/states', (_req, res) => {
  try {
    const activeIds = readActiveStates()
    const data = ESTADOS_BR.filter((e) => activeIds.includes(e.id))
    return res.json({ success: true, data })
  } catch (error) {
    logger.error('Erro ao buscar estados:', error)
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' })
  }
})

// GET /api/public/sectors - Listar setores públicos
router.get('/sectors', async (_req, res) => {
  try {
    const sectors = await prisma.sector.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        color: true,
        icon: true
      },
      orderBy: { name: 'asc' }
    })

    return res.json({
      success: true,
      data: sectors
    })
  } catch (error) {
    logger.error('Erro ao buscar setores:', error)
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

export default router
