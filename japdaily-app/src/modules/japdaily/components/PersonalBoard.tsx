import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import clsx from 'clsx';
import { DesignTokens, PageToolbar } from '@japhub/shared';
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit3,
  Flag,
  GripVertical,
  Image as ImageIcon,
  KanbanSquare,
  LayoutList,
  MessageSquare,
  MoreHorizontal,
  Palette,
  Paperclip,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// ── Data Model ──

interface BoardLabel {
  id: string;
  name: string;
  color: string;
}

interface CardComment {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

interface BoardCard {
  id: string;
  title: string;
  description: string;
  listId: string;
  dueDate: string;
  labels: BoardLabel[];
  attachments: string[];
  comments: CardComment[];
  completed: boolean;
  position: number;
}

interface BoardList {
  id: string;
  name: string;
  color: string;
  coverImage: string;
  description: string;
  position: number;
}

interface BoardData {
  lists: BoardList[];
  cards: BoardCard[];
}

// ── Color palette ──

const LIST_COLORS = [
  { key: 'slate', label: 'Carvão', border: 'border-zinc-700', bg: 'bg-zinc-700', header: 'bg-zinc-800', text: 'text-white', hex: '#3f3f46' },
  { key: 'red', label: 'Vermelho', border: 'border-red-500', bg: 'bg-red-500', header: 'bg-red-600', text: 'text-white', hex: '#ef4444' },
  { key: 'orange', label: 'Laranja', border: 'border-orange-500', bg: 'bg-orange-500', header: 'bg-orange-600', text: 'text-white', hex: '#f97316' },
  { key: 'amber', label: 'Âmbar', border: 'border-amber-500', bg: 'bg-amber-500', header: 'bg-amber-600', text: 'text-white', hex: '#f59e0b' },
  { key: 'green', label: 'Verde', border: 'border-emerald-500', bg: 'bg-emerald-500', header: 'bg-emerald-600', text: 'text-white', hex: '#10b981' },
  { key: 'teal', label: 'Teal', border: 'border-teal-500', bg: 'bg-teal-500', header: 'bg-teal-600', text: 'text-white', hex: '#14b8a6' },
  { key: 'blue', label: 'Azul', border: 'border-blue-500', bg: 'bg-blue-500', header: 'bg-blue-600', text: 'text-white', hex: '#3b82f6' },
  { key: 'indigo', label: 'Índigo', border: 'border-indigo-500', bg: 'bg-indigo-500', header: 'bg-indigo-600', text: 'text-white', hex: '#6366f1' },
  { key: 'purple', label: 'Roxo', border: 'border-purple-500', bg: 'bg-purple-500', header: 'bg-purple-600', text: 'text-white', hex: '#a855f7' },
  { key: 'pink', label: 'Rosa', border: 'border-pink-500', bg: 'bg-pink-500', header: 'bg-pink-600', text: 'text-white', hex: '#ec4899' },
];

const LABEL_COLORS = [
  { color: 'bg-red-500', text: 'text-white', name: 'Vermelho' },
  { color: 'bg-orange-400', text: 'text-white', name: 'Laranja' },
  { color: 'bg-amber-400', text: 'text-zinc-900', name: 'Âmbar' },
  { color: 'bg-emerald-500', text: 'text-white', name: 'Verde' },
  { color: 'bg-blue-500', text: 'text-white', name: 'Azul' },
  { color: 'bg-indigo-500', text: 'text-white', name: 'Índigo' },
  { color: 'bg-purple-500', text: 'text-white', name: 'Roxo' },
  { color: 'bg-pink-500', text: 'text-white', name: 'Rosa' },
];

function getColorCfg(key: string) {
  return LIST_COLORS.find(c => c.key === key) ?? LIST_COLORS[0]!;
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ── LocalStorage persistence ──

const BOARD_STORAGE_KEY = 'japdaily-personal-board';

function loadBoard(): BoardData {
  try {
    const raw = localStorage.getItem(BOARD_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { lists: [], cards: [] };
}

function saveBoard(data: BoardData) {
  localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(data));
}

// ── Card Detail Modal ──

function CardDetailModal({ card, lists, onClose, onUpdate, onDelete }: {
  card: BoardCard;
  lists: BoardList[];
  onClose: () => void;
  onUpdate: (card: BoardCard) => void;
  onDelete: (id: string) => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [dueDate, setDueDate] = useState(card.dueDate);
  const [labels, setLabels] = useState<BoardLabel[]>(card.labels);
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<CardComment[]>(card.comments);
  const [showLabelPicker, setShowLabelPicker] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]!.color);

  const listCfg = getColorCfg(lists.find(l => l.id === card.listId)?.color ?? 'blue');

  function handleSave() {
    onUpdate({ ...card, title: title.trim() || card.title, description, dueDate, labels, comments });
    onClose();
  }

  function handleAddComment() {
    if (!newComment.trim()) return;
    setComments(prev => [...prev, { id: uid(), text: newComment.trim(), author: 'Você', createdAt: new Date().toISOString() }]);
    setNewComment('');
  }

  function handleAddLabel() {
    if (!newLabelName.trim()) return;
    setLabels(prev => [...prev, { id: uid(), name: newLabelName.trim(), color: newLabelColor }]);
    setNewLabelName('');
    setShowLabelPicker(false);
  }

  function handleRemoveLabel(id: string) {
    setLabels(prev => prev.filter(l => l.id !== id));
  }

  const isOverdue = dueDate && new Date(dueDate) < new Date() && !card.completed;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto pb-10" onClick={onClose}>
      <div className="relative w-full max-w-2xl mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200" onClick={e => e.stopPropagation()}>
        {/* Header bar */}
        <div className={clsx('h-2 rounded-t-2xl', listCfg.bg)} />

        <div className="p-6 space-y-5">
          {/* Title */}
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <input
                type="text" value={title} onChange={e => setTitle(e.target.value)}
                className="w-full text-xl font-bold text-zinc-900 bg-transparent border-none outline-none placeholder:text-zinc-400 focus:ring-0"
                placeholder="Título do card..."
              />
              <p className="text-xs text-zinc-500 mt-1">em <span className="font-semibold" style={{ color: listCfg.hex }}>{lists.find(l => l.id === card.listId)?.name ?? 'Lista'}</span></p>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors"><X className="h-5 w-5 text-zinc-400" /></button>
          </div>

          {/* Labels */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" /> Labels</h4>
            <div className="flex flex-wrap gap-1.5">
              {labels.map(label => (
                <span key={label.id} className={clsx('inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold', label.color, LABEL_COLORS.find(l => l.color === label.color)?.text ?? 'text-white')}>
                  {label.name}
                  <button onClick={() => handleRemoveLabel(label.id)} className="ml-0.5 opacity-70 hover:opacity-100"><X className="h-3 w-3" /></button>
                </span>
              ))}
              <button onClick={() => setShowLabelPicker(v => !v)} className="inline-flex items-center gap-1 rounded-full border-2 border-dashed border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 transition-colors">
                <Plus className="h-3 w-3" /> Label
              </button>
            </div>
            {showLabelPicker && (
              <div className="mt-2 p-3 rounded-xl border border-zinc-200 bg-white shadow-md animate-fade-in space-y-2">
                <input type="text" value={newLabelName} onChange={e => setNewLabelName(e.target.value)} placeholder="Nome da label" className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300" />
                <div className="flex gap-1.5">{LABEL_COLORS.map(lc => (
                  <button key={lc.color} onClick={() => setNewLabelColor(lc.color)} className={clsx('h-6 w-6 rounded-full transition-transform', lc.color, newLabelColor === lc.color ? 'ring-2 ring-offset-2 ring-zinc-500 scale-110' : 'hover:scale-110')} />
                ))}</div>
                <button onClick={handleAddLabel} disabled={!newLabelName.trim()} className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 transition-colors">Adicionar</button>
              </div>
            )}
          </div>

          {/* Due date */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> Prazo</h4>
            <div className="flex items-center gap-2">
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className={clsx('rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 transition-colors', isOverdue ? 'border-red-300 text-red-700 focus:ring-red-200' : 'border-zinc-300 text-zinc-900 focus:ring-zinc-300')} />
              {dueDate && <span className={clsx('text-xs font-medium', isOverdue ? 'text-red-600' : 'text-zinc-500')}>{isOverdue ? 'Vencido!' : new Date(dueDate).toLocaleDateString('pt-BR')}</span>}
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Edit3 className="h-3.5 w-3.5" /> Descrição</h4>
            <textarea
              value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Adicione uma descrição detalhada..."
              className="w-full min-h-[80px] rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-700 outline-none focus:ring-2 focus:ring-zinc-300 resize-y placeholder:text-zinc-400"
            />
          </div>

          {/* Attachments placeholder */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Paperclip className="h-3.5 w-3.5" /> Anexos</h4>
            <button className="flex items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 transition-colors w-full justify-center">
              <Paperclip className="h-4 w-4" /> Arraste ou clique para anexar
            </button>
          </div>

          {/* Comments */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><MessageSquare className="h-3.5 w-3.5" /> Comentários ({comments.length})</h4>
            <div className="space-y-2 mb-3">
              {comments.map(c => (
                <div key={c.id} className="rounded-xl bg-white border border-zinc-200 p-3 shadow-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-bold text-white">{c.author[0]}</span>
                    <span className="text-xs font-semibold text-zinc-700">{c.author}</span>
                    <span className="text-[10px] text-zinc-400 ml-auto">{new Date(c.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>
                  <p className="text-sm text-zinc-600 pl-8">{c.text}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text" value={newComment} onChange={e => setNewComment(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddComment(); }}
                placeholder="Escreva um comentário..."
                className="flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400"
              />
              <button onClick={handleAddComment} disabled={!newComment.trim()} className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 transition-colors">Enviar</button>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-zinc-200 px-6 py-4">
          <button onClick={() => { onDelete(card.id); onClose(); }} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"><Trash2 className="h-3.5 w-3.5" /> Excluir card</button>
          <button onClick={handleSave} className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/20 transition-all">Salvar alterações</button>
        </div>
      </div>
    </div>
  );
}

// ── Sortable Kanban Card ──

function SortableCard({ card, listColor, onClick }: { card: BoardCard; listColor: string; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id, data: { card } });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const isOverdue = card.dueDate && new Date(card.dueDate) < new Date() && !card.completed;
  const colorCfg = getColorCfg(listColor);

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onClick}
      className={clsx(
        'rounded-xl bg-white border border-zinc-200 shadow-md hover:shadow-lg transition-all cursor-pointer group',
        isDragging && 'opacity-50 ring-2 ring-zinc-400 shadow-xl',
      )}
    >
      {/* Color strip */}
      <div className={clsx('h-1 rounded-t-xl', colorCfg.bg)} />

      <div className="p-3.5">
        <div className="flex items-start gap-1.5">
          <div {...attributes} {...listeners} className="mt-0.5 cursor-grab active:cursor-grabbing p-0.5 rounded opacity-0 group-hover:opacity-60 transition-opacity shrink-0">
            <GripVertical className="h-3 w-3 text-zinc-400" />
          </div>
          <div className="flex-1 min-w-0">
            {/* Labels */}
            {card.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {card.labels.map(l => (
                  <span key={l.id} className={clsx('rounded-full px-2 py-0.5 text-[10px] font-bold', l.color, LABEL_COLORS.find(lc => lc.color === l.color)?.text ?? 'text-white')}>
                    {l.name}
                  </span>
                ))}
              </div>
            )}

            <p className={clsx('text-sm font-semibold text-zinc-800 leading-snug', card.completed && 'line-through opacity-50')}>{card.title}</p>

            {card.description && <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{card.description}</p>}

            {/* Meta row */}
            <div className="flex items-center gap-3 mt-2.5 flex-wrap">
              {card.dueDate && (
                <span className={clsx('flex items-center gap-1 text-[11px] font-medium rounded-md px-1.5 py-0.5', isOverdue ? 'bg-red-100 text-red-700' : card.completed ? 'bg-emerald-100 text-emerald-700' : 'text-zinc-500')}>
                  <Clock className="h-3 w-3" />
                  {new Date(card.dueDate).toLocaleDateString('pt-BR')}
                </span>
              )}
              {card.comments.length > 0 && (
                <span className="flex items-center gap-0.5 text-[11px] text-zinc-400"><MessageSquare className="h-3 w-3" />{card.comments.length}</span>
              )}
              {card.attachments.length > 0 && (
                <span className="flex items-center gap-0.5 text-[11px] text-zinc-400"><Paperclip className="h-3 w-3" />{card.attachments.length}</span>
              )}
            </div>
          </div>
          {card.completed && <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />}
        </div>
      </div>
    </div>
  );
}

function CardOverlay({ card, listColor }: { card: BoardCard; listColor: string }) {
  const colorCfg = getColorCfg(listColor);
  return (
    <div className="w-72 rounded-xl bg-white border border-zinc-200 shadow-2xl">
      <div className={clsx('h-1 rounded-t-xl', colorCfg.bg)} />
      <div className="p-3.5">
        {card.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-1.5">
            {card.labels.map(l => <span key={l.id} className={clsx('rounded-full px-2 py-0.5 text-[10px] font-bold', l.color, LABEL_COLORS.find(lc => lc.color === l.color)?.text ?? 'text-white')}>{l.name}</span>)}
          </div>
        )}
        <p className="text-sm font-semibold text-zinc-800">{card.title}</p>
      </div>
    </div>
  );
}

// ── New List Dialog ──

function NewListDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, color: string, description: string) => void }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('blue');
  const [description, setDescription] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="relative w-full max-w-md mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className={clsx('h-2', getColorCfg(color).bg)} />
        <div className="p-6 space-y-4">
          <h3 className="text-lg font-bold text-zinc-900">Nova lista</h3>

          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1.5 block">Nome *</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Backlog, Sprint 1, Semana 30..." className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400" autoFocus />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1.5 block">Descrição</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Descreva o objetivo desta lista..." className="w-full min-h-[60px] rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-700 outline-none focus:ring-2 focus:ring-zinc-300 resize-y placeholder:text-zinc-400" />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2 block flex items-center gap-1.5"><Palette className="h-3.5 w-3.5" /> Cor da lista</label>
            <div className="flex gap-2 flex-wrap">
              {LIST_COLORS.map(c => (
                <button
                  key={c.key}
                  onClick={() => setColor(c.key)}
                  className={clsx('h-8 w-8 rounded-full transition-all', c.bg, color === c.key ? 'ring-2 ring-offset-2 ring-zinc-600 scale-110' : 'hover:scale-110')}
                  title={c.label}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <button onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 transition-colors">Cancelar</button>
          <button onClick={() => { if (name.trim()) { onCreate(name.trim(), color, description); onClose(); } }} disabled={!name.trim()} className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/20 transition-all disabled:opacity-40">Criar lista</button>
        </div>
      </div>
    </div>
  );
}

// ── Main PersonalBoard ──

export function PersonalBoard() {
  const [board, setBoard] = useState<BoardData>(loadBoard);
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban');
  const [showNewList, setShowNewList] = useState(false);
  const [selectedCard, setSelectedCard] = useState<BoardCard | null>(null);
  const [activeCard, setActiveCard] = useState<BoardCard | null>(null);
  const [expandedLists, setExpandedLists] = useState<Set<string>>(new Set());
  const [addingCardToList, setAddingCardToList] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [editingList, setEditingList] = useState<string | null>(null);
  const [editListName, setEditListName] = useState('');
  const [listMenuOpen, setListMenuOpen] = useState<string | null>(null);
  const newCardRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => { if (addingCardToList) newCardRef.current?.focus(); }, [addingCardToList]);

  const persist = useCallback((next: BoardData) => {
    setBoard(next);
    saveBoard(next);
  }, []);

  const sortedLists = useMemo(() => [...board.lists].sort((a, b) => a.position - b.position), [board.lists]);

  function getListCards(listId: string) {
    return board.cards.filter(c => c.listId === listId).sort((a, b) => a.position - b.position);
  }

  // ── List CRUD ──

  function createList(name: string, color: string, description: string) {
    const newList: BoardList = { id: uid(), name, color, coverImage: '', description, position: board.lists.length };
    persist({ ...board, lists: [...board.lists, newList] });
    setExpandedLists(prev => new Set(prev).add(newList.id));
  }

  function deleteList(listId: string) {
    if (!window.confirm('Tem certeza que deseja excluir esta lista e todos os seus cards?')) return;
    persist({ lists: board.lists.filter(l => l.id !== listId), cards: board.cards.filter(c => c.listId !== listId) });
  }

  function renameList(listId: string, name: string) {
    persist({ ...board, lists: board.lists.map(l => l.id === listId ? { ...l, name } : l) });
    setEditingList(null);
  }

  function changeListColor(listId: string, color: string) {
    persist({ ...board, lists: board.lists.map(l => l.id === listId ? { ...l, color } : l) });
  }

  // ── Card CRUD ──

  function addCard(listId: string) {
    if (!newCardTitle.trim()) return;
    const listCards = getListCards(listId);
    const newCard: BoardCard = {
      id: uid(), title: newCardTitle.trim(), description: '', listId, dueDate: '',
      labels: [], attachments: [], comments: [], completed: false, position: listCards.length,
    };
    persist({ ...board, cards: [...board.cards, newCard] });
    setNewCardTitle('');
    setAddingCardToList(null);
  }

  function updateCard(card: BoardCard) {
    persist({ ...board, cards: board.cards.map(c => c.id === card.id ? card : c) });
  }

  function deleteCard(cardId: string) {
    persist({ ...board, cards: board.cards.filter(c => c.id !== cardId) });
  }

  function toggleCardComplete(cardId: string) {
    persist({ ...board, cards: board.cards.map(c => c.id === cardId ? { ...c, completed: !c.completed } : c) });
  }

  // ── DnD handlers ──

  function handleDragStart(e: DragStartEvent) {
    const card = (e.active.data.current as any)?.card as BoardCard | undefined;
    if (card) setActiveCard(card);
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveCard(null);
    const { active, over } = e;
    if (!over) return;

    const draggedCard = (active.data.current as any)?.card as BoardCard | undefined;
    if (!draggedCard) return;

    let targetListId: string | null = null;

    if (board.lists.some(l => l.id === over.id)) {
      targetListId = over.id as string;
    } else {
      const overCard = board.cards.find(c => c.id === over.id);
      if (overCard) targetListId = overCard.listId;
    }

    if (targetListId && targetListId !== draggedCard.listId) {
      const targetCards = getListCards(targetListId);
      persist({
        ...board,
        cards: board.cards.map(c =>
          c.id === draggedCard.id ? { ...c, listId: targetListId!, position: targetCards.length } : c
        ),
      });
    }
  }

  function toggleExpand(listId: string) {
    setExpandedLists(prev => {
      const next = new Set(prev);
      next.has(listId) ? next.delete(listId) : next.add(listId);
      return next;
    });
  }

  // ── Inline add card component ──

  function InlineAddCard({ listId }: { listId: string }) {
    if (addingCardToList !== listId) {
      return (
        <button
          onClick={() => { setAddingCardToList(listId); setNewCardTitle(''); }}
          className="w-full flex items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 bg-white/60 px-4 py-3 text-sm font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 hover:bg-white hover:shadow-sm transition-all"
        >
          <Plus className="h-4 w-4" /> Novo card
        </button>
      );
    }

    return (
      <div className="rounded-xl bg-white border border-zinc-200 shadow-lg p-3 space-y-2 animate-fade-in">
        <input
          ref={newCardRef}
          type="text"
          value={newCardTitle}
          onChange={e => setNewCardTitle(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') addCard(listId); if (e.key === 'Escape') setAddingCardToList(null); }}
          placeholder="Título do card..."
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400"
        />
        <div className="flex items-center gap-2">
          <button onClick={() => addCard(listId)} disabled={!newCardTitle.trim()} className="rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 transition-colors">Adicionar</button>
          <button onClick={() => setAddingCardToList(null)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 transition-colors">Cancelar</button>
        </div>
      </div>
    );
  }

  // ── List context menu ──

  function ListMenu({ list }: { list: BoardList }) {
    const isOpen = listMenuOpen === list.id;
    return (
      <div className="relative">
        <button onClick={e => { e.stopPropagation(); setListMenuOpen(isOpen ? null : list.id); }} className="p-1.5 rounded-lg hover:bg-white/30 transition-colors">
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {isOpen && (
          <div className="absolute right-0 top-full mt-1 z-30 w-48 rounded-xl bg-white border border-zinc-200 shadow-2xl py-1 animate-fade-in" onClick={e => e.stopPropagation()}>
            <button onClick={() => { setEditingList(list.id); setEditListName(list.name); setListMenuOpen(null); }} className="w-full text-left px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors">
              <Edit3 className="h-3.5 w-3.5" /> Renomear
            </button>
            <div className="px-4 py-2">
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mb-1.5">Cor</p>
              <div className="flex gap-1 flex-wrap">
                {LIST_COLORS.map(c => (
                  <button key={c.key} onClick={() => { changeListColor(list.id, c.key); setListMenuOpen(null); }} className={clsx('h-5 w-5 rounded-full transition-transform', c.bg, list.color === c.key ? 'ring-2 ring-offset-1 ring-zinc-500 scale-110' : 'hover:scale-110')} />
                ))}
              </div>
            </div>
            <div className="border-t border-zinc-100 mt-1 pt-1">
              <button onClick={() => { deleteList(list.id); setListMenuOpen(null); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors">
                <Trash2 className="h-3.5 w-3.5" /> Excluir lista
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Render ──

  return (
    <div className="space-y-0">
      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="flex items-center rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <button onClick={() => setViewMode('list')} className={clsx('flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors', viewMode === 'list' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100')}>
            <LayoutList className="h-4 w-4" /> Lista
          </button>
          <button onClick={() => setViewMode('kanban')} className={clsx('flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors', viewMode === 'kanban' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100')}>
            <KanbanSquare className="h-4 w-4" /> Kanban
          </button>
        </div>

        <button
          onClick={() => setShowNewList(true)}
          className="flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/15 transition-all"
        >
          <Plus className="h-4 w-4" /> Nova lista
        </button>

        <span className="text-xs text-zinc-400 ml-auto">{board.lists.length} lista(s) · {board.cards.length} card(s)</span>
      </div>

      {/* Empty state */}
      {sortedLists.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
            <KanbanSquare className="h-8 w-8 text-zinc-300" strokeWidth={1.5} />
          </div>
          <h3 className="text-lg font-bold text-zinc-700 mb-1">Nenhuma lista criada</h3>
          <p className="text-sm text-zinc-500 mb-4 max-w-sm">Crie listas como "Backlog", "Semana 30", "Sprint 1" e organize seus cards dentro delas.</p>
          <button onClick={() => setShowNewList(true)} className="flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/15 transition-all">
            <Plus className="h-4 w-4" /> Criar primeira lista
          </button>
        </div>
      )}

      {/* ── KANBAN VIEW ── */}
      {viewMode === 'kanban' && sortedLists.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="overflow-x-auto -mx-1 px-1 pb-4">
            <div className="flex gap-4 min-w-max">
              {sortedLists.map(list => {
                const colorCfg = getColorCfg(list.color);
                const cards = getListCards(list.id);

                return (
                  <div key={list.id} id={list.id} className="w-[300px] shrink-0 flex flex-col rounded-2xl bg-white border border-zinc-200 shadow-xl overflow-hidden">
                    {/* List header */}
                    <div className={clsx('px-4 py-3 flex items-center gap-2', colorCfg.header, colorCfg.text)}>
                      {editingList === list.id ? (
                        <input
                          type="text" value={editListName} onChange={e => setEditListName(e.target.value)}
                          onBlur={() => { if (editListName.trim()) renameList(list.id, editListName.trim()); else setEditingList(null); }}
                          onKeyDown={e => { if (e.key === 'Enter' && editListName.trim()) renameList(list.id, editListName.trim()); if (e.key === 'Escape') setEditingList(null); }}
                          className="flex-1 bg-white/20 rounded-lg px-2 py-1 text-sm font-bold text-white outline-none placeholder:text-white/60"
                          autoFocus
                        />
                      ) : (
                        <h3 className="flex-1 text-sm font-bold tracking-wide truncate">{list.name}</h3>
                      )}
                      <span className="rounded-lg bg-white/20 px-2 py-0.5 text-xs font-bold tabular-nums">{cards.length}</span>
                      <ListMenu list={list} />
                    </div>

                    {list.description && <p className="px-4 py-2 text-xs text-zinc-500 border-b border-zinc-100">{list.description}</p>}

                    {/* Cards */}
                    <SortableContext items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>
                      <div className="px-3 py-3 space-y-2.5 flex-1 max-h-[calc(100vh-320px)] overflow-y-auto">
                        {cards.length === 0 && (
                          <div className="rounded-xl border-2 border-dashed border-zinc-300 bg-white/80 p-6 text-center">
                            <p className="text-xs text-zinc-400">Arraste cards aqui</p>
                          </div>
                        )}
                        {cards.map(card => (
                          <SortableCard key={card.id} card={card} listColor={list.color} onClick={() => setSelectedCard(card)} />
                        ))}
                        <InlineAddCard listId={list.id} />
                      </div>
                    </SortableContext>
                  </div>
                );
              })}
            </div>
          </div>
          <DragOverlay>
            {activeCard ? <CardOverlay card={activeCard} listColor={board.lists.find(l => l.id === activeCard.listId)?.color ?? 'blue'} /> : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* ── LIST VIEW ── */}
      {viewMode === 'list' && sortedLists.length > 0 && (
        <div className="space-y-3">
          {sortedLists.map(list => {
            const colorCfg = getColorCfg(list.color);
            const cards = getListCards(list.id);
            const isExpanded = expandedLists.has(list.id);
            const completedCount = cards.filter(c => c.completed).length;

            return (
              <div key={list.id} className="rounded-2xl bg-white border border-zinc-200 shadow-xl overflow-hidden">
                {/* Header */}
                <button
                  onClick={() => toggleExpand(list.id)}
                  className={clsx('w-full flex items-center gap-3 px-5 py-4 transition-colors', colorCfg.header, colorCfg.text, 'hover:brightness-110')}
                >
                  {isExpanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                  <h3 className="text-sm font-bold tracking-wide flex-1 text-left truncate">{list.name}</h3>
                  {list.description && <span className="text-xs opacity-70 hidden sm:inline truncate max-w-[200px]">{list.description}</span>}
                  <div className="flex items-center gap-2 shrink-0">
                    {completedCount > 0 && <span className="rounded-lg bg-white/20 px-2 py-0.5 text-[10px] font-bold">{completedCount} feito(s)</span>}
                    <span className="rounded-lg bg-white/20 px-2 py-0.5 text-xs font-bold tabular-nums">{cards.length}</span>
                  </div>
                  <div onClick={e => e.stopPropagation()}><ListMenu list={list} /></div>
                </button>

                {/* Expanded content */}
                {isExpanded && (
                  <div className="px-4 py-3 space-y-2 animate-fade-in border-t" style={{ borderColor: colorCfg.hex + '30' }}>
                    {cards.length === 0 ? (
                      <div className="py-6 text-center text-sm text-zinc-400">Nenhum card nesta lista</div>
                    ) : cards.map(card => {
                      const isOverdue = card.dueDate && new Date(card.dueDate) < new Date() && !card.completed;
                      return (
                        <div
                          key={card.id}
                          onClick={() => setSelectedCard(card)}
                          className={clsx(
                            'rounded-xl bg-white border border-zinc-200 p-4 cursor-pointer hover:shadow-lg transition-all group',
                            'shadow-md',
                            isOverdue && 'border-l-4 border-l-red-500',
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <button onClick={e => { e.stopPropagation(); toggleCardComplete(card.id); }} className={clsx('mt-0.5 h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors', card.completed ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-300 hover:border-zinc-400')}>
                              {card.completed && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                            </button>
                            <div className="flex-1 min-w-0">
                              {card.labels.length > 0 && (
                                <div className="flex flex-wrap gap-1 mb-1.5">
                                  {card.labels.map(l => <span key={l.id} className={clsx('rounded-full px-2 py-0.5 text-[10px] font-bold', l.color, LABEL_COLORS.find(lc => lc.color === l.color)?.text ?? 'text-white')}>{l.name}</span>)}
                                </div>
                              )}
                              <p className={clsx('text-sm font-semibold text-zinc-800', card.completed && 'line-through opacity-50')}>{card.title}</p>
                              {card.description && <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">{card.description}</p>}
                              <div className="flex items-center gap-3 mt-2">
                                {card.dueDate && (
                                  <span className={clsx('flex items-center gap-1 text-[11px] font-medium rounded-md px-1.5 py-0.5', isOverdue ? 'bg-red-100 text-red-700' : card.completed ? 'bg-emerald-100 text-emerald-700' : 'text-zinc-500')}>
                                    <Clock className="h-3 w-3" />{new Date(card.dueDate).toLocaleDateString('pt-BR')}
                                  </span>
                                )}
                                {card.comments.length > 0 && <span className="flex items-center gap-0.5 text-[11px] text-zinc-400"><MessageSquare className="h-3 w-3" />{card.comments.length}</span>}
                                {card.attachments.length > 0 && <span className="flex items-center gap-0.5 text-[11px] text-zinc-400"><Paperclip className="h-3 w-3" />{card.attachments.length}</span>}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <InlineAddCard listId={list.id} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {showNewList && <NewListDialog onClose={() => setShowNewList(false)} onCreate={createList} />}
      {selectedCard && <CardDetailModal card={selectedCard} lists={board.lists} onClose={() => setSelectedCard(null)} onUpdate={updateCard} onDelete={deleteCard} />}
    </div>
  );
}
