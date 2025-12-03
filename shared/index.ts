/**
 * Ponto de entrada principal para a biblioteca compartilhada JAPHub
 * Versão otimizada - apenas exports realmente utilizados
 */

// ===== TIPOS ESSENCIAIS =====
export * from './types/ApiError';
export * from './types/ApiResponse';

// ===== SERVIÇOS CORE =====
export { ApiClient } from './services/ApiClient';
export { ErrorHandler } from './services/ErrorHandler';

// ===== COMPONENTES UI ESSENCIAIS =====
export { ErrorBoundary, useErrorHandler } from './components/ErrorBoundary';
export { LoadingSpinner, LoadingCard, LoadingTable, LoadingList } from './components/LoadingSpinner';
export { ErrorToast, useErrorToast } from './components/ErrorToast';

// ===== COMPONENTES DE TABELA =====
export { AdvancedDataTable } from './components/table/AdvancedDataTable';
export { EmptyState } from './components/table/EmptyState';
export { FilterPanel } from './components/table/FilterPanel';
export { ColumnSettingsModal } from './components/table/ColumnSettingsModal';
export { ExportModal } from './components/table/ExportModal';
export type { ColumnFilter, FilterOperator } from './components/table/FilterPanel';

// ===== COMPONENTES DE INBOX =====
export { InboxItem } from './components/inbox/InboxItem';

// ===== COMPONENTES DE AUDIT =====
export { HistoryModal } from './components/audit/HistoryModal';
export type { AuditLogEntry } from './components/audit/HistoryModal';

// ===== UTILITÁRIOS ESSENCIAIS =====
export * from './utils/config';
export * from './utils/auth';
export * from './utils/tokenValidation';
export * from './utils/fieldMapping';
