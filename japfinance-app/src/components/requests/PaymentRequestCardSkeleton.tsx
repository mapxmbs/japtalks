import { Skeleton } from '../ui/Skeleton';

interface PaymentRequestCardSkeletonProps {
  count?: number;
}

export const PaymentRequestCardSkeleton = ({ count = 3 }: PaymentRequestCardSkeletonProps) => {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: count }).map((_, index) => (
        <article
          key={index}
          className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5"
          aria-hidden="true"
        >
          <div className="flex flex-col gap-2.5">
            <header className="flex items-center gap-2">
              <Skeleton variant="rectangular" height={22} width={90} className="rounded-full" />
              <Skeleton variant="rectangular" height={22} width={70} className="rounded-full" />
              <Skeleton variant="rectangular" height={18} width={100} />
            </header>

            <section className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <Skeleton variant="text" height={18} width="65%" />
                  <div className="flex items-center gap-3">
                    <Skeleton variant="rectangular" height={14} width={100} />
                    <Skeleton variant="rectangular" height={14} width={80} />
                    <Skeleton variant="rectangular" height={14} width={70} />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Skeleton variant="text" height={20} width={100} />
                </div>
              </div>
            </section>
          </div>
        </article>
      ))}
    </div>
  );
};
