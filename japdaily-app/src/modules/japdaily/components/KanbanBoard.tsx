import { useState, useMemo, useCallback } from 'react';
import clsx from 'clsx';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Flag,
  GripVertical,
  Plus,
  Square,
  X,
} from 'lucide-react';
import {
  PRIORITY_CONFIG,
  type TaskStatus,
  type TaskPriority,
} from '../constants';
import { type DailyTaskData } from '../../../services/japdailyApi';

// ── Types ──

export interface TaskTodo {
  id: string;
  text: string;
  done: boolean;
}

export interface KanbanColumn {
  key: TaskStatus;
  label: string;
  color: string;
  dotColor: string;
}

export const DEFAULT_KANBAN_COLUMNS: KanbanColumn[] = [
  { key: 'ABERTA', label: 'Abertas', color: 'border-t-info-400', dotColor: 'bg-info-500' },
  { key: 'EM_ANDAMENTO', label: 'Em andamento', color: 'border-t-blue-500', dotColor: 'bg-blue-500' },
  { key: 'AGUARDANDO_APROVACAO', label: 'Aprovação', color: 'border-t-warning-400', dotColor: 'bg-warning-500' },
  { key: 'BLOQUEADA', label: 'Bloqueadas', color: 'border-t-error-400', dotColor: 'bg-error-500' },
  { key: 'CONCLUIDA', label: 'Concluídas', color: 'border-t-success-400', dotColor: 'bg-success-500' },
];

// ── Local to-do storage (per-task, in-memory w/ localStorage persistence) ──

const TODO_STORAGE_KEY = 'japdaily-task-todos';

function loadAllTodos(): Record<string, TaskTodo[]> {
  try {
    const raw = localStorage.getItem(TODO_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function saveAllTodos(data: Record<string, TaskTodo[]>) {
  localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(data));
}

function useTodoStore() {
  const [store, setStore] = useState<Record<string, TaskTodo[]>>(loadAllTodos);

  const getTodos = useCallback((taskId: string): TaskTodo[] => store[taskId] ?? [], [store]);

  const addTodo = useCallback((taskId: string, text: string) => {
    setStore(prev => {
      const list = [...(prev[taskId] ?? []), { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text, done: false }];
      const next = { ...prev, [taskId]: list };
      saveAllTodos(next);
      return next;
    });
  }, []);

  const toggleTodo = useCallback((taskId: string, todoId: string) => {
    setStore(prev => {
      const list = (prev[taskId] ?? []).map(t => t.id === todoId ? { ...t, done: !t.done } : t);
      const next = { ...prev, [taskId]: list };
      saveAllTodos(next);
      return next;
    });
  }, []);

  const removeTodo = useCallback((taskId: string, todoId: string) => {
    setStore(prev => {
      const list = (prev[taskId] ?? []).filter(t => t.id !== todoId);
      const next = { ...prev, [taskId]: list };
      saveAllTodos(next);
      return next;
    });
  }, []);

  return { getTodos, addTodo, toggleTodo, removeTodo };
}

// ── Sortable Card ──

function SortableKanbanCard({ task, todos, onToggleTodo, onAddTodo, onRemoveTodo, onOpenDetail, onDuplicate }: {
  task: DailyTaskData;
  todos: TaskTodo[];
  onToggleTodo: (taskId: string, todoId: string) => void;
  onAddTodo: (taskId: string, text: string) => void;
  onRemoveTodo: (taskId: string, todoId: string) => void;
  onOpenDetail?: (task: DailyTaskData) => void;
  onDuplicate?: (task: DailyTaskData) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, data: { task } });
  const style = { transform: CSS.Transform.toString(transform), transition };

  const [expanded, setExpanded] = useState(false);
  const [newTodoText, setNewTodoText] = useState('');

  const pCfg = PRIORITY_CONFIG[task.priority as TaskPriority] ?? PRIORITY_CONFIG.NORMAL;
  const isHighPriority = task.priority === 'URGENTE' || task.priority === 'ALTA';
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(task.status);
  const doneTodos = todos.filter(t => t.done).length;
  const totalTodos = todos.length;

  function handleAddTodo() {
    if (!newTodoText.trim()) return;
    onAddTodo(task.id, newTodoText.trim());
    setNewTodoText('');
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx(
        'rounded-xl border bg-white transition-all group relative',
        isDragging ? 'opacity-50 shadow-lg ring-2 ring-info-300' : 'hover:border-japhub-gray-medium/30 hover:shadow-sm',
        isOverdue ? 'border-l-4 border-l-error-500 border-japhub-gray-medium/15' : 'border-japhub-gray-medium/15',
      )}
    >
      {onDuplicate && (
        <button
          onClick={e => { e.stopPropagation(); onDuplicate(task); }}
          className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg bg-white/90 border border-japhub-gray-medium/15 shadow-sm hover:bg-japhub-gray-light"
          title="Duplicar tarefa"
        >
          <Copy className="h-3 w-3 text-japhub-gray-medium" />
        </button>
      )}
      <div className="p-3">
        <div className="flex items-start gap-1.5">
          <div {...attributes} {...listeners} className="mt-0.5 cursor-grab active:cursor-grabbing p-0.5 rounded hover:bg-japhub-gray-light shrink-0 opacity-40 group-hover:opacity-100 transition-opacity">
            <GripVertical className="h-3.5 w-3.5 text-japhub-gray-medium" />
          </div>
          <div className="flex-1 min-w-0">
            <p
              onClick={() => onOpenDetail?.(task)}
              className={clsx('text-sm font-medium text-japhub-gray-dark leading-snug cursor-pointer hover:text-info-700 transition-colors', task.status === 'CONCLUIDA' && 'line-through opacity-60')}
            >
              {isHighPriority && <Flag className="inline h-3 w-3 text-warning-500 mr-1" strokeWidth={2} />}
              {task.title}
            </p>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-[10px] text-japhub-gray-medium">{task.area?.label ?? '—'}</span>
              <span className={clsx('rounded px-1 py-px text-[10px] font-medium', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-1.5">
                {task.assignedTo && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-japhub-gray-dark text-[9px] font-bold text-white" title={task.assignedTo.name}>
                    {task.assignedTo.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                  </span>
                )}
                <span className={clsx('text-[10px] tabular-nums', isOverdue ? 'text-error-600 font-medium' : 'text-japhub-gray-medium')}>
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo'}
                </span>
              </div>
              {totalTodos > 0 && (
                <span className={clsx('flex items-center gap-0.5 text-[10px] font-medium tabular-nums', doneTodos === totalTodos ? 'text-success-600' : 'text-japhub-gray-medium')}>
                  <CheckSquare className="h-3 w-3" />
                  {doneTodos}/{totalTodos}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* To-do toggle */}
        <button
          onClick={() => setExpanded(v => !v)}
          className="mt-2 w-full flex items-center justify-center gap-1 rounded-md bg-japhub-gray-light/60 py-1 text-[10px] text-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-gray-dark transition-colors"
        >
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {totalTodos > 0 ? `Checklist (${doneTodos}/${totalTodos})` : 'Adicionar checklist'}
        </button>
      </div>

      {/* Expanded to-do list */}
      {expanded && (
        <div className="border-t border-japhub-gray-medium/10 px-3 py-2 animate-fade-in">
          {todos.map(todo => (
            <div key={todo.id} className="flex items-center gap-1.5 py-0.5 group/todo">
              <button onClick={() => onToggleTodo(task.id, todo.id)} className="shrink-0">
                {todo.done
                  ? <CheckSquare className="h-3.5 w-3.5 text-success-500" strokeWidth={2} />
                  : <Square className="h-3.5 w-3.5 text-japhub-gray-medium/50 hover:text-japhub-gray-medium" strokeWidth={2} />
                }
              </button>
              <span className={clsx('text-xs flex-1', todo.done ? 'line-through text-japhub-gray-medium/60' : 'text-japhub-gray-dark')}>
                {todo.text}
              </span>
              <button onClick={() => onRemoveTodo(task.id, todo.id)} className="opacity-0 group-hover/todo:opacity-100 transition-opacity shrink-0">
                <X className="h-3 w-3 text-japhub-gray-medium hover:text-error-600" />
              </button>
            </div>
          ))}
          <div className="flex items-center gap-1.5 mt-1">
            <Plus className="h-3.5 w-3.5 text-japhub-gray-medium/50 shrink-0" />
            <input
              type="text"
              value={newTodoText}
              onChange={e => setNewTodoText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddTodo(); }}
              placeholder="Novo item..."
              className="flex-1 text-xs bg-transparent border-none outline-none text-japhub-gray-dark placeholder:text-japhub-gray-medium/40 py-0.5"
            />
            {newTodoText.trim() && (
              <button onClick={handleAddTodo} className="text-[10px] font-medium text-info-600 hover:text-info-700 shrink-0">
                Add
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function KanbanCardOverlay({ task }: { task: DailyTaskData }) {
  const pCfg = PRIORITY_CONFIG[task.priority as TaskPriority] ?? PRIORITY_CONFIG.NORMAL;
  const isHighPriority = task.priority === 'URGENTE' || task.priority === 'ALTA';
  return (
    <div className="w-72 rounded-xl border border-info-300 bg-white p-3 shadow-xl ring-2 ring-info-200">
      <p className="text-sm font-medium text-japhub-gray-dark leading-snug">
        {isHighPriority && <Flag className="inline h-3 w-3 text-warning-500 mr-1" strokeWidth={2} />}
        {task.title}
      </p>
      <div className="flex items-center gap-2 mt-1.5">
        <span className="text-[10px] text-japhub-gray-medium">{task.area?.label ?? '—'}</span>
        <span className={clsx('rounded px-1 py-px text-[10px] font-medium', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
      </div>
    </div>
  );
}

// ── Droppable Column Wrapper ──

function DroppableKanbanColumn({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={clsx(className, isOver && 'ring-2 ring-info-300/40')}>
      {children}
    </div>
  );
}

// ── Main Kanban Board ──

interface KanbanBoardProps {
  tasks: DailyTaskData[];
  columns?: KanbanColumn[];
  onStatusChange: (taskId: string, newStatus: string) => Promise<void>;
  onOpenDetail?: (task: DailyTaskData) => void;
  onAddTask?: () => void;
  onDuplicateTask?: (task: DailyTaskData) => void;
}

export function KanbanBoard({ tasks, columns = DEFAULT_KANBAN_COLUMNS, onStatusChange, onOpenDetail, onAddTask, onDuplicateTask }: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<DailyTaskData | null>(null);
  const todoStore = useTodoStore();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const tasksByColumn = useMemo(() => {
    const map = new Map<string, DailyTaskData[]>();
    for (const col of columns) map.set(col.key, []);
    for (const task of tasks) {
      const col = map.get(task.status);
      if (col) col.push(task);
    }
    return map;
  }, [tasks, columns]);

  function handleDragStart(event: DragStartEvent) {
    const task = (event.active.data.current as any)?.task as DailyTaskData | undefined;
    if (task) setActiveTask(task);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedTask = (active.data.current as any)?.task as DailyTaskData | undefined;
    if (!draggedTask) return;

    let targetColumn: string | null = null;

    if (columns.some(c => c.key === over.id)) {
      targetColumn = over.id as string;
    } else {
      const overTask = tasks.find(t => t.id === over.id);
      if (overTask && overTask.status !== draggedTask.status) {
        targetColumn = overTask.status;
      }
    }

    if (targetColumn && targetColumn !== draggedTask.status) {
      await onStatusChange(draggedTask.id, targetColumn);
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="overflow-x-auto -mx-1 px-1 pb-2">
        <div className="flex gap-3 min-w-max">
          {columns.map(col => {
            const colTasks = tasksByColumn.get(col.key) ?? [];
            return (
              <DroppableKanbanColumn key={col.key} id={col.key} className={clsx('w-[280px] shrink-0 rounded-xl border border-japhub-gray-medium/15 bg-japhub-gray-light/30 border-t-4 flex flex-col transition-all', col.color)}>
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className={clsx('h-2 w-2 rounded-full', col.dotColor)} />
                    <span className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide">{col.label}</span>
                  </div>
                  <span className="rounded-md bg-white px-1.5 py-0.5 text-xs font-bold text-japhub-gray-dark tabular-nums border border-japhub-gray-medium/15">{colTasks.length}</span>
                </div>
                <SortableContext items={colTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                  <div className="px-2 pb-2 space-y-2 flex-1 max-h-[calc(100vh-340px)] overflow-y-auto">
                    {colTasks.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-japhub-gray-medium/20 bg-white/50 p-6 text-center">
                        <p className="text-xs text-japhub-gray-medium">Arraste tarefas aqui</p>
                      </div>
                    ) : colTasks.map(task => (
                      <SortableKanbanCard
                        key={task.id}
                        task={task}
                        todos={todoStore.getTodos(task.id)}
                        onToggleTodo={todoStore.toggleTodo}
                        onAddTodo={todoStore.addTodo}
                        onRemoveTodo={todoStore.removeTodo}
                        onOpenDetail={onOpenDetail}
                        onDuplicate={onDuplicateTask}
                      />
                    ))}
                    {col.key === 'ABERTA' && onAddTask && (
                      <button onClick={onAddTask} className="w-full rounded-lg border border-dashed border-japhub-gray-medium/25 bg-white/60 p-2 text-xs text-japhub-gray-medium hover:border-japhub-gray-medium/40 hover:bg-white hover:text-japhub-gray-dark transition-colors flex items-center justify-center gap-1">
                        <Plus className="h-3 w-3" /> Nova tarefa
                      </button>
                    )}
                  </div>
                </SortableContext>
              </DroppableKanbanColumn>
            );
          })}
        </div>
      </div>
      <DragOverlay>
        {activeTask ? <KanbanCardOverlay task={activeTask} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
