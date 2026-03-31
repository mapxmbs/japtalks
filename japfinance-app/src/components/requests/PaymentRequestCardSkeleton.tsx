import { Skeleton } from '../ui/Skeleton';

interface PaymentRequestCardSkeletonProps {
  count?: number;
}

/**
 * Skeleton loader para PaymentRequestCard
 * Simula a estrutura visual do card durante o carregamento
 */
export const PaymentRequestCardSkeleton = ({ count = 3 }: PaymentRequestCardSkeletonProps) => {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, index) => (
        <article
          key={index}
          className="rounded-2xl border border-japhub-gray-medium/20 bg-white px-3 py-2.5 shadow-[0_1px_4px_rgba(32,33,33,0.06)] ring-1 ring-japhub-gray-medium/10"
          aria-hidden="true"
        >
          <div className="flex flex-col gap-3">
            {/* Header - Badges e informações de status */}
            <header className="flex items-center gap-2 flex-wrap">
              <Skeleton variant="rectangular" height={24} width={100} className="rounded-full" />
              <Skeleton variant="rectangular" height={24} width={80} className="rounded-full" />
              <Skeleton variant="rectangular" height={20} width={120} />
            </header>

            {/* Body - Título, descrição e metadados */}
            <section className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4">
                {/* Lado Esquerdo - Informações Principais */}
                <div className="flex-1 min-w-0 space-y-2">
                  {/* Item/Título */}
                  <div className="flex items-start gap-2">
                    <Skeleton variant="circular" width={16} height={16} className="mt-0.5" />
                    <div className="flex-1 min-w-0 space-y-2">
                      <Skeleton variant="text" height={20} width="70%" />
                      <Skeleton variant="text" height={14} width="85%" />
                    </div>
                  </div>

                  {/* Informações Secundárias */}
                  <div className="flex items-center gap-4 flex-wrap">
                    <Skeleton variant="rectangular" height={16} width={120} />
                    <Skeleton variant="rectangular" height={16} width={100} />
                    <Skeleton variant="rectangular" height={16} width={90} />
                  </div>
                </div>

                {/* Lado Direito - Valor */}
                <div className="flex flex-col items-end gap-1">
                  <Skeleton variant="text" height={16} width={80} />
                  <Skeleton variant="text" height={24} width={120} />
                </div>
              </div>
            </section>

            {/* Footer - Ações e progresso */}
            <footer className="flex items-center justify-between gap-2 pt-2 border-t border-japhub-gray-light">
              <div className="flex items-center gap-2">
                <Skeleton variant="rectangular" height={32} width={100} className="rounded-xl" />
                <Skeleton variant="rectangular" height={32} width={80} className="rounded-xl" />
              </div>
              <Skeleton variant="rectangular" height={32} width={120} className="rounded-xl" />
            </footer>
          </div>
        </article>
      ))}
    </div>
  );
};
