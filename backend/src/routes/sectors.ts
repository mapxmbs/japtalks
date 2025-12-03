import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateBody } from '../middleware/validation';
import { prisma } from '../lib/prisma';
import { z } from 'zod';
import { logger } from '../utils/logger';

const router = Router();

// Schemas de validação
const createSectorSchema = z.object({
  name: z.string().min(1, 'Nome do setor é obrigatório').max(100, 'Nome muito longo'),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Cor deve estar no formato hexadecimal').optional(),
  icon: z.string().optional(),
});

const updateSectorSchema = z.object({
  name: z.string().min(1, 'Nome do setor é obrigatório').max(100, 'Nome muito longo').optional(),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Cor deve estar no formato hexadecimal').optional(),
  icon: z.string().optional(),
  isActive: z.boolean().optional(),
});

// GET /sectors - Listar todos os setores
router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { includeInactive = 'false' } = req.query;
    
    const sectors = await prisma.sector.findMany({
      where: includeInactive === 'true' ? {} : { isActive: true },
      include: {
        _count: {
          select: {
            forms: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    // Converter BigInt para Number antes de serializar
    const sectorsSerialized = sectors.map((sector: any) => ({
      ...sector,
      _count: {
        forms: Number(sector._count.forms)
      }
    }));

    res.json({
      success: true,
      data: sectorsSerialized
    });
  } catch (error) {
    logger.error('Erro ao listar setores:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /sectors/:id - Obter setor específico
router.get('/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
      return;
    }

    const sector = await prisma.sector.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            forms: true
          }
        }
      }
    });

    if (!sector) {
      res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
      return;
    }

    // Converter BigInt para Number antes de serializar
    const sectorSerialized = {
      ...sector,
      _count: {
        forms: Number((sector as any)._count.forms)
      }
    };

    res.json({
      success: true,
      data: sectorSerialized
    });
  } catch (error) {
    logger.error('Erro ao obter setor:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /sectors - Criar novo setor
router.post('/', authenticateToken, validateBody(createSectorSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, color = '#3B82F6', icon } = req.body;

    // Verificar se já existe um setor com o mesmo nome
    const existingSector = await prisma.sector.findUnique({
      where: { name }
    });

    if (existingSector) {
      res.status(400).json({
        success: false,
        message: 'Já existe um setor com este nome'
      });
      return;
    }

    const sector = await prisma.sector.create({
      data: {
        name,
        description,
        color,
        icon
      },
      include: {
        _count: {
          select: {
            forms: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      data: sector,
      message: 'Setor criado com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao criar setor:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /sectors/:id - Atualizar setor
router.put('/:id', authenticateToken, validateBody(updateSectorSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
      return;
    }

    // Verificar se o setor existe
    const existingSector = await prisma.sector.findUnique({
      where: { id }
    });

    if (!existingSector) {
      res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
      return;
    }

    // Se estiver alterando o nome, verificar se não existe outro com o mesmo nome
    if (updateData.name && updateData.name !== existingSector.name) {
      const nameExists = await prisma.sector.findUnique({
        where: { name: updateData.name }
      });

      if (nameExists) {
        res.status(400).json({
          success: false,
          message: 'Já existe um setor com este nome'
        });
        return;
      }
    }

    const sector = await prisma.sector.update({
      where: { id },
      data: updateData,
      include: {
        _count: {
          select: {
            forms: true
          }
        }
      }
    });

    // Converter BigInt para Number antes de serializar
    const sectorSerialized = {
      ...sector,
      _count: {
        forms: Number((sector as any)._count.forms)
      }
    };

    res.json({
      success: true,
      data: sectorSerialized,
      message: 'Setor atualizado com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao atualizar setor:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// DELETE /sectors/:id - Excluir setor
router.delete('/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
      return;
    }

    // Verificar se o setor existe
    const existingSector = await prisma.sector.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            forms: true
          }
        }
      }
    });

    if (!existingSector) {
      res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
      return;
    }

    // Verificar se há formulários associados
    if (existingSector._count.forms > 0) {
      res.status(400).json({
        success: false,
        message: 'Não é possível excluir setor com formulários associados'
      });
      return;
    }

    await prisma.sector.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Setor excluído com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao excluir setor:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PATCH /sectors/:id/toggle - Ativar/Desativar setor
router.patch('/:id/toggle', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'ID é obrigatório'
      });
      return;
    }

    const existingSector = await prisma.sector.findUnique({
      where: { id }
    });

    if (!existingSector) {
      res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
      return;
    }

    const sector = await prisma.sector.update({
      where: { id },
      data: {
        isActive: !existingSector.isActive
      },
      include: {
        _count: {
          select: {
            forms: true
          }
        }
      }
    });

    // Converter BigInt para Number antes de serializar
    const sectorSerialized = {
      ...sector,
      _count: {
        forms: Number((sector as any)._count.forms)
      }
    };

    res.json({
      success: true,
      data: sectorSerialized,
      message: `Setor ${sector.isActive ? 'ativado' : 'desativado'} com sucesso`
    });
  } catch (error) {
    logger.error('Erro ao alternar status do setor:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

export default router;
