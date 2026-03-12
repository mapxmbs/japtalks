import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from '../forms/Button';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Optional total items for "Showing X–Y of Z" */
  totalItems?: number;
  pageSize?: number;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize = 10,
  className,
}: PaginationProps) {
  const start = totalItems != null ? (page - 1) * pageSize + 1 : null;
  const end = totalItems != null ? Math.min(page * pageSize, totalItems) : null;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-between gap-4 sm:flex-row sm:gap-6',
        className
      )}
    >
      {totalItems != null && start != null && end != null && (
        <p className="text-sm text-japhub-gray-medium">
          Mostrando {start}–{end} de {totalItems}
        </p>
      )}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-[6rem] text-center text-sm font-medium text-japhub-black">
          Página {page} de {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Próxima página"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
