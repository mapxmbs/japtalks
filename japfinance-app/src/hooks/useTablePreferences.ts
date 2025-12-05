import { useState, useCallback, useEffect } from 'react';

export interface Column {
  id: string;
  label: string;
  sortable?: boolean;
  pinned?: boolean;
  visible: boolean;
}

export type ColumnConfig = Column;

const DEFAULT_COLUMNS: Column[] = [
  { id: 'id', label: 'ID', sortable: true, pinned: false, visible: true },
  { id: 'requester', label: 'Solicitante', sortable: true, pinned: false, visible: true },
  { id: 'createdAt', label: 'Data de Criação', sortable: true, pinned: false, visible: true },
  { id: 'type', label: 'Tipo', sortable: true, pinned: false, visible: true },
  { id: 'status', label: 'Status', sortable: true, pinned: false, visible: true },
  { id: 'amount', label: 'Valor', sortable: true, pinned: false, visible: true },
  { id: 'dueDate', label: 'Vencimento', sortable: true, pinned: false, visible: true },
  { id: 'supplier', label: 'Fornecedor', sortable: true, pinned: false, visible: true },
  { id: 'costCenter', label: 'Centro de Custo', sortable: true, pinned: false, visible: true },
  { id: 'attachments', label: 'Anexos', sortable: false, pinned: false, visible: true },
];

const STORAGE_KEY = 'jappay-table-preferences';

export const useTablePreferences = () => {
  const [columns, setColumns] = useState<Column[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Erro ao carregar preferências da tabela:', error);
    }
    return DEFAULT_COLUMNS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(columns));
    } catch (error) {
      console.error('Erro ao salvar preferências da tabela:', error);
    }
  }, [columns]);

  const visibleColumns = columns.filter((col) => col.visible);

  const updateColumn = useCallback((id: string, updates: Partial<Column>) => {
    setColumns((prev) =>
      prev.map((col) => (col.id === id ? { ...col, ...updates } : col))
    );
  }, []);

  const reorderColumns = useCallback((newColumns: Column[]) => {
    setColumns(newColumns);
  }, []);

  const toggleColumnVisibility = useCallback((id: string) => {
    updateColumn(id, { visible: !columns.find((c) => c.id === id)?.visible });
  }, [columns, updateColumn]);

  const toggleColumnPin = useCallback((id: string) => {
    updateColumn(id, { pinned: !columns.find((c) => c.id === id)?.pinned });
  }, [columns, updateColumn]);

  const resetToDefault = useCallback(() => {
    setColumns(DEFAULT_COLUMNS);
  }, []);

  return {
    columns,
    visibleColumns,
    updateColumn,
    reorderColumns,
    toggleColumnVisibility,
    toggleColumnPin,
    resetToDefault,
  };
};





