import { X, Download, Ban, ArrowUpDown } from 'lucide-react';
import { Button } from '../ui/Button';

interface BulkActionsBarProps {
  selectedCount: number;
  onDeselectAll: () => void;
  onBulkCancel: () => void;
  onBulkStatusChange: () => void;
  onExport: (format: 'excel' | 'csv') => void;
}

export const BulkActionsBar = ({
  selectedCount,
  onDeselectAll,
  onBulkCancel,
  onBulkStatusChange,
  onExport,
}: BulkActionsBarProps) => {
  return (
    <div className="sticky top-0 z-20 mb-4 flex items-center justify-between rounded-lg border border-info-200 bg-info-50 px-4 py-3 shadow-sm">
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold text-info-900">
          {selectedCount} solicitação{selectedCount !== 1 ? 'ões' : ''} selecionada{selectedCount !== 1 ? 's' : ''}
        </span>
        <Button variant="ghost" size="sm" onClick={onDeselectAll}>
          <X className="h-4 w-4" />
          Remover seleção
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => onExport('excel')}>
          <Download className="mr-2 h-4 w-4" />
          Exportar
        </Button>
        <Button variant="secondary" size="sm" onClick={onBulkStatusChange}>
          <ArrowUpDown className="mr-2 h-4 w-4" />
          Alterar Status
        </Button>
        <Button variant="error" size="sm" onClick={onBulkCancel}>
          <Ban className="mr-2 h-4 w-4" />
          Cancelar
        </Button>
      </div>
    </div>
  );
};






