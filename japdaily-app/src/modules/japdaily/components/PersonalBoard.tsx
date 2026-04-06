import { useState, useMemo, useCallback, useRef, useEffect, memo } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import {
  Activity,
  AlertCircle,
  CalendarClock,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit3,
  GitBranch,
  Image as ImageIcon,
  KanbanSquare,
  LayoutDashboard,
  LayoutList,
  ListChecks,
  MessageSquare,
  MoreHorizontal,
  Palette,
  Paperclip,
  Plus,
  Square,
  Tag,
  Bell,
  Copy,
  Share2,
  Trash2,
  User,
  Users,
  X,
  Settings2,
} from 'lucide-react';
import { DesignTokens, PageToolbar, JapHubSpinningMark } from '@japhub/shared';
import { icons } from '../../../config/icons';
import { JAPDAILY_SECTION_METADATA } from '../../../config/japdailySectionMeta';
import { getBoardWallpaper, setBoardWallpaper } from '../boardWallpaperStorage';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  rectIntersection,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
  type CollisionDetection,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMyAlerts, useMyDay, useDelegationsIncoming, useOrganizerBoards, useUsers } from '../../../hooks/useJapDailyData';
import { japdailyApi, type AlertData, type OrgCardData } from '../../../services/japdailyApi';
import { OrgDelegationsHub } from './OrgDelegationsHub';
import { useJapDailyHeader } from '../../../contexts/JapDailyHeaderContext';
import toast from 'react-hot-toast';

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

interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  dueDate: string;
}

interface CardChecklist {
  id: string;
  title: string;
  items: ChecklistItem[];
}

interface BoardCardAssignee {
  id: string;
  name: string;
}

interface BoardCard {
  id: string;
  title: string;
  description: string;
  listId: string;
  startDate: string;
  dueDate: string;
  labels: BoardLabel[];
  attachments: string[];
  comments: CardComment[];
  checklists: CardChecklist[];
  coverImage: string;
  cardColor: string;
  completed: boolean;
  position: number;
  assignedTo?: BoardCardAssignee | null;
  linkedOrgCardId?: string;
}

interface BoardList {
  id: string;
  name: string;
  color: string;
  coverImage: string;
  description: string;
  position: number;
  linkedBoardId?: string;
  linkedOrgListId?: string;
  linkedBoardName?: string;
}

interface BoardData {
  lists: BoardList[];
  cards: BoardCard[];
}

// ── Color palette ──

const LIST_COLORS = [
  { key: 'slate', label: 'Cinza', bg: 'bg-zinc-200', header: 'bg-zinc-200', text: 'text-zinc-800', hex: '#d1d5db' },
  { key: 'red', label: 'Vermelho', bg: 'bg-red-200', header: 'bg-red-200', text: 'text-zinc-800', hex: '#fecaca' },
  { key: 'orange', label: 'Laranja', bg: 'bg-orange-200', header: 'bg-orange-200', text: 'text-zinc-800', hex: '#fed7aa' },
  { key: 'amber', label: 'Âmbar', bg: 'bg-amber-200', header: 'bg-amber-200', text: 'text-zinc-800', hex: '#fde68a' },
  { key: 'green', label: 'Verde', bg: 'bg-emerald-200', header: 'bg-emerald-200', text: 'text-zinc-800', hex: '#bbf7d0' },
  { key: 'teal', label: 'Teal', bg: 'bg-teal-200', header: 'bg-teal-200', text: 'text-zinc-800', hex: '#a5f3fc' },
  { key: 'blue', label: 'Azul', bg: 'bg-blue-200', header: 'bg-blue-200', text: 'text-zinc-800', hex: '#bfdbfe' },
  { key: 'indigo', label: 'Índigo', bg: 'bg-indigo-200', header: 'bg-indigo-200', text: 'text-zinc-800', hex: '#c7d2fe' },
  { key: 'purple', label: 'Roxo', bg: 'bg-purple-200', header: 'bg-purple-200', text: 'text-zinc-800', hex: '#e9d5ff' },
  { key: 'pink', label: 'Rosa', bg: 'bg-pink-200', header: 'bg-pink-200', text: 'text-zinc-800', hex: '#fbcfe8' },
];

const CARD_COLORS = [
  { key: '', label: 'Padrão (branco)', hex: '#ffffff', border: '#d4d4d8', swatch: '#ffffff' },
  { key: 'blue', label: 'Azul', hex: '#eff6ff', border: '#60a5fa', swatch: '#93bbfd' },
  { key: 'green', label: 'Verde', hex: '#f0fdf4', border: '#34d399', swatch: '#6ee7b7' },
  { key: 'amber', label: 'Âmbar', hex: '#fffbeb', border: '#fbbf24', swatch: '#fcd34d' },
  { key: 'pink', label: 'Rosa', hex: '#fdf2f8', border: '#f472b6', swatch: '#f9a8d4' },
  { key: 'purple', label: 'Roxo', hex: '#faf5ff', border: '#a78bfa', swatch: '#c4b5fd' },
  { key: 'red', label: 'Vermelho', hex: '#fef2f2', border: '#f87171', swatch: '#fca5a5' },
  { key: 'teal', label: 'Teal', hex: '#f0fdfa', border: '#2dd4bf', swatch: '#5eead4' },
];

const LABEL_COLORS = [
  { color: 'bg-red-500', text: 'text-white' },
  { color: 'bg-orange-400', text: 'text-white' },
  { color: 'bg-amber-400', text: 'text-zinc-900' },
  { color: 'bg-emerald-500', text: 'text-white' },
  { color: 'bg-blue-500', text: 'text-white' },
  { color: 'bg-indigo-500', text: 'text-white' },
  { color: 'bg-purple-500', text: 'text-white' },
  { color: 'bg-pink-500', text: 'text-white' },
];

const WALLPAPER_PRESETS: { label: string; css: string }[] = [
  { label: 'Aurora', css: 'linear-gradient(160deg, #e8eeff 0%, #f5e8ff 45%, #fff5eb 100%)' },
  { label: 'Oceano', css: 'linear-gradient(145deg, #dbeafe 0%, #e0f2fe 50%, #f0fdfa 100%)' },
  { label: 'Pôr do sol', css: 'linear-gradient(135deg, #fff1f2 0%, #fff7ed 40%, #fef9c3 100%)' },
  { label: 'Lavanda', css: 'linear-gradient(145deg, #f3e8ff 0%, #ede9fe 50%, #faf5ff 100%)' },
  { label: 'Menta', css: 'linear-gradient(150deg, #ecfdf5 0%, #d1fae5 40%, #f0fdf4 100%)' },
  { label: 'Pêssego', css: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 50%, #fef3c7 100%)' },
  { label: 'Rosa', css: 'linear-gradient(140deg, #fdf2f8 0%, #fce7f3 45%, #fff1f2 100%)' },
  { label: 'Céu', css: 'linear-gradient(165deg, #eff6ff 0%, #dbeafe 35%, #f0f9ff 100%)' },
  { label: 'Sálvia', css: 'linear-gradient(150deg, #f7fee7 0%, #ecfccb 50%, #f7fee7 100%)' },
  { label: 'Ametista', css: 'linear-gradient(145deg, #ede9fe 0%, #ddd6fe 40%, #f5f3ff 100%)' },
  { label: 'Coral', css: 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 35%, #fecaca 100%)' },
  { label: 'Areia', css: 'linear-gradient(180deg, #fafaf9 0%, #f5f5f4 50%, #e7e5e4 100%)' },
  { label: 'Gelo', css: 'linear-gradient(160deg, #f8fafc 0%, #e2e8f0 45%, #f1f5f9 100%)' },
  { label: 'Uva', css: 'linear-gradient(145deg, #fae8ff 0%, #e9d5ff 40%, #f3e8ff 100%)' },
  { label: 'Floresta', css: 'linear-gradient(145deg, #f0fdf4 0%, #bbf7d0 40%, #d9f99d 100%)' },
  { label: 'Índigo', css: 'linear-gradient(160deg, #eef2ff 0%, #c7d2fe 35%, #e0e7ff 100%)' },
];

const PERSONAL_BOARD_WP_KEY = '__personal_board__';
const MAX_WP_CHARS = 600_000;

function compressWallpaperImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('canvas')); return; }
        const { naturalWidth: nw, naturalHeight: nh } = img;
        let maxSide = 1600, quality = 0.78;
        for (let i = 0; i < 28; i++) {
          const scale = Math.min(1, maxSide / Math.max(nw, nh));
          canvas.width = Math.max(1, Math.round(nw * scale));
          canvas.height = Math.max(1, Math.round(nh * scale));
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= MAX_WP_CHARS) { resolve(dataUrl); return; }
          maxSide = Math.floor(maxSide * 0.78);
          quality = Math.max(0.38, quality * 0.9);
        }
        canvas.width = 360;
        canvas.height = Math.max(1, Math.round((nh / nw) * 360));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.38));
      } catch (e) { reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('load')); };
    img.src = url;
  });
}

function getColorCfg(key: string) {
  return LIST_COLORS.find(c => c.key === key) ?? LIST_COLORS[0]!;
}

function getCardBg(key: string) {
  return CARD_COLORS.find(c => c.key === key)?.hex ?? '#ffffff';
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDateRange(start: string, end: string) {
  const fmt = (d: string) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  if (start && end) return `${fmt(start)} → ${fmt(end)}`;
  if (end) return `até ${fmt(end)}`;
  if (start) return `desde ${fmt(start)}`;
  return '';
}

function ensureCardFields(c: any): BoardCard {
  return {
    ...c,
    description: c.description ?? '',
    startDate: c.startDate ?? '',
    labels: c.labels ?? [],
    comments: c.comments ?? [],
    attachments: c.attachments ?? [],
    checklists: (c.checklists ?? []).map((cl: any) => ({
      ...cl,
      items: (cl.items ?? []).map((it: any) => ({ ...it, dueDate: it.dueDate ?? '' })),
    })),
    coverImage: c.coverImage ?? '',
    cardColor: c.cardColor ?? '',
  };
}

// ── Org → Local mapping helpers ──

function hexToColorKey(hex: string | null | undefined): string {
  if (!hex) return 'slate';
  const h = hex.toLowerCase().replace(/^#/, '');
  const match = LIST_COLORS.find(c => c.hex.replace('#', '').toLowerCase() === h);
  if (match) return match.key;
  const distMap: [string, number][] = LIST_COLORS.map(c => {
    const r1 = parseInt(h.slice(0, 2) || '0', 16), g1 = parseInt(h.slice(2, 4) || '0', 16), b1 = parseInt(h.slice(4, 6) || '0', 16);
    const ch = c.hex.replace('#', '');
    const r2 = parseInt(ch.slice(0, 2), 16), g2 = parseInt(ch.slice(2, 4), 16), b2 = parseInt(ch.slice(4, 6), 16);
    return [c.key, Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2)] as [string, number];
  });
  distMap.sort((a, b) => a[1] - b[1]);
  return distMap[0]?.[0] ?? 'slate';
}

function orgChecklistsToLocal(oc: import('../../../services/japdailyApi').OrgCardData): CardChecklist[] {
  return (oc.checklists ?? []).map(cl => ({
    id: cl.id,
    title: cl.title,
    items: (cl.items ?? []).map(it => ({
      id: it.id,
      text: it.text,
      checked: it.checked,
      dueDate: it.dueDate ?? '',
    })),
  }));
}

function orgCardToLocal(oc: import('../../../services/japdailyApi').OrgCardData, localListId: string): BoardCard {
  return {
    id: uid(),
    title: oc.title,
    description: oc.description ?? '',
    listId: localListId,
    startDate: oc.startDate ?? '',
    dueDate: oc.dueDate ?? '',
    labels: (oc.labels ?? []).map(l => ({ id: l.label.id, name: l.label.name, color: l.label.color })),
    attachments: [],
    comments: [],
    checklists: orgChecklistsToLocal(oc),
    coverImage: oc.coverImage ?? '',
    cardColor: oc.cardColor ?? '',
    completed: oc.completed,
    position: oc.position,
    assignedTo: oc.assignedTo ? { id: oc.assignedTo.id, name: oc.assignedTo.name } : null,
    linkedOrgCardId: oc.id,
  };
}

// ── LocalStorage ──

const BOARD_STORAGE_KEY = 'japdaily-personal-board';

function loadBoard(): BoardData {
  try {
    const raw = localStorage.getItem(BOARD_STORAGE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { lists: d.lists ?? [], cards: (d.cards ?? []).map(ensureCardFields) };
    }
  } catch { /* ignore */ }
  return { lists: [], cards: [] };
}

function saveBoard(data: BoardData): boolean {
  try {
    localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error('Erro ao salvar no localStorage:', err);
    return false;
  }
}

// ── Inline Add Card (OUTSIDE main component to avoid re-render bug) ──

function InlineAddCard({ listId, isAdding, onStartAdd, onAdd, onCancel }: {
  listId: string;
  isAdding: boolean;
  onStartAdd: () => void;
  onAdd: (title: string) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAdding) {
      setTitle('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isAdding]);

  if (!isAdding) {
    return (
      <button onClick={onStartAdd} className="w-full flex items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 bg-white/60 px-4 py-2.5 text-[13px] font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 hover:bg-white hover:shadow-sm transition-all">
        <Plus className="h-4 w-4" /> Novo card
      </button>
    );
  }

  return (
    <div className="rounded-xl bg-white border border-zinc-200 shadow-lg p-3 space-y-2 animate-fade-in">
      <input
        ref={inputRef}
        type="text"
        value={title}
        onChange={e => setTitle(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && title.trim()) { onAdd(title.trim()); setTitle(''); }
          if (e.key === 'Escape') onCancel();
        }}
        placeholder="Título do card..."
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400"
      />
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => { if (title.trim()) { onAdd(title.trim()); setTitle(''); } }} disabled={!title.trim()} className={DesignTokens.japhub.button.primarySm}>Adicionar</button>
        <button type="button" onClick={onCancel} className={DesignTokens.japhub.button.ghostSm}>Cancelar</button>
      </div>
    </div>
  );
}

// ── Card Detail Modal ──

function CardDetailModal({ card, lists, onClose, onUpdate, onDelete, onOpenOrganizer, availableUsers }: {
  card: BoardCard;
  lists: BoardList[];
  onClose: () => void;
  onUpdate: (card: BoardCard) => void;
  onDelete: (id: string) => void;
  onOpenOrganizer?: () => void;
  availableUsers?: { id: string; name: string }[];
}) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [startDate, setStartDate] = useState(card.startDate);
  const [dueDate, setDueDate] = useState(card.dueDate);
  const [labels, setLabels] = useState<BoardLabel[]>(card.labels);
  const [checklists, setChecklists] = useState<CardChecklist[]>(card.checklists);
  const [coverImage, setCoverImage] = useState(card.coverImage);
  const [cardColor, setCardColor] = useState(card.cardColor);
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<CardComment[]>(card.comments);
  const [showLabelPicker, setShowLabelPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]!.color);
  const [attachments, setAttachments] = useState<string[]>(card.attachments);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [addingItemTo, setAddingItemTo] = useState<string | null>(null);
  const [newItemText, setNewItemText] = useState('');
  const [assignedTo, setAssignedTo] = useState<BoardCardAssignee | null>(card.assignedTo ?? null);

  const listCfg = getColorCfg(lists.find(l => l.id === card.listId)?.color ?? 'blue');
  const isOverdue = dueDate && new Date(dueDate) < new Date() && !card.completed;

  function handleSave() {
    const updated = { ...card, title: title.trim() || card.title, description, startDate, dueDate, labels, comments, checklists, coverImage, cardColor, attachments, assignedTo };
    onUpdate(updated);
    toast.success('Card salvo!');
  }

  function handleAddAttachment(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        if (ev.target?.result) setAttachments(prev => [...prev, ev.target!.result as string]);
      };
      reader.readAsDataURL(file);
    });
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

  function addChecklist() {
    if (!newChecklistTitle.trim()) return;
    setChecklists(prev => [...prev, { id: uid(), title: newChecklistTitle.trim(), items: [] }]);
    setNewChecklistTitle('');
  }

  function removeChecklist(clId: string) {
    setChecklists(prev => prev.filter(c => c.id !== clId));
  }

  function addChecklistItem(clId: string) {
    if (!newItemText.trim()) return;
    setChecklists(prev => prev.map(cl => cl.id === clId ? { ...cl, items: [...cl.items, { id: uid(), text: newItemText.trim(), checked: false, dueDate: '' }] } : cl));
    setNewItemText('');
    setAddingItemTo(null);
  }

  function setChecklistItemDueDate(clId: string, itemId: string, date: string) {
    setChecklists(prev => prev.map(cl => cl.id === clId ? { ...cl, items: cl.items.map(it => it.id === itemId ? { ...it, dueDate: date } : it) } : cl));
  }

  function toggleChecklistItem(clId: string, itemId: string) {
    setChecklists(prev => prev.map(cl => cl.id === clId ? { ...cl, items: cl.items.map(it => it.id === itemId ? { ...it, checked: !it.checked } : it) } : cl));
  }

  function removeChecklistItem(clId: string, itemId: string) {
    setChecklists(prev => prev.map(cl => cl.id === clId ? { ...cl, items: cl.items.filter(it => it.id !== itemId) } : cl));
  }

  const totalCheckItems = checklists.reduce((s, cl) => s + cl.items.length, 0);
  const checkedItems = checklists.reduce((s, cl) => s + cl.items.filter(it => it.checked).length, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[5vh] bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto pb-10" onClick={onClose}>
      <div className="relative w-full max-w-2xl mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200" onClick={e => e.stopPropagation()} style={{ backgroundColor: getCardBg(cardColor) }}>
        {/* Color bar */}
        <div className={clsx('h-2 rounded-t-2xl', listCfg.bg)} />

        {/* Cover image */}
        {coverImage && (
          <div className="relative h-40 overflow-hidden">
            <img src={coverImage} alt="Capa" className="w-full h-full object-cover" />
            <button onClick={() => setCoverImage('')} className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/40 text-white hover:bg-black/60 transition-colors"><X className="h-4 w-4" /></button>
          </div>
        )}

        <div className="p-6 space-y-5">
          {/* Title */}
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full text-lg font-bold text-zinc-900 bg-transparent border-none outline-none placeholder:text-zinc-400 focus:ring-0" placeholder="Título do card..." />
              <p className="text-[11px] text-zinc-500 mt-0.5">em <span className="font-semibold" style={{ color: listCfg.hex }}>{lists.find(l => l.id === card.listId)?.name ?? 'Lista'}</span></p>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors"><X className="h-5 w-5 text-zinc-400" /></button>
          </div>

          {/* Labels */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" /> Labels</h4>
            <div className="flex flex-wrap gap-1.5">
              {labels.map(label => (
                <span key={label.id} className={clsx('inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold', label.color, LABEL_COLORS.find(l => l.color === label.color)?.text ?? 'text-white')}>
                  {label.name}
                  <button onClick={() => setLabels(prev => prev.filter(l => l.id !== label.id))} className="ml-0.5 opacity-70 hover:opacity-100"><X className="h-3 w-3" /></button>
                </span>
              ))}
              <button onClick={() => setShowLabelPicker(v => !v)} className="inline-flex items-center gap-1 rounded-full border-2 border-dashed border-zinc-300 px-3 py-1 text-[11px] font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 transition-colors">
                <Plus className="h-3 w-3" /> Label
              </button>
            </div>
            {showLabelPicker && (
              <div className="mt-2 p-3 rounded-xl border border-zinc-200 bg-white shadow-md animate-fade-in space-y-2">
                <input type="text" value={newLabelName} onChange={e => setNewLabelName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleAddLabel(); }} placeholder="Nome da label" className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300" />
                <div className="flex gap-1.5">{LABEL_COLORS.map(lc => (
                  <button key={lc.color} onClick={() => setNewLabelColor(lc.color)} className={clsx('h-6 w-6 rounded-full transition-transform', lc.color, newLabelColor === lc.color ? 'ring-2 ring-offset-2 ring-zinc-500 scale-110' : 'hover:scale-110')} />
                ))}</div>
                <button type="button" onClick={handleAddLabel} disabled={!newLabelName.trim()} className={DesignTokens.japhub.button.primarySm}>Adicionar</button>
              </div>
            )}
          </div>

          {/* Dates */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> Prazo</h4>
            <div className="flex items-center gap-3 flex-wrap">
              <div>
                <label className="text-[10px] text-zinc-600 font-semibold block mb-1">Início</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300" />
              </div>
              <span className="text-zinc-300 mt-4">→</span>
              <div>
                <label className="text-[10px] text-zinc-600 font-semibold block mb-1">Fim</label>
                <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className={clsx('rounded-lg border bg-white px-3 py-2 text-[13px] outline-none focus:ring-2 transition-colors', isOverdue ? 'border-red-300 text-red-700 focus:ring-red-200' : 'border-zinc-300 text-zinc-900 focus:ring-zinc-300')} />
              </div>
              {(startDate || dueDate) && <span className={clsx('text-[11px] font-medium mt-4', isOverdue ? 'text-red-600' : 'text-zinc-500')}>{isOverdue ? 'Vencido!' : formatDateRange(startDate, dueDate)}</span>}
            </div>
          </div>

          {/* Cover image */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><ImageIcon className="h-3.5 w-3.5" /> Foto de capa</h4>
            {coverImage ? (
              <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                <img src={coverImage} alt="Capa" className="w-full h-32 object-cover" />
                <button onClick={() => setCoverImage('')} className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/50 text-white hover:bg-black/70 transition-colors"><X className="h-4 w-4" /></button>
              </div>
            ) : (
              <label className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 bg-white px-4 py-5 cursor-pointer hover:border-zinc-400 hover:bg-zinc-50 transition-all">
                <ImageIcon className="h-6 w-6 text-zinc-400" />
                <span className="text-[13px] font-medium text-zinc-600">Clique para escolher uma imagem</span>
                <span className="text-[11px] text-zinc-400">JPG, PNG ou WebP</span>
                <input type="file" accept="image/*" className="hidden" onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = ev => { if (ev.target?.result) setCoverImage(ev.target.result as string); };
                  reader.readAsDataURL(file);
                }} />
              </label>
            )}
          </div>

          {/* Card color */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Palette className="h-3.5 w-3.5" /> Cor do card</h4>
            <div className="flex gap-2.5 flex-wrap">
              {CARD_COLORS.map(cc => (
                <button
                  key={cc.key}
                  onClick={() => setCardColor(cc.key)}
                  title={cc.label}
                  className={clsx('h-8 w-8 rounded-full transition-all', cardColor === cc.key ? 'scale-110 ring-2 ring-offset-2 ring-zinc-500' : 'hover:scale-110')}
                  style={{ backgroundColor: cc.swatch, border: `2.5px solid ${cc.border}` }}
                />
              ))}
            </div>
          </div>

          {/* Responsável */}
          {availableUsers && availableUsers.length > 0 && (
            <div>
              <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> Responsável</h4>
              <div className="flex items-center gap-3">
                <select
                  value={assignedTo?.id ?? ''}
                  onChange={e => {
                    const userId = e.target.value;
                    if (!userId) { setAssignedTo(null); return; }
                    const u = availableUsers.find(u => u.id === userId);
                    if (u) setAssignedTo({ id: u.id, name: u.name });
                  }}
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300"
                >
                  <option value="">— Ninguém —</option>
                  {availableUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                {assignedTo && (
                  <div className="flex items-center gap-2 rounded-lg bg-zinc-100 px-3 py-1.5 shrink-0">
                    <div className="h-6 w-6 rounded-full bg-zinc-800 text-white text-[10px] font-bold flex items-center justify-center">
                      {assignedTo.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-[12px] font-medium text-zinc-700 max-w-[120px] truncate">{assignedTo.name}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Edit3 className="h-3.5 w-3.5" /> Descrição</h4>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Adicione uma descrição detalhada..." className="w-full min-h-[80px] rounded-xl border border-zinc-300 bg-white px-4 py-3 text-[13px] text-zinc-700 outline-none focus:ring-2 focus:ring-zinc-300 resize-y placeholder:text-zinc-400" />
          </div>

          {/* Checklists */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ListChecks className="h-3.5 w-3.5" /> Checklists
              {totalCheckItems > 0 && <span className="text-[10px] text-zinc-500 font-normal ml-1">({checkedItems}/{totalCheckItems})</span>}
            </h4>
            {onOpenOrganizer && (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 mb-3 text-[12px] text-zinc-600">
                <p className="leading-snug">
                  Para delegações, anexos por item e colaboração avançada, use os <button type="button" onClick={() => { onOpenOrganizer(); onClose(); }} className="font-bold text-zinc-900 underline underline-offset-2 hover:text-zinc-700">Quadros</button>.
                </p>
              </div>
            )}

            {checklists.map(cl => {
              const done = cl.items.filter(it => it.checked).length;
              const pct = cl.items.length ? Math.round((done / cl.items.length) * 100) : 0;
              return (
                <div key={cl.id} className="mb-3 rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-100">
                    <CheckSquare className="h-3.5 w-3.5 text-zinc-400" />
                    <span className="text-[13px] font-bold text-zinc-800 flex-1">{cl.title}</span>
                    <span className="text-[10px] text-zinc-400 tabular-nums">{done}/{cl.items.length}</span>
                    <button onClick={() => removeChecklist(cl.id)} className="p-1 rounded hover:bg-red-50 text-zinc-400 hover:text-red-500 transition-colors"><Trash2 className="h-3 w-3" /></button>
                  </div>
                  {/* Progress bar */}
                  {cl.items.length > 0 && (
                    <div className="h-1 bg-zinc-100"><div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${pct}%` }} /></div>
                  )}
                  <div className="px-4 py-2 space-y-1">
                    {cl.items.map(item => {
                      const itemOverdue = item.dueDate && !item.checked && new Date(item.dueDate) < new Date();
                      return (
                        <div key={item.id} className={clsx('flex items-center gap-2 group py-1 rounded-lg px-1 -mx-1 transition-colors', itemOverdue && 'bg-red-50')}>
                          <button onClick={() => toggleChecklistItem(cl.id, item.id)} className="shrink-0">
                            {item.checked ? <CheckSquare className="h-4 w-4 text-emerald-500" /> : <Square className="h-4 w-4 text-zinc-300 hover:text-zinc-400" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <span className={clsx('text-[13px] block', item.checked ? 'line-through text-zinc-400' : 'text-zinc-700')}>{item.text}</span>
                            {item.dueDate && (
                              <span className={clsx('text-[10px] font-semibold flex items-center gap-0.5 mt-0.5', itemOverdue ? 'text-red-600' : item.checked ? 'text-emerald-600' : 'text-zinc-500')}>
                                <Clock className="h-2.5 w-2.5" />
                                {itemOverdue ? 'Atrasada · ' : ''}{new Date(item.dueDate).toLocaleDateString('pt-BR')}
                              </span>
                            )}
                          </div>
                          <input
                            type="date"
                            value={item.dueDate}
                            onChange={e => setChecklistItemDueDate(cl.id, item.id, e.target.value)}
                            className="h-7 w-7 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer shrink-0 text-[10px] [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                            title="Definir prazo"
                            style={{ colorScheme: 'light' }}
                          />
                          <button onClick={() => removeChecklistItem(cl.id, item.id)} className="p-0.5 rounded opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition-all shrink-0"><X className="h-3 w-3" /></button>
                        </div>
                      );
                    })}
                    {addingItemTo === cl.id ? (
                      <div className="mt-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newItemText}
                            onChange={e => setNewItemText(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addChecklistItem(cl.id);
                              }
                              if (e.key === 'Escape') setAddingItemTo(null);
                            }}
                            placeholder="Novo item..."
                            className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-[13px] outline-none focus:ring-2 focus:ring-zinc-300"
                            autoFocus
                          />
                          <button type="button" onClick={() => setAddingItemTo(null)} className="shrink-0 text-[11px] text-zinc-500 hover:text-zinc-700" title="Cancelar">
                            ✕
                          </button>
                        </div>
                        <p className="text-[10px] text-zinc-400">Enter para adicionar</p>
                      </div>
                    ) : (
                      <button onClick={() => { setAddingItemTo(cl.id); setNewItemText(''); }} className="flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-zinc-600 py-1 transition-colors"><Plus className="h-3 w-3" /> Adicionar item</button>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="space-y-1">
              <input
                type="text"
                value={newChecklistTitle}
                onChange={e => setNewChecklistTitle(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addChecklist();
                  }
                }}
                placeholder="Nome do checklist..."
                className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2 text-[13px] outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400"
              />
              <p className="text-[10px] text-zinc-400">Enter para criar o checklist</p>
            </div>
          </div>

          {/* Attachments */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Paperclip className="h-3.5 w-3.5" /> Anexos ({attachments.length})</h4>
            {attachments.length > 0 && (
              <div className="space-y-2 mb-3">
                {attachments.map((att, idx) => {
                  const isImage = att.startsWith('data:image');
                  return (
                    <div key={idx} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-2.5 shadow-sm group">
                      {isImage ? (
                        <img src={att} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><Paperclip className="h-4 w-4 text-zinc-400" /></div>
                      )}
                      <span className="text-[13px] text-zinc-700 flex-1 truncate">Anexo {idx + 1}</span>
                      <button onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))} className="p-1 rounded-lg text-zinc-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><X className="h-3.5 w-3.5" /></button>
                    </div>
                  );
                })}
              </div>
            )}
            <label className="flex items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 px-4 py-3 text-[13px] text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 transition-colors w-full justify-center cursor-pointer">
              <Paperclip className="h-4 w-4" /> Clique para anexar arquivo
              <input type="file" multiple className="hidden" onChange={e => handleAddAttachment(e.target.files)} />
            </label>
          </div>

          {/* Comments */}
          <div>
            <h4 className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><MessageSquare className="h-3.5 w-3.5" /> Comentários ({comments.length})</h4>
            <div className="space-y-2 mb-3">
              {comments.map(c => (
                <div key={c.id} className="rounded-xl bg-white border border-zinc-200 p-3 shadow-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-bold text-white">{c.author[0]}</span>
                    <span className="text-[11px] font-bold text-zinc-700">{c.author}</span>
                    <span className="text-[10px] text-zinc-400 ml-auto">{new Date(c.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>
                  <p className="text-[13px] text-zinc-600 pl-8">{c.text}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <input
                type="text"
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddComment();
                  }
                }}
                placeholder="Escreva um comentário..."
                className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-[13px] outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400"
              />
              <p className="text-[10px] text-zinc-400">Enter para enviar</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-200 px-6 py-4">
          <button type="button" onClick={() => { onDelete(card.id); onClose(); }} className={clsx(DesignTokens.button.danger, 'text-xs min-h-0 px-3 py-2 gap-1.5')}>
            <Trash2 className="h-3.5 w-3.5" /> Excluir card
          </button>
          <button type="button" onClick={handleSave} className={clsx(DesignTokens.button.primary, 'px-5')}>Salvar alterações</button>
        </div>
      </div>
    </div>
  );
}

// ── Sortable Kanban Card ──

function SortableCard({ card, listColor, onClick, onDuplicate, onToggleComplete }: {
  card: BoardCard; listColor: string; onClick: () => void; onDuplicate?: (card: BoardCard) => void; onToggleComplete?: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id, data: { card } });
  const cardBg = getCardBg(card.cardColor);
  const style: React.CSSProperties = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1, backgroundColor: cardBg };
  const isOverdue = card.dueDate && new Date(card.dueDate) < new Date() && !card.completed;
  const colorCfg = getColorCfg(listColor);
  const totalCheck = card.checklists.reduce((s, cl) => s + cl.items.length, 0);
  const doneCheck = card.checklists.reduce((s, cl) => s + cl.items.filter(i => i.checked).length, 0);
  const overdueItems = card.checklists.reduce((s, cl) => s + cl.items.filter(i => i.dueDate && !i.checked && new Date(i.dueDate) < new Date()).length, 0);
  const dateStr = formatDateRange(card.startDate, card.dueDate);

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      className={clsx('rounded-xl border border-zinc-200 shadow-md hover:shadow-lg cursor-grab active:cursor-grabbing transition-all group relative touch-none',
        isDragging && 'ring-2 ring-zinc-400 shadow-xl', card.completed && 'border-green-200', isOverdue && 'border-l-4 border-l-red-400')}>
      {onDuplicate && (
        <button onClick={e => { e.stopPropagation(); onDuplicate(card); }}
          className="absolute top-2 right-8 z-10 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg bg-white/90 border border-zinc-200 shadow-sm hover:bg-zinc-100" title="Duplicar card">
          <Copy className="h-3 w-3 text-zinc-500" />
        </button>
      )}
      {onToggleComplete && (
        <button onClick={e => { e.stopPropagation(); onToggleComplete(card.id); }}
          className={clsx('absolute top-2 right-2 z-10 h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors',
            card.completed ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-300 bg-white opacity-0 group-hover:opacity-100 hover:border-emerald-400')}
          title={card.completed ? 'Marcar como pendente' : 'Marcar como concluído'}>
          {card.completed && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
        </button>
      )}
      <div onClick={onClick}>
        <div className={clsx('h-1 rounded-t-xl', colorCfg.bg)} />
        {card.coverImage && <img src={card.coverImage} alt="" className="w-full aspect-square object-cover rounded-t-xl pointer-events-none" />}
        <div className="p-3">
          <div className="flex-1 min-w-0">
            {card.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1.5">
                {card.labels.map(l => <span key={l.id} className={clsx('rounded-full px-1.5 py-0.5 text-[10px] font-bold', l.color, LABEL_COLORS.find(lc => lc.color === l.color)?.text ?? 'text-white')}>{l.name}</span>)}
              </div>
            )}
            <p className={clsx('text-sm font-semibold text-zinc-800 leading-snug pr-10', card.completed && 'line-through opacity-60')}>{card.title}</p>
            {card.description && <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2">{card.description}</p>}
            <div className="flex items-center gap-2.5 mt-1.5 flex-wrap text-[11px] text-zinc-500">
              {dateStr && (
                <span className={clsx('flex items-center gap-0.5', isOverdue ? 'text-red-500 font-semibold' : card.completed ? 'text-emerald-600' : '')}>
                  <Clock className="h-3 w-3" />{dateStr}
                </span>
              )}
              {totalCheck > 0 && <span className={clsx('flex items-center gap-0.5', doneCheck === totalCheck ? 'text-emerald-600' : overdueItems > 0 ? 'text-red-600' : '')}><CheckSquare className="h-3 w-3" />{doneCheck}/{totalCheck}</span>}
              {overdueItems > 0 && <span className="flex items-center gap-0.5 text-red-600"><Clock className="h-3 w-3" />{overdueItems} atrasada{overdueItems > 1 ? 's' : ''}</span>}
              {card.comments.length > 0 && <span className="flex items-center gap-0.5 text-zinc-400"><MessageSquare className="h-3 w-3" />{card.comments.length}</span>}
              {card.attachments.length > 0 && <span className="flex items-center gap-0.5 text-zinc-400"><Paperclip className="h-3 w-3" />{card.attachments.length}</span>}
              {card.assignedTo && (
                <span className="flex items-center gap-1 ml-auto" title={card.assignedTo.name}>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-800 text-[9px] font-bold text-white shrink-0">
                    {card.assignedTo.name.charAt(0).toUpperCase()}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardOverlay({ card, listColor }: { card: BoardCard; listColor: string }) {
  const colorCfg = getColorCfg(listColor);
  return (
    <div className="w-72 rounded-xl bg-white border border-zinc-200 shadow-2xl rotate-2" style={{ backgroundColor: getCardBg(card.cardColor) }}>
      <div className={clsx('h-1 rounded-t-xl', colorCfg.bg)} />
      {card.coverImage && <img src={card.coverImage} alt="" className="w-full aspect-square object-cover rounded-t-xl" />}
      <div className="p-3">
        {card.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-1.5">
            {card.labels.map(l => <span key={l.id} className={clsx('rounded-full px-1.5 py-0.5 text-[10px] font-bold', l.color, LABEL_COLORS.find(lc => lc.color === l.color)?.text ?? 'text-white')}>{l.name}</span>)}
          </div>
        )}
        <p className="text-sm font-semibold text-zinc-800">{card.title}</p>
      </div>
    </div>
  );
}

function DroppableColumn({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={clsx(className, isOver && 'ring-2 ring-zinc-400/40')}>
      {children}
    </div>
  );
}

function SortableColumn({ id, children, className }: {
  id: string;
  children: (handleProps: Record<string, any>) => React.ReactNode;
  className?: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `list-${id}`,
    data: { type: 'list', listId: id },
  });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: `drop-${id}`, data: { listId: id } });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform ? { ...transform, scaleX: 1, scaleY: 1 } : null),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
  const combinedRef = (node: HTMLDivElement | null) => {
    setNodeRef(node);
    setDropRef(node);
  };
  return (
    <div ref={combinedRef} style={style} className={clsx(className, isDragging && 'ring-2 ring-indigo-400/50 shadow-2xl z-50', isOver && !isDragging && 'ring-2 ring-zinc-400/40')}>
      {children({ ...attributes, ...listeners })}
    </div>
  );
}

// ── New List Dialog ──

function NewListDialog({ onClose, onCreate, boards }: {
  onClose: () => void;
  onCreate: (name: string, color: string, description: string, boardId?: string) => void;
  boards?: { id: string; name: string; boardColor: string | null; area?: { label: string } }[];
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('blue');
  const [description, setDescription] = useState('');
  const [boardId, setBoardId] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="relative w-full max-w-md mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="h-3 rounded-t-2xl" style={{ backgroundColor: getColorCfg(color).hex }} />
        <div className="p-6 space-y-4">
          <h3 className="text-base font-bold text-zinc-900">Nova lista</h3>
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Nome *</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && name.trim()) { onCreate(name.trim(), color, description, boardId || undefined); onClose(); } }} placeholder="Ex: Backlog, Sprint 1, Semana 30..." className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400" autoFocus />
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Descrição</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Descreva o objetivo desta lista..." className="w-full min-h-[60px] rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-[13px] text-zinc-700 outline-none focus:ring-2 focus:ring-zinc-300 resize-y placeholder:text-zinc-400" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 block flex items-center gap-1.5"><Palette className="h-3.5 w-3.5" /> Cor da lista</label>
            <div className="flex gap-2 flex-wrap">
              {LIST_COLORS.map(c => (
                <button key={c.key} onClick={() => setColor(c.key)} className={clsx('h-8 w-8 rounded-full border-2 transition-all', color === c.key ? 'ring-2 ring-offset-2 ring-zinc-500 scale-110 border-zinc-400' : 'border-zinc-200 hover:scale-110')} style={{ backgroundColor: c.hex }} title={c.label} />
              ))}
            </div>
          </div>
          {boards && boards.length > 0 && (
            <div>
              <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block flex items-center gap-1.5"><Share2 className="h-3.5 w-3.5" /> Vincular a um quadro (opcional)</label>
              <select value={boardId} onChange={e => setBoardId(e.target.value)} className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300">
                <option value="">Apenas local (My Day)</option>
                {boards.map(b => <option key={b.id} value={b.id}>{b.name}{b.area?.label ? ` — ${b.area.label}` : ''}</option>)}
              </select>
              {boardId && (
                <p className="text-[10px] text-indigo-600 mt-1">Cards adicionados nesta lista serão automaticamente sincronizados com o quadro selecionado e visíveis para o gestor.</p>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <button type="button" onClick={onClose} className={DesignTokens.japhub.button.ghost}>Cancelar</button>
          <button type="button" onClick={() => { if (name.trim()) { onCreate(name.trim(), color, description, boardId || undefined); onClose(); } }} disabled={!name.trim()} className={clsx(DesignTokens.button.primary, 'px-5 disabled:opacity-40')}>Criar lista</button>
        </div>
      </div>
    </div>
  );
}

// ── List Context Menu ──

function ListContextMenu({ list, isOpen, onToggle, onRename, onChangeColor, onDelete, onShare }: {
  list: BoardList;
  isOpen: boolean;
  onToggle: () => void;
  onRename: () => void;
  onChangeColor: (c: string) => void;
  onDelete: () => void;
  onShare?: () => void;
}) {
  return (
    <div className="relative">
      <button onClick={e => { e.stopPropagation(); onToggle(); }} className="p-1.5 rounded-lg hover:bg-white/30 transition-colors">
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-1 z-30 w-52 rounded-xl bg-white border border-zinc-200 shadow-2xl py-1 animate-fade-in" onClick={e => e.stopPropagation()}>
          <button onClick={onRename} className="w-full text-left px-4 py-2 text-[13px] text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors">
            <Edit3 className="h-3.5 w-3.5" /> Renomear
          </button>
          {onShare && (
            <button onClick={onShare} className="w-full text-left px-4 py-2 text-[13px] text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors">
              <Share2 className="h-3.5 w-3.5" /> Compartilhar com quadro
            </button>
          )}
          <div className="px-4 py-2">
            <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5">Cor</p>
            <div className="flex gap-1 flex-wrap">
              {LIST_COLORS.map(c => (
                <button key={c.key} onClick={() => onChangeColor(c.key)} className={clsx('h-5 w-5 rounded-full transition-transform', c.bg, list.color === c.key ? 'ring-2 ring-offset-1 ring-zinc-500 scale-110' : 'hover:scale-110')} />
              ))}
            </div>
          </div>
          <div className="border-t border-zinc-100 mt-1 pt-1">
            <button onClick={onDelete} className="w-full text-left px-4 py-2 text-[13px] text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors">
              <Trash2 className="h-3.5 w-3.5" /> Excluir lista
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Relative time helper ──

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `há ${mins}min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  if (days < 7) return `há ${days} dias`;
  return new Date(dateStr).toLocaleDateString('pt-BR');
}

// ── WorkspaceView ──

const WorkspaceView = memo(function WorkspaceView({ alerts }: { alerts: AlertData[] | null }) {
  const { data: myDay, loading: loadingDay } = useMyDay();
  const { data: incoming, loading: loadingDel } = useDelegationsIncoming();
  const [pendingTab, setPendingTab] = useState<'overdue' | 'upcoming' | 'delegations'>('overdue');

  const allTasks = useMemo(() => myDay?.tasks ?? [], [myDay]);
  const overdue = useMemo(() => allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'CONCLUIDA'), [allTasks]);
  const upcoming = useMemo(() => {
    const now = new Date();
    const threeDays = new Date(now.getTime() + 3 * 86_400_000);
    return allTasks.filter(t => {
      if (!t.dueDate || t.status === 'CONCLUIDA') return false;
      const d = new Date(t.dueDate);
      return d >= now && d <= threeDays;
    });
  }, [allTasks]);
  const totalTasks = allTasks.length;
  const completedTasks = useMemo(() => allTasks.filter(t => t.status === 'CONCLUIDA').length, [allTasks]);
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const activeAlerts = useMemo(() => (alerts ?? []).filter(a => a.status === 'ATIVO' || a.status === 'PENDING' || a.status === 'ACTIVE'), [alerts]);
  const pendingDelegations = useMemo(() => (incoming ?? []).filter(r => r.status === 'PENDING'), [incoming]);

  if (loadingDay) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20">
        <JapHubSpinningMark size="md" logoSrc={icons.logoJaphub} />
        <p className="text-sm font-medium text-zinc-600">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Performance Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center"><Activity className="h-4.5 w-4.5 text-blue-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Taxa de conclusão</p>
              <p className="text-xl font-bold text-zinc-900 tabular-nums">{completionRate}%</p>
            </div>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 overflow-hidden">
            <div className="h-full rounded-full bg-blue-500 transition-all duration-500" style={{ width: `${completionRate}%` }} />
          </div>
          <p className="text-[10px] text-zinc-400 mt-1.5">{completedTasks} de {totalTasks} tarefas concluídas</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3 mb-1">
            <div className="h-9 w-9 rounded-xl bg-red-100 flex items-center justify-center"><AlertCircle className="h-4.5 w-4.5 text-red-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Tarefas atrasadas</p>
              <p className="text-xl font-bold text-zinc-900 tabular-nums">{overdue.length}</p>
            </div>
          </div>
          {overdue.length > 0 && <p className="text-[10px] text-red-500 mt-1 font-medium">Requer atenção imediata</p>}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3 mb-1">
            <div className="h-9 w-9 rounded-xl bg-amber-100 flex items-center justify-center"><Clock className="h-4.5 w-4.5 text-amber-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Prazos próximos</p>
              <p className="text-xl font-bold text-zinc-900 tabular-nums">{upcoming.length}</p>
            </div>
          </div>
          {upcoming.length > 0 && <p className="text-[10px] text-amber-600 mt-1 font-medium">Nos próximos 3 dias</p>}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3 mb-1">
            <div className="h-9 w-9 rounded-xl bg-purple-100 flex items-center justify-center"><Bell className="h-4.5 w-4.5 text-purple-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Avisos ativos</p>
              <p className="text-xl font-bold text-zinc-900 tabular-nums">{activeAlerts.length}</p>
            </div>
          </div>
          {activeAlerts.length > 0 && <p className="text-[10px] text-purple-600 mt-1 font-medium">{activeAlerts.length} aviso{activeAlerts.length > 1 ? 's' : ''}</p>}
        </div>
      </div>

      {/* Delegations Hub */}
      <OrgDelegationsHub />

      {/* Notice Board */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center gap-2">
          <Bell className="h-4 w-4 text-zinc-500" />
          <h3 className="text-[13px] font-bold text-zinc-800">Quadro de Avisos</h3>
          <span className="ml-auto text-[11px] text-zinc-400 tabular-nums">{activeAlerts.length} aviso{activeAlerts.length !== 1 ? 's' : ''}</span>
        </div>
        {activeAlerts.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Bell className="h-8 w-8 text-zinc-200 mx-auto mb-2" strokeWidth={1.5} />
            <p className="text-[13px] text-zinc-400">Nenhum aviso no momento</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {activeAlerts.map(a => (
              <div key={a.id} className="px-5 py-3.5 flex items-start gap-3 hover:bg-zinc-50/50 transition-colors">
                <span className={clsx('mt-1.5 h-2.5 w-2.5 rounded-full shrink-0', a.severity === 'CRITICAL' ? 'bg-red-500' : a.severity === 'WARNING' ? 'bg-amber-500' : 'bg-blue-500')} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className={clsx('inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                      a.targetType === 'AREA' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700',
                    )}>
                      {a.targetType === 'AREA' ? 'Setor inteiro' : 'Pessoal'}
                    </span>
                    <span className="text-[10px] text-zinc-400">{a.area?.label ?? '—'}</span>
                    {a.createdBy && <span className="text-[10px] text-zinc-400">· por {a.createdBy.name}</span>}
                  </div>
                  <p className="text-[13px] font-semibold text-zinc-800 leading-snug">{a.title}</p>
                  {a.description && <p className="text-[12px] text-zinc-500 mt-0.5 line-clamp-2">{a.description}</p>}
                </div>
                <span className="text-[10px] text-zinc-400 shrink-0 mt-0.5 whitespace-nowrap">{timeAgo(a.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Items */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-zinc-500" />
          <h3 className="text-[13px] font-bold text-zinc-800">Minhas Pendências</h3>
        </div>
        <div className="flex border-b border-zinc-100">
          <button onClick={() => setPendingTab('overdue')} className={clsx('flex-1 px-4 py-2.5 text-[12px] font-semibold transition-colors border-b-2', pendingTab === 'overdue' ? 'border-red-500 text-red-600 bg-red-50/30' : 'border-transparent text-zinc-500 hover:text-zinc-700')}>
            <AlertCircle className="h-3.5 w-3.5 inline mr-1" />Atrasadas ({overdue.length})
          </button>
          <button onClick={() => setPendingTab('upcoming')} className={clsx('flex-1 px-4 py-2.5 text-[12px] font-semibold transition-colors border-b-2', pendingTab === 'upcoming' ? 'border-amber-500 text-amber-600 bg-amber-50/30' : 'border-transparent text-zinc-500 hover:text-zinc-700')}>
            <Clock className="h-3.5 w-3.5 inline mr-1" />Prazos ({upcoming.length})
          </button>
          <button onClick={() => setPendingTab('delegations')} className={clsx('flex-1 px-4 py-2.5 text-[12px] font-semibold transition-colors border-b-2', pendingTab === 'delegations' ? 'border-indigo-500 text-indigo-600 bg-indigo-50/30' : 'border-transparent text-zinc-500 hover:text-zinc-700')}>
            <GitBranch className="h-3.5 w-3.5 inline mr-1" />Delegações ({pendingDelegations.length})
          </button>
        </div>

        <div className="p-4">
          {pendingTab === 'overdue' && (
            overdue.length === 0 ? (
              <div className="py-8 text-center"><p className="text-[13px] text-zinc-400">Nenhuma tarefa atrasada</p></div>
            ) : (
              <div className="space-y-2">
                {overdue.slice(0, 10).map(t => (
                  <div key={t.id} className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50/50 px-4 py-2.5">
                    <span className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-zinc-800 font-medium truncate">{t.title}</p>
                      <p className="text-[10px] text-zinc-500">{t.area?.label ?? '—'}</p>
                    </div>
                    <span className="text-[10px] text-red-500 font-semibold shrink-0 tabular-nums">{new Date(t.dueDate!).toLocaleDateString('pt-BR')}</span>
                  </div>
                ))}
                {overdue.length > 10 && <p className="text-[11px] text-zinc-400 text-center pt-1">e mais {overdue.length - 10}...</p>}
              </div>
            )
          )}

          {pendingTab === 'upcoming' && (
            upcoming.length === 0 ? (
              <div className="py-8 text-center"><p className="text-[13px] text-zinc-400">Nenhum prazo nos próximos 3 dias</p></div>
            ) : (
              <div className="space-y-2">
                {upcoming.slice(0, 10).map(t => (
                  <div key={t.id} className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/50 px-4 py-2.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-zinc-800 font-medium truncate">{t.title}</p>
                      <p className="text-[10px] text-zinc-500">{t.area?.label ?? '—'}</p>
                    </div>
                    <span className="text-[10px] text-amber-600 font-semibold shrink-0 tabular-nums">{new Date(t.dueDate!).toLocaleDateString('pt-BR')}</span>
                  </div>
                ))}
              </div>
            )
          )}

          {pendingTab === 'delegations' && (
            loadingDel ? (
              <div className="py-8 flex justify-center"><JapHubSpinningMark size="sm" logoSrc={icons.logoJaphub} /></div>
            ) : pendingDelegations.length === 0 ? (
              <div className="py-8 text-center"><p className="text-[13px] text-zinc-400">Nenhuma delegação pendente</p></div>
            ) : (
              <div className="space-y-2">
                {pendingDelegations.slice(0, 10).map(row => (
                  <div key={row.kind === 'CARD' ? row.id : `ci-${row.id}`} className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-2.5">
                    <span className={clsx('h-2 w-2 rounded-full shrink-0', row.kind === 'CARD' ? 'bg-indigo-500' : 'bg-violet-500')} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-zinc-800 font-medium truncate">
                        {row.kind === 'CARD' ? (row.sourceCard?.title ?? 'Card') : (row.checklistItem as any)?.title ?? row.checklistItem?.text ?? 'Item'}
                      </p>
                      <p className="text-[10px] text-zinc-500">
                        {row.kind === 'CARD' ? `De: ${row.sourceCard?.list?.board?.name ?? '—'}` : `Card: ${row.checklistItem?.checklist?.card?.title ?? '—'}`}
                        {row.assignedBy && ` · por ${row.assignedBy.name}`}
                      </p>
                    </div>
                    <span className={clsx('inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold', row.kind === 'CARD' ? 'bg-indigo-100 text-indigo-700' : 'bg-violet-100 text-violet-700')}>
                      {row.kind === 'CARD' ? 'Card' : 'Checklist'}
                    </span>
                  </div>
                ))}
                {pendingDelegations.length > 10 && <p className="text-[11px] text-zinc-400 text-center pt-1">e mais {pendingDelegations.length - 10}...</p>}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
});

// ── Main PersonalBoard ──

export function PersonalBoard() {
  const [, setSearchParams] = useSearchParams();
  const goToOrganizer = useCallback(() => {
    setSearchParams({ section: 'organizer' });
  }, [setSearchParams]);
  const { data: pendingAlerts } = useMyAlerts();
  const { data: orgBoards } = useOrganizerBoards();
  const { users: teamUsers } = useUsers();
  const [board, setBoard] = useState<BoardData>(loadBoard);
  const [viewMode, setViewMode] = useState<'workspace' | 'list' | 'kanban'>('workspace');
  const [showNewList, setShowNewList] = useState(false);
  const [selectedCard, setSelectedCard] = useState<BoardCard | null>(null);
  const [activeCard, setActiveCard] = useState<BoardCard | null>(null);
  const [activeList, setActiveList] = useState<BoardList | null>(null);
  const [shareListId, setShareListId] = useState<string | null>(null);
  const [expandedLists, setExpandedLists] = useState<Set<string>>(() => new Set(loadBoard().lists.map(l => l.id)));
  const [addingCardToList, setAddingCardToList] = useState<string | null>(null);
  const [editingList, setEditingList] = useState<string | null>(null);
  const [editListName, setEditListName] = useState('');
  const [listMenuOpen, setListMenuOpen] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [showAppearance, setShowAppearance] = useState(false);
  const { setHeader, setHideFooter, setHideTopbar } = useJapDailyHeader();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const v = await getBoardWallpaper(PERSONAL_BOARD_WP_KEY);
        if (!cancelled) setWallpaper(v);
      } catch {
        if (!cancelled) setWallpaper(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const immersiveKanban = !!wallpaper && viewMode === 'kanban';

  useEffect(() => {
    if (immersiveKanban) {
      setHeader(null);
    } else {
      const m = JAPDAILY_SECTION_METADATA['my-day'];
      setHeader(m.title, m.subtitle);
    }
    return () => setHeader(null);
  }, [immersiveKanban, setHeader]);

  useEffect(() => {
    setHideFooter(immersiveKanban);
    setHideTopbar(immersiveKanban);
    return () => {
      setHideFooter(false);
      setHideTopbar(false);
    };
  }, [immersiveKanban, setHideFooter, setHideTopbar]);

  const saveWallpaper = useCallback(async (value: string | null) => {
    try {
      await setBoardWallpaper(PERSONAL_BOARD_WP_KEY, value);
      setWallpaper(value);
      toast.success(value ? 'Fundo aplicado!' : 'Fundo removido.');
    } catch (e) {
      const quota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
      toast.error(
        quota
          ? 'Armazenamento cheio. Tente uma imagem menor ou limpe dados deste site.'
          : 'Erro ao salvar fundo.',
      );
    }
  }, []);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const persist = useCallback((next: BoardData) => {
    setBoard(next);
    if (!saveBoard(next)) {
      // localStorage cheio — dados já salvos no banco, cache local falhou de forma não crítica
      console.warn('[PersonalBoard] falha ao salvar cache local (localStorage cheio); dados persistidos no banco.');
    }
  }, []);

  // Bidirectional sync for linked lists
  const syncingRef = useRef(false);
  const syncLinkedLists = useCallback(async () => {
    if (syncingRef.current) return;
    const current = loadBoard();

    // Listas com boardId mas sem orgListId → criar lista no organizer
    const pendingLists = current.lists.filter(l => l.linkedBoardId && !l.linkedOrgListId);
    if (pendingLists.length > 0) {
      let listsChanged = false;
      let updatedLists = [...current.lists];
      for (const pl of pendingLists) {
        try {
          const colorCfg = getColorCfg(pl.color);
          const orgList = await japdailyApi.createOrganizerList(pl.linkedBoardId!, {
            name: pl.name,
            color: colorCfg.hex,
            description: pl.description || undefined,
          });
          listsChanged = true;
          updatedLists = updatedLists.map(l => l.id === pl.id ? { ...l, linkedOrgListId: orgList.id } : l);
        } catch { /* skip */ }
      }
      if (listsChanged) {
        const next = { lists: updatedLists, cards: current.cards };
        setBoard(next);
        saveBoard(next);
        current.lists = updatedLists;
      }
    }

    const linkedLists = current.lists.filter(l => l.linkedOrgListId);
    if (linkedLists.length === 0) return;

    syncingRef.current = true;
    try {
      let changed = false;
      let nextCards = [...current.cards];

      for (const list of linkedLists) {
        try {
          const orgList = await japdailyApi.getOrganizerList(list.linkedOrgListId!);
          const orgCards: OrgCardData[] = orgList.cards ?? [];

          const localCards = nextCards.filter(c => c.listId === list.id);
          const localByOrgId = new Map(localCards.filter(c => c.linkedOrgCardId).map(c => [c.linkedOrgCardId!, c]));

          for (const oc of orgCards) {
            const local = localByOrgId.get(oc.id);
            if (local) {
              const patch: Partial<BoardCard> = {};
              if (oc.title !== local.title) patch.title = oc.title;
              if ((oc.description ?? '') !== local.description) patch.description = oc.description ?? '';
              if ((oc.dueDate ?? '') !== local.dueDate) patch.dueDate = oc.dueDate ?? '';
              if ((oc.startDate ?? '') !== local.startDate) patch.startDate = oc.startDate ?? '';
              if ((oc.cardColor ?? '') !== local.cardColor) patch.cardColor = oc.cardColor ?? '';
              if (oc.completed !== local.completed) patch.completed = oc.completed;
              if (Object.keys(patch).length > 0) {
                changed = true;
                nextCards = nextCards.map(c => c.id === local.id ? { ...c, ...patch } : c);
              }
            } else {
              changed = true;
              nextCards.push({
                id: uid(),
                title: oc.title,
                description: oc.description ?? '',
                listId: list.id,
                startDate: oc.startDate ?? '',
                dueDate: oc.dueDate ?? '',
                labels: [],
                attachments: [],
                comments: [],
                checklists: [],
                coverImage: oc.coverImage ?? '',
                cardColor: oc.cardColor ?? '',
                completed: oc.completed,
                position: oc.position,
                linkedOrgCardId: oc.id,
              });
            }
          }

          // Cards locais sem link (criados antes do share) — enviar para o organizer
          const unlinkeds = localCards.filter(c => !c.linkedOrgCardId);
          for (const ul of unlinkeds) {
            try {
              const created = await japdailyApi.createOrganizerCard(list.linkedOrgListId!, {
                title: ul.title,
                description: ul.description || undefined,
                dueDate: ul.dueDate || undefined,
                startDate: ul.startDate || undefined,
                cardColor: ul.cardColor || undefined,
              });
              changed = true;
              nextCards = nextCards.map(c => c.id === ul.id ? { ...c, linkedOrgCardId: created.id } : c);
            } catch { /* skip */ }
          }

          // Cards removidos no organizer → remover localmente
          // Proteção: só remove se a lista remota realmente veio com cards (evita wipe acidental por resposta vazia/bugada)
          const linkedLocalCards = localCards.filter(c => c.linkedOrgCardId);
          if (orgCards.length > 0 || linkedLocalCards.length === 0) {
            const orgCardIds = new Set(orgCards.map(c => c.id));
            const removed = linkedLocalCards.filter(c => !orgCardIds.has(c.linkedOrgCardId!));
            if (removed.length > 0) {
              changed = true;
              const removedIds = new Set(removed.map(c => c.id));
              nextCards = nextCards.filter(c => !removedIds.has(c.id));
            }
          }
        } catch {
          // skip list sync errors — não apaga dados locais em falha de rede
        }
      }

      if (changed) {
        // Re-ler board atual para não sobrescrever mutações que o usuário fez durante o sync
        const freshBoard = loadBoard();
        const freshCardIds = new Set(freshBoard.cards.map(c => c.id));

        // Merge: manter cards locais não afetados + aplicar atualizações do sync
        const mergedCards = freshBoard.cards.map(fc => {
          const synced = nextCards.find(nc => nc.id === fc.id);
          return synced ?? fc;
        });

        // Adicionar cards novos que o sync trouxe do remoto (não existem no fresh)
        for (const nc of nextCards) {
          if (!freshCardIds.has(nc.id)) mergedCards.push(nc);
        }

        // Remover cards que o sync marcou como deletados (existiam no current mas não no nextCards)
        const syncKeptIds = new Set(nextCards.map(c => c.id));
        const currentLinkedIds = current.cards.filter(c => c.linkedOrgCardId).map(c => c.id);
        const removedBySync = currentLinkedIds.filter(id => !syncKeptIds.has(id));
        const removedSet = new Set(removedBySync);

        const finalCards = mergedCards.filter(c => !removedSet.has(c.id));
        const next = { lists: freshBoard.lists, cards: finalCards };
        setBoard(next);
        saveBoard(next);
      }
    } finally {
      syncingRef.current = false;
    }
  }, []);

  // Sync on mount + periodic polling (pauses when tab is hidden)
  useEffect(() => {
    syncLinkedLists();
    let interval = setInterval(syncLinkedLists, 30_000);
    const onVisibility = () => {
      clearInterval(interval);
      if (document.visibilityState === 'visible') {
        syncLinkedLists();
        interval = setInterval(syncLinkedLists, 30_000);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [syncLinkedLists]);

  // Always load from organizer API as the source of truth (localStorage is just cache)
  const orgSyncedRef = useRef(false);
  useEffect(() => {
    if (orgSyncedRef.current) return;
    if (!orgBoards || orgBoards.length === 0) return;
    orgSyncedRef.current = true;
    (async () => {
      try {
        const cached = loadBoard();
        const cachedOrgListIds = new Map(cached.lists.filter(l => l.linkedOrgListId).map(l => [l.linkedOrgListId!, l.id]));
        const allLists: BoardList[] = [];
        const allCards: BoardCard[] = [];
        for (const ob of orgBoards) {
          const detail = await japdailyApi.getOrganizerBoard(ob.id);
          if (!detail.lists?.length) continue;
          for (const orgList of detail.lists) {
            const existingLocalId = cachedOrgListIds.get(orgList.id);
            const localListId = existingLocalId ?? uid();
            allLists.push({
              id: localListId,
              name: orgList.name,
              color: hexToColorKey(orgList.color),
              coverImage: orgList.coverImage ?? '',
              description: orgList.description ?? '',
              position: allLists.length,
              linkedBoardId: ob.id,
              linkedOrgListId: orgList.id,
              linkedBoardName: ob.name,
            });
            for (const oc of orgList.cards ?? []) {
              allCards.push(orgCardToLocal(oc, localListId));
            }
          }
        }
        if (allLists.length > 0) {
          const next = { lists: allLists, cards: allCards };
          setBoard(next);
          saveBoard(next);
          setExpandedLists(new Set(allLists.map(l => l.id)));
        }
      } catch {
        // API failed — keep whatever localStorage has as fallback
      }
    })();
  }, [orgBoards]);

  const sortedLists = useMemo(() => [...board.lists].sort((a, b) => a.position - b.position), [board.lists]);

  const searchLower = search.toLowerCase();
  const getListCards = useCallback((listId: string) => {
    return board.cards
      .filter(c => c.listId === listId && (!searchLower || c.title.toLowerCase().includes(searchLower)))
      .sort((a, b) => a.position - b.position);
  }, [board.cards, searchLower]);

  async function createList(name: string, color: string, description: string, boardId?: string) {
    const effectiveBoardId = boardId ?? orgBoards?.[0]?.id;
    const linkedBoard = effectiveBoardId ? (orgBoards ?? []).find(b => b.id === effectiveBoardId) : undefined;
    const newList: BoardList = {
      id: uid(), name, color, coverImage: '', description, position: board.lists.length,
      linkedBoardId: effectiveBoardId, linkedBoardName: linkedBoard?.name,
    };

    if (effectiveBoardId) {
      try {
        const colorCfg = getColorCfg(color);
        const orgList = await japdailyApi.createOrganizerList(effectiveBoardId, { name, color: colorCfg.hex, description: description || undefined });
        newList.linkedOrgListId = orgList.id;
        if (boardId) toast.success(`Lista vinculada ao quadro "${linkedBoard?.name ?? ''}"!`);
      } catch (err: any) {
        console.error('[createList→board]', err);
        toast.error(err?.response?.data?.message || 'Erro ao salvar lista no servidor.');
      }
    }

    persist({ ...board, lists: [...board.lists, newList] });
    setExpandedLists(prev => new Set(prev).add(newList.id));
  }

  async function deleteList(listId: string) {
    if (!window.confirm('Excluir esta lista e todos os seus cards?')) return;
    const list = board.lists.find(l => l.id === listId);

    if (list?.linkedOrgListId) {
      try {
        await japdailyApi.deleteOrganizerList(list.linkedOrgListId);
      } catch (err: any) {
        console.error('[deleteList→organizer]', err);
        toast.error('Erro ao excluir lista do quadro vinculado.');
      }
    }

    persist({ lists: board.lists.filter(l => l.id !== listId), cards: board.cards.filter(c => c.listId !== listId) });
  }

  async function renameList(listId: string, name: string) {
    const list = board.lists.find(l => l.id === listId);
    persist({ ...board, lists: board.lists.map(l => l.id === listId ? { ...l, name } : l) });
    setEditingList(null);

    if (list?.linkedOrgListId) {
      try {
        await japdailyApi.updateOrganizerList(list.linkedOrgListId, { name });
      } catch (err: any) {
        console.error('[renameList→organizer]', err);
      }
    }
  }

  async function changeListColor(listId: string, color: string) {
    const list = board.lists.find(l => l.id === listId);
    persist({ ...board, lists: board.lists.map(l => l.id === listId ? { ...l, color } : l) });
    setListMenuOpen(null);

    if (list?.linkedOrgListId) {
      try {
        const colorCfg = getColorCfg(color);
        await japdailyApi.updateOrganizerList(list.linkedOrgListId, { color: colorCfg.hex });
      } catch (err: any) {
        console.error('[changeListColor→organizer]', err);
      }
    }
  }

  async function addCard(listId: string, title: string) {
    const listCards = getListCards(listId);
    const newCard: BoardCard = {
      id: uid(), title, description: '', listId, startDate: '', dueDate: '',
      labels: [], attachments: [], comments: [], checklists: [], coverImage: '', cardColor: '',
      completed: false, position: listCards.length,
    };

    const list = board.lists.find(l => l.id === listId);
    if (list?.linkedOrgListId) {
      try {
        const orgCard = await japdailyApi.createOrganizerCard(list.linkedOrgListId, { title });
        newCard.linkedOrgCardId = orgCard.id;
        newCard.checklists = orgChecklistsToLocal(orgCard);
      } catch (err: any) {
        console.error('[addCard→organizer]', err);
      }
    }

    persist({ ...board, cards: [...board.cards, newCard] });
    setAddingCardToList(null);
  }

  async function updateCard(card: BoardCard) {
    persist({ ...board, cards: board.cards.map(c => c.id === card.id ? card : c) });
    setSelectedCard(null);

    if (card.linkedOrgCardId) {
      try {
        await japdailyApi.updateOrganizerCard(card.linkedOrgCardId, {
          title: card.title,
          description: card.description || null,
          dueDate: card.dueDate || null,
          startDate: card.startDate || null,
          cardColor: card.cardColor || null,
          completed: card.completed,
          assignedToId: card.assignedTo?.id || null,
        });
      } catch (err: any) {
        console.error('[updateCard→organizer]', err);
      }
    } else {
      const list = board.lists.find(l => l.id === card.listId);
      if (list?.linkedOrgListId) {
        try {
          const orgCard = await japdailyApi.createOrganizerCard(list.linkedOrgListId, {
            title: card.title,
            description: card.description || undefined,
            dueDate: card.dueDate || undefined,
            startDate: card.startDate || undefined,
            cardColor: card.cardColor || undefined,
          });
          const fresh = loadBoard();
          persist({ ...fresh, cards: fresh.cards.map(c => c.id === card.id ? { ...c, linkedOrgCardId: orgCard.id } : c) });
        } catch { /* skip */ }
      }
    }
  }

  async function deleteCard(cardId: string) {
    const card = board.cards.find(c => c.id === cardId);

    if (card?.linkedOrgCardId) {
      try {
        await japdailyApi.deleteOrganizerCard(card.linkedOrgCardId);
      } catch (err: any) {
        console.error('[deleteCard→organizer]', err);
      }
    }

    persist({ ...board, cards: board.cards.filter(c => c.id !== cardId) });
    setSelectedCard(null);
  }

  async function toggleCardComplete(cardId: string) {
    const card = board.cards.find(c => c.id === cardId);
    if (!card) return;
    const newCompleted = !card.completed;
    persist({ ...board, cards: board.cards.map(c => c.id === cardId ? { ...c, completed: newCompleted } : c) });

    if (card.linkedOrgCardId) {
      try {
        await japdailyApi.updateOrganizerCard(card.linkedOrgCardId, { completed: newCompleted });
      } catch (err: any) {
        console.error('[toggleComplete→organizer]', err);
      }
    }
  }

  async function duplicateCard(card: BoardCard) {
    const listCards = getListCards(card.listId);
    const newCard: BoardCard = {
      ...card,
      id: uid(),
      title: `${card.title} (cópia)`,
      position: listCards.length,
      comments: [],
      linkedOrgCardId: undefined,
    };

    const list = board.lists.find(l => l.id === card.listId);
    if (list?.linkedOrgListId) {
      try {
        const orgCard = await japdailyApi.createOrganizerCard(list.linkedOrgListId, {
          title: newCard.title,
          description: newCard.description || undefined,
          dueDate: newCard.dueDate || undefined,
          startDate: newCard.startDate || undefined,
          cardColor: newCard.cardColor || undefined,
        });
        newCard.linkedOrgCardId = orgCard.id;
      } catch (err: any) {
        console.error('[duplicateCard→organizer]', err);
      }
    }

    persist({ ...board, cards: [...board.cards, newCard] });
  }

  const [sharing, setSharing] = useState(false);

  async function shareListWithBoard(listId: string, boardId: string) {
    const list = board.lists.find(l => l.id === listId);
    if (!list) { toast.error('Lista não encontrada.'); return; }
    const cards = getListCards(listId);
    const colorMap: Record<string, string> = {
      slate: '#d1d5db', red: '#fecaca', orange: '#fed7aa', amber: '#fde68a',
      green: '#bbf7d0', teal: '#a5f3fc', blue: '#bfdbfe', indigo: '#c7d2fe',
      purple: '#e9d5ff', pink: '#fbcfe8',
    };
    setSharing(true);
    try {
      const result = await japdailyApi.sharePersonalList(boardId, {
        name: list.name,
        color: colorMap[list.color] ?? '#c7d2fe',
        description: list.description || undefined,
        cards: cards.map(c => ({
          title: c.title,
          description: c.description || undefined,
          dueDate: c.dueDate || undefined,
          startDate: c.startDate || undefined,
          cardColor: c.cardColor || undefined,
        })),
      });

      const updatedLists = board.lists.map(l =>
        l.id === listId ? { ...l, linkedBoardId: result.boardId, linkedBoardName: result.boardName, linkedOrgListId: result.listId } : l,
      );
      let updatedCards = board.cards;
      if (result.cardIds && result.cardIds.length === cards.length) {
        updatedCards = board.cards.map(c => {
          const idx = cards.findIndex(lc => lc.id === c.id);
          if (idx >= 0 && result.cardIds![idx]) {
            return { ...c, linkedOrgCardId: result.cardIds![idx] };
          }
          return c;
        });
      }
      persist({ ...board, lists: updatedLists, cards: updatedCards });
      toast.success(`Lista "${list.name}" e ${result.cardsCreated} card(s) sincronizados com "${result.boardName}"!`);
      setShareListId(null);
    } catch (err: any) {
      console.error('[shareListWithBoard]', err);
      toast.error(err?.response?.data?.message || 'Erro ao compartilhar lista com o quadro.');
    } finally {
      setSharing(false);
    }
  }

  function openCard(card: BoardCard) {
    setSelectedCard(card);
  }

  // Refresh selectedCard when board changes
  const currentSelectedCard = useMemo(() => {
    if (!selectedCard) return null;
    return board.cards.find(c => c.id === selectedCard.id) ?? null;
  }, [selectedCard, board.cards]);

  const multiContainerCollision: CollisionDetection = useCallback((args) => {
    const isDraggingList = (args.active.data.current as any)?.type === 'list';
    if (isDraggingList) {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter(c => String(c.id).startsWith('list-')),
      });
    }
    // When dragging cards, exclude the list-level sortable containers (list-*)
    // but keep drop zones (drop-*) and card sortables
    const cardArgs = {
      ...args,
      droppableContainers: args.droppableContainers.filter(c => !String(c.id).startsWith('list-')),
    };
    const pointerHits = pointerWithin(cardArgs);
    if (pointerHits.length > 0) return pointerHits;
    const rectHits = rectIntersection(cardArgs);
    if (rectHits.length > 0) return rectHits;
    return closestCenter(cardArgs);
  }, []);

  function handleDragStart(e: DragStartEvent) {
    const data = e.active.data.current as any;
    if (data?.type === 'list') {
      const list = board.lists.find(l => l.id === data.listId);
      if (list) setActiveList(list);
    } else {
      const card = data?.card as BoardCard | undefined;
      if (card) setActiveCard(card);
    }
  }

  function handleDragEnd(e: DragEndEvent) {
    const wasDraggingList = !!activeList;
    setActiveCard(null);
    setActiveList(null);
    const { active, over } = e;
    if (!over) return;

    if (wasDraggingList) {
      const activeId = String(active.id).replace('list-', '');
      const overId = String(over.id).replace('list-', '');
      if (activeId === overId) return;
      const oldIndex = sortedLists.findIndex(l => l.id === activeId);
      const newIndex = sortedLists.findIndex(l => l.id === overId);
      if (oldIndex < 0 || newIndex < 0) return;
      const reordered = arrayMove(sortedLists, oldIndex, newIndex);
      const updatedLists = board.lists.map(l => {
        const idx = reordered.findIndex(r => r.id === l.id);
        return idx >= 0 ? { ...l, position: idx } : l;
      });
      persist({ ...board, lists: updatedLists });
      return;
    }

    const draggedCard = (active.data.current as any)?.card as BoardCard | undefined;
    if (!draggedCard) return;

    let targetListId: string | null = null;
    let targetPosition: number | undefined;

    const overId = String(over.id);
    let rawListId = overId;
    if (overId.startsWith('list-')) rawListId = overId.slice(5);
    else if (overId.startsWith('drop-')) rawListId = overId.slice(5);
    const overListData = (over.data.current as any)?.listId as string | undefined;

    if (overListData && board.lists.some(l => l.id === overListData)) {
      targetListId = overListData;
      targetPosition = getListCards(targetListId).length;
    } else if (board.lists.some(l => l.id === rawListId)) {
      targetListId = rawListId;
      targetPosition = getListCards(targetListId).length;
    } else {
      const overCard = board.cards.find(c => c.id === overId);
      if (overCard) {
        targetListId = overCard.listId;
        const targetCards = getListCards(overCard.listId);
        const idx = targetCards.findIndex(c => c.id === overCard.id);
        targetPosition = idx >= 0 ? idx : targetCards.length;
      }
    }

    if (!targetListId) return;
    if (targetListId === draggedCard.listId && targetPosition === undefined) return;

    const updatedCards = board.cards.map(c => {
      if (c.id === draggedCard.id) return { ...c, listId: targetListId!, position: targetPosition ?? 0 };
      return c;
    });

    const targetCards = updatedCards
      .filter(c => c.listId === targetListId && c.id !== draggedCard.id)
      .sort((a, b) => a.position - b.position);
    const movedCard = updatedCards.find(c => c.id === draggedCard.id)!;
    targetCards.splice(targetPosition ?? targetCards.length, 0, movedCard);
    targetCards.forEach((c, i) => { c.position = i; });

    persist({ ...board, cards: updatedCards });
  }

  function toggleExpand(listId: string) {
    setExpandedLists(prev => {
      const next = new Set(prev);
      next.has(listId) ? next.delete(listId) : next.add(listId);
      return next;
    });
  }

  return (
    <>
    {/* Wallpaper layer (kanban mode) */}
    {wallpaper && viewMode === 'kanban' && (
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[1] left-0 lg:left-[var(--sidebar-width,18rem)]"
        style={
          wallpaper.startsWith('css:')
            ? { background: wallpaper.slice(4), backgroundAttachment: 'fixed' }
            : { backgroundImage: `url(${wallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }
        }
      />
    )}

    <div className={clsx('space-y-5', immersiveKanban && 'relative z-[2]')}>
      {/* Toolbar */}
      {immersiveKanban ? (
        <>
          <div
            className={clsx(
              'fixed top-0 z-[35] bg-transparent px-6 pt-6 pb-2 lg:px-8 xl:px-10',
              'left-0 right-0 lg:left-[var(--sidebar-width,18rem)]',
            )}
          >
            <PageToolbar
              className="pb-0"
              views={[
                { id: 'workspace', label: 'Meu Espaço', icon: LayoutDashboard },
                { id: 'kanban', label: 'Kanban', icon: KanbanSquare },
              ]}
              activeView={viewMode}
              onViewChange={(v) => setViewMode(v as 'workspace' | 'kanban')}
              onSearchChange={setSearch}
              searchValue={search}
              searchPlaceholder="Buscar cards..."
              showPrimaryAction
              primaryActionLabel="Nova lista"
              primaryActionIcon={Plus}
              onPrimaryAction={() => setShowNewList(true)}
              rightActions={
                <button onClick={() => setShowAppearance(true)} className={DesignTokens.projectTab.iconBtn} title="Personalizar fundo">
                  <Palette className="w-4 h-4" />
                </button>
              }
            />
          </div>
          <div className="h-20 w-full shrink-0" aria-hidden />
        </>
      ) : (
        <PageToolbar
          views={[
            { id: 'workspace', label: 'Meu Espaço', icon: LayoutDashboard },
            { id: 'kanban', label: 'Kanban', icon: KanbanSquare },
          ]}
          activeView={viewMode}
          onViewChange={(v) => setViewMode(v as 'workspace' | 'kanban')}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar cards..."
          showPrimaryAction={viewMode !== 'workspace'}
          primaryActionLabel="Nova lista"
          primaryActionIcon={Plus}
          onPrimaryAction={() => setShowNewList(true)}
          rightActions={
            viewMode !== 'workspace'
              ? (
                <div className="flex items-center gap-1">
                  <button onClick={() => setShowAppearance(true)} className={DesignTokens.projectTab.iconBtn} title="Personalizar fundo">
                    <Palette className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] text-zinc-400 tabular-nums">{board.lists.length} lista(s) · {board.cards.length} card(s)</span>
                </div>
              )
              : undefined
          }
        />
      )}

      {/* WORKSPACE VIEW */}
      {viewMode === 'workspace' && (
        <WorkspaceView alerts={pendingAlerts} />
      )}

      {/* Pending Alerts Banner (kanban/list modes) */}
      {viewMode !== 'workspace' && (pendingAlerts?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <Bell className="h-4 w-4 text-amber-600" />
            <h4 className="text-[13px] font-bold text-amber-800">Você tem {pendingAlerts!.length} alerta{pendingAlerts!.length > 1 ? 's' : ''} pendente{pendingAlerts!.length > 1 ? 's' : ''}</h4>
          </div>
          <div className="space-y-1.5">
            {pendingAlerts!.slice(0, 5).map(a => (
              <div key={a.id} className="flex items-center gap-2 text-sm">
                <span className={clsx('h-2 w-2 rounded-full shrink-0', a.severity === 'CRITICAL' ? 'bg-red-500' : a.severity === 'WARNING' ? 'bg-amber-500' : 'bg-blue-500')} />
                <span className="text-amber-900 truncate flex-1">{a.title}</span>
                <span className="text-[10px] text-amber-500">{a.area?.label ?? '—'}</span>
              </div>
            ))}
            {pendingAlerts!.length > 5 && <p className="text-[11px] text-amber-600">e mais {pendingAlerts!.length - 5}...</p>}
          </div>
        </div>
      )}

      {/* Empty (kanban/list modes) */}
      {viewMode !== 'workspace' && sortedLists.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4"><KanbanSquare className="h-8 w-8 text-zinc-300" strokeWidth={1.5} /></div>
          <h3 className="text-base font-bold text-zinc-700 mb-1">Nenhuma lista criada</h3>
          <p className="text-[13px] text-zinc-500 mb-4 max-w-sm">Crie listas como "Backlog", "Semana 30", "Sprint 1" e organize seus cards dentro delas.</p>
          <button type="button" onClick={() => setShowNewList(true)} className={clsx(DesignTokens.button.primary, 'gap-2 px-5')}><Plus className="h-4 w-4" /> Criar primeira lista</button>
        </div>
      )}

      {/* KANBAN */}
      {viewMode === 'kanban' && sortedLists.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={multiContainerCollision} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <SortableContext items={sortedLists.map(l => `list-${l.id}`)} strategy={horizontalListSortingStrategy}>
            <div className="overflow-x-auto -mx-1 px-1 pb-4" style={{ minHeight: wallpaper ? 'calc(100dvh - 120px)' : undefined }}>
              <div className="flex gap-4 min-w-max">
                {sortedLists.map(list => {
                  const colorCfg = getColorCfg(list.color);
                  const cards = getListCards(list.id);
                  return (
                    <SortableColumn key={list.id} id={list.id} className="w-[264px] shrink-0 flex flex-col rounded-2xl bg-white border border-zinc-200 shadow-xl overflow-hidden transition-all">
                      {(handleProps) => (
                        <>
                          <div {...handleProps} className={clsx('px-4 py-3 flex items-center gap-2 cursor-grab active:cursor-grabbing touch-none', colorCfg.header, colorCfg.text)}>
                            {editingList === list.id ? (
                              <input type="text" value={editListName} onChange={e => setEditListName(e.target.value)} onBlur={() => { if (editListName.trim()) renameList(list.id, editListName.trim()); else setEditingList(null); }} onKeyDown={e => { if (e.key === 'Enter' && editListName.trim()) renameList(list.id, editListName.trim()); if (e.key === 'Escape') setEditingList(null); }} className="flex-1 bg-white/40 rounded-lg px-2 py-1 text-[13px] font-bold text-zinc-800 outline-none placeholder:text-zinc-400 cursor-text" autoFocus onClick={e => e.stopPropagation()} />
                            ) : (
                              <h3 className="flex-1 text-[13px] font-bold tracking-wide truncate">{list.name}</h3>
                            )}
                            <span className="rounded-lg bg-zinc-800/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-zinc-600">{cards.length}</span>
                            <div onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
                              <ListContextMenu list={list} isOpen={listMenuOpen === list.id} onToggle={() => setListMenuOpen(listMenuOpen === list.id ? null : list.id)} onRename={() => { setEditingList(list.id); setEditListName(list.name); setListMenuOpen(null); }} onChangeColor={c => changeListColor(list.id, c)} onDelete={() => { deleteList(list.id); setListMenuOpen(null); }} onShare={() => { setShareListId(list.id); setListMenuOpen(null); }} />
                            </div>
                          </div>
                          {list.linkedBoardName && (
                            <div className="px-4 py-1.5 border-b border-zinc-100 flex items-center gap-1.5">
                              <Share2 className="h-3 w-3 text-indigo-500" />
                              <span className="text-[10px] font-semibold text-indigo-600 truncate">Vinculada ao quadro: {list.linkedBoardName}</span>
                            </div>
                          )}
                          {list.description && <p className="px-4 py-2 text-[11px] text-zinc-500 border-b border-zinc-100">{list.description}</p>}
                          <SortableContext items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>
                            <div className="px-3 py-3 space-y-2.5 flex-1 max-h-[calc(100vh-320px)] overflow-y-auto">
                              {cards.length === 0 && (
                                <div className="rounded-xl border-2 border-dashed border-zinc-300 bg-white/80 p-6 text-center"><p className="text-[11px] text-zinc-400">Arraste cards aqui</p></div>
                              )}
                              {cards.map(card => <SortableCard key={card.id} card={card} listColor={list.color} onClick={() => openCard(card)} onDuplicate={duplicateCard} onToggleComplete={toggleCardComplete} />)}
                              <InlineAddCard listId={list.id} isAdding={addingCardToList === list.id} onStartAdd={() => setAddingCardToList(list.id)} onAdd={title => addCard(list.id, title)} onCancel={() => setAddingCardToList(null)} />
                            </div>
                          </SortableContext>
                        </>
                      )}
                    </SortableColumn>
                  );
                })}
              </div>
            </div>
          </SortableContext>
          <DragOverlay>
            {activeCard ? <CardOverlay card={activeCard} listColor={board.lists.find(l => l.id === activeCard.listId)?.color ?? 'blue'} /> : null}
            {activeList ? (
              <div className="w-[264px] rounded-2xl bg-white border border-zinc-200 shadow-2xl opacity-90">
                <div className={clsx('px-4 py-3 flex items-center gap-2 rounded-t-2xl', getColorCfg(activeList.color).header, getColorCfg(activeList.color).text)}>
                  <h3 className="flex-1 text-[13px] font-bold tracking-wide truncate">{activeList.name}</h3>
                  <span className="rounded-lg bg-zinc-800/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-zinc-600">{getListCards(activeList.id).length}</span>
                </div>
                <div className="px-3 py-3 text-center text-[11px] text-zinc-400">
                  {getListCards(activeList.id).length} card(s)
                </div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* LIST VIEW */}
      {viewMode === 'list' && sortedLists.length > 0 && (
        <div className="space-y-3">
          {sortedLists.map(list => {
            const colorCfg = getColorCfg(list.color);
            const cards = getListCards(list.id);
            const isExpanded = expandedLists.has(list.id);
            const completedCount = cards.filter(c => c.completed).length;
            return (
              <div key={list.id} className="rounded-2xl bg-white border border-zinc-200 shadow-xl overflow-hidden">
                <button onClick={() => toggleExpand(list.id)} className={clsx('w-full flex items-center gap-3 px-5 py-3.5 transition-colors', colorCfg.header, colorCfg.text, 'hover:brightness-110')}>
                  {isExpanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                  <h3 className="text-[13px] font-bold tracking-wide flex-1 text-left truncate">{list.name}</h3>
                  {list.linkedBoardName && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 shrink-0">
                      <Share2 className="h-2.5 w-2.5" /> {list.linkedBoardName}
                    </span>
                  )}
                  {list.description && <span className="text-[11px] opacity-70 hidden sm:inline truncate max-w-[200px]">{list.description}</span>}
                  <div className="flex items-center gap-2 shrink-0">
                    {completedCount > 0 && <span className="rounded-lg bg-zinc-800/10 px-2 py-0.5 text-[10px] font-bold text-zinc-600">{completedCount} feito(s)</span>}
                    <span className="rounded-lg bg-zinc-800/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-zinc-600">{cards.length}</span>
                  </div>
                  <div onClick={e => e.stopPropagation()}>
                    <ListContextMenu list={list} isOpen={listMenuOpen === list.id} onToggle={() => setListMenuOpen(listMenuOpen === list.id ? null : list.id)} onRename={() => { setEditingList(list.id); setEditListName(list.name); setListMenuOpen(null); }} onChangeColor={c => changeListColor(list.id, c)} onDelete={() => { deleteList(list.id); setListMenuOpen(null); }} onShare={() => { setShareListId(list.id); setListMenuOpen(null); }} />
                  </div>
                </button>
                {isExpanded && (
                  <div className="px-4 py-3 space-y-2 animate-fade-in border-t" style={{ borderColor: colorCfg.hex + '30' }}>
                    {cards.length === 0 ? (
                      <div className="py-6 text-center text-[13px] text-zinc-400">Nenhum card nesta lista</div>
                    ) : cards.map(card => {
                      const isOverdue = card.dueDate && new Date(card.dueDate) < new Date() && !card.completed;
                      const dateStr = formatDateRange(card.startDate, card.dueDate);
                      const totalCheck = card.checklists.reduce((s, cl) => s + cl.items.length, 0);
                      const doneCheck = card.checklists.reduce((s, cl) => s + cl.items.filter(i => i.checked).length, 0);
                      const overdueItems = card.checklists.reduce((s, cl) => s + cl.items.filter(i => i.dueDate && !i.checked && new Date(i.dueDate) < new Date()).length, 0);
                      return (
                        <div key={card.id} onClick={() => openCard(card)} style={{ backgroundColor: getCardBg(card.cardColor) }}
                          className={clsx('rounded-xl border border-zinc-200 p-3 cursor-pointer hover:shadow-lg transition-all group shadow-md relative', card.completed && 'border-green-200', isOverdue && 'border-l-4 border-l-red-400')}>
                          <button onClick={e => { e.stopPropagation(); duplicateCard(card); }}
                            className="absolute top-2 right-8 z-10 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg bg-white/90 border border-zinc-200 shadow-sm hover:bg-zinc-100" title="Duplicar card">
                            <Copy className="h-3 w-3 text-zinc-500" />
                          </button>
                          <button onClick={e => { e.stopPropagation(); toggleCardComplete(card.id); }}
                            className={clsx('absolute top-2 right-2 z-10 h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors',
                              card.completed ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-300 bg-white opacity-0 group-hover:opacity-100 hover:border-emerald-400')}
                            title={card.completed ? 'Marcar como pendente' : 'Marcar como concluído'}>
                            {card.completed && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                          </button>
                          {card.coverImage && <img src={card.coverImage} alt="" className="w-full aspect-square object-cover rounded-lg mb-2 -mt-0.5 pointer-events-none" />}
                          <div className="flex-1 min-w-0">
                            {card.labels.length > 0 && (
                              <div className="flex flex-wrap gap-1 mb-1.5">
                                {card.labels.map(l => <span key={l.id} className={clsx('rounded-full px-1.5 py-0.5 text-[10px] font-bold', l.color, LABEL_COLORS.find(lc => lc.color === l.color)?.text ?? 'text-white')}>{l.name}</span>)}
                              </div>
                            )}
                            <p className={clsx('text-sm font-semibold text-zinc-800 pr-10', card.completed && 'line-through opacity-60')}>{card.title}</p>
                            {card.description && <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1">{card.description}</p>}
                            <div className="flex items-center gap-2.5 mt-1.5 flex-wrap text-[11px] text-zinc-500">
                              {dateStr && (
                                <span className={clsx('flex items-center gap-0.5', isOverdue ? 'text-red-500 font-semibold' : card.completed ? 'text-emerald-600' : '')}>
                                  <Clock className="h-3 w-3" />{dateStr}
                                </span>
                              )}
                              {totalCheck > 0 && <span className={clsx('flex items-center gap-0.5', doneCheck === totalCheck ? 'text-emerald-600' : overdueItems > 0 ? 'text-red-600' : '')}><CheckSquare className="h-3 w-3" />{doneCheck}/{totalCheck}</span>}
                              {overdueItems > 0 && <span className="flex items-center gap-0.5 text-red-600"><Clock className="h-3 w-3" />{overdueItems} atrasada{overdueItems > 1 ? 's' : ''}</span>}
                              {card.comments.length > 0 && <span className="flex items-center gap-0.5 text-zinc-400"><MessageSquare className="h-3 w-3" />{card.comments.length}</span>}
                              {card.attachments.length > 0 && <span className="flex items-center gap-0.5 text-zinc-400"><Paperclip className="h-3 w-3" />{card.attachments.length}</span>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <InlineAddCard listId={list.id} isAdding={addingCardToList === list.id} onStartAdd={() => setAddingCardToList(list.id)} onAdd={title => addCard(list.id, title)} onCancel={() => setAddingCardToList(null)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {showNewList && <NewListDialog onClose={() => setShowNewList(false)} onCreate={createList} boards={orgBoards ?? []} />}
      {currentSelectedCard && (
        <CardDetailModal
          card={currentSelectedCard}
          lists={board.lists}
          onClose={() => setSelectedCard(null)}
          onUpdate={updateCard}
          onDelete={deleteCard}
          onOpenOrganizer={goToOrganizer}
          availableUsers={teamUsers}
        />
      )}

      {/* Share list with board modal */}
      {shareListId && (
        <div className={DesignTokens.modal.overlay} onClick={() => !sharing && setShareListId(null)}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-sm')} onClick={e => e.stopPropagation()}>
            <div className={DesignTokens.modal.header}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className={DesignTokens.typography.modalTitle}>Compartilhar lista com quadro</h2>
                  <p className={DesignTokens.typography.bodySmall}>Selecione um quadro para enviar esta lista e seus cards.</p>
                </div>
                <button type="button" onClick={() => !sharing && setShareListId(null)} className={DesignTokens.button.icon} disabled={sharing}>
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className={clsx(DesignTokens.modal.body, 'space-y-2 max-h-64 overflow-y-auto')}>
              {sharing ? (
                <div className="flex flex-col items-center gap-3 py-10">
                  <JapHubSpinningMark size="lg" logoSrc={icons.logoJaphub} />
                  <p className="text-[13px] font-medium text-zinc-600">Enviando lista e cards...</p>
                </div>
              ) : (!orgBoards || orgBoards.length === 0) ? (
                <p className="text-[13px] text-zinc-400 text-center py-6">Nenhum quadro disponível.</p>
              ) : orgBoards.map(b => (
                <button key={b.id} onClick={() => shareListWithBoard(shareListId, b.id)} className="w-full text-left rounded-xl border border-zinc-200 px-4 py-3 hover:bg-zinc-50 hover:border-zinc-300 transition-all flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ backgroundColor: b.boardColor ?? '#6366f1' }}>
                    {b.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-zinc-800 truncate">{b.name}</p>
                    {b.area?.label && <p className="text-[11px] text-zinc-400">{b.area.label}</p>}
                  </div>
                </button>
              ))}
            </div>
            {!sharing && (
              <div className="px-6 py-4 border-t border-zinc-100 flex justify-end">
                <button onClick={() => setShareListId(null)} className="rounded-xl px-4 py-2 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 transition">Cancelar</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Appearance Modal */}
      {showAppearance && (
        <div className={DesignTokens.modal.overlay} onClick={() => setShowAppearance(false)}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-md')} onClick={e => e.stopPropagation()}>
            <div className={DesignTokens.modal.header}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className={DesignTokens.typography.modalTitle}>Personalizar fundo</h2>
                  <p className={DesignTokens.typography.bodySmall}>O fundo cobre toda a área do kanban atrás das listas.</p>
                </div>
                <button type="button" onClick={() => setShowAppearance(false)} className={DesignTokens.button.icon}>
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className={clsx(DesignTokens.modal.body, 'space-y-5')}>
              {wallpaper && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-600">Fundo atual</p>
                  <div
                    className="h-24 w-full rounded-xl border border-zinc-200 shadow-inner"
                    style={
                      wallpaper.startsWith('css:')
                        ? { background: wallpaper.slice(4) }
                        : { backgroundImage: `url(${wallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                    }
                  />
                </div>
              )}
              <div>
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">Imagem do arquivo</label>
                <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 transition hover:border-zinc-400 hover:bg-zinc-100">
                  <ImageIcon className="h-8 w-8 text-zinc-400" />
                  <span className="text-center text-sm font-medium text-zinc-600">Enviar imagem (PNG, JPG)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      const input = e.target;
                      if (!file) return;
                      if (file.size > 8_000_000) {
                        toast.error('Imagem muito grande (máx. ~8 MB).');
                        input.value = '';
                        return;
                      }
                      void (async () => {
                        try {
                          const dataUrl = await compressWallpaperImage(file);
                          await saveWallpaper(dataUrl);
                        } catch {
                          toast.error('Não foi possível processar a imagem.');
                        } finally {
                          input.value = '';
                        }
                      })();
                    }}
                  />
                </label>
              </div>
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-600">Presets</p>
                <div className="flex flex-wrap gap-2.5">
                  {WALLPAPER_PRESETS.map(p => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => void saveWallpaper(`css:${p.css}`)}
                      title={p.label}
                      aria-label={`Papel de parede ${p.label}`}
                      className="h-9 w-9 shrink-0 rounded-full border border-zinc-300/90 shadow-sm ring-1 ring-black/5 transition hover:scale-110 hover:ring-2 hover:ring-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
                      style={{ background: p.css }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void saveWallpaper(null)}
                className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
              >
                Remover papel de parede
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
