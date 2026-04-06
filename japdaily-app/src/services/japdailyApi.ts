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
  /** IDs no Google Calendar (quando GOOGLE_SERVICE_ACCOUNT_KEY + delegação estão ativos) */
  calendarEventIdCreator?: string | null;
  calendarEventIdAssignee?: string | null;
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

/** Resposta de GET /japdaily/dashboard/executive */
export interface ExecutiveDashboardResponse {
  metrics: AreaMetricsData[];
  scope: 'full' | 'personal';
}

export interface TeamMemberData {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  areaId: string;
  isManager: boolean;
  apelido: string | null;
  bio: string | null;
  phone: string | null;
  picture: string | null;
  statusMessage: string | null;
  coverImage: string | null;
  profileColor: string | null;
  score: number;
  weekTrend: number;
  totalTasks: number;
  completed: number;
  inProgress: number;
  overdue: number;
  blocked: number;
}

export interface TeamDashboardResponse {
  members: TeamMemberData[];
  canViewPerformance: boolean;
  managedAreaIds: string[];
}

export interface MeetingAttachmentItem {
  label: string;
  url: string;
  kind?: string;
}

export interface MeetingData {
  id: string;
  title: string;
  areaId: string;
  date: string;
  time: string;
  duration: string;
  status: string;
  meetingLink: string | null;
  attachmentsJson: MeetingAttachmentItem[] | null;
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
  targetType: 'PERSON' | 'AREA';
  silencedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  person: { id: string; name: string };
  area: { id: string; label: string };
  createdBy: { id: string; name: string } | null;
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

// ── Organizer Types ─────────────────────────────────────────────────────────

export interface OrgBoardMemberData {
  id: string;
  boardId: string;
  userId: string;
  role: 'ADMIN' | 'MEMBER';
  addedAt: string;
  user: { id: string; name: string; email?: string; picture?: string | null };
}

export interface OrgLabelData {
  id: string;
  boardId: string;
  name: string;
  color: string;
}

export interface OrgChecklistItemAssignmentData {
  id: string;
  checklistItemId: string;
  assignedByUserId: string;
  assigneeUserId: string;
  status: 'PENDING' | 'DONE' | 'CANCELLED';
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignee: { id: string; name: string; email: string };
  assignedBy: { id: string; name: string; email: string };
}

export interface OrgChecklistItemCommentData {
  id: string;
  checklistItemId: string;
  userId: string;
  text: string;
  createdAt: string;
  user: { id: string; name: string };
}

export interface OrgChecklistItemAttachmentData {
  id: string;
  checklistItemId: string;
  fileName: string;
  fileUrl: string;
  fileSize: number | null;
  uploadedById: string;
  createdAt: string;
  uploadedBy?: { id: string; name: string };
}

export type ItemComplexity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface OrgChecklistItemData {
  id: string;
  checklistId: string;
  text: string;
  checked: boolean;
  complexity: ItemComplexity;
  dueDate: string | null;
  createdAt: string;
  completedAt: string | null;
  position: number;
  assignment?: OrgChecklistItemAssignmentData | null;
  comments?: OrgChecklistItemCommentData[];
  attachments?: OrgChecklistItemAttachmentData[];
}

export interface OrgChecklistData {
  id: string;
  cardId: string;
  title: string;
  position: number;
  items: OrgChecklistItemData[];
}

export interface OrgCommentData {
  id: string;
  cardId: string;
  userId: string;
  text: string;
  createdAt: string;
  user: { id: string; name: string };
}

export interface OrgAttachmentData {
  id: string;
  cardId: string;
  fileName: string;
  fileUrl: string;
  fileSize: number | null;
  uploadedById: string;
  createdAt: string;
  uploadedBy?: { id: string; name: string };
}

export interface OrgCardData {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  coverImage: string | null;
  cardColor: string | null;
  position: number;
  startDate: string | null;
  dueDate: string | null;
  assignedToId: string | null;
  createdById: string;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignedTo: { id: string; name: string; email: string } | null;
  createdBy: { id: string; name: string };
  labels: { label: OrgLabelData }[];
  checklists?: OrgChecklistData[];
  comments?: OrgCommentData[];
  attachments?: OrgAttachmentData[];
  _count?: { comments: number; attachments: number; checklists?: number };
  delegationAsSource?: OrgCardDelegationData | null;
  /** Presente quando este card é o espelho criado por uma delegação (edição limitada). */
  delegationAsMirror?: OrgCardDelegationData | null;
}

/** Delegação cross-board (card espelhado em outro quadro) */
export interface OrgCardDelegationData {
  id: string;
  sourceCardId: string;
  targetBoardId: string;
  targetListId: string;
  mirrorCardId: string | null;
  assigneeUserId: string;
  assignedByUserId: string;
  dueDate: string | null;
  status: 'PENDING' | 'DONE' | 'CANCELLED';
  extensionRequestedAt: string | null;
  extensionRequestedDue: string | null;
  extensionNote: string | null;
  extensionStatus: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sourceCard?: {
    id: string;
    title: string;
    list: { board: { id: string; name: string } };
  };
  mirrorCard?: { id: string; title: string; completed: boolean; dueDate: string | null } | null;
  targetBoard: { id: string; name: string };
  assignee: { id: string; name: string; email: string };
  assignedBy: { id: string; name: string; email: string };
}

/** Atribuição de item de checklist (aparece no hub junto com delegações de card) */
export interface OrgChecklistItemAssignmentHubData {
  id: string;
  checklistItemId: string;
  assignedByUserId: string;
  assigneeUserId: string;
  status: 'PENDING' | 'DONE' | 'CANCELLED';
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignee: { id: string; name: string; email: string };
  assignedBy: { id: string; name: string; email: string };
  checklistItem: {
    id: string;
    text: string;
    checked: boolean;
    comments?: OrgChecklistItemCommentData[];
    attachments?: OrgChecklistItemAttachmentData[];
    checklist: {
      title: string;
      card: {
        id: string;
        title: string;
        list: { board: { id: string; name: string } };
      };
    };
  };
}

export type OrgDelegationHubRow =
  | ({ kind: 'CARD' } & OrgCardDelegationData)
  | ({ kind: 'CHECKLIST_ITEM' } & OrgChecklistItemAssignmentHubData);

export interface OrgListData {
  id: string;
  boardId: string;
  name: string;
  color: string;
  description: string | null;
  coverImage: string | null;
  position: number;
  cards: OrgCardData[];
}

export interface OrgBoardData {
  id: string;
  name: string;
  description: string | null;
  coverImage: string | null;
  boardColor: string | null;
  areaId: string;
  createdById: string;
  isActive: boolean;
  visibility: string;
  createdAt: string;
  updatedAt: string;
  area: { id: string; label: string; managerId?: string | null };
  createdBy: { id: string; name: string };
  members: OrgBoardMemberData[];
  cardCount?: number;
  listCount?: number;
  memberCount?: number;
}

export interface OrgJoinRequestData {
  id: string;
  boardId: string;
  userId: string;
  message: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string };
  reviewedBy?: { id: string; name: string } | null;
  board?: { id: string; name: string };
}

export interface OrgBoardDetailData extends OrgBoardData {
  lists: OrgListData[];
  labels: OrgLabelData[];
  joinRequests?: OrgJoinRequestData[];
}

/** Alinhado ao backend `RecurringScheduleSchema` (0=dom … 6=sáb). */
export type RecurringSchedulePayload =
  | { kind: 'DAILY' }
  | { kind: 'WEEKLY'; weekdays: number[] }
  | { kind: 'MONTHLY_ONCE'; dayOfMonth: number }
  | { kind: 'MONTHLY_DATES'; daysOfMonth: number[] }
  | { kind: 'YEARLY_DATES'; dates: { month: number; day: number }[] };

export interface OrganizerRecurringChecklistTemplateData {
  id: string;
  userId: string;
  boardId: string;
  listId: string;
  title: string;
  isActive: boolean;
  schedule: RecurringSchedulePayload;
  createdAt: string;
  updatedAt: string;
  board: { id: string; name: string };
  list: { id: string; name: string; boardId: string };
  /** Dono da regra (quem cria o card para a qual a regra se aplica) */
  user?: { id: string; name: string; email?: string };
}

// ── API ──────────────────────────────────────────────────────────────────────

export const japdailyApi = {
  // Areas
  async getAreas(): Promise<DailyAreaData[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/areas'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createArea(body: { label: string }): Promise<DailyAreaData> {
    const { data } = await axios.post(apiUrl.build('/japdaily/areas'), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async addAreaMembers(areaId: string, userIds: string[], managerIds?: string[]): Promise<{ added: number; alreadyExisted: number }> {
    const body: Record<string, unknown> = { userIds };
    if (managerIds && managerIds.length > 0) body['managerIds'] = managerIds;
    const { data } = await axios.post(apiUrl.build(`/japdaily/areas/${areaId}/members`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getAreaMembers(areaId: string): Promise<{ id: string; name: string; email: string }[]> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/areas/${areaId}/members`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async removeAreaMember(areaId: string, userId: string): Promise<{ removed: number }> {
    const { data } = await axios.delete(apiUrl.build(`/japdaily/areas/${areaId}/members/${userId}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateAreaMemberRole(areaId: string, userId: string, role: 'manager' | 'member'): Promise<void> {
    await axios.patch(apiUrl.build(`/japdaily/areas/${areaId}/members/${userId}/role`), { role }, { headers: authHeaders(), timeout: TIMEOUT });
  },

  async getUserProfile(userId: string): Promise<Record<string, unknown>> {
    const { data } = await axios.get(apiUrl.build(`/users/${userId}/profile`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateMyProfile(body: { name?: string; apelido?: string; bio?: string; phone?: string; statusMessage?: string; coverImage?: string; profileColor?: string; linkedinUrl?: string }): Promise<Record<string, unknown>> {
    const { data } = await axios.patch(apiUrl.build('/users/me'), body, { headers: authHeaders(), timeout: TIMEOUT });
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
  async getExecutiveDashboard(): Promise<ExecutiveDashboardResponse> {
    const { data } = await axios.get(apiUrl.build('/japdaily/dashboard/executive'), { headers: authHeaders(), timeout: TIMEOUT });
    return {
      metrics: Array.isArray(data.data) ? data.data : [],
      scope: data.scope === 'personal' ? 'personal' : 'full',
    };
  },

  async getAreaDetail(areaId: string): Promise<AreaDetailData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/dashboard/area/${areaId}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getTeamDashboard(areaId?: string): Promise<TeamDashboardResponse> {
    const qs = areaId ? `?areaId=${areaId}` : '';
    const { data } = await axios.get(apiUrl.build(`/japdaily/dashboard/team${qs}`), { headers: authHeaders(), timeout: TIMEOUT });
    return {
      members: data.data,
      canViewPerformance: data.canViewPerformance ?? false,
      managedAreaIds: data.managedAreaIds ?? [],
    };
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
    meetingLink?: string;
    attachmentsJson?: MeetingAttachmentItem[];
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

  // Alerts
  async getAlerts(params?: Record<string, string>): Promise<AlertData[]> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    const { data } = await axios.get(apiUrl.build(`/japdaily/alerts${qs}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getMyAlerts(): Promise<AlertData[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/alerts/my-alerts'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createAlert(body: {
    title: string;
    description?: string;
    severity: string;
    targetType: 'PERSON' | 'AREA';
    personId?: string;
    areaId: string;
    targetUserIds?: string[];
  }): Promise<{ data: AlertData[]; count: number }> {
    const { data } = await axios.post(apiUrl.build('/japdaily/alerts'), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data;
  },

  async silenceAlert(id: string): Promise<AlertData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/alerts/${id}/silence`), {}, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async resolveAlert(id: string): Promise<AlertData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/alerts/${id}/resolve`), {}, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteAlert(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/alerts/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Organizer (Boards)
  async getOrganizerBoards(): Promise<OrgBoardData[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/organizer/boards'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getOrganizerBoardsMinimal(): Promise<{ id: string; name: string; areaId: string }[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/organizer/boards?minimal=true'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getOrganizerBoard(id: string): Promise<OrgBoardDetailData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/boards/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getOrganizerBoardSlim(id: string): Promise<OrgBoardDetailData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/boards/${id}?slim=true`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createOrganizerBoard(body: { name: string; areaId: string; description?: string; coverImage?: string; visibility?: string; memberIds?: string[]; boardColor?: string }): Promise<OrgBoardDetailData> {
    const { data } = await axios.post(apiUrl.build('/japdaily/organizer/boards'), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateOrganizerBoard(id: string, body: Record<string, unknown>): Promise<OrgBoardDetailData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/boards/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteOrganizerBoard(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/boards/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  async addBoardMembers(boardId: string, userIds: string[], role?: string): Promise<OrgBoardDetailData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/boards/${boardId}/members`), { userIds, role }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async removeBoardMember(boardId: string, userId: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/boards/${boardId}/members/${userId}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  async updateMemberRole(boardId: string, userId: string, role: 'ADMIN' | 'MEMBER'): Promise<void> {
    await axios.patch(apiUrl.build(`/japdaily/organizer/boards/${boardId}/members/${userId}/role`), { role }, { headers: authHeaders(), timeout: TIMEOUT });
  },

  async requestBoardJoin(boardId: string, message?: string): Promise<OrgJoinRequestData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/boards/${boardId}/join-request`), { message }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getBoardJoinRequests(boardId: string): Promise<OrgJoinRequestData[]> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/boards/${boardId}/join-requests`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async reviewJoinRequest(requestId: string, action: 'accept' | 'reject'): Promise<void> {
    await axios.patch(apiUrl.build(`/japdaily/organizer/join-requests/${requestId}`), { action }, { headers: authHeaders(), timeout: TIMEOUT });
  },

  async sharePersonalList(
    boardId: string,
    body: {
      name: string;
      color?: string;
      description?: string;
      cards?: { title: string; description?: string; dueDate?: string; startDate?: string; cardColor?: string }[];
    },
  ): Promise<{ listId: string; listName: string; boardId: string; boardName: string; cardsCreated: number; cardIds?: string[] }> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/boards/${boardId}/share-personal-list`), body, { headers: authHeaders(), timeout: 30_000 });
    return data.data;
  },

  // Organizer (Lists)
  async getOrganizerList(listId: string): Promise<OrgListData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/lists/${listId}`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createOrganizerList(boardId: string, body: { name: string; color?: string; description?: string }): Promise<OrgListData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/boards/${boardId}/lists`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateOrganizerList(id: string, body: Record<string, unknown>): Promise<OrgListData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/lists/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteOrganizerList(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/lists/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Organizer (Cards)
  async createOrganizerCard(listId: string, body: { title: string; description?: string; cardColor?: string; assignedToId?: string; dueDate?: string; startDate?: string }): Promise<OrgCardData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/lists/${listId}/cards`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateOrganizerCard(id: string, body: Record<string, unknown>): Promise<OrgCardData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/cards/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async moveOrganizerCard(id: string, listId: string, position: number): Promise<void> {
    await axios.patch(apiUrl.build(`/japdaily/organizer/cards/${id}/move`), { listId, position }, { headers: authHeaders(), timeout: TIMEOUT });
  },

  async deleteOrganizerCard(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/cards/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Organizer (Checklists)
  async createOrganizerChecklist(cardId: string, title: string): Promise<OrgChecklistData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/cards/${cardId}/checklists`), { title }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteOrganizerChecklist(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/checklists/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  async addChecklistItem(checklistId: string, text: string, complexity: ItemComplexity = 'MEDIUM', dueDate?: string): Promise<OrgChecklistItemData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/checklists/${checklistId}/items`), { text, complexity, dueDate }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getCardFull(cardId: string): Promise<OrgCardData> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/cards/${cardId}/full`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateChecklistItem(id: string, body: Record<string, unknown>): Promise<OrgChecklistItemData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/checklist-items/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async addChecklistItemComment(itemId: string, text: string): Promise<{ comment: OrgChecklistItemCommentData; item: OrgChecklistItemData }> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/checklist-items/${itemId}/comments`), { text }, { headers: authHeaders(), timeout: TIMEOUT });
    return { comment: data.data, item: data.item };
  },

  async deleteChecklistItemComment(commentId: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/checklist-item-comments/${commentId}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  async addChecklistItemAttachment(itemId: string, fileName: string, fileUrl: string, fileSize?: number): Promise<{ attachment: OrgChecklistItemAttachmentData; item: OrgChecklistItemData }> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/checklist-items/${itemId}/attachments`), { fileName, fileUrl, fileSize }, { headers: authHeaders(), timeout: TIMEOUT });
    return { attachment: data.data, item: data.item };
  },

  async deleteChecklistItemAttachment(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/checklist-item-attachments/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  async deleteChecklistItem(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/checklist-items/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Organizer (Comments)
  async addOrganizerComment(cardId: string, text: string): Promise<OrgCommentData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/cards/${cardId}/comments`), { text }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Organizer (Labels)
  async createBoardLabel(boardId: string, name: string, color: string): Promise<OrgLabelData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/boards/${boardId}/labels`), { name, color }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async addCardLabel(cardId: string, labelId: string): Promise<void> {
    await axios.post(apiUrl.build(`/japdaily/organizer/cards/${cardId}/labels/${labelId}`), {}, { headers: authHeaders(), timeout: TIMEOUT });
  },

  async removeCardLabel(cardId: string, labelId: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/cards/${cardId}/labels/${labelId}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Organizer (Attachments)
  async addOrganizerAttachment(cardId: string, fileName: string, fileUrl: string, fileSize?: number): Promise<OrgAttachmentData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/cards/${cardId}/attachments`), { fileName, fileUrl, fileSize }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteOrganizerAttachment(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/attachments/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Organizer — delegações cross-board
  async delegateCard(
    cardId: string,
    body: { targetBoardId: string; targetListId: string; assigneeUserId: string; dueDate?: string | null },
  ): Promise<OrgCardDelegationData> {
    const { data } = await axios.post(apiUrl.build(`/japdaily/organizer/cards/${cardId}/delegate`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getDelegationsIncoming(): Promise<OrgDelegationHubRow[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/organizer/delegations/incoming'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getDelegationsOutgoing(): Promise<OrgDelegationHubRow[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/organizer/delegations/outgoing'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getBoardDelegationsIncoming(boardId: string): Promise<OrgDelegationHubRow[]> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/boards/${boardId}/delegations/incoming`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async completeDelegation(delegationId: string): Promise<OrgCardDelegationData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/delegations/${delegationId}/complete`), {}, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async requestDelegationExtension(
    delegationId: string,
    body: { extensionRequestedDue?: string | null; extensionNote?: string | null },
  ): Promise<OrgCardDelegationData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/delegations/${delegationId}/request-extension`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async resolveDelegationExtension(delegationId: string, approve: boolean): Promise<OrgCardDelegationData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/delegations/${delegationId}/resolve-extension`), { approve }, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Productivity config
  async getProductivityConfig(boardId: string): Promise<{
    boardId: string;
    lowUnit: string; lowValue: number;
    mediumUnit: string; mediumValue: number;
    highUnit: string; highValue: number;
  }> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/boards/${boardId}/productivity-config`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async upsertProductivityConfig(boardId: string, body: {
    lowUnit: string; lowValue: number;
    mediumUnit: string; mediumValue: number;
    highUnit: string; highValue: number;
  }): Promise<any> {
    const { data } = await axios.put(apiUrl.build(`/japdaily/organizer/boards/${boardId}/productivity-config`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async getProductivityMetrics(boardId: string): Promise<{
    expectedMinutes: Record<string, number>;
    metrics: { userId: string; name: string; total: number; onTime: number; late: number; productivityPct: number; avgRatio: number }[];
  }> {
    const { data } = await axios.get(apiUrl.build(`/japdaily/organizer/boards/${boardId}/productivity-metrics`), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  // Checklists recorrentes (templates aplicados ao criar card na lista)
  async getRecurringChecklistTemplates(): Promise<OrganizerRecurringChecklistTemplateData[]> {
    const { data } = await axios.get(apiUrl.build('/japdaily/organizer/recurring-checklists'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async createRecurringChecklistTemplate(body: {
    boardId: string;
    listId: string;
    title: string;
    schedule: RecurringSchedulePayload;
    isActive?: boolean;
    /** Só gestor/admin do quadro ou app admin pode definir outro usuário */
    ownerUserId?: string;
  }): Promise<OrganizerRecurringChecklistTemplateData> {
    const { data } = await axios.post(apiUrl.build('/japdaily/organizer/recurring-checklists'), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async updateRecurringChecklistTemplate(
    id: string,
    body: Partial<{
      boardId: string;
      listId: string;
      title: string;
      schedule: RecurringSchedulePayload;
      isActive: boolean;
      ownerUserId: string;
    }>,
  ): Promise<OrganizerRecurringChecklistTemplateData> {
    const { data } = await axios.patch(apiUrl.build(`/japdaily/organizer/recurring-checklists/${id}`), body, { headers: authHeaders(), timeout: TIMEOUT });
    return data.data;
  },

  async deleteRecurringChecklistTemplate(id: string): Promise<void> {
    await axios.delete(apiUrl.build(`/japdaily/organizer/recurring-checklists/${id}`), { headers: authHeaders(), timeout: TIMEOUT });
  },

  // Users (for autocomplete)
  async getUsers(): Promise<{ id: string; name: string; email: string }[]> {
    const { data } = await axios.get(apiUrl.build('/users'), { headers: authHeaders(), timeout: TIMEOUT });
    return data.data ?? data.users ?? data ?? [];
  },
};
