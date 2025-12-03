/**
 * Ponto de entrada simplificado para a biblioteca compartilhada
 * (Sem componentes React por enquanto)
 */
// Tipos
export * from './types/ApiError';
export * from './types/ApiResponse';
export * from './types/Approval';
// Serviços
export { ApiClient } from './services/ApiClient';
export { ErrorHandler } from './services/ErrorHandler';
// Hooks (sem componentes React)
export * from './hooks/useApi';
// Utilitários
export * from './utils/constants';
export * from './utils/helpers';
//# sourceMappingURL=index-simple.js.map