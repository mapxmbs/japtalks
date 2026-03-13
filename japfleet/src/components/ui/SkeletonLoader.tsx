import React from 'react';

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

const SkeletonBase: React.FC<SkeletonProps> = ({
  className = '',
  width,
  height,
  rounded = 'md',
}) => {
  const roundedClasses = {
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    full: 'rounded-full',
  };

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      className={`bg-gray-200 animate-pulse ${roundedClasses[rounded]} ${className}`}
      style={style}
    />
  );
};

export const FormCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-2">
          <SkeletonBase height={24} width="70%" rounded="md" />
          <SkeletonBase height={16} width="90%" rounded="md" />
        </div>
        <SkeletonBase width={40} height={40} rounded="lg" />
      </div>
      <div className="flex gap-4">
        <SkeletonBase height={20} width={80} rounded="md" />
        <SkeletonBase height={20} width={80} rounded="md" />
        <SkeletonBase height={20} width={80} rounded="md" />
      </div>
      <div className="flex items-center justify-between pt-2">
        <SkeletonBase height={16} width={120} rounded="md" />
        <SkeletonBase height={32} width={100} rounded="lg" />
      </div>
    </div>
  );
};

export const FormCardSkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <FormCardSkeleton key={i} />
      ))}
    </div>
  );
};

export const StatsCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <SkeletonBase width={48} height={48} rounded="lg" />
        <SkeletonBase width={60} height={20} rounded="md" />
      </div>
      <div className="space-y-2">
        <SkeletonBase height={32} width="60%" rounded="md" />
        <SkeletonBase height={16} width="80%" rounded="md" />
      </div>
    </div>
  );
};

export const StatsCardSkeletonGrid: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <StatsCardSkeleton key={i} />
      ))}
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 5,
}) => {
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200">
        <SkeletonBase height={24} width="30%" rounded="md" />
      </div>
      <div className="p-6 space-y-4">
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((_, i) => (
            <SkeletonBase key={i} height={20} width="80%" rounded="md" />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid gap-4 py-3 border-b border-gray-100"
            style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
          >
            {Array.from({ length: cols }).map((_, colIndex) => (
              <SkeletonBase key={colIndex} height={16} width="70%" rounded="md" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ListSkeleton: React.FC<{ items?: number }> = ({ items = 5 }) => {
  return (
    <div className="space-y-3">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="bg-white rounded-2xl shadow-lg border border-gray-200 p-4">
          <div className="flex items-center gap-4">
            <SkeletonBase width={48} height={48} rounded="lg" />
            <div className="flex-1 space-y-2">
              <SkeletonBase height={20} width="60%" rounded="md" />
              <SkeletonBase height={16} width="80%" rounded="md" />
            </div>
            <SkeletonBase height={32} width={80} rounded="lg" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const ChartSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <SkeletonBase height={24} width="40%" rounded="md" />
        <SkeletonBase height={32} width={120} rounded="lg" />
      </div>
      <SkeletonBase height={300} width="100%" rounded="lg" />
    </div>
  );
};

export const Skeleton: React.FC<SkeletonProps> = (props) => {
  return <SkeletonBase {...props} />;
};
