import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

/** Papéis reconhecidos no JapStation */
const JAP_ROLES = ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'ESTAGIARIO', 'SUPORTE', 'VISUALIZADOR', 'MEMBRO'] as const;

/** Chaves de permissão válidas */
const PERMISSION_KEYS = [
  'gerencia_plataforma',
  'configuracoes',
  'criar_projetos',
  'visualizar_tudo',
  'editar_projeto_designado',
  'excluir_itens',
  'somente_leitura',
] as const;

type JapRole = typeof JAP_ROLES[number];
type PermKey = typeof PERMISSION_KEYS[number];

/** Padrões caso a tabela esteja vazia */
const DEFAULTS: Record<JapRole, PermKey[]> = {
  HEAD: ['gerencia_plataforma', 'configuracoes', 'criar_projetos', 'visualizar_tudo', 'editar_projeto_designado', 'excluir_itens', 'somente_leitura'],
  DIRETORA: ['configuracoes', 'criar_projetos', 'visualizar_tudo', 'editar_projeto_designado', 'somente_leitura'],
  DESENVOLVEDOR: ['editar_projeto_designado', 'somente_leitura'],
  ESTAGIARIO: ['somente_leitura'],
  SUPORTE: ['visualizar_tudo', 'somente_leitura'],
  VISUALIZADOR: ['somente_leitura'],
  MEMBRO: ['editar_projeto_designado', 'somente_leitura'],
};

// GET /api/japstation/permissions — retorna matriz completa por papel
router.get('/', async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await prisma.japRolePermission.findMany();

    // Montar estrutura: { role: { permKey: boolean } }
    const matrix: Record<string, Record<string, boolean>> = {};

    for (const role of JAP_ROLES) {
      matrix[role] = {};
      for (const key of PERMISSION_KEYS) {
        matrix[role][key] = false;
      }
    }

    for (const row of rows) {
      const roleMatrix = matrix[row.role];
      if (roleMatrix) {
        roleMatrix[row.permissionKey] = row.enabled;
      }
    }

    // Garantir defaults se nenhuma linha existir
    const hasData = rows.length > 0;
    if (!hasData) {
      for (const role of JAP_ROLES) {
        const roleMatrix = matrix[role];
        if (roleMatrix) {
          for (const key of PERMISSION_KEYS) {
            roleMatrix[key] = DEFAULTS[role].includes(key as PermKey);
          }
        }
      }
    }

    return res.json({ success: true, data: matrix });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao carregar permissões' });
  }
});

// PUT /api/japstation/permissions/:role — salva todas as permissões de um papel (admin/HEAD)
router.put('/:role', async (req: AuthRequest, res: Response) => {
  try {
    const role = req.params['role']?.toUpperCase();
    if (!role || !JAP_ROLES.includes(role as JapRole)) {
      return res.status(400).json({ success: false, message: 'Papel inválido' });
    }

    // Somente admin ou usuário com gerencia_plataforma
    const currentUserId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    if (!isAdmin) {
      const access = await prisma.appAccess.findUnique({
        where: { userId_appName: { userId: currentUserId, appName: 'japstation' } },
      });
      const userRole = access?.japRole || 'MEMBRO';
      const headPerms = await prisma.japRolePermission.findMany({
        where: { role: userRole, enabled: true },
      });
      const canManage = headPerms.some((p) => p.permissionKey === 'gerencia_plataforma');
      if (!canManage) {
        return res.status(403).json({ success: false, message: 'Apenas administradores podem alterar permissões' });
      }
    }

    const permissions: Record<string, boolean> = req.body.permissions || {};

    // Upsert cada chave de permissão
    const ops = PERMISSION_KEYS.map((key) =>
      prisma.japRolePermission.upsert({
        where: { role_permissionKey: { role, permissionKey: key } },
        create: { role, permissionKey: key, enabled: Boolean(permissions[key]) },
        update: { enabled: Boolean(permissions[key]) },
      })
    );
    await Promise.all(ops);

    return res.json({ success: true, message: `Permissões do papel ${role} salvas com sucesso` });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao salvar permissões' });
  }
});

// GET /api/japstation/permissions/me — permissões do usuário autenticado
router.get('/me', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    if (isAdmin) {
      // admin tem tudo
      const all: Record<string, boolean> = {};
      for (const key of PERMISSION_KEYS) all[key] = true;
      return res.json({ success: true, data: { role: 'HEAD', permissions: all } });
    }

    const access = await prisma.appAccess.findUnique({
      where: { userId_appName: { userId, appName: 'japstation' } },
    });
    const japRole = access?.japRole || 'MEMBRO';

    const rows = await prisma.japRolePermission.findMany({
      where: { role: japRole },
    });

    const permissions: Record<string, boolean> = {};
    for (const key of PERMISSION_KEYS) {
      const row = rows.find((r) => r.permissionKey === key);
      permissions[key] = row ? row.enabled : DEFAULTS[japRole as JapRole]?.includes(key as PermKey) ?? false;
    }

    return res.json({ success: true, data: { role: japRole, permissions } });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter permissões' });
  }
});

export const japStationPermissionsRoutes = router;
