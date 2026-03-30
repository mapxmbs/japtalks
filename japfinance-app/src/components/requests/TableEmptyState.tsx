import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { FileSearch } from 'lucide-react';
import { Button } from '../ui/Button';

interface TableEmptyStateProps {
  onClearFilters?: () => void;
}

export const TableEmptyState = ({ onClearFilters }: TableEmptyStateProps) => {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center rounded-2xl border border-zinc-200/90 py-16',
        'bg-gradient-to-b from-zinc-100/90 to-zinc-50/80',
        'shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
      )}
    >
      <FileSearch className="h-16 w-16 text-zinc-400" strokeWidth={1.25} />
      <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mt-4')}>
        Nenhuma solicitação encontrada
      </h3>
      <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 max-w-md text-center text-zinc-600')}>
        Tente ajustar os filtros ou criar uma nova solicitação
      </p>
      {onClearFilters && (
        <Button variant="secondary" size="md" className="mt-4" onClick={onClearFilters}>
          Limpar Filtros
        </Button>
      )}
    </div>
  );
};





