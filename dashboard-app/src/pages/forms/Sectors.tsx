import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Building2,
  FileText,
  Search,
  RefreshCw,
} from 'lucide-react';
import { Sector, sectorService, CreateSectorData, UpdateSectorData } from '../../services/sectorService';
import {
  PageTransition,
  Button,
  StatsCard,
  EmptyState,
  FormCardSkeletonGrid,
} from '../../components/ui';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import { icons } from '../../config/icons';
import toast from 'react-hot-toast';

export const Sectors: React.FC = () => {
  const { user } = useAuth();
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSector, setEditingSector] = useState<Sector | null>(null);

  // Carregar setores
  useEffect(() => {
    loadSectors();
  }, [showInactive]);

  const loadSectors = async () => {
    try {
      setIsLoading(true);
      const sectorsData = await sectorService.getSectors(showInactive);
      setSectors(sectorsData);
    } catch (error: any) {
      console.error('Erro ao carregar setores:', error);
      const errorMessage = error?.response?.data?.message || 'Erro ao carregar setores';
      toast.error(errorMessage);
      setSectors([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await loadSectors();
      toast.success('Setores atualizados!');
    } catch (error) {
      toast.error('Erro ao atualizar setores');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCreateSector = async (data: CreateSectorData) => {
    try {
      const newSector = await sectorService.createSector(data);
      setSectors(prev => [newSector, ...prev]);
      setShowCreateModal(false);
      toast.success('Setor criado com sucesso!');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Erro ao criar setor';
      toast.error(errorMessage);
    }
  };

  const handleUpdateSector = async (id: string, data: UpdateSectorData) => {
    try {
      const updatedSector = await sectorService.updateSector(id, data);
      setSectors(prev => prev.map(sector => 
        sector.id === id ? updatedSector : sector
      ));
      setEditingSector(null);
      toast.success('Setor atualizado com sucesso!');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Erro ao atualizar setor';
      toast.error(errorMessage);
    }
  };

  const handleDeleteSector = async (id: string, name: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o setor "${name}"?\n\nEsta ação não pode ser desfeita.`)) {
      return;
    }

    try {
      await sectorService.deleteSector(id);
      setSectors(prev => prev.filter(sector => sector.id !== id));
      toast.success('Setor excluído com sucesso!');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Erro ao excluir setor';
      toast.error(errorMessage);
    }
  };

  const handleToggleSector = async (id: string) => {
    try {
      const updatedSector = await sectorService.toggleSector(id);
      setSectors(prev => prev.map(sector => 
        sector.id === id ? updatedSector : sector
      ));
      toast.success(`Setor ${updatedSector.isActive ? 'ativado' : 'desativado'} com sucesso!`);
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Erro ao alterar status do setor';
      toast.error(errorMessage);
    }
  };

  // Filtrar e ordenar setores alfabeticamente pelo nome
  const filteredSectors = sectors
    .filter(
      (sector) =>
        sector.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sector.description && sector.description.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));

  return (
    <PageTransition>
      <DashboardLayout
        user={user}
        header={
          <PageHeader
            variant="screen"
            title="Setores"
            description="Gerencie os setores e departamentos da organização"
            action={
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  variant="outline"
                  icon={RefreshCw}
                  loading={isRefreshing}
                >
                  Atualizar
                </Button>
                <Button variant="primary" icon={Plus} onClick={() => setShowCreateModal(true)}>
                  Novo Setor
                </Button>
              </div>
            }
          />
        }
      >
        {/* Stats Cards — Design System */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <StatsCard
            icon={Building2}
            label="Total"
            value={sectors.length}
            variant="neutral"
            index={0}
          />
          <StatsCard
            icon={Eye}
            label="Ativos"
            value={sectors.filter((s) => s.isActive).length}
            variant="neutral"
            index={1}
          />
          <StatsCard
            icon={EyeOff}
            label="Inativos"
            value={sectors.filter((s) => !s.isActive).length}
            variant="neutral"
            index={2}
          />
        </div>

        {/* Filtros — design system: card sem textura, input padronizado */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-6 transition-shadow duration-200 hover:shadow-md"
        >
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-dark pointer-events-none" strokeWidth={2} aria-hidden />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar setores por nome ou descrição..."
                className="input input-with-icon-left w-full pr-4 rounded-xl h-11"
              />
            </div>
            <label className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 border-gray-200 bg-white hover:bg-japhub-gray-light hover:border-gray-300 cursor-pointer transition-colors duration-200 text-japhub-black font-semibold text-sm shrink-0">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="w-4 h-4 rounded border-gray-200 text-japhub-gray-dark focus:ring-2 focus:ring-japhub-gray-dark/20"
              />
              <span>Mostrar inativos</span>
            </label>
          </div>
        </motion.div>

        {/* Lista de Setores */}
        {isLoading ? (
          <FormCardSkeletonGrid count={6} />
        ) : filteredSectors.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={searchTerm ? 'Nenhum setor encontrado' : 'Nenhum setor cadastrado'}
            description={
              searchTerm ? 'Tente ajustar os filtros de busca' : 'Comece criando seu primeiro setor'
            }
            action={
              !searchTerm
                ? {
                    label: 'Criar Primeiro Setor',
                    onClick: () => setShowCreateModal(true),
                    icon: Plus,
                  }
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
                whileHover={{ y: -2 }}
                className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 transition-shadow duration-200 hover:shadow-md cursor-default"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-12 rounded-xl flex items-center justify-center font-semibold text-lg shrink-0 bg-japhub-gray-dark text-white">
                      {sector.icon ? (
                        <span className="text-2xl leading-none">{sector.icon}</span>
                      ) : (
                        <span>{sector.name.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-japhub-black truncate">
                        {sector.name}
                      </h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold mt-1.5 ${
                          sector.isActive
                            ? 'bg-japhub-gray-dark text-white'
                            : 'bg-japhub-gray-light text-japhub-gray-medium border border-gray-200'
                        }`}
                      >
                        {sector.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={() => setEditingSector(sector)}
                      className="p-2 rounded-lg text-japhub-gray-dark hover:bg-japhub-gray-light transition-colors duration-200"
                      title="Editar setor"
                    >
                      <Edit className="h-4 w-4" strokeWidth={2} />
                    </button>
                    <button
                      onClick={() => handleToggleSector(sector.id)}
                      className="p-2 rounded-lg text-japhub-gray-medium hover:bg-japhub-gray-light transition-colors duration-200"
                      title={sector.isActive ? 'Desativar setor' : 'Ativar setor'}
                    >
                      {sector.isActive ? (
                        <EyeOff className="h-4 w-4" strokeWidth={2} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={2} />
                      )}
                    </button>
                    <button
                      onClick={() => handleDeleteSector(sector.id, sector.name)}
                      className="p-2 rounded-lg text-japhub-gray-medium hover:bg-danger-50 hover:text-accent-error transition-colors duration-200"
                      title="Excluir setor"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
                {sector.description && (
                  <p className="text-sm text-japhub-gray-medium mb-4 line-clamp-2">
                    {sector.description}
                  </p>
                )}
                <div className="flex items-center justify-between text-sm text-japhub-gray-medium pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-1.5">
                    <FileText className="h-4 w-4 shrink-0" strokeWidth={2} />
                    <span>{sector._count?.forms ?? 0} formulários</span>
                  </div>
                  <span className="text-xs tabular-nums">
                    {new Date(sector.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Modais */}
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
            title="Editar Setor"
          />
        )}
      </DashboardLayout>
    </PageTransition>
  );
};

// Modal para criar/editar setor
interface SectorModalProps {
  sector?: Sector;
  onClose: () => void;
  onSave: (data: CreateSectorData | UpdateSectorData) => void;
  title: string;
}

const SectorModal: React.FC<SectorModalProps> = ({ sector, onClose, onSave, title }) => {
  const [formData, setFormData] = useState({
    name: sector?.name || '',
    description: sector?.description || '',
    color: sector?.color || '#3B82F6',
    icon: sector?.icon || ''
  });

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
    '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6B7280'
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[1000] animate-fade-in">
      <motion.div
        className="relative overflow-hidden bg-white rounded-2xl border border-gray-200 shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* Textura de identidade — design system JAPHub */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: `url(${icons.repeticaoLogoLateral})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '72px',
          }}
        />
        <div className="relative z-10 p-6">
          {/* Cabeçalho do modal — alinhado ao design system */}
          <div className="flex items-center justify-between gap-4 mb-6 pb-5 border-b border-gray-200">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-white" strokeWidth={2} />
              </div>
              <h2 className="text-xl font-bold text-japhub-black tracking-tight truncate">{title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl text-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black transition-colors shrink-0 touch-target"
              aria-label="Fechar"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="form-field">
              <label className="form-label">
                Nome do Setor <span className="form-required">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input rounded-xl"
                placeholder="Ex: Logística, Financeiro, Comercial"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Descrição</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input min-h-[88px] resize-y rounded-xl"
                placeholder="Descrição opcional do setor"
                rows={3}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Cor de Identificação</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-11 w-14 rounded-xl border-2 border-gray-200 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="input flex-1 font-mono text-sm rounded-xl"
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
                        ? 'border-japhub-gray-dark ring-2 ring-japhub-gray-dark/30 ring-offset-2'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Cor ${color}`}
                  />
                ))}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Ícone (opcional)</label>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl flex items-center justify-center bg-japhub-gray-light border-2 border-gray-200 shrink-0">
                  {formData.icon ? (
                    <span className="text-2xl leading-none">{formData.icon}</span>
                  ) : (
                    <span className="font-semibold text-lg text-japhub-gray-medium">
                      {formData.name.charAt(0).toUpperCase() || '?'}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="input flex-1 rounded-xl"
                  placeholder="Ex: emoji ou sigla"
                  maxLength={2}
                />
              </div>
              <p className="form-help mt-1">
                Use um emoji para identificar o setor. Windows + . abre o seletor de emojis.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary">
                {sector ? 'Atualizar' : 'Criar'} Setor
              </Button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};
