import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateBody } from '../middleware/validation';
import { prisma } from '../lib/prisma';
import { z } from 'zod';
import { logger } from '../utils/logger';

const router = Router();

const sectorCountSelect = { forms: true, members: true };

const serializeSectorCount = (sector: any) => ({
  ...sector,
  _count: {
    forms: Number(sector._count.forms),
    members: Number(sector._count.members),
  },
});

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

const addMemberSchema = z.object({
  userId: z.string().uuid('userId inválido'),
  role: z.string().min(1, 'Função é obrigatória').max(100, 'Função muito longa'),
});

// ─── Busca de usuários (rota antes de /:id para não conflitar) ───

router.get('/users/search', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const q = (req.query['q'] as string || '').trim();
    if (q.length < 2) {
      res.json({ success: true, data: [] });
      return;
    }

    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, email: true, picture: true },
      take: 15,
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, data: users });
  } catch (error) {
    logger.error('Erro ao buscar usuários:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

// ─── CRUD de setores ───

router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { includeInactive = 'false' } = req.query;

    const sectors = await prisma.sector.findMany({
      where: includeInactive === 'true' ? {} : { isActive: true },
      include: { _count: { select: sectorCountSelect } },
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, data: sectors.map(serializeSectorCount) });
  } catch (error) {
    logger.error('Erro ao listar setores:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

router.get('/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!id) { res.status(400).json({ success: false, message: 'ID é obrigatório' }); return; }

    const sector = await prisma.sector.findUnique({
      where: { id },
      include: {
        _count: { select: sectorCountSelect },
        forms: {
          select: { id: true, title: true, isPublished: true, isActive: true, createdAt: true },
          orderBy: { title: 'asc' },
        },
        members: {
          include: { user: { select: { id: true, name: true, email: true, picture: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!sector) { res.status(404).json({ success: false, message: 'Setor não encontrado' }); return; }

    res.json({ success: true, data: serializeSectorCount(sector) });
  } catch (error) {
    logger.error('Erro ao obter setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

router.post('/', authenticateToken, validateBody(createSectorSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, color = '#3B82F6', icon } = req.body;

    const existingSector = await prisma.sector.findUnique({ where: { name } });
    if (existingSector) {
      res.status(400).json({ success: false, message: 'Já existe um setor com este nome' });
      return;
    }

    const sector = await prisma.sector.create({
      data: { name, description, color, icon },
      include: { _count: { select: sectorCountSelect } },
    });

    res.status(201).json({ success: true, data: serializeSectorCount(sector), message: 'Setor criado com sucesso' });
  } catch (error) {
    logger.error('Erro ao criar setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

router.put('/:id', authenticateToken, validateBody(updateSectorSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (!id) { res.status(400).json({ success: false, message: 'ID é obrigatório' }); return; }

    const existingSector = await prisma.sector.findUnique({ where: { id } });
    if (!existingSector) { res.status(404).json({ success: false, message: 'Setor não encontrado' }); return; }

    if (updateData.name && updateData.name !== existingSector.name) {
      const nameExists = await prisma.sector.findUnique({ where: { name: updateData.name } });
      if (nameExists) {
        res.status(400).json({ success: false, message: 'Já existe um setor com este nome' });
        return;
      }
    }

    const sector = await prisma.sector.update({
      where: { id },
      data: updateData,
      include: { _count: { select: sectorCountSelect } },
    });

    res.json({ success: true, data: serializeSectorCount(sector), message: 'Setor atualizado com sucesso' });
  } catch (error) {
    logger.error('Erro ao atualizar setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

router.delete('/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!id) { res.status(400).json({ success: false, message: 'ID é obrigatório' }); return; }

    const existingSector = await prisma.sector.findUnique({
      where: { id },
      include: { _count: { select: { forms: true } } },
    });

    if (!existingSector) { res.status(404).json({ success: false, message: 'Setor não encontrado' }); return; }
    if (existingSector._count.forms > 0) {
      res.status(400).json({ success: false, message: 'Não é possível excluir setor com formulários associados' });
      return;
    }

    await prisma.sector.delete({ where: { id } });
    res.json({ success: true, message: 'Setor excluído com sucesso' });
  } catch (error) {
    logger.error('Erro ao excluir setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

router.patch('/:id/toggle', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!id) { res.status(400).json({ success: false, message: 'ID é obrigatório' }); return; }

    const existingSector = await prisma.sector.findUnique({ where: { id } });
    if (!existingSector) { res.status(404).json({ success: false, message: 'Setor não encontrado' }); return; }

    const sector = await prisma.sector.update({
      where: { id },
      data: { isActive: !existingSector.isActive },
      include: { _count: { select: sectorCountSelect } },
    });

    res.json({
      success: true,
      data: serializeSectorCount(sector),
      message: `Setor ${sector.isActive ? 'ativado' : 'desativado'} com sucesso`,
    });
  } catch (error) {
    logger.error('Erro ao alternar status do setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

// ─── Membros do setor ───

router.get('/:id/members', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;

    const sector = await prisma.sector.findUnique({ where: { id } });
    if (!sector) { res.status(404).json({ success: false, message: 'Setor não encontrado' }); return; }

    const members = await prisma.sectorMember.findMany({
      where: { sectorId: id },
      include: {
        user: { select: { id: true, name: true, email: true, picture: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json({ success: true, data: members });
  } catch (error) {
    logger.error('Erro ao listar membros do setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

router.post('/:id/members', authenticateToken, validateBody(addMemberSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const { userId, role } = req.body as { userId: string; role: string };

    const sector = await prisma.sector.findUnique({ where: { id } });
    if (!sector) { res.status(404).json({ success: false, message: 'Setor não encontrado' }); return; }

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) { res.status(404).json({ success: false, message: 'Usuário não encontrado' }); return; }

    const existing = await prisma.sectorMember.findUnique({
      where: { sectorId_userId: { sectorId: id, userId } },
    });
    if (existing) {
      res.status(400).json({ success: false, message: 'Usuário já é membro deste setor' });
      return;
    }

    const member = await prisma.sectorMember.create({
      data: { sector: { connect: { id } }, user: { connect: { id: userId } }, role },
      include: {
        user: { select: { id: true, name: true, email: true, picture: true } },
      },
    });

    res.status(201).json({ success: true, data: member, message: 'Membro adicionado com sucesso' });
  } catch (error) {
    logger.error('Erro ao adicionar membro ao setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

router.delete('/:id/members/:userId', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const sectorId = req.params['id']!;
    const userId = req.params['userId']!;

    const member = await prisma.sectorMember.findUnique({
      where: { sectorId_userId: { sectorId, userId } },
    });
    if (!member) { res.status(404).json({ success: false, message: 'Membro não encontrado neste setor' }); return; }

    await prisma.sectorMember.delete({
      where: { sectorId_userId: { sectorId, userId } },
    });

    res.json({ success: true, message: 'Membro removido com sucesso' });
  } catch (error) {
    logger.error('Erro ao remover membro do setor:', error);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

export default router;
