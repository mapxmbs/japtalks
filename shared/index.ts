/**
 * Ponto de entrada principal para a biblioteca compartilhada JAPHub
 * Versão otimizada - apenas exports realmente utilizados
 */

// ===== TIPOS ESSENCIAIS =====
export * from './types/ApiError';
export * from './types/ApiResponse';
export * from './types/tableV2';
export * from './types/JapReceive';

// ===== SERVIÇOS CORE =====
export { ApiClient } from './services/ApiClient';
export { ErrorHandler } from './services/ErrorHandler';

// ===== COMPONENTES UI ESSENCIAIS =====
export { ErrorBoundary, useErrorHandler } from './components/ErrorBoundary';
export { LoadingSpinner, LoadingCard, LoadingTable, LoadingList } from './components/LoadingSpinner';
export {
  JapHubLoadingView,
  JapHubSpinningMark,
  JapHubDefaultCube,
} from './components/JapHubLoadingView';
export type {
  JapHubLoadingViewProps,
  JapHubLoadingVariant,
  JapHubSpinningMarkProps,
  JapHubSpinSize,
} from './components/JapHubLoadingView';
export { ErrorToast, useErrorToast } from './components/ErrorToast';


// ===== COMPONENTES DE INBOX =====
export { InboxItem } from './components/inbox/InboxItem';

// ===== COMPONENTES DE AUDIT =====
export { HistoryModal } from './components/audit/HistoryModal';

// ===== DESIGN TOKENS (Tailwind — apps com tema alinhado) =====
export { DesignTokens } from './designTokens';

// ===== LAYOUT HUB (sidebar escura + headers — alinhado JapStation) =====
export { HubSidebarBrandPanel } from './components/layout/HubSidebarBrandPanel';
export type { HubSidebarBrandPanelProps } from './components/layout/HubSidebarBrandPanel';
export { HubSidebarNavItemTooltip } from './components/layout/HubSidebarNavItemTooltip';
export type { HubSidebarNavItemTooltipProps } from './components/layout/HubSidebarNavItemTooltip';
export { HubShellSidebarFooter } from './components/layout/HubShellSidebarFooter';
export type { HubShellSidebarFooterProps } from './components/layout/HubShellSidebarFooter';
export { hubSidebarNavSectionLabelClass, hubSidebarNavItemClass } from './components/layout/hubSidebarNav';
export { HubMainHeaderShell } from './components/layout/HubMainHeaderShell';
export type { HubMainHeaderShellProps } from './components/layout/HubMainHeaderShell';
export { HubMainHeaderRow } from './components/layout/HubMainHeaderRow';
export type { HubMainHeaderRowProps } from './components/layout/HubMainHeaderRow';
export { HubMainHeaderBar } from './components/layout/HubMainHeaderBar';
export type { HubMainHeaderBarProps } from './components/layout/HubMainHeaderBar';
export { HubShellTopbar } from './components/layout/HubShellTopbar';
export type { HubShellTopbarProps, HubShellTopbarUser } from './components/layout/HubShellTopbar';
export { HubTopbar } from './components/layout/HubTopbar';
export type { HubTopbarProps, HubTopbarUser } from './components/layout/HubTopbar';
export { HubSloganFooter } from './components/layout/HubSloganFooter';
export type { HubSloganFooterProps } from './components/layout/HubSloganFooter';
export { HubArosFooter } from './components/layout/HubArosFooter';
export type { HubArosFooterProps } from './components/layout/HubArosFooter';
export { PageToolbar } from './components/layout/PageToolbar';
export type { PageToolbarProps, PageToolbarFilterOption, PageToolbarViewOption } from './components/layout/PageToolbar';

// ===== TIPOS DE APROVAÇÃO =====
export type {
  ApprovalWorkflowSettings,
  Approver,
  ApprovalAction,
  ApprovalStatus,
  FormWithApproval,
  SubmissionWithApproval,
  ConfigureApprovalRequest,
  ProcessApprovalRequest,
  ApprovalConfigResponse,
  ApprovalProcessResponse,
  ApprovalStats,
} from './types/Approval';

// ===== UTILITÁRIOS ESSENCIAIS =====
export * from './utils/config';
export * from './utils/auth';
export * from './utils/tokenValidation';
export * from './utils/fieldMapping';
