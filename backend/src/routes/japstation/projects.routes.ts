import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess, requireJapStationAdmin } from './japstationAuth';
import { JapProjectStatus, JapProjectSaude, JapPrioridade, JapVisibilidade, JapMemberRole } from '@prisma/client';
import { logger } from '../../utils/logger';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

type FilterQuery = 'meus' | 'favoritos' | 'arquivo';

// GET /api/jap/projects — listar projetos (query: filter, search)
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const filter = (req.query['filter'] as FilterQuery) || 'meus';
    const search = (req.query['search'] as string) || '';
    const userId = req.user!.id;

    const where: any = {};
    const andParts: any[] = [];
    if (search.trim()) {
      andParts.push({
        OR: [
          { nome: { contains: search, mode: 'insensitive' } },
          { codigoInterno: { contains: search, mode: 'insensitive' } },
        ],
      });
    }
    if (filter === 'meus') {
      andParts.push({ OR: [{ pmId: userId }, { membros: { some: { userId } } }] });
    } else if (filter === 'arquivo') {
      where.status = 'CANCELADO';
    }
    if (andParts.length) where.AND = andParts;
    // favoritos: poderia usar tabela de favoritos; por ora igual a meus

    const projects = await prisma.japProject.findMany({
      where,
      include: {
        pm: { select: { id: true, name: true, email: true } },
        _count: { select: { tarefas: true, milestones: true } },
      },
      orderBy: { atualizadoEm: 'desc' },
    });
    return res.json({ success: true, data: projects });
  } catch (e: any) {
    logger.error('JapStation list projects', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar projetos' });
  }
});

// POST /api/jap/projects — criar projeto (ADMIN ou quem tem acesso ao módulo = gerente)
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const userId = req.user!.id;
    const codigoInterno = (body['codigoInterno'] as string) || `JAP-${Date.now()}`;
    const existing = await prisma.japProject.findUnique({ where: { codigoInterno } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Código interno já existe' });
    }
    const project = await prisma.japProject.create({
      data: {
        codigoInterno,
        nome: (body['nome'] as string) ?? 'Novo projeto',
        descricaoCurta: (body['descricaoCurta'] as string) ?? null,
        descricaoCompleta: (body['descricaoCompleta'] as string) ?? null,
        status: ((body['status'] as JapProjectStatus) ?? 'NAO_INICIADO') as JapProjectStatus,
        saude: ((body['saude'] as JapProjectSaude) ?? 'NO_TRILHO') as JapProjectSaude,
        prioridade: ((body['prioridade'] as JapPrioridade) ?? 'MEDIA') as JapPrioridade,
        visibilidade: ((body['visibilidade'] as JapVisibilidade) ?? 'TIME') as JapVisibilidade,
        dataInicio: body['dataInicio'] ? new Date(body['dataInicio'] as string) : null,
        dataTerminoPlanejada: body['dataTerminoPlanejada'] ? new Date(body['dataTerminoPlanejada'] as string) : null,
        prazoHard: body['prazoHard'] ? new Date(body['prazoHard'] as string) : null,
        categoria: (body['categoria'] as string) ?? null,
        tags: Array.isArray(body['tags']) ? (body['tags'] as string[]) : [],
        objetivo: (body['objetivo'] as string) ?? null,
        okrVinculado: (body['okrVinculado'] as string) ?? null,
        criteriosSucesso: Array.isArray(body['criteriosSucesso']) ? (body['criteriosSucesso'] as string[]) : [],
        riscos: (body['riscos'] as object) ?? null,
        orcamentoEstimado: (body['orcamentoEstimado'] as number) ?? null,
        orcamentoRealizado: (body['orcamentoRealizado'] as number) ?? null,
        clienteInterno: (body['clienteInterno'] as string) ?? null,
        camposCustomizados: (body['camposCustomizados'] as object) ?? null,
        templateOrigemId: (body['templateOrigemId'] as string) ?? null,
        pmId: (body['pmId'] as string) ?? userId,
      },
      include: {
        pm: { select: { id: true, name: true, email: true } },
      },
    });
    await prisma.japProjectMember.create({
      data: { projetoId: project.id, userId: project.pmId, role: 'GERENTE' },
    });
    return res.status(201).json({ success: true, data: project });
  } catch (e: any) {
    logger.error('JapStation create project', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao criar projeto' });
  }
});

// GET /api/jap/projects/:id/logs — activity log do projeto
router.get('/:id/logs', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const logs = await prisma.japActivityLog.findMany({
      where: { projetoId: id },
      include: { autor: { select: { id: true, name: true, email: true } } },
      orderBy: { criadoEm: 'desc' },
      take: 200,
    });
    return res.json({ success: true, data: logs });
  } catch (e: any) {
    logger.error('JapStation project logs', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar log' });
  }
});

// GET /api/jap/projects/:id — projeto completo com milestones, tarefas e membros
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const project = await prisma.japProject.findUnique({
      where: { id },
      include: {
        pm: { select: { id: true, name: true, email: true } },
        milestones: { orderBy: { ordem: 'asc' } },
        tarefas: {
          include: {
            responsavel: { select: { id: true, name: true, email: true } },
            milestone: { select: { id: true, nome: true, ordem: true } },
          },
        },
        membros: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    return res.json({ success: true, data: project });
  } catch (e: any) {
    logger.error('JapStation get project', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar projeto' });
  }
});

// POST /api/jap/projects/:id/milestones — criar milestone
router.post('/:id/milestones', async (req: AuthRequest, res: Response) => {
  try {
    const projetoId = req.params['id'];
    if (!projetoId) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const body = req.body as Record<string, any>;
    const nome = body['nome'];
    if (!nome) return res.status(400).json({ success: false, message: 'nome é obrigatório' });
    const count = await prisma.japMilestone.count({ where: { projetoId } });
    const milestone = await prisma.japMilestone.create({
      data: {
        projetoId,
        nome,
        ordem: body['ordem'] ?? count + 1,
        paraleloComId: body['paraleloComId'] || null,
        dataInicio: body['dataInicio'] ? new Date(body['dataInicio']) : null,
        dataFim: body['dataFim'] ? new Date(body['dataFim']) : null,
      },
    });
    return res.status(201).json({ success: true, data: milestone });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao criar marco' });
  }
});

// PATCH /api/jap/projects/:id
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const body = req.body as Record<string, any>;
    const allowed = [
      'nome', 'descricaoCurta', 'descricaoCompleta', 'status', 'saude', 'prioridade', 'visibilidade',
      'dataInicio', 'dataTerminoPlanejada', 'prazoHard', 'categoria', 'tags', 'objetivo', 'okrVinculado',
      'criteriosSucesso', 'riscos', 'orcamentoEstimado', 'orcamentoRealizado', 'clienteInterno',
      'camposCustomizados', 'pmId',
    ];
    const data: any = {};
    for (const k of allowed) {
      if (body[k] !== undefined) {
        if (k === 'dataInicio' || k === 'dataTerminoPlanejada' || k === 'prazoHard') {
          data[k] = body[k] ? new Date(body[k]) : null;
        } else {
          data[k] = body[k];
        }
      }
    }
    const project = await prisma.japProject.update({
      where: { id },
      data,
      include: {
        pm: { select: { id: true, name: true, email: true } },
      },
    });
    return res.json({ success: true, data: project });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    logger.error('JapStation update project', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar projeto' });
  }
});

// DELETE /api/jap/projects/:id — apenas ADMIN
router.delete('/:id', requireJapStationAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    await prisma.japProject.delete({ where: { id } });
    return res.json({ success: true, message: 'Projeto excluído' });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    logger.error('JapStation delete project', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao excluir projeto' });
  }
});

// POST /api/jap/projects/:id/archive — arquivar (status CANCELADO ou flag arquivado)
router.post('/:id/archive', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    await prisma.japProject.update({
      where: { id },
      data: { status: 'CANCELADO' },
    });
    return res.json({ success: true, message: 'Projeto arquivado' });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao arquivar' });
  }
});

// GET /api/jap/projects/:id/members — membros com ocupação calculada
router.get('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const members = await prisma.japProjectMember.findMany({
      where: { projetoId: id },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    const taskCounts = await prisma.japTask.groupBy({
      by: ['responsavelId'],
      where: {
        projetoId: id as string,
        status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
      },
      _count: true,
    });
    const byUser = new Map(taskCounts.map((t) => [t.responsavelId ?? '', t._count]));
    const data = members.map((m) => ({
      ...m,
      activeTasks: byUser.get(m.userId) ?? 0,
    }));
    return res.json({ success: true, data });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar membros' });
  }
});

// POST /api/jap/projects/:id/members — adicionar membro
router.post('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const body = req.body as { userId?: string; role?: string };
    const userId = body.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId é obrigatório' });
    }
    const member = await prisma.japProjectMember.create({
      data: {
        projetoId: id,
        userId,
        role: (body.role as JapMemberRole) ?? JapMemberRole.MEMBRO,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    return res.status(201).json({ success: true, data: member });
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'Usuário já é membro do projeto' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao adicionar membro' });
  }
});

// DELETE /api/jap/projects/:id/members/:userId — remover membro (verificar tarefas abertas)
router.delete('/:id/members/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    const userId = req.params['userId'];
    if (!id || !userId) return res.status(400).json({ success: false, message: 'id e userId obrigatórios' });
    const openTasks = await prisma.japTask.count({
      where: {
        projetoId: id,
        responsavelId: userId,
        status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
      },
    });
    if (openTasks > 0) {
      return res.status(422).json({
        success: false,
        message: `O membro possui ${openTasks} tarefa(s) em aberto. Reatribua ou conclua antes de remover.`,
      });
    }
    await prisma.japProjectMember.delete({
      where: {
        projetoId_userId: { projetoId: id, userId },
      },
    });
    return res.json({ success: true, message: 'Membro removido' });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Membro não encontrado' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao remover membro' });
  }
});

export const japStationProjectsRoutes = router;
