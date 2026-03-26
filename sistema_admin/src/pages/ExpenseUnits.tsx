import React, { useState, useEffect } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  Building2,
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

interface ExpenseUnitsProps {
  leadingSlot?: React.ReactNode;
}

export const ExpenseUnits: React.FC<ExpenseUnitsProps> = ({ leadingSlot }) => {
  const [units, setUnits] = useState<ExpenseUnit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  const toolbarFilters: any[] = [
    { id: 'total', label: 'Total', icon: Building2 as any },
    { id: 'active', label: 'Ativas', icon: CheckCircle as any },
    { id: 'inactive', label: 'Inativas', icon: XCircle as any },
  ];

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        leadingSlot={leadingSlot}
        filters={toolbarFilters}
        activeFilter={cardFilter}
        onFilterChange={(id) => setCardFilter(id as typeof cardFilter)}
        searchPlaceholder="Buscar por nome, código ou descrição..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        primaryActionIcon={Plus as any}
        primaryActionLabel="Nova Unidade"
        onPrimaryAction={handleCreate}
        showPrimaryAction
      />

      {filteredUnits.length === 0 ? (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-12 text-center')}>
          <div className={clsx('w-12 h-12 bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4', DesignTokens.border.radius)}>
            <Building2 className="h-6 w-6 text-white" strokeWidth={2} />
          </div>
          <h3 className={clsx(DesignTokens.typography.label, 'text-base mb-2')}>
            {searchTerm || statusFilter !== 'all' || cardFilter !== 'total' ? 'Nenhuma unidade encontrada' : 'Nenhuma unidade cadastrada'}
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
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
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden min-w-0 shadow-card')}>
          <div className="overflow-x-auto min-w-0 w-full">
            <table className="w-full table-fixed divide-y divide-zinc-100">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>Nome</th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>Código</th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>Descrição</th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>Status</th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-right')}>Ações</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {filteredUnits.map((unit) => (
                  <tr key={unit.id} className={clsx('hover:bg-zinc-50/80', DesignTokens.animation.transition)}>
                    <td className="px-3 py-3"><div className={clsx(DesignTokens.typography.label, 'truncate')}>{unit.name}</div></td>
                    <td className="px-3 py-3">
                      {unit.code ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <Hash className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                          <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-text truncate')}>{unit.code}</span>
                        </div>
                      ) : (
                        <span className={DesignTokens.typography.bodySmall}>-</span>
                      )}
                    </td>
                    <td className="px-3 py-3"><div className={clsx(DesignTokens.typography.bodySmall, 'truncate')}>{unit.description || '-'}</div></td>
                    <td className="px-3 py-3">
                      {unit.isActive ? (
                        <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-sm font-medium bg-success-100 text-success-800')}>
                          <CheckCircle className="h-3 w-3" strokeWidth={2} /> Ativa
                        </span>
                      ) : (
                        <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-sm font-medium bg-error-100 text-error-800')}>
                          <XCircle className="h-3 w-3" strokeWidth={2} /> Inativa
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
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
