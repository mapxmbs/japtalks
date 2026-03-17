/** Tipos para o módulo JapStation — alinhados ao documento de produto e referência funcional */

export type ProjectStatus =
  | 'rascunho'
  | 'nao_iniciado'
  | 'em_planejamento'
  | 'em_andamento'
  | 'em_revisao'
  | 'pausado'
  | 'concluido'
  | 'cancelado';

export type ProjectHealth = 'no_trilho' | 'atencao' | 'em_risco';

export type TaskStatus =
  | 'nao_iniciada'
  | 'em_andamento'
  | 'em_revisao'
  | 'bloqueada'
  | 'concluida'
  | 'cancelada';

export type TaskPriority = 'baixa' | 'media' | 'alta' | 'critica';

export interface ProjectMember {
  id: string;
  name: string;
  email?: string;
  picture?: string;
  role?: string;
  especialidadePrincipal?: string;
  activeTasks: number;
  totalActive: number;
  overdue: number;
  planned: number;
  overviewEmails?: boolean;
  taskEmails?: boolean;
  projectView?: 'full' | 'restricted';
}

export interface Milestone {
  id: string;
  name: string;
  order: number;
  startDate?: string;
  endDate?: string;
  status: 'aberto' | 'concluido';
  completedTasks: number;
  totalTasks: number;
  tasks?: Task[];
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  responsibleId?: string;
  responsibleName?: string;
  milestoneId: string;
  checklist?: { id: string; label: string; done: boolean }[];
  attachmentsCount?: number;
  completedCount?: number;
  totalCount?: number;
}

export interface Project {
  id: string;
  name: string;
  code?: string;
  status: ProjectStatus;
  health?: ProjectHealth;
  progressPercent: number;
  completedTasks: number;
  totalTasks: number;
  startDate?: string;
  plannedEndDate?: string;
  forecastEndDate?: string;
  hardDeadline?: string;
  elapsedDays?: number;
  remainingDays?: number;
  isOverdue?: boolean;
  activeMilestones?: string[];
  members: ProjectMember[];
  pmId?: string;
  pmName?: string;
  pmContact?: string;
  pmNote?: string;
  clientLabel?: string;
  supplierLabel?: string;
}

export interface ActivityLogEntry {
  id: string;
  authorId: string;
  authorName: string;
  authorPicture?: string;
  action: string;
  createdAt: string;
  refType?: 'project' | 'task' | 'note';
  dueDateContext?: string; // ex: "1 dia antes do prazo"
}

export interface ProjectNote {
  id: string;
  authorId: string;
  authorName: string;
  authorPicture?: string;
  content: string;
  createdAt: string;
  visibility: 'all' | 'team' | 'private';
  type: 'project_note' | 'meeting' | 'decision';
  attachments?: { id: string; name: string; url: string }[];
}

export interface ProjectAttachment {
  id: string;
  name: string;
  milestoneName?: string;
  taskName?: string;
  addedAt: string;
  uploadedById: string;
  uploadedByName: string;
}

export interface ProjectMessage {
  id: string;
  channelId: string;
  channelName: string;
  authorName: string;
  authorPicture?: string;
  content: string;
  createdAt: string;
  mentions?: string[];
}
