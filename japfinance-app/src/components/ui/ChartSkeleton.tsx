import clsx from 'clsx';

interface ChartSkeletonProps {
  className?: string;
  height?: number;
}

export const ChartSkeleton = ({ className, height = 300 }: ChartSkeletonProps) => (
  <div className={clsx('glass-card p-6 rounded-2xl animate-pulse', className)}>
    <div className="h-6 w-1/3 bg-neutral-200 rounded mb-6" />
    <div 
      className="bg-neutral-200 rounded"
      style={{ height: `${height}px` }}
    />
  </div>
);


