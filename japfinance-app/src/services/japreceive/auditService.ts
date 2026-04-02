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
    return [];
  } catch {
    return [];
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

    return [];
  } catch {
    return [];
  }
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
