import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus, FileText, Edit, Trash2, EyeOff, Send, RefreshCw, Search,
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
import { Sidebar } from '../../components/dashboard/Sidebar';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatsCard } from '../../components/ui/StatsCard';
import { useAuth } from '../../contexts/AuthContext';
import { APP_CONFIG } from '@japhub/shared';
import toast from 'react-hot-toast';
import { icons } from '../../config/icons';

/* ─── Tipos ─────────────────────────────────────────────────────────────── */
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

/* ─── Hooks utilitários ─────────────────────────────────────────────────── */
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
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const close = () => setOpen(false);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(v => !v)}
        className="p-2 rounded-lg border border-gray-200 bg-white text-japhub-gray-medium hover:border-japhub-gray-medium hover:text-japhub-text transition-colors"
        aria-label="Mais ações"
      >
        <MoreVertical className="w-4 h-4" strokeWidth={2} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl border-2 border-gray-200 shadow-xl z-20 overflow-hidden"
          >
            <div className="py-1">
              {/* Visualizar */}
              <button
                onClick={() => { onPreview(); close(); }}
                disabled={!hasFields}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-japhub-text hover:bg-japhub-gray-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Visualizar formulário</span>
              </button>

              {/* Copiar link */}
              <button
                onClick={() => { onCopyLink(); close(); }}
                disabled={!hasFields || !form.isPublished}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-japhub-text hover:bg-japhub-gray-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <LinkIcon className="w-4 h-4" />
                <span>Copiar link público</span>
              </button>

              {/* Duplicar */}
              <button
                onClick={() => { onDuplicate(); close(); }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-japhub-text hover:bg-japhub-gray-light transition-colors"
              >
                <Copy className="w-4 h-4" />
                <span>Duplicar formulário</span>
              </button>

              <div className="h-px bg-japhub-gray-light my-1" />

              {/* Publicar / Despublicar */}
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

              <div className="h-px bg-japhub-gray-light my-1" />

              {/* Excluir */}
              <button
                onClick={() => { onDelete(); close(); }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir formulário</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
    <motion.button
      onClick={() => onChange(sortKey)}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-200 ${
        active
          ? 'bg-japhub-gray-dark text-white'
          : 'text-japhub-text hover:bg-japhub-gray-light border border-gray-200'
      }`}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
    >
      <Icon className="w-3.5 h-3.5" strokeWidth={2} />
      {label}
    </motion.button>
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
    className="flex items-center gap-3 bg-japhub-gray-dark text-white rounded-xl px-5 py-3 shadow-md border border-gray-200"
  >
    <span className="text-sm font-semibold mr-2 tabular-nums">
      {count} selecionado{count !== 1 ? 's' : ''}
    </span>
    <button
      onClick={onPublish}
      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-accent-success hover:bg-success-700 text-white text-xs font-semibold transition-colors"
    >
      <Send className="w-3.5 h-3.5" strokeWidth={2} /> Publicar
    </button>
    <button
      onClick={onUnpublish}
      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-warning-500 hover:bg-warning-600 text-white text-xs font-semibold transition-colors"
    >
      <EyeOff className="w-3.5 h-3.5" strokeWidth={2} /> Despublicar
    </button>
    <button
      onClick={onDelete}
      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-accent-error hover:bg-red-700 text-white text-xs font-semibold transition-colors"
    >
      <Trash2 className="w-3.5 h-3.5" strokeWidth={2} /> Excluir
    </button>
    <button onClick={onClear} className="ml-auto p-2 rounded-lg hover:bg-white/10 transition-colors" aria-label="Limpar seleção">
      <X className="w-4 h-4" strokeWidth={2} />
    </button>
  </motion.div>
);

/* ─── Página principal ──────────────────────────────────────────────────── */
export const ManageForms: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  /* ── Estado dos dados ───────────────────────────────────────────────── */
  const [formsData, setFormsData] = useState<Form[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);

  /* ── Preferências persistidas ───────────────────────────────────────── */
  const [viewMode, setViewMode] = useLocalStorage<ViewMode>('manage_forms_view', 'list');
  const [statusFilter, setStatusFilter] = useLocalStorage<StatusFilter>('manage_forms_status', 'all');
  const [sortKey, setSortKey] = useLocalStorage<SortKey>('manage_forms_sort_key', 'createdAt');
  const [sortDir, setSortDir] = useLocalStorage<SortDir>('manage_forms_sort_dir', 'desc');
  const [sectorFilter, setSectorFilter] = useLocalStorage<string>('manage_forms_sector', 'all');

  /* ── Estado local ───────────────────────────────────────────────────── */
  const [searchInput, setSearchInput] = useState('');
  const searchTerm = useDebounce(searchInput, 200);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmState, setConfirmState] = useState<ConfirmState>(EMPTY_CONFIRM);

  const isRefetchingRef = useRef(false);

  /* ── Helpers de modal de confirmação ────────────────────────────────── */
  const openConfirm = useCallback((cfg: Omit<ConfirmState, 'isOpen'>) => {
    setConfirmState({ isOpen: true, ...cfg });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(EMPTY_CONFIRM);
  }, []);

  /* ── Carregamento de dados ──────────────────────────────────────────── */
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

  /* ── Stats de cabeçalho ─────────────────────────────────────────────── */
  const forms = formsData;
  const totalForms = forms.length;
  const publishedCount = forms.filter(f => f.isPublished).length;
  const draftCount = totalForms - publishedCount;
  const emptyCount = forms.filter(f => (f.formSchema?.fields?.length || 0) === 0).length;

  /* ── Filtros e ordenação ────────────────────────────────────────────── */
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
        const sa = a.stats?.total ?? 0;
        const sb = b.stats?.total ?? 0;
        cmp = sa - sb;
      } else if (sortKey === 'pending') {
        const sa = a.stats?.pending ?? 0;
        const sb = b.stats?.pending ?? 0;
        cmp = sa - sb;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

  /* ── Seleção e bulk actions ─────────────────────────────────────────── */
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

  /* ── Handlers de sort ───────────────────────────────────────────────── */
  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  /* ── Handlers de ação ───────────────────────────────────────────────── */
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetchForms();
      toast.success('Lista atualizada!');
    } catch {
      toast.error('Erro ao atualizar');
    } finally {
      setIsRefreshing(false);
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

    // Passa o token atual via ?auth= para o submission-app não exigir novo login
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
    if (!hasFields) {
      toast.error('Formulário sem campos configurados');
      return;
    }
    if (!isPublished) {
      toast.error('Publique o formulário antes de compartilhar o link');
      return;
    }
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

  /* ── Bulk handlers ──────────────────────────────────────────────────── */
  const handleBulkPublish = async () => {
    const ids = [...selectedIds];
    const unpublished = ids.filter(id => {
      const f = forms.find(f => f.id === id);
      return f && !f.isPublished && (f.formSchema?.fields?.length || 0) > 0;
    });
    if (unpublished.length === 0) {
      toast('Nenhum formulário elegível para publicação (precisam ter campos)');
      return;
    }
    try {
      await Promise.all(unpublished.map(id => formService.publishForm(id)));
      setFormsData(prev => prev.map(f => unpublished.includes(f.id) ? { ...f, isPublished: true } : f));
      toast.success(`${unpublished.length} formulário(s) publicado(s)`);
      setSelectedIds(new Set());
    } catch {
      toast.error('Erro ao publicar em lote');
    }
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
        } catch {
          toast.error('Erro ao despublicar em lote');
        }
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
        } catch {
          toast.error('Erro ao excluir em lote');
        }
      },
    });
  };

  /* ── Stats helper ───────────────────────────────────────────────────── */
  const getStats = (formId: string): FormStats => {
    const form = forms.find(f => f.id === formId);
    if (form?.stats) {
      return {
        total: form.stats.total,
        pending: form.stats.pending,
        approved: form.stats.approved,
        rejected: form.stats.rejected,
        unread: form.stats.unread,
        todaySubmissions: form.stats.todaySubmissions,
        requiresApproval: form.stats.requiresApproval ?? false,
      };
    }
    return {
      total: 0, pending: 0, approved: 0, rejected: 0,
      unread: 0, todaySubmissions: 0, requiresApproval: false,
    };
  };

  /* ── Props compartilhadas dos sub-componentes ───────────────────────── */
  const viewProps: ViewProps = {
    forms: filteredForms,
    getStats,
    navigate,
    selectedIds,
    onToggleSelect: toggleSelect,
    onDelete: handleDelete,
    onPublish: handlePublish,
    onUnpublish: handleUnpublish,
    onPreview: handlePreview,
    onCopyLink: handleCopyLink,
    onDuplicate: handleDuplicate,
  };

  /* ─────────────────────────────────────────────────────────────────── */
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
          {isLoading ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 bg-japhub-gray-light rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
              <StatsCard icon={FileText} label="Total" value={totalForms} variant="neutral" index={0} compact />
              <StatsCard icon={CheckCircle} label="Publicados" value={publishedCount} variant="success" index={1} compact />
              <StatsCard icon={Clock} label="Rascunhos" value={draftCount} variant="neutral" index={2} compact />
              <StatsCard icon={AlertCircle} label="Sem campos" value={emptyCount} variant="error" index={3} compact />
            </div>
          )}

                  {/* ── Toolbar (design system: espaçamento generoso) ── */}
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                    className="mt-5 bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4 transition-shadow duration-200 hover:shadow-md"
                  >
                    {/* Search + Novo Formulário */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-text pointer-events-none" strokeWidth={2} aria-hidden />
                        <input
                          type="text"
                          placeholder="Buscar formulários por título ou descrição..."
                          value={searchInput}
                          onChange={e => setSearchInput(e.target.value)}
                          className="input input-with-icon-left input-with-icon-right w-full"
                        />
                        {searchInput && (
                          <button
                            onClick={() => setSearchInput('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-japhub-gray-medium transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <Link to="/forms/builder/new" className="flex-shrink-0 order-first sm:order-none">
                        <Button variant="primary" icon={Plus} iconPosition="left" className="w-full sm:w-auto">
                          Novo Formulário
                        </Button>
                      </Link>
                    </div>

                    {/* Filters row */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      {/* Status + Setor */}
                      <div className="flex items-center gap-3 flex-wrap">
                        {/* Status tabs — cores sólidas, sem gradiente */}
                        <div className="flex items-center gap-0.5 p-1 bg-japhub-gray-light rounded-lg border border-gray-200">
                          {([
                            { key: 'all' as StatusFilter, label: 'Todos', count: totalForms },
                            { key: 'published' as StatusFilter, label: 'Publicados', count: publishedCount },
                            { key: 'draft' as StatusFilter, label: 'Rascunhos', count: draftCount },
                          ]).map(tab => (
                            <motion.button
                              key={tab.key}
                              onClick={() => setStatusFilter(tab.key)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-200 ${
                                statusFilter === tab.key
                                  ? 'bg-japhub-gray-dark text-white'
                                  : 'text-japhub-text hover:bg-white hover:shadow-sm'
                              }`}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                            >
                              <span>{tab.label}</span>
                              <span className={`text-[10px] px-1 py-0.5 rounded-full font-bold tabular-nums ${
                                statusFilter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-200 text-japhub-gray-medium'
                              }`}>
                                {tab.count}
                              </span>
                            </motion.button>
                          ))}
                        </div>

                        {/* Setor dropdown */}
                        {sectors.length > 0 && (
                          <div className="relative">
                            <select
                              value={sectorFilter}
                              onChange={e => setSectorFilter(e.target.value)}
                              className="appearance-none pl-8 pr-8 py-1.5 rounded-lg border-2 border-gray-200 bg-white text-xs font-semibold text-japhub-text focus:outline-none focus:border-japhub-gray-dark transition-colors cursor-pointer"
                            >
                              <option value="all">Todos os setores</option>
                              {sectors.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                              ))}
                            </select>
                            <Building2 className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-japhub-gray-medium pointer-events-none" strokeWidth={2} />
                            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-japhub-gray-medium pointer-events-none" strokeWidth={2} />
                          </div>
                        )}
                      </div>

                      {/* Right controls — ícones flat, sem quadrados */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-0.5 p-1 bg-japhub-gray-light rounded-lg border border-gray-200">
                          <motion.button
                            onClick={() => setViewMode('list')}
                            title="Lista"
                            className={`p-2 rounded-lg transition-colors duration-200 ${viewMode === 'list' ? 'bg-japhub-gray-dark text-white' : 'text-japhub-gray-medium hover:bg-white hover:shadow-sm'}`}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            <List className="w-4 h-4" strokeWidth={2} />
                          </motion.button>
                          <motion.button
                            onClick={() => setViewMode('grid')}
                            title="Grade"
                            className={`p-2 rounded-lg transition-colors duration-200 ${viewMode === 'grid' ? 'bg-japhub-gray-dark text-white' : 'text-japhub-gray-medium hover:bg-white hover:shadow-sm'}`}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            <Grid3X3 className="w-4 h-4" strokeWidth={2} />
                          </motion.button>
                        </div>
                        <Button
                          onClick={handleRefresh}
                          disabled={isRefreshing}
                          variant="outline"
                          icon={RefreshCw}
                          loading={isRefreshing}
                        >
                          Atualizar
                        </Button>
                      </div>
                    </div>

                    {/* Sort row — espaçamento consistente */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs text-japhub-gray-medium font-semibold uppercase tracking-wide">Ordenar:</span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <SortButton label="Data" sortKey="createdAt" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
                        <SortButton label="Título" sortKey="title" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
                        <SortButton label="Envios" sortKey="total" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
                        <SortButton label="Pendentes" sortKey="pending" currentKey={sortKey} currentDir={sortDir} onChange={handleSort} />
                      </div>
                    </div>

                    {/* Results summary + select all */}
                    <div className="flex items-center justify-between pt-0.5">
                      <p className="text-sm text-japhub-gray-medium">
                        Exibindo{' '}
                        <span className="font-semibold text-japhub-text tabular-nums">{filteredForms.length}</span>{' '}
                        de{' '}
                        <span className="font-semibold text-japhub-text tabular-nums">{forms.length}</span>{' '}
                        formulário{forms.length !== 1 ? 's' : ''}
                      </p>
                      {filteredForms.length > 0 && viewMode === 'list' && (
                        <button
                          onClick={toggleSelectAll}
                          className="text-xs font-semibold text-japhub-text hover:text-japhub-text transition-colors"
                        >
                          {allFilteredSelected ? 'Desmarcar todos' : 'Selecionar todos'}
                        </button>
                      )}
                    </div>

                    {/* Bulk action bar */}
                    <AnimatePresence>
                      {someSelected && (
                        <BulkActionBar
                          count={selectedIds.size}
                          onPublish={handleBulkPublish}
                          onUnpublish={handleBulkUnpublish}
                          onDelete={handleBulkDelete}
                          onClear={() => setSelectedIds(new Set())}
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>

                  {/* ── Content ────────────────────────────────────── */}
                  <div className="mt-5">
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

      {/* ── Modal de confirmação global ─────────────────────────────────── */}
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

/* ─── Empty states — design system Japurá + ícone da marca ──────────────── */
const EmptyFormsState: React.FC = () => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
    className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 sm:p-16 text-center hover:shadow-md transition-shadow duration-200"
  >
    <div className="flex justify-center mb-6">
      <img
        src={icons.circuloJapurabilidade}
        alt="Japurá"
        className="w-16 h-16 sm:w-20 sm:h-20 object-contain opacity-90"
      />
    </div>
    <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-japhub-gray-light flex items-center justify-center border border-gray-200">
      <FileText className="w-6 h-6 text-japhub-gray-medium" strokeWidth={2} />
    </div>
    <h3 className="text-display-sm font-bold text-japhub-text mb-2">Nenhum formulário criado</h3>
    <p className="text-sm text-japhub-gray-medium mb-8 max-w-sm mx-auto">
      Crie seu primeiro formulário para começar a coletar respostas de forma organizada.
    </p>
    <Link to="/forms/builder/new">
      <Button variant="primary" icon={Plus} iconPosition="left">
        Criar primeiro formulário
      </Button>
    </Link>
  </motion.div>
);

const NoResultsState: React.FC<{ onClear: () => void }> = ({ onClear }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
    className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 sm:p-16 text-center hover:shadow-md transition-shadow duration-200"
  >
    <div className="flex justify-center mb-6">
      <img
        src={icons.circuloJapurabilidade}
        alt="Japurá"
        className="w-16 h-16 sm:w-20 sm:h-20 object-contain opacity-90"
      />
    </div>
    <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-japhub-gray-light flex items-center justify-center border border-gray-200">
      <Search className="w-6 h-6 text-japhub-gray-medium" strokeWidth={2} />
    </div>
    <h3 className="text-display-sm font-bold text-japhub-text mb-2">Nenhum resultado encontrado</h3>
    <p className="text-sm text-japhub-gray-medium mb-8 max-w-sm mx-auto">
      Tente buscar por outro termo ou limpe os filtros.
    </p>
    <Button onClick={onClear} variant="outline" icon={X}>
      Limpar busca e filtros
    </Button>
  </motion.div>
);

/* ─── View props ────────────────────────────────────────────────────────── */
interface ViewProps {
  forms: Form[];
  getStats: (id: string) => FormStats;
  navigate: (path: string) => void;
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
  forms, getStats, navigate, selectedIds, onToggleSelect,
  onDelete, onPublish, onUnpublish, onPreview, onCopyLink, onDuplicate,
}) => (
  <div className="space-y-2">
    {forms.map((form, idx) => {
      const stats = getStats(form.id);
      const hasFields = (form.formSchema?.fields?.length || 0) > 0;
      const isSelected = selectedIds.has(form.id);

      return (
        <motion.div
          key={form.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.02, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          whileHover={{ y: -1 }}
          className={`group bg-white rounded-lg border border-gray-200 shadow-sm transition-shadow duration-200 cursor-pointer hover:shadow-md ${
            isSelected
              ? 'border-japhub-gray-dark shadow-md'
              : ''
          }`}
        >
          <div className="px-4 py-3 flex items-center gap-3">
            {/* Checkbox */}
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(form.id)}
              className="w-4 h-4 rounded border-gray-200 text-japhub-text cursor-pointer flex-shrink-0"
            />

            {/* Ícone — design system: sólido, sem gradiente */}
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
              form.isPublished ? 'bg-japhub-gray-dark text-white' : 'bg-japhub-gray-light text-japhub-gray-medium'
            }`}>
              <FileText className="w-5 h-5" strokeWidth={2} />
            </div>

            {/* Title & badges — paleta Japurá, acentos contextuais */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <h3 className="text-sm font-bold text-japhub-text truncate">{form.title}</h3>
                {form.isPublished ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-success-50 text-success-700 border border-success-200">
                    <CheckCircle className="w-3 h-3" strokeWidth={2} />Publicado
                  </span>
                ) : (
                  <span className="badge-neutral text-[11px] py-0.5">
                    <Clock className="w-3 h-3 inline mr-0.5" strokeWidth={2} />Rascunho
                  </span>
                )}
                {!hasFields && (
                  <span className="badge-danger text-[11px] py-0.5">
                    <AlertCircle className="w-3 h-3 inline mr-0.5" strokeWidth={2} />Sem campos
                  </span>
                )}
                {stats.todaySubmissions > 0 && (
                  <span className="inline-flex items-center gap-1 bg-success-50 text-success-700 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-success-200">
                    <Activity className="w-3 h-3" strokeWidth={2} />{stats.todaySubmissions} hoje
                  </span>
                )}
              </div>
              {form.description && (
                <p className="text-xs text-japhub-gray-medium line-clamp-1">{form.description}</p>
              )}
            </div>

            {/* Metrics — tipografia design system */}
            <div className="hidden md:flex items-center gap-4 flex-shrink-0">
              <div className="text-center">
                <div className="text-sm font-bold text-japhub-text leading-none tabular-nums">{stats.total}</div>
                <div className="text-[10px] text-japhub-gray-medium font-semibold uppercase tracking-wide mt-0.5">envios</div>
              </div>
              {stats.requiresApproval && (
                <div className="text-center border-l border-gray-200 pl-4">
                  <div className="text-sm font-bold text-warning-600 leading-none tabular-nums">{stats.pending}</div>
                  <div className="text-[10px] text-japhub-gray-medium font-semibold uppercase tracking-wide mt-0.5">pendentes</div>
                </div>
              )}
              <div className="text-center border-l border-gray-200 pl-4">
                <div className="text-[11px] text-japhub-gray-medium flex items-center gap-1 whitespace-nowrap">
                  <Calendar className="w-3 h-3" strokeWidth={2} />
                  {new Date(form.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </div>
              </div>
            </div>

            {/* Actions — botões flat, bordas consistentes */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                onClick={() => navigate(`/forms/${form.id}/inbox`)}
                className="relative flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-japhub-text hover:border-japhub-gray-medium hover:bg-japhub-gray-light transition-colors text-xs font-semibold"
              >
                <Inbox className="w-3 h-3" strokeWidth={2} />
                <span className="hidden sm:inline">Inbox</span>
                {stats.unread > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-japhub-gray-dark text-white rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white px-1">
                    {stats.unread > 99 ? '99+' : stats.unread}
                  </span>
                )}
              </button>
              <button
                onClick={() => navigate(`/forms/${form.id}/table`)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-japhub-text hover:border-japhub-gray-medium hover:bg-japhub-gray-light transition-colors text-xs font-semibold"
              >
                <Table className="w-3 h-3" strokeWidth={2} />
                <span className="hidden sm:inline">Tabela</span>
              </button>
              <button
                onClick={() => navigate(`/forms/builder/${form.id}`)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-japhub-gray-dark text-white hover:bg-japhub-black transition-colors text-xs font-semibold"
              >
                <Edit className="w-3 h-3" strokeWidth={2} />
                <span className="hidden sm:inline">Editar</span>
              </button>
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
  forms, getStats, navigate,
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
          whileHover={{ y: -1 }}
          className="bg-white rounded-lg border border-gray-200 flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer"
        >
          {/* Barra de status — cor sólida, design system */}
          <div className={`h-1 ${form.isPublished ? 'bg-japhub-gray-dark' : 'bg-gray-200'}`} />

          <div className="p-4 flex flex-col flex-1 gap-3">
            {/* Title row */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${form.isPublished ? 'bg-japhub-gray-dark text-white' : 'bg-japhub-gray-light text-japhub-gray-medium'}`}>
                  <FileText className="w-5 h-5" strokeWidth={2} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-japhub-text text-sm leading-tight line-clamp-2">{form.title}</h3>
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
              ? <p className="text-xs text-japhub-gray-medium line-clamp-2 -mt-1">{form.description}</p>
              : <p className="text-xs text-gray-300 italic -mt-1">Sem descrição</p>
            }

            {/* Badges — paleta Japurá */}
            <div className="flex items-center gap-2 flex-wrap">
              {form.isPublished
                ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-success-50 text-success-700 border border-success-200"><CheckCircle className="w-3 h-3" strokeWidth={2} />Publicado</span>
                : <span className="badge-neutral text-[11px]"><Clock className="w-3 h-3 inline mr-0.5" strokeWidth={2} />Rascunho</span>
              }
              {!hasFields && (
                <span className="badge-danger text-[11px]"><AlertCircle className="w-3 h-3 inline mr-0.5" strokeWidth={2} />Sem campos</span>
              )}
              <span className="text-[11px] text-japhub-gray-medium font-medium ml-auto tabular-nums">
                {form.formSchema?.fields?.length || 0} campo{(form.formSchema?.fields?.length || 0) !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Stats — cores sólidas */}
            <div className="grid grid-cols-3 gap-2 py-2 border-y border-gray-100">
              <div className="text-center">
                <div className="text-sm font-bold text-japhub-text tabular-nums">{stats.total}</div>
                <div className="text-[10px] text-japhub-gray-medium uppercase font-semibold tracking-wide">envios</div>
              </div>
              <div className="text-center border-x border-gray-100">
                <div className="text-sm font-bold text-japhub-text tabular-nums">{stats.unread}</div>
                <div className="text-[10px] text-japhub-gray-medium uppercase font-semibold tracking-wide">não lidos</div>
              </div>
              <div className="text-center">
                <div className="text-sm font-bold text-warning-600 tabular-nums">{stats.pending}</div>
                <div className="text-[10px] text-japhub-gray-medium uppercase font-semibold tracking-wide">pendentes</div>
              </div>
            </div>

            {/* Date */}
            <div className="flex items-center gap-1 text-[11px] text-japhub-gray-medium">
              <Calendar className="w-3 h-3" strokeWidth={2} />
              Criado em {new Date(form.createdAt).toLocaleDateString('pt-BR')}
            </div>

            {/* Actions — botões flat */}
            <div className="grid grid-cols-2 gap-1.5 mt-auto">
              <button
                onClick={() => navigate(`/forms/builder/${form.id}`)}
                className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-japhub-gray-dark text-white hover:bg-japhub-black transition-colors text-xs font-semibold"
              >
                <Edit className="w-3 h-3" strokeWidth={2} /> Editar
              </button>
              <button
                onClick={() => navigate(`/forms/${form.id}/inbox`)}
                className="relative flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-japhub-text hover:bg-japhub-gray-light transition-colors text-xs font-semibold"
              >
                <Inbox className="w-3.5 h-3.5" strokeWidth={2} /> Inbox
                {stats.unread > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] bg-japhub-gray-dark text-white rounded-full text-[9px] font-bold flex items-center justify-center border border-white px-1">
                    {stats.unread > 99 ? '99+' : stats.unread}
                  </span>
                )}
              </button>
              <button
                onClick={() => navigate(`/forms/${form.id}/table`)}
                className="col-span-2 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-gray-200 bg-white text-japhub-text hover:bg-japhub-gray-light transition-colors text-xs font-semibold"
              >
                <Table className="w-3.5 h-3.5" strokeWidth={2} /> Ver tabela de respostas
              </button>
            </div>
          </div>
        </motion.div>
      );
    })}
  </div>
);
