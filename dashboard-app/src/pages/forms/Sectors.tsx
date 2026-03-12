import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff, 
  Building2, 
  Palette,
  Tag,
  Calendar,
  Users,
  FileText,
  MoreVertical,
  Search,
  Filter,
  RefreshCw
} from 'lucide-react';
import { Sector, sectorService, CreateSectorData, UpdateSectorData } from '../../services/sectorService';
import { PageTransition, TableSkeleton, Button } from '../../components/ui';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { DashboardPageHeader } from '../../components/layout/DashboardPageHeader';
import { useAuth } from '../../contexts/AuthContext';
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

  // Filtrar setores
  const filteredSectors = sectors.filter(sector =>
    sector.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (sector.description && sector.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <PageTransition>
      <DashboardLayout user={user}>
        <DashboardPageHeader
          icon={Building2}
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
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-japhub-gray-dark text-white font-semibold rounded-xl shadow-lg hover:bg-japhub-black hover:shadow-xl hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
              >
                <Plus className="h-5 w-5" />
                <span>Novo Setor</span>
              </button>
            </div>
          }
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-sm">
                <Building2 className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-medium text-japhub-gray-medium">Total</p>
                <p className="text-2xl font-bold text-japhub-black">{sectors.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-sm">
                <Eye className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-medium text-japhub-gray-medium">Ativos</p>
                <p className="text-2xl font-bold text-japhub-black">{sectors.filter(s => s.isActive).length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-sm">
                <EyeOff className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-medium text-japhub-gray-medium">Inativos</p>
                <p className="text-2xl font-bold text-japhub-black">{sectors.filter(s => !s.isActive).length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 transition-all duration-200 hover:shadow-md">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-japhub-gray-medium pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar setores por nome ou descrição..."
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl text-sm text-japhub-black bg-white focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark transition-all"
              />
            </div>
            <label className="flex items-center gap-2 px-4 py-3 border-2 border-gray-200 rounded-xl hover:bg-japhub-gray-light cursor-pointer transition-all text-japhub-black font-medium text-sm">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="rounded border-gray-200 focus:ring-2 focus:ring-japhub-gray-dark/20"
              />
              <span>Mostrar inativos</span>
            </label>
          </div>
        </div>

        {/* Lista de Setores */}
        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredSectors.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-all duration-200">
            <div className="px-8 py-16">
              <div className="text-center">
                <div className="relative mx-auto w-24 h-24 mb-6">
                  <div className="absolute inset-0 rounded-full bg-japhub-gray-light" />
                  <div className="absolute inset-2 rounded-full bg-japhub-gray-medium" />
                  <div className="absolute inset-4 rounded-full flex items-center justify-center bg-white shadow-lg">
                    <Building2 className="h-8 w-8 text-japhub-gray-dark" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-japhub-black mb-3">
                  {searchTerm ? 'Nenhum setor encontrado' : 'Nenhum setor cadastrado'}
                </h3>
                <p className="mb-8 max-w-md mx-auto text-japhub-gray-medium">
                  {searchTerm ? 'Tente ajustar os filtros de busca' : 'Comece criando seu primeiro setor'}
                </p>
                {!searchTerm && (
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex items-center gap-2 px-8 py-4 bg-japhub-gray-dark text-white rounded-xl font-semibold transition-all shadow-lg hover:bg-japhub-black hover:shadow-xl hover:-translate-y-0.5 active:scale-95"
                  >
                    <Plus className="h-5 w-5" />
                    <span>Criar Primeiro Setor</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSectors.map((sector) => (
              <div key={sector.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl flex items-center justify-center font-semibold text-lg shadow-sm bg-japhub-gray-dark text-white">
                        {sector.icon ? (
                          <span className="text-2xl leading-none">{sector.icon}</span>
                        ) : (
                          <span>{sector.name.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div>
                        <h3 className="font-bold text-japhub-black">{sector.name}</h3>
                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium text-white ${sector.isActive ? 'bg-emerald-600' : 'bg-red-600'}`}>
                          {sector.isActive ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingSector(sector)}
                        className="p-1.5 rounded-lg text-blue-600 hover:bg-japhub-gray-light transition-colors"
                        title="Editar setor"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleToggleSector(sector.id)}
                        className={`p-1.5 rounded-lg transition-colors ${sector.isActive ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}`}
                        title={sector.isActive ? 'Desativar setor' : 'Ativar setor'}
                      >
                        {sector.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => handleDeleteSector(sector.id, sector.name)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                        title="Excluir setor"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {sector.description && (
                    <p className="text-sm text-japhub-gray-medium mb-4 line-clamp-2">
                      {sector.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-sm text-japhub-gray-medium">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <FileText className="h-4 w-4" />
                        <span>{sector._count?.forms || 0} formulários</span>
                      </div>
                    </div>
                    <span className="text-xs">{new Date(sector.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>
              </div>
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-japhub-black">{title}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-japhub-gray-medium"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nome */}
            <div>
              <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                Nome do Setor *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-japhub-gray-dark focus:border-blue-500"
                placeholder="Ex: Logística, Financeiro, Comercial"
                required
              />
            </div>

            {/* Descrição */}
            <div>
              <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                Descrição
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-japhub-gray-dark focus:border-blue-500"
                placeholder="Descrição opcional do setor"
                rows={3}
              />
            </div>

            {/* Cor */}
            <div>
              <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                Cor de Identificação
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-10 w-16 border border-gray-200 rounded-lg cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-japhub-gray-dark focus:border-blue-500"
                  placeholder="#3B82F6"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {predefinedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-6 h-6 rounded-full border-2 ${
                      formData.color === color ? 'border-gray-400' : 'border-gray-200'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Ícone */}
            <div>
              <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                Ícone (opcional)
              </label>
              <div className="flex items-center space-x-3">
                <div className="h-12 w-12 rounded-lg flex items-center justify-center bg-japhub-gray-light border border-gray-200 flex-shrink-0">
                  {formData.icon ? (
                    <span className="text-2xl leading-none">{formData.icon}</span>
                  ) : (
                    <span className="font-semibold text-lg text-japhub-gray-medium">{formData.name.charAt(0).toUpperCase() || '?'}</span>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-japhub-gray-dark focus:border-blue-500"
                  placeholder="Ex: ícone ou sigla"
                  maxLength={2}
                />
              </div>
              <p className="text-xs text-japhub-gray-medium mt-1">
                Adicione um emoji para identificar visualmente o setor. Use Windows + . para abrir o seletor de emojis.
              </p>
            </div>

            {/* Botões */}
            <div className="flex items-center justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg transition-colors hover:bg-japhub-gray-light border"
                style={{ color: '#827F7F', borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-white rounded-lg transition-all duration-200 hover:opacity-90"
                style={{ backgroundColor: '#3E3F40' }}
              >
                {sector ? 'Atualizar' : 'Criar'} Setor
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
