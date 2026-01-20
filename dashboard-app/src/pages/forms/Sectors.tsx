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
import { PageTransition, TableSkeleton } from '../../components/ui';
import toast from 'react-hot-toast';

export const Sectors: React.FC = () => {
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
      <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
        {/* Header com Nova Identidade Visual */}
        <div className="border-b" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl flex items-center justify-center shadow-lg" style={{ backgroundColor: '#3E3F40' }}>
                <Building2 className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold" style={{ color: '#000000' }}>Setores</h1>
                <p className="text-sm mt-1" style={{ color: '#827F7F' }}>
                  Gerencie os setores e departamentos da organização
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 hover:bg-gray-50 border disabled:opacity-50"
                style={{ color: '#827F7F', borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' }}
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Atualizar</span>
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                style={{ backgroundColor: '#3E3F40' }}
              >
                <Plus className="h-5 w-5" />
                <span>Novo Setor</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col gap-8">

        {/* Stats Cards com Nova Identidade Visual */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Total */}
          <div className="rounded-lg shadow-md p-6 border" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 rounded-lg p-3 shadow-md" style={{ backgroundColor: '#3E3F40' }}>
                <Building2 className="h-7 w-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Total</p>
                <p className="text-3xl font-bold" style={{ color: '#000000' }}>{sectors.length}</p>
              </div>
            </div>
          </div>

          {/* Ativos */}
          <div className="rounded-lg shadow-md p-6 border" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 rounded-lg p-3 shadow-md" style={{ backgroundColor: '#059669' }}>
                <Eye className="h-7 w-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Ativos</p>
                <p className="text-3xl font-bold" style={{ color: '#000000' }}>{sectors.filter(s => s.isActive).length}</p>
              </div>
            </div>
          </div>

          {/* Inativos */}
          <div className="rounded-lg shadow-md p-6 border" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 rounded-lg p-3 shadow-md" style={{ backgroundColor: '#DC2626' }}>
                <EyeOff className="h-7 w-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Inativos</p>
                <p className="text-3xl font-bold" style={{ color: '#000000' }}>{sectors.filter(s => !s.isActive).length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filtros - Nova Identidade Visual */}
        <div className="rounded-lg shadow-sm border p-6" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5" style={{ color: '#827F7F' }} />
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar setores por nome ou descrição..."
                className="w-full pl-10 pr-4 py-3 border rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-20"
                style={{ 
                  backgroundColor: '#FFFFFF', 
                  borderColor: '#827F7F',
                  color: '#000000'
                }}
              />
            </div>
            <label className="flex items-center gap-2 px-4 py-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-all" style={{ borderColor: '#827F7F' }}>
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="rounded border-gray-300 focus:ring-2 focus:ring-opacity-20"
                style={{ accentColor: '#3E3F40' }}
              />
              <span className="text-sm font-medium" style={{ color: '#000000' }}>Mostrar inativos</span>
            </label>
          </div>
        </div>

        {/* Lista de Setores */}
        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredSectors.length === 0 ? (
          <div className="rounded-lg shadow-lg border overflow-hidden" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="px-8 py-16">
              <div className="text-center">
                <div className="relative mx-auto w-24 h-24 mb-6">
                  <div className="absolute inset-0 rounded-full" style={{ backgroundColor: '#F0EFEE' }}></div>
                  <div className="absolute inset-2 rounded-full" style={{ backgroundColor: '#827F7F' }}></div>
                  <div className="absolute inset-4 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: '#FFFFFF' }}>
                    <Building2 className="h-8 w-8" style={{ color: '#3E3F40' }} />
                  </div>
                </div>
                <h3 className="text-2xl font-bold mb-3" style={{ color: '#000000' }}>
                  {searchTerm ? 'Nenhum setor encontrado' : 'Nenhum setor cadastrado'}
                </h3>
                <p className="mb-8 max-w-md mx-auto" style={{ color: '#827F7F' }}>
                  {searchTerm 
                    ? 'Tente ajustar os filtros de busca'
                    : 'Comece criando seu primeiro setor'
                  }
                </p>
                {!searchTerm && (
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex items-center space-x-2 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    style={{ backgroundColor: '#3E3F40' }}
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
              <div key={sector.id} className="rounded-lg shadow-md border overflow-hidden hover:shadow-lg transition-all duration-200" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
                <div className="p-6">
                  {/* Header do card */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="h-12 w-12 rounded-lg flex items-center justify-center font-semibold text-lg shadow-sm" style={{ backgroundColor: '#3E3F40' }}>
                        {sector.icon ? (
                          <span className="text-2xl leading-none">{sector.icon}</span>
                        ) : (
                          <span className="text-white">{sector.name.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold" style={{ color: '#000000' }}>{sector.name}</h3>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium text-white" 
                                style={{ backgroundColor: sector.isActive ? '#059669' : '#DC2626' }}>
                            {sector.isActive ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => setEditingSector(sector)}
                        className="p-1.5 rounded-lg transition-colors hover:bg-gray-100"
                        style={{ color: '#2563EB' }}
                        title="Editar setor"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleToggleSector(sector.id)}
                        className="p-1.5 rounded-lg transition-colors hover:bg-gray-100"
                        style={{ color: sector.isActive ? '#DC2626' : '#059669' }}
                        title={sector.isActive ? 'Desativar setor' : 'Ativar setor'}
                      >
                        {sector.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => handleDeleteSector(sector.id, sector.name)}
                        className="p-1.5 rounded-lg transition-colors hover:bg-gray-100"
                        style={{ color: '#DC2626' }}
                        title="Excluir setor"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Descrição */}
                  {sector.description && (
                    <p className="text-sm mb-4 line-clamp-2" style={{ color: '#827F7F' }}>
                      {sector.description}
                    </p>
                  )}

                  {/* Estatísticas */}
                  <div className="flex items-center justify-between text-sm" style={{ color: '#827F7F' }}>
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-1">
                        <FileText className="h-4 w-4" />
                        <span>{sector._count?.forms || 0} formulários</span>
                      </div>
                    </div>
                    <div className="text-xs">
                      {new Date(sector.createdAt).toLocaleDateString('pt-BR')}
                    </div>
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
        </div>
      </div>
      </div>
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
            <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nome */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nome do Setor *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ex: Logística, Financeiro, Comercial"
                required
              />
            </div>

            {/* Descrição */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descrição
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Descrição opcional do setor"
                rows={3}
              />
            </div>

            {/* Cor */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cor de Identificação
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-10 w-16 border border-gray-300 rounded-lg cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ícone (opcional)
              </label>
              <div className="flex items-center space-x-3">
                <div className="h-12 w-12 rounded-lg flex items-center justify-center bg-gray-100 border border-gray-200 flex-shrink-0">
                  {formData.icon ? (
                    <span className="text-2xl leading-none">{formData.icon}</span>
                  ) : (
                    <span className="font-semibold text-lg text-gray-600">{formData.name.charAt(0).toUpperCase() || '?'}</span>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ex: 🚚, 💰, 📊"
                  maxLength={2}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Adicione um emoji para identificar visualmente o setor. Use Windows + . para abrir o seletor de emojis.
              </p>
            </div>

            {/* Botões */}
            <div className="flex items-center justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg transition-colors hover:bg-gray-100 border"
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
