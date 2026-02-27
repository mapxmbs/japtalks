import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { requireJapReceiveAccess } from '../middleware/modulePermission';
import { ModulePermissionService } from '../services/modulePermissionService';
import { getGoToService } from '../services/japreceive/gotoService';
import { INTERACAO_CANAL, INTERACAO_ORIGEM, REGUA_ETAPAS } from '../services/japreceive/reguaConstants';
import { listTitulosForN8n } from '../services/japreceive/teste/titulosForN8n';

/**
 * Rotas do módulo JAPReceive (Cobrança).
 * Inclui régua de cobrança, ações GoTo (call, send-message) e integrações.
 */
const router = Router();
void [prisma, ModulePermissionService];

router.use(authenticateToken);
router.use(requireJapReceiveAccess);

// GET /api/japreceive/health — health check do módulo (útil para integrações e monitoramento)
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    module: 'japreceive',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    // Futuro: status de integrações (ex.: apiExterna: 'connected')
    integrations: {},
  });
});

// GET /api/japreceive/config — configuração do módulo (feature flags, integrações régua)
router.get('/config', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      features: {
        dashboard: true,
        cobranca: true,
        metas: true,
        relatorios: true,
        regua: true,
      },
      integrations: {
        sispro: { enabled: !!process.env['SISPRO_BASE_URL'] || !!process.env['JAPRECEIVE_SISPRO_BASE_URL'] },
        marketingCloud: { enabled: !!process.env['MARKETING_CLOUD_CLIENT_ID'] },
        goto: { enabled: !!process.env['GOTO_CLIENT_ID'] },
      },
    },
  });
});

// GET /api/japreceive/regua/etapas — configuração das 17 etapas (para frontend)
router.get('/regua/etapas', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: REGUA_ETAPAS.map((e) => ({
      code: e.code,
      diaOffset: e.diaOffset,
      tipo: e.tipo,
      nome: e.nome,
      objetivo: e.objetivo,
    })),
  });
});

// GET /api/japreceive/regua/tarefas — tarefas do cobrador (usuário logado)
router.get('/regua/tarefas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const tarefas = await prisma.japReceiveTarefaCobrador.findMany({
      where: { responsavelId: userId, status: 'PENDENTE' },
      include: {
        titulo: {
          include: {
            cliente: { include: { contatos: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({
      success: true,
      data: tarefas.map((t) => ({
        id: t.id,
        tituloId: t.tituloId,
        etapaCode: t.etapaCode,
        status: t.status,
        observacao: t.observacao,
        createdAt: t.createdAt,
        titulo: t.titulo
          ? {
              valor: Number(t.titulo.valor),
              vencimento: t.titulo.vencimento,
              cliente: t.titulo.cliente
                ? { nome: t.titulo.cliente.nome, contato: t.titulo.cliente.contatos?.[0] }
                : null,
            }
          : null,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar tarefas' });
  }
});

// GET /api/japreceive/teste/titulos — títulos para N8N (dados reais da base local)
router.get('/teste/titulos', async (req: Request, res: Response) => {
  try {
    const limitRaw = req.query['limit'] != null ? Number(req.query['limit']) : undefined;
    const statusRaw = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
    const diasMinRaw = req.query['diasMin'] != null ? Number(req.query['diasMin']) : undefined;
    const diasMaxRaw = req.query['diasMax'] != null ? Number(req.query['diasMax']) : undefined;
    const limit = limitRaw != null && !Number.isNaN(limitRaw) ? limitRaw : 100;
    const filters: Parameters<typeof listTitulosForN8n>[1] = { limit };
    if (statusRaw) filters.status = statusRaw;
    if (diasMinRaw != null && !Number.isNaN(diasMinRaw)) filters.diasMin = diasMinRaw;
    if (diasMaxRaw != null && !Number.isNaN(diasMaxRaw)) filters.diasMax = diasMaxRaw;
    const { items, total } = await listTitulosForN8n(prisma, filters);
    res.json({ success: true, data: items, total });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar títulos para teste' });
  }
});

// GET /api/japreceive/cobradores — lista de cobradores (para admin escolher qual usuário ver)
// Só quem tem canAccessJapReceiveAdmin (ou é admin global) pode listar.
router.get('/cobradores', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    const isAdmin = authReq.user?.role === 'admin';
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japfinance');
    const canAccessAdmin = isAdmin || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessAdmin) {
      res.status(403).json({ success: false, message: 'Sem permissão para listar cobradores' });
      return;
    }
    const rows = await prisma.modulePermission.findMany({
      where: {
        moduleName: 'japfinance',
        canAccessJapReceive: true,
        user: { isActive: true },
      },
      select: {
        userId: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
    const cobradores = rows.map((r) => ({
      id: r.user.id,
      name: r.user.name,
      email: r.user.email,
    }));
    res.json({ success: true, data: cobradores });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar cobradores' });
  }
});

// POST /api/japreceive/actions/call — click-to-call (GoTo)
router.post('/actions/call', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { tituloId } = req.body as { tituloId?: string };
    if (!tituloId) {
      res.status(400).json({ success: false, message: 'tituloId obrigatório' });
      return;
    }
    const titulo = await prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: { cliente: { include: { contatos: true } } },
    });
    if (!titulo) {
      res.status(404).json({ success: false, message: 'Título não encontrado' });
      return;
    }
    const telefone = titulo.cliente?.contatos?.[0]?.telefone ?? titulo.cliente?.contatos?.[0]?.whatsapp;
    if (!telefone) {
      res.status(400).json({ success: false, message: 'Cliente sem telefone cadastrado' });
      return;
    }
    const goto = getGoToService();
    const result = await goto.initiateCall({ userId, tituloId, telefoneDestino: telefone });
    if (result.success && result.callId) {
      await prisma.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: INTERACAO_CANAL.LIGACAO,
          origem: INTERACAO_ORIGEM.MANUAL,
          providerId: result.callId,
          status: 'INICIADA',
        },
      });
    }
    if (!result.success) {
      res.status(502).json({ success: false, message: result.error ?? 'Falha ao iniciar chamada' });
      return;
    }
    res.json({ success: true, data: { callId: result.callId } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao iniciar chamada' });
  }
});

// POST /api/japreceive/actions/send-message — envio manual (GoTo)
router.post('/actions/send-message', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { tituloId, canal, texto } = req.body as { tituloId?: string; canal?: 'WHATSAPP' | 'SMS'; texto?: string };
    if (!tituloId) {
      res.status(400).json({ success: false, message: 'tituloId obrigatório' });
      return;
    }
    const titulo = await prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: { cliente: { include: { contatos: true } } },
    });
    if (!titulo) {
      res.status(404).json({ success: false, message: 'Título não encontrado' });
      return;
    }
    const contato = titulo.cliente?.contatos?.[0];
    const destinatario = canal === 'WHATSAPP' ? (contato?.whatsapp ?? contato?.telefone) : (contato?.telefone ?? contato?.whatsapp);
    if (!destinatario) {
      res.status(400).json({ success: false, message: 'Cliente sem contato para envio' });
      return;
    }
    const goto = getGoToService();
    const result = await goto.sendMessage({
      userId,
      tituloId,
      canal: canal ?? 'WHATSAPP',
      destinatario,
      ...(typeof texto === 'string' ? { texto } : {}),
    });
    if (result.success && result.messageId) {
      await prisma.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: canal === 'SMS' ? INTERACAO_CANAL.SMS : INTERACAO_CANAL.WHATSAPP,
          origem: INTERACAO_ORIGEM.MANUAL,
          providerId: result.messageId,
          status: 'ENVIADA',
        },
      });
    }
    if (!result.success) {
      res.status(502).json({ success: false, message: result.error ?? 'Falha ao enviar mensagem' });
      return;
    }
    res.json({ success: true, data: { messageId: result.messageId } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao enviar mensagem' });
  }
});

export default router;
