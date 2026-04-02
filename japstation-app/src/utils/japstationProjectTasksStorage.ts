/**
 * Persistência local das tarefas da aba Tarefas (UI) por projeto,
 * para a Visão Geral e métricas usarem a mesma fonte que o usuário vê.
 */
import type { JapTask, JapTaskStatus } from '@/types/japstation';
import { parseDateSafe } from '@/utils/formatDate';

export const JAPSTATION_TASKS_STORAGE_KEY = 'japstation_tasks_by_project_v1';

/** Disparado na mesma aba quando as tarefas são salvas */
export const JAPSTATION_TASKS_CHANGED_EVENT = 'japstation-project-tasks-changed';

export type OverviewTaskSlice = {
  status: JapTaskStatus | string;
  prazo?: string | null;
};

function readMap(): Record<string, unknown[]> {
  try {
    const raw = localStorage.getItem(JAPSTATION_TASKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown[]>)
      : {};
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, unknown[]>) {
  try {
    localStorage.setItem(JAPSTATION_TASKS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota */
  }
}

/** `undefined` = chave inexistente (usar fallback API/mock). `[]` = usuário zerou explicitamente. */
export function loadPersistedTasksRaw(projectId: string): unknown[] | undefined {
  const map = readMap();
  if (!Object.prototype.hasOwnProperty.call(map, projectId)) return undefined;
  const v = map[projectId];
  return Array.isArray(v) ? v : [];
}

export function savePersistedTasksRaw(projectId: string, tasks: unknown[]) {
  const map = readMap();
  map[projectId] = tasks;
  writeMap(map);
  window.dispatchEvent(
    new CustomEvent(JAPSTATION_TASKS_CHANGED_EVENT, { detail: { projectId } })
  );
}

/** Converte tarefas da API/mock para o formato salvo pela aba Tarefas (campos mínimos + extras preservados pelo JSON). */
export function japTasksToPersistedShape(japTasks: JapTask[]): unknown[] {
  return japTasks.map((j, i) => ({
    id: j.id,
    numero: i + 1,
    titulo: j.titulo,
    descricao: j.descricao ?? undefined,
    status: j.status === 'CANCELADA' ? 'CONCLUIDA' : j.status,
    prioridade: j.prioridade,
    prazo: j.prazo ?? undefined,
    responsavel: j.responsavel
      ? { id: j.responsavel.id, name: j.responsavel.name ?? '' }
      : undefined,
    criadoPorId: j.responsavelId ?? 'u1',
    createdAt: j.criadoEm,
    notas: [],
    arquivos: [],
    membros:
      j.colaboradores && j.colaboradores.length > 0
        ? j.colaboradores.map((c) => ({
            id: c.userId,
            name: c.user?.name ?? 'Membro',
            role: 'Colaborador',
            picture: c.user?.picture ?? undefined,
          }))
        : [],
  }));
}

/** Extrai status/prazo para métricas (persistido ou API). */
export function tasksToOverviewSlices(tasks: unknown[]): OverviewTaskSlice[] {
  return tasks.map((t) => {
    const o = t as Record<string, unknown>;
    return {
      status: (o.status as string) ?? 'NAO_INICIADA',
      prazo: (o.prazo as string | null | undefined) ?? null,
    };
  });
}

/**
 * Fonte única para Visão Geral: localStorage se existir chave; senão tarefas do projeto (API/mock).
 */
export function getOverviewTaskSlices(
  projectId: string,
  projectTarefas: JapTask[] | undefined | null
): OverviewTaskSlice[] {
  const raw = loadPersistedTasksRaw(projectId);
  if (raw !== undefined) {
    return tasksToOverviewSlices(raw);
  }
  const j = projectTarefas ?? [];
  return j.map((t) => ({
    status: t.status,
    prazo: t.prazo,
  }));
}

export function isTaskPrazoAtrasado(prazo: string | null | undefined, status: string): boolean {
  if (!prazo || status === 'CONCLUIDA' || status === 'CANCELADA') return false;
  const taskDate = parseDateSafe(prazo);
  if (!taskDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  taskDate.setHours(0, 0, 0, 0);
  return taskDate < today;
}
