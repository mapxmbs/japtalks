/**
 * @japhub/ui - JAPHub Design System UI component library
 */

// --- Utils ---
export { cn } from './utils/cn';

// --- Tokens (single source of truth for design values) ---
export {
  colors,
  spacing,
  motion,
  hoverPattern,
  borderRadius,
  radius,
  shadows,
  breakpoints,
  typography,
  fontFamily,
  fontWeight,
  fontSize,
  letterSpacing,
} from './tokens';
export type { RadiusToken, ShadowToken, BreakpointToken } from './tokens';

// --- Theme (aggregated tokens - use theme.colors, theme.spacing, etc.) ---
export * as theme from './theme';

// --- Hooks ---
export { useBreakpoint, useSidebar, useToast } from './hooks';
export type { UseSidebarReturn, UseToastReturn, ToastOptions } from './hooks';

// --- Forms ---
export {
  Button,
  Input,
  Textarea,
  Select,
  Checkbox,
  Switch,
} from './components/forms';
export type {
  ButtonProps,
  ButtonVariant,
  ButtonSize,
  InputProps,
  TextareaProps,
  SelectProps,
  SelectOption,
  CheckboxProps,
  SwitchProps,
} from './components/forms';

// --- Data display ---
export {
  Card,
  InteractiveCard,
  MetricCard,
  NavigationCard,
  GlassCard,
  Badge,
  Tag,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Pagination,
  StatsCard,
  MetricGrid,
} from './components/data-display';
export type {
  CardProps,
  InteractiveCardProps,
  MetricCardProps,
  MetricCardVariant,
  NavigationCardProps,
  GlassCardProps,
  BadgeProps,
  BadgeVariant,
  TagProps,
  TagVariant,
  TableProps,
  TableHeaderProps,
  TableBodyProps,
  TableRowProps,
  TableHeadProps,
  TableCellProps,
  PaginationProps,
  StatsCardProps,
  MetricGridProps,
} from './components/data-display';

// --- Layout ---
export {
  Sidebar,
  SidebarContext,
  useSidebarVariant,
  Topbar,
  PageHeader,
  Footer,
  SidebarHeader,
  SidebarNavigation,
  SidebarFooter,
} from './components/layout';
export type {
  SidebarProps,
  SidebarVariant,
  SidebarHeaderProps,
  SidebarNavigationProps,
  SidebarFooterProps,
  TopbarProps,
  PageHeaderProps,
  FooterProps,
} from './components/layout';

// --- Navigation ---
export { NavLink, Breadcrumb, SidebarItem, SidebarGroup } from './components/navigation';
export type {
  NavLinkProps,
  BreadcrumbProps,
  BreadcrumbItem,
  SidebarItemProps,
  SidebarGroupProps,
} from './components/navigation';

// --- Primitives ---
export { Box, Stack, Grid, Text } from './components/primitives';
export type { BoxProps, StackProps, GridProps, TextProps } from './components/primitives';

// --- Feedback ---
export {
  Modal,
  Drawer,
  EmptyState,
  Spinner,
  Skeleton,
  ToastNotification,
} from './components/feedback';
export type {
  ModalProps,
  DrawerProps,
  EmptyStateProps,
  SpinnerProps,
  SkeletonProps,
  ToastNotificationProps,
  ToastVariant,
} from './components/feedback';
