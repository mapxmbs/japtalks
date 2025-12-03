import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Building2,
  RefreshCw,
  CheckCircle,
  XCircle,
  Hash,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';
import { ModernLoading } from '../components/ui/ModernLoading';
import { ExpenseUnitModal } from '../components/expense-units/ExpenseUnitModal';

interface ExpenseUnit {
  id: string;
  name: string;
  code?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const ExpenseUnits: React.FC = () => {
  const [units, setUnits] = useState<ExpenseUnit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<ExpenseUnit | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadUnits();
  }, []);

  const loadUnits = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get(`${API_BASE_URL}/cost-centers/expense-units`, {
        headers: getAuthHeaders(),
      });

      if (response.data.success) {
        setUnits(response.data.data);
      } else {
        toast.error('Erro ao carregar unidades de despesa');
      }
    } catch (error: any) {
      console.error('Erro ao carregar unidades de despesa:', error);
      toast.error(error.response?.data?.message || 'Erro ao carregar unidades de despesa');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await loadUnits();
      toast.success('Unidades de despesa atualizadas!');
    } catch (error) {
      toast.error('Erro ao atualizar unidades de despesa');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCreate = () => {
    setSelectedUnit(null);
    setIsModalOpen(true);
  };

  const handleEdit = (unit: ExpenseUnit) => {
    setSelectedUnit(unit);
    setIsModalOpen(true);
  };

  const handleDelete = async (unit: ExpenseUnit) => {
    if (
      !window.confirm(
        `Tem certeza que deseja ${unit.isActive ? 'desativar' : 'ativar'} a unidade "${unit.name}"?\n\nEsta ação não pode ser desfeita.`
      )
    ) {
      return;
    }

    try {
      const response = await axios.delete(`${API_BASE_URL}/cost-centers/expense-units/${unit.id}`, {
        headers: getAuthHeaders(),
      });

      if (response.data.success) {
        toast.success(response.data.message || 'Unidade processada com sucesso!');
        await loadUnits();
      } else {
        throw new Error(response.data.message || 'Erro ao processar unidade');
      }
    } catch (error: any) {
      console.error('Erro ao processar unidade:', error);
      toast.error(error.response?.data?.message || 'Erro ao processar unidade');
    }
  };

  const handleSave = async (data: {
    name: string;
    code?: string;
    description?: string;
    isActive?: boolean;
  }) => {
    try {
      if (selectedUnit) {
        // Atualizar unidade existente
        const response = await axios.put(
          `${API_BASE_URL}/cost-centers/expense-units/${selectedUnit.id}`,
          data,
          { headers: getAuthHeaders() }
        );

        if (response.data.success) {
          toast.success('Unidade de despesa atualizada com sucesso!');
          await loadUnits();
        } else {
          throw new Error(response.data.message || 'Erro ao atualizar unidade');
        }
      } else {
        // Criar nova unidade
        const response = await axios.post(`${API_BASE_URL}/cost-centers/expense-units`, data, {
          headers: getAuthHeaders(),
        });

        if (response.data.success) {
          toast.success('Unidade de despesa criada com sucesso!');
          await loadUnits();
        } else {
          throw new Error(response.data.message || 'Erro ao criar unidade');
        }
      }
      setIsModalOpen(false);
      setSelectedUnit(null);
    } catch (error: any) {
      console.error('Erro ao salvar unidade:', error);
      toast.error(error.response?.data?.message || 'Erro ao salvar unidade');
    }
  };

  const filteredUnits = units.filter((unit) => {
    const matchesSearch =
      unit.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (unit.code && unit.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (unit.description && unit.description.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && unit.isActive) ||
      (statusFilter === 'inactive' && !unit.isActive);

    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return <ModernLoading text="Carregando unidades de despesa..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Unidades de Despesa</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie as unidades Japurá para categorização de despesas
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            onClick={handleCreate}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Nova Unidade
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome, código ou descrição..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">Todas as unidades</option>
              <option value="active">Ativas</option>
              <option value="inactive">Inativas</option>
            </select>
          </div>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total</p>
              <p className="text-2xl font-bold text-gray-900">{units.length}</p>
            </div>
            <Building2 className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Ativas</p>
              <p className="text-2xl font-bold text-green-600">
                {units.filter((u) => u.isActive).length}
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-400" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Inativas</p>
              <p className="text-2xl font-bold text-red-600">
                {units.filter((u) => !u.isActive).length}
              </p>
            </div>
            <XCircle className="h-8 w-8 text-red-400" />
          </div>
        </div>
      </div>

      {/* Lista de Unidades */}
      {filteredUnits.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchTerm || statusFilter !== 'all'
              ? 'Nenhuma unidade encontrada'
              : 'Nenhuma unidade cadastrada'}
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            {searchTerm || statusFilter !== 'all'
              ? 'Tente ajustar os filtros de busca'
              : 'Comece criando sua primeira unidade de despesa'}
          </p>
          {!searchTerm && statusFilter === 'all' && (
            <button
              onClick={handleCreate}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Criar Unidade
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Código
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUnits.map((unit) => (
                  <tr key={unit.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{unit.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {unit.code ? (
                        <div className="flex items-center gap-2">
                          <Hash className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-900">{unit.code}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{unit.description || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {unit.isActive ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Ativa
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <XCircle className="h-3 w-3 mr-1" />
                          Inativa
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(unit)}
                          className="text-primary-600 hover:text-primary-900 p-1 rounded hover:bg-primary-50"
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(unit)}
                          className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                          title="Excluir"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <ExpenseUnitModal
          unit={selectedUnit}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedUnit(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

