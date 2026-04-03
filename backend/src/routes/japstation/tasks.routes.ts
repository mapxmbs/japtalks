import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess, isJapStationElevatedRole } from './japstationAuth';
import {
  userCanAccessJapProject,
  collectAccessibleProjectIdsForUser,
  userIsPmOrMemberOfProjectOrAncestor,
} from '../../utils/japstationProjectAccess';
import {
  validateStatusTransition,
  JapStationRulesError,
} from '../../services/japstation/rules.service';
import type { JapTaskStatus, JapPrioridade } from '@prisma/client';
import { logger } from '../../utils/logger';
import { isJapStationTableMissingError, warnJapStationSchemaMissing } from '../../utils/japstationDb';
import { logActivity } from '../../services/japstation/activityLog.service';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

async function ensureTaskProjectAccess(
  req: AuthRequest,
  res: Response,
  taskId: string
): Promise<{ projetoId: string } | null> {
  const task = await prisma.japTask.findUnique({ where: { id: taskId }, select: { projetoId: true } });
  if (!task) {
    res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    return null;
  }
  if (!(await userCanAccessJapProject(req.user!.id, req.user!.role, task.projetoId))) {
    res.status(403).json({ success: false, message: 'Sem permissão para acessar esta tarefa.' });
    return null;
  }
  return { projetoId: task.projetoId };
}

// In-memory active timers: userId -> { taskId, startedAt }
const activeTimers = new Map<string, { taskId: string; startedAt: Date }>();

// GET /api/japstation/tasks — listar tarefas dos projetos do usuário
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    let isElevated = isJapStationElevatedRole(req.user!.role);
    if (!isElevated) {
      const access = await prisma.appAccess.findUnique({
        where: { userId_appName: { userId, appName: 'japstation' } },
        select: { japRole: true },
      });
      const jr = (access?.japRole ?? '').toUpperCase();
      isElevated = jr === 'HEAD' || jr === 'DIRETORA';
    }

    const { status, prioridade, search, responsavel, projetoId: projetoIdFilter } = req.query as Record<string, string | undefined>;

    // Se for filtro por projeto específico, usar direto
    if (projetoIdFilter) {
      const projExists = await prisma.japProject.findUnique({
        where: { id: projetoIdFilter },
        select: { id: true },
      });
      if (!projExists) {
        return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
      }
      if (!(await userCanAccessJapProject(userId, req.user!.role, projetoIdFilter))) {
        return res.status(403).json({ success: false, message: 'Sem permissão para listar tarefas deste projeto.' });
      }
      const where: any = { projetoId: projetoIdFilter };
      if (status) where.status = status;
      if (prioridade) where.prioridade = prioridade;
      if (responsavel === 'me') where.responsavelId = userId;
      if (search) {
        where.OR = [
          { titulo: { contains: search, mode: 'insensitive' } },
          { descricao: { contains: search, mode: 'insensitive' } },
        ];
      }
      const tasks = await prisma.japTask.findMany({
        where,
        include: {
          projeto: { select: { id: true, nome: true, codigoInterno: true, projetoPaiId: true, projetoPai: { select: { id: true, nome: true } } } },
          milestone: { select: { id: true, nome: true, ordem: true } },
          responsavel: { select: { id: true, name: true, email: true, picture: true } },
          subtarefas: { select: { id: true } },
          colaboradores: { include: { user: { select: { id: true, name: true, picture: true } } } },
        },
        orderBy: [{ criadoEm: 'asc' }],
        take: 1000,
      });
      return res.json({ success: true, data: tasks });
    }

    const projectIds = isElevated
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : await collectAccessibleProjectIdsForUser(userId, req.user!.role);

    if (projectIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const where: any = { projetoId: { in: projectIds } };
    if (status) where.status = status as JapTaskStatus;
    if (prioridade) where.prioridade = prioridade as JapPrioridade;
    if (responsavel === 'me') where.responsavelId = userId;
    if (search) {
      where.OR = [
        { titulo: { contains: search, mode: 'insensitive' } },
        { descricao: { contains: search, mode: 'insensitive' } },
      ];
    }

    const tasks = await prisma.japTask.findMany({
      where,
      include: {
        projeto: { select: { id: true, nome: true, codigoInterno: true, projetoPaiId: true, projetoPai: { select: { id: true, nome: true } } } },
        milestone: { select: { id: true, nome: true, ordem: true } },
          responsavel: { select: { id: true, name: true, email: true, picture: true } },
          subtarefas: { select: { id: true } },
        },
        orderBy: [{ prioridade: 'desc' }, { prazo: 'asc' }, { criadoEm: 'desc' }],
      take: 500,
    });

    return res.json({ success: true, data: tasks });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/tasks');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, data: [] });
    }
    logger.error('JapStation list tasks', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar tarefas' });
  }
});

// POST /api/japstation/tasks — criar tarefa
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const projetoId = body['projetoId'] as string | undefined;
    if (!projetoId) {
      return res.status(400).json({ success: false, message: 'projetoId é obrigatório' });
    }
    const projExists = await prisma.japProject.findUnique({ where: { id: projetoId }, select: { id: true } });
    if (!projExists) {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    if (!(await userCanAccessJapProject(req.user!.id, req.user!.role, projetoId))) {
      return res.status(403).json({ success: false, message: 'Sem permissão para criar tarefa neste projeto.' });
    }
    const taskStatus = ((body['status'] as JapTaskStatus) ?? 'NAO_INICIADA') as JapTaskStatus;
    const task = await prisma.japTask.create({
      data: {
        projetoId,
        titulo: (body['titulo'] as string) ?? 'Nova tarefa',
        descricao: (body['descricao'] as string) ?? null,
        milestoneId: (body['milestoneId'] as string) || null,
        responsavelId: (body['responsavelId'] as string) || null,
        revisadoPorId: (body['revisadoPorId'] as string) || null,
        especialidadeRequerida: (body['especialidadeRequerida'] as string) ?? null,
        status: taskStatus,
        prioridade: ((body['prioridade'] as JapPrioridade) ?? 'MEDIA') as JapPrioridade,
        dataInicio: body['dataInicio'] ? new Date((body['dataInicio'] as string) + 'T12:00:00') : null,
        prazo: body['prazo'] ? new Date((body['prazo'] as string) + 'T12:00:00') : null,
        estimativaHoras: (body['estimativaHoras'] as number) ?? null,
        horasRealizadas: (body['horasRealizadas'] as number) ?? null,
        checklist: (body['checklist'] as object) ?? null,
        camposCustomizados: (body['camposCustomizados'] as object) ?? null,
        tags: Array.isArray(body['tags']) ? (body['tags'] as string[]) : [],
        taskPaiId: (body['taskPaiId'] as string) || null,
        dataConclusao: taskStatus === 'CONCLUIDA' ? new Date() : null,
      },
      include: {
        responsavel: { select: { id: true, name: true, email: true, picture: true } },
        milestone: { select: { id: true, nome: true, ordem: true } },
      },
    });
    const userId = req.user!.id;
    logActivity({
      autorId: userId,
      tipoAcao: 'criou',
      refTipo: 'task',
      refId: task.id,
      projetoId,
      valorNovo: { titulo: task.titulo, status: task.status, prioridade: task.prioridade },
    });
    return res.status(201).json({ success: true, data: task });
  } catch (e: any) {
    logger.error('JapStation create task', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao criar tarefa' });
  }
});

// GET /api/japstation/tasks/:id — tarefa completa
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const task = await prisma.japTask.findUnique({
      where: { id },
      include: {
        projeto: { select: { id: true, nome: true, codigoInterno: true } },
        milestone: { select: { id: true, nome: true, ordem: true } },
        responsavel: { select: { id: true, name: true, email: true, picture: true } },
        revisadoPor: { select: { id: true, name: true, email: true, picture: true } },
        taskPai: { select: { id: true, titulo: true } },
        subtarefas: true,
        colaboradores: { include: { user: { select: { id: true, name: true, picture: true } } } },
        dependencias: { include: { dependeDe: { select: { id: true, titulo: true } } } },
        comentarios: {
          include: { autor: { select: { id: true, name: true, picture: true } } },
          orderBy: { criadoEm: 'desc' },
        },
      },
    });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }
    if (!(await userCanAccessJapProject(req.user!.id, req.user!.role, task.projetoId))) {
      return res.status(403).json({ success: false, message: 'Sem permissão para acessar esta tarefa.' });
    }
    return res.json({ success: true, data: task });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar tarefa' });
  }
});

// PATCH /api/japstation/tasks/:id — atualizar campos (não status)
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    if (!(await ensureTaskProjectAccess(req, res, id))) return;
    const body = req.body as Record<string, unknown>;
    const allowed = [
      'titulo', 'descricao', 'milestoneId', 'responsavelId', 'revisadoPorId', 'especialidadeRequerida',
      'prioridade', 'dataInicio', 'prazo', 'estimativaHoras', 'horasRealizadas', 'checklist',
      'camposCustomizados', 'tags', 'taskPaiId',
    ];
    const data: any = {};
    for (const k of allowed) {
      const v = body[k];
      if (v !== undefined) {
        if (k === 'dataInicio' || k === 'prazo') {
          data[k] = v ? new Date((v as string).length === 10 ? (v as string) + 'T12:00:00' : (v as string)) : null;
        } else {
          data[k] = v;
        }
      }
    }
    const changedKeys = Object.keys(data);
    const selectPrevious: Record<string, boolean> = { titulo: true, projetoId: true };
    for (const k of changedKeys) selectPrevious[k] = true;
    const previous = await prisma.japTask.findUnique({ where: { id }, select: selectPrevious });
    const task = await prisma.japTask.update({
      where: { id },
      data,
      include: {
        responsavel: { select: { id: true, name: true, picture: true } },
        milestone: { select: { id: true, nome: true } },
      },
    });
    const userId = req.user!.id;
    const prevSnapshot: Record<string, unknown> = { titulo: (previous as any)?.titulo };
    for (const k of changedKeys) prevSnapshot[k] = (previous as any)?.[k];
    logActivity({
      autorId: userId,
      tipoAcao: 'atualizou',
      refTipo: 'task',
      refId: id,
      projetoId: (previous as any)?.projetoId ?? task.projetoId,
      valorAnterior: previous ? prevSnapshot : null,
      valorNovo: { titulo: (previous as any)?.titulo, ...data },
    });
    return res.json({ success: true, data: task });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar tarefa' });
  }
});

// PATCH /api/japstation/tasks/:id/status — atualizar status (regras de negócio)
router.patch('/:id/status', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    if (!(await ensureTaskProjectAccess(req, res, id))) return;
    const status = (req.body as { status?: JapTaskStatus })['status'];
    const userId = req.user!.id;
    if (!status) {
      return res.status(400).json({ success: false, message: 'status é obrigatório' });
    }
    const previousTask = await prisma.japTask.findUnique({ where: { id }, select: { status: true, titulo: true, projetoId: true } });
    await validateStatusTransition(id, status, userId);
    const task = await prisma.japTask.update({
      where: { id },
      data: {
        status,
        dataConclusao: status === 'CONCLUIDA' ? new Date() : null,
      },
      include: {
        responsavel: { select: { id: true, name: true, picture: true } },
        projeto: { select: { id: true } },
      },
    });
    logActivity({
      autorId: userId,
      tipoAcao: 'mudou status',
      refTipo: 'task',
      refId: id,
      projetoId: previousTask?.projetoId ?? task.projeto?.id ?? null,
      valorAnterior: previousTask ? { status: previousTask.status } : null,
      valorNovo: { status, titulo: previousTask?.titulo },
    });
    if (status === 'CONCLUIDA') {
      const dependents = await prisma.japTaskDependency.findMany({
        where: { dependeDeId: id },
        include: { task: { include: { responsavel: { select: { id: true } } } } },
      });
      for (const d of dependents) {
        const respId = d.task.responsavelId;
        if (respId) {
          await prisma.japNotification.create({
            data: {
              userId: respId,
              tipo: 'task_dependency_unblocked',
              conteudo: `A tarefa "${task.titulo}" que bloqueava sua tarefa foi concluída.`,
              referenciaId: d.taskId,
              referenciaTipo: 'task',
              projetoId: task.projeto?.id ?? undefined,
            },
          });
        }
      }
    }
    return res.json({ success: true, data: task });
  } catch (e: any) {
    if (e instanceof JapStationRulesError) {
      return res.status(e.statusCode).json({
        success: false,
        message: e.message,
        code: e.code,
        details: e.details,
      });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar status' });
  }
});

// POST /api/japstation/tasks/:id/comments — adicionar comentário
router.post('/:id/comments', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const taskCtx = await ensureTaskProjectAccess(req, res, id);
    if (!taskCtx) return;
    const body = req.body as { conteudo?: string; parentId?: string };
    const conteudo = body.conteudo;
    const parentId = body.parentId;
    const autorId = req.user!.id;
    if (!conteudo || typeof conteudo !== 'string' || !conteudo.trim()) {
      return res.status(400).json({ success: false, message: 'conteudo é obrigatório' });
    }
    const comment = await prisma.japComment.create({
      data: {
        conteudo: conteudo.trim(),
        autorId,
        taskId: id,
        projetoId: taskCtx.projetoId,
        parentId: parentId ?? null,
      },
      include: {
        autor: { select: { id: true, name: true, picture: true } },
      },
    });
    logActivity({
      autorId,
      tipoAcao: 'comentou',
      refTipo: 'task',
      refId: id,
      projetoId: taskCtx.projetoId,
    });
    return res.status(201).json({ success: true, data: comment });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao adicionar comentário' });
  }
});

// POST /api/japstation/tasks/:id/collaborators — adicionar pessoa à tarefa (persiste em jap_task_collaborators)
router.post('/:id/collaborators', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const taskCtx = await ensureTaskProjectAccess(req, res, id);
    if (!taskCtx) return;
    const userIdToAdd = (req.body as { userId?: string })['userId'];
    if (!userIdToAdd || typeof userIdToAdd !== 'string') {
      return res.status(400).json({ success: false, message: 'userId é obrigatório' });
    }
    if (!(await userIsPmOrMemberOfProjectOrAncestor(taskCtx.projetoId, userIdToAdd))) {
      return res.status(400).json({
        success: false,
        message: 'Apenas membros do projeto (ou PM), incluindo no projeto pai, podem ser colaboradores.',
      });
    }
    const task = await prisma.japTask.findUnique({
      where: { id },
      select: { responsavelId: true, titulo: true },
    });
    if (task?.responsavelId === userIdToAdd) {
      return res.status(400).json({
        success: false,
        message: 'O responsável já está atribuído à tarefa; use colaboradores para outras pessoas.',
      });
    }
    try {
      await prisma.japTaskCollaborator.create({
        data: { taskId: id, userId: userIdToAdd },
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        return res.status(409).json({ success: false, message: 'Esta pessoa já é colaboradora desta tarefa.' });
      }
      throw e;
    }
    const row = await prisma.japTaskCollaborator.findUnique({
      where: { taskId_userId: { taskId: id, userId: userIdToAdd } },
      include: { user: { select: { id: true, name: true, picture: true } } },
    });
    logActivity({
      autorId: req.user!.id,
      tipoAcao: 'adicionou membro',
      refTipo: 'task',
      refId: id,
      projetoId: taskCtx.projetoId,
      valorNovo: { titulo: task?.titulo, userName: row?.user?.name, colaboradorId: userIdToAdd },
    });
    return res.status(201).json({ success: true, data: row });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao adicionar colaborador' });
  }
});

// DELETE /api/japstation/tasks/:id/collaborators/:userId
router.delete('/:id/collaborators/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    const userId = req.params['userId'];
    if (!id || !userId) {
      return res.status(400).json({ success: false, message: 'id e userId são obrigatórios' });
    }
    const taskCtx = await ensureTaskProjectAccess(req, res, id);
    if (!taskCtx) return;
    const collab = await prisma.japTaskCollaborator.findUnique({
      where: { taskId_userId: { taskId: id, userId } },
      include: { user: { select: { name: true } }, task: { select: { titulo: true } } },
    });
    await prisma.japTaskCollaborator.delete({
      where: { taskId_userId: { taskId: id, userId } },
    });
    logActivity({
      autorId: req.user!.id,
      tipoAcao: 'removeu membro',
      refTipo: 'task',
      refId: id,
      projetoId: taskCtx.projetoId,
      valorAnterior: { titulo: collab?.task?.titulo, userName: collab?.user?.name, colaboradorId: userId },
    });
    return res.json({ success: true });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Colaborador não encontrado nesta tarefa.' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao remover colaborador' });
  }
});

// POST /api/japstation/tasks/:id/timer/start — iniciar timer
router.post('/:id/timer/start', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const userId = req.user!.id;
    if (!(await ensureTaskProjectAccess(req, res, id))) return;
    const existing = activeTimers.get(userId);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Você já possui um timer em andamento. Pare-o antes de iniciar outro.',
      });
    }
    const startedAt = new Date();
    activeTimers.set(userId, { taskId: id, startedAt });
    return res.json({ success: true, data: { taskId: id, startedAt } });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao iniciar timer' });
  }
});

// POST /api/japstation/tasks/:id/timer/stop — parar timer e salvar TimeEntry
router.post('/:id/timer/stop', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const userId = req.user!.id;
    if (!(await ensureTaskProjectAccess(req, res, id))) return;
    const task = await prisma.japTask.findUnique({ where: { id } });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }
    const timer = activeTimers.get(userId);
    if (!timer || timer.taskId !== id) {
      return res.status(409).json({
        success: false,
        message: 'Nenhum timer ativo para esta tarefa.',
      });
    }
    activeTimers.delete(userId);
    const fim = new Date();
    const duracaoMinutos = Math.round((fim.getTime() - timer.startedAt.getTime()) / 60000);
    const entry = await prisma.japTimeEntry.create({
      data: {
        taskId: id,
        userId,
        inicio: timer.startedAt,
        fim,
        duracaoMinutos,
        lancadoManualmente: false,
      },
    });
    const currentHours = (task.horasRealizadas ?? 0) + duracaoMinutos / 60;
    await prisma.japTask.update({
      where: { id },
      data: { horasRealizadas: currentHours },
    });
    return res.json({ success: true, data: entry });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao parar timer' });
  }
});

// POST /api/japstation/tasks/:id/dependencies — adicionar dependência (esta tarefa depende de outra)
router.post('/:id/dependencies', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    const dependeDeId = (req.body as { dependeDeId?: string })['dependeDeId'];
    if (!id || !dependeDeId) {
      return res.status(400).json({ success: false, message: 'id e dependeDeId são obrigatórios' });
    }
    if (id === dependeDeId) {
      return res.status(400).json({ success: false, message: 'Uma tarefa não pode depender de si mesma' });
    }
    const [task, bloqueante] = await Promise.all([
      prisma.japTask.findUnique({ where: { id }, select: { projetoId: true } }),
      prisma.japTask.findUnique({ where: { id: dependeDeId }, select: { projetoId: true } }),
    ]);
    if (!task || !bloqueante) {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }
    if (task.projetoId !== bloqueante.projetoId) {
      return res.status(400).json({ success: false, message: 'Tarefas devem ser do mesmo projeto' });
    }
    if (!(await userCanAccessJapProject(req.user!.id, req.user!.role, task.projetoId))) {
      return res.status(403).json({ success: false, message: 'Sem permissão para alterar dependências desta tarefa.' });
    }
    const existing = await prisma.japTaskDependency.findUnique({
      where: { taskId_dependeDeId: { taskId: id, dependeDeId } },
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Dependência já existe' });
    }
    let queue: string[] = [dependeDeId];
    const visited = new Set<string>();
    while (queue.length) {
      const next = queue.shift()!;
      if (next === id) {
        return res.status(422).json({ success: false, message: 'Dependência circular detectada' });
      }
      if (visited.has(next)) continue;
      visited.add(next);
      const out = await prisma.japTaskDependency.findMany({
        where: { taskId: next },
        select: { dependeDeId: true },
      });
      queue.push(...out.map((o) => o.dependeDeId));
    }
    await prisma.japTaskDependency.create({
      data: { taskId: id, dependeDeId },
    });
    const updated = await prisma.japTask.findUnique({
      where: { id },
      include: {
        dependencias: { include: { dependeDe: { select: { id: true, titulo: true } } } },
      },
    });
    return res.status(201).json({ success: true, data: updated });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao adicionar dependência' });
  }
});

// DELETE /api/japstation/tasks/:id/dependencies/:dependeDeId
router.delete('/:id/dependencies/:dependeDeId', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    const dependeDeId = req.params['dependeDeId'];
    if (!id || !dependeDeId) {
      return res.status(400).json({ success: false, message: 'id e dependeDeId são obrigatórios' });
    }
    if (!(await ensureTaskProjectAccess(req, res, id))) return;
    await prisma.japTaskDependency.delete({
      where: { taskId_dependeDeId: { taskId: id, dependeDeId } },
    });
    return res.json({ success: true });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Dependência não encontrada' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao remover dependência' });
  }
});

// DELETE /api/japstation/tasks/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    if (!(await ensureTaskProjectAccess(req, res, id))) return;
    const taskBeforeDelete = await prisma.japTask.findUnique({
      where: { id },
      select: { projetoId: true, titulo: true, status: true },
    });
    if (!taskBeforeDelete) {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }
    await prisma.japTask.delete({ where: { id } });
    const userId = req.user!.id;
    logActivity({
      autorId: userId,
      tipoAcao: 'removeu',
      refTipo: 'task',
      refId: id,
      projetoId: taskBeforeDelete.projetoId,
      valorAnterior: { titulo: taskBeforeDelete.titulo, status: taskBeforeDelete.status },
    });
    return res.json({ success: true, message: 'Tarefa removida' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao excluir tarefa' });
  }
});

export const japStationTasksRoutes = router;
