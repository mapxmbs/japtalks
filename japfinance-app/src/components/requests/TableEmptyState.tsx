import { FileSearch } from 'lucide-react';
import { Button } from '../ui/Button';

interface TableEmptyStateProps {
  onClearFilters?: () => void;
}

export const TableEmptyState = ({ onClearFilters }: TableEmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white py-16">
      <FileSearch className="h-16 w-16 text-japhub-gray-medium" />
      <h3 className="mt-4 text-lg font-semibold text-japhub-gray-dark">
        Nenhuma solicitação encontrada
      </h3>
      <p className="mt-2 text-sm text-japhub-gray-medium">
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





