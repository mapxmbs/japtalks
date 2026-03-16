import React from 'react';
import {
  FormCardSkeletonGrid,
  StatsCardSkeletonGrid,
  TableSkeleton,
  ListSkeleton,
  ChartSkeleton,
} from './SkeletonLoader';

type LoadingType = 'form-cards' | 'stats-cards' | 'table' | 'list' | 'chart';

interface LoadingStateProps {
  type: LoadingType;
  count?: number;
  columns?: number;
  rows?: number;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  type,
  count = 4,
  columns = 4,
  rows = 5,
}) => {
  switch (type) {
    case 'form-cards':
      return <FormCardSkeletonGrid count={count} />;
    case 'stats-cards':
      return <StatsCardSkeletonGrid count={count} columns={columns} />;
    case 'table':
      return <TableSkeleton rows={rows} columns={columns} />;
    case 'list':
      return <ListSkeleton count={count} />;
    case 'chart':
      return <ChartSkeleton />;
    default:
      return <TableSkeleton rows={rows} columns={columns} />;
  }
};
