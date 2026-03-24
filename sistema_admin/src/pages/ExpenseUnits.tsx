import React, { useState, useEffect } from 'react';
import {
  Plus,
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
import clsx from 'clsx';
import { DesignTokens, LoadingSpinner, PageToolbar } from '@japhub/shared';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';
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
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
        <PageToolbar
          searchPlaceholder="Buscar por nome, código ou descrição..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          primaryActionIcon={Plus as any}
          primaryActionLabel="Nova Unidade"
          onPrimaryAction={handleCreate}
          showPrimaryAction
          customActions={
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={clsx(DesignTokens.japhub.button.primary, 'disabled:opacity-50')}
            >
              {isRefreshing ? <LoadingSpinner size="sm" color="gray" /> : <RefreshCw className="h-4 w-4" strokeWidth={2} />}
              <span>Atualizar</span>
            </button>
          }
          rightActions={
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={clsx(DesignTokens.japhub.form.control, 'h-10 !w-auto !rounded-lg')}
            >
              <option value="all">Todas as unidades</option>
              <option value="active">Ativas</option>
              <option value="inactive">Inativas</option>
            </select>
          }
        />

        <section className={clsx('mb-3', DesignTokens.spacing.section)}>
          <h2 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>Resumo</h2>
          <div className={clsx('grid grid-cols-1 md:grid-cols-3', DesignTokens.spacing.gapSmall)}>
            <button
              type="button"
              onClick={() => setCardFilter('total')}
              className={clsx(DesignTokens.border.radius, DesignTokens.card.paddingSmall, DesignTokens.animation.transition, 'border shadow-sm text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2',
                cardFilter === 'total'
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark ring-1 ring-japhub-gray-dark/30 text-white'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-japhub-gray-dark/30'
              )}
            >
              <div className="flex items-center gap-2.5">
                <div className={clsx('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', cardFilter === 'total' ? 'bg-white/20' : 'bg-japhub-gray-dark')}>
                  <Building2 className="h-4 w-4 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={clsx(DesignTokens.typography.sectionSubtitle, 'truncate', cardFilter === 'total' ? '!text-white/90' : '!text-japhub-gray-medium')}>Total</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums', cardFilter === 'total' ? '!text-white' : '!text-japhub-text')}>{units.length}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('active')}
              className={clsx(DesignTokens.border.radius, DesignTokens.card.paddingSmall, DesignTokens.animation.transition, 'border shadow-sm text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2',
                cardFilter === 'active' ? 'border-success-500 bg-success-50 ring-1 ring-success-500/40' : 'border-gray-200 bg-white hover:shadow-md hover:border-success-300'
              )}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-success-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-4 w-4 text-success-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium truncate')}>Ativas</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, '!text-japhub-text tabular-nums')}>{activeCount}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('inactive')}
              className={clsx(DesignTokens.border.radius, DesignTokens.card.paddingSmall, DesignTokens.animation.transition, 'border shadow-sm text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2',
                cardFilter === 'inactive' ? 'border-error-500 bg-error-50 ring-1 ring-error-500/40' : 'border-gray-200 bg-white hover:shadow-md hover:border-error-300'
              )}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-error-100 flex items-center justify-center flex-shrink-0">
                  <XCircle className="h-4 w-4 text-error-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium truncate')}>Inativas</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, '!text-japhub-text tabular-nums')}>{inactiveCount}</p>
                </div>
              </div>
            </button>
          </div>
        </section>

        {filteredUnits.length === 0 ? (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-10 text-center')}>
            <div className={clsx('w-10 h-10 bg-japhub-gray-dark flex items-center justify-center mx-auto mb-3', DesignTokens.border.radius)}>
              <Building2 className="h-5 w-5 text-white" strokeWidth={2} />
            </div>
            <h3 className={clsx(DesignTokens.typography.label, '!text-base !font-semibold !text-japhub-text mb-2')}>
              {searchTerm || statusFilter !== 'all' || cardFilter !== 'total' ? 'Nenhuma unidade encontrada' : 'Nenhuma unidade cadastrada'}
            </h3>
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-4')}>
              {searchTerm || statusFilter !== 'all' || cardFilter !== 'total' ? 'Tente ajustar os filtros de busca' : 'Comece criando sua primeira unidade de despesa'}
            </p>
            {!searchTerm && statusFilter === 'all' && cardFilter === 'total' && (
              <button
                type="button"
                onClick={handleCreate}
                className={clsx(DesignTokens.japhub.button.primary, 'inline-flex items-center gap-2')}
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                Criar Unidade
              </button>
            )}
          </section>
        ) : (
          <section className={clsx(DesignTokens.japhub.card.base, 'overflow-hidden min-w-0')}>
            <div className="overflow-hidden min-w-0 w-full">
              <table className="w-full table-fixed divide-y divide-gray-200">
                <thead className="bg-japhub-gray-dark border-b-2 border-japhub-gray-dark">
                  <tr>
                    <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Nome</th>
                    <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Código</th>
                    <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Descrição</th>
                    <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Status</th>
                    <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-right')}>Ações</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUnits.map((unit) => (
                    <tr key={unit.id} className={clsx(DesignTokens.animation.transition, 'hover:bg-japhub-gray-light/50')}>
                      <td className="px-3 py-2.5"><div className={clsx(DesignTokens.typography.label, '!text-japhub-text truncate')}>{unit.name}</div></td>
                      <td className="px-3 py-2.5">
                        {unit.code ? (
                          <div className="flex items-center gap-2 min-w-0">
                            <Hash className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                            <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-text truncate')}>{unit.code}</span>
                          </div>
                        ) : (
                          <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5"><div className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-text truncate')}>{unit.description || '-'}</div></td>
                      <td className="px-3 py-2.5">
                        {unit.isActive ? (
                          <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-success-100 text-success-800')}>
                            <CheckCircle className="h-3 w-3" strokeWidth={2} /> Ativa
                          </span>
                        ) : (
                          <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-error-100 text-error-800')}>
                            <XCircle className="h-3 w-3" strokeWidth={2} /> Inativa
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => handleEdit(unit)} className={DesignTokens.button.icon} title="Editar">
                            <Edit className="h-4 w-4" strokeWidth={2} />
                          </button>
                          <button type="button" onClick={() => handleDelete(unit)} className={clsx(DesignTokens.button.icon, '!text-error-600 hover:!bg-error-50')} title="Excluir">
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
  );
};

