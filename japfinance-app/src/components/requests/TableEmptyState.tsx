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
        'flex flex-col items-center justify-center rounded-2xl border border-japhub-gray-light py-16',
        'bg-gradient-to-b from-japhub-gray-light/90 to-japhub-gray-light/50',
        'shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
      )}
    >
      <FileSearch className="h-16 w-16 text-japhub-gray-medium/70" strokeWidth={1.25} />
      <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mt-4')}>
        Nenhuma solicitação encontrada
      </h3>
      <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 max-w-md text-center text-japhub-gray-medium')}>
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





