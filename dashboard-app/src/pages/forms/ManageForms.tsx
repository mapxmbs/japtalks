import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  FileText,
  Edit,
  Trash2,
  EyeOff,
  Send,
  RefreshCw,
  Search,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Table,
  Inbox,
  Grid3X3,
  List,
  Activity,
  MoreHorizontal,
  Globe,
  X,
  ExternalLink,
  Copy,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Check,
  XCircle,
  Keyboard,
  Link2,
  CheckSquare,
  Square,
  Minus,
} from 'lucide-react';
import { PageTransition } from '../../components/ui';
import { Form } from '../../types/form';
import { formService } from '../../services/formService';
import { formStatsService, FormStats } from '../../services/formStatsService';
import { Sidebar } from '../../components/dashboard/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { APP_CONFIG } from '@japhub/shared';
import toast from 'react-hot-toast';

// ─── Types ─────────────────────────────────────────────────────
type SortField = 'title' | 'updatedAt' | 'createdAt' | 'submissions';
type SortOrder = 'asc' | 'desc';
type StatusFilter = 'all' | 'published' | 'draft';

interface SortConfig {
  field: SortField;
  order: SortOrder;
}

// ─── Helper: enriched form with pre-computed stats ─────────────
interface EnrichedForm {
  form: Form;
  stats: FormStats;
  fieldCount: number;
  hasActivity: boolean;
}

// ─── Context Menu (smart positioning) ──────────────────────────
const FormContextMenu: React.FC<{
  form: Form;
  onEdit: () => void;
  onDelete: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
  onViewTable: () => void;
  onViewInbox: () => void;
  onCopyLink: () => void;
}> = ({ form, onEdit, onDelete, onPublish, onUnpublish, onViewTable, onViewInbox, onCopyLink }) => {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 280);
    }
    setOpen(!open);
  };

  const item = (onClick: () => void, icon: React.ReactNode, label: string, className = 'text-gray-700 hover:bg-gray-50') => (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); setOpen(false); }}
      className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${className}`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="relative" ref={menuRef}>
      <button
        ref={btnRef}
        onClick={handleToggle}
        className={`p-1.5 rounded-lg transition-colors ${
          open ? 'bg-gray-100 text-gray-700' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
        }`}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open && (
        <div
          className={`absolute right-0 w-52 bg-white rounded-xl border border-gray-200 shadow-xl z-50 py-1.5 animate-fade-in ${
            openUp ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          {item(onEdit, <Edit className="h-3.5 w-3.5 text-gray-400" />, 'Editar formulário')}
          {item(onViewInbox, <Inbox className="h-3.5 w-3.5 text-gray-400" />, 'Ver inbox')}
          {item(onViewTable, <Table className="h-3.5 w-3.5 text-gray-400" />, 'Ver tabela')}
          {form.isPublished && (
            <>
              <a
                href={`${APP_CONFIG.SUBMISSION_URL}/form/${form.id}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
                Abrir formulário
              </a>
              {item(onCopyLink, <Copy className="h-3.5 w-3.5 text-gray-400" />, 'Copiar link')}
            </>
          )}
          <div className="border-t border-gray-100 my-1" />
          {form.isPublished
            ? item(onUnpublish, <EyeOff className="h-3.5 w-3.5 text-gray-400" />, 'Despublicar')
            : item(onPublish, <Globe className="h-3.5 w-3.5" />, 'Publicar', 'text-emerald-600 hover:bg-emerald-50')
          }
          <div className="border-t border-gray-100 my-1" />
          {item(onDelete, <Trash2 className="h-3.5 w-3.5" />, 'Excluir', 'text-red-600 hover:bg-red-50')}
        </div>
      )}
    </div>
  );
};

// ─── Stat Pill ─────────────────────────────────────────────────
const StatPill: React.FC<{
  label: string;
  value: number;
  color?: 'default' | 'green' | 'red';
  active?: boolean;
  onClick?: () => void;
}> = ({ label, value, color = 'default', active, onClick }) => {
  const colors = {
    default: active ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
    green: active ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
    red: active ? 'bg-red-600 text-white' : 'bg-red-50 text-red-700 hover:bg-red-100',
  };

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${colors[color]} ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <span className="tabular-nums">{value}</span>
      <span className="font-medium opacity-80">{label}</span>
    </button>
  );
};

// ─── Sort Header Button ────────────────────────────────────────
const SortableHeader: React.FC<{
  label: string;
  field: SortField;
  currentSort: SortConfig;
  onSort: (field: SortField) => void;
  className?: string;
}> = ({ label, field, currentSort, onSort, className = '' }) => {
  const isActive = currentSort.field === field;
  return (
    <button
      onClick={() => onSort(field)}
      className={`flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider transition-colors group ${
        isActive ? 'text-gray-900' : 'text-gray-500 hover:text-gray-700'
      } ${className}`}
    >
      {label}
      <span className="flex-shrink-0">
        {isActive ? (
          currentSort.order === 'asc'
            ? <ArrowUp className="h-3 w-3" />
            : <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity" />
        )}
      </span>
    </button>
  );
};

// ─── Bulk Action Bar ───────────────────────────────────────────
const BulkActionBar: React.FC<{
  count: number;
  onPublish: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
  onClear: () => void;
}> = ({ count, onPublish, onUnpublish, onDelete, onClear }) => (
  <div className="sticky top-0 z-20 -mx-6 lg:-mx-8 px-6 lg:px-8">
    <div className="bg-gray-900 text-white rounded-b-xl shadow-xl px-5 py-3 flex items-center justify-between animate-slide-up">
      <div className="flex items-center gap-3">
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/20 text-sm font-bold tabular-nums">
          {count}
        </span>
        <span className="text-sm font-medium">
          formulário{count > 1 ? 's' : ''} selecionado{count > 1 ? 's' : ''}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onPublish}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-500 hover:bg-emerald-400 transition-colors"
        >
          <Globe className="h-3.5 w-3.5" />
          Publicar
        </button>
        <button
          onClick={onUnpublish}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
        >
          <EyeOff className="h-3.5 w-3.5" />
          Despublicar
        </button>
        <button
          onClick={onDelete}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-500 hover:bg-red-400 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Excluir
        </button>
        <div className="w-px h-5 bg-white/20 mx-1" />
        <button
          onClick={onClear}
          className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
          title="Limpar seleção"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  </div>
);

// ─── Error Banner ──────────────────────────────────────────────
const ErrorBanner: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-center justify-between">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
        <XCircle className="h-5 w-5 text-red-600" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-red-900">Erro ao carregar dados</h3>
        <p className="text-xs text-red-600 mt-0.5">{message}</p>
      </div>
    </div>
    <button
      onClick={onRetry}
      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
    >
      <RefreshCw className="h-3.5 w-3.5" />
      Tentar novamente
    </button>
  </div>
);

// ════════════════════════════════════════════════════════════════
// ─── Main Component ────────────────────────────────────────────
// ════════════════════════════════════════════════════════════════
export const ManageForms: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ─── Data state ────────────────────────────────────────────
  const isRefetchingRef = useRef(false);
  const statsCacheRef = useRef<{ data: Record<string, any>; timestamp: number } | null>(null);
  const STATS_CACHE_DURATION = 2 * 60 * 1000;

  const [formsData, setFormsData] = useState<Form[]>([]);
  const [formsStats, setFormsStats] = useState<Record<string, FormStats>>({});
  const [formsLoading, setFormsLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [formsError, setFormsError] = useState<string | null>(null);

  // ─── UI state ──────────────────────────────────────────────
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<SortConfig>({ field: 'updatedAt', order: 'desc' });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ─── Data loading ──────────────────────────────────────────
  const loadStats = useCallback(async (forms: Form[]) => {
    if (forms.length === 0) return;

    const formIds = forms.map(f => f.id).sort();
    const cacheKey = `stats_${formIds.join(',')}`;
    const cached = statsCacheRef.current;

    if (cached && Date.now() - cached.timestamp < STATS_CACHE_DURATION && cached.data[cacheKey]) {
      setFormsStats(cached.data[cacheKey]);
      return;
    }

    try {
      setStatsLoading(true);
      const stats = await formStatsService.getMultipleFormStats(formIds);
      setFormsStats(stats);
      statsCacheRef.current = { data: { [cacheKey]: stats }, timestamp: Date.now() };
    } catch {
      // Stats failure is non-critical — forms still show
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadForms = useCallback(async () => {
    if (isRefetchingRef.current) return;
    isRefetchingRef.current = true;
    try {
      setFormsLoading(true);
      setFormsError(null);
      const forms = await formService.getForms();
      setFormsData(forms);
    } catch (error: any) {
      setFormsError(error?.message || 'Não foi possível carregar os formulários.');
    } finally {
      setFormsLoading(false);
      isRefetchingRef.current = false;
    }
  }, []);

  useEffect(() => { loadForms(); }, [loadForms]);

  useEffect(() => {
    if (formsData.length > 0) loadStats(formsData);
  }, [formsData, loadStats]);

  // ─── Keyboard shortcuts ────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // "/" to focus search (when not already in an input)
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      // Escape to clear search/selection
      if (e.key === 'Escape') {
        if (selectedIds.size > 0) {
          setSelectedIds(new Set());
        } else if (searchTerm) {
          setSearchTerm('');
          searchInputRef.current?.blur();
        }
      }
      // Ctrl+N / Cmd+N for new form
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        navigate('/forms/builder/new');
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [navigate, selectedIds, searchTerm]);

  // ─── Memoized computations ─────────────────────────────────
  const forms = formsData || [];

  const globalStats = useMemo(() => ({
    total: forms.length,
    published: forms.filter(f => f.isPublished).length,
    drafts: forms.filter(f => !f.isPublished).length,
    empty: forms.filter(f => (f.formSchema?.fields?.length || 0) === 0).length,
  }), [forms]);

  const enrichedForms: EnrichedForm[] = useMemo(() => {
    const defaultStats: FormStats = { total: 0, pending: 0, approved: 0, rejected: 0, unread: 0, todaySubmissions: 0, requiresApproval: false };
    return forms.map(form => ({
      form,
      stats: formsStats[form.id] || defaultStats,
      fieldCount: form.formSchema?.fields?.length || 0,
      hasActivity: (formsStats[form.id]?.todaySubmissions || 0) > 0,
    }));
  }, [forms, formsStats]);

  const filteredAndSorted = useMemo(() => {
    let result = [...enrichedForms];

    // Filter by search
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      result = result.filter(({ form }) =>
        form.title.toLowerCase().includes(s) ||
        (form.description && form.description.toLowerCase().includes(s))
      );
    }

    // Filter by status
    if (statusFilter === 'published') result = result.filter(({ form }) => form.isPublished);
    if (statusFilter === 'draft') result = result.filter(({ form }) => !form.isPublished);

    // Sort
    result.sort((a, b) => {
      let cmp = 0;
      switch (sort.field) {
        case 'title':
          cmp = a.form.title.localeCompare(b.form.title, 'pt-BR');
          break;
        case 'createdAt':
          cmp = new Date(a.form.createdAt).getTime() - new Date(b.form.createdAt).getTime();
          break;
        case 'updatedAt':
          cmp = new Date(a.form.updatedAt).getTime() - new Date(b.form.updatedAt).getTime();
          break;
        case 'submissions':
          cmp = a.stats.total - b.stats.total;
          break;
      }
      return sort.order === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [enrichedForms, searchTerm, statusFilter, sort]);

  // ─── Selection helpers ─────────────────────────────────────
  const allVisibleIds = useMemo(() => new Set(filteredAndSorted.map(e => e.form.id)), [filteredAndSorted]);
  const allSelected = selectedIds.size > 0 && [...allVisibleIds].every(id => selectedIds.has(id));
  const someSelected = selectedIds.size > 0 && !allSelected;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allVisibleIds));
    }
  };

  // ─── Actions ───────────────────────────────────────────────
  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      statsCacheRef.current = null;
      await loadForms();
      toast.success('Atualizado!');
    } catch {
      toast.error('Erro ao atualizar');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDelete = async (formId: string, formTitle: string) => {
    if (!window.confirm(`Excluir "${formTitle}"?\n\nEsta ação não pode ser desfeita.`)) return;
    try {
      await formService.deleteForm(formId);
      setFormsData(prev => prev.filter(f => f.id !== formId));
      setSelectedIds(prev => { const n = new Set(prev); n.delete(formId); return n; });
      toast.success('Formulário excluído!');
    } catch {
      toast.error('Erro ao excluir');
      await loadForms();
    }
  };

  const handlePublish = async (formId: string, formTitle: string) => {
    try {
      await formService.publishForm(formId);
      setFormsData(prev => prev.map(f => f.id === formId ? { ...f, isPublished: true } : f));
      toast.success(`"${formTitle}" publicado!`);
    } catch {
      toast.error('Erro ao publicar');
      await loadForms();
    }
  };

  const handleUnpublish = async (formId: string, formTitle: string) => {
    if (!window.confirm(`Despublicar "${formTitle}"?`)) return;
    try {
      await formService.unpublishForm(formId);
      setFormsData(prev => prev.map(f => f.id === formId ? { ...f, isPublished: false } : f));
      toast.success(`"${formTitle}" despublicado!`);
    } catch {
      toast.error('Erro ao despublicar');
      await loadForms();
    }
  };

  const handleCopyLink = (formId: string) => {
    const url = `${APP_CONFIG.SUBMISSION_URL}/form/${formId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(formId);
    toast.success('Link copiado!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // ─── Bulk actions ──────────────────────────────────────────
  const handleBulkPublish = async () => {
    const selected = forms.filter(f => selectedIds.has(f.id) && !f.isPublished);
    if (selected.length === 0) { toast('Nenhum rascunho selecionado'); return; }
    for (const form of selected) {
      try {
        await formService.publishForm(form.id);
        setFormsData(prev => prev.map(f => f.id === form.id ? { ...f, isPublished: true } : f));
      } catch { /* continue */ }
    }
    setSelectedIds(new Set());
    toast.success(`${selected.length} formulário(s) publicado(s)!`);
  };

  const handleBulkUnpublish = async () => {
    const selected = forms.filter(f => selectedIds.has(f.id) && f.isPublished);
    if (selected.length === 0) { toast('Nenhum publicado selecionado'); return; }
    for (const form of selected) {
      try {
        await formService.unpublishForm(form.id);
        setFormsData(prev => prev.map(f => f.id === form.id ? { ...f, isPublished: false } : f));
      } catch { /* continue */ }
    }
    setSelectedIds(new Set());
    toast.success(`${selected.length} formulário(s) despublicado(s)!`);
  };

  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (!window.confirm(`Excluir ${count} formulário(s)?\n\nEsta ação não pode ser desfeita.`)) return;
    for (const id of selectedIds) {
      try {
        await formService.deleteForm(id);
        setFormsData(prev => prev.filter(f => f.id !== id));
      } catch { /* continue */ }
    }
    setSelectedIds(new Set());
    toast.success(`${count} formulário(s) excluído(s)!`);
  };

  // ─── Sort handler ──────────────────────────────────────────
  const handleSort = (field: SortField) => {
    setSort(prev =>
      prev.field === field
        ? { field, order: prev.order === 'asc' ? 'desc' : 'asc' }
        : { field, order: field === 'title' ? 'asc' : 'desc' }
    );
  };

  // ─── Format helpers ────────────────────────────────────────
  const formatRelativeDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      const diffH = Math.floor(diffMs / 3600000);
      const diffD = Math.floor(diffMs / 86400000);
      if (diffMin < 1) return 'Agora';
      if (diffMin < 60) return `${diffMin}min atrás`;
      if (diffH < 24) return `${diffH}h atrás`;
      if (diffD === 1) return 'Ontem';
      if (diffD < 7) return `${diffD}d atrás`;
      if (diffD < 30) return `${Math.floor(diffD / 7)}sem atrás`;
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    } catch {
      return 'N/A';
    }
  };

  // ─── Render helpers ────────────────────────────────────────
  const hasFilters = searchTerm || statusFilter !== 'all';

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
  };

  // ════════════════════════════════════════════════════════════
  // ─── RENDER ────────────────────────────────────────────────
  // ════════════════════════════════════════════════════════════

  return (
    <PageTransition>
      <div className="min-h-screen bg-gray-50/80">
        <div className="flex">
          <Sidebar user={user} />
          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1 overflow-y-auto">
              <div className="p-6 lg:p-8">
                <div className="max-w-7xl mx-auto space-y-4">

                  {/* ═══ HEADER ═══ */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-1">
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                        Formulários
                      </h1>
                      <p className="text-sm text-gray-500 mt-0.5">
                        Gerencie, publique e acompanhe seus formulários
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-400">
                        <Keyboard className="h-3 w-3" />
                        <span className="text-[10px] font-medium tracking-wide">/ buscar</span>
                        <span className="text-gray-300 mx-0.5">·</span>
                        <span className="text-[10px] font-medium tracking-wide">⌘N novo</span>
                      </div>
                      <Link
                        to="/forms/builder/new"
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white text-sm font-medium rounded-xl hover:bg-black transition-colors shadow-sm"
                      >
                        <Plus className="h-4 w-4" />
                        Novo formulário
                      </Link>
                    </div>
                  </div>

                  {/* ═══ ERROR STATE ═══ */}
                  {formsError && (
                    <ErrorBanner message={formsError} onRetry={loadForms} />
                  )}

                  {/* ═══ STATS BAR (clickable filters) ═══ */}
                  {!formsError && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {formsLoading ? (
                        <div className="flex gap-2">
                          {[1, 2, 3].map(i => (
                            <div key={i} className="h-8 w-24 bg-gray-200 rounded-lg animate-pulse" />
                          ))}
                        </div>
                      ) : (
                        <>
                          <StatPill
                            label="total"
                            value={globalStats.total}
                            active={statusFilter === 'all'}
                            onClick={() => setStatusFilter('all')}
                          />
                          <StatPill
                            label="publicados"
                            value={globalStats.published}
                            color="green"
                            active={statusFilter === 'published'}
                            onClick={() => setStatusFilter(statusFilter === 'published' ? 'all' : 'published')}
                          />
                          <StatPill
                            label="rascunhos"
                            value={globalStats.drafts}
                            active={statusFilter === 'draft'}
                            onClick={() => setStatusFilter(statusFilter === 'draft' ? 'all' : 'draft')}
                          />
                          {globalStats.empty > 0 && (
                            <StatPill label="vazios" value={globalStats.empty} color="red" />
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* ═══ BULK ACTION BAR ═══ */}
                  {selectedIds.size > 0 && (
                    <BulkActionBar
                      count={selectedIds.size}
                      onPublish={handleBulkPublish}
                      onUnpublish={handleBulkUnpublish}
                      onDelete={handleBulkDelete}
                      onClear={() => setSelectedIds(new Set())}
                    />
                  )}

                  {/* ═══ STICKY TOOLBAR ═══ */}
                  {!formsError && (
                    <div className="sticky top-0 z-10 -mx-1 px-1 pt-1 -mt-1">
                      <div className="bg-white rounded-xl border border-gray-200 shadow-sm backdrop-blur-sm">
                        <div className="flex items-center gap-3 px-4 py-2.5">
                          {/* Search */}
                          <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                              ref={searchInputRef}
                              type="text"
                              placeholder="Buscar formulários..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 focus:bg-white transition-all placeholder:text-gray-400"
                            />
                            {searchTerm && (
                              <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="h-6 w-px bg-gray-200 hidden md:block" />

                          {/* Sort (desktop) */}
                          <div className="hidden md:flex items-center gap-1">
                            {([
                              { field: 'updatedAt' as SortField, label: 'Recentes' },
                              { field: 'title' as SortField, label: 'Nome' },
                              { field: 'submissions' as SortField, label: 'Envios' },
                            ]).map(s => (
                              <button
                                key={s.field}
                                onClick={() => handleSort(s.field)}
                                className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                                  sort.field === s.field
                                    ? 'bg-gray-100 text-gray-900'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                }`}
                              >
                                {s.label}
                                {sort.field === s.field && (
                                  sort.order === 'asc'
                                    ? <ArrowUp className="h-3 w-3" />
                                    : <ArrowDown className="h-3 w-3" />
                                )}
                              </button>
                            ))}
                          </div>

                          <div className="flex-1" />

                          {/* View Toggle */}
                          <div className="flex items-center gap-0.5 p-0.5 bg-gray-100 rounded-lg">
                            <button
                              onClick={() => setViewMode('list')}
                              className={`p-1.5 rounded-md transition-all ${
                                viewMode === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                              }`}
                              title="Lista"
                            >
                              <List className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setViewMode('grid')}
                              className={`p-1.5 rounded-md transition-all ${
                                viewMode === 'grid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                              }`}
                              title="Grade"
                            >
                              <Grid3X3 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Refresh */}
                          <button
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                            title="Atualizar (dados cacheados por 2min)"
                          >
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                          </button>
                        </div>

                        {/* Active filter summary */}
                        {hasFilters && (
                          <div className="px-4 pb-2.5 flex items-center gap-2 text-xs">
                            <span className="text-gray-500">
                              {filteredAndSorted.length} de {forms.length} formulário(s)
                            </span>
                            <button
                              onClick={clearFilters}
                              className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
                            >
                              Limpar filtros
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ═══ CONTENT ═══ */}
                  {formsLoading && !formsError ? (
                    <div className="space-y-2">
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                          <div className="flex items-center gap-4">
                            <div className="w-5 h-5 bg-gray-100 rounded animate-pulse" />
                            <div className="w-10 h-10 bg-gray-200 rounded-lg animate-pulse" />
                            <div className="flex-1 space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-48 animate-pulse" />
                              <div className="h-3 bg-gray-100 rounded w-32 animate-pulse" />
                            </div>
                            <div className="h-4 bg-gray-100 rounded w-12 animate-pulse" />
                            <div className="h-4 bg-gray-100 rounded w-16 animate-pulse" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : forms.length === 0 && !formsError ? (
                    <div className="bg-white rounded-xl border border-gray-200 py-20 text-center">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-100 flex items-center justify-center">
                        <FileText className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        Nenhum formulário criado
                      </h3>
                      <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
                        Crie seu primeiro formulário para começar a coletar respostas.
                      </p>
                      <Link
                        to="/forms/builder/new"
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white text-sm font-medium rounded-xl hover:bg-black transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                        Criar formulário
                      </Link>
                    </div>
                  ) : filteredAndSorted.length === 0 && !formsError ? (
                    <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
                      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gray-100 flex items-center justify-center">
                        <Search className="h-7 w-7 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        Nenhum resultado
                      </h3>
                      <p className="text-sm text-gray-500 mb-4">
                        Nenhum formulário corresponde aos filtros aplicados.
                      </p>
                      <button
                        onClick={clearFilters}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
                      >
                        Limpar filtros
                      </button>
                    </div>
                  ) : viewMode === 'list' ? (
                    /* ═══ LIST VIEW ═══ */
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                      {/* Table header */}
                      <div className="hidden lg:grid lg:grid-cols-[40px_1fr_90px_90px_72px_40px] gap-3 px-4 py-2.5 border-b border-gray-100 bg-gray-50/80 items-center">
                        <button
                          onClick={toggleSelectAll}
                          className="flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          {allSelected ? (
                            <CheckSquare className="h-4 w-4 text-blue-600" />
                          ) : someSelected ? (
                            <Minus className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                        <SortableHeader label="Formulário" field="title" currentSort={sort} onSort={handleSort} />
                        <SortableHeader label="Envios" field="submissions" currentSort={sort} onSort={handleSort} className="justify-center" />
                        <SortableHeader label="Atualizado" field="updatedAt" currentSort={sort} onSort={handleSort} className="justify-center" />
                        <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-center">Ações</span>
                        <span />
                      </div>

                      {/* Rows */}
                      <div className="divide-y divide-gray-50">
                        {filteredAndSorted.map(({ form, stats: realStats, fieldCount, hasActivity }) => {
                          const isSelected = selectedIds.has(form.id);

                          return (
                            <div
                              key={form.id}
                              className={`group transition-colors duration-100 cursor-pointer ${
                                isSelected ? 'bg-blue-50/60' : 'hover:bg-gray-50/60'
                              }`}
                              onClick={() => navigate(`/forms/builder/${form.id}`)}
                            >
                              <div className="grid grid-cols-1 lg:grid-cols-[40px_1fr_90px_90px_72px_40px] gap-2 lg:gap-3 items-center px-4 py-3.5">
                                {/* Checkbox */}
                                <div
                                  className="hidden lg:flex items-center justify-center"
                                  onClick={(e) => { e.stopPropagation(); toggleSelect(form.id); }}
                                >
                                  <button className={`transition-colors ${isSelected ? 'text-blue-600' : 'text-gray-300 group-hover:text-gray-400'}`}>
                                    {isSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                                  </button>
                                </div>

                                {/* Form info */}
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                                    form.isPublished ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'
                                  }`}>
                                    <FileText className="h-4.5 w-4.5" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <h3 className="text-sm font-semibold text-gray-900 truncate">{form.title}</h3>
                                      <div className="flex items-center gap-1 flex-shrink-0">
                                        {form.isPublished ? (
                                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                                            <Globe className="h-2.5 w-2.5" /> Publicado
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-500">
                                            <Clock className="h-2.5 w-2.5" /> Rascunho
                                          </span>
                                        )}
                                        {fieldCount === 0 && (
                                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-600">
                                            <AlertCircle className="h-2.5 w-2.5" /> Vazio
                                          </span>
                                        )}
                                        {realStats.requiresApproval && (
                                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-600">
                                            <CheckCircle className="h-2.5 w-2.5" /> Aprovação
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-xs text-gray-400">{fieldCount} campo{fieldCount !== 1 ? 's' : ''}</span>
                                      {form.description && (
                                        <>
                                          <span className="text-gray-300">·</span>
                                          <span className="text-xs text-gray-400 truncate max-w-[180px]">{form.description}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Submissions */}
                                <div className="text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <span className="text-sm font-bold text-gray-900 tabular-nums">{realStats.total}</span>
                                    {hasActivity && (
                                      <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500 text-white">
                                        +{realStats.todaySubmissions}
                                      </span>
                                    )}
                                  </div>
                                  {realStats.unread > 0 && (
                                    <span className="text-[10px] font-medium text-blue-600">{realStats.unread} novo{realStats.unread > 1 ? 's' : ''}</span>
                                  )}
                                </div>

                                {/* Updated date */}
                                <div className="text-center">
                                  <span className="text-xs text-gray-500" title={`Criado: ${new Date(form.createdAt).toLocaleDateString('pt-BR')}`}>
                                    {formatRelativeDate(form.updatedAt)}
                                  </span>
                                </div>

                                {/* Quick actions */}
                                <div className="flex items-center justify-center gap-0.5">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); navigate(`/forms/${form.id}/inbox`); }}
                                    className="relative p-1.5 rounded-lg text-gray-300 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                    title="Inbox"
                                  >
                                    <Inbox className="h-4 w-4" />
                                    {realStats.unread > 0 && (
                                      <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-blue-600 text-white rounded-full text-[8px] font-bold flex items-center justify-center border border-white">
                                        {realStats.unread > 9 ? '9+' : realStats.unread}
                                      </span>
                                    )}
                                  </button>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); navigate(`/forms/${form.id}/table`); }}
                                    className="p-1.5 rounded-lg text-gray-300 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                                    title="Tabela"
                                  >
                                    <Table className="h-4 w-4" />
                                  </button>
                                  {form.isPublished && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleCopyLink(form.id); }}
                                      className={`p-1.5 rounded-lg transition-colors ${
                                        copiedId === form.id ? 'text-emerald-600 bg-emerald-50' : 'text-gray-300 hover:text-gray-700 hover:bg-gray-100'
                                      }`}
                                      title="Copiar link"
                                    >
                                      {copiedId === form.id ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                                    </button>
                                  )}
                                </div>

                                {/* Context menu */}
                                <div className="flex justify-end">
                                  <FormContextMenu
                                    form={form}
                                    onEdit={() => navigate(`/forms/builder/${form.id}`)}
                                    onDelete={() => handleDelete(form.id, form.title)}
                                    onPublish={() => handlePublish(form.id, form.title)}
                                    onUnpublish={() => handleUnpublish(form.id, form.title)}
                                    onViewTable={() => navigate(`/forms/${form.id}/table`)}
                                    onViewInbox={() => navigate(`/forms/${form.id}/inbox`)}
                                    onCopyLink={() => handleCopyLink(form.id)}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* ═══ GRID VIEW ═══ */
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredAndSorted.map(({ form, stats: realStats, fieldCount, hasActivity }) => {
                        const isSelected = selectedIds.has(form.id);

                        return (
                          <div
                            key={form.id}
                            className={`group bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden ${
                              isSelected ? 'border-blue-300 ring-1 ring-blue-200' : 'border-gray-200 hover:border-gray-300'
                            }`}
                            onClick={() => navigate(`/forms/builder/${form.id}`)}
                          >
                            {/* Top bar */}
                            <div className={`h-1 ${form.isPublished ? 'bg-emerald-500' : 'bg-gray-200'}`} />

                            <div className="p-4">
                              {/* Header row */}
                              <div className="flex items-start justify-between gap-2 mb-3">
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  {/* Selection checkbox */}
                                  <button
                                    onClick={(e) => { e.stopPropagation(); toggleSelect(form.id); }}
                                    className={`flex-shrink-0 transition-colors ${
                                      isSelected ? 'text-blue-600' : 'text-gray-300 group-hover:text-gray-400'
                                    }`}
                                  >
                                    {isSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                                  </button>
                                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                    form.isPublished ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'
                                  }`}>
                                    <FileText className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <h3 className="text-sm font-semibold text-gray-900 truncate">{form.title}</h3>
                                    <p className="text-xs text-gray-400 truncate mt-0.5">
                                      {form.description || `${fieldCount} campo${fieldCount !== 1 ? 's' : ''}`}
                                    </p>
                                  </div>
                                </div>
                                <FormContextMenu
                                  form={form}
                                  onEdit={() => navigate(`/forms/builder/${form.id}`)}
                                  onDelete={() => handleDelete(form.id, form.title)}
                                  onPublish={() => handlePublish(form.id, form.title)}
                                  onUnpublish={() => handleUnpublish(form.id, form.title)}
                                  onViewTable={() => navigate(`/forms/${form.id}/table`)}
                                  onViewInbox={() => navigate(`/forms/${form.id}/inbox`)}
                                  onCopyLink={() => handleCopyLink(form.id)}
                                />
                              </div>

                              {/* Badges */}
                              <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                                {form.isPublished ? (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                                    <Globe className="h-2.5 w-2.5" /> Publicado
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-500">
                                    <Clock className="h-2.5 w-2.5" /> Rascunho
                                  </span>
                                )}
                                {fieldCount === 0 && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-600">
                                    Vazio
                                  </span>
                                )}
                                {realStats.requiresApproval && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-600">
                                    Aprovação
                                  </span>
                                )}
                              </div>

                              {/* Stats row */}
                              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                                <div className="flex items-center gap-3">
                                  <div className="flex items-center gap-1.5">
                                    <Send className="h-3 w-3 text-gray-400" />
                                    <span className="text-xs font-semibold text-gray-700 tabular-nums">{realStats.total}</span>
                                    <span className="text-xs text-gray-400">envios</span>
                                  </div>
                                  {hasActivity && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
                                      +{realStats.todaySubmissions} hoje
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-0.5">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); navigate(`/forms/${form.id}/inbox`); }}
                                    className="relative p-1.5 rounded-md text-gray-300 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                    title="Inbox"
                                  >
                                    <Inbox className="h-3.5 w-3.5" />
                                    {realStats.unread > 0 && (
                                      <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-blue-600 text-white rounded-full text-[7px] font-bold flex items-center justify-center border border-white">
                                        {realStats.unread > 9 ? '9+' : realStats.unread}
                                      </span>
                                    )}
                                  </button>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); navigate(`/forms/${form.id}/table`); }}
                                    className="p-1.5 rounded-md text-gray-300 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                                    title="Tabela"
                                  >
                                    <Table className="h-3.5 w-3.5" />
                                  </button>
                                  {form.isPublished && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleCopyLink(form.id); }}
                                      className={`p-1.5 rounded-md transition-colors ${
                                        copiedId === form.id ? 'text-emerald-600 bg-emerald-50' : 'text-gray-300 hover:text-gray-700 hover:bg-gray-100'
                                      }`}
                                      title="Copiar link"
                                    >
                                      {copiedId === form.id ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Footer */}
                              <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-gray-50">
                                <Calendar className="h-3 w-3 text-gray-300" />
                                <span className="text-[11px] text-gray-400" title={`Criado: ${new Date(form.createdAt).toLocaleDateString('pt-BR')}`}>
                                  Atualizado {formatRelativeDate(form.updatedAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                </div>
              </div>
            </main>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
