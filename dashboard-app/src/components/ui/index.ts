/**
 * JapHub Design System - UI Components
 * 
 * Barrel export de todos os componentes reutilizáveis do Design System
 */

// Core Components
export { StatsCard } from './StatsCard'
export type { StatsCardVariant } from './StatsCard'

export { SearchBar } from './SearchBar'

export { FilterTabs } from './FilterTabs'
export type { FilterTab } from './FilterTabs'

export { Badge } from './Badge'
export type { BadgeVariant, BadgeSize } from './Badge'

export { Button } from './Button'
export type { ButtonVariant, ButtonSize } from './Button'

export { Card } from './Card'
export type { CardVariant } from './Card'

export { EmptyState } from './EmptyState'

// Existing Components (mantidos para compatibilidade)
export { Modal, ConfirmModal } from './Modal'
export { DropdownButton } from './Dropdown'
export { Loading } from './Loading'
export { EnhancedLoadingSpinner } from './EnhancedLoadingSpinner'
export { EnhancedToast } from './EnhancedToast'

// Loading and Transitions
export { PageTransition } from './PageTransition'
export {
  Skeleton,
  FormCardSkeleton,
  FormCardSkeletonGrid,
  StatsCardSkeleton,
  StatsCardSkeletonGrid,
  TableSkeleton,
  ListSkeleton,
  ChartSkeleton,
} from './SkeletonLoader'
export { LoadingState } from './LoadingState'




