import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess, requireJapStationAdmin, isJapStationElevatedRole } from './japstationAuth';
import { JAPSTATION_GRANTABLE_ROLE_SET } from './japstationUserRoles';
import { isJapStationTableMissingError, warnJapStationSchemaMissing } from '../../utils/japstationDb';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

// GET /api/japstation/team — todos os membros com ocupação calculada
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (
          await prisma.japProjectMember.findMany({
            where: { userId },
            select: { projetoId: true },
          })
        ).map((m) => m.projetoId);
    const members = await prisma.japProjectMember.findMany({
      where: { projetoId: { in: projectIds } },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            apelido: true,
            dataAniversario: true,
            dataInicioEmpresa: true,
            statusMessage: true,
          },
        },
      },
    });
    const uniqueUsers = new Map<string, {
      id: string;
      name: string;
      email: string | null;
      activeTasks: number;
      projectCount: number;
      role: string;
      apelido: string | null;
      dataAniversario: Date | null;
      dataInicioEmpresa: Date | null;
      statusMessage: string | null;
    }>();
    for (const m of members) {
      const u = m.user;
      if (!uniqueUsers.has(u.id)) {
        uniqueUsers.set(u.id, {
          id: u.id,
          name: u.name,
          email: u.email,
          activeTasks: 0,
          projectCount: 0,
          role: m.role,
          apelido: u.apelido,
          dataAniversario: u.dataAniversario,
          dataInicioEmpresa: u.dataInicioEmpresa,
          statusMessage: u.statusMessage,
        });
      }
      const rec = uniqueUsers.get(u.id)!;
      rec.projectCount++;
    }
    const taskCounts = await prisma.japTask.groupBy({
      by: ['responsavelId'],
      where: {
        projetoId: { in: projectIds },
        status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
      },
      _count: true,
    });
    for (const t of taskCounts) {
      const key = t.responsavelId ?? '';
      const rec = uniqueUsers.get(key);
      if (rec) rec.activeTasks = t._count;
    }
    const data = Array.from(uniqueUsers.values()).map((u) => ({
      ...u,
      especialidadePrincipal: u.role,
      especialidadesSecundarias: [] as string[],
    }));
    return res.json({ success: true, data });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/team');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, data: [] });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar time' });
  }
});

// GET /api/japstation/team/workload — dados de carga por período
router.get('/workload', async (req: AuthRequest, res: Response) => {
  try {
    const period = (req.query['period'] as string) || 'week';
    const currentUserId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (
          await prisma.japProjectMember.findMany({
            where: { userId: currentUserId },
            select: { projetoId: true },
          })
        ).map((m) => m.projetoId);
    const members = await prisma.japProjectMember.findMany({
      where: { projetoId: { in: projectIds } },
      include: { user: { select: { id: true, name: true } } },
    });
    const uniqueUsers = new Map<string, { userId: string; name: string }>();
    for (const m of members) {
      if (!uniqueUsers.has(m.userId)) {
        uniqueUsers.set(m.userId, { userId: m.userId, name: m.user.name ?? 'Membro' });
      }
    }
    const openStatuses = ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] as const;
    const tasks = await prisma.japTask.findMany({
      where: {
        projetoId: { in: projectIds },
        responsavelId: { in: Array.from(uniqueUsers.keys()) },
        status: { in: [...openStatuses] },
      },
      select: { responsavelId: true, prioridade: true, projetoId: true },
    });

    const tasksByUser = new Map<string, typeof tasks>();
    const projectsByUser = new Map<string, Set<string>>();
    const complexityByUser = new Map<string, number[]>();

    for (const t of tasks) {
      const uid = t.responsavelId ?? '';
      if (!tasksByUser.has(uid)) tasksByUser.set(uid, []);
      tasksByUser.get(uid)!.push(t);
      if (!projectsByUser.has(uid)) projectsByUser.set(uid, new Set());
      projectsByUser.get(uid)!.add(t.projetoId);
      let complexity = 3;
      if (t.prioridade === 'BAIXA') complexity = 1;
      else if (t.prioridade === 'MEDIA') complexity = 3;
      else if (t.prioridade === 'ALTA') complexity = 5;
      if (!complexityByUser.has(uid)) complexityByUser.set(uid, []);
      complexityByUser.get(uid)!.push(complexity);
    }

    const data = Array.from(uniqueUsers.values()).map((u) => {
      const totalTarefas = tasksByUser.get(u.userId)?.length ?? 0;
      const totalProjetos = projectsByUser.get(u.userId)?.size ?? 0;
      const complexities = complexityByUser.get(u.userId) ?? [];
      const complexidadeMedia = complexities.length > 0
        ? complexities.reduce((a, b) => a + b, 0) / complexities.length
        : 0;
      const tarefasScore = Math.min(100, (totalTarefas / 10) * 100);
      const projetosScore = Math.min(100, (totalProjetos / 5) * 100);
      const complexidadeScore = (complexidadeMedia / 5) * 100;
      const pct = Math.round((tarefasScore * 0.4) + (projetosScore * 0.3) + (complexidadeScore * 0.3));
      let status = 'DISPONIVEL';
      if (pct > 100) status = 'SOBRECARREGADO';
      else if (pct >= 70) status = 'PARCIALMENTE_OCUPADO';
      return { ...u, totalTarefas, totalProjetos, complexidadeMedia: Math.round(complexidadeMedia * 10) / 10, percentual: pct, status };
    });
    return res.json({ success: true, data, period });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/team/workload');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, data: [], period: (req.query['period'] as string) || 'week' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter carga' });
  }
});

type DirectoryUserRow = {
  id: string;
  name: string;
  email: string | null;
  activeTasks: number;
  projectCount: number;
  role: string;
  apelido: string | null;
  dataAniversario: Date | null;
  dataInicioEmpresa: Date | null;
  statusMessage: string | null;
};

// GET /api/japstation/team/directory — todos com acesso ao JapStation (PM / membros ao criar projeto)
// Diferente de GET /: só quem já está em jap_project_members; aqui = app_access japstation ativo + admin/head ativos.
router.get('/directory', async (_req: AuthRequest, res: Response) => {
  try {
    const map = new Map<string, DirectoryUserRow>();

    const fromAccess = await prisma.appAccess.findMany({
      where: {
        appName: 'japstation',
        hasAccess: true,
        user: { isActive: true },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            apelido: true,
            dataAniversario: true,
            dataInicioEmpresa: true,
            statusMessage: true,
          },
        },
      },
    });
    for (const a of fromAccess) {
      const u = a.user;
      if (!map.has(u.id)) {
        map.set(u.id, {
          id: u.id,
          name: u.name,
          email: u.email,
          activeTasks: 0,
          projectCount: 0,
          role: u.role ?? 'user',
          apelido: u.apelido,
          dataAniversario: u.dataAniversario,
          dataInicioEmpresa: u.dataInicioEmpresa,
          statusMessage: u.statusMessage,
        });
      }
    }

    const activeUsers = await prisma.user.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        apelido: true,
        dataAniversario: true,
        dataInicioEmpresa: true,
        statusMessage: true,
      },
    });
    for (const u of activeUsers) {
      if (!isJapStationElevatedRole(u.role)) continue;
      if (map.has(u.id)) continue;
      map.set(u.id, {
        id: u.id,
        name: u.name,
        email: u.email,
        activeTasks: 0,
        projectCount: 0,
        role: u.role ?? 'user',
        apelido: u.apelido,
        dataAniversario: u.dataAniversario,
        dataInicioEmpresa: u.dataInicioEmpresa,
        statusMessage: u.statusMessage,
      });
    }

    const data = Array.from(map.values())
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }))
      .map((u) => ({
        ...u,
        especialidadePrincipal: u.role,
        especialidadesSecundarias: [] as string[],
      }));

    return res.json({ success: true, data });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar diretório' });
  }
});

// GET /api/japstation/team/profile — perfil do próprio usuário autenticado
router.get('/profile', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        apelido: true,
        dataAniversario: true,
        dataInicioEmpresa: true,
        statusMessage: true,
      },
    });
    if (!user) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });
    return res.json({ success: true, data: user });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter perfil' });
  }
});

// PATCH /api/japstation/team/profile — atualiza perfil do próprio usuário
router.patch('/profile', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { apelido, dataAniversario, dataInicioEmpresa, statusMessage } = req.body;
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(apelido !== undefined && { apelido: apelido || null }),
        ...(dataAniversario !== undefined && { dataAniversario: dataAniversario ? new Date(dataAniversario) : null }),
        ...(dataInicioEmpresa !== undefined && { dataInicioEmpresa: dataInicioEmpresa ? new Date(dataInicioEmpresa) : null }),
        ...(statusMessage !== undefined && { statusMessage: statusMessage || null }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        apelido: true,
        dataAniversario: true,
        dataInicioEmpresa: true,
        statusMessage: true,
      },
    });
    return res.json({ success: true, data: updated });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar perfil' });
  }
});

// GET /api/japstation/team/access/candidates — usuários ativos ainda sem acesso JapStation (admin/head)
router.get('/access/candidates', requireJapStationAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        NOT: {
          appAccess: {
            some: { appName: 'japstation', hasAccess: true },
          },
        },
      },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: users });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar candidatos' });
  }
});

// GET /api/japstation/team/access — lista usuários com acesso ao JapStation (qualquer membro)
router.get('/access', async (_req: AuthRequest, res: Response) => {
  try {
    const accesses = await prisma.appAccess.findMany({
      where: { appName: 'japstation' },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    const data = accesses.map((a) => ({
      id: a.id,
      userId: a.userId,
      name: a.user.name,
      email: a.user.email,
      role: a.user.role,
      hasAccess: a.hasAccess,
      isActive: a.user.isActive,
      addedAt: a.createdAt.toISOString(),
    }));
    return res.json({ success: true, data });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar acessos' });
  }
});

// POST /api/japstation/team/access — concede acesso JapStation (admin/head); body: { userId } ou { email }; role opcional (ver japstationUserRoles)
router.post('/access', requireJapStationAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as { email?: string; userId?: string; role?: string };
    const { email, userId, role } = body;
    if (!email?.trim() && !userId?.trim()) {
      return res.status(400).json({ success: false, message: 'Informe userId ou e-mail' });
    }
    const user = userId?.trim()
      ? await prisma.user.findUnique({ where: { id: userId.trim() } })
      : await prisma.user.findUnique({ where: { email: email!.trim().toLowerCase() } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado. Cadastre o usuário na plataforma antes de liberar o JapStation.',
      });
    }
    const existing = await prisma.appAccess.findUnique({
      where: { userId_appName: { userId: user.id, appName: 'japstation' } },
    });
    if (existing?.hasAccess) {
      return res.status(409).json({
        success: false,
        message: 'Usuário já possui acesso ativo ao JapStation.',
      });
    }

    let nextRole = user.role;
    const isTargetAdmin = user.role?.toLowerCase() === 'admin';
    if (!isTargetAdmin && role !== undefined && role !== null && String(role).trim() !== '') {
      const r = String(role).toLowerCase().trim();
      if (!JAPSTATION_GRANTABLE_ROLE_SET.has(r)) {
        return res.status(400).json({
          success: false,
          message: 'Perfil inválido para concessão de acesso ao JapStation.',
        });
      }
      if (r === 'head' && req.user!.role?.toLowerCase() !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Apenas administradores podem definir perfil Head.',
        });
      }
      nextRole = r;
    }

    const [access, updatedUser] = await prisma.$transaction([
      prisma.appAccess.upsert({
        where: { userId_appName: { userId: user.id, appName: 'japstation' } },
        create: { userId: user.id, appName: 'japstation', hasAccess: true },
        update: { hasAccess: true },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { role: nextRole },
        select: { id: true, name: true, email: true, role: true, isActive: true },
      }),
    ]);

    return res.status(201).json({
      success: true,
      data: {
        id: access.id,
        userId: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        hasAccess: true,
        isActive: updatedUser.isActive,
        addedAt: access.createdAt.toISOString(),
      },
    });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao conceder acesso' });
  }
});

// PATCH /api/japstation/team/access/:userId — ativa/desativa acesso (admin)
router.patch('/access/:userId', requireJapStationAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { hasAccess } = req.body;
    if (hasAccess === undefined) return res.status(400).json({ success: false, message: 'Campo hasAccess obrigatório' });
    const access = await prisma.appAccess.update({
      where: { userId_appName: { userId: userId!, appName: 'japstation' } },
      data: { hasAccess: Boolean(hasAccess) },
    });
    return res.json({ success: true, data: { userId: access.userId, hasAccess: access.hasAccess } });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar acesso' });
  }
});

// DELETE /api/japstation/team/access/:userId — revoga acesso (admin)
router.delete('/access/:userId', requireJapStationAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    await prisma.appAccess.delete({
      where: { userId_appName: { userId: userId!, appName: 'japstation' } },
    });
    return res.json({ success: true, message: 'Acesso revogado com sucesso' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao revogar acesso' });
  }
});

// GET /api/japstation/team/:userId/profile — perfil + stats de outro membro
router.get('/:userId/profile', async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    if (!userId) return res.status(400).json({ success: false, message: 'userId obrigatório' });
    const currentUserId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        apelido: true,
        dataAniversario: true,
        dataInicioEmpresa: true,
        statusMessage: true,
      },
    });
    if (!user) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });

    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (await prisma.japProjectMember.findMany({ where: { userId: currentUserId }, select: { projetoId: true } })).map((m) => m.projetoId);

    const [tarefasConcluidas, tarefasAtrasadas, notasFeitas, projetos] = await Promise.all([
      prisma.japTask.count({
        where: { projetoId: { in: projectIds }, responsavelId: userId!, status: 'CONCLUIDA' },
      }),
      prisma.japTask.count({
        where: {
          projetoId: { in: projectIds },
          responsavelId: userId!,
          status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
          prazo: { lt: new Date() },
        },
      }),
      prisma.japNote.count({ where: { autorId: userId! } }),
      prisma.japProjectMember.findMany({
        where: { userId: userId!, projetoId: { in: projectIds } },
        include: { projeto: { select: { id: true, nome: true, status: true } } },
        distinct: ['projetoId'],
      }),
    ]);

    const stats = {
      tarefasConcluidas,
      tarefasAtrasadas,
      notasFeitas,
      projetos: projetos.map((p) => ({ id: p.projeto.id, nome: p.projeto.nome, status: p.projeto.status })),
    };

    return res.json({ success: true, data: { ...user, ...stats } });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter perfil do membro' });
  }
});

// GET /api/japstation/team/:userId/tasks — tarefas abertas do membro
router.get('/:userId/tasks', async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    if (!userId) return res.status(400).json({ success: false, message: 'userId obrigatório' });
    const currentUserId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (
          await prisma.japProjectMember.findMany({
            where: { userId: currentUserId },
            select: { projetoId: true },
          })
        ).map((m) => m.projetoId);
    const tasks = await prisma.japTask.findMany({
      where: {
        projetoId: { in: projectIds },
        responsavelId: userId,
        status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
      },
      include: {
        projeto: { select: { id: true, nome: true } },
        milestone: { select: { id: true, nome: true } },
      },
      orderBy: { prazo: 'asc' },
    });
    return res.json({ success: true, data: tasks });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/team/:userId/tasks');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, data: [] });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar tarefas' });
  }
});

export const japStationTeamRoutes = router;
