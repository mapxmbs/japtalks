import { Router, Request, Response } from 'express';
import multer from 'multer';
import { authenticateToken, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';
import { CostCenterService } from '../services/japfinance/costCenterService';
import { ExpenseItemService } from '../services/japfinance/expenseItemService';
import { ExpenseUnitService } from '../services/japfinance/expenseUnitService';
import { FileService } from '../services/fileService';
import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

const router = Router();

// Configurar multer para armazenar em memória
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos Excel (.xlsx, .xls) são permitidos'));
    }
  },
});

// Middleware para capturar erros do multer
const handleMulterError = (err: any, _req: any, res: Response, next: any) => {
  if (err) {
    res.status(400).json({
      success: false,
      message: err.message || 'Erro ao processar arquivo',
    });
    return;
  }
  next();
};

router.use(authenticateToken);

// GET /api/cost-centers/departments
router.get('/departments', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const moduleName = req.query['moduleName'] as 'japfinance' | 'jappay' | undefined;
    
    // Se moduleName foi especificado, sempre passar userId para aplicar filtros de permissão
    // Se moduleName não foi especificado, não passar userId (permite que sistema_admin veja todos)
    const userId = moduleName ? req.user?.id : undefined;

    const departments = await CostCenterService.listDepartments(userId, moduleName);

    return res.json({
      success: true,
      data: departments,
    });
  } catch (error) {
    logger.error('Erro ao listar departamentos:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar departamentos',
    });
  }
});

// GET /api/cost-centers/departments/:id
router.get('/departments/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const moduleName = (req.query['moduleName'] as 'japfinance' | 'jappay') || 'japfinance';

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do departamento é obrigatório',
      });
    }

    const department = await CostCenterService.getDepartmentById(id, userId, moduleName);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Departamento não encontrado',
      });
    }

    return res.json({
      success: true,
      data: department,
    });
  } catch (error: any) {
    logger.error('Erro ao buscar departamento:', error);
    const message = error?.message ?? 'Erro interno ao buscar departamento';
    return res.status(message.includes('permissão') ? 403 : 500).json({
      success: false,
      message,
    });
  }
});

// POST /api/cost-centers/departments
router.post('/departments', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const schema = z.object({
      name: z.string().min(1, 'Nome do departamento é obrigatório'),
      description: z.string().optional(),
      managerId: z.string().uuid().optional(),
      isActive: z.boolean().optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const department = await CostCenterService.createDepartment(parseResult.data);

    return res.status(201).json({
      success: true,
      message: 'Departamento criado com sucesso',
      data: department,
    });
  } catch (error: any) {
    logger.error('Erro ao criar departamento:', error);
    const message = error?.message ?? 'Erro interno ao criar departamento';
    return res.status(message.includes('já existe') ? 409 : 500).json({
      success: false,
      message,
    });
  }
});

// PUT /api/cost-centers/departments/:id
router.put('/departments/:id', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const schema = z.object({
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      managerId: z.string().uuid().optional().nullable(),
      isActive: z.boolean().optional(),
    });

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do departamento é obrigatório',
      });
    }

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const department = await CostCenterService.updateDepartment(id, parseResult.data);

    return res.json({
      success: true,
      message: 'Departamento atualizado com sucesso',
      data: department,
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar departamento:', error);
    const message = error?.message ?? 'Erro interno ao atualizar departamento';
    const statusCode = message.includes('não encontrado')
      ? 404
      : message.includes('já existe')
        ? 409
        : 500;
    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
});

// GET /api/cost-centers/cost-centers
router.get('/cost-centers', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    // Se moduleName não for especificado, não passar (permite ver todos os centros de custo)
    // Isso é usado para criação de solicitações, onde todos devem poder ver todos os centros
    const moduleName = req.query['moduleName'] as 'japfinance' | 'jappay' | undefined;
    const departmentId = req.query['departmentId'] as string | undefined;
    const budgetYear = req.query['budgetYear'] ? Number(req.query['budgetYear']) : undefined;

    // Se moduleName não foi especificado, não passar userId para não aplicar filtros
    const userIdForFilter = moduleName ? userId : undefined;

    const costCenters = await CostCenterService.listCostCenters(departmentId, budgetYear, userIdForFilter, moduleName);

    return res.json({
      success: true,
      data: costCenters,
    });
  } catch (error) {
    logger.error('Erro ao listar centros de custo:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar centros de custo',
    });
  }
});

// GET /api/cost-centers/cost-centers/:id
router.get('/cost-centers/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do centro de custo é obrigatório',
      });
    }

    const costCenter = await CostCenterService.getCostCenterById(id);

    if (!costCenter) {
      return res.status(404).json({
        success: false,
        message: 'Centro de custo não encontrado',
      });
    }

    return res.json({
      success: true,
      data: costCenter,
    });
  } catch (error) {
    logger.error('Erro ao buscar centro de custo:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao buscar centro de custo',
    });
  }
});

// GET /api/cost-centers/cost-centers/code/:code
router.get('/cost-centers/code/:code', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { code } = req.params;
    const budgetYear = req.query['budgetYear'] ? Number(req.query['budgetYear']) : undefined;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Código do centro de custo é obrigatório',
      });
    }

    const costCenter = await CostCenterService.getCostCenterByCode(code, budgetYear);

    if (!costCenter) {
      return res.status(404).json({
        success: false,
        message: 'Centro de custo não encontrado',
      });
    }

    return res.json({
      success: true,
      data: costCenter,
    });
  } catch (error) {
    logger.error('Erro ao buscar centro de custo por código:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao buscar centro de custo',
    });
  }
});

// POST /api/cost-centers/cost-centers
router.post('/cost-centers', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const schema = z.object({
      code: z.string().min(1, 'Código do centro de custo é obrigatório'),
      description: z.string().optional(),
      departmentId: z.string().uuid('ID do departamento inválido'),
      budgetYear: z.number().int().min(2000).max(2100),
      budgetTotal: z.number().nonnegative('Orçamento total deve ser positivo'),
      tolerancePercentage: z.number().min(0).max(1).optional().nullable(),
      priority: z.number().int().optional(),
      metadata: z.any().optional(), // Permitir metadata para configurações especiais
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    // Converter null para undefined em tolerancePercentage
    const createData = {
      ...parseResult.data,
      tolerancePercentage: parseResult.data.tolerancePercentage ?? undefined,
    };
    
    const costCenter = await CostCenterService.createCostCenter(createData);

    return res.status(201).json({
      success: true,
      message: 'Centro de custo criado com sucesso',
      data: costCenter,
    });
  } catch (error: any) {
    logger.error('Erro ao criar centro de custo:', error);
    const message = error?.message ?? 'Erro interno ao criar centro de custo';
    return res.status(message.includes('já existe') ? 409 : 500).json({
      success: false,
      message,
    });
  }
});

// PUT /api/cost-centers/cost-centers/:id
router.put('/cost-centers/:id', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const schema = z.object({
      code: z.string().min(1).optional(),
      description: z.string().optional(),
      departmentId: z.string().uuid().optional(),
      budgetYear: z.number().int().min(2000).max(2100).optional(),
      budgetTotal: z.number().nonnegative().optional(),
      tolerancePercentage: z.number().min(0).max(1).optional().nullable(),
      priority: z.number().int().optional(),
      metadata: z.any().optional(), // Permitir metadata para configurações especiais
    });

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do centro de custo é obrigatório',
      });
    }

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const costCenter = await CostCenterService.updateCostCenter(id, parseResult.data);

    return res.json({
      success: true,
      message: 'Centro de custo atualizado com sucesso',
      data: costCenter,
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar centro de custo:', error);
    const message = error?.message ?? 'Erro interno ao atualizar centro de custo';
    const statusCode = message.includes('não encontrado')
      ? 404
      : message.includes('já existe')
        ? 409
        : 500;
    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
});

// DELETE /api/cost-centers/cost-centers/:id
router.delete('/cost-centers/:id', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do centro de custo é obrigatório',
      });
    }

    const result = await CostCenterService.deleteCostCenter(id);

    return res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    logger.error('Erro ao excluir centro de custo:', error);
    const message = error?.message ?? 'Erro interno ao excluir centro de custo';
    const statusCode = message.includes('não encontrado')
      ? 404
      : message.includes('não é possível excluir')
        ? 400
        : 500;
    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
});

// GET /api/cost-centers/balances/:costCenterId
router.get('/balances/:costCenterId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { costCenterId } = req.params;
    const budgetYear = req.query['budgetYear'] ? Number(req.query['budgetYear']) : new Date().getFullYear();

    if (!costCenterId) {
      return res.status(400).json({
        success: false,
        message: 'ID do centro de custo é obrigatório',
      });
    }

    const balance = await CostCenterService.getCostCenterBalance(costCenterId, budgetYear);

    if (!balance) {
      return res.status(404).json({
        success: false,
        message: 'Saldo do centro de custo não encontrado',
      });
    }

    return res.json({
      success: true,
      data: balance,
    });
  } catch (error) {
    logger.error('Erro ao buscar saldo do centro de custo:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao buscar saldo do centro de custo',
    });
  }
});

// POST /api/cost-centers/validate-budget
router.post('/validate-budget', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const schema = z.object({
      costCenterId: z.string(),
      requestedAmount: z.number().positive(),
      budgetYear: z.number().int().optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para validação de orçamento',
        errors: parseResult.error.errors,
      });
    }

    const { costCenterId, requestedAmount, budgetYear } = parseResult.data;

    const validation = await CostCenterService.validateBudget(costCenterId, requestedAmount, budgetYear);

    return res.json({
      success: true,
      data: validation,
    });
  } catch (error: any) {
    logger.error('Erro ao validar orçamento:', error);
    const message = error?.message ?? 'Erro interno ao validar orçamento';
    return res.status(message.includes('não encontrado') ? 404 : 500).json({
      success: false,
      message,
    });
  }
});

// POST /api/cost-centers/upload-spreadsheet
// Pré-visualização do upload (sem gravar)
router.post(
  '/upload-spreadsheet/preview',
  upload.single('file'),
  handleMulterError,
  requireRole(['admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Nenhum arquivo enviado',
        });
      }

      const departmentId = typeof req.body.departmentId === 'string' ? req.body.departmentId : '';
      if (!departmentId) {
        return res.status(400).json({
          success: false,
          message: 'ID do departamento é obrigatório',
        });
      }

      const budgetYear = req.body.budgetYear ? Number(req.body.budgetYear) : new Date().getFullYear();
      if (isNaN(budgetYear) || budgetYear < 2000 || budgetYear > 2100) {
        return res.status(400).json({
          success: false,
          message: 'Ano do orçamento inválido',
        });
      }

      const result = await CostCenterService.previewSpreadsheetByDepartment(
        req.file.buffer,
        departmentId,
        budgetYear,
        req.file.originalname,
      );

      return res.json({
        success: true,
        message: 'Pré-visualização gerada',
        data: result,
      });
    } catch (error: any) {
      logger.error('Erro ao gerar preview da planilha:', error);
      const message = error?.message ?? 'Erro interno ao processar planilha';
      return res.status(400).json({
        success: false,
        message,
      });
    }
  },
);

// Commit do upload (gravação após revisão)
router.post(
  '/upload-spreadsheet/commit',
  requireRole(['admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const schema = z.object({
        departmentId: z.string(),
        budgetYear: z.number().int(),
        filename: z.string().optional(),
        items: z.array(
          z.object({
            item: z.string(),
            code: z.string(),
            monthlyValues: z.array(z.number()).length(12),
            totalAnual: z.number(),
          }),
        ),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos para commit da planilha',
          errors: parsed.error.errors,
        });
      }

      const { departmentId, budgetYear, items, filename } = parsed.data;

      const result = await CostCenterService.commitSpreadsheetData(
        departmentId,
        budgetYear,
        items,
        filename,
      );

      return res.json({
        success: true,
        message: 'Planilha gravada com sucesso',
        data: result,
      });
    } catch (error: any) {
      logger.error('Erro ao gravar planilha de centro de custo:', error);
      const message = error?.message ?? 'Erro interno ao gravar planilha';
      return res.status(400).json({
        success: false,
        message,
      });
    }
  },
);

// Upload com gravação direta (legado)
router.post(
  '/upload-spreadsheet',
  upload.single('file'),
  handleMulterError,
  requireRole(['admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Nenhum arquivo enviado',
        });
      }

      const departmentId =
        typeof req.body.departmentId === 'string' ? req.body.departmentId : '';
      if (!departmentId) {
        return res.status(400).json({
          success: false,
          message: 'ID do departamento é obrigatório',
        });
      }

      const budgetYear = req.body.budgetYear
        ? Number(req.body.budgetYear)
        : new Date().getFullYear();

      if (isNaN(budgetYear) || budgetYear < 2000 || budgetYear > 2100) {
        return res.status(400).json({
          success: false,
          message: 'Ano do orçamento inválido',
        });
      }

      const result = await CostCenterService.processSpreadsheetByDepartment(
        req.file.buffer,
        departmentId,
        budgetYear,
        req.file.originalname,
      );

      logger.info('Upload de planilha processado', {
        userId: req.user?.id,
        filename: req.file.originalname,
        departmentId,
        budgetYear,
        result,
      });

      return res.json({
        success: true,
        message: 'Planilha processada com sucesso',
        data: result,
      });
    } catch (error: any) {
      logger.error('Erro ao processar upload de planilha:', error);
      const message = error?.message ?? 'Erro interno ao processar planilha';
      return res.status(400).json({
        success: false,
        message,
      });
    }
  },
);

// POST /api/cost-centers/:costCenterId/spreadsheet/preview - Preview da planilha (sem salvar)
router.post(
  '/cost-centers/:costCenterId/spreadsheet/preview',
  upload.single('file'),
  handleMulterError,
  requireRole(['admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { costCenterId } = req.params;
      const userId = req.user?.id;

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Nenhum arquivo enviado',
        });
      }

      if (!costCenterId) {
        return res.status(400).json({
          success: false,
          message: 'ID do centro de custo é obrigatório',
        });
      }

      // Verificar se centro de custo existe
      const costCenter = await prisma.costCenter.findUnique({
        where: { id: costCenterId },
        include: { department: true },
      });

      if (!costCenter) {
        return res.status(404).json({
          success: false,
          message: 'Centro de custo não encontrado',
        });
      }

      // Processar planilha (sem salvar itens)
      const processResult = await ExpenseItemService.processSpreadsheet(
        req.file.buffer,
        costCenterId,
      );

      // Verificar se a planilha tem colunas de orçamento e extrair valores mensais
      let calculatedBudgetTotal: number | undefined = undefined;
      let budgetItemsWithMonthly: any[] = [];
      const workbook = new (await import('exceljs')).Workbook();
      await workbook.xlsx.load(req.file.buffer as any);
      const worksheet = workbook.worksheets[0];
      
      if (worksheet) {
        const headerRow = worksheet.getRow(1);
        let hasBudgetColumns = false;
        let totalColumnIndex: number | null = null;

        headerRow.eachCell((cell, colNumber) => {
          const headerValue = String(cell.value || '').trim().toUpperCase();
          // Verificar meses
          if (['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'].some(
            month => headerValue.includes(month)
          )) {
            hasBudgetColumns = true;
          }
          // Verificar coluna de total
          if ((headerValue.includes('TOTAL') || headerValue.includes('ORÇAMENTO')) && !headerValue.includes('ANUAL')) {
            totalColumnIndex = colNumber;
          }
        });

        // Se tiver colunas de orçamento, extrair valores mensais usando CostCenterService
        if (hasBudgetColumns || totalColumnIndex) {
          const { CostCenterService } = await import('../services/japfinance/costCenterService');
          try {
            const { processedItems: budgetItems } = await CostCenterService.parseSpreadsheet(req.file.buffer);
            budgetItemsWithMonthly = budgetItems;
            const totalAnual = budgetItems.reduce((sum: number, item: any) => sum + (item.totalAnual || 0), 0);
            calculatedBudgetTotal = totalAnual;
            
            // Log para debug
            logger.info('Itens de orçamento extraídos:', {
              totalItems: budgetItems.length,
              primeiroItem: budgetItems[0] ? {
                item: budgetItems[0].item,
                code: budgetItems[0].code,
                monthlyValues: budgetItems[0].monthlyValues,
                totalAnual: budgetItems[0].totalAnual,
              } : null,
            });
          } catch (error: any) {
            // Se não conseguir processar como planilha de orçamento, usar apenas os itens
            logger.warn('Não foi possível processar colunas de orçamento:', error.message);
          }
        }
      }

      // Mesclar valores mensais do CostCenterService com os itens processados
      if (budgetItemsWithMonthly.length > 0 && processResult.items) {
        // Match por índice (ordem dos itens é a mesma) e também por código normalizado
        const normalizeCode = (code: string) => String(code || '').trim().toLowerCase();
        const budgetByCode = new Map(budgetItemsWithMonthly.map(item => [normalizeCode(item.code), item]));
        
        processResult.items = processResult.items.map((item: any, index: number) => {
          // Tentar match por índice primeiro (mais confiável se a ordem for mantida)
          let budgetItem = budgetItemsWithMonthly[index];
          
          // Verificar se o match por índice é válido (mesmo código ou item similar)
          if (budgetItem && normalizeCode(budgetItem.code) !== normalizeCode(item.code)) {
            // Se o código não bate, tentar match por código
            budgetItem = budgetByCode.get(normalizeCode(item.code));
          }
          
          // Se ainda não encontrou, tentar match parcial pelo código
          if (!budgetItem) {
            for (const bItem of budgetItemsWithMonthly) {
              if (normalizeCode(bItem.code).includes(normalizeCode(item.code)) ||
                  normalizeCode(item.code).includes(normalizeCode(bItem.code))) {
                budgetItem = bItem;
                break;
              }
            }
          }
          
          if (budgetItem) {
            logger.info(`Match encontrado para item ${index}: ${item.item}`, {
              itemCode: item.code,
              budgetCode: budgetItem.code,
              monthlyValues: budgetItem.monthlyValues,
              totalAnual: budgetItem.totalAnual,
            });
            return {
              ...item,
              monthlyValues: budgetItem.monthlyValues || [],
              totalAnual: budgetItem.totalAnual || item.value || 0,
              value: budgetItem.totalAnual || item.value || 0,
            };
          }
          
          logger.warn(`Não foi possível encontrar valores de orçamento para item ${index}: ${item.item} (código: ${item.code})`);
          return item;
        });
      }

      // Salvar arquivo temporariamente (será vinculado ao centro de custo no commit)
      const fileRecord = await FileService.uploadFile(req.file, userId || '');

      return res.json({
        success: true,
        message: 'Planilha processada com sucesso. Revise os dados antes de confirmar.',
        data: {
          processing: processResult,
          fileId: fileRecord.id, // ID do arquivo salvo
          costCenter: {
            id: costCenter.id,
            code: costCenter.code,
            description: costCenter.description,
            currentBudgetTotal: Number(costCenter.budgetTotal),
            calculatedBudgetTotal: calculatedBudgetTotal, // Novo campo com o orçamento calculado da planilha
          },
        },
      });
    } catch (error: any) {
      logger.error('Erro ao processar preview da planilha:', error);
      const message = error?.message ?? 'Erro interno ao processar planilha';
      return res.status(400).json({
        success: false,
        message,
      });
    }
  },
);

// POST /api/cost-centers/:costCenterId/spreadsheet/commit - Salva planilha após revisão
router.post(
  '/cost-centers/:costCenterId/spreadsheet/commit',
  requireRole(['admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { costCenterId } = req.params;
      const userId = req.user?.id;

      if (!costCenterId) {
        return res.status(400).json({
          success: false,
          message: 'ID do centro de custo é obrigatório',
        });
      }

      // Validar dados recebidos
      const schema = z.object({
        items: z.array(
          z.object({
            item: z.string().min(1),
            code: z.string().min(1),
            category: z.string().optional(),
            company: z.string().optional(),
            value: z.number().optional(), // Valor do item (Total Anual)
            monthlyValues: z.array(z.number()).optional(), // Valores mensais (Jan-Dez)
          })
        ),
        budgetTotal: z.number().optional(),
        fileId: z.string().uuid().optional(), // ID do arquivo já salvo no preview
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: parsed.error.errors,
        });
      }

      const { items, budgetTotal, fileId } = parsed.data;

      // Verificar se centro de custo existe
      const costCenter = await prisma.costCenter.findUnique({
        where: { id: costCenterId },
        include: { department: true },
      });

      if (!costCenter) {
        return res.status(404).json({
          success: false,
          message: 'Centro de custo não encontrado',
        });
      }

      // Verificar se arquivo existe (se fileId foi fornecido)
      let fileRecord = null;
      if (fileId) {
        fileRecord = await prisma.file.findUnique({
          where: { id: fileId },
        });
        if (!fileRecord) {
          return res.status(404).json({
            success: false,
            message: 'Arquivo não encontrado',
          });
        }
      }

      // Garantir que category e company sejam strings (não undefined)
      // e calcular o total anual a partir dos valores mensais se disponíveis
      const normalizedItems = items.map(item => {
        const monthlyValues = item.monthlyValues || [];
        const calculatedTotal = monthlyValues.length > 0 
          ? monthlyValues.reduce((sum, v) => sum + (Number(v) || 0), 0)
          : (item.value || 0);
        return {
          item: item.item,
          code: item.code,
          category: item.category || 'Não especificada',
          company: item.company || 'JAPURA',
          value: calculatedTotal,
          monthlyValues: monthlyValues,
        };
      });

      // Salvar itens no banco de dados (apenas item, code, category, company, value)
      const saveResult = await ExpenseItemService.saveItemsFromSpreadsheet(
        normalizedItems.map(({ item, code, category, company, value }) => ({ item, code, category, company, value })),
        costCenterId,
        costCenter.departmentId,
      );

      // Preparar itens para persistir no metadata (com valores mensais)
      const itemsForMetadata = normalizedItems.map(item => ({
        item: item.item,
        code: item.code,
        category: item.category,
        company: item.company,
        value: item.value,
        monthlyValues: item.monthlyValues,
        totalAnual: item.value,
      }));

      // Calcular dados mensais agregados
      const monthNames = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 
                          'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
      const aggregatedMonthlyData: Record<string, number> = {};
      monthNames.forEach((month, idx) => {
        aggregatedMonthlyData[month] = normalizedItems.reduce((sum, item) => {
          return sum + (item.monthlyValues[idx] || 0);
        }, 0);
      });

      // Calcular budgetTotal a partir dos itens se não foi fornecido
      const calculatedBudgetTotal = budgetTotal !== undefined 
        ? budgetTotal 
        : normalizedItems.reduce((sum, item) => sum + item.value, 0);

      logger.info('Calculando orçamento total:', {
        budgetTotalParam: budgetTotal,
        calculatedFromItems: normalizedItems.reduce((sum, item) => sum + item.value, 0),
        finalBudgetTotal: calculatedBudgetTotal,
        itemsCount: normalizedItems.length,
      });

      // Merge com metadata existente para não perder campos como skipCompliance, hideExpenseUnit, etc.
      const existingMetadata = (costCenter.metadata as Record<string, any>) || {};
      const newMetadata = {
        ...existingMetadata,
        items: itemsForMetadata,
        monthlyData: aggregatedMonthlyData,
        lastUpload: new Date().toISOString(),
      };

      // Atualizar centro de custo
      const updateData: any = {
        metadata: newMetadata,
        itemsData: {
          totalItems: items.length,
          lastUpdated: new Date().toISOString(),
        } as any,
        budgetTotal: new Prisma.Decimal(calculatedBudgetTotal.toFixed(2)),
      };

      if (fileRecord) {
        updateData.itemsSpreadsheetFileId = fileRecord.id;
      }

      await prisma.costCenter.update({
        where: { id: costCenterId },
        data: updateData,
      });

      // Atualizar saldo do centro de custo com o orçamento calculado
      const balance = await prisma.costCenterBalance.findUnique({
        where: {
          costCenterId_budgetYear: {
            costCenterId,
            budgetYear: costCenter.budgetYear,
          },
        },
      });

      logger.info('Atualizando saldo do centro de custo:', {
        costCenterId,
        budgetYear: costCenter.budgetYear,
        balanceExists: !!balance,
        calculatedBudgetTotal,
      });

      if (balance) {
        const newAvailable = calculatedBudgetTotal - Number(balance.budgetCommitted) - Number(balance.budgetSpent);
        logger.info('Atualizando balance existente:', {
          budgetCommitted: Number(balance.budgetCommitted),
          budgetSpent: Number(balance.budgetSpent),
          newBudgetTotal: calculatedBudgetTotal,
          newAvailable,
        });
        await prisma.costCenterBalance.update({
          where: {
            costCenterId_budgetYear: {
              costCenterId,
              budgetYear: costCenter.budgetYear,
            },
          },
          data: {
            budgetTotal: new Prisma.Decimal(calculatedBudgetTotal.toFixed(2)),
            budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
          },
        });
      } else {
        // Se não existe balance, criar um novo
        logger.info('Criando novo balance para o centro de custo');
        await prisma.costCenterBalance.create({
          data: {
            costCenterId,
            budgetYear: costCenter.budgetYear,
            budgetTotal: new Prisma.Decimal(calculatedBudgetTotal.toFixed(2)),
            budgetCommitted: new Prisma.Decimal(0),
            budgetSpent: new Prisma.Decimal(0),
            budgetAvailable: new Prisma.Decimal(calculatedBudgetTotal.toFixed(2)),
          },
        });
      }

      logger.info('Planilha de itens confirmada e salva', {
        userId,
        costCenterId,
        savedItems: saveResult.created,
        budgetTotal: calculatedBudgetTotal,
      });

      // Converter BigInt para Number antes de serializar
      const serializedFile = fileRecord ? {
        ...fileRecord,
        size: Number(fileRecord.size), // Converter BigInt para Number
      } : null;

      return res.json({
        success: true,
        message: 'Planilha de itens salva com sucesso',
        data: {
          file: serializedFile,
          saving: saveResult,
          budgetTotal: budgetTotal !== undefined ? Number(budgetTotal) : undefined,
        },
      });
    } catch (error: any) {
      logger.error('Erro ao confirmar planilha de itens:', error);
      const message = error?.message ?? 'Erro interno ao confirmar planilha de itens';
      return res.status(400).json({
        success: false,
        message,
      });
    }
  },
);

// POST /api/cost-centers/:costCenterId/spreadsheet - Upload de planilha de itens (mantido para compatibilidade)
router.post(
  '/cost-centers/:costCenterId/spreadsheet',
  upload.single('file'),
  handleMulterError,
  requireRole(['admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { costCenterId } = req.params;
      const userId = req.user?.id;

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Nenhum arquivo enviado',
        });
      }

      if (!costCenterId) {
        return res.status(400).json({
          success: false,
          message: 'ID do centro de custo é obrigatório',
        });
      }

      // Verificar se centro de custo existe
      const costCenter = await prisma.costCenter.findUnique({
        where: { id: costCenterId },
        include: { department: true },
      });

      if (!costCenter) {
        return res.status(404).json({
          success: false,
          message: 'Centro de custo não encontrado',
        });
      }

      // Processar planilha
      const processResult = await ExpenseItemService.processSpreadsheet(
        req.file.buffer,
        costCenterId,
      );

      // Salvar arquivo
      const fileRecord = await FileService.uploadFile(req.file, userId || '');

      // Salvar itens no banco de dados
      const saveResult = await ExpenseItemService.saveItemsFromSpreadsheet(
        processResult.items,
        costCenterId,
        costCenter.departmentId,
      );

      // Preparar itens para persistir no metadata (com valores)
      const itemsForMetadata = processResult.items.map(item => ({
        item: item.item,
        code: item.code,
        category: item.category || 'Não especificada',
        company: item.company || 'JAPURA',
        value: item.value || 0,
        // Compatibilidade com formato anterior (monthlyValues/totalAnual)
        monthlyValues: [],
        totalAnual: item.value || 0,
      }));

      // Calcular budgetTotal a partir dos valores dos itens
      const calculatedBudgetTotal = itemsForMetadata.reduce((sum, item) => sum + (item.value || 0), 0);

      // Merge com metadata existente para não perder campos como skipCompliance, hideExpenseUnit, etc.
      const existingMetadata = (costCenter.metadata as Record<string, any>) || {};
      const newMetadata = {
        ...existingMetadata,
        items: itemsForMetadata,
        lastUpload: new Date().toISOString(),
      };

      // Atualizar centro de custo com referência ao arquivo e metadata
      const updateData: any = {
        itemsSpreadsheetFileId: fileRecord.id,
        metadata: newMetadata,
        itemsData: {
          totalItems: processResult.processedItems,
          lastUpdated: new Date().toISOString(),
          errors: processResult.errors,
        } as any,
      };

      // Atualizar budgetTotal se houver valores calculados
      if (calculatedBudgetTotal > 0) {
        updateData.budgetTotal = new Prisma.Decimal(calculatedBudgetTotal.toFixed(2));
      }

      await prisma.costCenter.update({
        where: { id: costCenterId },
        data: updateData,
      });

      // Atualizar saldo do centro de custo se orçamento foi calculado
      if (calculatedBudgetTotal > 0) {
        const balance = await prisma.costCenterBalance.findUnique({
          where: {
            costCenterId_budgetYear: {
              costCenterId,
              budgetYear: costCenter.budgetYear,
            },
          },
        });

        if (balance) {
          const newAvailable = calculatedBudgetTotal - Number(balance.budgetCommitted) - Number(balance.budgetSpent);
          await prisma.costCenterBalance.update({
            where: {
              costCenterId_budgetYear: {
                costCenterId,
                budgetYear: costCenter.budgetYear,
              },
            },
            data: {
              budgetTotal: new Prisma.Decimal(calculatedBudgetTotal.toFixed(2)),
              budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
            },
          });
        }
      }

      logger.info('Planilha de itens processada', {
        userId,
        costCenterId,
        filename: req.file.originalname,
        processedItems: processResult.processedItems,
        savedItems: saveResult.created,
        calculatedBudgetTotal,
      });

      // Converter BigInt para Number antes de serializar
      const serializedFile = fileRecord ? {
        ...fileRecord,
        size: Number(fileRecord.size), // Converter BigInt para Number
      } : null;

      return res.json({
        success: true,
        message: 'Planilha de itens processada com sucesso',
        data: {
          file: serializedFile,
          processing: processResult,
          saving: saveResult,
        },
      });
    } catch (error: any) {
      logger.error('Erro ao processar planilha de itens:', error);
      const message = error?.message ?? 'Erro interno ao processar planilha de itens';
      return res.status(400).json({
        success: false,
        message,
      });
    }
  },
);

// ===== EXPENSE ITEMS ROUTES =====

// POST /api/cost-centers/upload-items - Upload de itens com criação automática de centro de custo
router.post(
  '/upload-items',
  upload.single('file'),
  handleMulterError,
  requireRole(['admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Nenhum arquivo enviado',
        });
      }

      const departmentId = req.body.departmentId as string | undefined;
      if (!departmentId) {
        return res.status(400).json({
          success: false,
          message: 'ID do departamento é obrigatório',
        });
      }

      const budgetYear = req.body.budgetYear
        ? Number(req.body.budgetYear)
        : new Date().getFullYear();

      if (isNaN(budgetYear) || budgetYear < 2000 || budgetYear > 2100) {
        return res.status(400).json({
          success: false,
          message: 'Ano do orçamento inválido',
        });
      }

      const result = await ExpenseItemService.processSpreadsheetAndCreateCostCenter(
        req.file.buffer,
        departmentId,
        budgetYear,
        req.file.originalname,
      );

      return res.json({
        success: true,
        message: result.costCenter.wasCreated
          ? 'Centro de custo criado e itens salvos com sucesso!'
          : 'Itens salvos com sucesso!',
        data: result,
      });
    } catch (error: any) {
      logger.error('Erro ao processar upload de itens:', error);
      const message = error?.message ?? 'Erro interno ao processar upload de itens';
      return res.status(400).json({
        success: false,
        message,
      });
    }
  },
);

// GET /api/cost-centers/expense-items
router.get('/expense-items', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const costCenterId = req.query['costCenterId'] as string | undefined;
    const departmentId = req.query['departmentId'] as string | undefined;
    const search = req.query['search'] as string | undefined;
    const limit = req.query['limit'] ? Number(req.query['limit']) : 50;
    const activeOnly = req.query['activeOnly'] === 'true';

    const filters: {
      costCenterId?: string;
      departmentId?: string;
      search?: string;
      limit?: number;
      activeOnly?: boolean;
    } = { limit };

    if (costCenterId !== undefined) {
      filters.costCenterId = costCenterId;
    }
    if (departmentId !== undefined) {
      filters.departmentId = departmentId;
    }
    if (search !== undefined) {
      filters.search = search;
    }
    if (activeOnly) {
      filters.activeOnly = true;
    }

      const items = await ExpenseItemService.listItems(filters);

      return res.json({
      success: true,
      data: items,
    });
    } catch (error: any) {
      logger.error('Erro ao listar itens de despesa:', error);
      return res.status(500).json({
      success: false,
      message: error?.message ?? 'Erro interno ao listar itens de despesa',
    });
  }
});

// ===== EXPENSE UNITS ROUTES =====

// Configuração: Emails dos usuários permitidos para ver "MM Enterprise" (além do admin)
const ALLOWED_USERS_FOR_MM_ENTERPRISE = [
  'anatassia@japura.com.br',
  'rejane@japura.com.br',
  'helena@japura.com.br',
];

// Função auxiliar para verificar se o usuário tem permissão
function canUserSeeMMEnterprise(userEmail: string, userRole: string): boolean {
  // Admin sempre pode ver
  if (userRole === 'admin') {
    return true;
  }

  // Verificar se está na lista de usuários permitidos
  const normalizedUserEmail = userEmail.toLowerCase().trim();
  return ALLOWED_USERS_FOR_MM_ENTERPRISE.some(
    (allowedEmail) => allowedEmail.toLowerCase().trim() === normalizedUserEmail
  );
}

// GET /api/cost-centers/expense-units
router.get('/expense-units', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const isActive = req.query['isActive'] !== undefined ? req.query['isActive'] === 'true' : undefined;
    const search = req.query['search'] as string | undefined;

    const filters: {
      isActive?: boolean;
      search?: string;
    } = {};

    if (isActive !== undefined) {
      filters.isActive = isActive;
    }
    if (search !== undefined) {
      filters.search = search;
    }

    const units = await ExpenseUnitService.listUnits(filters);

    // Filtrar "MM Enterprise" se o usuário não tiver permissão
    const userId = req.user?.id;
    const userEmail = req.user?.email;
    const userRole = req.user?.role;

    if (userId && userEmail && userRole) {
      const canSeeMMEnterprise = canUserSeeMMEnterprise(userEmail, userRole);

      const filteredUnits = units.filter((unit) => {
        // Se for "MM Enterprise" e o usuário não tiver permissão, ocultar
        if (unit.name === 'MM Enterprise' && !canSeeMMEnterprise) {
          return false;
        }
        return true;
      });

      return res.json({
        success: true,
        data: filteredUnits,
      });
    }

    // Se não houver informações do usuário, retornar todas (não deveria acontecer com autenticação)
    return res.json({
      success: true,
      data: units,
    });
  } catch (error: any) {
    logger.error('Erro ao listar unidades de despesa:', error);
    return res.status(500).json({
      success: false,
      message: error?.message ?? 'Erro interno ao listar unidades de despesa',
    });
  }
});

// GET /api/cost-centers/expense-units/:id
router.get('/expense-units/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da unidade de despesa é obrigatório',
      });
    }

    const unit = await ExpenseUnitService.getUnitById(id);

    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Unidade de despesa não encontrada',
      });
    }

    return res.json({
      success: true,
      data: unit,
    });
  } catch (error: any) {
    logger.error('Erro ao buscar unidade de despesa:', error);
    return res.status(500).json({
      success: false,
      message: error?.message ?? 'Erro interno ao buscar unidade de despesa',
    });
  }
});

// POST /api/cost-centers/expense-units
router.post('/expense-units', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const schema = z.object({
      name: z.string().min(1, 'Nome da unidade é obrigatório'),
      code: z.string().optional(),
      description: z.string().optional(),
      isActive: z.boolean().optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const createData: {
      name: string;
      code?: string;
      description?: string;
      isActive?: boolean;
    } = {
      name: parseResult.data.name,
    };

    if (parseResult.data.code !== undefined) {
      createData.code = parseResult.data.code;
    }
    if (parseResult.data.description !== undefined) {
      createData.description = parseResult.data.description;
    }
    if (parseResult.data.isActive !== undefined) {
      createData.isActive = parseResult.data.isActive;
    }

    const unit = await ExpenseUnitService.createUnit(createData);

    return res.status(201).json({
      success: true,
      message: 'Unidade de despesa criada com sucesso',
      data: unit,
    });
  } catch (error: any) {
    logger.error('Erro ao criar unidade de despesa:', error);
    const message = error?.message ?? 'Erro interno ao criar unidade de despesa';
    return res.status(message.includes('já existe') ? 409 : 500).json({
      success: false,
      message,
    });
  }
});

// PUT /api/cost-centers/expense-units/:id
router.put('/expense-units/:id', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const schema = z.object({
      name: z.string().min(1).optional(),
      code: z.string().optional().nullable(),
      description: z.string().optional().nullable(),
      isActive: z.boolean().optional(),
    });

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da unidade de despesa é obrigatório',
      });
    }

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const updateData: {
      name?: string;
      code?: string;
      description?: string;
      isActive?: boolean;
    } = {};

    if (parseResult.data.name !== undefined) {
      updateData.name = parseResult.data.name;
    }
    if (parseResult.data.code !== undefined && parseResult.data.code !== null) {
      updateData.code = parseResult.data.code;
    }
    if (parseResult.data.description !== undefined && parseResult.data.description !== null) {
      updateData.description = parseResult.data.description;
    }
    if (parseResult.data.isActive !== undefined) {
      updateData.isActive = parseResult.data.isActive;
    }

    const unit = await ExpenseUnitService.updateUnit(id, updateData);

    return res.json({
      success: true,
      message: 'Unidade de despesa atualizada com sucesso',
      data: unit,
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar unidade de despesa:', error);
    const message = error?.message ?? 'Erro interno ao atualizar unidade de despesa';
    const statusCode = message.includes('não encontrada')
      ? 404
      : message.includes('já existe')
        ? 409
        : 500;
    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
});

// DELETE /api/cost-centers/expense-units/:id
router.delete('/expense-units/:id', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da unidade de despesa é obrigatório',
      });
    }

    const result = await ExpenseUnitService.deleteUnit(id);

    return res.json({
      success: true,
      message: result.message,
      data: result.unit,
    });
  } catch (error: any) {
    logger.error('Erro ao excluir unidade de despesa:', error);
    const message = error?.message ?? 'Erro interno ao excluir unidade de despesa';
    const statusCode = message.includes('não encontrada') ? 404 : 500;
    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
});

// GET /api/cost-centers/cost-centers/:costCenterId/budget-vs-actual
// Retorna orçado x realizado por item e por mês para um centro de custo
router.get('/cost-centers/:costCenterId/budget-vs-actual', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { costCenterId } = req.params;
    const userId = req.user?.id;

    if (!costCenterId) {
      return res.status(400).json({ success: false, message: 'ID do centro de custo é obrigatório' });
    }
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    }

    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();

    const { CostCenterAnalyticsService } = await import('../services/japfinance/costCenterAnalyticsService');
    const result = await CostCenterAnalyticsService.getBudgetVsActual(costCenterId, year, userId);

    return res.json({ success: true, data: result });
  } catch (error: any) {
    logger.error('Erro ao buscar orçado x realizado:', error);
    const message = error?.message ?? 'Erro interno ao buscar orçado x realizado';
    const statusCode = message.includes('permissão') ? 403 : message.includes('não encontrado') ? 404 : 500;
    return res.status(statusCode).json({ success: false, message });
  }
});

// GET /api/cost-centers/cost-centers/:costCenterId/requests
// Lista e agrega solicitações por centro de custo (com filtros e estatísticas)
router.get('/cost-centers/:costCenterId/requests', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { costCenterId } = req.params;
    const userId = req.user?.id;

    if (!costCenterId) {
      return res.status(400).json({
        success: false,
        message: 'ID do centro de custo é obrigatório',
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    // Parse query params
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const dueStart = req.query['dueStart'] as string | undefined;
    const dueEnd = req.query['dueEnd'] as string | undefined;
    const itemId = req.query['itemId'] as string | undefined;
    const category = req.query['category'] as string | undefined;
    const supplierName = req.query['supplierName'] as string | undefined;
    const status = req.query['status'] ? 
      (Array.isArray(req.query['status']) ? req.query['status'] : [req.query['status']]) as string[] 
      : undefined;
    const page = req.query['page'] ? Number(req.query['page']) : 1;
    const limit = req.query['limit'] ? Number(req.query['limit']) : 20;

    const { CostCenterAnalyticsService } = await import('../services/japfinance/costCenterAnalyticsService');
    
    // Build filters object, only including defined values
    const filters: any = {
      costCenterId,
      page,
      limit,
    };
    
    if (!dueStart && !dueEnd) {
      filters.year = year;
    }
    if (dueStart) filters.dueStart = dueStart;
    if (dueEnd) filters.dueEnd = dueEnd;
    if (itemId) filters.itemId = itemId;
    if (category) filters.category = category;
    if (supplierName) filters.supplierName = supplierName;
    if (status) filters.status = status;
    
    const result = await CostCenterAnalyticsService.listRequests(
      filters,
      userId
    );

    return res.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    logger.error('Erro ao listar solicitações do centro de custo:', error);
    const message = error?.message ?? 'Erro interno ao listar solicitações';
    const statusCode = message.includes('permissão') ? 403 : message.includes('não encontrado') ? 404 : 500;
    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
});

export default router;

