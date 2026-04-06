import { useState, useCallback, useMemo, useRef, useEffect, Suspense, memo } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { DesignTokens, PageToolbar, getUser } from '@japhub/shared';
import toast from 'react-hot-toast';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  closestCorners,
  pointerWithin,
  rectIntersection,
  KeyboardSensor,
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
  arrayMove,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Edit3,
  FileText,
  GitBranch,
  Image as ImageIcon,
  ListChecks,
  Globe,
  LayoutDashboard,
  Lock,
  MessageSquare,
  MoreHorizontal,
  Palette,
  Paperclip,
  Plus,
  Search,
  Settings,
  Tag,
  Trash2,
  UserPlus,
  Users,
  X,
  UserCheck,
  UserX,
  ArrowDownUp,
  Bell,
  Copy,
  Link2,
  Loader2,
  LogIn,
  Share2,
  Settings2,
} from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import { useJapDailyHeader } from '../../../contexts/JapDailyHeaderContext';
import { getBoardWallpaper, setBoardWallpaper } from '../boardWallpaperStorage';
import { LoadingView } from '../../../components/ui/LoadingView';
import { useOrganizerBoards, useOrganizerBoardDetail, useBoardDelegationsIncoming, invalidateCache, useUsers } from '../../../hooks/useJapDailyData';
import {
  japdailyApi,
  type OrgBoardData,
  type OrgBoardDetailData,
  type OrgListData,
  type OrgCardData,
  type OrgChecklistData,
  type OrgCommentData,
  type OrgLabelData,
  type OrgAttachmentData,
  type OrgJoinRequestData,
  type OrgChecklistItemData,
  type ItemComplexity,
  type OrgDelegationHubRow,
} from '../../../services/japdailyApi';
import { useAreas } from '../../../hooks/useJapDailyData';
import { MemberDetailModal, type TeamMemberProfile } from './MemberDetailModal';

function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

// ─── Card Colors ─────────────────────────────────────────────────────────────

const CARD_COLORS = [
  '#fecaca', '#fed7aa', '#fde68a', '#bbf7d0', '#a5f3fc',
  '#bfdbfe', '#c7d2fe', '#fbcfe8', '#d1d5db', '#e2e8f0',
];

const BOARD_COLORS = [
  '#c7d2fe', '#bfdbfe', '#a5f3fc', '#bbf7d0', '#fde68a',
  '#fed7aa', '#fecaca', '#fbcfe8', '#e9d5ff', '#d1d5db',
];

/** Gradientes leves (prefixo `css:` no armazenamento). */
const BOARD_WALLPAPER_PRESETS: { label: string; css: string }[] = [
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
  { label: 'Limão', css: 'linear-gradient(160deg, #fefce8 0%, #fef08a 50%, #fef9c3 100%)' },
  { label: 'Água-marinha', css: 'linear-gradient(150deg, #ecfeff 0%, #cffafe 45%, #a5f3fc 100%)' },
  { label: 'Floresta', css: 'linear-gradient(145deg, #f0fdf4 0%, #bbf7d0 40%, #d9f99d 100%)' },
  { label: 'Ametista escuro', css: 'linear-gradient(160deg, #ede9fe 0%, #c4b5fd 35%, #e9d5ff 100%)' },
  { label: 'Magenta suave', css: 'linear-gradient(135deg, #fdf4ff 0%, #fae8ff 50%, #fce7f3 100%)' },
  { label: 'Âmbar', css: 'linear-gradient(145deg, #fffbeb 0%, #fde68a 40%, #fcd34d 100%)' },
  { label: 'Índigo', css: 'linear-gradient(160deg, #eef2ff 0%, #c7d2fe 35%, #e0e7ff 100%)' },
  { label: 'Turquesa', css: 'linear-gradient(150deg, #f0fdfa 0%, #99f6e4 40%, #ccfbf1 100%)' },
  { label: 'Cereja', css: 'linear-gradient(135deg, #fff1f2 0%, #fecdd3 40%, #fda4af 100%)' },
];

/** Meta razoável para data URL (IndexedDB aguenta mais que localStorage, mas mantemos leve). */
const MAX_WALLPAPER_DATA_URL_CHARS = 600_000;

function compressImageFileToWallpaperDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas'));
          return;
        }
        const { naturalWidth: nw, naturalHeight: nh } = img;
        let maxSide = 1600;
        let quality = 0.78;
        for (let i = 0; i < 28; i++) {
          const scale = Math.min(1, maxSide / Math.max(nw, nh));
          const tw = Math.max(1, Math.round(nw * scale));
          const th = Math.max(1, Math.round(nh * scale));
          canvas.width = tw;
          canvas.height = th;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(img, 0, 0, tw, th);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= MAX_WALLPAPER_DATA_URL_CHARS) {
            resolve(dataUrl);
            return;
          }
          maxSide = Math.floor(maxSide * 0.78);
          quality = Math.max(0.38, quality * 0.9);
        }
        const w = 360;
        const h = Math.max(1, Math.round((nh / nw) * w));
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.38));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('load'));
    };
    img.src = url;
  });
}

function CreateBoardModal({ areas, onClose, onCreate }: {
  areas: { id: string; label: string }[];
  onClose: () => void;
  onCreate: (data: { name: string; areaId: string; description?: string; visibility?: string; memberIds?: string[]; coverImage?: string; boardColor?: string }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [areaId, setAreaId] = useState(areas[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [boardColor, setBoardColor] = useState(BOARD_COLORS[0]!);
  const [coverImage, setCoverImage] = useState('');
  const [saving, setSaving] = useState(false);
  const { users: allUsers } = useUsers();
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [userSearch, setUserSearch] = useState('');

  const filteredUsers = allUsers.filter(u =>
    !memberIds.includes(u.id) &&
    (u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase()))
  );

  const handleSubmit = async () => {
    if (saving) return;
    if (!name.trim()) return toast.error('Nome é obrigatório.');
    setSaving(true);
    try {
      await onCreate({
        name: name.trim(),
        areaId,
        description: description.trim() || undefined,
        visibility,
        memberIds: memberIds.length > 0 ? memberIds : undefined,
        coverImage: coverImage || undefined,
        boardColor,
      });
    } finally { setSaving(false); }
  };

  const previewBg = coverImage
    ? `url(${coverImage}) center/cover`
    : `linear-gradient(135deg, ${boardColor}, ${boardColor}dd)`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="relative w-full max-w-md mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200 overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Preview header */}
        <div className="aspect-square max-h-48 w-full relative" style={{ background: previewBg }}>
          {name && <p className="absolute bottom-3 left-5 text-zinc-800 font-bold text-lg truncate pr-12">{name}</p>}
          <button onClick={onClose} className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/30 text-white hover:bg-black/50 transition-colors"><X className="h-4 w-4" /></button>
        </div>

        <div className="p-6 space-y-5 max-h-[calc(100vh-260px)] overflow-y-auto">
          {/* Nome */}
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Nome do Quadro *</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Financeiro Q2, Sprint 14..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400" autoFocus />
          </div>

          {/* Setor */}
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Setor *</label>
            <select value={areaId} onChange={e => setAreaId(e.target.value)} className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300">
              {areas.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </div>

          {/* Descrição */}
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Descrição</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
              placeholder="Descreva o objetivo deste quadro..."
              className="w-full min-h-[60px] rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-[13px] text-zinc-700 outline-none focus:ring-2 focus:ring-zinc-300 resize-y placeholder:text-zinc-400" />
          </div>

          {/* Cor do quadro */}
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 block flex items-center gap-1.5"><Palette className="h-3.5 w-3.5" /> Cor do quadro</label>
            <div className="flex gap-2 flex-wrap">
              {BOARD_COLORS.map(c => (
                <button key={c} onClick={() => setBoardColor(c)} className={clsx('h-8 w-8 rounded-full transition-all', boardColor === c ? 'ring-2 ring-offset-2 ring-zinc-600 scale-110' : 'hover:scale-110')} style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>

          {/* Imagem de capa */}
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 block">Foto de capa</label>
            {coverImage ? (
              <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                <img src={coverImage} alt="Capa" className="w-full aspect-square max-h-48 object-cover" />
                <button onClick={() => setCoverImage('')} className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/50 text-white hover:bg-black/70"><X className="h-3.5 w-3.5" /></button>
              </div>
            ) : (
              <label className="flex flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-4 cursor-pointer hover:border-zinc-400 hover:bg-zinc-100 transition-all">
                <Plus className="h-5 w-5 text-zinc-400" />
                <span className="text-[12px] font-medium text-zinc-500">Clique para escolher uma imagem</span>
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

          {/* Visibilidade */}
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 block">Visibilidade</label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setVisibility('private')}
                className={clsx('flex items-center gap-2.5 rounded-xl px-4 py-3 text-[13px] font-medium transition-all border',
                  visibility === 'private' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50')}>
                <Lock className="h-4 w-4" />
                <div className="text-left">
                  <p className="font-bold">Privado</p>
                  <p className={clsx('text-[10px]', visibility === 'private' ? 'text-zinc-300' : 'text-zinc-400')}>Apenas membros</p>
                </div>
              </button>
              <button type="button" onClick={() => setVisibility('public')}
                className={clsx('flex items-center gap-2.5 rounded-xl px-4 py-3 text-[13px] font-medium transition-all border',
                  visibility === 'public' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50')}>
                <Globe className="h-4 w-4" />
                <div className="text-left">
                  <p className="font-bold">Público</p>
                  <p className={clsx('text-[10px]', visibility === 'public' ? 'text-zinc-300' : 'text-zinc-400')}>Todos podem ver</p>
                </div>
              </button>
            </div>
          </div>

          {/* Adicionar membros */}
          <div>
            <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Membros</label>
            {memberIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {memberIds.map(uid => {
                  const u = allUsers.find(u => u.id === uid);
                  return (
                    <span key={uid} className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 text-zinc-700 px-2.5 py-1 text-[12px] font-medium">
                      <div className="h-4 w-4 rounded-full bg-zinc-300 text-zinc-700 text-[8px] font-bold flex items-center justify-center">{u?.name?.charAt(0).toUpperCase() ?? '?'}</div>
                      {u?.name ?? uid}
                      <button onClick={() => setMemberIds(prev => prev.filter(i => i !== uid))} className="text-zinc-400 hover:text-zinc-600 ml-0.5"><X className="h-3 w-3" /></button>
                    </span>
                  );
                })}
              </div>
            )}
            <div className="relative">
              <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input value={userSearch} onChange={e => setUserSearch(e.target.value)}
                placeholder="Buscar pessoa por nome ou e-mail..."
                className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-4 py-2.5 text-[13px] outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400" />
            </div>
            {userSearch && filteredUsers.length > 0 && (
              <div className="mt-1 max-h-32 overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-lg">
                {filteredUsers.slice(0, 6).map(u => (
                  <button key={u.id} onClick={() => { setMemberIds(prev => [...prev, u.id]); setUserSearch(''); }}
                    className="w-full text-left px-3 py-2 text-[13px] hover:bg-zinc-50 transition flex items-center gap-2.5">
                    <div className="h-6 w-6 rounded-full bg-zinc-200 text-zinc-700 text-[10px] font-bold flex items-center justify-center">{u.name.charAt(0).toUpperCase()}</div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-zinc-800 truncate">{u.name}</p>
                      <p className="text-[11px] text-zinc-400 truncate">{u.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <button onClick={onClose} className="rounded-xl px-4 py-2.5 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 transition-colors">Cancelar</button>
          <button onClick={handleSubmit} disabled={saving || !name.trim()} className="rounded-xl bg-zinc-900 px-5 py-2.5 text-[13px] font-bold text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/20 transition-all disabled:opacity-40">
            {saving ? 'Criando...' : 'Criar Quadro'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Sortable Kanban Card ────────────────────────────────────────────────────

const KanbanCard = memo(function KanbanCard({ card, listColor, onClick, onDuplicate, onToggleComplete }: {
  card: OrgCardData; listColor?: string; onClick: () => void; onDuplicate?: (card: OrgCardData) => void; onToggleComplete?: (card: OrgCardData) => void;
}) {
  const isMirror = !!card.delegationAsMirror;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    disabled: isMirror,
  });
  const cardBg = card.cardColor ? toCardPastel(card.cardColor) : '#ffffff';
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    backgroundColor: cardBg,
  };
  const overdue = card.dueDate && !card.completed && new Date(card.dueDate) < new Date();
  const hasChecklists = (card._count?.checklists ?? card.checklists?.length ?? 0) > 0;
  const headerColor = listColor ? toPastel(listColor) : '#d1d5db';

  const dateStr = (() => {
    const s = card.startDate ? new Date(card.startDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
    const e = card.dueDate ? new Date(card.dueDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
    if (s && e) return `${s} → ${e}`;
    if (e) return `até ${e}`;
    if (s) return `desde ${s}`;
    return '';
  })();

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      className={clsx('rounded-xl border border-zinc-200 shadow-md hover:shadow-lg transition-all group relative touch-none',
        isMirror ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
        isDragging && 'ring-2 ring-zinc-400 shadow-xl', card.completed && 'border-green-200', overdue && 'border-l-4 border-l-red-400')}>
      {onDuplicate && !isMirror && (
        <button onClick={e => { e.stopPropagation(); onDuplicate(card); }}
          className="absolute top-2 right-8 z-10 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg bg-white/90 border border-zinc-200 shadow-sm hover:bg-zinc-100" title="Duplicar card">
          <Copy className="h-3 w-3 text-zinc-500" />
        </button>
      )}
      {onToggleComplete && (
        <button onClick={e => { e.stopPropagation(); onToggleComplete(card); }}
          className={clsx('absolute top-2 right-2 z-10 h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors',
            card.completed ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-300 bg-white opacity-0 group-hover:opacity-100 hover:border-emerald-400')}
          title={card.completed ? 'Marcar como pendente' : 'Marcar como concluído'}>
          {card.completed && <CheckCircle2 className="h-3 w-3 text-white" strokeWidth={3} />}
        </button>
      )}
      <div onClick={onClick}>
        <div className="h-1 rounded-t-xl" style={{ backgroundColor: headerColor }} />
        {card.coverImage && <img src={card.coverImage} alt="" className="w-full aspect-square object-cover pointer-events-none" />}
        <div className="p-3">
          <div className="flex-1 min-w-0">
            {card.labels && card.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1.5">
                {card.labels.map(cl => (
                  <span key={cl.label.id} className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: cl.label.color }}>{cl.label.name}</span>
                ))}
              </div>
            )}
            {card.delegationAsSource && (
              <span className="inline-block rounded-md bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-800 mb-1">↗ Delegado</span>
            )}
            {card.delegationAsMirror && (
              <span className="inline-block rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900 mb-1">↙ Espelho</span>
            )}
            <p className={clsx('text-sm font-semibold text-zinc-800 leading-snug pr-10', card.completed && 'line-through opacity-60')}>{card.title}</p>
            {card.description && <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2">{card.description}</p>}
            <div className="flex items-center gap-2.5 mt-1.5 flex-wrap text-[11px] text-zinc-500">
              {dateStr && (
                <span className={clsx('flex items-center gap-0.5', overdue ? 'text-red-500 font-semibold' : card.completed ? 'text-emerald-600' : '')}>
                  <Clock className="h-3 w-3" />{dateStr}
                </span>
              )}
              {hasChecklists && <span className="flex items-center gap-0.5"><ListChecks className="h-3 w-3" /></span>}
              {(card._count?.comments ?? card.comments?.length ?? 0) > 0 && <span className="flex items-center gap-0.5 text-zinc-400"><MessageSquare className="h-3 w-3" />{card._count?.comments ?? card.comments?.length ?? 0}</span>}
              {(card._count?.attachments ?? card.attachments?.length ?? 0) > 0 && <span className="flex items-center gap-0.5 text-zinc-400"><Paperclip className="h-3 w-3" />{card._count?.attachments ?? card.attachments?.length ?? 0}</span>}
            </div>
            {card.assignedTo && (
              <div className="flex items-center gap-1.5 mt-1.5">
                {(card.assignedTo as any).picture ? (
                  <img src={(card.assignedTo as any).picture} alt="" referrerPolicy="no-referrer" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                  <div className="h-5 w-5 rounded-full text-[9px] font-bold flex items-center justify-center bg-zinc-200 text-zinc-700">{(card.assignedTo.name ?? '?').charAt(0).toUpperCase()}</div>
                )}
                <span className="text-[11px] text-zinc-500">{(card.assignedTo.name ?? '').split(' ')[0]}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

// ─── Kanban Column ───────────────────────────────────────────────────────────

const VIBRANT_TO_PASTEL: Record<string, string> = {
  '#ef4444': '#fecaca', '#f97316': '#fed7aa', '#eab308': '#fde68a', '#f59e0b': '#fde68a',
  '#22c55e': '#bbf7d0', '#10b981': '#bbf7d0', '#06b6d4': '#a5f3fc', '#14b8a6': '#a5f3fc',
  '#3b82f6': '#bfdbfe', '#6366f1': '#c7d2fe', '#8b5cf6': '#e9d5ff', '#a855f7': '#e9d5ff',
  '#ec4899': '#fbcfe8', '#3f3f46': '#d1d5db', '#374151': '#d1d5db', '#1e293b': '#d1d5db',
  '#1e3a5f': '#bfdbfe', '#3b1e5f': '#e9d5ff', '#5f3b1e': '#fed7aa', '#1e5f3b': '#bbf7d0',
  '#1e2d5f': '#bfdbfe',
  '#fca5a5': '#fecaca', '#fdba74': '#fed7aa', '#86efac': '#bbf7d0',
  '#67e8f9': '#a5f3fc', '#93c5fd': '#bfdbfe', '#c4b5fd': '#c7d2fe',
  '#f9a8d4': '#fbcfe8', '#94a3b8': '#d1d5db',
};

const CARD_VIBRANT_TO_LIGHT: Record<string, string> = {
  '#ef4444': '#fef2f2', '#f97316': '#fff7ed', '#eab308': '#fefce8', '#f59e0b': '#fefce8',
  '#22c55e': '#f0fdf4', '#10b981': '#f0fdf4', '#06b6d4': '#ecfeff', '#14b8a6': '#ecfeff',
  '#3b82f6': '#eff6ff', '#6366f1': '#f5f3ff', '#8b5cf6': '#f5f3ff', '#a855f7': '#f5f3ff',
  '#ec4899': '#fdf2f8', '#3f3f46': '#f4f4f5', '#374151': '#f4f4f5',
  '#fca5a5': '#fef2f2', '#fdba74': '#fff7ed', '#fde68a': '#fefce8',
  '#86efac': '#f0fdf4', '#67e8f9': '#ecfeff', '#93c5fd': '#eff6ff',
  '#c4b5fd': '#f5f3ff', '#f9a8d4': '#fdf2f8', '#d1d5db': '#f4f4f5', '#94a3b8': '#f1f5f9',
  '#fecaca': '#fef2f2', '#fed7aa': '#fff7ed', '#bbf7d0': '#f0fdf4',
  '#a5f3fc': '#ecfeff', '#bfdbfe': '#eff6ff', '#c7d2fe': '#f5f3ff',
  '#e9d5ff': '#f5f3ff', '#fbcfe8': '#fdf2f8',
};

function toPastel(hex: string | null | undefined): string {
  if (!hex) return '#f4f4f5';
  return VIBRANT_TO_PASTEL[hex] ?? hex;
}

function toCardPastel(hex: string | null | undefined): string {
  if (!hex) return '#ffffff';
  return CARD_VIBRANT_TO_LIGHT[hex] ?? VIBRANT_TO_PASTEL[hex] ?? hex;
}

const ORG_LIST_COLORS = ['#c7d2fe','#bfdbfe','#a5f3fc','#bbf7d0','#fde68a','#fed7aa','#fecaca','#fbcfe8','#e9d5ff','#d1d5db'];

function OrgListContextMenu({ listColor, onRename, onChangeColor, onDelete, isOpen, onToggle }: {
  listColor: string | null;
  onRename: () => void;
  onChangeColor: (color: string) => void;
  onDelete: () => void;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative">
      <button onClick={e => { e.stopPropagation(); onToggle(); }} className="p-1.5 rounded-lg hover:bg-white/30 transition-colors text-zinc-600">
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-1 z-30 w-52 rounded-xl bg-white border border-zinc-200 shadow-2xl py-1 animate-fade-in" onClick={e => e.stopPropagation()}>
          <button onClick={onRename} className="w-full text-left px-4 py-2 text-[13px] text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors">
            <Edit3 className="h-3.5 w-3.5" /> Renomear
          </button>
          <div className="px-4 py-2">
            <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5">Cor</p>
            <div className="flex gap-1 flex-wrap">
              {ORG_LIST_COLORS.map(c => (
                <button key={c} onClick={() => onChangeColor(c)} className={clsx('h-5 w-5 rounded-full transition-transform', listColor === c ? 'ring-2 ring-offset-1 ring-zinc-500 scale-110' : 'hover:scale-110')} style={{ backgroundColor: c }} />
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

function OrgInlineAddCard({ isAdding, onStartAdd, onAdd, onCancel, isSubmitting }: {
  isAdding: boolean;
  onStartAdd: () => void;
  onAdd: (title: string) => void | Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
}) {
  const [title, setTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAdding) { setTitle(''); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [isAdding]);

  if (!isAdding) {
    return (
      <button onClick={onStartAdd} className="w-full flex items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 bg-white/60 px-4 py-2.5 text-[13px] font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 hover:bg-white hover:shadow-sm transition-all">
        <Plus className="h-4 w-4" /> Novo card
      </button>
    );
  }

  const busy = !!isSubmitting;

  return (
    <div className="rounded-xl bg-white border border-zinc-200 shadow-lg p-3 space-y-2 animate-fade-in">
      <input ref={inputRef} type="text" value={title} onChange={e => setTitle(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && title.trim() && !busy) {
            e.preventDefault();
            void Promise.resolve(onAdd(title.trim())).then(() => setTitle(''));
          }
          if (e.key === 'Escape' && !busy) onCancel();
        }}
        disabled={busy}
        placeholder="Título do card..." className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400 disabled:opacity-50" />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!title.trim() || busy) return;
            void Promise.resolve(onAdd(title.trim())).then(() => setTitle(''));
          }}
          disabled={!title.trim() || busy}
          className="rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 transition-colors inline-flex items-center gap-1.5"
        >
          {busy && <Loader2 className="h-3 w-3 animate-spin" />}
          {busy ? 'Adicionando…' : 'Adicionar'}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 transition-colors disabled:opacity-40">Cancelar</button>
      </div>
    </div>
  );
}

function KanbanColumn({ list, onCardClick, onAddCard, onDuplicateCard, onDeleteList, onRenameList, onChangeListColor, onToggleComplete, isAdding, onStartAdd, onCancelAdd, isSubmittingCard }: {
  list: OrgListData;
  onCardClick: (card: OrgCardData) => void;
  onAddCard: (listId: string, title: string) => void | Promise<void>;
  onDuplicateCard?: (card: OrgCardData) => void;
  onDeleteList?: (listId: string) => void;
  onRenameList?: (listId: string, name: string) => void;
  onChangeListColor?: (listId: string, color: string) => void;
  onToggleComplete?: (card: OrgCardData) => void;
  isAdding: boolean;
  onStartAdd: () => void;
  onCancelAdd: () => void;
  isSubmittingCard?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(list.name);
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: list.id });
  const { attributes, listeners, setNodeRef: setSortRef, transform, transition, isDragging } = useSortable({
    id: `list-${list.id}`,
    data: { type: 'list', listId: list.id },
  });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform ? { ...transform, scaleX: 1, scaleY: 1 } : null),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
  const combinedRef = useCallback((node: HTMLDivElement | null) => { setDropRef(node); setSortRef(node); }, [setDropRef, setSortRef]);

  return (
    <div ref={combinedRef} style={style} className={clsx('w-[264px] shrink-0 flex flex-col rounded-2xl bg-white border border-zinc-200 shadow-xl overflow-hidden transition-all max-h-full', isOver && !isDragging && 'ring-2 ring-zinc-400/40', isDragging && 'ring-2 ring-indigo-400/50 shadow-2xl z-50')}>
      <div {...attributes} {...listeners} className="px-4 py-3 flex items-center gap-2 text-zinc-800 cursor-grab active:cursor-grabbing touch-none" style={{ backgroundColor: toPastel(list.color) }}>
        {editing ? (
          <input type="text" value={editName} onChange={e => setEditName(e.target.value)}
            onBlur={() => { if (editName.trim() && onRenameList) onRenameList(list.id, editName.trim()); setEditing(false); }}
            onKeyDown={e => { if (e.key === 'Enter' && editName.trim() && onRenameList) { onRenameList(list.id, editName.trim()); setEditing(false); } if (e.key === 'Escape') setEditing(false); }}
            className="flex-1 bg-white/40 rounded-lg px-2 py-1 text-[13px] font-bold text-zinc-800 outline-none placeholder:text-zinc-400" autoFocus />
        ) : (
          <h3 className="flex-1 text-[13px] font-bold tracking-wide truncate">{list.name}</h3>
        )}
        <span className="rounded-lg bg-zinc-800/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-zinc-600">{list.cards?.length ?? 0}</span>
        <OrgListContextMenu
          listColor={list.color}
          isOpen={menuOpen}
          onToggle={() => setMenuOpen(!menuOpen)}
          onRename={() => { setEditing(true); setEditName(list.name); setMenuOpen(false); }}
          onChangeColor={c => { if (onChangeListColor) onChangeListColor(list.id, c); setMenuOpen(false); }}
          onDelete={() => { if (onDeleteList) onDeleteList(list.id); setMenuOpen(false); }}
        />
      </div>
      {list.description && <p className="px-4 py-2 text-[11px] text-zinc-500 border-b border-zinc-100">{list.description}</p>}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 max-h-[calc(100vh-320px)]">
        <SortableContext items={list.cards?.map(c => c.id) ?? []} strategy={verticalListSortingStrategy}>
          {list.cards?.map(card => (
            <KanbanCard key={card.id} card={card} listColor={list.color} onClick={() => onCardClick(card)} onDuplicate={onDuplicateCard} onToggleComplete={onToggleComplete} />
          ))}
          {(list.cards?.length ?? 0) === 0 && (
            <div className="rounded-xl border-2 border-dashed border-zinc-300 bg-white/80 p-6 text-center">
              <p className="text-[11px] text-zinc-400">Arraste cards aqui</p>
            </div>
          )}
        </SortableContext>
        <OrgInlineAddCard isAdding={isAdding} onStartAdd={onStartAdd} onAdd={title => onAddCard(list.id, title)} onCancel={onCancelAdd} isSubmitting={isSubmittingCard} />
      </div>
    </div>
  );
}

// ─── Card Detail Modal ───────────────────────────────────────────────────────

function OrgCardDetailModal({ card, boardId, boardLabels, boardMembers, canDelegate, isManager, onDelegated, onClose, onUpdate, onDelete }: {
  card: OrgCardData;
  boardId: string;
  boardLabels: OrgLabelData[];
  boardMembers: { id: string; name: string }[];
  canDelegate: boolean;
  isManager?: boolean;
  onDelegated?: () => void;
  onClose: () => void;
  onUpdate: (id: string, data: Record<string, unknown>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const { data: allBoards } = useOrganizerBoards();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? '');
  const [dueDate, setDueDate] = useState(card.dueDate ? card.dueDate.split('T')[0] : '');
  const [startDate, setStartDate] = useState(card.startDate ? card.startDate.split('T')[0] : '');
  const [cardColor, setCardColor] = useState(card.cardColor ?? '');
  const [coverImage, setCoverImage] = useState(card.coverImage ?? '');
  const [assignedToId, setAssignedToId] = useState(card.assignedToId ?? '');
  const [completed, setCompleted] = useState(card.completed);
  const [cardFullLoading, setCardFullLoading] = useState(true);
  const [checklists, setChecklists] = useState<OrgChecklistData[]>(card.checklists ?? []);
  const [comments, setComments] = useState<OrgCommentData[]>(card.comments ?? []);
  const [attachments, setAttachments] = useState<OrgAttachmentData[]>(card.attachments ?? []);
  const [cardDelegationAsSource, setCardDelegationAsSource] = useState(card.delegationAsSource ?? null);
  const [cardDelegationAsMirror, setCardDelegationAsMirror] = useState(card.delegationAsMirror ?? null);
  const [newComment, setNewComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [creatingChecklist, setCreatingChecklist] = useState(false);
  const creatingChecklistLockRef = useRef(false);
  const [delBoardId, setDelBoardId] = useState('');
  const [delListId, setDelListId] = useState('');
  const [delAssigneeId, setDelAssigneeId] = useState('');
  const [delDue, setDelDue] = useState('');
  const [delBoardDetail, setDelBoardDetail] = useState<OrgBoardDetailData | null>(null);
  const [delLoading, setDelLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setCardFullLoading(true);
    japdailyApi.getCardFull(card.id).then(full => {
      if (cancelled) return;
      setChecklists(full.checklists ?? []);
      setComments(full.comments ?? []);
      setAttachments(full.attachments ?? []);
      if (full.delegationAsSource !== undefined) setCardDelegationAsSource(full.delegationAsSource ?? null);
      if (full.delegationAsMirror !== undefined) setCardDelegationAsMirror(full.delegationAsMirror ?? null);
    }).catch(() => {}).finally(() => { if (!cancelled) setCardFullLoading(false); });
    return () => { cancelled = true; };
  }, [card.id]);

  const mirrorDel = cardDelegationAsMirror;
  const isMirror = !!mirrorDel;
  const [mirrorExtOpen, setMirrorExtOpen] = useState(false);
  const [mirrorExtDate, setMirrorExtDate] = useState('');
  const [mirrorExtNote, setMirrorExtNote] = useState('');
  const [mirrorActionLoading, setMirrorActionLoading] = useState(false);
  const [cardExtrasOpen, setCardExtrasOpen] = useState(!!isMirror);

  const hasExtrasSummary =
    !!startDate ||
    !!dueDate ||
    !!assignedToId ||
    attachments.length > 0 ||
    comments.length > 0;

  useEffect(() => {
    if (!delBoardId) {
      setDelBoardDetail(null);
      setDelListId('');
      setDelAssigneeId('');
      return;
    }
    setDelListId('');
    setDelAssigneeId('');
    setDelBoardDetail(null);
    const boardId = delBoardId;
    let cancelled = false;
    void (async () => {
      try {
        const b = await japdailyApi.getOrganizerBoard(boardId);
        if (cancelled) return;
        if (b.id !== boardId) return;
        setDelBoardDetail(b);
      } catch {
        if (cancelled) return;
        setDelBoardDetail(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [delBoardId]);

  useEffect(() => {
    if (!delBoardDetail?.lists?.length) return;
    const ids = new Set(delBoardDetail.lists.map(l => l.id));
    if (delListId && !ids.has(delListId)) setDelListId('');
  }, [delBoardDetail, delListId]);

  const isOverdue = dueDate && new Date(dueDate) < new Date() && !completed;
  const totalCheckItems = checklists.reduce((s, cl) => s + (cl.items?.length ?? 0), 0);
  const checkedItems = checklists.reduce((s, cl) => s + (cl.items?.filter(i => i.checked).length ?? 0), 0);

  const handleMirrorComplete = async () => {
    if (!mirrorDel) return;
    if (!window.confirm('Concluir esta delegação? O card original no outro quadro também será marcado como feito.')) return;
    setMirrorActionLoading(true);
    try {
      await japdailyApi.completeDelegation(mirrorDel.id);
      toast.success('Delegação concluída.');
      onDelegated?.();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao concluir.');
    } finally {
      setMirrorActionLoading(false);
    }
  };

  const handleMirrorRequestExt = async () => {
    if (!mirrorDel || !mirrorExtDate) {
      toast.error('Informe a nova data desejada.');
      return;
    }
    setMirrorActionLoading(true);
    try {
      await japdailyApi.requestDelegationExtension(mirrorDel.id, {
        extensionRequestedDue: new Date(mirrorExtDate).toISOString(),
        extensionNote: mirrorExtNote || null,
      });
      toast.success('Solicitação enviada a quem delegou.');
      setMirrorExtOpen(false);
      onDelegated?.();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao solicitar prorrogação.');
    } finally {
      setMirrorActionLoading(false);
    }
  };

  const handleSave = async () => {
    if (isMirror) return;
    setSaving(true);
    try {
      await onUpdate(card.id, {
        title, description: description || null, dueDate: dueDate || null,
        startDate: startDate || null, cardColor: cardColor || null,
        coverImage: coverImage || null,
        assignedToId: assignedToId || null, completed,
      });
      toast.success('Card atualizado!');
      onClose();
    } catch (err: any) {
      console.error('Erro ao salvar card:', err);
      const msg = err?.response?.data?.message || err?.message || 'Erro desconhecido';
      toast.error(`Erro ao salvar: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddChecklist = async () => {
    if (!newChecklistTitle.trim() || creatingChecklist || creatingChecklistLockRef.current) return;
    creatingChecklistLockRef.current = true;
    setCreatingChecklist(true);
    try {
      const cl = await japdailyApi.createOrganizerChecklist(card.id, newChecklistTitle.trim());
      setChecklists(prev => [...prev, cl]);
      setNewChecklistTitle('');
    } catch { toast.error('Erro ao criar checklist.'); }
    finally {
      creatingChecklistLockRef.current = false;
      setCreatingChecklist(false);
    }
  };

  const handleDeleteChecklist = async (clId: string) => {
    setChecklists(prev => prev.filter(c => c.id !== clId));
    try { await japdailyApi.deleteOrganizerChecklist?.(clId); } catch { /* best effort */ }
  };

  const patchChecklistItemInState = (itemId: string, next: OrgChecklistItemData) => {
    setChecklists(prev =>
      prev.map(cl => ({
        ...cl,
        items: cl.items.map(it => (it.id === itemId ? { ...it, ...next } : it)),
      })),
    );
  };

  const handleToggleItem = async (checklistIdx: number, itemIdx: number) => {
    const cl = checklists[checklistIdx];
    const item = cl.items[itemIdx];
    const nextChecked = !item.checked;
    setChecklists(prev =>
      prev.map((c, ci) =>
        ci !== checklistIdx
          ? c
          : {
              ...c,
              items: c.items.map((it, ii) => (ii !== itemIdx ? it : { ...it, checked: nextChecked })),
            },
      ),
    );
    try {
      const updated = await japdailyApi.updateChecklistItem(item.id, { checked: nextChecked });
      patchChecklistItemInState(item.id, updated);
    } catch {
      toast.error('Erro ao atualizar item.');
      setChecklists(prev =>
        prev.map((c, ci) =>
          ci !== checklistIdx
            ? c
            : {
                ...c,
                items: c.items.map((it, ii) => (ii !== itemIdx ? it : { ...it, checked: item.checked })),
              },
        ),
      );
    }
  };

  const handleAssignChecklistItem = async (itemId: string, assigneeUserId: string | null) => {
    try {
      const updated = await japdailyApi.updateChecklistItem(itemId, { assigneeUserId: assigneeUserId ?? null });
      patchChecklistItemInState(itemId, updated);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao atribuir.');
    }
  };

  const handleAddChecklistItemComment = async (itemId: string, text: string) => {
    try {
      const { item } = await japdailyApi.addChecklistItemComment(itemId, text);
      patchChecklistItemInState(itemId, item);
    } catch {
      toast.error('Erro ao comentar.');
    }
  };

  const handleDeleteChecklistItemComment = async (commentId: string, itemId: string) => {
    try {
      await japdailyApi.deleteChecklistItemComment(commentId);
      setChecklists(prev =>
        prev.map(cl => ({
          ...cl,
          items: cl.items.map(it =>
            it.id === itemId
              ? { ...it, comments: (it.comments ?? []).filter(c => c.id !== commentId) }
              : it,
          ),
        })),
      );
    } catch {
      toast.error('Erro ao excluir comentário.');
    }
  };

  const handleAddChecklistItemAttachment = async (itemId: string, files: FileList | null) => {
    if (!files?.length) return;
    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = async ev => {
        if (!ev.target?.result) return;
        try {
          const { item } = await japdailyApi.addChecklistItemAttachment(
            itemId,
            file.name,
            ev.target.result as string,
            file.size,
          );
          patchChecklistItemInState(itemId, item);
        } catch {
          toast.error('Erro ao anexar arquivo.');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteChecklistItemAttachment = async (attachmentId: string, itemId: string) => {
    try {
      await japdailyApi.deleteChecklistItemAttachment(attachmentId);
      setChecklists(prev =>
        prev.map(cl => ({
          ...cl,
          items: cl.items.map(it =>
            it.id === itemId
              ? { ...it, attachments: (it.attachments ?? []).filter(a => a.id !== attachmentId) }
              : it,
          ),
        })),
      );
    } catch {
      toast.error('Erro ao excluir anexo.');
    }
  };

  const handleAddItem = async (checklistIdx: number, text: string, complexity: import('../../../services/japdailyApi').ItemComplexity = 'MEDIUM') => {
    const cl = checklists[checklistIdx];
    if (!cl) return;
    try {
      const item = await japdailyApi.addChecklistItem(cl.id, text, complexity);
      setChecklists(prev => prev.map((c, ci) => ci !== checklistIdx ? c : { ...c, items: [...c.items, item] }));
    } catch { toast.error('Erro ao adicionar item.'); }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    try {
      const comment = await japdailyApi.addOrganizerComment(card.id, newComment.trim());
      setComments(prev => [comment, ...prev]);
      setNewComment('');
    } catch { toast.error('Erro ao adicionar comentário.'); }
  };

  const handleAddAttachment = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        if (!ev.target?.result) return;
        try {
          const att = await japdailyApi.addOrganizerAttachment(card.id, file.name, ev.target.result as string, file.size);
          setAttachments(prev => [att, ...prev]);
        } catch { toast.error('Erro ao anexar arquivo.'); }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteAttachment = async (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
    try { await japdailyApi.deleteOrganizerAttachment(id); } catch { toast.error('Erro ao excluir anexo.'); }
  };

  const handleCreateDelegation = async () => {
    if (!delBoardId || !delListId || !delAssigneeId) {
      toast.error('Selecione quadro, lista e responsável.');
      return;
    }
    setDelLoading(true);
    try {
      await japdailyApi.delegateCard(card.id, {
        targetBoardId: delBoardId,
        targetListId: delListId,
        assigneeUserId: delAssigneeId,
        dueDate: delDue ? new Date(delDue + 'T12:00:00').toISOString() : null,
      });
      toast.success('Delegação criada: card espelho adicionado ao outro quadro.');
      onDelegated?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao delegar.');
    } finally {
      setDelLoading(false);
    }
  };

  const sectionTitle = 'text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1.5';
  const inputBase = 'rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300';

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 px-3 pb-8 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm sm:px-4 sm:pb-10 sm:pt-[5vh]"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="relative my-2 w-full max-w-2xl shrink-0 rounded-2xl border border-zinc-200 bg-white shadow-2xl sm:my-0 max-h-[min(92vh,900px)] overflow-y-auto"
        onClick={e => e.stopPropagation()}
        style={{ backgroundColor: cardColor ? toCardPastel(cardColor) : undefined }}
      >
        {/* Color bar */}
        <div className="h-2 rounded-t-2xl" style={{ backgroundColor: toPastel(cardColor || '#d1d5db') }} />

        {/* Cover image */}
        {coverImage && (
          <div className="relative h-40 overflow-hidden">
            <img src={coverImage} alt="Capa" className="w-full h-full object-cover" />
            {!isMirror && (
              <button onClick={() => setCoverImage('')} className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/40 text-white hover:bg-black/60 transition-colors"><X className="h-4 w-4" /></button>
            )}
          </div>
        )}

        <div className="p-6 space-y-5">
          {/* Title */}
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                {!isMirror && (
                  <button onClick={() => setCompleted(!completed)}
                    className={clsx('h-6 w-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors',
                      completed ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-300 hover:border-emerald-400')}>
                    {completed && <CheckCircle2 className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
                  </button>
                )}
                {isMirror ? (
                  <h2 className={clsx('w-full text-lg font-bold text-zinc-900', completed && 'line-through opacity-60')}>{title}</h2>
                ) : (
                  <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                    className={clsx('w-full text-lg font-bold text-zinc-900 bg-transparent border-none outline-none placeholder:text-zinc-400 focus:ring-0', completed && 'line-through opacity-60')} placeholder="Título do card..." />
                )}
              </div>
            </div>
            <div className="flex items-start gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCardExtrasOpen(o => !o)}
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-colors',
                  cardExtrasOpen
                    ? 'border-zinc-400 bg-zinc-100 text-zinc-900'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50',
                )}
                title="Prazo, responsável, anexos e comentários (opcional)"
              >
                <Settings2 className="h-4 w-4" />
                <span className="hidden sm:inline">Extras</span>
                {cardExtrasOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors"><X className="h-5 w-5 text-zinc-400" /></button>
            </div>
          </div>
          {!cardExtrasOpen && hasExtrasSummary && (
            <p className="text-[10px] text-zinc-400 -mt-2">
              Há prazo, responsável, anexos ou comentários — abra <span className="font-medium text-zinc-500">Extras</span> para ver ou editar.
            </p>
          )}

          {/* Labels */}
          {card.labels?.length > 0 && (
            <div>
              <h4 className={sectionTitle}><Tag className="h-3.5 w-3.5" /> Labels</h4>
              <div className="flex flex-wrap gap-1.5">
                {card.labels.map(cl => (
                  <span key={cl.label.id} className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold text-white" style={{ backgroundColor: cl.label.color }}>{cl.label.name}</span>
                ))}
              </div>
            </div>
          )}

          {cardDelegationAsSource && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-[13px] text-emerald-900">
              <p className="font-bold flex items-center gap-2">
                <GitBranch className="h-4 w-4" />
                Delegado para {cardDelegationAsSource.targetBoard.name}
              </p>
              <p className="text-xs mt-1 text-emerald-800">
                Responsável no outro quadro: {cardDelegationAsSource.assignee.name}
                {cardDelegationAsSource.mirrorCard?.completed ? ' · Concluído' : ' · Pendente'}
              </p>
            </div>
          )}

          {isMirror && mirrorDel && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-[13px] text-amber-950 space-y-3">
              <p className="font-bold flex items-center gap-2">
                <GitBranch className="h-4 w-4" />
                Card espelho de delegação
              </p>
              <p className="text-xs text-amber-900">
                Solicitado por <span className="font-semibold">{mirrorDel.assignedBy.name}</span> ({mirrorDel.assignedBy.email}) · Quadro de origem:{' '}
                {mirrorDel.sourceCard?.list?.board?.name ?? '—'}
              </p>
              <p className="text-[11px] text-amber-800">
                Você pode concluir, comentar, solicitar prorrogação de prazo e anexar arquivos. Não é possível editar título, descrição ou excluir este card.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={mirrorActionLoading || completed}
                  onClick={() => void handleMirrorComplete()}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {mirrorActionLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                  Concluir delegação
                </button>
                <button
                  type="button"
                  disabled={mirrorActionLoading || completed}
                  onClick={() => setMirrorExtOpen(!mirrorExtOpen)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                >
                  Solicitar alteração de prazo
                </button>
              </div>
              {mirrorExtOpen && (
                <div className="pt-2 border-t border-amber-200/80 space-y-2">
                  <input
                    type="datetime-local"
                    value={mirrorExtDate}
                    onChange={e => setMirrorExtDate(e.target.value)}
                    className="w-full rounded-lg border border-amber-200 bg-white px-2 py-1.5 text-xs"
                  />
                  <textarea
                    value={mirrorExtNote}
                    onChange={e => setMirrorExtNote(e.target.value)}
                    placeholder="Motivo (opcional)"
                    rows={2}
                    className="w-full rounded-lg border border-amber-200 bg-white px-2 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void handleMirrorRequestExt()}
                    disabled={mirrorActionLoading}
                    className="text-xs font-semibold text-amber-900 underline"
                  >
                    Enviar solicitação
                  </button>
                </div>
              )}
            </div>
          )}

          {canDelegate && !cardDelegationAsSource && !isMirror && (
            <div className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
              <h4 className={sectionTitle}><GitBranch className="h-3.5 w-3.5" /> Delegar a outro quadro</h4>
              <p className="text-xs text-zinc-600">
                Cria um card espelho no quadro escolhido (ex.: Financeiro) com prazo e responsável. Quem recebe conclui por lá; este card também é marcado como feito.
              </p>
              <select
                value={delBoardId}
                onChange={e => {
                  setDelBoardId(e.target.value);
                }}
                className={clsx(inputBase, 'w-full')}
              >
                <option value="">Quadro de destino…</option>
                {(allBoards ?? []).filter(b => b.id !== boardId).map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              {delBoardId && !delBoardDetail && (
                <p className="text-xs text-zinc-500">Carregando listas do quadro…</p>
              )}
              {delBoardDetail && delBoardDetail.id === delBoardId && (
                <>
                  {delBoardDetail.lists.length === 0 ? (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                      Este quadro ainda não tem listas. Abra o quadro de destino e crie uma lista na coluna do Kanban; depois volte aqui.
                    </p>
                  ) : (
                    <>
                      <select value={delListId} onChange={e => setDelListId(e.target.value)} className={clsx(inputBase, 'w-full')}>
                        <option value="">Lista no quadro de destino…</option>
                        {delBoardDetail.lists.map(l => (
                          <option key={l.id} value={l.id}>{l.name}</option>
                        ))}
                      </select>
                      <select value={delAssigneeId} onChange={e => setDelAssigneeId(e.target.value)} className={clsx(inputBase, 'w-full')}>
                        <option value="">Responsável (membro do quadro de destino)…</option>
                        {delBoardDetail.members?.map(m => (
                          <option key={m.userId} value={m.userId}>{m.user.name}</option>
                        ))}
                      </select>
                      <div>
                        <label className="text-[10px] text-zinc-600 font-semibold block mb-1">Prazo (opcional)</label>
                        <input type="date" value={delDue} onChange={e => setDelDue(e.target.value)} className={clsx(inputBase, 'w-full')} />
                      </div>
                      <button
                        type="button"
                        disabled={delLoading || !delListId || !delAssigneeId}
                        onClick={() => void handleCreateDelegation()}
                        className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {delLoading ? 'Criando…' : 'Criar delegação'}
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {/* Cover image */}
          {isMirror ? (
            coverImage ? (
              <div>
                <h4 className={sectionTitle}><ImageIcon className="h-3.5 w-3.5" /> Foto de capa</h4>
                <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                  <img src={coverImage} alt="Capa" className="w-full h-32 object-cover" />
                </div>
              </div>
            ) : null
          ) : (
            <div>
              <h4 className={sectionTitle}><ImageIcon className="h-3.5 w-3.5" /> Foto de capa</h4>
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
          )}

          {/* Card color */}
          {!isMirror && (
            <div>
              <h4 className={sectionTitle}><Palette className="h-3.5 w-3.5" /> Cor do card</h4>
              <div className="flex gap-2.5 flex-wrap">
                <button onClick={() => setCardColor('')} className={clsx('h-8 w-8 rounded-full transition-all flex items-center justify-center', !cardColor ? 'scale-110 ring-2 ring-offset-2 ring-zinc-500' : 'hover:scale-110')} style={{ backgroundColor: '#ffffff', border: '2.5px solid #d4d4d8' }}>
                  <X className="h-3 w-3 text-zinc-400" />
                </button>
                {CARD_COLORS.map(c => (
                  <button key={c} onClick={() => setCardColor(c)} className={clsx('h-8 w-8 rounded-full transition-all', cardColor === c ? 'scale-110 ring-2 ring-offset-2 ring-zinc-500' : 'hover:scale-110')} style={{ backgroundColor: c, border: `2.5px solid ${toPastel(c)}` }} />
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <h4 className={sectionTitle}><Edit3 className="h-3.5 w-3.5" /> Descrição</h4>
            <textarea value={description} readOnly={isMirror} onChange={e => setDescription(e.target.value)} placeholder="Adicione uma descrição detalhada..."
              className={clsx(inputBase, 'w-full min-h-[80px] resize-y placeholder:text-zinc-400', isMirror && 'bg-zinc-50 cursor-not-allowed')} />
          </div>

          {/* Checklists */}
          {!isMirror && (
            <div>
              <h4 className={sectionTitle}>
                <ListChecks className="h-3.5 w-3.5" /> Checklists
                {totalCheckItems > 0 && <span className="text-[10px] text-zinc-500 font-normal ml-1">({checkedItems}/{totalCheckItems})</span>}
                {cardFullLoading && <Loader2 className="h-3 w-3 animate-spin text-zinc-400 ml-1" />}
              </h4>
              {checklists.map((cl, clIdx) => (
                <OrgChecklistSection
                  key={cl.id}
                  checklist={cl}
                  boardMembers={boardMembers}
                  onToggle={ii => handleToggleItem(clIdx, ii)}
                  onAddItem={(text, complexity) => handleAddItem(clIdx, text, complexity)}
                  onUpdateItem={async (itemId, body) => { try { const updated = await japdailyApi.updateChecklistItem(itemId, body);
                    setChecklists(prev => prev.map(c => ({ ...c, items: c.items.map(it => it.id === updated.id ? updated : it) }))); } catch { toast.error('Erro ao atualizar item.'); } }}
                  onDelete={() => handleDeleteChecklist(cl.id)}
                  onDeleteItem={async (itemId: string) => {
                    try {
                      await japdailyApi.deleteChecklistItem(itemId);
                      setChecklists(prev => prev.map(c => ({ ...c, items: c.items.filter(it => it.id !== itemId) })));
                      toast.success('Item excluído.');
                    } catch { toast.error('Erro ao excluir item.'); }
                  }}
                  onAssignItem={handleAssignChecklistItem}
                  onAddItemComment={handleAddChecklistItemComment}
                  onDeleteItemComment={handleDeleteChecklistItemComment}
                  onAddItemAttachment={handleAddChecklistItemAttachment}
                  onDeleteItemAttachment={handleDeleteChecklistItemAttachment}
                  isManager={isManager}
                />
              ))}
              <div className="space-y-1">
                <input
                  type="text"
                  value={newChecklistTitle}
                  onChange={e => setNewChecklistTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !creatingChecklist) {
                      e.preventDefault();
                      void handleAddChecklist();
                    }
                  }}
                  disabled={creatingChecklist}
                  placeholder="Nome do checklist..."
                  className={clsx(inputBase, 'w-full placeholder:text-zinc-400', creatingChecklist && 'opacity-50')}
                />
                <p className="text-[10px] text-zinc-400">{creatingChecklist ? 'Criando…' : 'Enter para criar o checklist'}</p>
              </div>
            </div>
          )}

          {cardExtrasOpen && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 space-y-5">
              <p className="text-[11px] font-semibold text-zinc-600">Tudo opcional — preencha só o que precisar.</p>

              <div>
                <h4 className={sectionTitle}><CalendarClock className="h-3.5 w-3.5" /> Prazo</h4>
                <div className="flex items-center gap-3 flex-wrap">
                  <div>
                    <label className="text-[10px] text-zinc-600 font-semibold block mb-1">Início</label>
                    <input type="date" readOnly={isMirror} value={startDate} onChange={e => setStartDate(e.target.value)} className={clsx(inputBase, isMirror && 'bg-zinc-50 cursor-not-allowed')} />
                  </div>
                  <span className="text-zinc-300 mt-4">→</span>
                  <div>
                    <label className="text-[10px] text-zinc-600 font-semibold block mb-1">Entrega / fim</label>
                    <input type="date" readOnly={isMirror} value={dueDate} onChange={e => setDueDate(e.target.value)}
                      className={clsx(inputBase, isOverdue ? 'border-red-300 text-red-700 focus:ring-red-200' : '', isMirror && 'bg-zinc-50 cursor-not-allowed')} />
                  </div>
                  {isOverdue && <span className="text-[11px] font-semibold text-red-600 mt-4">Vencido!</span>}
                </div>
              </div>

              <div>
                <h4 className={sectionTitle}><Users className="h-3.5 w-3.5" /> Responsável</h4>
                {isMirror ? (
                  <p className="text-[13px] text-zinc-800">
                    {card.assignedTo?.name ?? '—'}
                    {card.assignedTo?.email && <span className="text-zinc-500 text-xs block mt-0.5">{card.assignedTo.email}</span>}
                  </p>
                ) : (
                  <select value={assignedToId} onChange={e => setAssignedToId(e.target.value)} className={clsx(inputBase, 'w-full')}>
                    <option value="">Nenhum</option>
                    {boardMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                )}
              </div>

              <div>
                <h4 className={sectionTitle}><Paperclip className="h-3.5 w-3.5" /> Anexos ({attachments.length})</h4>
                {attachments.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {attachments.map(att => {
                      const isImage = att.fileUrl.startsWith('data:image');
                      return (
                        <div key={att.id} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-2.5 shadow-sm group">
                          {isImage ? (
                            <img src={att.fileUrl} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" />
                          ) : (
                            <div className="h-10 w-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><Paperclip className="h-4 w-4 text-zinc-400" /></div>
                          )}
                          <div className="flex-1 min-w-0">
                            <span className="text-[13px] text-zinc-700 block truncate">{att.fileName}</span>
                            {att.fileSize && <span className="text-[10px] text-zinc-400">{(att.fileSize / 1024).toFixed(0)} KB</span>}
                          </div>
                          <button onClick={() => handleDeleteAttachment(att.id)} className="p-1 rounded-lg text-zinc-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      );
                    })}
                  </div>
                )}
                <label className="flex items-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 bg-white px-4 py-3 text-[13px] text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 transition-colors w-full justify-center cursor-pointer">
                  <Paperclip className="h-4 w-4" /> Clique para anexar arquivo
                  <input type="file" multiple className="hidden" onChange={e => handleAddAttachment(e.target.files)} />
                </label>
              </div>

              <div>
                <h4 className={sectionTitle}><MessageSquare className="h-3.5 w-3.5" /> Comentários ({comments.length})</h4>
                <div className="space-y-2 mb-3">
                  {comments.map(c => (
                    <div key={c.id} className="rounded-xl bg-white border border-zinc-200 p-3 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-bold text-white">{(c.user?.name ?? '?').charAt(0).toUpperCase()}</span>
                        <span className="text-[11px] font-bold text-zinc-700">{c.user?.name ?? '—'}</span>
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
                        void handleAddComment();
                      }
                    }}
                    placeholder="Escreva um comentário..."
                    className={clsx(inputBase, 'w-full placeholder:text-zinc-400')}
                  />
                  <p className="text-[10px] text-zinc-400">Enter para enviar</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={clsx('flex items-center border-t border-zinc-200 px-6 py-4', isMirror ? 'justify-end' : 'justify-between')}>
          {!isMirror && (
            <button onClick={async () => { await onDelete(card.id); onClose(); }} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold text-red-600 hover:bg-red-50 transition-colors"><Trash2 className="h-3.5 w-3.5" /> Excluir card</button>
          )}
          {!isMirror ? (
            <button onClick={handleSave} disabled={saving} className="rounded-xl bg-zinc-900 px-5 py-2.5 text-[13px] font-bold text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/20 disabled:opacity-50 transition-all">
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          ) : (
            <button type="button" onClick={onClose} className="rounded-xl bg-zinc-900 px-5 py-2.5 text-[13px] font-bold text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/20 transition-all">
              Fechar
            </button>
          )}
        </div>
      </div>
    </div>
  );
  return createPortal(modal, document.body);
}

const COMPLEXITY_CFG: Record<ItemComplexity, { label: string; color: string; bg: string; border: string }> = {
  LOW: { label: 'Baixa', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  MEDIUM: { label: 'Média', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  HIGH: { label: 'Alta', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
};

function OrgChecklistSection({
  checklist,
  boardMembers,
  onToggle,
  onAddItem,
  onUpdateItem,
  onDelete,
  onDeleteItem,
  onAssignItem,
  onAddItemComment,
  onDeleteItemComment,
  onAddItemAttachment,
  onDeleteItemAttachment,
  isManager,
}: {
  checklist: OrgChecklistData;
  boardMembers: { id: string; name: string }[];
  onToggle: (idx: number) => void;
  onAddItem: (text: string, complexity: ItemComplexity) => void | Promise<void>;
  onUpdateItem: (itemId: string, body: Record<string, unknown>) => Promise<void>;
  onDelete: () => void;
  onDeleteItem: (itemId: string) => Promise<void>;
  onAssignItem: (itemId: string, assigneeUserId: string | null) => Promise<void>;
  onAddItemComment: (itemId: string, text: string) => Promise<void>;
  onDeleteItemComment: (commentId: string, itemId: string) => Promise<void>;
  onAddItemAttachment: (itemId: string, files: FileList | null) => Promise<void>;
  onDeleteItemAttachment: (attachmentId: string, itemId: string) => Promise<void>;
  isManager?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [itemSubmitting, setItemSubmitting] = useState(false);
  const itemSubmitLockRef = useRef(false);
  const [newComplexity, setNewComplexity] = useState<ItemComplexity>('MEDIUM');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const me = getUser()?.id;
  const done = checklist.items.filter(i => i.checked).length;
  const total = checklist.items.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const submitNewItem = async () => {
    const t = text.trim();
    if (!t || itemSubmitting || itemSubmitLockRef.current) return;
    itemSubmitLockRef.current = true;
    setItemSubmitting(true);
    try {
      await Promise.resolve(onAddItem(t, newComplexity));
      setText('');
      setNewComplexity('MEDIUM');
    } finally {
      itemSubmitLockRef.current = false;
      setItemSubmitting(false);
    }
  };

  return (
    <div className="mb-3 rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-100">
        <CheckCircle2 className="h-3.5 w-3.5 text-zinc-400" />
        <span className="text-[13px] font-bold text-zinc-800 flex-1">{checklist.title}</span>
        <span className="text-[10px] text-zinc-400 tabular-nums">{done}/{total}</span>
        <button onClick={onDelete} className="p-1 rounded hover:bg-red-50 text-zinc-400 hover:text-red-500 transition-colors"><Trash2 className="h-3 w-3" /></button>
      </div>
      {total > 0 && (
        <div className="h-1 bg-zinc-100"><div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${pct}%` }} /></div>
      )}
      <div className="px-4 py-2 space-y-1">
        {checklist.items.map((item, idx) => {
          const overdue = item.dueDate && !item.checked && new Date(item.dueDate) < new Date();
          const assigneeId = item.assignment?.assigneeUserId ?? '';
          const comments = item.comments ?? [];
          const attachments = item.attachments ?? [];
          const expanded = expandedId === item.id;
          const cplx = COMPLEXITY_CFG[item.complexity] ?? COMPLEXITY_CFG.MEDIUM;
          return (
            <div key={item.id} className={clsx('rounded-lg border border-transparent', overdue && 'bg-red-50/80', expanded && 'border-zinc-200 bg-zinc-50/80')}>
              <div className={clsx('flex items-start gap-2 group py-1.5 px-1 -mx-1 transition-colors', overdue && !expanded && 'bg-red-50')}>
                <button type="button" onClick={() => onToggle(idx)} className="shrink-0 mt-0.5">
                  {item.checked ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <div className="h-4 w-4 rounded border-2 border-zinc-300 hover:border-zinc-400 transition-colors" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={clsx('text-[13px]', item.checked ? 'line-through text-zinc-400' : 'text-zinc-700')}>{item.text}</span>
                    <span className={clsx('text-[9px] font-bold px-1.5 py-0.5 rounded-full border', cplx.bg, cplx.color, cplx.border)}>{cplx.label}</span>
                  </div>
                  {item.dueDate && (
                    <span className={clsx('text-[10px] font-semibold flex items-center gap-0.5 mt-0.5', overdue ? 'text-red-600' : item.checked ? 'text-emerald-600' : 'text-zinc-500')}>
                      <Clock className="h-2.5 w-2.5" />
                      {overdue ? 'Atrasada · ' : ''}{new Date(item.dueDate).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                  {item.assignment?.assignee && (
                    <p className="text-[10px] text-indigo-700 font-medium mt-1 truncate">Atribuído: {item.assignment.assignee.name}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : item.id)}
                  className="shrink-0 p-1 rounded-md text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700"
                  title="Configurações do item"
                >
                  {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              </div>
              {expanded && (
                <div className="pl-7 pr-1 pb-3 space-y-3 border-t border-zinc-100/80 mt-1 pt-2">
                  {isManager && (
                    <div>
                      <h5 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide mb-1 flex items-center gap-1">
                        <Tag className="h-3 w-3" /> Prioridade
                      </h5>
                      <div className="flex gap-1.5">
                        {(['LOW', 'MEDIUM', 'HIGH'] as ItemComplexity[]).map(c => {
                          const cfg = COMPLEXITY_CFG[c];
                          const active = item.complexity === c;
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => { if (!active) void onUpdateItem(item.id, { complexity: c }); }}
                              className={clsx('px-2 py-1 rounded-md text-[10px] font-bold border transition-colors', active ? `${cfg.bg} ${cfg.color} ${cfg.border}` : 'bg-white text-zinc-400 border-zinc-200 hover:border-zinc-300')}
                            >
                              {cfg.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div>
                    <h5 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                      <UserCheck className="h-3 w-3" /> Atribuir (opcional)
                    </h5>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={assigneeId}
                        onChange={e => {
                          const v = e.target.value;
                          void onAssignItem(item.id, v === '' ? null : v);
                        }}
                        className="max-w-[220px] rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-[11px] text-zinc-800"
                      >
                        <option value="">— Ninguém —</option>
                        {boardMembers.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <h5 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide mb-1 flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" /> Comentários ({comments.length})
                    </h5>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {comments.map(c => (
                        <div key={c.id} className="rounded-lg bg-white border border-zinc-100 px-2 py-1.5 text-[11px]">
                          <div className="flex justify-between gap-2">
                            <span className="font-semibold text-zinc-700">{c.user?.name ?? '—'}</span>
                            {c.userId === me && (
                              <button type="button" onClick={() => void onDeleteItemComment(c.id, item.id)} className="text-zinc-400 hover:text-red-500">
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                          <p className="text-zinc-600 mt-0.5">{c.text}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <input
                        type="text"
                        value={commentDraft[item.id] ?? ''}
                        onChange={e => setCommentDraft(prev => ({ ...prev, [item.id]: e.target.value }))}
                        onKeyDown={e => {
                          if (e.key !== 'Enter') return;
                          e.preventDefault();
                          const t = e.currentTarget.value.trim();
                          if (!t) return;
                          void onAddItemComment(item.id, t).then(() => setCommentDraft(prev => ({ ...prev, [item.id]: '' })));
                        }}
                        placeholder="Comentário neste item..."
                        className="w-full rounded-md border border-zinc-200 px-2 py-1 text-[11px]"
                      />
                      <p className="text-[10px] text-zinc-400">Enter para enviar</p>
                    </div>
                  </div>
                  <div>
                    <h5 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide mb-1 flex items-center gap-1">
                      <Paperclip className="h-3 w-3" /> Anexos ({attachments.length})
                    </h5>
                    {attachments.length > 0 && (
                      <ul className="space-y-1 mb-1.5">
                        {attachments.map(a => (
                          <li key={a.id} className="flex items-center justify-between gap-2 text-[11px] text-zinc-700">
                            <a href={a.fileUrl} download={a.fileName} className="truncate text-indigo-600 hover:underline" target="_blank" rel="noreferrer">
                              {a.fileName}
                            </a>
                            {a.uploadedById === me && (
                              <button type="button" onClick={() => void onDeleteItemAttachment(a.id, item.id)} className="text-zinc-400 hover:text-red-500 shrink-0">
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    <label className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-zinc-300 px-2 py-1 text-[10px] text-zinc-500 cursor-pointer hover:border-zinc-400">
                      <Paperclip className="h-3 w-3" /> Anexar ao item
                      <input type="file" className="hidden" onChange={e => void onAddItemAttachment(item.id, e.target.files)} />
                    </label>
                  </div>
                  <div className="border-t border-zinc-100 pt-2 mt-1">
                    <button
                      type="button"
                      onClick={() => { if (window.confirm('Excluir este item?')) void onDeleteItem(item.id); }}
                      className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" /> Excluir item
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {adding ? (
          <div className="mt-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !itemSubmitting) { e.preventDefault(); void submitNewItem(); }
                  if (e.key === 'Escape' && !itemSubmitting) { setAdding(false); setText(''); }
                }}
                disabled={itemSubmitting}
                placeholder="Novo item..."
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-[13px] outline-none focus:ring-2 focus:ring-zinc-300 disabled:opacity-50"
                autoFocus
              />
              <button type="button" onClick={() => { if (!itemSubmitting) { setAdding(false); setText(''); } }} className="shrink-0 text-[11px] text-zinc-500 hover:text-zinc-700" title="Cancelar">
                ✕
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-500 font-medium">Prioridade:</span>
              {(['LOW', 'MEDIUM', 'HIGH'] as ItemComplexity[]).map(c => {
                const cfg = COMPLEXITY_CFG[c];
                const active = newComplexity === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewComplexity(c)}
                    className={clsx('px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors', active ? `${cfg.bg} ${cfg.color} ${cfg.border}` : 'bg-white text-zinc-400 border-zinc-200 hover:border-zinc-300')}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-zinc-400">{itemSubmitting ? 'Salvando…' : 'Enter para adicionar'}</p>
          </div>
        ) : (
          <button type="button" onClick={() => { setAdding(true); setText(''); }} className="flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-zinc-600 py-1 transition-colors"><Plus className="h-3 w-3" /> Adicionar item</button>
        )}
      </div>
    </div>
  );
}

// ─── Add Member Modal ────────────────────────────────────────────────────────

function AddMemberModal({ currentMemberIds, onClose, onAdd }: {
  currentMemberIds: string[];
  onClose: () => void;
  onAdd: (userIds: string[]) => Promise<void>;
}) {
  const { users: allUsers } = useUsers();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const filtered = allUsers.filter(u =>
    !currentMemberIds.includes(u.id) &&
    (u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAdd = async () => {
    if (!selected.length) return;
    setSaving(true);
    try { await onAdd(selected); onClose(); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-zinc-800">Adicionar Membros</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600"><X className="h-5 w-5" /></button>
        </div>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome ou email..."
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm mb-3 outline-none focus:ring-2 focus:ring-zinc-300/70" />
        <div className="max-h-60 overflow-y-auto space-y-1">
          {filtered.map(u => (
            <label key={u.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 cursor-pointer">
              <input type="checkbox" checked={selected.includes(u.id)} onChange={() => setSelected(prev => prev.includes(u.id) ? prev.filter(i => i !== u.id) : [...prev, u.id])}
                className="h-4 w-4 rounded border-zinc-300 accent-zinc-900" />
              <div>
                <p className="text-sm font-medium text-zinc-700">{u.name}</p>
                <p className="text-xs text-zinc-400">{u.email}</p>
              </div>
            </label>
          ))}
          {filtered.length === 0 && <p className="text-xs text-zinc-400 text-center py-4">Nenhum usuário encontrado.</p>}
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-100 rounded-lg">Cancelar</button>
          <button onClick={handleAdd} disabled={saving || !selected.length} className="px-4 py-2 text-sm font-bold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg disabled:opacity-50">
            {saving ? 'Adicionando...' : `Adicionar (${selected.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Productivity Config Tab ──────────────────────────────────────────────────

const UNIT_LABELS: Record<string, string> = { minutes: 'Minutos', hours: 'Horas', days: 'Dias', weeks: 'Semanas', months: 'Meses' };
const UNIT_OPTIONS = Object.entries(UNIT_LABELS);

function ProductivityConfigTab({ boardId }: { boardId: string }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    lowUnit: 'hours', lowValue: 1,
    mediumUnit: 'hours', mediumValue: 4,
    highUnit: 'days', highValue: 2,
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    japdailyApi.getProductivityConfig(boardId).then(cfg => {
      if (cancelled) return;
      setForm({ lowUnit: cfg.lowUnit, lowValue: cfg.lowValue, mediumUnit: cfg.mediumUnit, mediumValue: cfg.mediumValue, highUnit: cfg.highUnit, highValue: cfg.highValue });
    }).catch(() => {}).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [boardId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await japdailyApi.upsertProductivityConfig(boardId, form);
      toast.success('Tempos de produtividade salvos!');
    } catch { toast.error('Erro ao salvar configuração.'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className={clsx(DesignTokens.modal.body, 'flex items-center justify-center py-10')}><Loader2 className="h-5 w-5 animate-spin text-zinc-400" /></div>;

  const blocks: { key: 'low' | 'medium' | 'high'; label: string; color: string }[] = [
    { key: 'low', label: 'Baixa complexidade', color: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
    { key: 'medium', label: 'Média complexidade', color: 'bg-amber-50 border-amber-200 text-amber-800' },
    { key: 'high', label: 'Alta complexidade', color: 'bg-red-50 border-red-200 text-red-800' },
  ];

  return (
    <div className={clsx(DesignTokens.modal.body, 'space-y-4')}>
      <p className="text-sm text-zinc-600">
        Defina quanto tempo os colaboradores devem levar para concluir tarefas de cada nível de complexidade neste quadro.
      </p>
      {blocks.map(({ key, label, color }) => {
        const unitKey = `${key}Unit` as 'lowUnit' | 'mediumUnit' | 'highUnit';
        const valKey = `${key}Value` as 'lowValue' | 'mediumValue' | 'highValue';
        return (
          <div key={key} className={clsx('rounded-xl border p-4', color)}>
            <p className="text-sm font-bold mb-3">{label}</p>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1}
                value={form[valKey]}
                onChange={e => setForm(f => ({ ...f, [valKey]: Math.max(1, parseInt(e.target.value) || 1) }))}
                className="h-10 w-24 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-800 outline-none focus:ring-2 focus:ring-zinc-300"
              />
              <select
                value={form[unitKey]}
                onChange={e => setForm(f => ({ ...f, [unitKey]: e.target.value }))}
                className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-700 outline-none focus:ring-2 focus:ring-zinc-300"
              >
                {UNIT_OPTIONS.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
              </select>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className={clsx('w-full rounded-xl py-3 text-sm font-bold transition', saving ? 'bg-zinc-300 text-zinc-500 cursor-not-allowed' : 'bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm')}
      >
        {saving ? 'Salvando...' : 'Salvar tempos'}
      </button>
    </div>
  );
}

function ProductivityMetricsTab({ boardId }: { boardId: string }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ expectedMinutes: Record<string, number>; metrics: { userId: string; name: string; total: number; onTime: number; late: number; productivityPct: number; avgRatio: number }[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    japdailyApi.getProductivityMetrics(boardId)
      .then(d => { if (!cancelled) setData(d); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [boardId]);

  if (loading) return <div className={clsx(DesignTokens.modal.body, 'flex items-center justify-center py-10')}><Loader2 className="h-5 w-5 animate-spin text-zinc-400" /></div>;
  if (!data || data.metrics.length === 0) return <div className={clsx(DesignTokens.modal.body, 'text-center py-10 text-sm text-zinc-500')}>Nenhuma tarefa concluída com rastreamento de tempo ainda.</div>;

  const sorted = [...data.metrics].sort((a, b) => b.productivityPct - a.productivityPct);

  return (
    <div className={clsx(DesignTokens.modal.body, 'space-y-3')}>
      <p className="text-xs text-zinc-500">Baseado nos tempos-alvo definidos e na conclusão real dos itens de checklist atribuídos.</p>
      {sorted.map(m => {
        const pct = m.productivityPct;
        const color = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500';
        const textColor = pct >= 80 ? 'text-emerald-700' : pct >= 50 ? 'text-amber-700' : 'text-red-700';
        return (
          <div key={m.userId} className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-bold text-zinc-800 truncate">{m.name}</span>
              <span className={clsx('text-sm font-bold tabular-nums', textColor)}>{pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-100 overflow-hidden mb-2">
              <div className={clsx('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
            </div>
            <div className="flex gap-3 text-[10px] text-zinc-500">
              <span>{m.total} concluída{m.total !== 1 ? 's' : ''}</span>
              <span className="text-emerald-600">{m.onTime} no prazo</span>
              {m.late > 0 && <span className="text-red-600">{m.late} atrasada{m.late !== 1 ? 's' : ''}</span>}
              <span>Razão média: {m.avgRatio}x</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Board Detail (Kanban) ───────────────────────────────────────────────────

function BoardDetail({ boardId, onBack }: { boardId: string; onBack: () => void }) {
  const { setHeader, setHideFooter, setHideTopbar } = useJapDailyHeader();
  const { data: board, loading, error: boardLoadError, reload, setData: setBoard } = useOrganizerBoardDetail(boardId);
  const { data: boardIncomingDel, reload: reloadBoardDel } = useBoardDelegationsIncoming(boardId);
  const [selectedCard, setSelectedCard] = useState<OrgCardData | null>(null);
  const [addingCardToList, setAddingCardToList] = useState<string | null>(null);
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState('#6366f1');
  const [savingNewList, setSavingNewList] = useState(false);
  const savingNewListLockRef = useRef(false);
  const [cardSubmittingListId, setCardSubmittingListId] = useState<string | null>(null);
  const cardCreateLockRef = useRef<Set<string>>(new Set());
  const duplicateCardLockRef = useRef(false);
  const [memberModal, setMemberModal] = useState(false);
  const [memberFilter, setMemberFilter] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showJoinRequests, setShowJoinRequests] = useState(false);
  const [showBoardSettings, setShowBoardSettings] = useState(false);
  const [boardSettingsTab, setBoardSettingsTab] = useState<'members' | 'appearance' | 'productivity' | 'metrics'>('members');
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [boardSearch, setBoardSearch] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showMembersView, setShowMembersView] = useState(false);
  const [selectedMemberProfile, setSelectedMemberProfile] = useState<TeamMemberProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  const currentUser = getUser();
  const userIsAdmin = currentUser?.role === 'admin';
  const userBoardRole = board?.members?.find(m => m.userId === currentUser?.id)?.role;
  const canManageBoard = userIsAdmin || userBoardRole === 'ADMIN';
  const isMember = !!userBoardRole;

  const handleOpenMemberProfile = useCallback(async (userId: string) => {
    setLoadingProfile(userId);
    try {
      const p = await japdailyApi.getUserProfile(userId);
      const prof: TeamMemberProfile = {
        id: (p['id'] as string) ?? userId,
        name: (p['name'] as string) ?? '',
        role: (p['role'] as string) ?? '',
        avatar: ((p['name'] as string) ?? '?').charAt(0).toUpperCase(),
        score: 0, weekTrend: 0, totalTasks: 0, completed: 0, inProgress: 0, overdue: 0, blocked: 0,
        area: '', areaId: '', isManager: false,
        email: (p['email'] as string) ?? '',
        apelido: (p['apelido'] as string) ?? '',
        bio: (p['bio'] as string) ?? '',
        phone: (p['phone'] as string) ?? '',
        picture: (p['picture'] as string) ?? '',
        statusMessage: (p['statusMessage'] as string) ?? '',
        coverImage: (p['coverImage'] as string) ?? '',
        profileColor: (p['profileColor'] as string) ?? '',
        linkedinUrl: (p['linkedinUrl'] as string) ?? '',
      };
      setShowMembersView(false);
      setSelectedMemberProfile(prof);
    } catch {
      toast.error('Erro ao carregar perfil.');
    } finally {
      setLoadingProfile(null);
    }
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const allCards = useMemo(() => board?.lists?.flatMap(l => l.cards) ?? [], [board]);
  const memberOptions = useMemo(() => board?.members?.map(m => ({ id: m.userId, name: m.user?.name ?? '—' })) ?? [], [board]);

  const debouncedBoardSearch = useDebounce(boardSearch);

  const filteredLists = useMemo(() => {
    if (!board?.lists) return [];
    let lists = board.lists;
    if (memberFilter) {
      lists = lists.map(l => ({
        ...l,
        cards: (l.cards ?? []).filter(c => c.assignedToId === memberFilter || c.createdById === memberFilter),
      }));
    }
    if (debouncedBoardSearch.trim()) {
      const q = debouncedBoardSearch.toLowerCase();
      lists = lists.map(l => ({
        ...l,
        cards: (l.cards ?? []).filter(c => c.title.toLowerCase().includes(q)),
      }));
    }
    if (sortDir === 'desc') lists = [...lists].reverse();
    return lists;
  }, [board, memberFilter, debouncedBoardSearch, sortDir]);

  const [activeListId, setActiveListId] = useState<string | null>(null);
  const handleDragStart = (e: DragStartEvent) => {
    const id = String(e.active.id);
    if (id.startsWith('list-')) {
      setActiveListId(id.slice(5));
      setActiveId(null);
    } else {
      setActiveId(id);
      setActiveListId(null);
    }
  };

  /** Ignora o próprio card ativo: senão o ponteiro continua “em cima” do item arrastado e over === active, quebrando movimento entre listas. */
  const multiContainerCollision: CollisionDetection = useCallback((args) => {
    const isDraggingList = String(args.active.id).startsWith('list-');
    const notSelf = (id: string | number) => id !== args.active.id;
    if (isDraggingList) {
      const filtered = { ...args, droppableContainers: args.droppableContainers.filter(c => String(c.id).startsWith('list-')) };
      return closestCenter(filtered).filter(h => notSelf(h.id));
    }
    const cardArgs = { ...args, droppableContainers: args.droppableContainers.filter(c => !String(c.id).startsWith('list-')) };
    const pointerHits = pointerWithin(cardArgs).filter(h => notSelf(h.id));
    if (pointerHits.length > 0) return pointerHits;
    const rectHits = rectIntersection(cardArgs).filter(h => notSelf(h.id));
    if (rectHits.length > 0) return rectHits;
    const cornerHits = closestCorners(cardArgs).filter(h => notSelf(h.id));
    if (cornerHits.length > 0) return cornerHits;
    return closestCenter(cardArgs).filter(h => notSelf(h.id));
  }, []);

  const handleDragEnd = async (e: DragEndEvent) => {
    setActiveId(null);
    setActiveListId(null);
    const { active, over } = e;
    if (!over) return;

    const activeStr = String(active.id);
    const overStr = String(over.id);

    if (activeStr.startsWith('list-') && overStr.startsWith('list-')) {
      const fromId = activeStr.slice(5);
      const toId = overStr.slice(5);
      if (fromId === toId || !board) return;
      const sorted = [...board.lists].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      const oldIdx = sorted.findIndex(l => l.id === fromId);
      const newIdx = sorted.findIndex(l => l.id === toId);
      if (oldIdx < 0 || newIdx < 0) return;
      const reordered = arrayMove(sorted, oldIdx, newIdx);
      setBoard(prev => {
        if (!prev) return prev;
        return { ...prev, lists: reordered.map((l, i) => ({ ...l, position: i })) };
      });
      try {
        await Promise.all(reordered.map((l, i) => japdailyApi.updateOrganizerList(l.id, { position: i })));
      } catch { toast.error('Erro ao reordenar listas.'); softReload(); }
      return;
    }

    const cardId = active.id as string;
    const sourceList = board?.lists?.find(l => (l.cards ?? []).some(c => c.id === cardId));
    if (!sourceList) return;

    let targetListId: string | null = null;
    let targetPosition = 0;

    if (board?.lists?.some(l => l.id === over.id)) {
      targetListId = over.id as string;
      const tl = board?.lists?.find(l => l.id === over.id);
      targetPosition = tl?.cards?.length ?? 0;
    } else {
      const overCard = allCards.find(c => c.id === over.id);
      if (overCard) {
        const tl = board?.lists?.find(l => (l.cards ?? []).some(c => c.id === overCard.id));
        targetListId = tl?.id ?? null;
        const overIdx = tl?.cards?.findIndex(c => c.id === overCard.id) ?? 0;
        targetPosition = overIdx >= 0 ? overIdx : 0;
      }
    }

    if (!targetListId) return;

    if (targetListId === sourceList.id) {
      const cards = [...(sourceList.cards ?? [])];
      const oldIndex = cards.findIndex(c => c.id === cardId);
      if (oldIndex < 0) return;
      let newIndex: number;
      if (board?.lists?.some(l => l.id === over.id)) {
        newIndex = Math.max(0, cards.length - 1);
      } else {
        newIndex = cards.findIndex(c => c.id === over.id);
      }
      if (newIndex < 0 || oldIndex === newIndex) return;
      const reordered = arrayMove(cards, oldIndex, newIndex);
      const newPosition = reordered.findIndex(c => c.id === cardId);

      setBoard(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          lists: prev.lists.map(l =>
            l.id === sourceList.id ? { ...l, cards: reordered } : l,
          ),
        };
      });
      try {
        await japdailyApi.moveOrganizerCard(cardId, targetListId, newPosition);
      } catch {
        toast.error('Erro ao mover card.');
        softReload();
      }
      return;
    }

    setBoard(prev => {
      if (!prev) return prev;
      const card = prev.lists.flatMap(l => l.cards ?? []).find(c => c.id === cardId);
      if (!card) return prev;
      return {
        ...prev,
        lists: prev.lists.map(l => {
          if (l.id === sourceList.id) return { ...l, cards: (l.cards ?? []).filter(c => c.id !== cardId) };
          if (l.id === targetListId) {
            const cards = [...(l.cards ?? [])];
            cards.splice(targetPosition, 0, { ...card, listId: targetListId! });
            return { ...l, cards };
          }
          return l;
        }),
      };
    });
    try {
      await japdailyApi.moveOrganizerCard(cardId, targetListId, targetPosition);
    } catch {
      toast.error('Erro ao mover card.');
      softReload();
    }
  };

  const softReload = useCallback(() => {
    invalidateCache('org-board');
    invalidateCache(`board-del-in-${boardId}`);
    reload();
    reloadBoardDel();
  }, [reload, reloadBoardDel, boardId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const v = await getBoardWallpaper(boardId);
        if (!cancelled) setWallpaper(v);
      } catch {
        if (!cancelled) setWallpaper(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [boardId]);

  const saveWallpaper = useCallback(
    async (value: string | null) => {
      try {
        await setBoardWallpaper(boardId, value);
        setWallpaper(value);
        toast.success(value ? 'Papel de parede aplicado.' : 'Papel de parede removido.');
      } catch (e) {
        const quota =
          e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
        toast.error(
          quota
            ? 'Armazenamento cheio. Tente uma imagem menor ou limpe dados deste site.'
            : 'Não foi possível salvar o papel de parede.',
        );
      }
    },
    [boardId],
  );

  useEffect(() => {
    if (!board) {
      setHeader(null);
      return;
    }
    if (wallpaper) {
      setHeader(null);
      return () => setHeader(null);
    }
    setHeader(board.name, `JapDaily · Quadro · ${board.name}`);
    return () => setHeader(null);
  }, [board, wallpaper, setHeader]);

  useEffect(() => {
    const immersive = !!wallpaper;
    setHideFooter(immersive);
    setHideTopbar(immersive);
    return () => {
      setHideFooter(false);
      setHideTopbar(false);
    };
  }, [wallpaper, setHideFooter, setHideTopbar]);

  const handleAddCard = async (listId: string, title: string) => {
    if (cardCreateLockRef.current.has(listId)) return;
    cardCreateLockRef.current.add(listId);
    setCardSubmittingListId(listId);
    try {
      const newCard = await japdailyApi.createOrganizerCard(listId, { title });
      setBoard(prev => {
        if (!prev) return prev;
        return { ...prev, lists: prev.lists.map(l => l.id === listId ? { ...l, cards: [...(l.cards ?? []), newCard] } : l) };
      });
      setAddingCardToList(null);
    } catch { toast.error('Erro ao criar card.'); }
    finally {
      cardCreateLockRef.current.delete(listId);
      setCardSubmittingListId(prev => (prev === listId ? null : prev));
    }
  };

  const handleAddList = async () => {
    if (!newListName.trim() || !board || savingNewList || savingNewListLockRef.current) return;
    savingNewListLockRef.current = true;
    setSavingNewList(true);
    try {
      const newList = await japdailyApi.createOrganizerList(board.id, { name: newListName.trim(), color: newListColor });
      setBoard(prev => prev ? { ...prev, lists: [...prev.lists, newList] } : prev);
      setNewListName('');
      setAddingList(false);
      setTimeout(() => listEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch { toast.error('Erro ao criar lista.'); }
    finally {
      savingNewListLockRef.current = false;
      setSavingNewList(false);
    }
  };

  const handleUpdateCard = async (id: string, data: Record<string, unknown>) => {
    const updated = await japdailyApi.updateOrganizerCard(id, data);
    setBoard(prev => {
      if (!prev) return prev;
      return { ...prev, lists: prev.lists.map(l => ({ ...l, cards: (l.cards ?? []).map(c => c.id === id ? { ...c, ...updated } : c) })) };
    });
  };

  const handleDeleteCard = async (id: string) => {
    await japdailyApi.deleteOrganizerCard(id);
    setBoard(prev => {
      if (!prev) return prev;
      return { ...prev, lists: prev.lists.map(l => ({ ...l, cards: (l.cards ?? []).filter(c => c.id !== id) })) };
    });
  };

  const handleDuplicateCard = async (card: OrgCardData) => {
    if (duplicateCardLockRef.current) return;
    const listId = board?.lists?.find(l => l.cards.some(c => c.id === card.id))?.id;
    if (!listId) return;
    duplicateCardLockRef.current = true;
    try {
      const newCard = await japdailyApi.createOrganizerCard(listId, {
        title: `${card.title} (cópia)`,
        description: card.description ?? undefined,
        dueDate: card.dueDate ?? undefined,
        startDate: card.startDate ?? undefined,
        cardColor: card.cardColor ?? undefined,
      });
      setBoard(prev => {
        if (!prev) return prev;
        return { ...prev, lists: prev.lists.map(l => l.id === listId ? { ...l, cards: [...(l.cards ?? []), newCard] } : l) };
      });
      toast.success('Card duplicado!');
    } catch { toast.error('Erro ao duplicar card.'); }
    finally {
      duplicateCardLockRef.current = false;
    }
  };

  const handleAddMembers = async (userIds: string[]) => {
    if (!board) return;
    await japdailyApi.addBoardMembers(board.id, userIds);
    softReload();
    toast.success('Membros adicionados!');
  };

  const handleReviewJoinRequest = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      await japdailyApi.reviewJoinRequest(requestId, action);
      toast.success(action === 'accept' ? 'Solicitação aceita!' : 'Solicitação rejeitada.');
      softReload();
    } catch { toast.error('Erro ao processar solicitação.'); }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!board) return;
    if (!window.confirm('Remover este membro do quadro?')) return;
    try {
      await japdailyApi.removeBoardMember(board.id, userId);
      toast.success('Membro removido.');
      softReload();
    } catch { toast.error('Erro ao remover membro.'); }
  };

  const handleChangeMemberRole = async (userId: string, newRole: 'ADMIN' | 'MEMBER') => {
    if (!board) return;
    try {
      await japdailyApi.updateMemberRole(board.id, userId, newRole);
      toast.success(`Permissão alterada para ${newRole === 'ADMIN' ? 'Administrador' : 'Membro'}.`);
      softReload();
    } catch { toast.error('Erro ao alterar permissão.'); }
  };

  const handleRequestJoin = async () => {
    if (!board) return;
    try {
      await japdailyApi.requestBoardJoin(board.id);
      toast.success('Solicitação enviada!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao enviar solicitação.');
    }
  };

  const handleDeleteList = async (listId: string) => {
    if (!window.confirm('Excluir esta lista e todos os cards?')) return;
    try {
      await japdailyApi.deleteOrganizerList(listId);
      setBoard(prev => {
        if (!prev) return prev;
        return { ...prev, lists: prev.lists.filter(l => l.id !== listId) };
      });
      toast.success('Lista excluída.');
    } catch { toast.error('Erro ao excluir lista.'); }
  };

  const handleRenameList = async (listId: string, name: string) => {
    try {
      await japdailyApi.updateOrganizerList(listId, { name });
      setBoard(prev => {
        if (!prev) return prev;
        return { ...prev, lists: prev.lists.map(l => l.id === listId ? { ...l, name } : l) };
      });
    } catch { toast.error('Erro ao renomear lista.'); }
  };

  const handleChangeListColor = async (listId: string, color: string) => {
    setBoard(prev => {
      if (!prev) return prev;
      return { ...prev, lists: prev.lists.map(l => l.id === listId ? { ...l, color } : l) };
    });
    try {
      await japdailyApi.updateOrganizerList(listId, { color });
    } catch {
      toast.error('Erro ao alterar cor.');
      softReload();
    }
  };

  const handleToggleComplete = async (card: OrgCardData) => {
    if (card.delegationAsMirror) {
      if (card.completed) {
        toast.error('Cards espelho concluídos não podem ser reabertos por aqui.');
        return;
      }
      if (!window.confirm('Concluir esta delegação? O card original no outro quadro também será marcado como feito.')) return;
      try {
        await japdailyApi.completeDelegation(card.delegationAsMirror.id);
        toast.success('Delegação concluída.');
        softReload();
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Erro ao concluir.');
        softReload();
      }
      return;
    }
    const newCompleted = !card.completed;
    setBoard(prev => {
      if (!prev) return prev;
      return { ...prev, lists: prev.lists.map(l => ({ ...l, cards: (l.cards ?? []).map(c => c.id === card.id ? { ...c, completed: newCompleted } : c) })) };
    });
    try {
      await japdailyApi.updateOrganizerCard(card.id, { completed: newCompleted });
    } catch {
      toast.error('Erro ao atualizar status.');
      softReload();
    }
  };

  const memberFilters = useMemo(() => {
    const base: Array<{ id: string; label: string }> = [{ id: '', label: 'Todos' }];
    memberOptions.forEach(m => base.push({ id: m.id, label: m.name }));
    return base;
  }, [memberOptions]);

  const draggedCard = activeId ? allCards.find(c => c.id === activeId) : null;

  const boardMismatch = board != null && board.id !== boardId;
  if (loading && (!board || boardMismatch)) return <LoadingView />;
  if (!board || boardMismatch) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6">
        <p className="text-center text-sm text-zinc-600 max-w-md">
          {boardLoadError ?? 'Não foi possível carregar este quadro.'}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={() => void reload()}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copiado!');
  };

  const toolbarRightActions = (
    <div className="flex items-center gap-1">
      {/* Sort */}
      <button onClick={() => setSortDir(d => d === 'asc' ? 'desc' : 'asc')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title={sortDir === 'asc' ? 'Crescente' : 'Decrescente'}>
        <ArrowDownUp className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">{sortDir === 'asc' ? 'A→Z' : 'Z→A'}</span>
      </button>

      {/* Share */}
      <div className="relative">
        <button onClick={() => setShowShareMenu(!showShareMenu)} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
          <Share2 className={jappayToolbarIconClass} strokeWidth={2} />
          <span className="hidden sm:inline">Compartilhar</span>
        </button>
        {showShareMenu && (
          <div className="absolute right-0 top-full mt-1 z-30 w-52 rounded-xl bg-white border border-zinc-200 shadow-2xl py-1 animate-fade-in">
            <button onClick={() => { handleCopyLink(); setShowShareMenu(false); }} className="w-full text-left px-4 py-2.5 text-[13px] text-zinc-700 hover:bg-zinc-50 flex items-center gap-2">
              <Link2 className="h-3.5 w-3.5" /> Copiar link
            </button>
            {canManageBoard && (
              <button onClick={() => { setMemberModal(true); setShowShareMenu(false); }} className="w-full text-left px-4 py-2.5 text-[13px] text-zinc-700 hover:bg-zinc-50 flex items-center gap-2">
                <UserPlus className="h-3.5 w-3.5" /> Adicionar membro
              </button>
            )}
          </div>
        )}
      </div>

      {/* Settings (membros + papel de parede) */}
      {canManageBoard && (
        <button
          type="button"
          onClick={() => {
            setBoardSettingsTab('members');
            setShowBoardSettings(true);
          }}
          className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
        >
          <Settings2 className={jappayToolbarIconClass} strokeWidth={2} />
          <span className="hidden sm:inline">Configurações</span>
        </button>
      )}

      {/* Members */}
      <button onClick={() => setShowMembersView(true)} className="flex -space-x-2 ml-1 cursor-pointer hover:opacity-80 transition-opacity" title="Ver participantes">
        {board.members?.slice(0, 5).map(m => (
          m.user?.picture ? (
            <img key={m.id} src={m.user.picture} alt={m.user.name ?? ''} referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full object-cover border-2 border-white shadow-sm" title={`${m.user?.name ?? ''} (${m.role})`} />
          ) : (
            <div key={m.id} className="h-7 w-7 rounded-full bg-zinc-200 text-zinc-700 text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm" title={`${m.user?.name ?? ''} (${m.role})`}>
              {m.user?.name?.charAt(0).toUpperCase() ?? '?'}
            </div>
          )
        ))}
        {(board.members?.length ?? 0) > 5 && (
          <div className="h-7 w-7 rounded-full bg-zinc-300 text-zinc-600 text-[10px] font-bold flex items-center justify-center border-2 border-white">
            +{(board.members?.length ?? 0) - 5}
          </div>
        )}
      </button>

      {/* Join requests badge */}
      {canManageBoard && (board.joinRequests?.length ?? 0) > 0 && (
        <button onClick={() => setShowJoinRequests(true)} className="relative flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800">
          <Bell className="h-3.5 w-3.5" />
          <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{board.joinRequests?.length}</span>
        </button>
      )}

      {!isMember && !userIsAdmin && (
        <button onClick={handleRequestJoin} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800">
          <LogIn className="h-3.5 w-3.5" /> Acesso
        </button>
      )}
    </div>
  );

  return (
    <>
      {wallpaper && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[1] left-0 lg:left-[var(--sidebar-width,18rem)]"
          style={
            wallpaper.startsWith('css:')
              ? { background: wallpaper.slice(4), backgroundAttachment: 'fixed' }
              : {
                  backgroundImage: `url(${wallpaper})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundAttachment: 'fixed',
                }
          }
        />
      )}
      <div className="relative z-[2] min-w-0">
        <JappayPageScaffold
          className={wallpaper ? '!space-y-0' : undefined}
          toolbar={
            wallpaper ? (
              <>
                <div
                  className={clsx(
                    'fixed top-0 z-[35] bg-transparent px-6 pt-6 pb-2 lg:px-8 xl:px-10',
                    'left-0 right-0 lg:left-[var(--sidebar-width,18rem)]',
                  )}
                >
                  <PageToolbar
                    className="pb-0"
                    filters={memberFilters}
                    activeFilter={memberFilter}
                    onFilterChange={setMemberFilter}
                    onSearchChange={setBoardSearch}
                    searchValue={boardSearch}
                    searchPlaceholder="Buscar cards..."
                    rightActions={toolbarRightActions}
                  />
                </div>
                {/* Reserva espaço da barra fixa (altura ~toolbar + padding) */}
                <div className="h-20 w-full shrink-0" aria-hidden />
              </>
            ) : (
              <PageToolbar
                filters={memberFilters}
                activeFilter={memberFilter}
                onFilterChange={setMemberFilter}
                onSearchChange={setBoardSearch}
                searchValue={boardSearch}
                searchPlaceholder="Buscar cards..."
                rightActions={toolbarRightActions}
              />
            )
          }
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {board.area?.label && (
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">{board.area.label}</span>
            )}
            {board.visibility === 'PUBLIC' && (
              <span className="flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                <Globe className="h-3 w-3" /> Público
              </span>
            )}
            {board.visibility === 'PRIVATE' && (
              <span className="flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
                <Lock className="h-3 w-3" /> Privado
              </span>
            )}
          </div>

      <DndContext sensors={sensors} collisionDetection={multiContainerCollision} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div
          className="flex gap-4 overflow-x-auto pb-4 items-start"
          style={{
            minHeight: wallpaper ? 'calc(100dvh - 120px)' : 'calc(100vh - 300px)',
          }}
        >
          <SortableContext items={filteredLists.map(l => `list-${l.id}`)} strategy={horizontalListSortingStrategy}>
          {filteredLists.map(list => (
            <KanbanColumn key={list.id} list={list} onCardClick={setSelectedCard} onAddCard={handleAddCard} onDuplicateCard={handleDuplicateCard} onDeleteList={handleDeleteList} onRenameList={handleRenameList} onChangeListColor={handleChangeListColor} onToggleComplete={handleToggleComplete}
              isAdding={addingCardToList === list.id} onStartAdd={() => setAddingCardToList(list.id)} onCancelAdd={() => setAddingCardToList(null)} isSubmittingCard={cardSubmittingListId === list.id} />
          ))}
          </SortableContext>

          {addingList ? (
            <div className="w-[264px] shrink-0 rounded-2xl bg-white border border-zinc-200 shadow-xl p-4 space-y-3">
              <h3 className="text-[13px] font-bold text-zinc-800">Nova lista</h3>
              <input value={newListName} onChange={e => setNewListName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && newListName.trim() && !savingNewList) void handleAddList();
                  if (e.key === 'Escape' && !savingNewList) { setAddingList(false); setNewListName(''); }
                }}
                disabled={savingNewList}
                placeholder="Nome da lista... (Enter para criar)" className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-zinc-300/70 placeholder:text-zinc-400 disabled:opacity-50" autoFocus />
              <div>
                <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5">Cor</p>
                <div className="flex gap-1.5 flex-wrap">
                  {['#c7d2fe','#bfdbfe','#a5f3fc','#bbf7d0','#fde68a','#fed7aa','#fecaca','#fbcfe8','#e9d5ff','#d1d5db'].map(c => (
                    <button key={c} onClick={() => setNewListColor(c)} className={clsx('h-6 w-6 rounded-full transition-transform', newListColor === c ? 'ring-2 ring-offset-2 ring-zinc-500 scale-110' : 'hover:scale-110')} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => void handleAddList()} disabled={savingNewList} className="px-4 py-2 text-[13px] font-bold text-white bg-zinc-900 rounded-xl hover:bg-zinc-800 shadow-lg shadow-zinc-900/20 disabled:opacity-50 inline-flex items-center gap-2">
                  {savingNewList && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {savingNewList ? 'Criando…' : 'Criar'}
                </button>
                <button type="button" onClick={() => { if (!savingNewList) { setAddingList(false); setNewListName(''); } }} disabled={savingNewList} className="px-3 py-2 text-[13px] text-zinc-500 hover:text-zinc-700 disabled:opacity-40"><X className="h-4 w-4" /></button>
              </div>
            </div>
          ) : (
            <button onClick={() => setAddingList(true)} className="flex flex-col items-center justify-center gap-2 min-w-[200px] h-[112px] px-4 py-3 rounded-2xl border-2 border-dashed border-zinc-300 text-zinc-400 hover:text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 transition-all shrink-0">
              <Plus className="h-5 w-5" />
              <span className="text-[13px] font-bold">Nova lista</span>
            </button>
          )}
          <div ref={listEndRef} />
        </div>

        <DragOverlay>
          {draggedCard ? (
            <div className="bg-white rounded-lg border border-zinc-300 shadow-xl p-3 max-w-[248px] rotate-2">
              <p className="text-sm font-medium text-zinc-800">{draggedCard.title}</p>
            </div>
          ) : activeListId ? (() => {
            const dl = board?.lists?.find(l => l.id === activeListId);
            return dl ? (
              <div className="w-[264px] rounded-2xl bg-white border border-zinc-300 shadow-2xl overflow-hidden rotate-1 opacity-90">
                <div className="px-4 py-3 text-[13px] font-bold text-zinc-800" style={{ backgroundColor: toPastel(dl.color) }}>{dl.name}</div>
                <div className="px-3 py-3 text-[11px] text-zinc-400">{dl.cards?.length ?? 0} card(s)</div>
              </div>
            ) : null;
          })() : null}
        </DragOverlay>
      </DndContext>

      {boardIncomingDel && boardIncomingDel.length > 0 && (
        <section className="mt-5 rounded-2xl border border-amber-200/80 bg-amber-50/50 px-4 py-3">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-amber-900 mb-2">Tarefas atribuídas a mim neste quadro</h3>
          <ul className="space-y-2">
            {boardIncomingDel.map(row => (
              <li
                key={row.kind === 'CARD' ? row.id : `ci-${row.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 border border-amber-100 px-3 py-2 text-[13px]"
              >
                {row.kind === 'CARD' ? (
                  <>
                    <span className="text-zinc-800 font-medium truncate min-w-0">
                      {row.sourceCard?.title ?? 'Card'}
                      <span className="block text-[11px] font-normal text-zinc-500">De: {row.sourceCard?.list?.board?.name ?? '—'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Concluir esta tarefa? O card de origem também será marcado como feito.')) return;
                        try {
                          await japdailyApi.completeDelegation(row.id);
                          toast.success('Concluído.');
                          softReload();
                        } catch (e: any) {
                          toast.error(e?.response?.data?.message || 'Erro.');
                        }
                      }}
                      className="shrink-0 rounded-lg bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800"
                    >
                      Concluir
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-zinc-800 font-medium truncate min-w-0">
                      <span className="text-[10px] font-semibold text-indigo-600 uppercase">Checklist</span>
                      <span className="block">{row.checklistItem.text}</span>
                      <span className="block text-[11px] font-normal text-zinc-500">
                        Card: {row.checklistItem.checklist.card.title}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Marcar este item como concluído?')) return;
                        try {
                          await japdailyApi.updateChecklistItem(row.checklistItem.id, { checked: true });
                          toast.success('Concluído.');
                          softReload();
                        } catch (e: any) {
                          toast.error(e?.response?.data?.message || 'Erro.');
                        }
                      }}
                      className="shrink-0 rounded-lg bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800"
                    >
                      Concluir
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {selectedCard && (
        <OrgCardDetailModal
          key={selectedCard.id}
          card={selectedCard}
          boardId={board.id}
          boardLabels={board.labels ?? []}
          boardMembers={memberOptions}
          canDelegate={canManageBoard}
          isManager={userIsAdmin || board.area?.managerId === currentUser?.id}
          onDelegated={softReload}
          onClose={() => setSelectedCard(null)}
          onUpdate={handleUpdateCard}
          onDelete={handleDeleteCard}
        />
      )}

      {memberModal && (
        <AddMemberModal
          currentMemberIds={board.members?.map(m => m.userId) ?? []}
          onClose={() => setMemberModal(false)}
          onAdd={handleAddMembers}
        />
      )}

      {showMembersView && (
        <div className={DesignTokens.modal.overlay} onClick={() => setShowMembersView(false)}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-sm')} onClick={e => e.stopPropagation()}>
            <div className={DesignTokens.modal.header}>
              <div className="flex items-center justify-between">
                <h2 className={DesignTokens.typography.modalTitle}>Participantes ({board.members?.length ?? 0})</h2>
                <button onClick={() => setShowMembersView(false)} className={DesignTokens.button.icon}><X className="h-5 w-5" /></button>
              </div>
            </div>
            <div className={clsx(DesignTokens.modal.body, 'space-y-2 max-h-[60vh] overflow-y-auto')}>
              {board.members?.map(m => (
                <button key={m.id} onClick={() => handleOpenMemberProfile(m.userId)} className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-zinc-50 transition-colors text-left">
                  {m.user?.picture ? (
                    <img src={m.user.picture} alt={m.user.name ?? ''} referrerPolicy="no-referrer"
                      className="h-9 w-9 rounded-full object-cover border border-zinc-200 shrink-0" />
                  ) : (
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
                      {m.user?.name?.charAt(0).toUpperCase() ?? '?'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-800 truncate">{m.user?.name ?? 'Usuário'}</p>
                    <p className="text-xs text-zinc-400 truncate">{m.user?.email ?? ''}</p>
                  </div>
                  {loadingProfile === m.userId ? (
                    <Loader2 className="h-4 w-4 text-zinc-400 animate-spin shrink-0" />
                  ) : (
                    <span className={clsx('text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full', m.role === 'ADMIN' ? 'bg-amber-100 text-amber-700' : 'bg-zinc-100 text-zinc-500')}>
                      {m.role === 'ADMIN' ? 'Admin' : 'Membro'}
                    </span>
                  )}
                </button>
              ))}
              {(!board.members || board.members.length === 0) && (
                <p className="text-sm text-zinc-400 text-center py-6">Nenhum participante.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedMemberProfile && createPortal(
        <MemberDetailModal
          member={selectedMemberProfile}
          onClose={() => setSelectedMemberProfile(null)}
          canViewPerformance={false}
        />,
        document.body,
      )}

      {showJoinRequests && board.joinRequests && (
        <div className={DesignTokens.modal.overlay} onClick={() => setShowJoinRequests(false)}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-md')} onClick={e => e.stopPropagation()}>
            <div className={DesignTokens.modal.header}>
              <div className="flex items-center justify-between">
                <h2 className={DesignTokens.typography.modalTitle}>Solicitações de acesso</h2>
                <button onClick={() => setShowJoinRequests(false)} className={DesignTokens.button.icon}><X className="h-5 w-5" /></button>
              </div>
            </div>
            <div className={clsx(DesignTokens.modal.body, 'space-y-3')}>
              {board.joinRequests.length === 0 ? (
                <p className="text-sm text-zinc-500 text-center py-6">Nenhuma solicitação pendente.</p>
              ) : (
                board.joinRequests.map(jr => (
                  <div key={jr.id} className="flex items-center gap-3 rounded-xl bg-zinc-50 border border-zinc-200 px-4 py-3">
                    <div className="h-9 w-9 rounded-full bg-zinc-200 text-zinc-700 text-sm font-bold flex items-center justify-center">
                      {jr.user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-zinc-800 truncate">{jr.user.name}</p>
                      <p className="text-xs text-zinc-500">{jr.user.email}</p>
                      {jr.message && <p className="text-xs text-zinc-400 mt-0.5 italic">"{jr.message}"</p>}
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button onClick={() => handleReviewJoinRequest(jr.id, 'accept')}
                        className="rounded-lg bg-emerald-100 text-emerald-700 px-2.5 py-1.5 text-xs font-bold hover:bg-emerald-200 transition flex items-center gap-1">
                        <UserCheck className="h-3 w-3" /> Aceitar
                      </button>
                      <button onClick={() => handleReviewJoinRequest(jr.id, 'reject')}
                        className="rounded-lg bg-red-50 text-red-600 px-2.5 py-1.5 text-xs font-bold hover:bg-red-100 transition flex items-center gap-1">
                        <UserX className="h-3 w-3" /> Rejeitar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showBoardSettings && board && (
        <div className={DesignTokens.modal.overlay} onClick={() => setShowBoardSettings(false)}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-lg')} onClick={e => e.stopPropagation()}>
            <div className={DesignTokens.modal.header}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className={DesignTokens.typography.modalTitle}>Configurações do quadro</h2>
                  <p className={DesignTokens.typography.bodySmall}>
                    {boardSettingsTab === 'members'
                      ? `${board.members.length} membros`
                      : boardSettingsTab === 'appearance'
                        ? 'Papel de parede do fundo (listas permanecem com fundo branco)'
                        : 'Tempos esperados por complexidade de tarefa'}
                  </p>
                </div>
                <button type="button" onClick={() => setShowBoardSettings(false)} className={DesignTokens.button.icon}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 flex gap-1 rounded-xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => setBoardSettingsTab('members')}
                  className={clsx(
                    'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                    boardSettingsTab === 'members' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-800',
                  )}
                >
                  Membros
                </button>
                <button
                  type="button"
                  onClick={() => setBoardSettingsTab('appearance')}
                  className={clsx(
                    'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                    boardSettingsTab === 'appearance' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-800',
                  )}
                >
                  Aparência
                </button>
                {(userIsAdmin || board.area.managerId === currentUser?.id) && (
                  <>
                    <button
                      type="button"
                      onClick={() => setBoardSettingsTab('productivity')}
                      className={clsx(
                        'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                        boardSettingsTab === 'productivity' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-800',
                      )}
                    >
                      Tempos
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoardSettingsTab('metrics')}
                      className={clsx(
                        'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                        boardSettingsTab === 'metrics' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-800',
                      )}
                    >
                      Métricas
                    </button>
                  </>
                )}
              </div>
            </div>
            {boardSettingsTab === 'members' && (
              <div className={clsx(DesignTokens.modal.body, 'space-y-2')}>
                {board.members.map(m => (
                  <div key={m.id} className="flex items-center gap-3 rounded-xl bg-zinc-50 border border-zinc-200 px-4 py-3">
                    <div className="h-9 w-9 rounded-full bg-zinc-200 text-zinc-700 text-sm font-bold flex items-center justify-center">
                      {m.user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-zinc-800 truncate">{m.user.name}</p>
                      <p className="text-xs text-zinc-500">{m.user.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={m.role}
                        onChange={e => handleChangeMemberRole(m.userId, e.target.value as 'ADMIN' | 'MEMBER')}
                        className="rounded-lg border border-zinc-300 px-2 py-1 text-xs font-medium outline-none"
                        disabled={m.userId === board.createdById && !userIsAdmin}
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="MEMBER">Membro</option>
                      </select>
                      {(m.userId !== board.createdById || userIsAdmin) && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.userId)}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 transition"
                          title="Remover membro"
                        >
                          <UserX className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setShowBoardSettings(false);
                    setMemberModal(true);
                  }}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 py-3 text-sm text-zinc-500 transition hover:border-zinc-400 hover:text-zinc-700"
                >
                  <UserPlus className="h-4 w-4" /> Adicionar membro
                </button>
              </div>
            )}
            {boardSettingsTab === 'appearance' && (
              <div className={clsx(DesignTokens.modal.body, 'space-y-5')}>
                <p className="text-sm text-zinc-600">
                  O fundo cobre toda a área do quadro atrás do conteúdo; as listas e cabeçalhos continuam opacos. Apenas para
                  este quadro.
                </p>
                <div>
                  <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                    Imagem do arquivo
                  </label>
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
                          toast.error('Imagem muito grande (máx. ~8 MB no arquivo).');
                          input.value = '';
                          return;
                        }
                        void (async () => {
                          try {
                            const dataUrl = await compressImageFileToWallpaperDataUrl(file);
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
                    {BOARD_WALLPAPER_PRESETS.map(p => (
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
            )}
            {boardSettingsTab === 'productivity' && (
              <ProductivityConfigTab boardId={board.id} />
            )}
            {boardSettingsTab === 'metrics' && (
              <ProductivityMetricsTab boardId={board.id} />
            )}
          </div>
        </div>
      )}
        </JappayPageScaffold>
      </div>
    </>
  );
}

// ─── Main Panel ──────────────────────────────────────────────────────────────

export function OrganizerPanel() {
  const { data: boards, loading, reload } = useOrganizerBoards();
  const { data: areas } = useAreas();
  const currentUser = getUser();
  const userIsAdmin = currentUser?.role === 'admin';
  const [urlParams, setUrlParams] = useSearchParams();
  const routerNavigate = useNavigate();
  const selectedBoardId = urlParams.get('boardId');

  const setSelectedBoardId = useCallback((id: string | null) => {
    if (id) {
      setUrlParams(prev => {
        const next = new URLSearchParams(prev);
        next.set('boardId', id);
        return next;
      });
    } else {
      setUrlParams(prev => {
        const next = new URLSearchParams(prev);
        next.delete('boardId');
        return next;
      }, { replace: true });
    }
  }, [setUrlParams]);

  const [search, setSearch] = useState('');
  const [createModal, setCreateModal] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [areaFilter, setAreaFilter] = useState('all');
  const [sortAsc, setSortAsc] = useState(true);
  const [contextMenu, setContextMenu] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search);

  const filteredBoards = useMemo(() => {
    if (!boards) return [];
    let list = [...boards];
    if (debouncedSearch) list = list.filter(b => b.name.toLowerCase().includes(debouncedSearch.toLowerCase()) || b.area?.label?.toLowerCase().includes(debouncedSearch.toLowerCase()));
    if (areaFilter !== 'all') list = list.filter(b => b.areaId === areaFilter);
    list.sort((a, b) => sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));
    return list;
  }, [boards, debouncedSearch, areaFilter, sortAsc]);

  const handleCreateBoard = async (data: { name: string; areaId: string; description?: string; visibility?: string; memberIds?: string[]; coverImage?: string; boardColor?: string }) => {
    try {
      await japdailyApi.createOrganizerBoard(data);
      await reload();
      setCreateModal(false);
      toast.success('Quadro criado!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao criar quadro.');
    }
  };

  const handleDeleteBoard = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este quadro? Todas as listas e cards serão perdidos.')) return;
    try {
      await japdailyApi.deleteOrganizerBoard(id);
      toast.success('Quadro excluído.');
      reload();
    } catch { toast.error('Erro ao excluir quadro.'); }
    setContextMenu(null);
  };

  if (selectedBoardId) {
    return <BoardDetail boardId={selectedBoardId} onBack={() => { routerNavigate(-1); reload(); }} />;
  }

  if (loading) return <LoadingView />;

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={[
            { id: 'all', label: 'Todos os setores' },
            ...(areas ?? []).map(a => ({ id: a.id, label: a.label })),
          ]}
          activeFilter={areaFilter}
          onFilterChange={setAreaFilter}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar quadro..."
          showPrimaryAction
          primaryActionLabel="Novo Quadro"
          primaryActionIcon={Plus}
          onPrimaryAction={() => setCreateModal(true)}
          rightActions={
            <div className="flex items-center gap-1">
              <button
                onClick={() => setSortAsc(!sortAsc)}
                className={DesignTokens.projectTab.iconBtn}
                title={sortAsc ? 'A→Z' : 'Z→A'}
              >
                <ArrowDownUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSettingsOpen(true)}
                className={DesignTokens.projectTab.iconBtn}
                title="Configurações"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          }
        />
      }
    >
      {/* Board grid */}
      <div onClick={() => setContextMenu(null)}>
        {filteredBoards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
              <LayoutDashboard className="h-7 w-7 text-zinc-400" strokeWidth={1.5} />
            </div>
            <h3 className={clsx(DesignTokens.typography.sectionTitle, 'text-base mb-1')}>Nenhum quadro encontrado</h3>
            <p className={DesignTokens.typography.bodySmall + ' max-w-xs'}>Crie seu primeiro quadro para organizar tarefas do setor.</p>
            <button onClick={() => setCreateModal(true)} className={clsx(DesignTokens.button.primary, 'mt-5')}>
              <Plus className="h-4 w-4" /> Criar Quadro
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
            {filteredBoards.map(board => {
              const boardBg = toPastel(board.boardColor ?? getAreaColor(board.area?.label));
              return (
                <div key={board.id} className="relative group" onClick={() => setSelectedBoardId(board.id)}>
                  <div className="cursor-pointer overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-md hover:shadow-xl transition-all duration-200">
                    {/* Cover — proporção mais baixa que quadrado para o card ocupar menos altura */}
                    <div className="aspect-[4/3] w-full relative" style={{
                      background: board.coverImage
                        ? `url(${board.coverImage}) center/cover`
                        : boardBg,
                    }}>
                      <div className="absolute top-2 left-2">
                        {board.visibility === 'public'
                          ? <span className="inline-flex items-center gap-0.5 rounded-md bg-white/80 px-1 py-0.5 text-[9px] font-bold text-zinc-600"><Globe className="h-2 w-2" /></span>
                          : <span className="inline-flex items-center gap-0.5 rounded-md bg-zinc-800/20 px-1 py-0.5 text-[9px] font-bold text-zinc-700"><Lock className="h-2 w-2" /></span>
                        }
                      </div>
                    </div>
                    {/* Info */}
                    <div className="px-3 py-2.5">
                      <h3 className={clsx(DesignTokens.typography.mainHeaderSubtitle, '!text-zinc-700 truncate mb-0.5 !text-[11px] !tracking-wider')}>{board.name}</h3>
                      <p className="text-xs font-semibold text-zinc-500 mb-0.5">{board.area?.label}</p>
                      {board.description && <p className="text-[11px] leading-snug text-zinc-400 line-clamp-2 mb-1.5">{board.description}</p>}
                      <div className="flex items-center justify-between mt-1.5">
                        <div className="flex -space-x-1.5">
                          {board.members?.slice(0, 4).map(m => (
                            m.user?.picture ? (
                              <img key={m.id} src={m.user.picture} alt={m.user.name ?? ''} referrerPolicy="no-referrer"
                                className="h-6 w-6 rounded-full object-cover border border-white" title={m.user.name} />
                            ) : (
                              <div key={m.id} className="h-6 w-6 rounded-full bg-zinc-200 text-zinc-600 text-[9px] font-bold flex items-center justify-center border border-white" title={m.user.name}>
                                {m.user.name?.charAt(0).toUpperCase()}
                              </div>
                            )
                          ))}
                          {(board.memberCount ?? 0) > 4 && (
                            <div className="h-6 w-6 rounded-full bg-zinc-100 text-zinc-400 text-[9px] font-bold flex items-center justify-center border border-white">+{(board.memberCount ?? 0) - 4}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-medium tabular-nums">
                          <span className="flex items-center gap-0.5"><FileText className="h-3 w-3 shrink-0" />{board.cardCount ?? 0}</span>
                          <span className="flex items-center gap-0.5"><Users className="h-3 w-3 shrink-0" />{board.memberCount ?? 0}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={e => { e.stopPropagation(); setContextMenu(contextMenu === board.id ? null : board.id); }}
                    className="absolute top-2 right-2 h-6 w-6 rounded-md bg-black/30 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-black/50"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </button>

                  {contextMenu === board.id && (
                    <div className="absolute top-9 right-2 bg-white rounded-xl shadow-2xl border border-zinc-200 py-1.5 z-20 min-w-[160px]" onClick={e => e.stopPropagation()}>
                      <button onClick={() => { setSelectedBoardId(board.id); setContextMenu(null); }} className="w-full text-left px-3.5 py-2 text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2.5 font-medium">
                        <LayoutDashboard className="h-4 w-4" /> Abrir
                      </button>
                      <button onClick={() => { setContextMenu(null); }} className="w-full text-left px-3.5 py-2 text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2.5 font-medium">
                        <Edit3 className="h-4 w-4" /> Editar
                      </button>
                      <button onClick={() => { setContextMenu(null); }} className="w-full text-left px-3.5 py-2 text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2.5 font-medium">
                        <Globe className="h-4 w-4" /> Compartilhar
                      </button>
                      {(userIsAdmin || board.createdById === currentUser?.id) && (
                        <>
                          <div className="h-px bg-zinc-100 mx-3 my-1" />
                          <button onClick={() => handleDeleteBoard(board.id)} className="w-full text-left px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2.5 font-medium">
                            <Trash2 className="h-4 w-4" /> Excluir
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={() => setCreateModal(true)}
              className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/50 hover:bg-zinc-100/80 hover:border-zinc-400 transition-all duration-200 min-h-[168px] cursor-pointer py-4"
            >
              <div className="h-10 w-10 rounded-lg bg-zinc-200 flex items-center justify-center mb-2">
                <Plus className="h-5 w-5 text-zinc-500" />
              </div>
              <span className="text-xs font-semibold text-zinc-500">Novo Quadro</span>
            </button>
          </div>
        )}
      </div>

      {createModal && areas && (
        <CreateBoardModal
          areas={areas.map(a => ({ id: a.id, label: a.label }))}
          onClose={() => setCreateModal(false)}
          onCreate={handleCreateBoard}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <DeskSettingsModal
          areas={areas ?? []}
          boards={boards ?? []}
          onClose={() => setSettingsOpen(false)}
          onReload={reload}
        />
      )}
    </JappayPageScaffold>
  );
}

function DeskSettingsModal({ areas, boards, onClose, onReload }: {
  areas: { id: string; label: string }[];
  boards: any[];
  onClose: () => void;
  onReload: () => void;
}) {
  const [tab, setTab] = useState<'sectors' | 'users'>('sectors');
  const [newSectorName, setNewSectorName] = useState('');
  const { users: allUsers } = useUsers();
  const [userSearch, setUserSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedBoards, setSelectedBoards] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);

  const filteredUsers = allUsers.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleCreateSector = async () => {
    if (saving) return;
    if (!newSectorName.trim()) return toast.error('Nome do setor é obrigatório.');
    setSaving(true);
    try {
      await japdailyApi.createArea({ label: newSectorName.trim() });
      toast.success('Setor criado!');
      setNewSectorName('');
      invalidateCache('areas');
      onReload();
    } catch { toast.error('Erro ao criar setor.'); }
    finally { setSaving(false); }
  };

  const handleInviteUsers = async () => {
    if (selectedUsers.length === 0) return toast.error('Selecione pelo menos um usuário.');
    setSaving(true);
    try {
      for (const boardId of Object.keys(selectedBoards)) {
        const userIds = selectedBoards[boardId] ?? [];
        if (userIds.length > 0) {
          try { await japdailyApi.addBoardMembers(boardId, userIds, 'MEMBER'); } catch {}
        }
      }
      toast.success('Usuários adicionados!');
      setSelectedUsers([]);
      setSelectedBoards({});
      onReload();
    } catch { toast.error('Erro ao convidar.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-lg mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-xl font-bold text-zinc-900">Configurações</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"><X className="h-5 w-5 text-zinc-500" /></button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-6 mb-4">
          <button onClick={() => setTab('sectors')} className={clsx('px-4 py-2 rounded-lg text-sm font-semibold transition-colors', tab === 'sectors' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100')}>
            Setores
          </button>
          <button onClick={() => setTab('users')} className={clsx('px-4 py-2 rounded-lg text-sm font-semibold transition-colors', tab === 'users' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100')}>
            Convidar Usuários
          </button>
        </div>

        <div className="px-6 pb-6 max-h-[60vh] overflow-y-auto">
          {tab === 'sectors' && (
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Criar novo setor</label>
                <div className="flex gap-2">
                  <input value={newSectorName} onChange={e => setNewSectorName(e.target.value)} placeholder="Nome do setor..."
                    className="flex-1 h-10 rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400"
                    onKeyDown={e => e.key === 'Enter' && handleCreateSector()} />
                  <button onClick={handleCreateSector} disabled={saving} className="h-10 px-4 rounded-xl bg-zinc-900 text-sm font-bold text-white hover:bg-zinc-800 disabled:opacity-40 transition-colors">
                    {saving ? '...' : 'Criar'}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 block">Setores existentes ({areas.length})</label>
                <div className="space-y-1.5">
                  {areas.map(a => (
                    <div key={a.id} className="flex items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2.5">
                      <div className="h-8 w-8 rounded-lg bg-zinc-200 flex items-center justify-center text-zinc-600 text-xs font-bold">{a.label.charAt(0)}</div>
                      <span className="text-sm font-semibold text-zinc-800">{a.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5 block">Buscar usuário</label>
                <div className="relative">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="Nome ou e-mail..."
                    className="w-full h-10 rounded-xl border border-zinc-300 bg-white pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-zinc-300 placeholder:text-zinc-400" />
                </div>
              </div>
              {userSearch && (
                <div className="max-h-40 overflow-y-auto rounded-xl border border-zinc-200">
                  {filteredUsers.slice(0, 8).map(u => (
                    <button key={u.id} onClick={() => { if (!selectedUsers.includes(u.id)) setSelectedUsers(prev => [...prev, u.id]); setUserSearch(''); }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-50 flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-full bg-zinc-200 text-zinc-700 text-[11px] font-bold flex items-center justify-center">{u.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <p className="text-sm font-medium text-zinc-800">{u.name}</p>
                        <p className="text-xs text-zinc-400">{u.email}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {selectedUsers.length > 0 && (
                <div>
                  <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 block">Usuários selecionados</label>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {selectedUsers.map(uid => {
                      const u = allUsers.find(u => u.id === uid);
                      return (
                        <span key={uid} className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 text-zinc-700 px-2.5 py-1 text-sm font-medium">
                          {u?.name ?? uid}
                          <button onClick={() => setSelectedUsers(prev => prev.filter(i => i !== uid))} className="text-zinc-400 hover:text-zinc-600"><X className="h-3 w-3" /></button>
                        </span>
                      );
                    })}
                  </div>
                  <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-2 block">Quadros que poderão ver</label>
                  <div className="space-y-1.5">
                    {boards.map(b => (
                      <label key={b.id} className="flex items-center gap-2.5 rounded-xl bg-zinc-50 px-3 py-2.5 cursor-pointer hover:bg-zinc-100 transition-colors">
                        <input type="checkbox"
                          checked={selectedUsers.every(uid => (selectedBoards[b.id] ?? []).includes(uid))}
                          onChange={e => {
                            setSelectedBoards(prev => ({
                              ...prev,
                              [b.id]: e.target.checked ? selectedUsers : [],
                            }));
                          }}
                          className="rounded border-zinc-300" />
                        <span className="text-sm font-medium text-zinc-800">{b.name}</span>
                        <span className="text-xs text-zinc-400 ml-auto">{b.area?.label}</span>
                      </label>
                    ))}
                  </div>
                  <button onClick={handleInviteUsers} disabled={saving}
                    className="mt-3 w-full h-10 rounded-xl bg-zinc-900 text-sm font-bold text-white hover:bg-zinc-800 disabled:opacity-40 transition-colors">
                    {saving ? 'Adicionando...' : 'Adicionar aos quadros selecionados'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getAreaColor(label?: string): string {
  const colors: Record<string, string> = {
    'Administrativo': '#c7d2fe', 'Financeiro': '#bfdbfe', 'Contabilidade': '#a5f3fc',
    'Pessoal': '#e9d5ff', 'Comercial': '#fed7aa', 'Marketing': '#bbf7d0',
    'TI': '#bfdbfe', 'Jurídico': '#fecaca', 'Operações': '#fde68a',
  };
  return colors[label ?? ''] ?? '#d1d5db';
}
