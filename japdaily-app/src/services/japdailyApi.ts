import axios from 'axios';
import { apiUrl, getToken } from '@japhub/shared';

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}` };
}

const TIMEOUT = 15_000;

// ── Types ────────────────────────────────────────────────────────────────────

export interface DailyAreaData {
  id: string;
  label: string;
  gestorTipo: string;
  managerId: string | null;
  isActive: boolean;
  manager: { id: string; name: string; email: string } | null;
}

export interface DailyTaskData {
  id: string;
  title: string;
  description: string | null;
  areaId: string;
  status: string;
  priority: string;
  complexity: string;
  origin: string;
  tags: string[];
  dueDate: string | null;
  assignedToId: string | null;
  createdById: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  area: { id: string; label: string };
  assignedTo: { id: string; name: string; email: string } | null;
  createdBy: { id: string; name: string };
}

export interface AreaMetricsData {
  area: string;
  areaId: string;
  score: number;
  weekTrend: number;
  totalTasks: number;
  completed: number;
  overdue: number;
  blocked: number;
  inProgress: number;
  alertCount: number;
  topAlert: string;
}

export interface TeamMemberData {
  id: string;
  name: string;
  role: string;
  avatar: string;
  score: number;
  weekTrend: number;
  totalTasks: number;
  completed: number;
  inProgress: number;
  overdue: number;
  blocked: number;
}

export interface MeetingData {
  id: string;
  title: string;
  areaId: string;
  date: string;
  time: string;
  duration: string;
  status: string;
  recordingUrl: string | null;
  transcriptionText: string | null;
  ataContent: string | null;
  ataGeneratedAt: string | null;
  createdById: string;
  createdAt: string;
  area: { id: string; label: string };
  createdBy: { id: string; name: string };
  participants: { userId: string; user: { id: string; name: string } }[];
  tasks: { taskId: string; task: { id: string; title: string } }[];
}

export interface DeliberationData {
  id: string;
  title: string;
  description: string | null;
  areaId: string;
  date: string;
  status: string;
  responsibleId: string;
  deadline: string | null;
  createdAt: string;
  area: { id: string; label: string };
  responsible: { id: string; name: string };
  createdBy: { id: string; name: string };
  votes: { id: string; vote: string; voter: { id: string; name: string } }[];
}

export interface AlertData {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string | null;
  personId: string;
  areaId: string;
  taskId: string | null;
  status: string;
  silencedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  person: { id: string; name: string };
  area: { id: string; label: string };
  silencedBy: { id: string; name: string } | null;
}

export interface AreaDetailData {
  area: { id: string; label: string; gestorTipo: string; manager: { id: string; name: string; email: string } | null };
  metrics: { score: number; weekTrend: number; totalTasks: number; completed: number; overdue: number; blocked: number; inProgress: number; open: number; awaiting: number; alertCount: number };
  members: { id: string; name: string; email: string; avatar: string; score: number; totalTasks: number; completed: number; inProgress: number; overdue: number; blocked: number }[];
  tasks: DailyTaskData[];
  alerts: AlertData[];
  recentHistory: { id: string; taskId: string; fromStatus: string; toStatus: string; changedAt: string; task: { id: string; title: string }; changedBy: { id: string; name: string } }[];
  meetings: { id: string; title: string; date: string; time: string; duration: string; status: string; area: { id: string; label: string }; participants: { userId: string; user: { id: string; name: string } }[] }[];
}

export interface MyDayData {
  score: number;
  weekTrend: number;
  completedToday: number;
  dueToday: number;
  tasks: DailyTaskData[];
  areaScores: { areaId: string; areaLabel: string; score: number }[];
}

// ── API ──────────────────────────────────────────────────────────────────────

export const japdailyApi = {
  // Areas
  async getAreas(): Promise<DailyAreaData[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/areas'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getAreaMetrics(areaId: string): Promise<AreaMetricsData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/areas/${areaId}/metrics`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Tasks
  async getTasks(params?: Record<string, string>): Promise<{ data: DailyTaskData[]; total: number }> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    const { data } = await axios.get(apiUrl.build(`/japdaily/tasks${qs}`), { headers: authHeaders(), timeout: TIMEOUT });
    return { data: data.data, total: data.total };
  },

  async getTask(id: string): Promise<DailyTaskData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/tasks/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createTask(body: {
    title: string;
    description?: string;
    areaId: string;
    priority?: string;
    complexity?: string;
    dueDate?: string;
    assignedToId?: string;
    tags?: string[];
    origin?: string;
  }): Promise<DailyTaskData> {
    const { data } = await axios.post(apiUrl.build('/japdaily/tasks'), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateTask(id: string, body: Record<string, unknown>): Promise<DailyTaskData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/tasks/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async transitionTaskStatus(id: string, status: string, payload?: { conclusionText?: string; blockReason?: string }): Promise<DailyTaskData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/tasks/${id}/status`), { status, ...payload }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteTask(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/tasks/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Dashboard
  async getExecutiveDashboard(): Promise<AreaMetricsData[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/dashboard/executive'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getAreaDetail(areaId: string): Promise<AreaDetailData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/dashboard/area/${areaId}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getTeamDashboard(areaId?: string): Promise<TeamMemberData[]> {
    const qs = areaId ? `?areaId=${areaId}` : '';
    const { data } = await axios.get(apiUrl.build(`/japdaily/dashboard/team${qs}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Scores
  async getMyDay(): Promise<MyDayData> {
    const { data } = await axios.get(apiUrl.build('/japdaily/scores/my-day'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Meetings
  async getMeetings(params?: Record<string, string>): Promise<MeetingData[]> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    const { data } = await axios.get(apiUrl.build(`/japdaily/meetings${qs}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createMeeting(body: {
    title: string;
    areaId: string;
    date: string;
    time: string;
    duration: string;
    participantIds?: string[];
  }): Promise<MeetingData> {
    const { data } = await axios.post(apiUrl.build('/japdaily/meetings'), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateMeeting(id: string, body: Record<string, unknown>): Promise<MeetingData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/meetings/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteMeeting(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/meetings/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Deliberations
  async getDeliberations(params?: Record<string, string>): Promise<DeliberationData[]> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    const { data } = await axios.get(apiUrl.build(`/japdaily/deliberations${qs}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createDeliberation(body: {
    title: string;
    description?: string;
    areaId: string;
    date: string;
    responsibleId: string;
    deadline?: string;
  }): Promise<DeliberationData> {
    const { data } = await axios.post(apiUrl.build('/japdaily/deliberations'), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateDeliberation(id: string, body: Record<string, unknown>): Promise<DeliberationData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/deliberations/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async vote(deliberationId: string, vote: 'FAVOR' | 'CONTRA' | 'ABSTENCAO'): Promise<{ vote: string; summary: { favor: number; contra: number; abstencao: number; total: number } }> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/deliberations/${deliberationId}/vote`), { vote }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Alerts
  async getAlerts(params?: Record<string, string>): Promise<AlertData[]> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    const { data } = await axios.get(apiUrl.build(`/japdaily/alerts${qs}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async silenceAlert(id: string): Promise<AlertData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/alerts/${id}/silence`), {}, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async resolveAlert(id: string): Promise<AlertData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/alerts/${id}/resolve`), {}, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Users (for autocomplete)
  async getUsers(): Promise<{ id: string; name: string; email: string }[]> {
    const { data } = await axios.get(apiUrl.build('/users'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data ?? data.users ?? data ?? [];
  },
};
