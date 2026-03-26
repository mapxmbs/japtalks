import clsx from 'clsx';

interface ChartSkeletonProps {
  className?: string;
  height?: number;
}

export const ChartSkeleton = ({ className, height = 300 }: ChartSkeletonProps) => (
  <div className={clsx('rounded-xl border border-zinc-200 bg-white shadow-sm p-6 animate-pulse', className)}>
    <div className="h-5 w-1/3 bg-zinc-200 rounded mb-4" />
    <div
      className="bg-zinc-200 rounded"
      style={{ height: `${height}px` }}
    />
  </div>
);


