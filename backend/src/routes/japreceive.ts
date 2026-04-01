import { Router, Request, Response } from 'express';
import multer from 'multer';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { requireJapReceiveAccess } from '../middleware/modulePermission';
import { ModulePermissionService } from '../services/modulePermissionService';
import {
  digitsOnly,
  filterGoToHistoryByLineId,
  getGoToLineIdForJapUser,
  getGoToService,
  tituloDigitsMatchRemote,
} from '../services/japreceive/gotoService';
import { listGoToCallsFromDb } from '../services/japreceive/gotoDbService';
import { runGoToDiagnostics } from '../services/japreceive/gotoDiagnosticsService';
import { INTERACAO_CANAL, INTERACAO_ORIGEM, REGUA_ETAPAS } from '../services/japreceive/reguaConstants';
import { calcularDiasRelativos } from '../services/japreceive/reguaEngineService';
import { listTitulosForN8n } from '../services/japreceive/teste/titulosForN8n';
import { consumeOAuthState, createOAuthState, exchangeCodeForTokens } from '../services/japreceive/gotoAuthService';
import { calcularStatusTitulo } from '../services/japreceive/tituloStatusUtils';
import { SisproIngestionService } from '../services/japreceive/sisproIngestionService';
import {
  fetchSoluteList,
  getSoluteClientsMeta,
  isSoluteConfigured,
  type SoluteClientKey,
} from '../services/japreceive/soluteService';
import {
  getResumoCobradores,
  getDetalheCobrador,
  isJapReceiveCobradorTarget,
  upsertCobradorMeta,
} from '../services/japreceive/cobradorResumoService';
import { runReguaCarteiraSemanal } from '../services/japreceive/reguaJobs';
import {
  createConciliacaoFromFiles,
  createRegraAutoClassificacao,
  finalizarConciliacao,
  getContasMapeamento,
  getConciliacao,
  getRegrasAutoClassificacao,
  listHistorico,
  listLancamentos,
  marcarLancamentos,
  suggestCrossBanco,
} from '../services/japreceive/conciliacaoMemoryService';
import { z } from 'zod';
import { metricsCache, withCache, invalidateCache } from '../utils/cache';

/**
 * Rotas do módulo JAPReceive (Cobrança).
 * Inclui régua de cobrança, ações GoTo (call, send-message) e integrações.
 */
const router = Router();
const conciliacaoUpload = multer({ storage: multer.memoryStorage() });
const SOLUTI_CUTOFF = new Date('2025-12-31T23:59:59.999Z');
let perfilSchemaReadyCache: { value: boolean; expiresAt: number } | null = null;
const PERFIL_SCHEMA_CACHE_TTL_MS = 60_000; // 1 minuto — re-verifica após migration

async function isPerfilSchemaReady(): Promise<boolean> {
  if (perfilSchemaReadyCache !== null && perfilSchemaReadyCache.expiresAt > Date.now()) {
    return perfilSchemaReadyCache.value;
  }
  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ perfil: string | null; perfil_usuario: string | null }>>(
      "SELECT to_regclass('public.jap_receive_cobrador_perfil')::text AS perfil, to_regclass('public.jap_receive_cobrador_perfil_usuario')::text AS perfil_usuario"
    );
    const first = rows[0];
    const ready = Boolean(first?.perfil && first?.perfil_usuario);
    // Se true, cacheia por mais tempo (schema dificilmente volta atrás)
    const ttl = ready ? 10 * 60_000 : PERFIL_SCHEMA_CACHE_TTL_MS;
    perfilSchemaReadyCache = { value: ready, expiresAt: Date.now() + ttl };
    return ready;
  } catch {
    perfilSchemaReadyCache = { value: false, expiresAt: Date.now() + PERFIL_SCHEMA_CACHE_TTL_MS };
    return false;
  }
}

// ========================
// GoTo Connect - OAuth helper (rotas públicas — antes do auth middleware)
// ========================

router.get('/goto/authorize', async (_req: Request, res: Response) => {
  try {
  const clientId = process.env['GOTO_CLIENT_ID'];
  const redirectUri = process.env['GOTO_REDIRECT_URI'];
  if (!clientId) {
    res.status(503).json({ success: false, message: 'GOTO_CLIENT_ID não configurado' });
    return;
  }
  const callback = encodeURIComponent(
    redirectUri || `${process.env['BACKEND_URL'] ?? 'http://localhost:3001'}/api/japreceive/goto/callback`,
  );
  // Ligação + Call Events Report. Guias GoTo: cr.v1.read + call-events.v1.notifications.manage;
  // a API Call Events (guia 15) também cita call-events.v1.events.read — incluído por padrão para reduzir 403 em report-summaries.
  const rawScope =
              process.env['GOTO_SCOPE'] ||
              'calls.v2.initiate calls.v2.read cr.v1.read call-events.v1.notifications.manage call-events.v1.events.read identity:scim.me';
  const scope = encodeURIComponent(rawScope);
  const state = await createOAuthState();
  const authorizeUrl = `https://authentication.logmeininc.com/oauth/authorize?response_type=code&client_id=${clientId}&redirect_uri=${callback}&scope=${scope}&state=${encodeURIComponent(state)}`;
  res.redirect(authorizeUrl);
  } catch {
    res.status(500).json({ success: false, message: 'Erro ao iniciar autorização GoTo' });
  }
});

router.get('/goto/callback', async (req: Request, res: Response) => {
  try {
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    if (!code) {
      res.status(400).send('Missing code in callback URL');
      return;
    }
    if (!state || !(await consumeOAuthState(state))) {
      res.status(400).send('Invalid OAuth state');
      return;
    }
    await exchangeCodeForTokens(code);
    res.send('GoTo autorizado com sucesso. Você pode fechar esta aba.');
  } catch (e: any) {
    res.status(500).send('Erro ao processar callback do GoTo');
  }
});

router.use(authenticateToken);
router.use(requireJapReceiveAccess);

/** Admin do módulo JAPReceive (role admin ou canAccessJapReceiveAdmin). */
async function ensureJapReceiveAdmin(req: Request, res: Response): Promise<boolean> {
  const authReq = req as { user?: { id: string; role?: string } };
  const userId = authReq.user?.id ?? '';
  const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
  if (authReq.user?.role !== 'admin' && !permission?.canAccessJapReceiveAdmin) {
    res.status(403).json({ success: false, message: 'Acesso negado' });
    return false;
  }
  return true;
}

function parseSoluteClientKeyFromReq(req: Request): SoluteClientKey | null {
  const raw = req.query['client'];
  const s =
    typeof raw === 'string'
      ? raw.trim().toLowerCase()
      : Array.isArray(raw) && typeof raw[0] === 'string'
        ? String(raw[0]).trim().toLowerCase()
        : '';
  if (s === '' || s === 'japura') return 'japura';
  if (s === 'msm') return 'msm';
  return null;
}

function parseSolutePageLimit(req: Request): { page: number; limit: number } {
  const pageRaw = req.query['page'];
  const limitRaw = req.query['limit'];
  const pageStr = typeof pageRaw === 'string' ? pageRaw : Array.isArray(pageRaw) ? String(pageRaw[0]) : '0';
  const limitStr = typeof limitRaw === 'string' ? limitRaw : Array.isArray(limitRaw) ? String(limitRaw[0]) : '50';
  const page = Math.max(0, Number.parseInt(pageStr, 10) || 0);
  const limit = Math.min(500, Math.max(1, Number.parseInt(limitStr, 10) || 50));
  return { page, limit };
}

/**
 * Telefone para ligação: contatos do cliente (mais recentes primeiro) ou telefone denormalizado no título (ex.: SISPRO).
 */
function looksLikeDialablePhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10;
}

function resolveTelefoneParaTitulo(titulo: {
  telefone?: string | null;
  cliente?: {
    contatos?: Array<{ telefone?: string | null; whatsapp?: string | null }> | null;
  } | null;
}): string | undefined {
  const norm = (s: string | null | undefined): string => {
    const t = (s ?? '').trim();
    return t.length > 0 ? t : '';
  };
  const contatos = titulo.cliente?.contatos ?? [];
  for (const c of contatos) {
    const tel = norm(c.telefone) || norm(c.whatsapp);
    if (tel && looksLikeDialablePhone(tel)) return tel;
  }
  const titleTel = norm(titulo.telefone);
  if (titleTel && looksLikeDialablePhone(titleTel)) return titleTel;
  return undefined;
}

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
        solute: { enabled: isSoluteConfigured() },
        sispro: { enabled: !!process.env['SISPRO_BASE_URL'] || !!process.env['JAPRECEIVE_SISPRO_BASE_URL'] },
        resend: { enabled: !!process.env['RESEND_API_KEY'] },
        goto: { enabled: !!process.env['GOTO_CLIENT_ID'] },
      },
      regua: {
        fase1EmailOnly: process.env['JAPRECEIVE_FASE1_EMAIL_ONLY'] === 'true',
      },
    },
  });
});

// ========================
// Solute / CobCloud (assessoria — só admin JAPReceive)
// ========================

router.get('/admin/solute/clients', async (req: Request, res: Response) => {
  try {
    if (!(await ensureJapReceiveAdmin(req, res))) return;
    if (!isSoluteConfigured()) {
      res.status(503).json({ success: false, message: 'Integração Solute não configurada no servidor.' });
      return;
    }
    res.json({ success: true, data: getSoluteClientsMeta() });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar clientes Solute' });
  }
});

router.get('/admin/solute/titulos', async (req: Request, res: Response) => {
  try {
    if (!(await ensureJapReceiveAdmin(req, res))) return;
    if (!isSoluteConfigured()) {
      res.status(503).json({ success: false, message: 'Integração Solute não configurada no servidor.' });
      return;
    }
    const clientParam = parseSoluteClientKeyFromReq(req);
    if (clientParam == null) {
      res.status(400).json({ success: false, message: 'Parâmetro client inválido (use japura ou msm).' });
      return;
    }
    const allowed = new Set(getSoluteClientsMeta().map((c) => c.key));
    if (!allowed.has(clientParam)) {
      res.status(400).json({ success: false, message: `Cliente Solute não configurado: ${clientParam}` });
      return;
    }
    const { page, limit } = parseSolutePageLimit(req);
    const data = await fetchSoluteList<unknown>('/cli/titulos/listar', clientParam, page, limit);
    res.json({ success: true, data: { ...data, client: clientParam } });
  } catch (e: any) {
    res.status(502).json({ success: false, message: e?.message || 'Erro ao consultar títulos Solute' });
  }
});

router.get('/admin/solute/devedores', async (req: Request, res: Response) => {
  try {
    if (!(await ensureJapReceiveAdmin(req, res))) return;
    if (!isSoluteConfigured()) {
      res.status(503).json({ success: false, message: 'Integração Solute não configurada no servidor.' });
      return;
    }
    const clientParam = parseSoluteClientKeyFromReq(req);
    if (clientParam == null) {
      res.status(400).json({ success: false, message: 'Parâmetro client inválido (use japura ou msm).' });
      return;
    }
    const allowed = new Set(getSoluteClientsMeta().map((c) => c.key));
    if (!allowed.has(clientParam)) {
      res.status(400).json({ success: false, message: `Cliente Solute não configurado: ${clientParam}` });
      return;
    }
    const { page, limit } = parseSolutePageLimit(req);
    const data = await fetchSoluteList<unknown>('/cli/devedores/listar', clientParam, page, limit);
    res.json({ success: true, data: { ...data, client: clientParam } });
  } catch (e: any) {
    res.status(502).json({ success: false, message: e?.message || 'Erro ao consultar devedores Solute' });
  }
});

router.get('/admin/solute/ocorrencias', async (req: Request, res: Response) => {
  try {
    if (!(await ensureJapReceiveAdmin(req, res))) return;
    if (!isSoluteConfigured()) {
      res.status(503).json({ success: false, message: 'Integração Solute não configurada no servidor.' });
      return;
    }
    const clientParam = parseSoluteClientKeyFromReq(req);
    if (clientParam == null) {
      res.status(400).json({ success: false, message: 'Parâmetro client inválido (use japura ou msm).' });
      return;
    }
    const allowed = new Set(getSoluteClientsMeta().map((c) => c.key));
    if (!allowed.has(clientParam)) {
      res.status(400).json({ success: false, message: `Cliente Solute não configurado: ${clientParam}` });
      return;
    }
    const { page, limit } = parseSolutePageLimit(req);
    const data = await fetchSoluteList<unknown>('/cli/ocorrencias/listar', clientParam, page, limit);
    res.json({ success: true, data: { ...data, client: clientParam } });
  } catch (e: any) {
    res.status(502).json({ success: false, message: e?.message || 'Erro ao consultar ocorrências Solute' });
  }
});

router.get('/admin/solute/devolucoes', async (req: Request, res: Response) => {
  try {
    if (!(await ensureJapReceiveAdmin(req, res))) return;
    if (!isSoluteConfigured()) {
      res.status(503).json({ success: false, message: 'Integração Solute não configurada no servidor.' });
      return;
    }
    const clientParam = parseSoluteClientKeyFromReq(req);
    if (clientParam == null) {
      res.status(400).json({ success: false, message: 'Parâmetro client inválido (use japura ou msm).' });
      return;
    }
    const allowed = new Set(getSoluteClientsMeta().map((c) => c.key));
    if (!allowed.has(clientParam)) {
      res.status(400).json({ success: false, message: `Cliente Solute não configurado: ${clientParam}` });
      return;
    }
    const { page, limit } = parseSolutePageLimit(req);
    const data = await fetchSoluteList<unknown>('/cli/devolucoes/listar', clientParam, page, limit);
    res.json({ success: true, data: { ...data, client: clientParam } });
  } catch (e: any) {
    res.status(502).json({ success: false, message: e?.message || 'Erro ao consultar devoluções Solute' });
  }
});

// ========================
// GoTo — histórico bruto (telefonia; a GoTo não conhece titulo do JAP)
// ========================

/** Diagnóstico: token × Users API × Call Events Report (403 costuma ser super admin / accountKey / escopo). */
router.get('/admin/goto/diagnostico', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role?: string } };
    const userId = authReq.user?.id ?? '';
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    if (authReq.user?.role !== 'admin' && !permission?.canAccessJapReceiveAdmin) {
      res.status(403).json({ success: false, message: 'Acesso negado' });
      return;
    }
    const data = await runGoToDiagnostics();
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      message: e?.message || 'Erro no diagnóstico GoTo',
    });
  }
});

/**
 * Lista ligações direto da integração GoTo (calls/v2 ou Call Events Report).
 * A plataforma GoTo só expõe metadados de **telefonia** (número, linha, horário, direção) —
 * o campo `titulo` do JAP só aparece se a ligação foi iniciada pela API do JAP com `custom.japReceive`
 * ou se o backend cruza **número do relatório** com `titulo.telefone` em `/historicos`.
 */
router.get('/admin/goto/call-events', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role?: string } };
    const userId = authReq.user?.id ?? '';
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    if (authReq.user?.role !== 'admin' && !permission?.canAccessJapReceiveAdmin) {
      res.status(403).json({ success: false, message: 'Acesso negado' });
      return;
    }
    const limitRaw = req.query['limit'];
    const parsed =
      typeof limitRaw === 'string' ? Number.parseInt(limitRaw, 10) : Number.NaN;
    const limit = Number.isFinite(parsed) ? Math.min(500, Math.max(1, parsed)) : 200;
    const qCobrador = typeof req.query['cobradorId'] === 'string' ? req.query['cobradorId'].trim() : '';
    const isUuid = (v: string) =>
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(v);
    if (qCobrador && !isUuid(qCobrador)) {
      res.status(400).json({ success: false, message: 'cobradorId inválido (UUID do User JAP)' });
      return;
    }
    const goto = getGoToService();
    const fetchCap = qCobrador ? Math.min(1000, limit * 5) : limit;
    const all = await goto.listCallHistory(fetchCap);
    let data = all;
    let filterLineId: string | undefined;
    if (qCobrador) {
      filterLineId = getGoToLineIdForJapUser(qCobrador);
      if (!filterLineId) {
        res.status(400).json({
          success: false,
          message:
            'Este cobrador não tem lineId GoTo no mapa (goto-line-map.json ou GOTO_LINE_BY_USER_JSON). Sem isso não dá filtrar por usuário.',
        });
        return;
      }
      data = filterGoToHistoryByLineId(all, filterLineId, limit);
    }
    res.json({
      success: true,
      data,
      meta: {
        source: 'goto_api',
        ...(qCobrador ? { cobradorId: qCobrador, lineId: filterLineId } : {}),
        fieldsHint:
          'peerLabel (De:/Para:), directionLabel (Entrada/Saída), startedAt, endedAt, durationSeconds, durationHms, extensionNumber, qualityScore/qualityLabel (relatório detalhado), lineId, remoteDigits',
      },
    });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      message: e?.message || 'Erro ao listar eventos de chamada GoTo',
    });
  }
});

/**
 * Histórico de ligações GoTo só da linha do usuário logado (espelho do "Histórico e integridade" por ramal).
 * Requer mapa JAP userId → lineId GoTo.
 */
router.get('/me/goto-historico', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const uid = authReq.user?.id;
    if (!uid) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const lineId = getGoToLineIdForJapUser(uid);
    if (!lineId) {
      res.status(400).json({
        success: false,
        message:
          'Sem linha GoTo para seu usuário. Configure goto-line-map.json ou GOTO_LINE_BY_USER_JSON (User.id → lines[].id).',
      });
      return;
    }
    const limitRaw = req.query['limit'];
    const parsed =
      typeof limitRaw === 'string' ? Number.parseInt(limitRaw, 10) : Number.NaN;
    const limit = Number.isFinite(parsed) ? Math.min(200, Math.max(1, parsed)) : 100;
    const data = await listGoToCallsFromDb({
      lineId,
      limit: Math.min(1000, limit * 5),
    });
    res.json({
      success: true,
      data,
      meta: { lineId, userId: uid },
    });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      message: e?.message || 'Erro ao listar histórico GoTo do usuário',
    });
  }
});

// ========================
// Jobs manuais (admin)
// ========================

// GET /api/japreceive/admin/jobs/carteira-semanal/diagnostico — mostra o que o job faria (sem criar nada)
router.get('/admin/jobs/carteira-semanal/diagnostico', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const permission = await ModulePermissionService.getUserModulePermissions(authReq.user?.id ?? '', 'japreceive');
    if (authReq.user?.role !== 'admin' && !permission?.canAccessJapReceiveAdmin) {
      res.status(403).json({ success: false, message: 'Acesso negado' });
      return;
    }

    const hoje = new Date();
    const dia = hoje.getDay();
    const diasAteSegundaAtual = dia === 0 ? 6 : dia - 1;
    const segundaAtual = new Date(hoje);
    segundaAtual.setDate(hoje.getDate() - diasAteSegundaAtual);
    segundaAtual.setHours(0, 0, 0, 0);
    const domingo = new Date(segundaAtual);
    domingo.setDate(segundaAtual.getDate() - 1);
    domingo.setHours(23, 59, 59, 999);
    const segunda = new Date(domingo);
    segunda.setDate(domingo.getDate() - 6);
    segunda.setHours(0, 0, 0, 0);

    const CORTE = new Date('2025-12-31T23:59:59.999Z');

    const titulos = await prisma.japReceiveTitulo.findMany({
      where: {
        vencimento: { gte: segunda, lte: domingo, gt: CORTE },
        dataLiquidacao: null,
        saldo: { gt: 0 },
      },
      select: {
        id: true,
        vencimento: true,
        valor: true,
        saldo: true,
        tipoDocumento: true,
        situacaoCobranca: true,
        cliente: { select: { nome: true, doc: true } },
      },
    });

    const perfis = await prisma.japReceiveCobradorPerfil.findMany({
      where: { ativo: true },
      select: { codigo: true, usuarios: { where: { ativo: true }, select: { userId: true } } },
    });
    const perfilMap = Object.fromEntries(perfis.map((p) => [p.codigo, p.usuarios.map((u) => u.userId)]));

    const resultado = await Promise.all(titulos.map(async (t) => {
      const jaAtivo = await prisma.japReceiveTituloAtribuicao.findFirst({
        where: { tituloId: t.id, statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
        select: { id: true, cobradorId: true },
      });
      return {
        tituloId: t.id,
        vencimento: t.vencimento,
        valor: Number(t.valor),
        cliente: t.cliente?.nome,
        tipoDocumento: t.tipoDocumento,
        situacaoCobranca: t.situacaoCobranca,
        jaAtribuido: !!jaAtivo,
        atribuidoPara: jaAtivo?.cobradorId ?? null,
      };
    }));

    res.json({
      success: true,
      janela: { de: segunda.toISOString().slice(0, 10), ate: domingo.toISOString().slice(0, 10) },
      totalTitulos: titulos.length,
      perfisConfigurados: perfilMap,
      titulos: resultado,
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro no diagnóstico' });
  }
});

// POST /api/japreceive/admin/jobs/carteira-semanal — dispara manualmente a distribuição semanal de títulos
router.post('/admin/jobs/carteira-semanal', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const permission = await ModulePermissionService.getUserModulePermissions(authReq.user?.id ?? '', 'japreceive');
    if (authReq.user?.role !== 'admin' && !permission?.canAccessJapReceiveAdmin) {
      res.status(403).json({ success: false, message: 'Acesso negado' });
      return;
    }
    const waitQuery = typeof req.query['wait'] === 'string' ? req.query['wait'] : undefined;
    const waitBody = req.body?.wait;
    const shouldWait = waitQuery === '1' || waitQuery === 'true' || waitBody === true;

    if (!shouldWait) {
      // Produção: responde rápido para evitar timeout de cliente/proxy.
      runReguaCarteiraSemanal()
        .then((summary) => {
          void summary;
        })
        .catch(() => {});
      res.json({
        success: true,
        message: 'Job carteira semanal disparado em background.',
        hint: 'Use ?wait=true para aguardar conclusão e receber resumo.',
      });
      return;
    }

    // Teste: execução síncrona retornando resumo completo.
    const summary = await runReguaCarteiraSemanal();
    res.json({
      success: true,
      message: 'Job carteira semanal executado com sucesso.',
      data: summary,
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao disparar job' });
  }
});

// ========================
// Resend — teste de disparo manual (admin)
// ========================

router.post('/admin/email/test-send', async (req: Request, res: Response) => {
  try {
    if (!(await ensureJapReceiveAdmin(req, res))) return;
    const { to, etapaCode, variaveis } = req.body as {
      to?: string;
      etapaCode?: string;
      variaveis?: Record<string, string>;
    };
    if (!to || !etapaCode) {
      res.status(400).json({ success: false, message: 'Campos obrigatórios: to, etapaCode' });
      return;
    }
    const { getMarketingCloudDispatch } = await import('../services/japreceive/marketingCloudDispatchService');
    const dispatch = getMarketingCloudDispatch();
    const result = await dispatch.sendEmail({
      tituloId: 'test-' + Date.now(),
      etapaCode,
      idempotencyKey: `test|${etapaCode}|${Date.now()}`,
      canal: 'EMAIL',
      destinatario: to,
      variaveis: variaveis ?? {
        nome: 'Cliente Teste',
        valor: 'R$ 1.500,00',
        vencimento: new Date().toLocaleDateString('pt-BR'),
        diasAtraso: '0',
        numeroTitulo: 'TST-001',
        nomeEmpresa: 'Empresa Teste',
        linkPagamento: '',
      },
    });
    res.json({ success: result.success, data: result });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro no envio de teste' });
  }
});

// ========================
// Integração SISPRO via n8n
// ========================

const sisproTituloSchema = z.object({
  externalId: z.string(),
  numeroTitulo: z.string(),
  numeroDocumento: z.string().optional(), // alias/override para exibição; se omitido usa numeroTitulo
  parcela: z.string().optional(),
  filial: z.string().optional(),
  estabelecimento: z.string().optional(),
  nomeEmpresa: z.string().optional(), // nome da empresa (ex.: Supabase nome_empresa)
  tipoDocumento: z.string().optional(), // ex: DUP, NF, BOLETO
  valor: z.number(),
  saldo: z.number().optional(),
  dataVencimento: z.string(),
  statusFinanceiro: z.string(),
  diasAtraso: z.number().optional(),
  cliente: z.object({
    externalId: z.string().optional(),
    nome: z.string(),
    cpfCnpj: z.string().optional(),
    contatos: z
      .array(
        z.object({
          email: z.string().optional(),
          telefone: z.string().optional(),
          whatsapp: z.string().optional(),
          consentWhatsapp: z.boolean().optional(),
          consentEmail: z.boolean().optional(),
          preferenciaCanal: z.enum(['email', 'whatsapp']).optional(),
        })
      )
      .optional(),
  }),
});

const sisproBaixaSchema = z.object({
  externalId: z.string(),
  dataBaixa: z.string(),
  statusFinanceiro: z.string(),
  valorPago: z.number().optional(),
});

// POST /api/japreceive/integrations/sispro/titulos/batch
router.post('/integrations/sispro/titulos/batch', async (req: Request, res: Response) => {
  try {
    const bodySchema = z.object({
      origem: z.string().optional(),
      titulos: z.array(sisproTituloSchema),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Payload inválido para importação de títulos',
        errors: parsed.error.flatten(),
      });
      return;
    }

    const { processed } = await SisproIngestionService.importTitulos(parsed.data.titulos as any);
    res.json({ success: true, processed });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      message: e?.message ?? 'Erro ao importar títulos do SISPRO',
    });
  }
});

// POST /api/japreceive/integrations/sispro/titulos/baixas
router.post('/integrations/sispro/titulos/baixas', async (req: Request, res: Response) => {
  try {
    const bodySchema = z.object({
      baixas: z.array(sisproBaixaSchema),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Payload inválido para importação de baixas',
        errors: parsed.error.flatten(),
      });
      return;
    }

    const { processed } = await SisproIngestionService.importBaixas(parsed.data.baixas as any);
    res.json({ success: true, processed });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      message: e?.message ?? 'Erro ao importar baixas do SISPRO',
    });
  }
});

// GET /api/japreceive/dashboard/stats — estatísticas para o dashboard admin (dados reais)
router.get('/dashboard/stats', async (_req: Request, res: Response) => {
  try {
    const data = await withCache(metricsCache, 'japreceive:dashboard-stats', async () => {
    const now = new Date();
    const [titulosAbertos, titulosPagosTotal, somaSaldoAberto, somaVencido, tarefasPendentes, ligacoesReativasPendentes, atribuicoesPendentes, atribuicoesAtivas] = await Promise.all([
      prisma.japReceiveTitulo.count({ where: { saldo: { gt: 0 } } }),
      prisma.japReceiveTitulo.count({ where: { saldo: { equals: 0 } } }),
      prisma.japReceiveTitulo.aggregate({
        where: { saldo: { gt: 0 } },
        _sum: { saldo: true },
      }).then((r) => Number(r._sum.saldo ?? 0)),
      prisma.japReceiveTitulo.aggregate({
        where: { saldo: { gt: 0 }, vencimento: { lt: now } },
        _sum: { saldo: true },
      }).then((r) => Number(r._sum.saldo ?? 0)),
      prisma.japReceiveTarefaCobrador.count({ where: { status: 'PENDENTE' } }),
      prisma.japReceiveLigacaoReativa.count({ where: { status: 'PENDENTE' } }),
      prisma.japReceiveTituloAtribuicao.count({
        where: { statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
      }),
      prisma.japReceiveTituloAtribuicao.findMany({
        where: { statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
        select: { titulo: { select: { saldo: true } } },
      }),
    ]);
    const emCobrancaAtiva = atribuicoesAtivas.reduce((s, a) => {
      const t = a.titulo;
      if (!t || Number(t.saldo ?? 0) <= 0) return s;
      return s + Number(t.saldo ?? 0);
    }, 0);

    return {
        previsaoEntrada: somaSaldoAberto,
        totalVencido: somaVencido,
        emCobrancaAtiva,
        emSerasa: 0,
        emJuridicoValor: 0,
        totalTitulosAbertos: titulosAbertos,
        totalCobrancas: titulosAbertos + titulosPagosTotal,
        cobrancasPendentes: atribuicoesPendentes,
        tarefasPendentes,
        totalNegativados: 0,
        totalJuridico: 0,
        totalTitulosPagos: titulosPagosTotal,
        ligacoesReativasPendentes,
      };
    }, { ttl: 60 });
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar estatísticas' });
  }
});

// GET /api/japreceive/dashboard/charts — gráficos do dashboard admin (aging, recuperação, promessas)
router.get('/dashboard/charts', async (_req: Request, res: Response) => {
  try {
    const data = await withCache(metricsCache, 'japreceive:dashboard-charts', async () => {
      const now = new Date();

      // ── Aging: distribuição do saldo em aberto por faixa de atraso ──
      const titulosAbertos = await prisma.japReceiveTitulo.findMany({
        where: { saldo: { gt: 0 } },
        select: { saldo: true, vencimento: true },
      });

      const agingBuckets = [
        { name: '0-30 dias', valor: 0 },
        { name: '31-60 dias', valor: 0 },
        { name: '61-90 dias', valor: 0 },
        { name: '90+ dias', valor: 0 },
      ];

      for (const t of titulosAbertos) {
        const dias = Math.floor((now.getTime() - new Date(t.vencimento).getTime()) / (1000 * 60 * 60 * 24));
        const saldo = Number(t.saldo ?? 0);
        if (dias <= 30) agingBuckets[0]!.valor += saldo;
        else if (dias <= 60) agingBuckets[1]!.valor += saldo;
        else if (dias <= 90) agingBuckets[2]!.valor += saldo;
        else agingBuckets[3]!.valor += saldo;
      }

      // ── Recuperação do mês: previsto (vencimento no mês) vs realizado (liquidado no mês) por semana ──
      const mesInicio = new Date(now.getFullYear(), now.getMonth(), 1);
      const mesFim = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      const [titulosVencMes, titulosPagosMes] = await Promise.all([
        prisma.japReceiveTitulo.findMany({
          where: { vencimento: { gte: mesInicio, lte: mesFim } },
          select: { valor: true, vencimento: true },
        }),
        prisma.japReceiveTitulo.findMany({
          where: { dataLiquidacao: { gte: mesInicio, lte: mesFim }, saldo: { equals: 0 } },
          select: { valor: true, dataLiquidacao: true },
        }),
      ]);

      const getWeekLabel = (date: Date): string => {
        const day = date.getDate();
        if (day <= 7) return 'Sem 1';
        if (day <= 14) return 'Sem 2';
        if (day <= 21) return 'Sem 3';
        return 'Sem 4';
      };

      const recMap: Record<string, { previsto: number; realizado: number }> = {
        'Sem 1': { previsto: 0, realizado: 0 },
        'Sem 2': { previsto: 0, realizado: 0 },
        'Sem 3': { previsto: 0, realizado: 0 },
        'Sem 4': { previsto: 0, realizado: 0 },
      };

      for (const t of titulosVencMes) {
        const week = getWeekLabel(new Date(t.vencimento));
        recMap[week]!.previsto += Number(t.valor ?? 0);
      }
      for (const t of titulosPagosMes) {
        if (t.dataLiquidacao) {
          const week = getWeekLabel(new Date(t.dataLiquidacao));
          recMap[week]!.realizado += Number(t.valor ?? 0);
        }
      }

      const recuperacao = Object.entries(recMap).map(([name, vals]) => ({ name, ...vals }));

      // ── Promessas: títulos com interação de cobrança que foram pagos vs que continuam em aberto ──
      const titulosComCobranca = await prisma.japReceiveInteracao.findMany({
        where: { status: { startsWith: 'COBRANCA:' } },
        select: { tituloId: true },
        distinct: ['tituloId'],
      });

      const tituloIds = titulosComCobranca.map((t) => t.tituloId);
      let cumpridas = 0;
      let quebradas = 0;

      if (tituloIds.length > 0) {
        const [pagoCount, abertoCount] = await Promise.all([
          prisma.japReceiveTitulo.count({ where: { id: { in: tituloIds }, saldo: { equals: 0 } } }),
          prisma.japReceiveTitulo.count({ where: { id: { in: tituloIds }, saldo: { gt: 0 } } }),
        ]);
        cumpridas = pagoCount;
        quebradas = abertoCount;
      }

      const taxa = cumpridas + quebradas > 0 ? Math.round((cumpridas / (cumpridas + quebradas)) * 100) : 0;

      return { aging: agingBuckets, recuperacao, promessas: { cumpridas, quebradas, taxa } };
    }, { ttl: 120 });

    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar gráficos' });
  }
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
    // Cobranças manuais começam no D+10 — não exibir títulos com menos de 10 dias de atraso.
    const dezDiasAtras = new Date();
    dezDiasAtras.setDate(dezDiasAtras.getDate() - 10);
    const scopeUserIds = await getPerfilScopeUserIds(userId);
    const tarefas = await prisma.japReceiveTarefaCobrador.findMany({
      where: {
        responsavelId: { in: scopeUserIds },
        status: 'PENDENTE',
        titulo: { vencimento: { gt: SOLUTI_CUTOFF, lte: dezDiasAtras } },
      },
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

const COBRANCA_STATUS_LABELS = ['Em Andamento', 'Pago', 'Negativado', 'Juridico', 'Aguardando'] as const;
type CobrancaStatusLabel = (typeof COBRANCA_STATUS_LABELS)[number];

function normalizeStatusCobranca(value?: string | null): CobrancaStatusLabel {
  const raw = (value ?? '').trim().toUpperCase();
  if (raw === 'PAGO') return 'Pago';
  if (raw === 'NEGATIVADO' || raw === 'CANCELADO') return 'Negativado';
  if (raw === 'JURIDICO' || raw === 'RENEGOCIADO') return 'Juridico';
  if (raw === 'AGUARDANDO') return 'Aguardando';
  if (raw === 'EM_ANDAMENTO' || raw === 'ABERTO' || raw === 'PARCIAL') return 'Em Andamento';

  const asLabel = (value ?? '').trim();
  if ((COBRANCA_STATUS_LABELS as readonly string[]).includes(asLabel)) {
    return asLabel as CobrancaStatusLabel;
  }
  return 'Em Andamento';
}

function mapStatusCobrancaToTituloStatus(value: CobrancaStatusLabel): string {
  if (value === 'Pago') return 'PAGO';
  if (value === 'Negativado') return 'CANCELADO';
  if (value === 'Juridico') return 'RENEGOCIADO';
  if (value === 'Aguardando') return 'ABERTO';
  return 'ABERTO';
}

async function getPerfilScopeUserIds(userId: string): Promise<string[]> {
  // Se o usuário pertence a algum perfil compartilhado (ex.: APRENDIZ com 2 turnos),
  // retorna todos os userIds do mesmo perfil para que vejam as mesmas atribuições.
  const links = await prisma.japReceiveCobradorPerfilUsuario.findMany({
    where: { userId, ativo: true },
    select: { perfilId: true },
  });
  if (links.length === 0) return [userId];
  const perfilIds = links.map((l) => l.perfilId);
  const colegas = await prisma.japReceiveCobradorPerfilUsuario.findMany({
    where: { perfilId: { in: perfilIds }, ativo: true },
    select: { userId: true },
  });
  return [...new Set([userId, ...colegas.map((c) => c.userId)])];
}

async function canUserActOnTitulo(userId: string, role: string | undefined, tituloId: string): Promise<boolean> {
  if (role === 'admin') return true;
  const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
  if (permission?.canAccessJapReceiveAdmin) return true;
  const scopeUserIds = await getPerfilScopeUserIds(userId);
  const atribuicao = await prisma.japReceiveTituloAtribuicao.findFirst({
    where: {
      tituloId,
      cobradorId: { in: scopeUserIds },
      statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO', 'MOVIDO_REVISITA'] },
    },
    select: { id: true },
  });
  return Boolean(atribuicao);
}

// POST /api/japreceive/cobrancas/historico — registra avanço/manual de cobrança (cobrador)
router.post('/cobrancas/historico', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }

    const body = req.body as {
      tituloId?: string;
      statusCobranca?: string;
      tipoCobranca?: string;
      historico?: string;
      valorRecuperado?: number;
    };
    const tituloId = typeof body.tituloId === 'string' ? body.tituloId : undefined;
    if (!tituloId) {
      res.status(400).json({ success: false, message: 'tituloId é obrigatório' });
      return;
    }

    const scopeUserIds = await getPerfilScopeUserIds(userId);
    const atribuicao = await prisma.japReceiveTituloAtribuicao.findFirst({
      where: {
        tituloId,
        cobradorId: { in: scopeUserIds },
        statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] },
        titulo: { vencimento: { gt: SOLUTI_CUTOFF } },
      },
      orderBy: { dataAtribuicao: 'desc' },
    });
    if (!atribuicao) {
      res.status(403).json({ success: false, message: 'Título não está atribuído a você' });
      return;
    }

    const statusCobranca = normalizeStatusCobranca(body.statusCobranca);
    const observacao = typeof body.historico === 'string' ? body.historico.trim() : '';
    const valorRecuperado = typeof body.valorRecuperado === 'number' && body.valorRecuperado > 0
      ? Number(body.valorRecuperado)
      : 0;
    const canal = (typeof body.tipoCobranca === 'string' ? body.tipoCobranca : '').trim().toUpperCase();
    const canalInteracao =
      canal === 'EMAIL'
        ? INTERACAO_CANAL.EMAIL
        : canal === 'MENSAGEM' || canal === 'WHATSAPP'
          ? INTERACAO_CANAL.WHATSAPP
          : INTERACAO_CANAL.LIGACAO;

    const statusInteracao = `COBRANCA:${statusCobranca}${valorRecuperado > 0 ? ` | VR:${valorRecuperado.toFixed(2)}` : ''}${observacao ? ` | ${observacao.slice(0, 200)}` : ''}`;

    await prisma.$transaction(async (tx) => {
      const titulo = await tx.japReceiveTitulo.findUnique({
        where: { id: tituloId },
        select: { valor: true, saldo: true },
      });
      if (!titulo) {
        throw new Error('Título não encontrado');
      }
      const valorTitulo = Number(titulo.valor ?? 0);
      const saldoAtual = Number(titulo.saldo ?? titulo.valor ?? 0);
      const saldoCalculado = valorRecuperado > 0 ? Math.max(0, saldoAtual - valorRecuperado) : saldoAtual;
      const statusTitulo =
        statusCobranca === 'Pago' || saldoCalculado === 0
          ? 'PAGO'
          : statusCobranca === 'Negativado'
            ? 'CANCELADO'
            : statusCobranca === 'Juridico'
              ? 'RENEGOCIADO'
              : valorRecuperado > 0 && saldoCalculado > 0 && saldoCalculado < valorTitulo
                ? 'PARCIAL'
                : mapStatusCobrancaToTituloStatus(statusCobranca);
      const finalizou = statusTitulo === 'PAGO' || statusTitulo === 'CANCELADO' || statusTitulo === 'RENEGOCIADO';

      await tx.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: canalInteracao,
          origem: INTERACAO_ORIGEM.MANUAL,
          status: statusInteracao,
        },
      });
      await tx.japReceiveTitulo.update({
        where: { id: tituloId },
        data: {
          ...(valorRecuperado > 0 || statusTitulo === 'PAGO' ? { saldo: statusTitulo === 'PAGO' ? 0 : saldoCalculado } : {}),
        },
      });
      await tx.japReceiveTituloAtribuicao.update({
        where: { id: atribuicao.id },
        data: finalizou
          ? { statusFila: 'CONCLUIDA', dataConclusao: new Date() }
          : { statusFila: 'EM_ATENDIMENTO' },
      });
    });

    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao salvar histórico da cobrança' });
  }
});

// GET /api/japreceive/historicos — histórico de cobrança (interações). Admin vê todos; cobrador vê só títulos atribuídos a ele.
router.get('/historicos', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role?: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    const isAdmin = authReq.user?.role === 'admin' || permission?.canAccessJapReceiveAdmin === true;

    const qCobradorId = typeof req.query['cobradorId'] === 'string' ? req.query['cobradorId'] : undefined;
    const qFonte = typeof req.query['fonte'] === 'string' ? req.query['fonte'].toLowerCase() : 'todos';
    const isUuid = (v: string) => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(v);
    if (qCobradorId && qCobradorId !== 'todos' && !isUuid(qCobradorId)) {
      res.status(400).json({ success: false, message: 'cobradorId inválido' });
      return;
    }
    if (!['todos', 'goto', 'interno'].includes(qFonte)) {
      res.status(400).json({ success: false, message: 'fonte inválida (use: todos | goto | interno)' });
      return;
    }

    // Caminho rápido: "Somente GoTo" não precisa consultar títulos/interações.
    if (qFonte === 'goto') {
      let calls;
      // Usuário comum: devolve só a própria linha GoTo.
      if (!isAdmin) {
        const ownLineId = getGoToLineIdForJapUser(userId);
        calls = ownLineId ? await listGoToCallsFromDb({ lineId: ownLineId, limit: 500 }) : [];
      } else if (qCobradorId && qCobradorId !== 'todos') {
        const lineId = getGoToLineIdForJapUser(qCobradorId);
        calls = lineId ? await listGoToCallsFromDb({ lineId, limit: 500 }) : [];
      } else {
        // Admin: sem filtro de cobrador, traz todas as linhas.
        calls = await listGoToCallsFromDb({ limit: 500 });
      }
      const data = calls
        .map((call, idx) => {
          const when = call.startedAt ?? call.endedAt;
          if (!when) return null;
          const duracao =
            call.durationHms && call.durationHms.trim() !== ''
              ? ` • ${call.durationHms}`
              : typeof call.durationSeconds === 'number'
                ? ` • ${call.durationSeconds}s`
                : '';
          const qual =
            call.qualityLabel && call.qualityLabel.trim() !== ''
              ? ` • ${call.qualityLabel}${typeof call.qualityScore === 'number' ? ` (${call.qualityScore})` : ''}`
              : '';
          const status = call.directionLabel ?? call.direction ?? 'Ligação';
          const baseLabel = call.peerLabel
            ?? (call.remoteDigits ? `Telefone ${call.remoteDigits}` : 'Ligação GoTo');
          const agente =
            call.userName != null && String(call.userName).trim() !== ''
              ? String(call.userName).trim()
              : '—';
          return {
            id: `goto-raw-${call.callId}-${idx}`,
            rawGoTo: true,
            cliente: baseLabel,
            valor: 0,
            vencimento: when,
            diasAtraso: 0,
            empresa: 'GoTo Connect',
            estabelecimento: call.extensionNumber ? `Ramal ${call.extensionNumber}` : '—',
            situacaoTitulo: 'normal' as const,
            statusCobranca: status,
            cobrador: agente,
            cobradorId: qCobradorId && qCobradorId !== 'todos' ? qCobradorId : userId,
            ultimaAcao: `GoTo Ligação${duracao}${qual}`,
            dataUltimaAcao: when,
            reguaAtual: '—',
            tentativasContato: 1,
            canalUltimoContato: 'LIGACAO_GOTO',
            fonteHistorico: 'GOTO' as const,
            directionLabel: call.directionLabel,
            durationHms: call.durationHms,
            qualityLabel: call.qualityLabel,
            qualityScore: call.qualityScore,
            peerLabel: call.peerLabel,
            extensionNumber: call.extensionNumber,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);
      res.json({
        success: true,
        data,
        meta: {
          note: 'Somente GoTo retorna histórico bruto a partir da tabela (sem necessidade de vínculo com título).',
          rawGoToItems: data.length,
        },
      });
      return;
    }

    const atribuicoes = await prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        titulo: { vencimento: { gt: SOLUTI_CUTOFF } },
        ...(isAdmin
          ? (qCobradorId && qCobradorId !== 'todos' ? { cobradorId: qCobradorId } : {})
          : { cobradorId: userId }),
      },
      orderBy: { dataAtribuicao: 'desc' },
      take: 1000,
      include: {
        titulo: {
          include: {
            cliente: { select: { nome: true, doc: true } },
          },
        },
      },
    });

    const tituloIds = [...new Set(atribuicoes.map((a) => a.tituloId))];
    const cobradorIds = [...new Set(atribuicoes.map((a) => a.cobradorId))];

    const [interacoes, users] = await Promise.all([
      prisma.japReceiveInteracao.findMany({
        where: { tituloId: { in: tituloIds } },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
      prisma.user.findMany({
        where: { id: { in: cobradorIds } },
        select: { id: true, name: true },
      }),
    ]);
    // Para o modo "todos" queremos evitar correlação GoTo <-> título (pode errar) e também
    // evitar chamadas à API GoTo (que disparam refresh OAuth e causam 504).
    // Então:
    // - correlationSources (gotoCalls) fica vazio -> interna não vira "GOTO"
    // - rawGoToBruto vem apenas do Supabase (tabela jap_receive_goto_call_events)
    const gotoCalls = [] as ReturnType<typeof filterGoToHistoryByLineId>;

    let rawGoToLineId: string | undefined;
    if (!isAdmin) {
      rawGoToLineId = getGoToLineIdForJapUser(userId);
    } else if (qCobradorId && qCobradorId !== 'todos') {
      rawGoToLineId = getGoToLineIdForJapUser(qCobradorId);
    }
    const rawGoToCalls =
      qFonte === 'interno'
        ? []
        : rawGoToLineId
          ? await listGoToCallsFromDb({ lineId: rawGoToLineId, limit: 1000 })
          : await listGoToCallsFromDb({ limit: 1000 });
    const userNameById = new Map(users.map((u) => [u.id, u.name]));

    const interacoesPorTitulo = new Map<string, { latest?: (typeof interacoes)[number]; count: number }>();
    const gotoInteracaoLatestByTitulo = new Map<string, { createdAt: string; status?: string }>();
    const gotoInteracaoCountByTitulo = new Map<string, number>();
    const tituloByProviderId = new Map<string, string>();
    for (const i of interacoes) {
      if (typeof i.providerId === 'string' && i.providerId.trim() !== '') {
        tituloByProviderId.set(i.providerId, i.tituloId);
        if (i.canal === INTERACAO_CANAL.LIGACAO) {
          gotoInteracaoCountByTitulo.set(i.tituloId, (gotoInteracaoCountByTitulo.get(i.tituloId) ?? 0) + 1);
          const currGoTo = gotoInteracaoLatestByTitulo.get(i.tituloId);
          const createdAt = new Date(i.createdAt).toISOString();
          if (!currGoTo || new Date(createdAt).getTime() > new Date(currGoTo.createdAt).getTime()) {
            gotoInteracaoLatestByTitulo.set(i.tituloId, {
              createdAt,
              ...(i.status ? { status: i.status } : {}),
            });
          }
        }
      }
      const curr = interacoesPorTitulo.get(i.tituloId) ?? { count: 0 };
      const nextCount = curr.count + 1;
      if (!curr.latest) {
        interacoesPorTitulo.set(i.tituloId, { latest: i, count: nextCount });
      } else {
        interacoesPorTitulo.set(i.tituloId, { latest: curr.latest, count: nextCount });
      }
    }

    const tituloIdSet = new Set(tituloIds);
    const tituloPhoneDigitsById = new Map<string, string>();
    for (const a of atribuicoes) {
      const tel = a.titulo?.telefone;
      const d = digitsOnly(tel ?? undefined);
      if (d.length >= 8) tituloPhoneDigitsById.set(a.tituloId, d);
    }
    const gotoLatestByTitulo = new Map<string, { startedAt: string; status?: string; direction?: string }>();
    const gotoCountByTitulo = new Map<string, number>();
    for (const call of gotoCalls) {
      let mappedTituloId =
        call.tituloId || (call.callId ? tituloByProviderId.get(call.callId) : undefined);
      if (!mappedTituloId && call.remoteDigits) {
        for (const tid of tituloIdSet) {
          const td = tituloPhoneDigitsById.get(tid);
          if (td && tituloDigitsMatchRemote(td, call.remoteDigits)) {
            mappedTituloId = tid;
            break;
          }
        }
      }
      if (!mappedTituloId || !tituloIdSet.has(mappedTituloId)) continue;
      const startedAt = call.startedAt ?? '';
      if (!startedAt) continue;
      gotoCountByTitulo.set(mappedTituloId, (gotoCountByTitulo.get(mappedTituloId) ?? 0) + 1);
      const curr = gotoLatestByTitulo.get(mappedTituloId);
      if (!curr || new Date(startedAt).getTime() > new Date(curr.startedAt).getTime()) {
        gotoLatestByTitulo.set(mappedTituloId, {
          startedAt,
          ...(call.status ? { status: call.status } : {}),
          ...(call.direction ? { direction: call.direction } : {}),
        });
      }
    }

    const dataVinculadoTitulo = atribuicoes.map((a) => {
      const t = a.titulo;
      const iMeta = interacoesPorTitulo.get(a.tituloId);
      const latest = iMeta?.latest;
      const latestGoTo = gotoLatestByTitulo.get(a.tituloId);
      const latestGoToInteracao = gotoInteracaoLatestByTitulo.get(a.tituloId);
      const statusFromInteracao = latest?.status?.startsWith('COBRANCA:')
        ? latest.status.split(':')[1]?.split('|')[0]?.trim()
        : undefined;
      const latestInternaAt = latest?.createdAt ? new Date(latest.createdAt).getTime() : 0;
      const latestGoToAt = latestGoTo?.startedAt ? new Date(latestGoTo.startedAt).getTime() : 0;
      const latestGoToInteracaoAt = latestGoToInteracao?.createdAt ? new Date(latestGoToInteracao.createdAt).getTime() : 0;
      const latestInternaIsGoTo = Boolean(latest?.providerId && latest?.canal === INTERACAO_CANAL.LIGACAO);
      const useGoToAsLatest = latestInternaIsGoTo || latestGoToAt > latestInternaAt || latestGoToInteracaoAt > latestInternaAt;
      const ultimaAcao = useGoToAsLatest
        ? `GoTo Ligação${latestGoTo?.status ? ` (${latestGoTo.status})` : latestGoToInteracao?.status ? ` (${latestGoToInteracao.status})` : ''}`
        : (latest ? `${latest.canal} (${latest.origem})` : 'Título atribuído');
      const dataUltimaAcao = useGoToAsLatest
        ? latestGoTo?.startedAt ?? latestGoToInteracao?.createdAt ?? (latest?.createdAt ?? a.dataAtribuicao)
        : (latest?.createdAt ?? a.dataAtribuicao);
      const tentativasContato = Math.max(
        iMeta?.count ?? 0,
        gotoCountByTitulo.get(a.tituloId) ?? 0,
        gotoInteracaoCountByTitulo.get(a.tituloId) ?? 0
      );
      const canalUltimoContato = useGoToAsLatest ? 'LIGACAO_GOTO' : (latest?.canal ?? '—');
      const fonteHistorico = useGoToAsLatest ? 'GOTO' : 'INTERNO';
      const statusCobranca = normalizeStatusCobranca(
        statusFromInteracao ??
          (t && Number(t.saldo ?? 0) === 0
            ? 'Pago'
            : undefined)
      );
      const vencimento = t?.vencimento ? new Date(t.vencimento).toISOString().slice(0, 10) : '—';
      const nomeEmpresa = (t as { nomeEmpresa?: string | null })?.nomeEmpresa;
      return {
        id: a.id,
        tituloId: a.tituloId,
        cliente: t?.cliente?.nome ?? '—',
        doc: t?.doc ?? t?.cliente?.doc ?? undefined,
        valor: t ? Number(t.valor) : 0,
        vencimento,
        diasAtraso: t?.vencimento ? calcularDiasRelativos(t.vencimento) : 0,
        empresa: (nomeEmpresa && nomeEmpresa.trim() !== '') ? nomeEmpresa : (t?.estabelecimento ?? '—'),
        estabelecimento: t?.estabelecimento ?? '—',
        situacaoTitulo: 'normal' as const,
        statusCobranca,
        cobrador: userNameById.get(a.cobradorId) ?? '—',
        cobradorId: a.cobradorId,
        ultimaAcao,
        dataUltimaAcao,
        reguaAtual: '—',
        tentativasContato,
        canalUltimoContato,
        fonteHistorico,
      };
    });

    // Histórico bruto da GoTo (sem vínculo com título): vem da tabela jap_receive_goto_call_events.
    const dataGoToBruto = rawGoToCalls
      .map((call, idx) => {
        const when = call.startedAt ?? call.endedAt;
        if (!when) return null;
        const baseLabel = call.peerLabel
          ?? (call.remoteDigits ? `Telefone ${call.remoteDigits}` : 'Ligação GoTo');
        const status = call.directionLabel ?? call.direction ?? 'Ligação';
        const duracao =
          call.durationHms && call.durationHms.trim() !== ''
            ? ` • ${call.durationHms}`
            : typeof call.durationSeconds === 'number'
              ? ` • ${call.durationSeconds}s`
              : '';
        const qual =
          call.qualityLabel && call.qualityLabel.trim() !== ''
            ? ` • ${call.qualityLabel}${typeof call.qualityScore === 'number' ? ` (${call.qualityScore})` : ''}`
            : '';
        const agenteBruto =
          call.userName != null && String(call.userName).trim() !== ''
            ? String(call.userName).trim()
            : '—';
        return {
          id: `goto-raw-${call.callId}-${idx}`,
          rawGoTo: true,
          cliente: baseLabel,
          valor: 0,
          vencimento: when,
          diasAtraso: 0,
          empresa: 'GoTo Connect',
          estabelecimento: call.extensionNumber ? `Ramal ${call.extensionNumber}` : '—',
          situacaoTitulo: 'normal' as const,
          statusCobranca: status,
          cobrador: agenteBruto,
          cobradorId: qCobradorId && qCobradorId !== 'todos' ? qCobradorId : '—',
          ultimaAcao: `GoTo Ligação${duracao}${qual}`,
          dataUltimaAcao: when,
          reguaAtual: '—',
          tentativasContato: 1,
          canalUltimoContato: 'LIGACAO_GOTO',
          fonteHistorico: 'GOTO' as const,
          directionLabel: call.directionLabel,
          durationHms: call.durationHms,
          qualityLabel: call.qualityLabel,
          qualityScore: call.qualityScore,
          peerLabel: call.peerLabel,
          extensionNumber: call.extensionNumber,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const dataInterno = dataVinculadoTitulo.filter((item) => item.fonteHistorico === 'INTERNO');
    const dataGoToVinculado = dataVinculadoTitulo.filter((item) => item.fonteHistorico === 'GOTO');

    const data =
      qFonte === 'interno'
        ? dataInterno
        : qFonte === 'goto'
          ? dataGoToBruto
          : [...dataInterno, ...dataGoToBruto];

    data.sort((a, b) => {
      const ta = new Date(a.dataUltimaAcao).getTime();
      const tb = new Date(b.dataUltimaAcao).getTime();
      const aOk = Number.isFinite(ta);
      const bOk = Number.isFinite(tb);
      if (!aOk && !bOk) return 0;
      if (!aOk) return 1;
      if (!bOk) return -1;
      return tb - ta;
    });

    res.json({
      success: true,
      data,
      meta: {
        ...(qFonte === 'goto'
          ? {
              note: 'Somente GoTo retorna histórico bruto a partir da tabela jap_receive_goto_call_events (sem vínculo com título).',
              linkedGoToItems: dataGoToVinculado.length,
              rawGoToItems: dataGoToBruto.length,
            }
          : {}),
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar históricos' });
  }
});

// GET /api/japreceive/historicos/:tituloId/detalhes — detalhes completos do título + timeline de interações
router.get('/historicos/:tituloId/detalhes', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role?: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }

    const tituloId = String(req.params['tituloId'] ?? '').trim();
    if (!tituloId) {
      res.status(400).json({ success: false, message: 'tituloId obrigatório' });
      return;
    }
    const isUuid = (v: string) => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(v);
    if (!isUuid(tituloId)) {
      res.status(400).json({
        success: false,
        message: 'Este registro veio da GoTo sem vínculo com título do JAP; não há detalhes de cobrança para abrir.',
      });
      return;
    }

    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    const isAdmin = authReq.user?.role === 'admin' || permission?.canAccessJapReceiveAdmin === true;

    const atribuicao = await prisma.japReceiveTituloAtribuicao.findFirst({
      where: {
        tituloId,
        ...(isAdmin ? {} : { cobradorId: userId }),
      },
      orderBy: { dataAtribuicao: 'desc' },
      include: {
        titulo: {
          include: { cliente: { select: { nome: true, doc: true } } },
        },
      },
    });
    if (!atribuicao?.titulo) {
      res.status(404).json({ success: false, message: 'Título não encontrado' });
      return;
    }
    const interacoes = await prisma.japReceiveInteracao.findMany({
      where: { tituloId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const users = await prisma.user.findMany({
      where: { id: { in: [atribuicao.cobradorId] } },
      select: { id: true, name: true },
    });
    const userNameById = new Map(users.map((u) => [u.id, u.name]));

    const t = atribuicao.titulo;
    const statusInteracao = interacoes.find((i) => i.status?.startsWith('COBRANCA:'))?.status;
    const statusCobranca = normalizeStatusCobranca(
      statusInteracao?.split(':')[1]?.split('|')[0]?.trim() ??
        (Number(t.saldo ?? 0) === 0 ? 'Pago' : undefined)
    );
    const nomeEmpresa = (t as { nomeEmpresa?: string | null })?.nomeEmpresa;

    res.json({
      success: true,
      data: {
        tituloId: t.id,
        cliente: t.cliente?.nome ?? '—',
        doc: t.doc ?? t.cliente?.doc ?? undefined,
        empresa: (nomeEmpresa && nomeEmpresa.trim() !== '') ? nomeEmpresa : (t.estabelecimento ?? '—'),
        estabelecimento: t.estabelecimento ?? undefined,
        valor: Number(t.valor ?? 0),
        saldo: Number(t.saldo ?? 0),
        vencimento: t.vencimento ? new Date(t.vencimento).toISOString().slice(0, 10) : '—',
        diasAtraso: t.vencimento ? calcularDiasRelativos(t.vencimento) : 0,
        statusCobranca,
        cobrador: userNameById.get(atribuicao.cobradorId) ?? '—',
        cobradorId: atribuicao.cobradorId,
        interacoes: interacoes.map((i) => ({
          id: i.id,
          canal: i.canal,
          origem: i.origem,
          status: i.status ?? '—',
          ...(i.providerId ? { providerId: i.providerId } : {}),
          createdAt: i.createdAt.toISOString(),
        })),
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao carregar detalhes do histórico' });
  }
});

// POST /api/japreceive/titulos/atribuir — atribui títulos a um cobrador (admin). Persiste em jap_receive_titulo_atribuicoes.
router.post('/titulos/atribuir', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    const canAccessAdmin = authReq.user?.role === 'admin' || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessAdmin) {
      res.status(403).json({ success: false, message: 'Sem permissão para atribuir títulos' });
      return;
    }
    const body = req.body as { cobradorId?: string; tituloIds?: string[] };
    const cobradorId = typeof body.cobradorId === 'string' ? body.cobradorId : undefined;
    const tituloIds = Array.isArray(body.tituloIds) ? body.tituloIds.filter((id): id is string => typeof id === 'string') : [];
    if (!cobradorId || tituloIds.length === 0) {
      res.status(400).json({ success: false, message: 'cobradorId e tituloIds (array) são obrigatórios' });
      return;
    }
    // Não permitir atribuir novamente títulos que já estejam em uma fila ativa (independente do cobrador)
    const existing = await prisma.japReceiveTituloAtribuicao.findMany({
      where: { tituloId: { in: tituloIds }, statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
      select: { tituloId: true },
    });
    const existingIds = new Set(existing.map((e) => e.tituloId));
    const toCreate = tituloIds.filter((id) => !existingIds.has(id));
    if (toCreate.length > 0) {
      await prisma.japReceiveTituloAtribuicao.createMany({
        data: toCreate.map((tituloId) => ({
          tituloId,
          cobradorId,
          origem: 'ADMIN_MANUAL',
          prioridade: 0,
          statusFila: 'PENDENTE',
          // statusCobranca e atribuidoPorId podem não existir ainda no client Prisma;
          // são preenchidos via migration/SQL diretamente no banco quando disponíveis.
        })),
      });
    }
    res.json({ success: true, attributed: toCreate.length, total: tituloIds.length });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atribuir títulos' });
  }
});

// GET /api/japreceive/cobrancas-semanais — títulos atribuídos ao usuário logado (cada cobrador vê só os seus)
router.get('/cobrancas-semanais', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    // Cobranças manuais começam no D+10 — não exibir títulos com menos de 10 dias de atraso.
    const dezDiasAtras = new Date();
    dezDiasAtras.setDate(dezDiasAtras.getDate() - 10);
    const scopeUserIds = await getPerfilScopeUserIds(userId);
    const list = await prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        cobradorId: { in: scopeUserIds }, // perfil compartilhado (ex.: APRENDIZ) enxerga a mesma atividade
        statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] },
        titulo: { vencimento: { gt: SOLUTI_CUTOFF, lte: dezDiasAtras } },
      },
      orderBy: { dataAtribuicao: 'desc' },
      take: 500,
      include: {
        titulo: {
          include: {
            cliente: {
              select: {
                nome: true,
                doc: true,
                contatos: {
                  orderBy: { createdAt: 'desc' },
                  take: 5,
                  select: { telefone: true, whatsapp: true },
                },
              },
            },
          },
        },
      },
    });
    const data = list.map((a) => {
      const t = a.titulo;
      const nomeEmpresa = (t as { nomeEmpresa?: string | null })?.nomeEmpresa;
      const empresa = (nomeEmpresa && nomeEmpresa.trim() !== '') ? nomeEmpresa : (t?.estabelecimento ?? '—');
      const venc = t?.vencimento ? new Date(t.vencimento).toISOString().slice(0, 10) : '—';
      const statusCobranca =
        (a as { statusCobranca?: string | null }).statusCobranca ??
        (t && Number(t.saldo ?? 0) === 0 ? 'Pago' : 'EM_ANDAMENTO');
      const telefone = t ? resolveTelefoneParaTitulo(t) : undefined;
      return {
        id: t?.id ?? a.id,
        cliente: t?.cliente?.nome ?? '—',
        empresa,
        valor: t ? Number(t.valor) : 0,
        vencimento: venc,
        diasAtraso: t?.vencimento ? calcularDiasRelativos(t.vencimento) : 0,
        estabelecimento: t?.estabelecimento ?? undefined,
        doc: t?.doc ?? t?.cliente?.doc ?? undefined,
        statusCobranca,
        ...(telefone ? { telefone } : {}),
      };
    });
    // Log para depuração: confirma userId e se nome_empresa está vindo do banco (se null, empresa cai em estabelecimento "01")
    if (process.env['NODE_ENV'] !== 'production' && list.length > 0) {
      const { logger } = await import('../utils/logger');
      const first = list[0];
      const t = first?.titulo as { nomeEmpresa?: string | null } | null;
      logger.info('GET /cobrancas-semanais', { userId, count: data.length, firstTituloNomeEmpresa: t?.nomeEmpresa ?? null });
    }
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar cobranças semanais' });
  }
});

// GET /api/japreceive/revisitas — títulos em MOVIDO_REVISITA para o cobrador logado
router.get('/revisitas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const scopeUserIds = await getPerfilScopeUserIds(userId);
    const list = await prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        cobradorId: { in: scopeUserIds },
        statusFila: 'MOVIDO_REVISITA',
      },
      orderBy: { dataAtribuicao: 'desc' },
      take: 500,
      include: {
        titulo: {
          include: {
            cliente: { select: { nome: true, doc: true } },
          },
        },
      },
    });
    const data = list.map((a) => {
      const t = a.titulo;
      const nomeEmpresa = (t as { nomeEmpresa?: string | null })?.nomeEmpresa;
      const empresa = (nomeEmpresa && nomeEmpresa.trim() !== '') ? nomeEmpresa : (t?.estabelecimento ?? '—');
      const venc = t?.vencimento ? new Date(t.vencimento).toISOString().slice(0, 10) : '—';
      const statusCobranca =
        (a as { statusCobranca?: string | null }).statusCobranca ??
        (t && Number(t.saldo ?? 0) === 0 ? 'Pago' : 'EM_ANDAMENTO');
      return {
        id: t?.id ?? a.id,
        cliente: t?.cliente?.nome ?? '—',
        empresa,
        valor: t ? Number(t.valor) : 0,
        vencimento: venc,
        diasAtraso: t?.vencimento ? calcularDiasRelativos(t.vencimento) : 0,
        estabelecimento: t?.estabelecimento ?? undefined,
        doc: t?.doc ?? t?.cliente?.doc ?? undefined,
        statusCobranca,
        dataMovido: a.dataAtribuicao?.toISOString() ?? null,
      };
    });
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar revisitas' });
  }
});

// GET /api/japreceive/ligacoes-reativas — ligações reativas (pendentes/atribuídas ao cobrador)
router.get('/ligacoes-reativas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const list = await (prisma as any).japReceiveLigacaoReativa.findMany({
      where: { OR: [{ atribuidoParaId: userId }, { status: 'PENDENTE', atribuidoParaId: null }] },
      orderBy: { dataInicio: 'desc' },
      take: 100,
      include: {
        cliente: {
          include: {
            contatos: {
              orderBy: { createdAt: 'desc' },
              take: 20,
              select: { email: true },
            },
          },
        },
        titulo: true,
      },
    });
    res.json({
      success: true,
      data: (list as any[]).map((l) => {
        const contatos = (l.cliente?.contatos ?? []) as Array<{ email: string | null }>;
        const emailContato =
          contatos.find((c) => typeof c.email === 'string' && c.email.trim() !== '')?.email?.trim() ?? null;
        return {
          id: l.id,
          cliente: l.cliente?.nome ?? '—',
          tituloId: l.tituloId,
          doc: l.cliente?.doc ?? null,
          email: emailContato,
          telefoneOrigem: l.telefoneOrigem,
          status: l.status,
          dataInicio: l.dataInicio,
        };
      }),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar ligações reativas' });
  }
});

// GET /api/japreceive/teste/titulos — títulos para N8N (dados reais da base local)
router.get('/teste/titulos', async (req: Request, res: Response) => {
  try {
    const limitRaw = req.query['limit'] != null ? Number(req.query['limit']) : undefined;
    const diasMinRaw = req.query['diasMin'] != null ? Number(req.query['diasMin']) : undefined;
    const diasMaxRaw = req.query['diasMax'] != null ? Number(req.query['diasMax']) : undefined;
    const limit = limitRaw != null && !Number.isNaN(limitRaw) ? limitRaw : 100;
    const filters: Parameters<typeof listTitulosForN8n>[1] = { limit };
    if (diasMinRaw != null && !Number.isNaN(diasMinRaw)) filters.diasMin = diasMinRaw;
    if (diasMaxRaw != null && !Number.isNaN(diasMaxRaw)) filters.diasMax = diasMaxRaw;
    const { items, total } = await listTitulosForN8n(prisma, filters);
    res.json({ success: true, data: items, total });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar títulos para teste' });
  }
});

// GET /api/japreceive/titulos — listagem para a tela Títulos (paginação, filtros). Requer canAccessJapReceiveTitulos.
router.get('/titulos', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    const isAdmin = authReq.user?.role === 'admin';
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    const canAccessTitulos = isAdmin || (permission?.canAccessJapReceiveTitulos === true) || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessTitulos) {
      res.status(403).json({ success: false, message: 'Sem permissão para acessar Títulos' });
      return;
    }
    const pageRaw = req.query['page'] != null ? Number(req.query['page']) : 1;
    const pageSizeRaw = req.query['pageSize'] != null ? Number(req.query['pageSize']) : 20;
    const page = pageRaw >= 1 && !Number.isNaN(pageRaw) ? pageRaw : 1;
    const pageSize = pageSizeRaw >= 1 && pageSizeRaw <= 500 && !Number.isNaN(pageSizeRaw) ? pageSizeRaw : 20;
    const statusRaw = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
    const sitRaw = typeof req.query['situacaoCobranca'] === 'string' ? req.query['situacaoCobranca'] : undefined;

    const clienteNome = typeof req.query['clienteNome'] === 'string' ? req.query['clienteNome'] : undefined;
    const vencimentoDeRaw = typeof req.query['vencimentoDe'] === 'string' ? req.query['vencimentoDe'] : undefined;
    const vencimentoAteRaw = typeof req.query['vencimentoAte'] === 'string' ? req.query['vencimentoAte'] : undefined;
    const empresaRaw = typeof req.query['empresa'] === 'string' ? req.query['empresa'] : undefined;
    const estabelecimentoRaw = typeof req.query['estabelecimento'] === 'string' ? req.query['estabelecimento'] : undefined;
    const tipoDocumentoRaw = typeof req.query['tipoDocumento'] === 'string' ? req.query['tipoDocumento'] : undefined;
    const tipoDocumentoCodigoRaw = typeof req.query['tipoDocumentoCodigo'] === 'string' ? req.query['tipoDocumentoCodigo'] : undefined;
    const where: any = {};
    if (sitRaw) where.situacaoCobranca = sitRaw;
    if (clienteNome) {
      where.cliente = {
        nome: { contains: clienteNome, mode: 'insensitive' },
      };
    }

    const parseDate = (raw?: string) => {
      if (!raw) return undefined;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return undefined;
      return d;
    };

    const vencimentoDe = parseDate(vencimentoDeRaw);
    const vencimentoAte = parseDate(vencimentoAteRaw);
    if (vencimentoDe || vencimentoAte) {
      where.vencimento = {
        ...(vencimentoDe ? { gte: vencimentoDe } : {}),
        ...(vencimentoAte ? { lte: vencimentoAte } : {}),
      };
    }

    if (empresaRaw) {
      // "empresa" vem como MSM/JAPURA, então fazemos match parcial.
      where.nomeEmpresa = { contains: empresaRaw, mode: 'insensitive' };
    }
    if (estabelecimentoRaw) {
      where.estabelecimento = { contains: estabelecimentoRaw, mode: 'insensitive' };
    }
    // Tipo de Doc (seleção) - ex.: DUP-ADTCAR
    if (tipoDocumentoCodigoRaw) {
      where.tipoDocumento = { contains: tipoDocumentoCodigoRaw.trim(), mode: 'insensitive' };
    }

    // Documento (CPF/CNPJ digitável) - aqui usamos apenas os campos de documento do título.
    if (tipoDocumentoRaw) {
      const raw = tipoDocumentoRaw.trim();
      const digits = raw.replace(/\D/g, '');
      const orConditions: any[] = [
        { doc: { contains: raw, mode: 'insensitive' } },
        { numeroDocumento: { contains: raw, mode: 'insensitive' } },
      ];
      if (digits && digits !== raw) {
        orConditions.push(
          { doc: { contains: digits, mode: 'insensitive' } },
          { numeroDocumento: { contains: digits, mode: 'insensitive' } },
        );
      }
      where.AND = [...(where.AND ?? []), { OR: orConditions }];
    }
    if (statusRaw === 'PAGO') {
      where.dataLiquidacao = { not: null };
      where.saldo = 0;
    } else if (statusRaw === 'ABERTO') {
      where.dataLiquidacao = null;
      where.saldo = { not: 0 };
    } else if (statusRaw === 'ESTORNADO') {
      where.dataLiquidacao = null;
      where.saldo = 0;
    }

    const [rows, total] = await Promise.all([
      prisma.japReceiveTitulo.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: [{ vencimento: 'asc' }, { createdAt: 'desc' }],
        include: {
          cliente: {
            select: {
              id: true,
              nome: true,
              doc: true,
              externalId: true,
              // Puxa contato (email/telefone) no formato esperado pelo frontend.
              contatos: {
                take: 5,
                orderBy: { createdAt: 'desc' },
                select: {
                  email: true,
                  telefone: true,
                  whatsapp: true,
                  consentEmail: true,
                  consentWhatsapp: true,
                },
              },
            },
          },
        },
      }),
      prisma.japReceiveTitulo.count({ where }),
    ]);

    const items = rows.map((t) => ({
      id: t.id,
      externalId: t.externalId,
      valor: Number(t.valor),
      vencimento: t.vencimento,
      status: calcularStatusTitulo({
        dataLiquidacao: t.dataLiquidacao,
        saldo: t.saldo,
        valorNominal: t.valorNominal,
        valor: t.valor,
      }),
      saldo: Number(t.saldo),
      diasAtraso: calcularDiasRelativos(t.vencimento),
      tipoDocumento: t.tipoDocumento ?? undefined,
      estabelecimento: t.estabelecimento ?? undefined,
      numeroDocumento: t.numeroDocumento ?? undefined,
      nomeEmpresa: t.nomeEmpresa ?? undefined,
      doc: t.doc ?? undefined,
      situacaoCobranca: t.situacaoCobranca ?? undefined,
      cliente: t.cliente
        ? {
            id: t.cliente.id,
            nome: t.cliente.nome,
            doc: t.cliente.doc,
            externalId: t.cliente.externalId,
          }
        : null,
      // Para a UI "Títulos": mantemos o shape "contato" compatível com o frontend.
      // Email/Telefone devem vir de `cliente.contatos[0]` (regra real do banco).
      contato: (() => {
        const emailTitulo = typeof (t as any).email === 'string' && (t as any).email.trim() !== '' ? (t as any).email.trim() : null;
        const telefoneTitulo =
          typeof (t as any).telefone === 'string' && (t as any).telefone.trim() !== ''
            ? (t as any).telefone.trim()
            : null;

        const contatos = ((t.cliente as any)?.contatos ?? []) as Array<{
          email?: string | null;
          telefone?: string | null;
          whatsapp?: string | null;
          consentEmail?: boolean | null;
          consentWhatsapp?: boolean | null;
        }>;

        const emailContato = contatos.find((c) => typeof c.email === 'string' && c.email.trim() !== '') ?? null;
        const telefoneContato =
          contatos.find((c) => typeof c.telefone === 'string' && c.telefone.trim() !== '') ??
          (contatos.find((c) => typeof c.whatsapp === 'string' && c.whatsapp.trim() !== '') ?? null);

        return {
          // Prioriza campos da própria tabela de títulos (jap_receive_titulos),
          // pois podem já vir preenchidos direto da integração SISPRO/Supabase.
          email: emailTitulo ?? emailContato?.email ?? null,
          whatsapp: null, // removido do template
          telefone: telefoneTitulo ?? telefoneContato?.telefone ?? telefoneContato?.whatsapp ?? null,
          consentEmail: emailContato?.consentEmail ?? false,
          consentWhatsapp: telefoneContato?.consentWhatsapp ?? false,
        };
      })(),
    }));

    res.json({ success: true, data: items, total });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar títulos' });
  }
});

// GET /api/japreceive/titulos/tipo-documento-options — opções distintas de `tipoDocumento` (ex.: DUP-ADTCAR).
router.get('/titulos/tipo-documento-options', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    const isAdmin = authReq.user?.role === 'admin';
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }

    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    const canAccessTitulos = isAdmin || (permission?.canAccessJapReceiveTitulos === true) || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessTitulos) {
      res.status(403).json({ success: false, message: 'Sem permissão para acessar Títulos' });
      return;
    }

    const rows = await prisma.japReceiveTitulo.findMany({
      where: { tipoDocumento: { not: null } },
      distinct: ['tipoDocumento'],
      select: { tipoDocumento: true },
      take: 2000,
    });

    const options = rows
      .map((r) => r.tipoDocumento)
      .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
      .sort((a, b) => a.localeCompare(b));

    res.json({ success: true, data: options });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar opções de Tipo de Doc' });
  }
});

// GET /api/japreceive/soluti/titulos — títulos SOLUTI (fora da fila interna), para aba dedicada
router.get('/soluti/titulos', async (_req: Request, res: Response) => {
  try {
    const rows = await prisma.japReceiveTitulo.findMany({
      where: { vencimento: { lte: SOLUTI_CUTOFF } },
      orderBy: { vencimento: 'asc' },
      take: 1000,
      include: {
        cliente: { select: { nome: true, doc: true } },
      },
    });
    res.json({
      success: true,
      data: rows.map((t) => ({
        id: t.id,
        cliente: t.cliente?.nome ?? '—',
        doc: t.doc ?? t.cliente?.doc ?? undefined,
        empresa: (t as { nomeEmpresa?: string | null }).nomeEmpresa ?? t.estabelecimento ?? '—',
        valor: Number(t.valor ?? 0),
        saldo: Number(t.saldo ?? 0),
        vencimento: new Date(t.vencimento).toISOString().slice(0, 10),
        status: calcularStatusTitulo({
          dataLiquidacao: t.dataLiquidacao,
          saldo: t.saldo,
          valorNominal: t.valorNominal,
          valor: t.valor,
        }),
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar títulos SOLUTI' });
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
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
    const canAccessAdmin = isAdmin || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessAdmin) {
      res.status(403).json({ success: false, message: 'Sem permissão para listar cobradores' });
      return;
    }
    const rows = await prisma.modulePermission.findMany({
      where: {
        moduleName: 'japreceive',
        OR: [
          { canAccessJapReceive: true },
          { canAccessJapReceiveAdmin: true },
        ],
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

// GET /api/japreceive/cobradores/perfis — lista perfis de cobrança e vínculos
router.get('/cobradores/perfis', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    if (!(await isPerfilSchemaReady())) {
      res.status(409).json({ success: false, message: 'Schema de perfis não aplicado no banco' });
      return;
    }
    const perfis = await prisma.japReceiveCobradorPerfil.findMany({
      where: { ativo: true },
      orderBy: { codigo: 'asc' },
      include: {
        usuarios: {
          where: { ativo: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    const userIds = [...new Set(perfis.flatMap((p) => p.usuarios.map((u) => u.userId).concat(p.userResponsavelId ? [p.userResponsavelId] : [])))];
    const users = userIds.length > 0
      ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    res.json({
      success: true,
      data: perfis.map((p) => ({
        id: p.id,
        codigo: p.codigo,
        nome: p.nome,
        carteira: p.carteira,
        tipoResponsavel: p.tipoResponsavel,
        userResponsavelId: p.userResponsavelId,
        userResponsavel: p.userResponsavelId ? userMap.get(p.userResponsavelId) ?? null : null,
        usuarios: p.usuarios.map((u) => ({
          id: u.id,
          userId: u.userId,
          turno: u.turno,
          user: userMap.get(u.userId) ?? null,
        })),
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar perfis de cobrança' });
  }
});

// POST /api/japreceive/cobradores/perfis — cria/atualiza perfil de cobrança
router.post('/cobradores/perfis', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    if (!(await isPerfilSchemaReady())) {
      res.status(409).json({ success: false, message: 'Schema de perfis não aplicado no banco' });
      return;
    }
    const body = req.body as {
      codigo?: string;
      nome?: string;
      carteira?: string;
      tipoResponsavel?: 'USER' | 'PROFILE';
      userResponsavelId?: string | null;
      ativo?: boolean;
    };
    const codigo = String(body.codigo ?? '').trim().toUpperCase();
    const nome = String(body.nome ?? '').trim();
    const carteira = String(body.carteira ?? '').trim().toUpperCase();
    if (!codigo || !nome || !carteira) {
      res.status(400).json({ success: false, message: 'codigo, nome e carteira são obrigatórios' });
      return;
    }
    const perfil = await prisma.japReceiveCobradorPerfil.upsert({
      where: { codigo },
      create: {
        codigo,
        nome,
        carteira,
        tipoResponsavel: body.tipoResponsavel === 'PROFILE' ? 'PROFILE' : 'USER',
        userResponsavelId: body.userResponsavelId ?? null,
        ativo: body.ativo ?? true,
      },
      update: {
        nome,
        carteira,
        tipoResponsavel: body.tipoResponsavel === 'PROFILE' ? 'PROFILE' : 'USER',
        userResponsavelId: body.userResponsavelId ?? null,
        ...(typeof body.ativo === 'boolean' ? { ativo: body.ativo } : {}),
      },
    });
    res.json({ success: true, data: perfil });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao salvar perfil de cobrança' });
  }
});

// PUT /api/japreceive/cobradores/perfis/:codigo/usuarios — substitui vínculos de usuários do perfil
router.put('/cobradores/perfis/:codigo/usuarios', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    if (!(await isPerfilSchemaReady())) {
      res.status(409).json({ success: false, message: 'Schema de perfis não aplicado no banco' });
      return;
    }
    const codigo = String(req.params['codigo'] ?? '').trim().toUpperCase();
    const usuarios: unknown[] = Array.isArray(req.body?.usuarios) ? req.body.usuarios : [];
    if (!codigo) {
      res.status(400).json({ success: false, message: 'codigo do perfil obrigatório' });
      return;
    }
    const perfil = await prisma.japReceiveCobradorPerfil.findUnique({ where: { codigo }, select: { id: true } });
    if (!perfil) {
      res.status(404).json({ success: false, message: 'Perfil não encontrado' });
      return;
    }
    const normalized = usuarios
      .filter((u: unknown): u is { userId: string; turno?: string } => typeof (u as { userId?: unknown })?.userId === 'string')
      .map((u: { userId: string; turno?: string }) => ({ userId: u.userId, turno: typeof u.turno === 'string' ? u.turno : null }));

    await prisma.$transaction(async (tx) => {
      await tx.japReceiveCobradorPerfilUsuario.updateMany({
        where: { perfilId: perfil.id, ativo: true },
        data: { ativo: false },
      });
      if (normalized.length > 0) {
        await tx.japReceiveCobradorPerfilUsuario.createMany({
          data: normalized.map((u: { userId: string; turno: string | null }) => ({
            perfilId: perfil.id,
            userId: u.userId,
            turno: u.turno,
            ativo: true,
          })),
          skipDuplicates: true,
        });
      }
    });
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao vincular usuários ao perfil' });
  }
});

async function requireJapReceiveAdmin(req: Request, res: Response): Promise<{ userId: string } | null> {
  const authReq = req as { user?: { id: string; role: string } };
  const userId = authReq.user?.id;
  const isAdmin = authReq.user?.role === 'admin';
  if (!userId) {
    res.status(401).json({ success: false, message: 'Não autenticado' });
    return null;
  }
  const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japreceive');
  const canAccessAdmin = isAdmin || (permission?.canAccessJapReceiveAdmin === true);
  if (!canAccessAdmin) {
    res.status(403).json({ success: false, message: 'Sem permissão para painel de colaboradores' });
    return null;
  }
  return { userId };
}

// GET /api/japreceive/cobradores/resumo — resumo de todos os cobradores (meta, arrecadado, pendentes, notas)
router.get('/cobradores/resumo', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const data = await withCache(metricsCache, 'japreceive:cobradores-resumo', async () => {
      return getResumoCobradores(prisma);
    }, { ttl: 60 });
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar resumo de cobradores' });
  }
});

// GET /api/japreceive/cobradores/me/detalhe — detalhe do cobrador logado (sem precisar de admin)
router.get('/cobradores/me/detalhe', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const data = await getDetalheCobrador(prisma, userId);
    if (!data) {
      res.status(404).json({ success: false, message: 'Cobrador não encontrado' });
      return;
    }
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar detalhe do cobrador' });
  }
});

// GET /api/japreceive/cobradores/:id/detalhe — detalhe de um cobrador (mensal + semanal). Se id === 'me', retorna o logado (sem exigir admin).
router.get('/cobradores/:id/detalhe', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do cobrador obrigatório' });
      return;
    }
    const authReq = req as { user?: { id: string } };
    const effectiveId = id === 'me' ? authReq.user?.id : id;
    if (id === 'me') {
      if (!effectiveId) {
        res.status(401).json({ success: false, message: 'Não autenticado' });
        return;
      }
    } else {
      const auth = await requireJapReceiveAdmin(req, res);
      if (!auth) return;
    }
    const data = await getDetalheCobrador(prisma, effectiveId!);
    if (!data) {
      res.status(404).json({ success: false, message: 'Cobrador não encontrado' });
      return;
    }
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar detalhe do cobrador' });
  }
});

// PATCH /api/japreceive/cobradores/:id/meta — atualizar meta e/ou notas do cobrador no período atual
router.patch('/cobradores/:id/meta', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do cobrador obrigatório' });
      return;
    }
    const periodo = req.body?.periodo as string | undefined;
    const now = new Date();
    const periodoAtual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const p = periodo && /^\d{4}-\d{2}$/.test(periodo) ? periodo : periodoAtual;
    const metaValor = req.body?.metaValor != null ? Number(req.body.metaValor) : undefined;
    const notas = req.body?.notas !== undefined ? String(req.body.notas) : undefined;
    const focoDia = req.body?.focoDia;
    const agendaDia = Array.isArray(req.body?.agendaDia) ? req.body.agendaDia : undefined;
    const acoesAmanha = req.body?.acoesAmanha !== undefined ? String(req.body.acoesAmanha) : undefined;
    if (metaValor === undefined && notas === undefined && focoDia === undefined && agendaDia === undefined && acoesAmanha === undefined) {
      res.status(400).json({ success: false, message: 'Envie ao menos um campo: metaValor, notas, focoDia, agendaDia ou acoesAmanha' });
      return;
    }
    const targetOk = await isJapReceiveCobradorTarget(prisma, id);
    if (!targetOk) {
      res.status(400).json({
        success: false,
        message: 'Usuário não encontrado ou sem permissão de cobrança (JAPReceive) ativa',
      });
      return;
    }
    if (metaValor !== undefined && (!Number.isFinite(metaValor) || metaValor < 0)) {
      res.status(400).json({ success: false, message: 'metaValor deve ser um número ≥ 0' });
      return;
    }
    const data: Parameters<typeof upsertCobradorMeta>[3] = {};
    if (metaValor !== undefined) data.metaValor = metaValor;
    if (notas !== undefined) data.notas = notas;
    if (focoDia !== undefined) data.focoDia = focoDia as { tipoCobranca?: string; metaLigacoes?: number; revisitasPendentes?: number; acordosConfirmar?: number };
    if (agendaDia !== undefined) data.agendaDia = agendaDia as { horario?: string; atividade?: string }[];
    if (acoesAmanha !== undefined) data.acoesAmanha = acoesAmanha;
    await upsertCobradorMeta(prisma, id, p, data);
    invalidateCache(metricsCache, 'japreceive:cobradores');
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar meta/notas' });
  }
});

// POST /api/japreceive/actions/call — click-to-call (GoTo)
router.post('/actions/call', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role?: string } };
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
    if (!(await canUserActOnTitulo(userId, authReq.user?.role, tituloId))) {
      res.status(403).json({ success: false, message: 'Título não está no seu escopo de atuação' });
      return;
    }
    const titulo = await prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: {
        cliente: {
          include: {
            contatos: { orderBy: { createdAt: 'desc' }, take: 10 },
          },
        },
      },
    });
    if (!titulo) {
      res.status(404).json({ success: false, message: 'Título não encontrado' });
      return;
    }
    const telefone = resolveTelefoneParaTitulo(titulo);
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
    res.json({
      success: true,
      data: {
        callId: result.callId,
        ...(result.dialNumber ? { dialNumber: result.dialNumber } : {}),
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao iniciar chamada' });
  }
});

// POST /api/japreceive/actions/call-webrtc — fala dentro do navegador (WebRTC/web-calls)
router.post('/actions/call-webrtc', async (req: Request, res: Response) => {
  try {
    void req;
    res.status(410).json({
      success: false,
      message: 'Fase atual: WebRTC desabilitado. Utilize /actions/call para ligações GoTo.',
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao iniciar web call' });
  }
});

// POST /api/japreceive/actions/send-message — envio manual (GoTo)
router.post('/actions/send-message', async (req: Request, res: Response) => {
  try {
    void req;
    res.status(410).json({
      success: false,
      message: 'Fase 1: envio de mensagens (WhatsApp/SMS) desabilitado. Operação atual usa apenas ligações GoTo.',
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao enviar mensagem' });
  }
});

// ========================
// Mural de Avisos (admin cria; todos com acesso JAPReceive veem)
// ========================

// GET /api/japreceive/avisos — lista avisos (qualquer usuário com acesso ao módulo)
router.get('/avisos', async (_req: Request, res: Response) => {
  try {
    const list = await prisma.japReceiveAviso.findMany({
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });
    res.json({
      success: true,
      data: list.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        author: a.authorName,
        date: a.createdAt.toISOString().split('T')[0],
        pinned: a.pinned,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar avisos' });
  }
});

// POST /api/japreceive/avisos — criar aviso (apenas admin do módulo)
router.post('/avisos', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { title, content } = req.body as { title?: string; content?: string };
    if (!title || typeof title !== 'string' || !content || typeof content !== 'string') {
      res.status(400).json({ success: false, message: 'title e content são obrigatórios' });
      return;
    }
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true },
    });
    const authorName = user?.name ?? 'Admin';
    const aviso = await prisma.japReceiveAviso.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        authorId: auth.userId,
        authorName,
        pinned: false,
      },
    });
    res.status(201).json({
      success: true,
      data: {
        id: aviso.id,
        title: aviso.title,
        content: aviso.content,
        author: aviso.authorName,
        date: aviso.createdAt.toISOString().split('T')[0],
        pinned: aviso.pinned,
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao criar aviso' });
  }
});

// PATCH /api/japreceive/avisos/:id — atualizar aviso (fixar, título e/ou conteúdo). Apenas admin.
router.patch('/avisos/:id', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do aviso obrigatório' });
      return;
    }
    const pinned = req.body?.pinned;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : undefined;
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : undefined;
    const data: { pinned?: boolean; title?: string; content?: string } = {};
    if (typeof pinned === 'boolean') data.pinned = pinned;
    if (title !== undefined && title.length > 0) data.title = title;
    if (content !== undefined && content.length > 0) data.content = content;
    if (Object.keys(data).length === 0) {
      res.status(400).json({ success: false, message: 'Envie pinned (boolean) e/ou title e/ou content' });
      return;
    }
    const aviso = await prisma.japReceiveAviso.update({
      where: { id },
      data,
    });
    res.json({
      success: true,
      data: {
        id: aviso.id,
        title: aviso.title,
        content: aviso.content,
        author: aviso.authorName,
        date: aviso.createdAt.toISOString().split('T')[0],
        pinned: aviso.pinned,
      },
    });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      res.status(404).json({ success: false, message: 'Aviso não encontrado' });
      return;
    }
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar aviso' });
  }
});

// DELETE /api/japreceive/avisos/:id — excluir aviso. Apenas admin.
router.delete('/avisos/:id', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do aviso obrigatório' });
      return;
    }
    await prisma.japReceiveAviso.delete({ where: { id } });
    res.json({ success: true });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      res.status(404).json({ success: false, message: 'Aviso não encontrado' });
      return;
    }
    res.status(500).json({ success: false, message: e?.message || 'Erro ao excluir aviso' });
  }
});

// ========================
// Notas do cobrador (NotasPanel — criar, listar, atualizar status, enviar ao supervisor)
// ========================

const NOTA_STATUS = ['pendente', 'em_andamento', 'concluido', 'enviado'] as const;

// GET /api/japreceive/notas — cobrador lista as próprias notas
router.get('/notas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const list = await prisma.japReceiveNotaCobrador.findMany({
      where: { cobradorId: userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    const usuario = user?.name ?? 'Cobrador';
    res.json({
      success: true,
      data: list.map((n) => ({
        id: n.id,
        data: n.data,
        horario: n.horario,
        descricao: n.descricao,
        status: n.status,
        usuario,
        dataEnvio: n.dataEnvio ? n.dataEnvio.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar notas' });
  }
});

// POST /api/japreceive/notas — cobrador cria nota
router.post('/notas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { data: dataStr, horario, descricao, status } = req.body as { data?: string; horario?: string; descricao?: string; status?: string };
    if (!descricao || typeof descricao !== 'string' || !descricao.trim()) {
      res.status(400).json({ success: false, message: 'descricao é obrigatória' });
      return;
    }
    const statusVal = (status && NOTA_STATUS.includes(status as any)) ? status : 'pendente';
    const data = (typeof dataStr === 'string' && dataStr.trim()) ? dataStr.trim() : new Date().toLocaleDateString('pt-BR');
    const horarioVal = (typeof horario === 'string' && horario.trim()) ? horario.trim() : new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const nota = await prisma.japReceiveNotaCobrador.create({
      data: {
        cobradorId: userId,
        descricao: descricao.trim(),
        data,
        horario: horarioVal,
        status: statusVal,
      },
    });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    res.status(201).json({
      success: true,
      data: {
        id: nota.id,
        data: nota.data,
        horario: nota.horario,
        descricao: nota.descricao,
        status: nota.status,
        usuario: user?.name ?? 'Cobrador',
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao criar nota' });
  }
});

// PATCH /api/japreceive/notas/:id — cobrador atualiza status ou envia ao supervisor (status = enviado)
router.patch('/notas/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id da nota obrigatório' });
      return;
    }
    const existing = await prisma.japReceiveNotaCobrador.findFirst({ where: { id, cobradorId: userId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Nota não encontrada' });
      return;
    }
    const status = req.body?.status as string | undefined;
    const update: { status?: string; dataEnvio?: Date } = {};
    if (status && NOTA_STATUS.includes(status as any)) {
      update.status = status;
      if (status === 'enviado') update.dataEnvio = new Date();
    }
    if (Object.keys(update).length === 0) {
      res.status(400).json({ success: false, message: 'Envie status (pendente, em_andamento, concluido ou enviado)' });
      return;
    }
    const nota = await prisma.japReceiveNotaCobrador.update({
      where: { id },
      data: update,
    });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    res.json({
      success: true,
      data: {
        id: nota.id,
        data: nota.data,
        horario: nota.horario,
        descricao: nota.descricao,
        status: nota.status,
        usuario: user?.name ?? 'Cobrador',
        dataEnvio: nota.dataEnvio ? nota.dataEnvio.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      },
    });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      res.status(404).json({ success: false, message: 'Nota não encontrada' });
      return;
    }
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar nota' });
  }
});

// GET /api/japreceive/cobradores/:id/notas — admin lista notas enviadas ao supervisor de um cobrador
router.get('/cobradores/:id/notas', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id: cobradorId } = req.params;
    if (!cobradorId) {
      res.status(400).json({ success: false, message: 'id do cobrador obrigatório' });
      return;
    }
    const list = await prisma.japReceiveNotaCobrador.findMany({
      where: { cobradorId, status: 'enviado' },
      orderBy: { dataEnvio: 'desc' },
      take: 50,
    });
    const user = await prisma.user.findUnique({ where: { id: cobradorId }, select: { name: true } });
    const usuario = user?.name ?? 'Cobrador';
    res.json({
      success: true,
      data: list.map((n) => ({
        id: n.id,
        data: n.data,
        horario: n.horario,
        descricao: n.descricao,
        status: n.status,
        usuario,
        dataEnvio: n.dataEnvio ? n.dataEnvio.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar notas do cobrador' });
  }
});

// ========================
// Conciliação Bancária (MVP interativo)
// ========================

const conciliacaoCreateSchema = z.object({
  empresa: z.enum(['JAPURA', 'MSM']),
  semanaInicio: z.string().min(1),
  semanaFim: z.string().min(1),
  arquivoBancarioNome: z.string().min(1),
  arquivoSistemaNome: z.string().min(1),
});

router.post(
  '/conciliacao',
  conciliacaoUpload.fields([
    { name: 'arquivoBancario', maxCount: 1 },
    { name: 'arquivoSistema', maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const parsed = conciliacaoCreateSchema.safeParse(body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'Payload inválido', errors: parsed.error.issues });
      return;
    }
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const bancoFile = files?.['arquivoBancario']?.[0];
    const sistemaFile = files?.['arquivoSistema']?.[0];
    if (!bancoFile || !sistemaFile) {
      res.status(400).json({ success: false, message: 'Os dois arquivos são obrigatórios para criar a conciliação.' });
      return;
    }
    const authReq = req as { user?: { id?: string } };
    const criadoPor = authReq.user?.id ?? 'system';
    const { empresa, semanaInicio, semanaFim } = parsed.data;
    const conc = await createConciliacaoFromFiles({
      empresa,
      semanaInicio,
      semanaFim,
      arquivoBancarioNome: bancoFile.originalname,
      arquivoSistemaNome: sistemaFile.originalname,
      arquivoBancarioBuffer: bancoFile.buffer,
      arquivoSistemaBuffer: sistemaFile.buffer,
      criadoPor,
    });
    res.json({ success: true, data: conc });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao criar conciliação' });
  }
});

router.get('/conciliacao/historico', async (req: Request, res: Response) => {
  try {
    const empresaRaw = typeof req.query['empresa'] === 'string' ? req.query['empresa'] : undefined;
    const empresa = empresaRaw === 'JAPURA' || empresaRaw === 'MSM' ? empresaRaw : undefined;
    const items = await listHistorico(empresa);
    res.json({ success: true, data: items });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar histórico' });
  }
});

router.get('/conciliacao/:id', async (req: Request, res: Response) => {
  const item = await getConciliacao(req.params['id'] ?? '');
  if (!item) {
    res.status(404).json({ success: false, message: 'Conciliação não encontrada' });
    return;
  }
  res.json({ success: true, data: item });
});

router.get('/conciliacao/:id/lancamentos', async (req: Request, res: Response) => {
  const id = req.params['id'] ?? '';
  const banco = typeof req.query['banco'] === 'string' ? req.query['banco'] : undefined;
  const statusRaw = typeof req.query['status'] === 'string' ? req.query['status'] : 'TODOS';
  const status = ['TODOS', 'PENDENTE', 'CONFIRMADO', 'ESTORNO', 'DIVERGENTE'].includes(statusRaw) ? statusRaw as 'TODOS' | 'PENDENTE' | 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE' : 'TODOS';
  const n8nStatusRaw = typeof req.query['n8nStatus'] === 'string' ? req.query['n8nStatus'] : 'TODOS';
  const n8nStatus = ['TODOS', 'CONCILIADO_SOMA', 'CONCILIADO_EXATO', 'DIVERGENTE_BANCO', 'NAO_ENCONTRADO_NO_SISTEMA', 'DIVERGENTE_SISTEMA'].includes(n8nStatusRaw)
    ? n8nStatusRaw as 'TODOS' | 'CONCILIADO_SOMA' | 'CONCILIADO_EXATO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA'
    : 'TODOS';
  const valor = typeof req.query['valor'] === 'string' ? Number(req.query['valor']) : undefined;
  const texto = typeof req.query['texto'] === 'string' ? req.query['texto'] : undefined;
  const dataDe = typeof req.query['dataDe'] === 'string' ? req.query['dataDe'] : undefined;
  const dataAte = typeof req.query['dataAte'] === 'string' ? req.query['dataAte'] : undefined;
  const tipoRaw = typeof req.query['tipo'] === 'string' ? req.query['tipo'] : undefined;
  const tipo = tipoRaw === 'ENTRADA' || tipoRaw === 'SAIDA' || tipoRaw === 'AMBOS' ? tipoRaw : undefined;
  const filters: {
    banco?: string;
    status?: 'TODOS' | 'PENDENTE' | 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE';
    n8nStatus?: 'TODOS' | 'CONCILIADO_SOMA' | 'CONCILIADO_EXATO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA';
    valor?: number;
    texto?: string;
    dataDe?: string;
    dataAte?: string;
    tipo?: 'ENTRADA' | 'SAIDA' | 'AMBOS';
  } = { status, n8nStatus };
  if (banco) filters.banco = banco;
  if (texto) filters.texto = texto;
  if (typeof valor === 'number' && Number.isFinite(valor)) filters.valor = valor;
  if (dataDe) filters.dataDe = dataDe;
  if (dataAte) filters.dataAte = dataAte;
  if (tipo) filters.tipo = tipo;
  const items = await listLancamentos(id, filters);
  res.json({ success: true, data: items });
});

router.get('/conciliacao/:id/cross-banco', async (req: Request, res: Response) => {
  const id = req.params['id'] ?? '';
  const valor = typeof req.query['valor'] === 'string' ? Number(req.query['valor']) : NaN;
  if (!Number.isFinite(valor)) {
    res.status(400).json({ success: false, message: 'Query valor é obrigatória' });
    return;
  }
  const data = typeof req.query['data'] === 'string' ? req.query['data'] : undefined;
  const bancoAtual = typeof req.query['bancoAtual'] === 'string' ? req.query['bancoAtual'] : undefined;
  const sugestoes = await suggestCrossBanco(id, {
    valorCentavos: Math.round(valor * 100),
    ...(data ? { data } : {}),
    ...(bancoAtual ? { bancoAtual } : {}),
  });
  res.json({ success: true, data: sugestoes });
});

router.patch('/conciliacao/:id/lancamentos/marcar', async (req: Request, res: Response) => {
  const body = req.body as { ids?: string[]; statusUsuario?: 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE'; observacao?: string };
  if (!Array.isArray(body.ids) || body.ids.length === 0 || !body.statusUsuario) {
    res.status(400).json({ success: false, message: 'Informe ids[] e statusUsuario' });
    return;
  }
  const authReq = req as { user?: { id?: string } };
  const updated = await marcarLancamentos(
    req.params['id'] ?? '',
    body.ids,
    body.statusUsuario,
    body.observacao,
    authReq.user?.id ?? 'system'
  );
  if (!updated) {
    res.status(404).json({ success: false, message: 'Conciliação não encontrada' });
    return;
  }
  res.json({ success: true, data: updated });
});

router.post('/conciliacao/:id/finalizar', async (req: Request, res: Response) => {
  const authReq = req as { user?: { id?: string } };
  const item = await getConciliacao(req.params['id'] ?? '');
  if (!item) {
    res.status(404).json({ success: false, message: 'Conciliação não encontrada' });
    return;
  }
  if (item.resumo.pendentes > 0) {
    res.status(400).json({ success: false, message: 'Ainda existem lançamentos pendentes' });
    return;
  }
  const updated = await finalizarConciliacao(req.params['id'] ?? '', authReq.user?.id ?? 'system');
  if (!updated) {
    res.status(400).json({ success: false, message: 'Não foi possível finalizar' });
    return;
  }
  res.json({ success: true, data: updated });
});

router.get('/conciliacao/:id/pdf', async (req: Request, res: Response) => {
  const item = await getConciliacao(req.params['id'] ?? '');
  if (!item) {
    res.status(404).json({ success: false, message: 'Conciliação não encontrada' });
    return;
  }

  const divergenteBanco = item.lancamentos.filter((l) => l.n8nStatus === 'DIVERGENTE_BANCO');
  const naoEncontrado = item.lancamentos.filter((l) => l.n8nStatus === 'NAO_ENCONTRADO_NO_SISTEMA');
  const totalDiv = divergenteBanco.length + naoEncontrado.length;
  const tudoConciliado = totalDiv === 0;

  const parseNum = (cent: number): number => cent / 100;
  const fmtValor = (num: number): string => {
    if (!num) return 'R$ 0,00';
    const neg = num < 0;
    const abs = Math.abs(num);
    const str = abs.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${neg ? '-R$' : 'R$'} ${str}`;
  };

  const divPorBancoData = new Map<string, { banco: string; data: string; itens: typeof divergenteBanco }>();
  for (const d of divergenteBanco) {
    const banco = d.bancoNomeAba || '-';
    const data = d.dataBanco || '-';
    const k = `${banco}|${data}`;
    const current = divPorBancoData.get(k) ?? { banco, data, itens: [] as typeof divergenteBanco };
    current.itens.push(d);
    divPorBancoData.set(k, current);
  }
  const naoEncontradoPorBanco = new Map<string, typeof naoEncontrado>();
  for (const n of naoEncontrado) {
    const banco = n.bancoNomeAba || '-';
    const current = naoEncontradoPorBanco.get(banco) ?? [];
    current.push(n);
    naoEncontradoPorBanco.set(banco, current);
  }

  let totalDivEntrada = 0;
  let totalDivSaida = 0;
  for (const d of divergenteBanco) {
    totalDivEntrada += parseNum(d.entradaBancoCentavos);
    totalDivSaida += parseNum(d.saidaBancoCentavos);
  }
  let totalNaoEncEntrada = 0;
  let totalNaoEncSaida = 0;
  for (const n of naoEncontrado) {
    totalNaoEncEntrada += parseNum(n.entradaBancoCentavos);
    totalNaoEncSaida += parseNum(n.saidaBancoCentavos);
  }

  const now = new Date();
  const dataRelatorio = `${now.toLocaleDateString('pt-BR')} ${now.toLocaleTimeString('pt-BR')}`;
  const gruposDiv = Array.from(divPorBancoData.values());
  const conciliadoSoma = item.lancamentos.filter((l) => l.n8nStatus === 'CONCILIADO_SOMA').length;
  const conciliadoExato = item.lancamentos.filter((l) => l.n8nStatus === 'CONCILIADO_EXATO').length;

  const PDFDocument = require('pdfkit') as new (options?: Record<string, unknown>) => any;
  const doc = new PDFDocument({
    size: 'A4',
    margin: 36,
    bufferPages: true,
    info: {
      Title: `Conciliacao ${item.id}`,
      Author: 'JAPHub',
      Subject: 'Relatorio de divergencias de conciliacao bancaria',
    },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="conciliacao-${item.id}.pdf"`);
  doc.pipe(res);

  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const bottomLimit = () => doc.page.height - doc.page.margins.bottom - 24;
  const muted = '#6B7280';
  const border = '#E5E7EB';
  const panel = '#F8FAFC';
  const titleColor = '#0F172A';
  const accent = totalDiv === 0 ? '#15803D' : '#B91C1C';
  const accentSoft = totalDiv === 0 ? '#DCFCE7' : '#FEE2E2';

  const ensureSpace = (height: number) => {
    if (doc.y + height <= bottomLimit()) return;
    doc.addPage();
    doc.y = doc.page.margins.top;
  };

  const drawMetricCard = (x: number, y: number, width: number, height: number, label: string, value: string, tone: 'neutral' | 'danger' | 'success') => {
    const tones = {
      neutral: { fill: '#F8FAFC', stroke: '#E2E8F0', value: '#0F172A' },
      danger: { fill: '#FEF2F2', stroke: '#FECACA', value: '#B91C1C' },
      success: { fill: '#F0FDF4', stroke: '#BBF7D0', value: '#15803D' },
    } as const;
    const style = tones[tone];
    doc.save();
    doc.roundedRect(x, y, width, height, 10).fillAndStroke(style.fill, style.stroke);
    doc.fillColor(muted).font('Helvetica').fontSize(9).text(label, x + 12, y + 10, { width: width - 24 });
    doc.fillColor(style.value).font('Helvetica-Bold').fontSize(18).text(value, x + 12, y + 28, { width: width - 24 });
    doc.restore();
  };

  const sectionTitle = (eyebrow: string, title: string, description: string) => {
    ensureSpace(58);
    doc.fillColor(accent).font('Helvetica-Bold').fontSize(9).text(eyebrow.toUpperCase(), doc.page.margins.left, doc.y);
    doc.moveDown(0.3);
    doc.fillColor(titleColor).font('Helvetica-Bold').fontSize(16).text(title, doc.page.margins.left, doc.y);
    doc.moveDown(0.15);
    doc.fillColor(muted).font('Helvetica').fontSize(10).text(description, doc.page.margins.left, doc.y, { width: pageWidth });
    doc.moveDown(0.8);
  };

  const drawRow = (left: string, right: string, tone: 'default' | 'danger' | 'success' = 'default') => {
    ensureSpace(24);
    const rowY = doc.y;
    const fill = tone === 'danger' ? '#FFF7F7' : tone === 'success' ? '#F5FFF7' : '#FFFFFF';
    doc.save();
    doc.roundedRect(doc.page.margins.left, rowY, pageWidth, 20, 6).fillAndStroke(fill, border);
    doc.fillColor(titleColor).font('Helvetica').fontSize(9).text(left, doc.page.margins.left + 10, rowY + 6, {
      width: pageWidth - 150,
      ellipsis: true,
    });
    doc.fillColor(tone === 'danger' ? '#B91C1C' : titleColor).font('Helvetica-Bold').fontSize(9).text(right, doc.page.margins.left + pageWidth - 130, rowY + 6, {
      width: 120,
      align: 'right',
    });
    doc.restore();
    doc.y = rowY + 26;
  };

  const renderItemList = (
    title: string,
    subtitle: string,
    groups: Array<{
      heading: string;
      meta: string;
      entrada: number;
      saida: number;
      itens: Array<{
        principal: string;
        secundario?: string;
        entrada: number;
        saida: number;
        documento?: string | null;
      }>;
    }>,
    tone: 'danger' | 'neutral'
  ) => {
    sectionTitle('Detalhamento', title, subtitle);
    if (groups.length === 0) {
      drawRow('Nenhuma ocorrencia encontrada nesta secao.', 'OK', 'success');
      return;
    }

    groups.forEach((group, index) => {
      ensureSpace(70);
      const boxY = doc.y;
      doc.save();
      doc.roundedRect(doc.page.margins.left, boxY, pageWidth, 34, 10).fillAndStroke(panel, border);
      doc.fillColor(titleColor).font('Helvetica-Bold').fontSize(11).text(group.heading, doc.page.margins.left + 12, boxY + 9, {
        width: pageWidth * 0.5,
      });
      doc.fillColor(muted).font('Helvetica').fontSize(9).text(group.meta, doc.page.margins.left + 12, boxY + 21, {
        width: pageWidth * 0.5,
      });
      doc.fillColor(titleColor).font('Helvetica-Bold').fontSize(9).text(`Entrada ${fmtValor(group.entrada)}`, doc.page.margins.left + pageWidth - 220, boxY + 10, {
        width: 100,
        align: 'right',
      });
      doc.fillColor(titleColor).font('Helvetica-Bold').fontSize(9).text(`Saida ${fmtValor(group.saida)}`, doc.page.margins.left + pageWidth - 110, boxY + 10, {
        width: 98,
        align: 'right',
      });
      doc.restore();
      doc.y = boxY + 42;

      group.itens.forEach((it, itemIndex) => {
        const descricao = `${String(index + 1).padStart(2, '0')}.${String(itemIndex + 1).padStart(2, '0')}  ${it.principal}`;
        const valores = `Ent ${fmtValor(it.entrada)}  |  Sai ${fmtValor(it.saida)}`;
        drawRow(descricao, valores, tone === 'danger' ? 'danger' : 'default');
        if (it.secundario) {
          ensureSpace(20);
          doc.fillColor(muted).font('Helvetica').fontSize(8.5).text(it.secundario, doc.page.margins.left + 12, doc.y - 4, {
            width: pageWidth - 24,
          });
          doc.moveDown(0.4);
        }
        if (it.documento) {
          ensureSpace(18);
          doc.fillColor('#475569').font('Helvetica-Oblique').fontSize(8.5).text(`Doc: ${it.documento}`, doc.page.margins.left + 12, doc.y - 2, {
            width: pageWidth - 24,
          });
          doc.moveDown(0.5);
        }
      });
      doc.moveDown(0.3);
    });
  };

  const statusGeral = tudoConciliado ? 'CONCILIACAO OK' : `${totalDiv} DIVERGENCIA(S) IDENTIFICADA(S)`;
  const statusDetalhe = tudoConciliado
    ? 'Nenhuma divergencia foi encontrada nesta conciliacao.'
    : 'Encaminhar itens sinalizados para revisao financeira.';

  doc.save();
  doc.roundedRect(doc.page.margins.left, doc.page.margins.top, pageWidth, 84, 16).fillAndStroke('#0F172A', '#0F172A');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text('Relatorio de Conciliacao Bancaria', doc.page.margins.left + 18, doc.page.margins.top + 16, {
    width: pageWidth - 160,
  });
  doc.fillColor('#CBD5E1').font('Helvetica').fontSize(10).text(`Emitido em ${dataRelatorio}`, doc.page.margins.left + 18, doc.page.margins.top + 44);
  doc.fillColor('#E2E8F0').font('Helvetica').fontSize(10).text(`${item.empresa}  |  Semana ${item.semanaInicio} a ${item.semanaFim}`, doc.page.margins.left + 18, doc.page.margins.top + 59, {
    width: pageWidth - 180,
  });
  doc.roundedRect(doc.page.margins.left + pageWidth - 158, doc.page.margins.top + 18, 140, 42, 12).fillAndStroke(accentSoft, accentSoft);
  doc.fillColor(accent).font('Helvetica-Bold').fontSize(10).text(statusGeral, doc.page.margins.left + pageWidth - 148, doc.page.margins.top + 28, {
    width: 120,
    align: 'center',
  });
  doc.fillColor(accent).font('Helvetica').fontSize(8.5).text(statusDetalhe, doc.page.margins.left + pageWidth - 148, doc.page.margins.top + 42, {
    width: 120,
    align: 'center',
  });
  doc.restore();
  doc.y = doc.page.margins.top + 100;

  sectionTitle(
    'Resumo executivo',
    'Panorama geral da conciliacao',
    'Visao consolidada para leitura rapida do financeiro antes de entrar no detalhamento.'
  );

  const cardGap = 10;
  const cardWidth = (pageWidth - cardGap * 3) / 4;
  const cardY = doc.y;
  drawMetricCard(doc.page.margins.left, cardY, cardWidth, 68, 'Total de divergencias', String(totalDiv), totalDiv === 0 ? 'success' : 'danger');
  drawMetricCard(doc.page.margins.left + cardWidth + cardGap, cardY, cardWidth, 68, 'Divergente banco', String(divergenteBanco.length), divergenteBanco.length > 0 ? 'danger' : 'neutral');
  drawMetricCard(doc.page.margins.left + (cardWidth + cardGap) * 2, cardY, cardWidth, 68, 'Nao encontrado', String(naoEncontrado.length), naoEncontrado.length > 0 ? 'danger' : 'neutral');
  drawMetricCard(doc.page.margins.left + (cardWidth + cardGap) * 3, cardY, cardWidth, 68, 'Pendentes internos', String(item.resumo.pendentes), item.resumo.pendentes > 0 ? 'danger' : 'success');
  doc.y = cardY + 82;

  sectionTitle(
    'Impacto financeiro',
    'Saldos associados as divergencias',
    'Entradas e saidas associadas aos itens que exigem revisao manual.'
  );

  const impactWidth = (pageWidth - 10) / 2;
  const impactY = doc.y;
  drawMetricCard(doc.page.margins.left, impactY, impactWidth, 66, 'Divergente banco', `Ent ${fmtValor(totalDivEntrada)} | Sai ${fmtValor(totalDivSaida)}`, totalDivEntrada !== 0 || totalDivSaida !== 0 ? 'danger' : 'neutral');
  drawMetricCard(doc.page.margins.left + impactWidth + 10, impactY, impactWidth, 66, 'Nao encontrado no sistema', `Ent ${fmtValor(totalNaoEncEntrada)} | Sai ${fmtValor(totalNaoEncSaida)}`, totalNaoEncEntrada !== 0 || totalNaoEncSaida !== 0 ? 'danger' : 'neutral');
  doc.y = impactY + 80;

  drawRow('Conciliados por soma', String(conciliadoSoma), conciliadoSoma > 0 ? 'success' : 'default');
  drawRow('Match exato', String(conciliadoExato), conciliadoExato > 0 ? 'success' : 'default');
  drawRow('Status da conciliacao', item.status, item.status === 'FINALIZADO' ? 'success' : 'default');

  const buildPdfItem = (it: typeof divergenteBanco[number]) => {
    const secundarioBase =
      it.historicoSistema && it.dataSistema
        ? `Sistema ${it.dataSistema} | ${String(it.historicoSistema).substring(0, 90)}`
        : it.historicoSistema
          ? `Sistema | ${String(it.historicoSistema).substring(0, 90)}`
          : it.dataSistema
            ? `Sistema ${it.dataSistema}`
            : null;

    return {
      principal: `${it.dataBanco || '-'}  |  ${String(it.historicoBanco || 'Sem historico').substring(0, 90)}`,
      ...(secundarioBase ? { secundario: secundarioBase } : {}),
      entrada: parseNum(it.entradaBancoCentavos),
      saida: parseNum(it.saidaBancoCentavos),
      ...(it.documentoBanco ? { documento: String(it.documentoBanco).substring(0, 120) } : {}),
    };
  };

  const gruposDivergentes = gruposDiv.map((g) => ({
    heading: g.banco || 'Banco nao identificado',
    meta: `Data ${g.data || '-'} | ${g.itens.length} lancamento(s)`,
    entrada: g.itens.reduce((acc, it) => acc + parseNum(it.entradaBancoCentavos), 0),
    saida: g.itens.reduce((acc, it) => acc + parseNum(it.saidaBancoCentavos), 0),
    itens: g.itens.map(buildPdfItem),
  }));

  const gruposNaoEncontrados = Array.from(naoEncontradoPorBanco.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([banco, itens]) => ({
      heading: banco || 'Banco nao identificado',
      meta: `${itens.length} lancamento(s) presentes no extrato e ausentes no sistema`,
      entrada: itens.reduce((acc, it) => acc + parseNum(it.entradaBancoCentavos), 0),
      saida: itens.reduce((acc, it) => acc + parseNum(it.saidaBancoCentavos), 0),
      itens: itens.map(buildPdfItem),
    }));

  renderItemList(
    `Secao 1 - Valores divergentes (${divergenteBanco.length})`,
    'Linhas do extrato bancario que nao encontraram par exato no sistema.',
    gruposDivergentes,
    'danger'
  );

  renderItemList(
    `Secao 2 - Nao encontrado no sistema (${naoEncontrado.length})`,
    'Lancamentos presentes no extrato bancario que ainda nao possuem correspondencia no sistema.',
    gruposNaoEncontrados,
    'neutral'
  );

  ensureSpace(70);
  doc.moveDown(0.5);
  const fechamentoY = doc.y;
  doc.roundedRect(doc.page.margins.left, fechamentoY, pageWidth, 54, 12).fillAndStroke('#F8FAFC', border);
  doc.fillColor(titleColor).font('Helvetica-Bold').fontSize(12).text('Fechamento do relatorio', doc.page.margins.left + 14, fechamentoY + 12);
  doc.fillColor(muted).font('Helvetica').fontSize(9.5).text(
    tudoConciliado
      ? 'A conciliacao foi concluida sem divergencias pendentes entre extrato bancario e sistema.'
      : `${totalDiv} divergencia(s) foram identificadas. Revise os grupos acima antes do fechamento definitivo da semana.`,
    doc.page.margins.left + 14,
    fechamentoY + 28,
    { width: pageWidth - 28 }
  );

  const range = doc.bufferedPageRange();
  for (let pageIndex = 0; pageIndex < range.count; pageIndex += 1) {
    doc.switchToPage(pageIndex);
    const footerY = doc.page.height - doc.page.margins.bottom + 6;
    doc.font('Helvetica').fontSize(8).fillColor(muted).text(
      `JAPHub | Conciliacao ${item.id}`,
      doc.page.margins.left,
      footerY,
      { width: pageWidth / 2 }
    );
    doc.text(
      `Pagina ${pageIndex + 1} de ${range.count}`,
      doc.page.margins.left + pageWidth / 2,
      footerY,
      { width: pageWidth / 2, align: 'right' }
    );
  }

  doc.end();
});

router.get('/contas', async (req: Request, res: Response) => {
  const empresaRaw = typeof req.query['empresa'] === 'string' ? req.query['empresa'] : undefined;
  const empresa = empresaRaw === 'JAPURA' || empresaRaw === 'MSM' ? empresaRaw : undefined;
  res.json({ success: true, data: await getContasMapeamento(empresa) });
});

router.get('/regras', async (_req: Request, res: Response) => {
  res.json({ success: true, data: await getRegrasAutoClassificacao() });
});

router.post('/regras', async (req: Request, res: Response) => {
  const body = req.body as { empresa?: 'JAPURA' | 'MSM'; padrao?: string; classificacao?: string };
  if (!body?.padrao || !body?.classificacao) {
    res.status(400).json({ success: false, message: 'padrao e classificacao são obrigatórios' });
    return;
  }
  const item = await createRegraAutoClassificacao({
    ...(body.empresa ? { empresa: body.empresa } : {}),
    padrao: body.padrao,
    classificacao: body.classificacao,
  });
  res.json({ success: true, data: item });
});

export default router;

