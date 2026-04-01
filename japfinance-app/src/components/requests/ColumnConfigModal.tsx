import { useState } from 'react';
import { X, GripVertical, Pin, PinOff } from 'lucide-react';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';

interface Column {
  id: string;
  label: string;
  sortable?: boolean;
  pinned?: boolean;
  visible: boolean;
}

interface ColumnConfigModalProps {
  columns: Column[];
  visibleColumns: Column[];
  onUpdateColumn: (id: string, updates: Partial<Column>) => void;
  onReorderColumns: (columns: Column[]) => void;
  onReset: () => void;
  onClose: () => void;
  isOpen: boolean;
}

export const ColumnConfigModal = ({
  columns,
  visibleColumns,
  onUpdateColumn,
  onReorderColumns,
  onReset,
  onClose,
  isOpen,
}: ColumnConfigModalProps) => {
  const [localColumns, setLocalColumns] = useState(visibleColumns);

  const handleToggleVisibility = (id: string) => {
    const column = localColumns.find((c) => c.id === id);
    if (column) {
      const updated = localColumns.map((c) =>
        c.id === id ? { ...c, visible: !c.visible } : c
      );
      setLocalColumns(updated);
      onUpdateColumn(id, { visible: !column.visible });
    }
  };

  const handleTogglePin = (id: string) => {
    const column = localColumns.find((c) => c.id === id);
    if (column) {
      const updated = localColumns.map((c) =>
        c.id === id ? { ...c, pinned: !c.pinned } : c
      );
      setLocalColumns(updated);
      onUpdateColumn(id, { pinned: !column.pinned });
    }
  };

  const handleApply = () => {
    onReorderColumns(localColumns);
    onClose();
  };

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Configurar Colunas">
      <div className="w-full max-w-2xl">

        <div className="mb-6 space-y-2">
          {localColumns.map((column) => (
            <div
              key={column.id}
              className="flex items-center justify-between rounded-lg border border-japhub-gray-light bg-white p-3"
            >
              <div className="flex items-center gap-3">
                <GripVertical className="h-5 w-5 text-japhub-gray-medium" />
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={column.visible}
                    onChange={() => handleToggleVisibility(column.id)}
                    className="h-4 w-4 rounded border-japhub-gray-medium/30 text-info-600 focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                  />
                  <span className="text-sm font-medium text-japhub-text">{column.label}</span>
                </label>
              </div>
              <button
                onClick={() => handleTogglePin(column.id)}
                className={`p-1 ${column.pinned ? 'text-info-600' : 'text-japhub-gray-medium'}`}
                title={column.pinned ? 'Desafixar coluna' : 'Fixar coluna'}
              >
                {column.pinned ? <Pin className="h-4 w-4" /> : <PinOff className="h-4 w-4" />}
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <Button variant="ghost" size="md" onClick={onReset}>
            Restaurar Padrão
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" size="md" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" size="md" onClick={handleApply}>
              Aplicar
            </Button>
          </div>
        </div>
      </div>
    </OverlayModal>
  );
};





