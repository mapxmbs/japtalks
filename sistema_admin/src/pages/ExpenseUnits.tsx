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
import { LoadingSpinner } from '@japhub/shared';
import { ExpenseUnitModal } from '../components/expense-units/ExpenseUnitModal';
import { icons } from '../config/icons';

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
  const [cardFilter, setCardFilter] = useState<'total' | 'active' | 'inactive'>('total');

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
    const matchesCard =
      cardFilter === 'total' ||
      (cardFilter === 'active' && unit.isActive) ||
      (cardFilter === 'inactive' && !unit.isActive);
    const matchesSearch =
      unit.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (unit.code && unit.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (unit.description && unit.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && unit.isActive) ||
      (statusFilter === 'inactive' && !unit.isActive);
    return matchesCard && matchesSearch && matchesStatus;
  });

  const activeCount = units.filter((u) => u.isActive).length;
  const inactiveCount = units.length - activeCount;

  if (isLoading) {
    return (
      <div className="min-h-full bg-japhub-gray-light flex flex-col items-center justify-center py-24">
        <LoadingSpinner size="lg" color="gray" />
        <p className="text-sm font-medium text-japhub-text mt-3">Carregando unidades de despesa...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-japhub-gray-light overflow-x-hidden">
      <div className="max-w-7xl mx-auto w-full min-w-0">
        <section className="mb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden bg-japhub-gray-dark/10">
                <img src={icons.aro2} alt="" className="w-6 h-6 object-contain" aria-hidden />
              </div>
              <div>
                <h1 className="text-xl font-bold text-japhub-text">Unidades de Despesa</h1>
                <p className="text-sm text-japhub-gray-dark mt-0.5">
                  Gerencie as unidades Japurá para categorização de despesas
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-3 py-2 text-sm font-medium text-white shadow-sm hover:opacity-90 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                {isRefreshing ? <LoadingSpinner size="sm" color="gray" /> : <RefreshCw className="h-4 w-4" strokeWidth={2} />}
                <span>Atualizar</span>
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                <span>Nova Unidade</span>
              </button>
            </div>
          </div>
        </section>

        <section className="mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-japhub-gray-dark mb-2">Resumo</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setCardFilter('total')}
              className={`rounded-xl border p-3 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'total'
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark ring-1 ring-japhub-gray-dark/30 text-white'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-japhub-gray-dark/30'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${cardFilter === 'total' ? 'bg-white/20' : 'bg-japhub-gray-dark'}`}>
                  <Building2 className="h-3.5 w-3.5 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={`text-[10px] font-semibold uppercase tracking-wide truncate ${cardFilter === 'total' ? 'text-white/90' : 'text-japhub-gray-medium'}`}>Total</p>
                  <p className={`text-lg font-bold tabular-nums ${cardFilter === 'total' ? 'text-white' : 'text-japhub-text'}`}>{units.length}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('active')}
              className={`rounded-xl border p-3 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'active' ? 'border-success-500 bg-success-50 ring-1 ring-success-500/40' : 'border-gray-200 bg-white hover:shadow-md hover:border-success-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-success-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-3.5 w-3.5 text-success-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Ativas</p>
                  <p className="text-lg font-bold text-japhub-text tabular-nums">{activeCount}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('inactive')}
              className={`rounded-xl border p-3 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'inactive' ? 'border-error-500 bg-error-50 ring-1 ring-error-500/40' : 'border-gray-200 bg-white hover:shadow-md hover:border-error-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-error-100 flex items-center justify-center flex-shrink-0">
                  <XCircle className="h-3.5 w-3.5 text-error-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Inativas</p>
                  <p className="text-lg font-bold text-japhub-text tabular-nums">{inactiveCount}</p>
                </div>
              </div>
            </button>
          </div>
        </section>

        <section className="mb-3">
          <div className="rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm">
            <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
              <div className="relative flex-1 min-w-0">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-japhub-gray-dark">
                  <Search className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
                <input
                  type="text"
                  placeholder="Buscar por nome, código ou descrição..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-with-icon-left w-full rounded-lg border border-gray-200 bg-white py-2 pr-3 text-sm text-japhub-text placeholder:text-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                />
              </div>
              <div className="flex flex-wrap gap-2 lg:flex-shrink-0">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                >
                  <option value="all">Todas as unidades</option>
                  <option value="active">Ativas</option>
                  <option value="inactive">Inativas</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {filteredUnits.length === 0 ? (
          <section className="rounded-xl border border-gray-200 bg-white shadow-sm p-10 text-center">
            <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center mx-auto mb-3">
              <Building2 className="h-5 w-5 text-white" strokeWidth={2} />
            </div>
            <h3 className="text-base font-semibold text-japhub-text mb-2">
              {searchTerm || statusFilter !== 'all' || cardFilter !== 'total' ? 'Nenhuma unidade encontrada' : 'Nenhuma unidade cadastrada'}
            </h3>
            <p className="text-sm text-japhub-gray-medium mb-4">
              {searchTerm || statusFilter !== 'all' || cardFilter !== 'total' ? 'Tente ajustar os filtros de busca' : 'Comece criando sua primeira unidade de despesa'}
            </p>
            {!searchTerm && statusFilter === 'all' && cardFilter === 'total' && (
              <button
                type="button"
                onClick={handleCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                Criar Unidade
              </button>
            )}
          </section>
        ) : (
          <section className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden min-w-0">
            <div className="overflow-hidden min-w-0 w-full">
              <table className="w-full table-fixed divide-y divide-gray-200">
                <thead className="bg-japhub-gray-dark border-b-2 border-japhub-gray-dark">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">Nome</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">Código</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">Descrição</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">Status</th>
                    <th scope="col" className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-widest text-white">Ações</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUnits.map((unit) => (
                    <tr key={unit.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2.5"><div className="text-sm font-medium text-japhub-text truncate">{unit.name}</div></td>
                      <td className="px-3 py-2.5">
                        {unit.code ? (
                          <div className="flex items-center gap-2 min-w-0">
                            <Hash className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                            <span className="text-sm text-japhub-text truncate">{unit.code}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-japhub-gray-medium">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5"><div className="text-sm text-japhub-text truncate">{unit.description || '-'}</div></td>
                      <td className="px-3 py-2.5">
                        {unit.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success-100 text-success-800">
                            <CheckCircle className="h-3 w-3" strokeWidth={2} /> Ativa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-error-100 text-error-800">
                            <XCircle className="h-3 w-3" strokeWidth={2} /> Inativa
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => handleEdit(unit)} className="p-2 rounded-xl text-japhub-text hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-inset" title="Editar">
                            <Edit className="h-4 w-4" strokeWidth={2} />
                          </button>
                          <button type="button" onClick={() => handleDelete(unit)} className="p-2 rounded-xl text-error-600 hover:bg-error-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-error-500 focus-visible:ring-inset" title="Excluir">
                            <Trash2 className="h-4 w-4" strokeWidth={2} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {isModalOpen && (
          <ExpenseUnitModal
            unit={selectedUnit}
            onClose={() => { setIsModalOpen(false); setSelectedUnit(null); }}
            onSave={handleSave}
          />
        )}
      </div>
    </div>
  );
};

