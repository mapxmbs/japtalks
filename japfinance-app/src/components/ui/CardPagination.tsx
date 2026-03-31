import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface CardPaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  showLimitSelector?: boolean;
}

/**
 * CardPagination - Componente de paginação para listas de cards
 * 
 * Exibe controles de paginação com botões anterior/próximo e informações de página atual.
 * Similar ao TablePagination mas otimizado para visualização em cards.
 */
export const CardPagination = ({
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  showLimitSelector = false,
}: CardPaginationProps) => {
  const totalPages = Math.ceil(total / limit);
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  if (totalPages <= 1 && !showLimitSelector) {
    return null; // Não mostrar paginação se houver apenas uma página
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-japhub-gray-medium/25 bg-japhub-gray-light/80 px-4 py-3 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="text-sm text-japhub-gray-medium">
          Mostrando <span className="font-medium text-japhub-text">{start}-{end}</span> de{' '}
          <span className="font-medium text-japhub-text">{total}</span> solicitações
        </span>
        {showLimitSelector && onLimitChange && (
          <div className="flex items-center gap-2">
            <label className="text-xs text-japhub-gray-medium">Por página:</label>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="rounded-lg border border-japhub-gray-medium/35 bg-white px-2 py-1 text-xs text-japhub-gray-dark focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/15 focus-visible:ring-offset-1"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
            className="h-8 px-3"
            aria-label="Página anterior"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="ml-1 hidden sm:inline">Anterior</span>
          </Button>
          
          <div className="flex items-center gap-1">
            {/* Mostrar números de página se não houver muitas páginas */}
            {totalPages <= 7 ? (
              Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <Button
                  key={pageNum}
                  variant={pageNum === page ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => onPageChange(pageNum)}
                  className={`h-8 min-w-[32px] px-2 ${
                    pageNum === page
                      ? 'bg-info-600 text-white'
                      : 'text-japhub-gray-medium hover:text-japhub-text'
                  }`}
                  aria-label={`Ir para página ${pageNum}`}
                  aria-current={pageNum === page ? 'page' : undefined}
                >
                  {pageNum}
                </Button>
              ))
            ) : (
              <>
                {/* Primeira página */}
                {page > 3 && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onPageChange(1)}
                      className="h-8 min-w-[32px] px-2 text-japhub-gray-medium hover:text-japhub-text"
                    >
                      1
                    </Button>
                    {page > 4 && (
                      <span className="px-1 text-japhub-gray-medium">...</span>
                    )}
                  </>
                )}
                
                {/* Páginas ao redor da atual */}
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  
                  if (pageNum < 1 || pageNum > totalPages) return null;
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={pageNum === page ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => onPageChange(pageNum)}
                      className={`h-8 min-w-[32px] px-2 ${
                        pageNum === page
                          ? 'bg-info-600 text-white'
                          : 'text-japhub-gray-medium hover:text-japhub-text'
                      }`}
                      aria-label={`Ir para página ${pageNum}`}
                      aria-current={pageNum === page ? 'page' : undefined}
                    >
                      {pageNum}
                    </Button>
                  );
                })}
                
                {/* Última página */}
                {page < totalPages - 2 && (
                  <>
                    {page < totalPages - 3 && (
                      <span className="px-1 text-japhub-gray-medium">...</span>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onPageChange(totalPages)}
                      className="h-8 min-w-[32px] px-2 text-japhub-gray-medium hover:text-japhub-text"
                    >
                      {totalPages}
                    </Button>
                  </>
                )}
              </>
            )}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="h-8 px-3"
            aria-label="Próxima página"
          >
            <span className="mr-1 hidden sm:inline">Próxima</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

