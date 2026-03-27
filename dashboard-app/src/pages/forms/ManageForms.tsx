import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus, FileText, Edit, Trash2, EyeOff, Send, Search,
  Calendar, Clock, CheckCircle, AlertCircle, Table, Inbox, Grid3X3, List,
  Activity, MoreVertical, ExternalLink, X, Copy, Link as LinkIcon,
  ArrowUpDown, ArrowUp, ArrowDown, ChevronDown, Building2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageTransition, FormCardSkeletonGrid, Button } from '../../components/ui';
import { ConfirmModal } from '../../components/ui/Modal';
import { Form } from '../../types/form';
import { formService } from '../../services/formService';
import { sectorService, Sector } from '../../services/sectorService';
import { FormStats } from '../../services/formStatsService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import { APP_CONFIG, PageToolbar, DesignTokens } from '@japhub/shared';
import clsx from 'clsx';
import toast from 'react-hot-toast';

type ViewMode = 'list' | 'grid';
type StatusFilter = 'all' | 'published' | 'draft';
type SortKey = 'title' | 'createdAt' | 'total' | 'pending';
type SortDir = 'asc' | 'desc';

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
}

const EMPTY_CONFIRM: ConfirmState = {
  isOpen: false, title: '', message: '', type: 'danger', onConfirm: () => {},
};

function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? (JSON.parse(stored) as T) : initial;
    } catch {
      return initial;
    }
  });

  const set = useCallback((next: T) => {
    setValue(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
  }, [key]);

  return [value, set] as const;
}

function useDebounce<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

/* ─── SectorDropdown ────────────────────────────────────────────────────── */
interface SectorDropdownProps {
  sectors: Sector[];
  value: string;
  onChange: (value: string) => void;
}

const SectorDropdown: React.FC<SectorDropdownProps> = ({ sectors, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current && !btnRef.current.contains(target) &&
        menuRef.current && !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 6, left: rect.left });
    }
  }, [open]);

  const selectedLabel = value === 'all'
    ? 'Setores'
    : sectors.find(s => s.id === value)?.name ?? 'Setor';

  const isActive = value !== 'all';

  return (
    <div className="flex-shrink-0">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(v => !v)}
        className={clsx(
          DesignTokens.projectTab.pill,
          isActive ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
        )}
      >
        <Building2 className={clsx('w-4 h-4 flex-shrink-0', isActive ? 'text-white' : 'text-zinc-600')} strokeWidth={2} />
        <span className={clsx('truncate max-w-[140px]', isActive ? 'text-white' : 'text-zinc-900')}>{selectedLabel}</span>
        <ChevronDown className={clsx('w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200', open && 'rotate-180', isActive ? 'text-white' : 'text-zinc-600')} strokeWidth={2} />
      </button>

      {open && ReactDOM.createPortal(
        <div
          ref={menuRef}
          className="fixed w-56 bg-white rounded-2xl shadow-2xl py-1 max-h-72 overflow-y-auto"
          style={{ top: pos.top, left: pos.left, zIndex: 9999 }}
        >
          <button
            onClick={() => { onChange('all'); setOpen(false); }}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors ${
              value === 'all' ? 'bg-zinc-900 text-white' : 'text-zinc-900 hover:bg-zinc-50'
            }`}
          >
            <Building2 className="w-4 h-4 flex-shrink-0" strokeWidth={2} />
            Todos
          </button>
          <div className="h-px bg-zinc-100 my-1" />
          {sectors.map(s => (
            <button
              key={s.id}
              onClick={() => { onChange(s.id); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors ${
                value === s.id ? 'bg-zinc-900 text-white' : 'text-zinc-900 hover:bg-zinc-50'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
};

/* ─── ActionMenu ────────────────────────────────────────────────────────── */
interface ActionMenuProps {
  form: Form;
  hasFields: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
  onPreview: () => void;
  onCopyLink: () => void;
  onDuplicate: () => void;
}

const ActionMenu: React.FC<ActionMenuProps> = ({
  form, hasFields, onPublish, onUnpublish, onDelete, onPreview, onCopyLink, onDuplicate,
}) => {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, right: 0 });

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current && !btnRef.current.contains(target) &&
        menuRef.current && !menuRef.current.contains(target)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    }
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div>
      <button
        ref={btnRef}
        onClick={() => setOpen(v => !v)}
        className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
        aria-label="Mais ações"
      >
        <MoreVertical className="w-4 h-4" strokeWidth={2} />
      </button>

      {open && ReactDOM.createPortal(
        <div
          ref={menuRef}
          className="fixed w-52 bg-white rounded-xl shadow-2xl overflow-hidden"
          style={{ top: pos.top, right: pos.right, zIndex: 9999 }}
        >
          <div className="py-1">
            <button
              onClick={() => { onPreview(); close(); }}
              disabled={!hasFields}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Visualizar formulário</span>
            </button>

            <button
              onClick={() => { onCopyLink(); close(); }}
              disabled={!hasFields || !form.isPublished}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <LinkIcon className="w-4 h-4" />
              <span>Copiar link público</span>
            </button>

            <button
              onClick={() => { onDuplicate(); close(); }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors"
            >
              <Copy className="w-4 h-4" />
              <span>Duplicar formulário</span>
            </button>

            <div className="h-px bg-zinc-100 my-1" />

            {form.isPublished ? (
              <button
                onClick={() => { onUnpublish(); close(); }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-amber-600 hover:bg-amber-50 transition-colors"
              >
                <EyeOff className="w-4 h-4" />
                <span>Despublicar</span>
              </button>
            ) : (
              <button
                onClick={() => { onPublish(); close(); }}
                disabled={!hasFields}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-emerald-600 hover:bg-emerald-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Publicar</span>
              </button>
            )}

            <div className="h-px bg-zinc-100 my-1" />

            <button
              onClick={() => { onDelete(); close(); }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Excluir formulário</span>
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

/* ─── SortButton ────────────────────────────────────────────────────────── */
interface SortButtonProps {
  label: string;
  sortKey: SortKey;
  currentKey: SortKey;
  currentDir: SortDir;
  onChange: (key: SortKey) => void;
}

const SortButton: React.FC<SortButtonProps> = ({ label, sortKey, currentKey, currentDir, onChange }) => {
  const active = sortKey === currentKey;
  const Icon = active ? (currentDir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      onClick={() => onChange(sortKey)}
      className={clsx(
        DesignTokens.projectTab.pill,
        active ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
      )}
    >
      <Icon className={clsx('w-4 h-4 flex-shrink-0', active ? 'text-white' : 'text-zinc-600')} strokeWidth={2} />
      <span className={clsx(active ? 'text-white' : 'text-zinc-900')}>{label}</span>
    </button>
  );
};

/* ─── BulkActionBar ─────────────────────────────────────────────────────── */
interface BulkActionBarProps {
  count: number;
  onPublish: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
  onClear: () => void;
}

const BulkActionBar: React.FC<BulkActionBarProps> = ({ count, onPublish, onUnpublish, onDelete, onClear }) => (
  <motion.div
    initial={{ opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
    className="flex items-center gap-3 bg-zinc-900 text-white rounded-2xl px-5 py-3 shadow-lg"
  >
    <span className="text-sm font-semibold mr-2 tabular-nums">
      {count} selecionado{count !== 1 ? 's' : ''}
    </span>
    <button
      onClick={onPublish}
      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
    >
      <Send className="w-3.5 h-3.5" strokeWidth={2} /> Publicar
    </button>
    <button
      onClick={onUnpublish}
      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors"
    >
      <EyeOff className="w-3.5 h-3.5" strokeWidth={2} /> Despublicar
    </button>
    <button
      onClick={onDelete}
      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
    >
      <Trash2 className="w-3.5 h-3.5" strokeWidth={2} /> Excluir
    </button>
    <button onClick={onClear} className="ml-auto p-2 rounded-xl hover:bg-white/10 transition-colors" aria-label="Limpar seleção">
      <X className="w-4 h-4" strokeWidth={2} />
    </button>
  </motion.div>
);

/* ─── Página principal ──────────────────────────────────────────────────── */
export const ManageForms: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [formsData, setFormsData] = useState<Form[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isDuplicating, setIsDuplicating] = useState(false);

  const [viewMode, setViewMode] = useLocalStorage<ViewMode>('manage_forms_view', 'list');
  const [statusFilter, setStatusFilter] = useLocalStorage<StatusFilter>('manage_forms_status', 'all');
  const [sortKey, setSortKey] = useLocalStorage<SortKey>('manage_forms_sort_key', 'createdAt');
  const [sortDir, setSortDir] = useLocalStorage<SortDir>('manage_forms_sort_dir', 'desc');
  const [sectorFilter, setSectorFilter] = useLocalStorage<string>('manage_forms_sector', 'all');

  const [searchInput, setSearchInput] = useState('');
  const searchTerm = useDebounce(searchInput, 200);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmState, setConfirmState] = useState<ConfirmState>(EMPTY_CONFIRM);

  const isRefetchingRef = useRef(false);

  const openConfirm = useCallback((cfg: Omit<ConfirmState, 'isOpen'>) => {
    setConfirmState({ isOpen: true, ...cfg });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(EMPTY_CONFIRM);
  }, []);

  const refetchForms = useCallback(async () => {
    if (isRefetchingRef.current) return;
    isRefetchingRef.current = true;
    try {
      const [formsList, sectorsList] = await Promise.all([
        formService.getForms(true),
        sectorService.getSectors().catch(() => [] as Sector[]),
      ]);
      setFormsData(formsList);
      setSectors(sectorsList);
    } finally {
      isRefetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        await refetchForms();
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [refetchForms]);

  const forms = formsData;
  const totalForms = forms.length;
  const publishedCount = forms.filter(f => f.isPublished).length;
  const draftCount = totalForms - publishedCount;

  const filteredForms = forms
    .filter(form => {
      if (statusFilter === 'published') return form.isPublished;
      if (statusFilter === 'draft') return !form.isPublished;
      return true;
    })
    .filter(form => {
      if (sectorFilter !== 'all') return form.sectorId === sectorFilter;
      return true;
    })
    .filter(form => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        form.title.toLowerCase().includes(q) ||
        (form.description?.toLowerCase().includes(q) ?? false)
      );
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'title') {
        cmp = a.title.localeCompare(b.title, 'pt-BR');
      } else if (sortKey === 'createdAt') {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortKey === 'total') {
        cmp = (a.stats?.total ?? 0) - (b.stats?.total ?? 0);
      } else if (sortKey === 'pending') {
        cmp = (a.stats?.pending ?? 0) - (b.stats?.pending ?? 0);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const allFilteredSelected =
    filteredForms.length > 0 && filteredForms.every(f => selectedIds.has(f.id));
  const someSelected = selectedIds.size > 0;

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredForms.map(f => f.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleDelete = (formId: string, title: string) => {
    openConfirm({
      title: 'Excluir formulário',
      message: `Tem certeza que deseja excluir "${title}"? Esta ação é permanente e não pode ser desfeita.`,
      type: 'danger',
      onConfirm: async () => {
        try {
          await formService.deleteForm(formId);
          setFormsData(prev => prev.filter(f => f.id !== formId));
          setSelectedIds(prev => { const n = new Set(prev); n.delete(formId); return n; });
          toast.success('Formulário excluído');
        } catch {
          toast.error('Erro ao excluir');
          await refetchForms();
        }
      },
    });
  };

  const handlePublish = async (formId: string, title: string) => {
    try {
      await formService.publishForm(formId);
      setFormsData(prev => prev.map(f => f.id === formId ? { ...f, isPublished: true } : f));
      toast.success(`"${title}" publicado!`);
    } catch {
      toast.error('Erro ao publicar');
    }
  };

  const handleUnpublish = (formId: string, title: string) => {
    openConfirm({
      title: 'Despublicar formulário',
      message: `Tem certeza que deseja despublicar "${title}"? O formulário não ficará mais acessível ao público.`,
      type: 'warning',
      onConfirm: async () => {
        try {
          await formService.unpublishForm(formId);
          setFormsData(prev => prev.map(f => f.id === formId ? { ...f, isPublished: false } : f));
          toast.success(`"${title}" despublicado`);
        } catch {
          toast.error('Erro ao despublicar');
        }
      },
    });
  };

  const handlePreview = (formId: string, hasFields: boolean) => {
    if (!hasFields) {
      toast.error('Adicione campos ao formulário antes de visualizar');
      return;
    }
    const token = localStorage.getItem('japhub_token');
    const userStr = localStorage.getItem('japhub_user');
    const refreshToken = localStorage.getItem('japhub_refresh_token');
    const baseUrl = `${APP_CONFIG.SUBMISSION_URL}/form/${formId}`;
    if (token && userStr) {
      const params = new URLSearchParams({ token, user: userStr });
      if (refreshToken) params.set('refreshToken', refreshToken);
      window.open(`${baseUrl}?auth=${encodeURIComponent(params.toString())}`, '_blank', 'noopener,noreferrer');
    } else {
      window.open(baseUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCopyLink = (formId: string, isPublished: boolean, hasFields: boolean) => {
    if (!hasFields) { toast.error('Formulário sem campos configurados'); return; }
    if (!isPublished) { toast.error('Publique o formulário antes de compartilhar o link'); return; }
    const url = `${APP_CONFIG.SUBMISSION_URL}/form/${formId}`;
    navigator.clipboard.writeText(url)
      .then(() => toast.success('Link copiado para a área de transferência!'))
      .catch(() => toast.error('Não foi possível copiar o link'));
  };

  const handleDuplicate = async (form: Form) => {
    if (isDuplicating) return;
    setIsDuplicating(true);
    try {
      const newForm = await formService.createForm({
        title: `${form.title} (cópia)`,
        description: form.description,
        formSchema: form.formSchema,
        sectorId: form.sectorId,
      });
      setFormsData(prev => [newForm, ...prev]);
      toast.success(`"${form.title}" duplicado com sucesso!`);
      navigate(`/forms/builder/${newForm.id}`);
    } catch {
      toast.error('Erro ao duplicar formulário');
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleBulkPublish = async () => {
    const ids = [...selectedIds];
    const unpublished = ids.filter(id => {
      const f = forms.find(f => f.id === id);
      return f && !f.isPublished && (f.formSchema?.fields?.length || 0) > 0;
    });
    if (unpublished.length === 0) { toast('Nenhum formulário elegível para publicação'); return; }
    try {
      await Promise.all(unpublished.map(id => formService.publishForm(id)));
      setFormsData(prev => prev.map(f => unpublished.includes(f.id) ? { ...f, isPublished: true } : f));
      toast.success(`${unpublished.length} formulário(s) publicado(s)`);
      setSelectedIds(new Set());
    } catch { toast.error('Erro ao publicar em lote'); }
  };

  const handleBulkUnpublish = () => {
    const ids = [...selectedIds];
    openConfirm({
      title: 'Despublicar em lote',
      message: `Despublicar ${ids.length} formulário(s) selecionado(s)?`,
      type: 'warning',
      onConfirm: async () => {
        try {
          await Promise.all(ids.map(id => formService.unpublishForm(id)));
          setFormsData(prev => prev.map(f => ids.includes(f.id) ? { ...f, isPublished: false } : f));
          toast.success(`${ids.length} formulário(s) despublicado(s)`);
          setSelectedIds(new Set());
        } catch { toast.error('Erro ao despublicar em lote'); }
      },
    });
  };

  const handleBulkDelete = () => {
    const ids = [...selectedIds];
    openConfirm({
      title: 'Excluir em lote',
      message: `Excluir permanentemente ${ids.length} formulário(s) selecionado(s)? Esta ação não pode ser desfeita.`,
      type: 'danger',
      onConfirm: async () => {
        try {
          await Promise.all(ids.map(id => formService.deleteForm(id)));
          setFormsData(prev => prev.filter(f => !ids.includes(f.id)));
          setSelectedIds(new Set());
          toast.success(`${ids.length} formulário(s) excluído(s)`);
        } catch { toast.error('Erro ao excluir em lote'); }
      },
    });
  };

  const getStats = (formId: string): FormStats => {
    const form = forms.find(f => f.id === formId);
    if (form?.stats) {
      return {
        total: form.stats.total, pending: form.stats.pending,
        approved: form.stats.approved, rejected: form.stats.rejected,
        unread: form.stats.unread, todaySubmissions: form.stats.todaySubmissions,
        requiresApproval: form.stats.requiresApproval ?? false,
      };
    }
    return { total: 0, pending: 0, approved: 0, rejected: 0, unread: 0, todaySubmissions: 0, requiresApproval: false };
  };

  const viewProps: ViewProps = {
    forms: filteredForms, getStats, selectedIds,
    onToggleSelect: toggleSelect, onDelete: handleDelete,
    onPublish: handlePublish, onUnpublish: handleUnpublish,
    onPreview: handlePreview, onCopyLink: handleCopyLink, onDuplicate: handleDuplicate,
  };

  const toolbarFilters = [
    { id: 'all', label: 'Todos', icon: FileText as any },
    { id: 'published', label: 'Publicados', icon: CheckCircle as any },
    { id: 'draft', label: 'Rascunhos', icon: Clock as any },
  ];

  const toolbarViews = [
    { id: 'list', label: 'Lista', icon: List as any },
    { id: 'grid', label: 'Grade', icon: Grid3X3 as any },
  ];

  return (
    <PageTransition>
      <DashboardLayout
        user={user}
        header={
          <PageHeader
            variant="screen"
            title="Gerenciar Formulários"
            description="Gerencie todos os seus formulários e submissões"
          />
        }
      >
        <PageToolbar
          filters={toolbarFilters}
          activeFilter={statusFilter}
          onFilterChange={(id) => setStatusFilter(id as StatusFilter)}
          views={toolbarViews}
          activeView={viewMode}
          onViewChange={(id) => setViewMode(id as ViewMode)}
          showPrimaryAction
          primaryActionIcon={Plus as any}
          primaryActionLabel="Novo Formulário"
          onPrimaryAction={() => navigate('/forms/builder/new')}
          searchPlaceholder="Buscar formulários..."
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          customActions={
            <>
              {sectors.length > 0 && (
                <SectorDropdown sectors={sectors} value={sectorFilter} onChange={setSectorFilter} />
              )}
              <SortButton label="Data" sortKey="createdAt" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
              <SortButton label="Título" sortKey="title" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
              <SortButton label="Envios" sortKey="total" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
              <SortButton label="Pendentes" sortKey="pending" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
            </>
          }
        />

        <div className="flex items-center justify-between mt-3 mb-1">
          <p className="text-sm text-zinc-500">
            Exibindo{' '}
            <span className="font-semibold text-zinc-900 tabular-nums">{filteredForms.length}</span>{' '}
            de{' '}
            <span className="font-semibold text-zinc-900 tabular-nums">{forms.length}</span>{' '}
            formulário{forms.length !== 1 ? 's' : ''}
          </p>
          {filteredForms.length > 0 && viewMode === 'list' && (
            <button
              onClick={toggleSelectAll}
              className="text-sm font-semibold text-zinc-900 hover:text-zinc-700 transition-colors"
            >
              {allFilteredSelected ? 'Desmarcar todos' : 'Selecionar todos'}
            </button>
          )}
        </div>

        <AnimatePresence>
          {someSelected && (
            <div className="mb-3">
              <BulkActionBar
                count={selectedIds.size}
                onPublish={handleBulkPublish}
                onUnpublish={handleBulkUnpublish}
                onDelete={handleBulkDelete}
                onClear={() => setSelectedIds(new Set())}
              />
            </div>
          )}
        </AnimatePresence>

        <div className="mt-2">
          {isLoading ? (
            <FormCardSkeletonGrid count={6} />
          ) : forms.length === 0 ? (
            <EmptyFormsState />
          ) : filteredForms.length === 0 ? (
            <NoResultsState onClear={() => { setSearchInput(''); setStatusFilter('all'); setSectorFilter('all'); }} />
          ) : viewMode === 'list' ? (
            <ListView {...viewProps} />
          ) : (
            <GridView {...viewProps} />
          )}
        </div>

      </DashboardLayout>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={closeConfirm}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        type={confirmState.type}
        confirmText={confirmState.type === 'danger' ? 'Excluir' : 'Confirmar'}
        cancelText="Cancelar"
      />
    </PageTransition>
  );
};

/* ─── Empty states ───────────────────────────────────────────────────────── */
const EmptyFormsState: React.FC = () => (
  <div className="bg-white rounded-2xl shadow-card p-12 sm:p-16 text-center">
    <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-zinc-100 flex items-center justify-center">
      <FileText className="w-7 h-7 text-zinc-400" strokeWidth={2} />
    </div>
    <h3 className="text-sm font-semibold text-zinc-900 mb-1">Nenhum formulário criado</h3>
    <p className="text-sm text-zinc-500 mb-8 max-w-sm mx-auto">
      Crie seu primeiro formulário para começar a coletar respostas de forma organizada.
    </p>
    <Link to="/forms/builder/new">
      <button className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm">
        <Plus className="w-4 h-4" /> Criar primeiro formulário
      </button>
    </Link>
  </div>
);

const NoResultsState: React.FC<{ onClear: () => void }> = ({ onClear }) => (
  <div className="bg-white rounded-2xl shadow-card p-12 sm:p-16 text-center">
    <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-zinc-100 flex items-center justify-center">
      <Search className="w-7 h-7 text-zinc-400" strokeWidth={2} />
    </div>
    <h3 className="text-sm font-semibold text-zinc-900 mb-1">Nenhum resultado encontrado</h3>
    <p className="text-sm text-zinc-500 mb-8 max-w-sm mx-auto">
      Tente buscar por outro termo ou limpe os filtros.
    </p>
    <button
      onClick={onClear}
      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-100 text-zinc-800 text-sm font-medium hover:bg-zinc-200/80 transition-colors shadow-sm"
    >
      <X className="w-4 h-4" /> Limpar busca e filtros
    </button>
  </div>
);

/* ─── View props ────────────────────────────────────────────────────────── */
interface ViewProps {
  forms: Form[];
  getStats: (id: string) => FormStats;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onDelete: (id: string, title: string) => void;
  onPublish: (id: string, title: string) => void;
  onUnpublish: (id: string, title: string) => void;
  onPreview: (id: string, hasFields: boolean) => void;
  onCopyLink: (id: string, isPublished: boolean, hasFields: boolean) => void;
  onDuplicate: (form: Form) => void;
}

/* ─── List View ─────────────────────────────────────────────────────────── */
const ListView: React.FC<ViewProps> = ({
  forms, getStats, selectedIds, onToggleSelect,
  onDelete, onPublish, onUnpublish, onPreview, onCopyLink, onDuplicate,
}) => (
  <div className="bg-white rounded-2xl border-0 shadow-card overflow-hidden">
    {forms.map((form, idx) => {
      const stats = getStats(form.id);
      const hasFields = (form.formSchema?.fields?.length || 0) > 0;
      const isSelected = selectedIds.has(form.id);

      return (
        <motion.div
          key={form.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: Math.min(idx * 0.015, 0.3), duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
          className={`group transition-colors duration-150 ${
            idx > 0 ? 'border-t border-zinc-100' : ''
          } ${isSelected ? 'bg-zinc-50' : 'hover:bg-zinc-50/60'}`}
        >
          <div className="px-5 py-3.5 flex items-center gap-4">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(form.id)}
              className="w-4 h-4 rounded border-zinc-300 text-zinc-900 cursor-pointer flex-shrink-0 accent-zinc-900"
            />

            <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
              form.isPublished ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-400'
            }`}>
              <FileText className="w-4.5 h-4.5" strokeWidth={2} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-900 truncate">{form.title}</h3>
                {form.isPublished ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-semibold bg-emerald-50 text-emerald-700 flex-shrink-0">
                    <CheckCircle className="w-3 h-3" strokeWidth={2} />Publicado
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-semibold bg-zinc-100 text-zinc-500 flex-shrink-0">
                    <Clock className="w-3 h-3" strokeWidth={2} />Rascunho
                  </span>
                )}
                {!hasFields && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-semibold bg-red-50 text-red-600 flex-shrink-0">
                    <AlertCircle className="w-3 h-3" strokeWidth={2} />Sem campos
                  </span>
                )}
                {stats.todaySubmissions > 0 && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-semibold bg-emerald-50 text-emerald-700 flex-shrink-0">
                    <Activity className="w-3 h-3" strokeWidth={2} />{stats.todaySubmissions} hoje
                  </span>
                )}
              </div>
            </div>

            <div className="hidden md:flex items-center gap-5 flex-shrink-0 tabular-nums">
              <div className="text-right min-w-[3.5rem]">
                <span className="text-sm font-bold text-zinc-900">{stats.total}</span>
                <span className="text-sm text-zinc-400 font-medium uppercase tracking-wide ml-1">envios</span>
              </div>
              {stats.requiresApproval && (
                <div className="text-right min-w-[3.5rem]">
                  <span className="text-sm font-bold text-amber-600">{stats.pending}</span>
                  <span className="text-sm text-zinc-400 font-medium uppercase tracking-wide ml-1">pend.</span>
                </div>
              )}
              <div className="flex items-center gap-1 text-sm text-zinc-400 whitespace-nowrap min-w-[5.5rem]">
                <Calendar className="w-3.5 h-3.5" strokeWidth={2} />
                {new Date(form.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')}
              </div>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              <Link
                to={`/forms/${form.id}/inbox`}
                className="relative inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
              >
                <Inbox className="w-3.5 h-3.5" strokeWidth={2} />
                <span className="hidden sm:inline">Inbox</span>
                {stats.unread > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-zinc-900 text-white rounded-full text-[9px] font-bold flex items-center justify-center px-1">
                    {stats.unread > 99 ? '99+' : stats.unread}
                  </span>
                )}
              </Link>
              <Link
                to={`/forms/${form.id}/table`}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
              >
                <Table className="w-3.5 h-3.5" strokeWidth={2} />
                <span className="hidden sm:inline">Tabela</span>
              </Link>
              <Link
                to={`/forms/builder/${form.id}`}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
              >
                <Edit className="w-3.5 h-3.5" strokeWidth={2} />
                <span className="hidden sm:inline">Editar</span>
              </Link>
              <ActionMenu
                form={form}
                hasFields={hasFields}
                onPublish={() => onPublish(form.id, form.title)}
                onUnpublish={() => onUnpublish(form.id, form.title)}
                onDelete={() => onDelete(form.id, form.title)}
                onPreview={() => onPreview(form.id, hasFields)}
                onCopyLink={() => onCopyLink(form.id, form.isPublished, hasFields)}
                onDuplicate={() => onDuplicate(form)}
              />
            </div>
          </div>
        </motion.div>
      );
    })}
  </div>
);

/* ─── Grid View ─────────────────────────────────────────────────────────── */
const GridView: React.FC<ViewProps> = ({
  forms, getStats,
  onDelete, onPublish, onUnpublish, onPreview, onCopyLink, onDuplicate,
}) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {forms.map((form, idx) => {
      const stats = getStats(form.id);
      const hasFields = (form.formSchema?.fields?.length || 0) > 0;

      return (
        <motion.div
          key={form.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.03, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="bg-white rounded-2xl shadow-card flex flex-col overflow-hidden transition-all duration-200 cursor-pointer hover:shadow-lg"
        >
          <div className={`h-1 ${form.isPublished ? 'bg-zinc-900' : 'bg-zinc-200'}`} />

          <div className="p-5 flex flex-col flex-1 gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${form.isPublished ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-500'}`}>
                  <FileText className="w-5 h-5" strokeWidth={2} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-zinc-900 text-sm leading-tight line-clamp-2">{form.title}</h3>
                </div>
              </div>
              <ActionMenu
                form={form}
                hasFields={hasFields}
                onPublish={() => onPublish(form.id, form.title)}
                onUnpublish={() => onUnpublish(form.id, form.title)}
                onDelete={() => onDelete(form.id, form.title)}
                onPreview={() => onPreview(form.id, hasFields)}
                onCopyLink={() => onCopyLink(form.id, form.isPublished, hasFields)}
                onDuplicate={() => onDuplicate(form)}
              />
            </div>

            {form.description
              ? <p className="text-sm text-zinc-500 line-clamp-2 -mt-1">{form.description}</p>
              : <p className="text-sm text-zinc-300 italic -mt-1">Sem descrição</p>
            }

            <div className="flex items-center gap-2 flex-wrap">
              {form.isPublished
                ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-sm font-semibold bg-emerald-50 text-emerald-700"><CheckCircle className="w-3 h-3" strokeWidth={2} />Publicado</span>
                : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-sm font-semibold bg-zinc-100 text-zinc-600"><Clock className="w-3 h-3" strokeWidth={2} />Rascunho</span>
              }
              {!hasFields && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-sm font-semibold bg-red-50 text-red-600"><AlertCircle className="w-3 h-3" strokeWidth={2} />Sem campos</span>
              )}
              <span className="text-sm text-zinc-500 font-medium ml-auto tabular-nums">
                {form.formSchema?.fields?.length || 0} campo{(form.formSchema?.fields?.length || 0) !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-3 bg-zinc-50 rounded-xl -mx-1 px-1">
              <div className="text-center">
                <div className="text-sm font-bold text-zinc-900 tabular-nums">{stats.total}</div>
                <div className="text-sm text-zinc-500 uppercase font-semibold tracking-wide">envios</div>
              </div>
              <div className="text-center">
                <div className="text-sm font-bold text-zinc-900 tabular-nums">{stats.unread}</div>
                <div className="text-sm text-zinc-500 uppercase font-semibold tracking-wide">não lidos</div>
              </div>
              <div className="text-center">
                <div className="text-sm font-bold text-amber-600 tabular-nums">{stats.pending}</div>
                <div className="text-sm text-zinc-500 uppercase font-semibold tracking-wide">pendentes</div>
              </div>
            </div>

            <div className="flex items-center gap-1 text-sm text-zinc-500">
              <Calendar className="w-3 h-3" strokeWidth={2} />
              Criado em {new Date(form.createdAt).toLocaleDateString('pt-BR')}
            </div>

            <div className="grid grid-cols-2 gap-1.5 mt-auto">
              <Link
                to={`/forms/builder/${form.id}`}
                className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 transition-colors text-sm font-semibold shadow-sm"
              >
                <Edit className="w-3 h-3" strokeWidth={2} /> Editar
              </Link>
              <Link
                to={`/forms/${form.id}/inbox`}
                className="relative flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-zinc-50 text-zinc-900 hover:bg-zinc-100 transition-all duration-200 text-sm font-semibold shadow-sm"
              >
                <Inbox className="w-3.5 h-3.5" strokeWidth={2} /> Inbox
                {stats.unread > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] bg-zinc-900 text-white rounded-full text-[9px] font-bold flex items-center justify-center border border-white px-1">
                    {stats.unread > 99 ? '99+' : stats.unread}
                  </span>
                )}
              </Link>
              <Link
                to={`/forms/${form.id}/table`}
                className="col-span-2 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-50 text-zinc-900 hover:bg-zinc-100 transition-all duration-200 text-sm font-semibold shadow-sm"
              >
                <Table className="w-3.5 h-3.5" strokeWidth={2} /> Ver tabela de respostas
              </Link>
            </div>
          </div>
        </motion.div>
      );
    })}
  </div>
);
