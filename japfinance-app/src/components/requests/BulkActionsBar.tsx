import clsx from 'clsx';
import { X, Download, Ban, ArrowUpDown } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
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
    <div
      className={clsx(
        'flex items-center justify-between rounded-xl border border-japhub-gray-light bg-japhub-gray-light/90 px-3 py-2 shadow-sm',
      )}
    >
      <div className="flex items-center gap-2">
        <span className={clsx(DesignTokens.typography.bodySmall, 'font-semibold text-japhub-text')}>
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







