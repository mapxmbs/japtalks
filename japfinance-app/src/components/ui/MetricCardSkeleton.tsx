import clsx from 'clsx';

interface MetricCardSkeletonProps {
  className?: string;
}

export const MetricCardSkeleton = ({ className }: MetricCardSkeletonProps) => (
  <div
    className={clsx(
      'glass-card p-8 rounded-3xl animate-pulse',
      className
    )}
  >
    <div className="flex flex-col items-center justify-center gap-4 w-full">
      <div className="w-16 h-16 rounded-2xl bg-neutral-200" />
      <div className="w-24 h-3 bg-neutral-200 rounded" />
      <div className="w-32 h-8 bg-neutral-200 rounded" />
      <div className="w-48 h-3 bg-neutral-200 rounded" />
    </div>
  </div>
);


