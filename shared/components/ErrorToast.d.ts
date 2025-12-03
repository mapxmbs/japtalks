/**
 * Sistema de toast para erros padronizado
 *
 * Este componente exibe notificações de erro de forma consistente em todas as aplicações.
 * Utiliza o tipo ApiError da biblioteca compartilhada para garantir padronização.
 *
 * Características:
 * - Exibição automática com animações suaves
 * - Diferentes estilos visuais baseados no tipo de erro
 * - Detalhes técnicos em modo de desenvolvimento
 * - Auto-hide configurável
 * - Botão de fechamento manual
 *
 * @author JAPHub Team
 * @version 1.0.0
 * @since 2025-10-02
 */
import React from 'react';
import { ApiError } from '../types/ApiError';
/**
 * Props do componente ErrorToast
 */
interface ErrorToastProps {
    /** Objeto de erro ApiError a ser exibido (null para ocultar) */
    error: ApiError | null;
    /** Callback executado quando o toast é fechado */
    onDismiss: () => void;
    /** Habilita auto-hide do toast após o tempo especificado */
    autoHide?: boolean;
    /** Duração em milissegundos antes do auto-hide (padrão: 5000ms) */
    duration?: number;
}
export declare const ErrorToast: React.FC<ErrorToastProps>;
/**
 * Hook para gerenciar toasts de erro
 *
 * Este hook fornece uma interface simples para controlar a exibição de toasts de erro
 * em qualquer componente da aplicação. Integra-se perfeitamente com o ErrorToast.
 *
 * @returns Objeto com estado do erro e funções de controle
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { error, showError, dismissError } = useErrorToast()
 *
 *   const handleApiCall = async () => {
 *     try {
 *       await someApiCall()
 *     } catch (err) {
 *       showError(err) // Exibe o toast de erro
 *     }
 *   }
 *
 *   return (
 *     <div>
 *       <button onClick={handleApiCall}>Fazer chamada</button>
 *       <ErrorToast error={error} onDismiss={dismissError} />
 *     </div>
 *   )
 * }
 * ```
 */
export declare function useErrorToast(): {
    error: ApiError | null;
    showError: (apiError: ApiError) => void;
    dismissError: () => void;
};
export {};
//# sourceMappingURL=ErrorToast.d.ts.map