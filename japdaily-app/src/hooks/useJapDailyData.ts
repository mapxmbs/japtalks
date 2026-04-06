import { useState, useEffect, useCallback, useRef } from 'react';
import {
  japdailyApi,
  type DailyTaskData,
  type ExecutiveDashboardResponse,
  type AreaDetailData,
  type TeamMemberData,
  type TeamDashboardResponse,
  type MeetingData,

  type AlertData,
  type MyDayData,
  type DailyAreaData,
  type OrgBoardData,
  type OrgBoardDetailData,
  type OrgDelegationHubRow,
} from '../services/japdailyApi';

const apiCache = new Map<string, { data: unknown; ts: number }>();
const DEFAULT_TTL = 30_000;
const inflight = new Map<string, Promise<unknown>>();

function getCached<T>(key: string, ttl: number): T | undefined {
  const entry = apiCache.get(key);
  if (entry && Date.now() - entry.ts < ttl) return entry.data as T;
  return undefined;
}

/** Dados em cache mesmo após expirar o TTL (stale-while-revalidate). */
function peekCached<T>(key: string): T | undefined {
  const entry = apiCache.get(key);
  return entry ? (entry.data as T) : undefined;
}

function setCache(key: string, data: unknown) {
  apiCache.set(key, { data, ts: Date.now() });
}

export function invalidateCache(prefix?: string) {
  if (!prefix) { apiCache.clear(); return; }
  for (const key of apiCache.keys()) {
    if (key.startsWith(prefix)) apiCache.delete(key);
  }
}

/**
 * Pré-carrega endpoints usados em várias abas para reduzir espera ao trocar de seção.
 * Não bloqueia a UI; falhas são ignoradas.
 */
export function warmJapDailySessionCache(opts: { canAccess: boolean; canAccessExecutive?: boolean }) {
  if (!opts.canAccess) return;
  const tasks: Promise<unknown>[] = [];
  if (!apiCache.has('areas')) tasks.push(japdailyApi.getAreas().then(d => { setCache('areas', d); }));
  if (!apiCache.has('my-day')) tasks.push(japdailyApi.getMyDay().then(d => { setCache('my-day', d); }));
  if (opts.canAccessExecutive && !apiCache.has('exec-dash-v2')) {
    tasks.push(japdailyApi.getExecutiveDashboard().then(d => { setCache('exec-dash-v2', d); }));
  }
  if (tasks.length === 0) return;
  void Promise.allSettled(tasks);
}

function useApiData<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
  options?: { cacheKey?: string; ttl?: number },
) {
  const cacheKey = options?.cacheKey;
  const ttl = options?.ttl ?? DEFAULT_TTL;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const cacheKeyRef = useRef(cacheKey);
  cacheKeyRef.current = cacheKey;
  const dataRef = useRef<T | null>(null);
  /** Evita mostrar dados do recurso anterior ao trocar de id (ex.: outro quadro). */
  const lastDataKeyRef = useRef<string | undefined>(undefined);

  const reload = useCallback(async () => {
    const key = cacheKeyRef.current;

    if (key && inflight.has(key)) {
      try {
        const result = await inflight.get(key) as T;
        setData(result);
        dataRef.current = result;
        setLoading(false);
        lastDataKeyRef.current = key;
      } catch {
        setLoading(false);
      }
      return;
    }

    const keyChanged = key !== undefined && key !== lastDataKeyRef.current;
    if (keyChanged) {
      setData(null);
      dataRef.current = null;
      setLoading(true);
    } else if (dataRef.current == null) {
      setLoading(true);
    }

    setError(null);
    const promise = fetcherRef.current();
    if (key) inflight.set(key, promise);

    try {
      const result = await promise;
      setData(result);
      dataRef.current = result;
      if (key) {
        setCache(key, result);
        lastDataKeyRef.current = key;
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Erro ao carregar dados.');
      setData(null);
      dataRef.current = null;
      if (key) lastDataKeyRef.current = undefined;
    } finally {
      setLoading(false);
      if (key) inflight.delete(key);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (!cacheKey) {
      void reload();
      return;
    }

    const fresh = getCached<T>(cacheKey, ttl);
    const stale = peekCached<T>(cacheKey);
    const next = fresh ?? stale ?? null;

    setData(next);
    dataRef.current = next;
    setLoading(!next);
    setError(null);

    if (next) {
      lastDataKeyRef.current = cacheKey;
    } else {
      lastDataKeyRef.current = undefined;
    }

    if (fresh) {
      return;
    }

    void reload();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, ttl, reload]);

  return { data, loading, error, reload, setData };
}

// ── Hooks ────────────────────────────────────────────────────────────────────

export function useAreas() {
  return useApiData<DailyAreaData[]>(() => japdailyApi.getAreas(), [], { cacheKey: 'areas', ttl: 120_000 });
}

export function useExecutiveDashboard() {
  return useApiData<ExecutiveDashboardResponse>(() => japdailyApi.getExecutiveDashboard(), [], { cacheKey: 'exec-dash-v2', ttl: 180_000 });
}

export function useAreaDetail(areaId: string) {
  return useApiData<AreaDetailData>(() => japdailyApi.getAreaDetail(areaId), [areaId], { cacheKey: `area-${areaId}` });
}

export function useTeamDashboard(areaId?: string) {
  return useApiData<TeamDashboardResponse>(() => japdailyApi.getTeamDashboard(areaId), [areaId], { cacheKey: `team-${areaId ?? 'all'}` });
}

export function useJapDailyTasks(params?: Record<string, string>) {
  const key = params ? JSON.stringify(params) : '';
  return useApiData<{ data: DailyTaskData[]; total: number }>(
    () => japdailyApi.getTasks(params),
    [key],
    { cacheKey: `tasks-${key}` },
  );
}

export function useMyDay() {
  return useApiData<MyDayData>(() => japdailyApi.getMyDay(), [], { cacheKey: 'my-day' });
}

export function useJapDailyMeetings(params?: Record<string, string>) {
  const key = params ? JSON.stringify(params) : '';
  return useApiData<MeetingData[]>(() => japdailyApi.getMeetings(params), [key], { cacheKey: `meetings-${key}` });
}


export function useJapDailyAlerts(params?: Record<string, string>) {
  const key = params ? JSON.stringify(params) : '';
  return useApiData<AlertData[]>(() => japdailyApi.getAlerts(params), [key], { cacheKey: `alerts-${key}` });
}

export function useMyAlerts() {
  return useApiData<AlertData[]>(() => japdailyApi.getMyAlerts(), [], { cacheKey: 'my-alerts' });
}

export function useOrganizerBoards() {
  return useApiData<OrgBoardData[]>(() => japdailyApi.getOrganizerBoards(), [], { cacheKey: 'org-boards', ttl: 120_000 });
}

export function useOrganizerBoardDetail(boardId: string | null) {
  return useApiData<OrgBoardDetailData>(
    () => boardId ? japdailyApi.getOrganizerBoard(boardId) : Promise.reject(new Error('no boardId')),
    [boardId],
    { cacheKey: boardId ? `org-board-${boardId}` : undefined, ttl: 120_000 },
  );
}

export function useDelegationsIncoming() {
  return useApiData<OrgDelegationHubRow[]>(() => japdailyApi.getDelegationsIncoming(), [], { cacheKey: 'del-incoming', ttl: 60_000 });
}

export function useDelegationsOutgoing() {
  return useApiData<OrgDelegationHubRow[]>(() => japdailyApi.getDelegationsOutgoing(), [], { cacheKey: 'del-outgoing', ttl: 60_000 });
}

const usersCache: { data: { id: string; name: string; email: string }[] | null; ts: number } = { data: null, ts: 0 };
const USERS_TTL = 120_000;

export function useUsers() {
  const [users, setUsers] = useState<{ id: string; name: string; email: string }[]>(
    usersCache.data && Date.now() - usersCache.ts < USERS_TTL ? usersCache.data : [],
  );
  const [loading, setLoading] = useState(!usersCache.data || Date.now() - usersCache.ts >= USERS_TTL);

  useEffect(() => {
    if (usersCache.data && Date.now() - usersCache.ts < USERS_TTL) {
      setUsers(usersCache.data);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    japdailyApi.getUsers().then(data => {
      if (cancelled) return;
      usersCache.data = data;
      usersCache.ts = Date.now();
      setUsers(data);
    }).catch(() => {}).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return { users, loading };
}

export function useBoardDelegationsIncoming(boardId: string) {
  return useApiData<OrgDelegationHubRow[]>(
    () => japdailyApi.getBoardDelegationsIncoming(boardId),
    [boardId],
    { cacheKey: `board-del-in-${boardId}`, ttl: 60_000 },
  );
}
