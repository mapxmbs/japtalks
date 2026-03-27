import React, { createContext, useContext, useCallback, useState } from 'react';
import type { Project, ProjectMember, Milestone, Task, TaskStatus, TaskPriority } from '@/types/project';
import { MOCK_PROJECTS } from '@/data/mockProject';

/** Marcos iniciais por projeto (id do projeto → marcos) */
const INITIAL_MILESTONES: Record<string, Milestone[]> = {
  '1': [
    { id: 'ms1', name: 'Inicialização', order: 1, completedTasks: 3, totalTasks: 3, status: 'concluido' },
    { id: 'ms2', name: 'PABX', order: 2, completedTasks: 2, totalTasks: 2, status: 'concluido' },
    { id: 'ms3', name: 'Portabilidade', order: 3, completedTasks: 4, totalTasks: 5, status: 'aberto' },
    { id: 'ms4', name: 'Finalização', order: 4, completedTasks: 1, totalTasks: 3, status: 'aberto' },
  ],
};

/** Tarefas iniciais por projeto */
const INITIAL_TASKS: Record<string, Task[]> = {
  '1': [
    { id: 't1', title: 'Finalizar implantação', status: 'nao_iniciada', priority: 'alta', milestoneId: 'ms4', responsibleId: 'm3', responsibleName: 'Maite Santos', dueDate: '2026-01-28', attachmentsCount: 3 },
    { id: 't2', title: 'Enviar documentos de portabilidade', status: 'concluida', priority: 'media', milestoneId: 'ms3', responsibleId: 'm2', responsibleName: 'Marcus Nery', dueDate: '2026-01-20' },
    { id: 't3', title: 'Testar linhas portadas', status: 'concluida', priority: 'alta', milestoneId: 'ms3', responsibleId: 'm2', responsibleName: 'Marcus Nery', dueDate: '2026-01-22' },
  ],
};

/** Usuários disponíveis para adicionar a projetos (pool da empresa) */
export const MOCK_AVAILABLE_USERS: ProjectMember[] = [
  { id: 'pm1', name: 'Marilia Ymaê', email: 'marilia@empresa.com', especialidadePrincipal: 'Product Manager / PO', activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 },
  { id: 'm2', name: 'Marcus Nery', email: 'marcus@empresa.com', especialidadePrincipal: 'Backend Developer', activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 },
  { id: 'm3', name: 'Maite Santos', email: 'maite@empresa.com', especialidadePrincipal: 'QA / Tester', activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 },
  { id: 'm4', name: 'Renan Amorim', email: 'renan@empresa.com', activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 },
  { id: 'u5', name: 'Ana Costa', email: 'ana@empresa.com', especialidadePrincipal: 'Frontend Developer', activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 },
  { id: 'u6', name: 'Pedro Lima', email: 'pedro@empresa.com', especialidadePrincipal: 'DevOps / Infra', activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 },
];

type ProjectsState = {
  projects: Project[];
  milestonesByProject: Record<string, Milestone[]>;
  tasksByProject: Record<string, Task[]>;
};

type ProjectsContextValue = ProjectsState & {
  getProject: (id: string) => Project | undefined;
  getMilestones: (projectId: string) => Milestone[];
  getTasks: (projectId: string) => Task[];
  addProject: (project: Project) => void;
  updateProject: (id: string, data: Partial<Project>) => void;
  addMemberToProject: (projectId: string, member: ProjectMember) => void;
  removeMemberFromProject: (projectId: string, memberId: string) => void;
  setProjectPM: (projectId: string, pmId: string | null, pmName?: string, pmContact?: string) => void;
  addMilestone: (projectId: string, name: string, order: number) => Milestone;
  addTask: (projectId: string, task: Omit<Task, 'id'>) => Task;
  updateTask: (projectId: string, taskId: string, data: Partial<Task>) => void;
  deleteTask: (projectId: string, taskId: string) => void;
};

const ProjectsContext = createContext<ProjectsContextValue | null>(null);

function nextId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function recalcProjectProgress(project: Project, tasks: Task[]): Partial<Project> {
  const total = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'concluida').length;
  const progressPercent = total ? Math.round((completedTasks / total) * 100) : 0;
  return { totalTasks: total, completedTasks, progressPercent };
}

export const ProjectsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>(() => JSON.parse(JSON.stringify(MOCK_PROJECTS)));
  const [milestonesByProject, setMilestonesByProject] = useState<Record<string, Milestone[]>>(() => ({ ...INITIAL_MILESTONES }));
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>(() => ({ ...INITIAL_TASKS }));

  const getProject = useCallback((id: string) => projects.find((p) => p.id === id), [projects]);
  const getMilestones = useCallback((projectId: string) => milestonesByProject[projectId] ?? [], [milestonesByProject]);
  const getTasks = useCallback((projectId: string) => tasksByProject[projectId] ?? [], [tasksByProject]);

  const addProject = useCallback((project: Project) => {
    setProjects((prev) => [...prev, project]);
    setMilestonesByProject((prev) => ({ ...prev, [project.id]: [] }));
    setTasksByProject((prev) => ({ ...prev, [project.id]: [] }));
  }, []);

  const updateProject = useCallback((id: string, data: Partial<Project>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
  }, []);

  const addMemberToProject = useCallback((projectId: string, member: ProjectMember) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        if (p.members.some((m) => m.id === member.id)) return p;
        return { ...p, members: [...p.members, { ...member, activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 }] };
      })
    );
  }, []);

  const removeMemberFromProject = useCallback((projectId: string, memberId: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, members: p.members.filter((m) => m.id !== memberId) } : p))
    );
  }, []);

  const setProjectPM = useCallback((projectId: string, pmId: string | null, pmName?: string, pmContact?: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, pmId: pmId ?? undefined, pmName: pmName ?? undefined, pmContact: pmContact ?? undefined } : p))
    );
  }, []);

  const addMilestone = useCallback((projectId: string, name: string, order: number): Milestone => {
    const id = 'ms-' + nextId();
    const milestone: Milestone = { id, name, order, status: 'aberto', completedTasks: 0, totalTasks: 0 };
    setMilestonesByProject((prev) => {
      const list = [...(prev[projectId] ?? []), milestone].sort((a, b) => a.order - b.order);
      return { ...prev, [projectId]: list };
    });
    return milestone;
  }, []);

  const addTask = useCallback((projectId: string, task: Omit<Task, 'id'>): Task => {
    const id = 't-' + nextId();
    const newTask: Task = { ...task, id };
    setTasksByProject((prev) => {
      const list = [...(prev[projectId] ?? []), newTask];
      setProjects((pPrev) => {
        const proj = pPrev.find((p) => p.id === projectId);
        if (!proj) return pPrev;
        return pPrev.map((p) => (p.id === projectId ? { ...p, ...recalcProjectProgress(p, list) } : p));
      });
      return { ...prev, [projectId]: list };
    });
    return newTask;
  }, []);

  const updateTask = useCallback((projectId: string, taskId: string, data: Partial<Task>) => {
    setTasksByProject((prev) => {
      const nextTasks = (prev[projectId] ?? []).map((t) => (t.id === taskId ? { ...t, ...data } : t));
      setProjects((pPrev) => {
        const proj = pPrev.find((p) => p.id === projectId);
        if (!proj) return pPrev;
        return pPrev.map((p) => (p.id === projectId ? { ...p, ...recalcProjectProgress(p, nextTasks) } : p));
      });
      return { ...prev, [projectId]: nextTasks };
    });
  }, []);

  const deleteTask = useCallback((projectId: string, taskId: string) => {
    setTasksByProject((prev) => {
      const nextTasks = (prev[projectId] ?? []).filter((t) => t.id !== taskId);
      setProjects((pPrev) => {
        const proj = pPrev.find((p) => p.id === projectId);
        if (!proj) return pPrev;
        return pPrev.map((p) => (p.id === projectId ? { ...p, ...recalcProjectProgress(p, nextTasks) } : p));
      });
      return { ...prev, [projectId]: nextTasks };
    });
  }, []);

  const value: ProjectsContextValue = {
    projects,
    milestonesByProject,
    tasksByProject,
    getProject,
    getMilestones,
    getTasks,
    addProject,
    updateProject,
    addMemberToProject,
    removeMemberFromProject,
    setProjectPM,
    addMilestone,
    addTask,
    updateTask,
    deleteTask,
  };

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
};

export function useProjects(): ProjectsContextValue {
  const ctx = useContext(ProjectsContext);
  if (!ctx) throw new Error('useProjects must be used within ProjectsProvider');
  return ctx;
}
