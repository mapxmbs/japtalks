import { useState, useEffect, useMemo, forwardRef, useImperativeHandle, type Ref } from 'react';
import {
  TrendingUp, TrendingDown, Users, UserPlus, Pencil, Trash2, Shield,
  X, LayoutGrid, List, Mail, Briefcase, Eye, EyeOff, Save,
} from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import { CollaboratorDetail } from './CollaboratorDetail';
import type { CollaboratorDetailData } from './CollaboratorDetail';
import { LoadingView } from '../../../components/ui/LoadingView';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';

type PermissionKey = 'viewReports' | 'editCollectors' | 'manageMetas' | 'accessAudit' | 'exportData';

interface MemberForm {
  name: string;
  email: string;
  role: 'admin' | 'cobrador' | 'viewer';
  permissions: Record<PermissionKey, boolean>;
}

const EMPTY_FORM: MemberForm = { name: '', email: '', role: 'cobrador', permissions: { viewReports: true, editCollectors: false, manageMetas: false, accessAudit: false, exportData: true } };

const PERM_LABELS: { key: PermissionKey; label: string }[] = [
  { key: 'viewReports', label: 'Visualizar Relatórios' },
  { key: 'editCollectors', label: 'Editar Cobradores' },
  { key: 'manageMetas', label: 'Gerenciar Metas' },
  { key: 'accessAudit', label: 'Acessar Auditoria' },
  { key: 'exportData', label: 'Exportar Dados' },
];

const MOCK_COLLABORATORS: CollaboratorDetailData[] = [
  { id: '1', name: 'Maria Santos', avatar: 'MS', performance: 92, performanceLevel: 'Excelente', meta: 150_000, collected: 138_000, totalCalls: 245, successRate: 78, pendingTitles: 12 },
  { id: '2', name: 'João Pereira', avatar: 'JP', performance: 85, performanceLevel: 'Ótimo', meta: 120_000, collected: 102_000, totalCalls: 198, successRate: 72, pendingTitles: 18 },
  { id: '3', name: 'Ana Costa', avatar: 'AC', performance: 76, performanceLevel: 'Bom', meta: 100_000, collected: 76_000, totalCalls: 167, successRate: 65, pendingTitles: 24 },
  { id: '4', name: 'Carlos Mendes', avatar: 'CM', performance: 68, performanceLevel: 'Bom', meta: 130_000, collected: 88_400, totalCalls: 210, successRate: 60, pendingTitles: 31 },
  { id: '5', name: 'Fernanda Lopes', avatar: 'FL', performance: 45, performanceLevel: 'Ruim', meta: 110_000, collected: 49_500, totalCalls: 134, successRate: 42, pendingTitles: 45 },
  { id: '6', name: 'Roberto Almeida', avatar: 'RA', performance: 95, performanceLevel: 'Excelente', meta: 160_000, collected: 152_000, totalCalls: 278, successRate: 82, pendingTitles: 8 },
];

export interface CollaboratorsRef {
  openAdd: () => void;
  viewMode: 'grid' | 'list';
  setViewMode: (m: 'grid' | 'list') => void;
  count: number;
  isDetailView: boolean;
}

interface CollaboratorsPanelProps {
  onBack?: () => void;
  embedded?: boolean;
  parentSearch?: string;
  parentViewMode?: 'grid' | 'list';
  onDetailViewChange?: (isDetail: boolean) => void;
}

const INPUT_CLS = 'h-9 w-full rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm text-japhub-black focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15';

export const CollaboratorsPanel = forwardRef(function CollaboratorsPanel(
  { onBack, embedded = false, parentSearch, parentViewMode, onDetailViewChange }: CollaboratorsPanelProps,
  ref: Ref<CollaboratorsRef>,
) {
  const [collaborators, setCollaborators] = useState<CollaboratorDetailData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCollaborator, setSelectedCollaborator] = useState<CollaboratorDetailData | null>(null);
  const [search, setSearch] = useState('');
  const [internalViewMode, setInternalViewMode] = useState<'grid' | 'list'>('grid');
  const viewMode = embedded && parentViewMode ? parentViewMode : internalViewMode;
  const setViewMode = setInternalViewMode;
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showPermModal, setShowPermModal] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<MemberForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  const effectiveSearch = embedded ? (parentSearch ?? '') : search;

  useEffect(() => {
    japreceiveApi
      .getCobradoresResumo()
      .then((data) => setCollaborators(data.length === 0 ? MOCK_COLLABORATORS : data))
      .catch(() => setCollaborators(MOCK_COLLABORATORS))
      .finally(() => setLoading(false));
  }, []);

  useImperativeHandle(ref, () => ({
    openAdd: () => setShowAddModal(true),
    viewMode,
    setViewMode,
    count: collaborators.length,
    isDetailView: selectedCollaborator !== null,
  }), [viewMode, collaborators.length, selectedCollaborator]);

  useEffect(() => {
    onDetailViewChange?.(selectedCollaborator !== null);
  }, [selectedCollaborator, onDetailViewChange]);

  const filteredCollaborators = useMemo(() => {
    if (!effectiveSearch) return collaborators;
    const term = effectiveSearch.toLowerCase();
    return collaborators.filter(c => c.name.toLowerCase().includes(term));
  }, [effectiveSearch, collaborators]);

  const getPerformanceColor = (level: string) => {
    switch (level) {
      case 'Excelente': return 'bg-success-100 text-success-800 border-success-300';
      case 'Ótimo': return 'bg-info-100 text-info-800 border-info-300';
      case 'Bom': return 'bg-warning-100 text-warning-800 border-warning-300';
      case 'Ruim': return 'bg-error-100 text-error-800 border-error-300';
      default: return 'bg-japhub-gray-light text-japhub-black border-japhub-gray-light';
    }
  };

  const getProgressBarColor = (performance: number) => {
    if (performance >= 100) return 'bg-success-500';
    if (performance >= 80) return 'bg-info-500';
    if (performance >= 60) return 'bg-warning-500';
    return 'bg-error-500';
  };

  const handleAdd = () => {
    const initials = editForm.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??';
    const newCollab: CollaboratorDetailData = {
      id: String(Date.now()),
      name: editForm.name || 'Novo Membro',
      avatar: initials,
      performance: 0,
      performanceLevel: 'Ruim',
      meta: 0,
      collected: 0,
      totalCalls: 0,
      successRate: 0,
      pendingTitles: 0,
    };
    setCollaborators(prev => [newCollab, ...prev]);
    setShowAddModal(false);
    setEditForm(EMPTY_FORM);
  };

  const handleEdit = () => {
    if (!editingId) return;
    setCollaborators(prev => prev.map(c => c.id === editingId ? { ...c, name: editForm.name || c.name, avatar: editForm.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || c.avatar } : c));
    setShowEditModal(false);
    setEditingId(null);
    setEditForm(EMPTY_FORM);
  };

  const handleDelete = (id: string) => {
    setCollaborators(prev => prev.filter(c => c.id !== id));
    setShowDeleteConfirm(null);
  };

  const openEditFor = (c: CollaboratorDetailData) => {
    setEditingId(c.id);
    setEditForm({ name: c.name, email: '', role: 'cobrador', permissions: EMPTY_FORM.permissions });
    setShowEditModal(true);
  };

  if (selectedCollaborator) {
    return (
      <CollaboratorDetail
        collaborator={selectedCollaborator}
        onBack={() => setSelectedCollaborator(null)}
        embedded={embedded}
      />
    );
  }

  const cardGrid = (
    <div className={clsx(viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3' : 'space-y-2')}>
      {!loading && filteredCollaborators.map((collaborator) => {
        const metaPct = collaborator.meta > 0 ? (collaborator.collected / collaborator.meta) * 100 : 0;
        const metaPctClamped = Math.min(metaPct, 100);

        if (viewMode === 'list') {
          return (
            <div key={collaborator.id} className="bg-white rounded-xl border border-japhub-gray-medium/15 px-4 py-3 flex items-center gap-4 hover:border-japhub-gray-medium/30 transition-all group">
              <div className="w-9 h-9 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-sm shrink-0">{collaborator.avatar}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-japhub-black truncate">{collaborator.name}</p>
                <span className={clsx('inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium border', getPerformanceColor(collaborator.performanceLevel))}>{collaborator.performanceLevel}</span>
              </div>
              <div className="hidden md:flex items-center gap-6 text-sm">
                <div><span className="text-japhub-gray-medium">Meta</span> <span className="ml-1 font-semibold tabular-nums">{metaPct.toFixed(0)}%</span></div>
                <div><span className="text-japhub-gray-medium">Ligações</span> <span className="ml-1 font-semibold tabular-nums">{collaborator.totalCalls}</span></div>
                <div><span className="text-japhub-gray-medium">Sucesso</span> <span className="ml-1 font-semibold tabular-nums">{collaborator.successRate}%</span></div>
              </div>
              <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <button type="button" onClick={() => setSelectedCollaborator(collaborator)} className="p-1.5 rounded-lg hover:bg-japhub-gray-light" title="Ver detalhes"><Eye className="w-3.5 h-3.5 text-japhub-gray-medium" /></button>
                <button type="button" onClick={() => openEditFor(collaborator)} className="p-1.5 rounded-lg hover:bg-japhub-gray-light" title="Editar"><Pencil className="w-3.5 h-3.5 text-japhub-gray-medium" /></button>
                <button type="button" onClick={() => setShowPermModal(collaborator.id)} className="p-1.5 rounded-lg hover:bg-japhub-gray-light" title="Permissões"><Shield className="w-3.5 h-3.5 text-japhub-gray-medium" /></button>
                <button type="button" onClick={() => setShowDeleteConfirm(collaborator.id)} className="p-1.5 rounded-lg hover:bg-error-50" title="Excluir"><Trash2 className="w-3.5 h-3.5 text-error-600" /></button>
              </div>
            </div>
          );
        }

        return (
          <div key={collaborator.id} className="bg-white rounded-xl border border-japhub-gray-medium/15 px-4 py-3.5 hover:border-japhub-gray-medium/30 transition-all group text-left relative">
            <div className="absolute top-2 right-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button type="button" onClick={() => openEditFor(collaborator)} className="p-1 rounded hover:bg-japhub-gray-light" title="Editar"><Pencil className="w-3 h-3 text-japhub-gray-medium" /></button>
              <button type="button" onClick={() => setShowPermModal(collaborator.id)} className="p-1 rounded hover:bg-japhub-gray-light" title="Permissões"><Shield className="w-3 h-3 text-japhub-gray-medium" /></button>
              <button type="button" onClick={() => setShowDeleteConfirm(collaborator.id)} className="p-1 rounded hover:bg-error-50" title="Excluir"><Trash2 className="w-3 h-3 text-error-600" /></button>
            </div>
            <button type="button" onClick={() => setSelectedCollaborator(collaborator)} className="w-full text-left">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-sm shrink-0">{collaborator.avatar}</div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-japhub-black truncate">{collaborator.name}</h3>
                  <span className={clsx('inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium border', getPerformanceColor(collaborator.performanceLevel))}>{collaborator.performanceLevel}</span>
                </div>
                <div className="flex items-center gap-1 text-right shrink-0">
                  <span className="text-xl font-bold text-japhub-black tabular-nums">{collaborator.performance}%</span>
                  {collaborator.performance >= 60 ? <TrendingUp className="w-3.5 h-3.5 text-success-600" /> : <TrendingDown className="w-3.5 h-3.5 text-error-600" />}
                </div>
              </div>
              <div className="mb-3">
                <div className="flex justify-between items-baseline mb-1">
                  <span className="text-xs text-japhub-gray-medium">Meta</span>
                  <span className="text-xs font-semibold text-japhub-black tabular-nums">{metaPct.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden">
                  <div className={clsx('h-full rounded-full transition-all duration-500', getProgressBarColor(collaborator.performance))} style={{ width: `${metaPctClamped}%` }} />
                </div>
                <div className="flex justify-between mt-0.5">
                  <span className="text-xs text-japhub-gray-medium tabular-nums">R$ {collaborator.collected.toLocaleString('pt-BR')}</span>
                  <span className="text-xs text-japhub-gray-medium tabular-nums">R$ {collaborator.meta.toLocaleString('pt-BR')}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 pt-2.5 border-t border-japhub-gray-light text-xs">
                <div><span className="text-japhub-gray-medium">Ligações</span> <span className="ml-1 font-semibold tabular-nums">{collaborator.totalCalls}</span></div>
                <div><span className="text-japhub-gray-medium">Sucesso</span> <span className="ml-1 font-semibold tabular-nums">{collaborator.successRate}%</span></div>
                <div><span className="text-japhub-gray-medium">Pendentes</span> <span className="ml-1 font-semibold tabular-nums">{collaborator.pendingTitles}</span></div>
                <span className="ml-auto text-japhub-gray-medium group-hover:text-japhub-black transition-colors">→</span>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );

  const modals = (
    <>
      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-xl max-w-md w-full shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-japhub-gray-light">
              <div className="flex items-center gap-2"><UserPlus className="w-5 h-5 text-japhub-gray-dark" /><h3 className="text-base font-bold text-japhub-black">Adicionar Membro</h3></div>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light"><X className="w-4 h-4 text-japhub-gray-medium" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div><label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Nome</label><input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className={INPUT_CLS} placeholder="Nome completo" /></div>
              <div><label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">E-mail</label><input value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} className={INPUT_CLS} placeholder="email@empresa.com" type="email" /></div>
              <div>
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Perfil</label>
                <select value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as MemberForm['role'] }))} className={INPUT_CLS}>
                  <option value="admin">Administrador</option>
                  <option value="cobrador">Cobrador</option>
                  <option value="viewer">Visualizador</option>
                </select>
              </div>
              <div>
                <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Permissões</p>
                {PERM_LABELS.map(p => (
                  <label key={p.key} className="flex items-center justify-between py-1.5">
                    <span className="text-sm text-japhub-black">{p.label}</span>
                    <button type="button" onClick={() => setEditForm(f => ({ ...f, permissions: { ...f.permissions, [p.key]: !f.permissions[p.key] } }))} className={clsx('w-9 h-5 rounded-full transition-colors relative', editForm.permissions[p.key] ? 'bg-japhub-gray-dark' : 'bg-zinc-300')}>
                      <div className={clsx('absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform', editForm.permissions[p.key] ? 'translate-x-4' : 'translate-x-0.5')} />
                    </button>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 pb-5">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-japhub-gray-medium border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light">Cancelar</button>
              <button type="button" onClick={handleAdd} className="px-4 py-2 text-sm font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-japhub-black">Adicionar</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowEditModal(false)}>
          <div className="bg-white rounded-xl max-w-md w-full shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-japhub-gray-light">
              <div className="flex items-center gap-2"><Pencil className="w-5 h-5 text-japhub-gray-dark" /><h3 className="text-base font-bold text-japhub-black">Editar Perfil</h3></div>
              <button type="button" onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light"><X className="w-4 h-4 text-japhub-gray-medium" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div><label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Nome</label><input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className={INPUT_CLS} /></div>
              <div><label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">E-mail</label><input value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} className={INPUT_CLS} type="email" /></div>
              <div>
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Perfil</label>
                <select value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as MemberForm['role'] }))} className={INPUT_CLS}>
                  <option value="admin">Administrador</option>
                  <option value="cobrador">Cobrador</option>
                  <option value="viewer">Visualizador</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 pb-5">
              <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-sm font-medium text-japhub-gray-medium border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light">Cancelar</button>
              <button type="button" onClick={handleEdit} className="px-4 py-2 text-sm font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-japhub-black flex items-center gap-1.5"><Save className="w-3.5 h-3.5" />Salvar</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowDeleteConfirm(null)}>
          <div className="bg-white rounded-xl max-w-sm w-full shadow-xl p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-10 h-10 rounded-full bg-error-50 flex items-center justify-center"><Trash2 className="w-5 h-5 text-error-600" /></div>
              <h3 className="text-base font-bold text-japhub-black">Excluir colaborador?</h3>
            </div>
            <p className="text-sm text-japhub-gray-medium mb-4">Esta ação não pode ser desfeita. O colaborador será removido permanentemente.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 text-sm font-medium text-japhub-gray-medium border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light">Cancelar</button>
              <button type="button" onClick={() => handleDelete(showDeleteConfirm)} className="px-4 py-2 text-sm font-medium text-white bg-error-600 rounded-lg hover:bg-error-700">Excluir</button>
            </div>
          </div>
        </div>
      )}

      {/* Permissions Modal */}
      {showPermModal && (() => {
        const c = collaborators.find(x => x.id === showPermModal);
        if (!c) return null;
        return (
          <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowPermModal(null)}>
            <div className="bg-white rounded-xl max-w-md w-full shadow-xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between p-5 border-b border-japhub-gray-light">
                <div className="flex items-center gap-2"><Shield className="w-5 h-5 text-japhub-gray-dark" /><h3 className="text-base font-bold text-japhub-black">Permissões — {c.name}</h3></div>
                <button type="button" onClick={() => setShowPermModal(null)} className="p-1 rounded-lg hover:bg-japhub-gray-light"><X className="w-4 h-4 text-japhub-gray-medium" /></button>
              </div>
              <div className="p-5">
                {PERM_LABELS.map(p => (
                  <div key={p.key} className="flex items-center justify-between py-2.5 border-b border-japhub-gray-light last:border-0">
                    <span className="text-sm text-japhub-black">{p.label}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success-700"><Eye className="w-3.5 h-3.5" /> Ativo</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-end px-5 pb-5">
                <button type="button" onClick={() => setShowPermModal(null)} className="px-4 py-2 text-sm font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-japhub-black">Fechar</button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );

  const content = (
    <>
      {loading && <LoadingView inline />}
      {cardGrid}
      {modals}
    </>
  );

  if (embedded) return content;

  const pillBtn = clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar colaborador..."
          searchValue={search}
          onSearchChange={setSearch}
          rightActions={
            <div className="flex items-center gap-1.5">
              <div className="flex items-center rounded-lg border border-japhub-gray-medium/15 overflow-hidden">
                <button type="button" onClick={() => setViewMode('grid')} className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', viewMode === 'grid' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')} title="Grid"><LayoutGrid className="w-4 h-4" strokeWidth={2} /></button>
                <button type="button" onClick={() => setViewMode('list')} className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', viewMode === 'list' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')} title="Lista"><List className="w-4 h-4" strokeWidth={2} /></button>
              </div>
              <button type="button" onClick={() => setShowAddModal(true)} className={pillBtn}>
                <UserPlus className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Adicionar</span>
              </button>
            </div>
          }
        />
      }
    >
      {content}
    </JappayPageScaffold>
  );
});
