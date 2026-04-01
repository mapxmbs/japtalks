import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
import { isJapStationTableMissingError } from '../../utils/japstationDb';

const router = Router({ mergeParams: true });

router.use(authenticateToken);
router.use(requireJapStationAccess);

const fileSelect = {
  id: true,
  nome: true,
  tipo: true,
  tamanho: true,
  url: true,
  pastaId: true,
  criadoEm: true,
  atualizadoEm: true,
  autor: { select: { id: true, name: true } },
};

// GET /api/japstation/projects/:projectId/files
router.get('/', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  try {
    const files = await prisma.japFile.findMany({
      where: { projetoId: projectId },
      select: fileSelect,
      orderBy: [{ tipo: 'asc' }, { criadoEm: 'desc' }],
    });
    return res.json({ success: true, data: files });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      return res.json({ success: true, data: [] });
    }
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// POST /api/japstation/projects/:projectId/files
router.post('/', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const { nome, tipo, tamanho, url, pastaId } = req.body;
  if (!nome?.trim()) return res.status(400).json({ success: false, message: 'Nome obrigatorio' });
  if (!tipo?.trim()) return res.status(400).json({ success: false, message: 'Tipo obrigatorio' });

  if (pastaId) {
    const parent = await prisma.japFile.findFirst({
      where: { id: pastaId, projetoId: projectId, tipo: 'pasta' },
    });
    if (!parent) return res.status(400).json({ success: false, message: 'Pasta pai nao encontrada' });
  }

  try {
    const file = await prisma.japFile.create({
      data: {
        nome: nome.trim(),
        tipo,
        tamanho: tamanho || null,
        url: url || null,
        projetoId: projectId,
        pastaId: pastaId || null,
        autorId: req.user!.id,
      },
      select: fileSelect,
    });
    return res.status(201).json({ success: true, data: file });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// PATCH /api/japstation/projects/:projectId/files/:fileId
router.patch('/:fileId', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const fileId = req.params['fileId']!;
  const { nome, pastaId } = req.body;
  try {
    const existing = await prisma.japFile.findFirst({
      where: { id: fileId, projetoId: projectId },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Arquivo nao encontrado' });

    if (pastaId !== undefined && pastaId !== null) {
      if (pastaId === fileId) {
        return res.status(400).json({ success: false, message: 'Nao pode mover para dentro de si mesmo' });
      }
      const isDescendant = async (parentId: string, targetId: string): Promise<boolean> => {
        const children = await prisma.japFile.findMany({
          where: { pastaId: parentId, tipo: 'pasta' },
          select: { id: true },
        });
        for (const child of children) {
          if (child.id === targetId) return true;
          if (await isDescendant(child.id, targetId)) return true;
        }
        return false;
      };
      if (existing.tipo === 'pasta' && await isDescendant(fileId, pastaId)) {
        return res.status(400).json({ success: false, message: 'Nao pode mover pasta para dentro de subpasta' });
      }
    }

    const data: Record<string, unknown> = {};
    if (nome !== undefined) data['nome'] = nome.trim();
    if (pastaId !== undefined) data['pastaId'] = pastaId;

    const file = await prisma.japFile.update({
      where: { id: fileId },
      data,
      select: fileSelect,
    });
    return res.json({ success: true, data: file });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// DELETE /api/japstation/projects/:projectId/files/:fileId
router.delete('/:fileId', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const fileId = req.params['fileId']!;
  try {
    const existing = await prisma.japFile.findFirst({
      where: { id: fileId, projetoId: projectId },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Arquivo nao encontrado' });
    await prisma.japFile.delete({ where: { id: fileId } });
    return res.json({ success: true, message: 'Arquivo removido' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

export const japStationFilesRoutes = router;
