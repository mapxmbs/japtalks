import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess, requireJapStationElevated, isJapStationElevatedRole } from './japstationAuth';
import { JapProjectStatus, JapProjectSaude, JapPrioridade, JapVisibilidade, JapMemberRole } from '@prisma/client';
import { logger } from '../../utils/logger';
import { isJapStationTableMissingError, warnJapStationSchemaMissing } from '../../utils/japstationDb';
import { japStationNotesRoutes } from './notes.routes';
import { japStationFilesRoutes } from './files.routes';
import { logActivity } from '../../services/japstation/activityLog.service';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

type FilterQuery = 'meus' | 'favoritos' | 'arquivo';

// GET /api/japstation/projects — listar projetos (query: filter, search)
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const filter = (req.query['filter'] as FilterQuery) || 'meus';
    const search = (req.query['search'] as string) || '';
    const userId = req.user!.id;

    const where: any = {};
    const andParts: any[] = [];
    // Lista só projetos raiz (não módulos); módulos são vistos dentro do projeto pai
    andParts.push({ projetoPaiId: null });
    if (search.trim()) {
      andParts.push({
        OR: [
          { nome: { contains: search, mode: 'insensitive' } },
          { codigoInterno: { contains: search, mode: 'insensitive' } },
        ],
      });
    }
    const seesAllProjects = isJapStationElevatedRole(req.user!.role);
    if (filter === 'arquivo') {
      where.status = 'CANCELADO';
      if (!seesAllProjects) {
        andParts.push({ OR: [{ pmId: userId }, { membros: { some: { userId } } }] });
      }
    } else if (filter === 'favoritos') {
      andParts.push(
        { OR: [{ pmId: userId }, { membros: { some: { userId } } }] },
        { userPrefs: { some: { userId, favorito: true } } }
      );
    } else {
      if (!seesAllProjects) {
        andParts.push({ OR: [{ pmId: userId }, { membros: { some: { userId } } }] });
      }
    }
    if (andParts.length) where.AND = andParts;

    const projects = await prisma.japProject.findMany({
      where,
      include: {
        pm: { select: { id: true, name: true, email: true, picture: true } },
        projetoMacro: { select: { id: true, nome: true, codigoInterno: true } },
        _count: { select: { tarefas: true, milestones: true } },
        userPrefs: { where: { userId }, select: { favorito: true, pinned: true } },
      },
      orderBy: { atualizadoEm: 'desc' },
    });
    const projectIds = projects.map((p) => p.id);
    const doneCounts = await prisma.japTask.groupBy({
      by: ['projetoId'],
      where: { projetoId: { in: projectIds }, status: 'CONCLUIDA' },
      _count: true,
    });
    const doneMap = new Map(doneCounts.map((d) => [d.projetoId, d._count]));

    const prefsByProject = new Map<string, { favorito: boolean; pinned: boolean }>();
    const data = projects.map((p) => {
      const prefs = p.userPrefs?.[0];
      const favorito = prefs?.favorito ?? false;
      const pinned = prefs?.pinned ?? false;
      prefsByProject.set(p.id, { favorito, pinned });
      const { userPrefs, ...rest } = p;
      const totalTarefas = p._count?.tarefas ?? 0;
      const tarefasConcluidas = doneMap.get(p.id) ?? 0;
      const progressoPct = totalTarefas > 0 ? Math.round((tarefasConcluidas / totalTarefas) * 100) : 0;
      return { ...rest, favorito, pinned, tarefasConcluidas, progressoPct };
    });
    data.sort((a, b) => {
      const pa = prefsByProject.get(a.id);
      const pb = prefsByProject.get(b.id);
      const pinA = pa?.pinned ?? false;
      const pinB = pb?.pinned ?? false;
      if (pinA && !pinB) return -1;
      if (!pinA && pinB) return 1;
      return 0;
    });
    return res.json({ success: true, data });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/projects');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, data: [] });
    }
    logger.error('JapStation list projects', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar projetos' });
  }
});

// POST /api/japstation/projects — criar projeto ou módulo (módulo = projeto com projetoPaiId)
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const userId = req.user!.id;
    const projetoPaiId = body['projetoPaiId'] as string | undefined;
    if (projetoPaiId) {
      const elevated = isJapStationElevatedRole(req.user!.role);
      if (!elevated) {
        const membro = await prisma.japProjectMember.findUnique({
          where: { projetoId_userId: { projetoId: projetoPaiId, userId } },
        });
        if (!membro) {
          return res.status(403).json({ success: false, message: 'Apenas membros do projeto podem criar módulos.' });
        }
      }
    }
    const codigoInterno = (body['codigoInterno'] as string) || `JAP-${Date.now()}`;
    const existing = await prisma.japProject.findUnique({ where: { codigoInterno } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Código interno já existe' });
    }
    const project = await prisma.$transaction(async (tx) => {
      const proj = await tx.japProject.create({
        data: {
          codigoInterno,
          nome: (body['nome'] as string) ?? 'Novo projeto',
          descricaoCurta: (body['descricaoCurta'] as string) ?? null,
          descricaoCompleta: (body['descricaoCompleta'] as string) ?? null,
          status: ((body['status'] as JapProjectStatus) ?? 'BACKLOG_IDEIAS') as JapProjectStatus,
          saude: ((body['saude'] as JapProjectSaude) ?? 'NO_TRILHO') as JapProjectSaude,
          prioridade: ((body['prioridade'] as JapPrioridade) ?? 'MEDIA') as JapPrioridade,
          visibilidade: ((body['visibilidade'] as JapVisibilidade) ?? 'TIME') as JapVisibilidade,
          dataInicio: body['dataInicio'] ? new Date((body['dataInicio'] as string) + 'T12:00:00') : null,
          dataTerminoPlanejada: body['dataTerminoPlanejada'] ? new Date((body['dataTerminoPlanejada'] as string) + 'T12:00:00') : null,
          prazoHard: body['prazoHard'] ? new Date((body['prazoHard'] as string) + 'T12:00:00') : null,
          categoria: (body['categoria'] as string) ?? null,
          tags: Array.isArray(body['tags']) ? (body['tags'] as string[]) : [],
          setores: Array.isArray(body['setores']) ? (body['setores'] as string[]) : [],
          complexidade: (body['complexidade'] as string) ?? null,
          ferramentas: Array.isArray(body['ferramentas']) ? (body['ferramentas'] as string[]) : [],
          stakeholders: Array.isArray(body['stakeholders']) ? (body['stakeholders'] as string[]) : [],
          orcamentoLancamento: (body['orcamentoLancamento'] as number) ?? null,
          custoManutencao: (body['custoManutencao'] as number) ?? null,
          objetivo: (body['objetivo'] as string) ?? null,
          criteriosSucesso: Array.isArray(body['criteriosSucesso']) ? (body['criteriosSucesso'] as string[]) : [],
          riscos: (body['riscos'] as object) ?? null,
          orcamentoEstimado: (body['orcamentoEstimado'] as number) ?? null,
          orcamentoRealizado: (body['orcamentoRealizado'] as number) ?? null,
          clienteInterno: (body['clienteInterno'] as string) ?? null,
          camposCustomizados: (body['camposCustomizados'] as object) ?? null,
          templateOrigemId: (body['templateOrigemId'] as string) ?? null,
          pmId: (body['pmId'] as string) ?? userId,
          corCard: (body['corCard'] as string) ?? null,
          ehProjetoMacro: Boolean(body['ehProjetoMacro']),
          projetoMacroId: (body['projetoMacroId'] as string) || null,
          projetoPaiId: projetoPaiId || null,
          repositoriosGithub: Array.isArray(body['repositoriosGithub']) ? (body['repositoriosGithub'] as object[]) : (body['repositoriosGithub'] as object) ?? null,
        },
        include: {
          pm: { select: { id: true, name: true, email: true, picture: true } },
        },
      });
      await tx.japProjectMember.upsert({
        where: { projetoId_userId: { projetoId: proj.id, userId: proj.pmId } },
        create: { projetoId: proj.id, userId: proj.pmId, role: 'GERENTE' },
        update: { role: 'GERENTE' },
      });
      return proj;
    });
    logActivity({
      autorId: userId,
      tipoAcao: 'criou',
      refTipo: 'project',
      refId: project.id,
      projetoId: project.id,
      valorNovo: { nome: project.nome, codigoInterno: project.codigoInterno, status: project.status },
    });
    return res.status(201).json({ success: true, data: project });
  } catch (e: any) {
    logger.error('JapStation create project', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao criar projeto' });
  }
});

// GET /api/japstation/projects/:id/logs — activity log do projeto
router.get('/:id/logs', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const logs = await prisma.japActivityLog.findMany({
      where: { projetoId: id },
      include: { autor: { select: { id: true, name: true, email: true, picture: true } } },
      orderBy: { criadoEm: 'desc' },
      take: 200,
    });
    return res.json({ success: true, data: logs });
  } catch (e: any) {
    logger.error('JapStation project logs', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar log' });
  }
});

// GET /api/japstation/projects/:id — projeto completo com milestones, tarefas, membros e módulos (subprojetos)
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const project = await prisma.japProject.findUnique({
      where: { id },
      include: {
        pm: { select: { id: true, name: true, email: true, picture: true } },
        projetoPai: { select: { id: true, nome: true, codigoInterno: true } },
        projetoMacro: { select: { id: true, nome: true, codigoInterno: true } },
        modulos: {
          include: {
            pm: { select: { id: true, name: true, email: true, picture: true } },
            _count: { select: { tarefas: true } },
            tarefas: { select: { id: true, status: true } },
          },
        },
        milestones: { orderBy: { ordem: 'asc' } },
        tarefas: {
          include: {
            responsavel: { select: { id: true, name: true, email: true, picture: true } },
            milestone: { select: { id: true, nome: true, ordem: true } },
          },
        },
        membros: {
          include: {
            user: { select: { id: true, name: true, email: true, picture: true } },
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

// POST /api/japstation/projects/:id/milestones — criar milestone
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
        dataInicio: body['dataInicio'] ? new Date(String(body['dataInicio']).length === 10 ? body['dataInicio'] + 'T12:00:00' : String(body['dataInicio'])) : null,
        dataFim: body['dataFim'] ? new Date(String(body['dataFim']).length === 10 ? body['dataFim'] + 'T12:00:00' : String(body['dataFim'])) : null,
      },
    });
    const userId = req.user!.id;
    logActivity({
      autorId: userId,
      tipoAcao: 'criou',
      refTipo: 'milestone',
      refId: milestone.id,
      projetoId,
      valorNovo: { nome: milestone.nome, dataFim: milestone.dataFim },
    });
    return res.status(201).json({ success: true, data: milestone });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao criar marco' });
  }
});

// PATCH /api/japstation/projects/:id
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const body = req.body as Record<string, any>;
    const allowed = [
      'nome', 'codigoInterno', 'descricaoCurta', 'descricaoCompleta', 'status', 'saude', 'prioridade', 'visibilidade',
      'dataInicio', 'dataTerminoPlanejada', 'prazoHard', 'categoria', 'tags', 'setores', 'complexidade',
      'ferramentas', 'stakeholders', 'orcamentoLancamento', 'custoManutencao',
      'objetivo', 'criteriosSucesso', 'riscos', 'orcamentoEstimado', 'orcamentoRealizado',
      'clienteInterno', 'camposCustomizados', 'pmId', 'corCard', 'repositoriosGithub',
      'ehProjetoMacro', 'projetoMacroId', 'projetoPaiId',
    ];
    const data: any = {};
    for (const k of allowed) {
      if (body[k] !== undefined) {
        if (k === 'dataInicio' || k === 'dataTerminoPlanejada' || k === 'prazoHard') {
          const raw = String(body[k]);
          data[k] = body[k] ? new Date(raw.length === 10 ? raw + 'T12:00:00' : raw) : null;
        } else {
          data[k] = body[k];
        }
      }
    }
    const changedKeys = Object.keys(data);
    const selectPrev: Record<string, boolean> = { nome: true };
    for (const k of changedKeys) selectPrev[k] = true;
    const previous = await prisma.japProject.findUnique({ where: { id }, select: selectPrev });
    const project = await prisma.japProject.update({
      where: { id },
      data,
      include: {
        pm: { select: { id: true, name: true, email: true, picture: true } },
        projetoMacro: { select: { id: true, nome: true, codigoInterno: true } },
      },
    });
    if (data.pmId && data.pmId !== (previous as any)?.pmId) {
      await prisma.japProjectMember.upsert({
        where: { projetoId_userId: { projetoId: id, userId: data.pmId } },
        create: { projetoId: id, userId: data.pmId, role: 'GERENTE' },
        update: { role: 'GERENTE' },
      });
    }
    const userId = req.user!.id;
    const prevSnapshot: Record<string, unknown> = { nome: (previous as any)?.nome };
    for (const k of changedKeys) prevSnapshot[k] = (previous as any)?.[k];
    logActivity({
      autorId: userId,
      tipoAcao: 'atualizou',
      refTipo: 'project',
      refId: id,
      projetoId: id,
      valorAnterior: previous ? prevSnapshot : null,
      valorNovo: { nome: (previous as any)?.nome, ...data },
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

// DELETE /api/japstation/projects/:id — admin ou head
router.delete('/:id', requireJapStationElevated, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const project = await prisma.japProject.findUnique({ where: { id }, select: { nome: true, codigoInterno: true } });
    await prisma.japProject.delete({ where: { id } });
    const userId = req.user!.id;
    logActivity({
      autorId: userId,
      tipoAcao: 'removeu',
      refTipo: 'project',
      refId: id,
      projetoId: id,
      valorAnterior: project ? { nome: project.nome, codigoInterno: project.codigoInterno } : null,
    });
    return res.json({ success: true, message: 'Projeto excluído' });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    logger.error('JapStation delete project', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao excluir projeto' });
  }
});

// POST /api/japstation/projects/:id/archive — arquivar (status CANCELADO ou flag arquivado)
router.post('/:id/archive', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const previous = await prisma.japProject.findUnique({ where: { id }, select: { status: true, nome: true } });
    await prisma.japProject.update({
      where: { id },
      data: { status: 'CANCELADO' },
    });
    const userId = req.user!.id;
    logActivity({
      autorId: userId,
      tipoAcao: 'arquivou',
      refTipo: 'project',
      refId: id,
      projetoId: id,
      valorAnterior: previous ? { status: previous.status } : null,
      valorNovo: { status: 'CANCELADO' },
    });
    return res.json({ success: true, message: 'Projeto arquivado' });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao arquivar' });
  }
});

// PATCH /api/japstation/projects/:id/prefs — favorito e/ou pinned (body: { favorito?: boolean, pinned?: boolean })
router.patch('/:id/prefs', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const userId = req.user!.id;
    const body = req.body as Record<string, unknown>;
    const favorito = body['favorito'] as boolean | undefined;
    const pinned = body['pinned'] as boolean | undefined;
    if (favorito === undefined && pinned === undefined) {
      return res.status(400).json({ success: false, message: 'Envie favorito e/ou pinned' });
    }
    const project = await prisma.japProject.findUnique({ where: { id } });
    if (!project) return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    const existing = await prisma.japProjectUserPref.findUnique({
      where: { userId_projetoId: { userId, projetoId: id } },
    });
    const nextFavorito = favorito !== undefined ? favorito : (existing?.favorito ?? false);
    const nextPinned = pinned !== undefined ? pinned : (existing?.pinned ?? false);
    await prisma.japProjectUserPref.upsert({
      where: { userId_projetoId: { userId, projetoId: id } },
      create: { userId, projetoId: id, favorito: nextFavorito, pinned: nextPinned },
      update: { favorito: nextFavorito, pinned: nextPinned },
    });
    return res.json({ success: true, data: { favorito: nextFavorito, pinned: nextPinned } });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar preferências' });
  }
});

// GET /api/japstation/projects/:id/members — membros com ocupação calculada
router.get('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const members = await prisma.japProjectMember.findMany({
      where: { projetoId: id },
      include: {
        user: { select: { id: true, name: true, email: true, picture: true } },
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

// GET /api/japstation/projects/:id/members/:userId/stats — stats do membro no projeto
router.get('/:id/members/:userId/stats', async (req: AuthRequest, res: Response) => {
  try {
    const projetoId = req.params['id'];
    const userId = req.params['userId'];
    if (!projetoId || !userId) return res.status(400).json({ success: false, message: 'id e userId obrigatórios' });

    const tasks = await prisma.japTask.findMany({
      where: { projetoId, responsavelId: userId },
      select: { status: true },
    });
    const fazendo = tasks.filter((t) => t.status === 'EM_ANDAMENTO').length;
    const feitas = tasks.filter((t) => t.status === 'CONCLUIDA').length;
    const bloqueadas = tasks.filter((t) => t.status === 'BLOQUEADA').length;
    const emRevisao = tasks.filter((t) => t.status === 'EM_REVISAO').length;
    const total = tasks.length;

    const notesCount = await prisma.japNote.count({ where: { projetoId, autorId: userId } });
    const filesCount = await prisma.japFile.count({ where: { projetoId, autorId: userId } });

    const logs = await prisma.japActivityLog.findMany({
      where: { projetoId, autorId: userId },
      orderBy: { criadoEm: 'desc' },
      take: 10,
      select: { id: true, tipoAcao: true, refTipo: true, valorNovo: true, criadoEm: true },
    });

    return res.json({
      success: true,
      data: {
        taskStats: { fazendo, feitas, bloqueadas, pausadas: emRevisao, total },
        notesCount,
        filesCount,
        logs: logs.map((l) => ({
          id: l.id,
          action: l.tipoAcao,
          resourceType: l.refTipo ?? '',
          details: l.valorNovo ? JSON.stringify(l.valorNovo).slice(0, 100) : undefined,
          createdAt: l.criadoEm.toISOString(),
        })),
      },
    });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar stats do membro' });
  }
});

// POST /api/japstation/projects/:id/members — adicionar membro
router.post('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const body = req.body as { userId?: string; role?: string; atribuicao?: string };
    const userId = body.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId é obrigatório' });
    }
    const member = await prisma.japProjectMember.create({
      data: {
        projetoId: id,
        userId,
        role: (body.role as JapMemberRole) ?? JapMemberRole.MEMBRO,
        atribuicao: body.atribuicao?.trim() || null,
      },
      include: {
        user: { select: { id: true, name: true, email: true, picture: true } },
      },
    });
    logActivity({
      autorId: req.user!.id,
      tipoAcao: 'adicionou membro',
      refTipo: 'member',
      refId: userId,
      projetoId: id,
      valorNovo: { userName: member.user.name, role: member.role },
    });
    return res.status(201).json({ success: true, data: member });
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'Usuário já é membro do projeto' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao adicionar membro' });
  }
});

// PATCH /api/japstation/projects/:id/members/:userId — atualizar role e/ou atribuicao do membro
router.patch('/:id/members/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    const userId = req.params['userId'];
    if (!id || !userId) return res.status(400).json({ success: false, message: 'id e userId obrigatórios' });
    const body = req.body as { role?: string; atribuicao?: string };
    const data: any = {};
    if (body.role !== undefined) data.role = body.role as JapMemberRole;
    if (body.atribuicao !== undefined) data.atribuicao = body.atribuicao?.trim() || null;
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ success: false, message: 'Envie role e/ou atribuicao' });
    }
    const member = await prisma.japProjectMember.update({
      where: { projetoId_userId: { projetoId: id, userId } },
      data,
      include: {
        user: { select: { id: true, name: true, email: true, picture: true } },
      },
    });
    logActivity({
      autorId: req.user!.id,
      tipoAcao: 'atualizou membro',
      refTipo: 'member',
      refId: userId,
      projetoId: id,
      valorNovo: { userName: member.user.name, ...data },
    });
    return res.json({ success: true, data: member });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Membro não encontrado' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar membro' });
  }
});

// DELETE /api/japstation/projects/:id/members/:userId — remover membro (verificar tarefas abertas)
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
    const memberInfo = await prisma.japProjectMember.findUnique({
      where: { projetoId_userId: { projetoId: id, userId } },
      include: { user: { select: { name: true } } },
    });
    await prisma.japProjectMember.delete({
      where: {
        projetoId_userId: { projetoId: id, userId },
      },
    });
    logActivity({
      autorId: req.user!.id,
      tipoAcao: 'removeu membro',
      refTipo: 'member',
      refId: userId,
      projetoId: id,
      valorAnterior: { userName: memberInfo?.user?.name },
    });
    return res.json({ success: true, message: 'Membro removido' });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Membro não encontrado' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao remover membro' });
  }
});

// Mount nested routes
router.use('/:projectId/notes', japStationNotesRoutes);
router.use('/:projectId/files', japStationFilesRoutes);

export const japStationProjectsRoutes = router;
