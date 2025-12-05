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
    <div className="flex items-center justify-between rounded border border-info-200 bg-info-50 px-3 py-1.5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-info-900">
          {selectedCount} selecionada{selectedCount !== 1 ? 's' : ''}
        </span>
        <Button variant="ghost" size="sm" onClick={onDeselectAll} className="h-6 px-2">
          <X className="h-3 w-3" />
        </Button>
      </div>

      <div className="flex items-center gap-1">
        <Button variant="secondary" size="sm" onClick={() => onExport('excel')} className="h-6 px-2">
          <Download className="h-3 w-3" />
        </Button>
        <Button variant="secondary" size="sm" onClick={onBulkStatusChange} className="h-6 px-2">
          <ArrowUpDown className="h-3 w-3" />
        </Button>
        <Button variant="error" size="sm" onClick={onBulkCancel} className="h-6 px-2">
          <Ban className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
};







