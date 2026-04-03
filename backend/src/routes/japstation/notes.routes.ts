import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
import { userCanAccessJapProject } from '../../utils/japstationProjectAccess';

const router = Router({ mergeParams: true }); // herda :projectId da rota pai

async function ensureNotesProjectAccess(req: AuthRequest, res: Response, projectId: string): Promise<boolean> {
  const exists = await prisma.japProject.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!exists) {
    res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    return false;
  }
  if (!(await userCanAccessJapProject(req.user!.id, req.user!.role, projectId))) {
    res.status(403).json({ success: false, message: 'Sem permissão para acessar este projeto.' });
    return false;
  }
  return true;
}

router.use(authenticateToken);
router.use(requireJapStationAccess);

const noteSelect = {
  id: true,
  titulo: true,
  conteudo: true,
  pinned: true,
  categoria: true,
  relevancia: true,
  criadoEm: true,
  atualizadoEm: true,
  autor: { select: { id: true, name: true, picture: true } },
};

// GET /api/japstation/projects/:projectId/notes
router.get('/', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  try {
    if (!(await ensureNotesProjectAccess(req, res, projectId))) return;
    const notes = await prisma.japNote.findMany({
      where: { projetoId: projectId },
      select: noteSelect,
      orderBy: [{ pinned: 'desc' }, { criadoEm: 'desc' }],
    });
    return res.json({ success: true, data: notes });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// POST /api/japstation/projects/:projectId/notes
router.post('/', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const { titulo, conteudo, categoria, relevancia, pinned } = req.body;
  if (!titulo?.trim()) return res.status(400).json({ success: false, message: 'Título obrigatório' });
  if (!conteudo?.trim()) return res.status(400).json({ success: false, message: 'Conteúdo obrigatório' });
  try {
    if (!(await ensureNotesProjectAccess(req, res, projectId))) return;
    const note = await prisma.japNote.create({
      data: {
        titulo: titulo.trim(),
        conteudo: conteudo.trim(),
        projetoId: projectId,
        autorId: req.user!.id,
        categoria: categoria || null,
        relevancia: ['ALTA', 'MEDIA', 'BAIXA'].includes(relevancia) ? relevancia : 'MEDIA',
        pinned: Boolean(pinned),
      },
      select: noteSelect,
    });
    return res.status(201).json({ success: true, data: note });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// PATCH /api/japstation/projects/:projectId/notes/:noteId
router.patch('/:noteId', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const noteId = req.params['noteId']!;
  const { titulo, conteudo, categoria, relevancia, pinned } = req.body;
  try {
    if (!(await ensureNotesProjectAccess(req, res, projectId))) return;
    const existing = await prisma.japNote.findFirst({
      where: { id: noteId, projetoId: projectId },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Nota não encontrada' });
    const data: Record<string, unknown> = {};
    if (titulo !== undefined) data['titulo'] = titulo.trim();
    if (conteudo !== undefined) data['conteudo'] = conteudo.trim();
    if (categoria !== undefined) data['categoria'] = categoria || null;
    if (relevancia !== undefined && ['ALTA', 'MEDIA', 'BAIXA'].includes(relevancia)) data['relevancia'] = relevancia;
    if (pinned !== undefined) data['pinned'] = Boolean(pinned);
    const note = await prisma.japNote.update({ where: { id: noteId }, data, select: noteSelect });
    return res.json({ success: true, data: note });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// DELETE /api/japstation/projects/:projectId/notes/:noteId
router.delete('/:noteId', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const noteId = req.params['noteId']!;
  try {
    if (!(await ensureNotesProjectAccess(req, res, projectId))) return;
    const existing = await prisma.japNote.findFirst({ where: { id: noteId, projetoId: projectId } });
    if (!existing) return res.status(404).json({ success: false, message: 'Nota não encontrada' });
    await prisma.japNote.delete({ where: { id: noteId } });
    return res.json({ success: true, message: 'Nota removida' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

export const japStationNotesRoutes = router;
