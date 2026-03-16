import clsx from 'clsx';

interface MetricCardSkeletonProps {
  className?: string;
}

export const MetricCardSkeleton = ({ className }: MetricCardSkeletonProps) => (
  <div
    className={clsx(
      'rounded-xl border border-gray-200 bg-white shadow-sm p-5 animate-pulse',
      className
    )}
  >
    <div className="flex items-start justify-between gap-3 mb-3">
      <div className="h-3 w-24 bg-gray-200 rounded" />
      <div className="h-10 w-10 rounded-xl bg-gray-200" />
    </div>
    <div className="h-6 w-32 bg-gray-200 rounded mb-2" />
    <div className="h-3 w-full max-w-[80%] bg-gray-200 rounded" />
  </div>
);


