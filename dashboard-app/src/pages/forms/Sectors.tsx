import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Building2,
  FileText,
  Users,
  Search,
  X,
  UserPlus,
  Calendar,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import {
  Sector,
  SectorDetail,
  SectorMember,
  SearchUser,
  sectorService,
  CreateSectorData,
  UpdateSectorData,
} from '../../services/sectorService';
import {
  PageTransition,
  EmptyState,
  FormCardSkeletonGrid,
} from '../../components/ui';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import { PageToolbar } from '@japhub/shared';
import toast from 'react-hot-toast';

export const Sectors: React.FC = () => {
  const { user } = useAuth();
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'inactive'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSector, setEditingSector] = useState<Sector | null>(null);
  const [viewingSectorId, setViewingSectorId] = useState<string | null>(null);

  useEffect(() => {
    loadSectors();
  }, []);

  const loadSectors = async () => {
    try {
      setIsLoading(true);
      const sectorsData = await sectorService.getSectors(true);
      setSectors(sectorsData);
    } catch (error: any) {
      console.error('Erro ao carregar setores:', error);
      toast.error(error?.message || 'Erro ao carregar setores');
      setSectors([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSector = async (data: CreateSectorData) => {
    try {
      const newSector = await sectorService.createSector(data);
      setSectors(prev => [newSector, ...prev]);
      setShowCreateModal(false);
      toast.success('Setor criado com sucesso!');
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao criar setor');
    }
  };

  const handleUpdateSector = async (id: string, data: UpdateSectorData) => {
    try {
      const updatedSector = await sectorService.updateSector(id, data);
      setSectors(prev => prev.map(s => (s.id === id ? updatedSector : s)));
      setEditingSector(null);
      toast.success('Setor atualizado com sucesso!');
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao atualizar setor');
    }
  };

  const handleDeleteSector = async (id: string, name: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o setor "${name}"?\n\nEsta ação não pode ser desfeita.`)) return;
    try {
      await sectorService.deleteSector(id);
      setSectors(prev => prev.filter(s => s.id !== id));
      toast.success('Setor excluído com sucesso!');
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao excluir setor');
    }
  };

  const handleToggleSector = async (id: string) => {
    try {
      const updatedSector = await sectorService.toggleSector(id);
      setSectors(prev => prev.map(s => (s.id === id ? updatedSector : s)));
      toast.success(`Setor ${updatedSector.isActive ? 'ativado' : 'desativado'} com sucesso!`);
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao alterar status do setor');
    }
  };

  const filteredSectors = sectors
    .filter((s) => {
      if (activeFilter === 'inactive' && s.isActive) return false;
      const term = searchTerm.toLowerCase();
      return (
        s.name.toLowerCase().includes(term) ||
        (s.description && s.description.toLowerCase().includes(term))
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));

  const toolbarFilters = [
    { id: 'all', label: 'Todos', icon: Building2 as any },
    { id: 'inactive', label: 'Inativos', icon: EyeOff as any },
  ];

  return (
    <PageTransition>
      <DashboardLayout
        user={user}
        header={
          <PageHeader
            variant="screen"
            title="Setores"
            description="Gerencie os setores e departamentos da organização"
          />
        }
      >
        <PageToolbar
          filters={toolbarFilters}
          activeFilter={activeFilter}
          onFilterChange={(id) => setActiveFilter(id as 'all' | 'inactive')}
          showPrimaryAction
          primaryActionIcon={Plus as any}
          primaryActionLabel="Novo Setor"
          onPrimaryAction={() => setShowCreateModal(true)}
          searchPlaceholder="Buscar setores..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
        />

        <div className="mt-4">
          {isLoading ? (
            <FormCardSkeletonGrid count={6} />
          ) : filteredSectors.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={searchTerm ? 'Nenhum setor encontrado' : 'Nenhum setor cadastrado'}
              description={searchTerm ? 'Tente ajustar os filtros de busca' : 'Comece criando seu primeiro setor'}
              action={
                !searchTerm
                  ? { label: 'Criar Primeiro Setor', onClick: () => setShowCreateModal(true), icon: Plus }
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSectors.map((sector, index) => (
                <motion.div
                  key={sector.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.03, ease: [0.4, 0, 0.2, 1] }}
                  className="group bg-white rounded-2xl shadow-card overflow-hidden transition-all duration-200 hover:shadow-lg cursor-pointer flex flex-col"
                  onClick={() => setViewingSectorId(sector.id)}
                >
                  <div className="h-1.5 w-full" style={{ backgroundColor: sector.color || '#3B82F6' }} />

                  <div className="p-5 flex flex-col h-full">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-11 w-11 rounded-xl flex items-center justify-center font-semibold text-base shrink-0 text-white shadow-sm"
                          style={{ backgroundColor: sector.color || '#3B82F6' }}
                        >
                          {sector.icon ? (
                            <span className="text-xl leading-none">{sector.icon}</span>
                          ) : (
                            <span>{sector.name.charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-zinc-900 truncate">{sector.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-sm font-medium ${
                                sector.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${sector.isActive ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                              {sector.isActive ? 'Ativo' : 'Inativo'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button onClick={() => setEditingSector(sector)} className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors duration-200" title="Editar setor">
                          <Edit className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button onClick={() => handleToggleSector(sector.id)} className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors duration-200" title={sector.isActive ? 'Desativar setor' : 'Ativar setor'}>
                          {sector.isActive ? <EyeOff className="h-4 w-4" strokeWidth={2} /> : <Eye className="h-4 w-4" strokeWidth={2} />}
                        </button>
                        <button onClick={() => handleDeleteSector(sector.id, sector.name)} className="p-2 rounded-lg text-zinc-500 hover:bg-red-50 hover:text-red-600 transition-colors duration-200" title="Excluir setor">
                          <Trash2 className="h-4 w-4" strokeWidth={2} />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-zinc-500 mb-3 line-clamp-2 pl-14 min-h-[40px]">
                      {sector.description || '\u00A0'}
                    </p>

                    <div className="flex items-center justify-between text-sm text-zinc-500 pt-3 border-t border-zinc-100 mt-auto">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-4 w-4 shrink-0" strokeWidth={2} />
                          <span>{sector._count?.forms ?? 0} formulários</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users className="h-4 w-4 shrink-0" strokeWidth={2} />
                          <span>{sector._count?.members ?? 0} membros</span>
                        </div>
                      </div>
                      <span className="text-sm tabular-nums">
                        {new Date(sector.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {showCreateModal && (
          <SectorModal
            onClose={() => setShowCreateModal(false)}
            onSave={(data) => handleCreateSector(data as CreateSectorData)}
            title="Criar Novo Setor"
          />
        )}

        {editingSector && (
          <SectorModal
            sector={editingSector}
            onClose={() => setEditingSector(null)}
            onSave={(data) => handleUpdateSector(editingSector.id, data)}
            onMembersChange={loadSectors}
            title="Editar Setor"
          />
        )}

        {viewingSectorId && (
          <SectorDetailModal
            sectorId={viewingSectorId}
            onClose={() => setViewingSectorId(null)}
            onEdit={(sector) => { setViewingSectorId(null); setEditingSector(sector); }}
          />
        )}
      </DashboardLayout>
    </PageTransition>
  );
};

// ─── Detail Modal ───

interface SectorDetailModalProps {
  sectorId: string;
  onClose: () => void;
  onEdit: (sector: Sector) => void;
}

const SectorDetailModal: React.FC<SectorDetailModalProps> = ({ sectorId, onClose, onEdit }) => {
  const [detail, setDetail] = useState<SectorDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await sectorService.getSector(sectorId);
        setDetail(data);
      } catch (error: any) {
        toast.error(error?.message || 'Erro ao carregar setor');
        onClose();
      } finally {
        setLoading(false);
      }
    })();
  }, [sectorId]);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[1000]">
      <motion.div
        className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      >
        {loading || !detail ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-zinc-300 border-t-zinc-600 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between gap-4 mb-6 pb-5 border-b border-zinc-100">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white font-semibold shadow-sm"
                  style={{ backgroundColor: detail.color || '#3B82F6' }}
                >
                  {detail.icon ? (
                    <span className="text-2xl leading-none">{detail.icon}</span>
                  ) : (
                    <span className="text-base">{detail.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-zinc-900 tracking-tight truncate">{detail.name}</h2>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-sm font-medium mt-0.5 ${
                      detail.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${detail.isActive ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                    {detail.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onEdit(detail)}
                  className="p-2.5 rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                  title="Editar"
                >
                  <Edit className="h-5 w-5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2.5 rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                  aria-label="Fechar"
                >
                  <X className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Info */}
            {detail.description && (
              <p className="text-base text-zinc-600 mb-4">{detail.description}</p>
            )}

              <div className="flex items-center gap-4 text-sm text-zinc-500 mb-6">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" strokeWidth={2} />
                <span>Criado em {new Date(detail.createdAt).toLocaleDateString('pt-BR')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 rounded-full border-2 border-zinc-300" style={{ backgroundColor: detail.color }} />
                <span className="font-mono">{detail.color}</span>
              </div>
            </div>

            {/* Formulários */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                  <FileText className="w-4 h-4" strokeWidth={2} />
                  Formulários
                </h3>
                <span className="text-sm text-zinc-400">{(detail.forms ?? []).length}</span>
              </div>

              {(detail.forms ?? []).length === 0 ? (
                <div className="text-sm text-zinc-400 text-center py-6 bg-zinc-50 rounded-xl">
                  Nenhum formulário vinculado
                </div>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {(detail.forms ?? []).map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-zinc-50 hover:bg-zinc-100 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-zinc-400 shrink-0" strokeWidth={2} />
                        <span className="text-sm font-medium text-zinc-900 truncate">{f.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-sm font-medium ${
                            f.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {f.isPublished ? (
                            <><CheckCircle className="w-3 h-3" strokeWidth={2} /> Publicado</>
                          ) : (
                            <><AlertCircle className="w-3 h-3" strokeWidth={2} /> Rascunho</>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Membros */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                  <Users className="w-4 h-4" strokeWidth={2} />
                  Membros
                </h3>
                <span className="text-sm text-zinc-400">{(detail.members ?? []).length}</span>
              </div>

              {(detail.members ?? []).length === 0 ? (
                <div className="text-sm text-zinc-400 text-center py-6 bg-zinc-50 rounded-xl">
                  Nenhum membro adicionado
                </div>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {(detail.members ?? []).map((m) => (
                    <div key={m.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-zinc-50 hover:bg-zinc-100 transition-colors">
                      <UserAvatar name={m.user.name} picture={m.user.picture} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-zinc-900 truncate">{m.user.name}</div>
                        <div className="text-sm text-zinc-500 truncate">{m.role}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 pt-5 mt-6 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => onEdit(detail)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm"
              >
                <Edit className="w-4 h-4" strokeWidth={2} />
                Editar Setor
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

// ─── Edit/Create Modal ───

interface SectorModalProps {
  sector?: Sector;
  onClose: () => void;
  onSave: (data: CreateSectorData | UpdateSectorData) => void;
  onMembersChange?: () => void;
  title: string;
}

const SectorModal: React.FC<SectorModalProps> = ({ sector, onClose, onSave, onMembersChange, title }) => {
  const [formData, setFormData] = useState({
    name: sector?.name || '',
    description: sector?.description || '',
    color: sector?.color || '#3B82F6',
    icon: sector?.icon || '',
  });

  const [members, setMembers] = useState<SectorMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [addingRole, setAddingRole] = useState<{ user: SearchUser; role: string } | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const isEditMode = !!sector;

  useEffect(() => {
    if (isEditMode && sector) {
      loadMembers(sector.id);
    }
  }, [sector?.id]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const loadMembers = async (sectorId: string) => {
    try {
      setLoadingMembers(true);
      const data = await sectorService.getSectorMembers(sectorId);
      setMembers(data);
    } catch (error: any) {
      console.error('Erro ao carregar membros:', error);
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleSearchUsers = useCallback((query: string) => {
    setUserSearch(query);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (query.trim().length < 2) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }
    searchTimerRef.current = setTimeout(async () => {
      try {
        setSearchingUsers(true);
        const results = await sectorService.searchUsers(query);
        const memberIds = new Set(members.map((m) => m.userId));
        setSearchResults(results.filter((u) => !memberIds.has(u.id)));
        setShowSearchDropdown(true);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchingUsers(false);
      }
    }, 300);
  }, [members]);

  const handleSelectUser = (user: SearchUser) => {
    setAddingRole({ user, role: '' });
    setUserSearch('');
    setSearchResults([]);
    setShowSearchDropdown(false);
  };

  const handleConfirmAddMember = async () => {
    if (!addingRole || !sector || !addingRole.role.trim()) {
      toast.error('Informe a função do membro');
      return;
    }
    try {
      const member = await sectorService.addSectorMember(sector.id, addingRole.user.id, addingRole.role.trim());
      setMembers((prev) => [...prev, member]);
      setAddingRole(null);
      onMembersChange?.();
      toast.success('Membro adicionado!');
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao adicionar membro');
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!sector) return;
    try {
      await sectorService.removeSectorMember(sector.id, userId);
      setMembers((prev) => prev.filter((m) => m.userId !== userId));
      onMembersChange?.();
      toast.success('Membro removido');
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao remover membro');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Nome do setor é obrigatório');
      return;
    }
    onSave(formData);
  };

  const predefinedColors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6B7280',
  ];

  const inputClass =
    'w-full rounded-xl px-3 py-2.5 border border-zinc-200 bg-white text-zinc-900 placeholder:text-zinc-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1';

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[1000]">
      <motion.div
        className="relative overflow-hidden bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="relative z-10 p-6">
          <div className="flex items-center justify-between gap-4 mb-6 pb-5 border-b border-zinc-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-zinc-900 flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-white" strokeWidth={2} />
              </div>
              <h2 className="text-xl font-bold text-zinc-900 tracking-tight truncate">{title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors shrink-0"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-zinc-700 mb-1.5 block">
                Nome do Setor <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={inputClass}
                placeholder="Ex: Logística, Financeiro, Comercial"
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium text-zinc-700 mb-1.5 block">Descrição</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className={`${inputClass} min-h-[88px] resize-y`}
                placeholder="Descrição opcional do setor"
                rows={3}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-zinc-700 mb-1.5 block">Cor de Identificação</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-11 w-14 rounded-xl border-2 border-zinc-200 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className={`${inputClass} flex-1 font-mono text-sm`}
                  placeholder="#3B82F6"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {predefinedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-8 h-8 rounded-full border-2 transition-all duration-200 ${
                      formData.color === color
                        ? 'border-zinc-900 ring-2 ring-zinc-900/30 ring-offset-2'
                        : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Cor ${color}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-zinc-700 mb-1.5 block">Ícone (opcional)</label>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl flex items-center justify-center bg-zinc-100 shrink-0">
                  {formData.icon ? (
                    <span className="text-2xl leading-none">{formData.icon}</span>
                  ) : (
                    <span className="font-semibold text-base text-zinc-500">
                      {formData.name.charAt(0).toUpperCase() || '?'}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className={`${inputClass} flex-1`}
                  placeholder="Ex: emoji ou sigla"
                  maxLength={2}
                />
              </div>
              <p className="text-sm text-zinc-400 mt-1">
                Use um emoji para identificar o setor. Windows + . abre o seletor de emojis.
              </p>
            </div>

            {isEditMode && (
              <div className="pt-4 border-t border-zinc-100">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-zinc-700 flex items-center gap-2">
                    <Users className="w-4 h-4" strokeWidth={2} />
                    Membros do Setor
                  </label>
                  <span className="text-sm text-zinc-400">{members.length} membro{members.length !== 1 ? 's' : ''}</span>
                </div>

                <div className="relative mb-3" ref={searchRef}>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" strokeWidth={2} />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => handleSearchUsers(e.target.value)}
                      className={`${inputClass} pl-9`}
                      placeholder="Buscar usuário por nome ou email..."
                    />
                    {searchingUsers && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-600 rounded-full animate-spin" />
                      </div>
                    )}
                  </div>

                  <AnimatePresence>
                    {showSearchDropdown && searchResults.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.12 }}
                        className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl shadow-2xl z-20 overflow-hidden max-h-48 overflow-y-auto border border-zinc-100"
                      >
                        {searchResults.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => handleSelectUser(u)}
                            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-zinc-50 transition-colors"
                          >
                            <UserAvatar name={u.name} picture={u.picture} size={32} />
                            <div className="min-w-0 text-left">
                              <div className="font-medium text-zinc-900 truncate">{u.name}</div>
                              <div className="text-zinc-500 truncate">{u.email}</div>
                            </div>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <AnimatePresence>
                  {addingRole && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden mb-3"
                    >
                      <div className="bg-zinc-50 rounded-xl p-3 flex items-center gap-3">
                        <UserAvatar name={addingRole.user.name} picture={addingRole.user.picture} size={36} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-zinc-900 truncate">{addingRole.user.name}</div>
                          <input
                            type="text"
                            value={addingRole.role}
                            onChange={(e) => setAddingRole({ ...addingRole, role: e.target.value })}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleConfirmAddMember(); } }}
                            className="mt-1 w-full rounded-lg px-2.5 py-1.5 border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                            placeholder="Função (ex: Gerente, Analista...)"
                            autoFocus
                          />
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={handleConfirmAddMember} className="p-2 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 transition-colors" title="Confirmar">
                            <UserPlus className="w-4 h-4" strokeWidth={2} />
                          </button>
                          <button type="button" onClick={() => setAddingRole(null)} className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-200 transition-colors" title="Cancelar">
                            <X className="w-4 h-4" strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {loadingMembers ? (
                  <div className="flex items-center justify-center py-6">
                    <div className="w-5 h-5 border-2 border-zinc-300 border-t-zinc-600 rounded-full animate-spin" />
                  </div>
                ) : members.length === 0 ? (
                  <div className="text-sm text-zinc-400 text-center py-6">
                    Nenhum membro adicionado
                  </div>
                ) : (
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {members.map((m) => (
                      <div key={m.id} className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-zinc-50 transition-colors group/member">
                        <UserAvatar name={m.user.name} picture={m.user.picture} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-zinc-900 truncate">{m.user.name}</div>
                          <div className="text-sm text-zinc-500 truncate">{m.role}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.userId)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-600 transition-colors opacity-0 group-hover/member:opacity-100"
                          title="Remover membro"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-zinc-600 text-sm font-medium hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm"
              >
                {sector ? 'Atualizar' : 'Criar'} Setor
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

// ─── Avatar ───

const UserAvatar: React.FC<{ name: string; picture?: string | null; size?: number }> = ({ name, picture, size = 32 }) => {
  if (picture) {
    return (
      <img
        src={picture}
        alt={name}
        className="rounded-full shrink-0 object-cover"
        style={{ width: size, height: size }}
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div
      className="rounded-full bg-zinc-200 flex items-center justify-center shrink-0 text-zinc-600 font-semibold"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
};
