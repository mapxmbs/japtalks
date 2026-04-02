import { useState, useEffect, useCallback, useRef } from 'react';
import {
  japdailyApi,
  type DailyTaskData,
  type AreaMetricsData,
  type AreaDetailData,
  type TeamMemberData,
  type MeetingData,
  type DeliberationData,
  type AlertData,
  type MyDayData,
  type DailyAreaData,
  type OrgBoardData,
  type OrgBoardDetailData,
} from '../services/japdailyApi';

function useApiData<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      setData(result);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Erro ao carregar dados.');
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { reload(); }, [reload]);

  return { data, loading, error, reload, setData };
}

// ── Hooks ────────────────────────────────────────────────────────────────────

export function useAreas() {
  return useApiData<DailyAreaData[]>(() => japdailyApi.getAreas());
}

export function useExecutiveDashboard() {
  return useApiData<AreaMetricsData[]>(() => japdailyApi.getExecutiveDashboard());
}

export function useAreaDetail(areaId: string) {
  return useApiData<AreaDetailData>(() => japdailyApi.getAreaDetail(areaId), [areaId]);
}

export function useTeamDashboard(areaId?: string) {
  return useApiData<TeamMemberData[]>(() => japdailyApi.getTeamDashboard(areaId), [areaId]);
}

export function useJapDailyTasks(params?: Record<string, string>) {
  const key = params ? JSON.stringify(params) : '';
  return useApiData<{ data: DailyTaskData[]; total: number }>(
    () => japdailyApi.getTasks(params),
    [key],
  );
}

export function useMyDay() {
  return useApiData<MyDayData>(() => japdailyApi.getMyDay());
}

export function useJapDailyMeetings(params?: Record<string, string>) {
  const key = params ? JSON.stringify(params) : '';
  return useApiData<MeetingData[]>(() => japdailyApi.getMeetings(params), [key]);
}

export function useJapDailyDeliberations(params?: Record<string, string>) {
  const key = params ? JSON.stringify(params) : '';
  return useApiData<DeliberationData[]>(() => japdailyApi.getDeliberations(params), [key]);
}

export function useJapDailyAlerts(params?: Record<string, string>) {
  const key = params ? JSON.stringify(params) : '';
  return useApiData<AlertData[]>(() => japdailyApi.getAlerts(params), [key]);
}

export function useMyAlerts() {
  return useApiData<AlertData[]>(() => japdailyApi.getMyAlerts());
}

export function useOrganizerBoards() {
  return useApiData<OrgBoardData[]>(() => japdailyApi.getOrganizerBoards());
}

export function useOrganizerBoardDetail(boardId: string | null) {
  return useApiData<OrgBoardDetailData>(
    () => boardId ? japdailyApi.getOrganizerBoard(boardId) : Promise.reject('no boardId'),
    [boardId],
  );
}
