import axios from 'axios';
import { getToken, APP_CONFIG } from '@japhub/shared';

export type AuditAction = 'create' | 'update' | 'delete';
export type AuditResource = 'cobrador' | 'colaborador' | 'titulo' | 'aviso' | 'relatorio' | 'permissao' | 'meta' | 'regra';

export interface FinanceAuditEntry {
  id: string;
  userId: string;
  userName: string;
  action: AuditAction;
  resourceType: AuditResource;
  resourceId: string;
  resourceLabel: string;
  details: Record<string, unknown>;
  timestamp: string;
}

export interface AuditFilters {
  resourceType?: AuditResource;
  action?: AuditAction;
  userId?: string;
  startDate?: string;
  endDate?: string;
}

// ---------------------------------------------------------------------------
// API setup (mesmo padrão de japBudgetApi)
// ---------------------------------------------------------------------------

let API_BASE_URL = APP_CONFIG.IS_DEVELOPMENT
  ? undefined
  : (import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL);
if (API_BASE_URL?.endsWith('/api')) API_BASE_URL = API_BASE_URL.slice(0, -4);

const api = axios.create({
  ...(API_BASE_URL && { baseURL: API_BASE_URL }),
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

// ---------------------------------------------------------------------------
// Backend → Frontend mapping
// ---------------------------------------------------------------------------

interface GovernanceAuditApiEntry {
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  justification: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
}

const ACTION_MAP: Record<string, AuditAction> = {
  create: 'create', created: 'create',
  update: 'update', updated: 'update',
  delete: 'delete', deleted: 'delete', removed: 'delete',
};

const RESOURCE_MAP: Record<string, AuditResource> = {
  cobrador: 'cobrador',
  colaborador: 'colaborador',
  titulo: 'titulo',
  aviso: 'aviso',
  relatorio: 'relatorio',
  permissao: 'permissao',
  meta: 'meta',
  regra: 'regra',
  cost_center: 'meta',
  department: 'colaborador',
  policy: 'regra',
  liquidity_policy: 'regra',
  budget: 'meta',
};

function mapAction(raw: string): AuditAction {
  const lower = raw.toLowerCase();
  if (ACTION_MAP[lower]) return ACTION_MAP[lower];
  if (lower.includes('create') || lower.includes('created')) return 'create';
  if (lower.includes('delete') || lower.includes('removed') || lower.includes('reject')) return 'delete';
  return 'update';
}

function mapResourceType(raw: string): AuditResource {
  const lower = raw.toLowerCase();
  return RESOURCE_MAP[lower] ?? 'regra';
}

function buildDetails(entry: GovernanceAuditApiEntry): Record<string, unknown> {
  const details: Record<string, unknown> = {};
  if (entry.before) details.antes = entry.before;
  if (entry.after) details.depois = entry.after;
  if (entry.justification) details.justificativa = entry.justification;
  if (Object.keys(details).length === 0 && entry.before == null && entry.after == null) {
    return {};
  }
  return details;
}

function buildResourceLabel(entry: GovernanceAuditApiEntry): string {
  if (entry.justification) return entry.justification;
  const after = entry.after as Record<string, unknown> | null;
  if (after?.name) return String(after.name);
  if (entry.resourceId) return `${entry.resourceType} #${entry.resourceId.slice(0, 8)}`;
  return entry.action;
}

function mapApiEntry(entry: GovernanceAuditApiEntry): FinanceAuditEntry {
  return {
    id: entry.id,
    userId: entry.userId,
    userName: entry.user?.name ?? 'Usuário desconhecido',
    action: mapAction(entry.action),
    resourceType: mapResourceType(entry.resourceType),
    resourceId: entry.resourceId ?? '',
    resourceLabel: buildResourceLabel(entry),
    details: buildDetails(entry),
    timestamp: entry.createdAt,
  };
}

// ---------------------------------------------------------------------------
// Mock fallback
// ---------------------------------------------------------------------------

const now = Date.now();
const h = (hours: number) => new Date(now - hours * 3600_000).toISOString();
const d = (days: number) => new Date(now - days * 86400_000).toISOString();

const MOCK_AUDIT_LOGS: FinanceAuditEntry[] = [
  { id: 'a1', userId: 'u1', userName: 'Maria Santos', action: 'update', resourceType: 'meta', resourceId: 'c2', resourceLabel: 'Meta de João Pereira', details: { de: 100_000, para: 120_000 }, timestamp: h(0.5) },
  { id: 'a2', userId: 'u3', userName: 'Admin Financeiro', action: 'create', resourceType: 'aviso', resourceId: 'av10', resourceLabel: 'Novo prazo de cobrança', details: { titulo: 'Novo prazo de cobrança' }, timestamp: h(1) },
  { id: 'a3', userId: 'u1', userName: 'Maria Santos', action: 'update', resourceType: 'cobrador', resourceId: 'c5', resourceLabel: 'Fernanda Lopes', details: { campo: 'status', de: 'ativo', para: 'inativo' }, timestamp: h(2) },
  { id: 'a4', userId: 'u2', userName: 'João Pereira', action: 'create', resourceType: 'titulo', resourceId: 't100', resourceLabel: 'NF 2024-1523', details: { cliente: 'Bemol Comércio', valor: 45_200 }, timestamp: h(3) },
  { id: 'a5', userId: 'u3', userName: 'Admin Financeiro', action: 'update', resourceType: 'permissao', resourceId: 'p1', resourceLabel: 'Permissão de Ana Costa', details: { permissao: 'exportData', de: false, para: true }, timestamp: h(5) },
  { id: 'a6', userId: 'u1', userName: 'Maria Santos', action: 'delete', resourceType: 'aviso', resourceId: 'av5', resourceLabel: 'Aviso antigo - Q1 2025', details: {}, timestamp: h(8) },
  { id: 'a7', userId: 'u4', userName: 'Carlos Mendes', action: 'update', resourceType: 'cobrador', resourceId: 'c3', resourceLabel: 'Ana Costa', details: { campo: 'meta', de: 80_000, para: 100_000 }, timestamp: h(12) },
  { id: 'a8', userId: 'u3', userName: 'Admin Financeiro', action: 'create', resourceType: 'colaborador', resourceId: 'col8', resourceLabel: 'Lucas Ferreira', details: { cargo: 'Cobrador', email: 'lucas@empresa.com' }, timestamp: d(1) },
  { id: 'a9', userId: 'u1', userName: 'Maria Santos', action: 'update', resourceType: 'regra', resourceId: 'r2', resourceLabel: 'Regra de performance mínima', details: { campo: 'limiar', de: 60, para: 65 }, timestamp: d(1.5) },
  { id: 'a10', userId: 'u2', userName: 'João Pereira', action: 'delete', resourceType: 'titulo', resourceId: 't88', resourceLabel: 'NF 2024-0932', details: { motivo: 'Cancelamento do cliente' }, timestamp: d(2) },
  { id: 'a11', userId: 'u3', userName: 'Admin Financeiro', action: 'update', resourceType: 'aviso', resourceId: 'av3', resourceLabel: 'Metas Q2 2026', details: { campo: 'conteudo', resumo: 'Atualizado valores de referência' }, timestamp: d(2) },
  { id: 'a12', userId: 'u4', userName: 'Carlos Mendes', action: 'create', resourceType: 'relatorio', resourceId: 'rel5', resourceLabel: 'Relatório mensal Mar/2026', details: { tipo: 'mensal', periodo: '2026-03' }, timestamp: d(3) },
  { id: 'a13', userId: 'u1', userName: 'Maria Santos', action: 'update', resourceType: 'cobrador', resourceId: 'c1', resourceLabel: 'Maria Santos', details: { campo: 'avatar', resumo: 'Foto atualizada' }, timestamp: d(4) },
  { id: 'a14', userId: 'u3', userName: 'Admin Financeiro', action: 'delete', resourceType: 'colaborador', resourceId: 'col3', resourceLabel: 'Pedro Silva', details: { motivo: 'Desligamento' }, timestamp: d(5) },
  { id: 'a15', userId: 'u2', userName: 'João Pereira', action: 'create', resourceType: 'titulo', resourceId: 't120', resourceLabel: 'NF 2024-1680', details: { cliente: 'Magazine Luiza', valor: 78_900 }, timestamp: d(6) },
  { id: 'a16', userId: 'u1', userName: 'Maria Santos', action: 'update', resourceType: 'permissao', resourceId: 'p4', resourceLabel: 'Permissão de Roberto Almeida', details: { permissao: 'manageMetas', de: false, para: true }, timestamp: d(7) },
  { id: 'a17', userId: 'u3', userName: 'Admin Financeiro', action: 'create', resourceType: 'regra', resourceId: 'r5', resourceLabel: 'Regra de comissão escalonada', details: { descricao: 'Comissão cresce com performance' }, timestamp: d(8) },
  { id: 'a18', userId: 'u4', userName: 'Carlos Mendes', action: 'update', resourceType: 'meta', resourceId: 'c6', resourceLabel: 'Meta de Roberto Almeida', details: { de: 140_000, para: 160_000 }, timestamp: d(10) },
];

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function getRecentAuditLogs(limit = 5): Promise<FinanceAuditEntry[]> {
  try {
    const { data } = await api.get<{
      success: boolean;
      data?: GovernanceAuditApiEntry[];
    }>('/api/governance/audit', { params: { limit, page: 1 } });

    if (data.success && Array.isArray(data.data) && data.data.length > 0) {
      return data.data.map(mapApiEntry);
    }
    return MOCK_AUDIT_LOGS.slice(0, limit);
  } catch {
    return MOCK_AUDIT_LOGS.slice(0, limit);
  }
}

export async function getAuditLogs(filters?: AuditFilters): Promise<FinanceAuditEntry[]> {
  try {
    const params: Record<string, string | number> = { limit: 100 };
    if (filters?.resourceType) params.resourceType = filters.resourceType;
    if (filters?.action) params.action = filters.action;
    if (filters?.userId) params.userId = filters.userId;
    if (filters?.startDate) params.startDate = filters.startDate;
    if (filters?.endDate) params.endDate = filters.endDate;

    const { data } = await api.get<{
      success: boolean;
      data?: GovernanceAuditApiEntry[];
    }>('/api/governance/audit', { params });

    if (data.success && Array.isArray(data.data) && data.data.length > 0) {
      const mapped = data.data.map(mapApiEntry);

      if (filters) {
        return mapped.filter((entry) => {
          if (filters.resourceType && entry.resourceType !== filters.resourceType) return false;
          if (filters.action && entry.action !== filters.action) return false;
          if (filters.userId && entry.userId !== filters.userId) return false;
          return true;
        });
      }
      return mapped;
    }

    return applyLocalFilters(MOCK_AUDIT_LOGS, filters);
  } catch {
    return applyLocalFilters(MOCK_AUDIT_LOGS, filters);
  }
}

function applyLocalFilters(logs: FinanceAuditEntry[], filters?: AuditFilters): FinanceAuditEntry[] {
  if (!filters) return logs;
  return logs.filter((entry) => {
    if (filters.resourceType && entry.resourceType !== filters.resourceType) return false;
    if (filters.action && entry.action !== filters.action) return false;
    if (filters.userId && entry.userId !== filters.userId) return false;
    if (filters.startDate && entry.timestamp < filters.startDate) return false;
    if (filters.endDate && entry.timestamp > filters.endDate) return false;
    return true;
  });
}

export function getActionLabel(action: AuditAction): string {
  switch (action) {
    case 'create': return 'Criou';
    case 'update': return 'Alterou';
    case 'delete': return 'Removeu';
  }
}

export function getResourceLabel(type: AuditResource): string {
  switch (type) {
    case 'cobrador': return 'Cobrador';
    case 'colaborador': return 'Colaborador';
    case 'titulo': return 'Título';
    case 'aviso': return 'Aviso';
    case 'relatorio': return 'Relatório';
    case 'permissao': return 'Permissão';
    case 'meta': return 'Meta';
    case 'regra': return 'Regra';
  }
}
