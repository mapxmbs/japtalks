import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
import { useEffect, useState, useCallback } from 'react';
import { ErrorType } from '../types/ApiError';
const errorIcons = {
    [ErrorType.NETWORK_ERROR]: '🌐',
    [ErrorType.TIMEOUT_ERROR]: '⏱️',
    [ErrorType.UNAUTHORIZED]: '🔐',
    [ErrorType.FORBIDDEN]: '🚫',
    [ErrorType.NOT_FOUND]: '🔍',
    [ErrorType.VALIDATION_ERROR]: '⚠️',
    [ErrorType.SERVER_ERROR]: '🔥',
    [ErrorType.UNKNOWN_ERROR]: '❌'
};
const errorColors = {
    [ErrorType.NETWORK_ERROR]: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    [ErrorType.TIMEOUT_ERROR]: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    [ErrorType.UNAUTHORIZED]: 'bg-red-50 border-red-200 text-red-800',
    [ErrorType.FORBIDDEN]: 'bg-red-50 border-red-200 text-red-800',
    [ErrorType.NOT_FOUND]: 'bg-gray-50 border-gray-200 text-gray-800',
    [ErrorType.VALIDATION_ERROR]: 'bg-orange-50 border-orange-200 text-orange-800',
    [ErrorType.SERVER_ERROR]: 'bg-red-50 border-red-200 text-red-800',
    [ErrorType.UNKNOWN_ERROR]: 'bg-gray-50 border-gray-200 text-gray-800'
};
export const ErrorToast = ({ error, onDismiss, autoHide = true, duration = 5000 }) => {
    const [isVisible, setIsVisible] = useState(false);
    useEffect(() => {
        if (error) {
            setIsVisible(true);
            if (autoHide) {
                const timer = setTimeout(() => {
                    setIsVisible(false);
                    setTimeout(onDismiss, 300); // Aguarda animação de saída
                }, duration);
                return () => clearTimeout(timer);
            }
        }
        else {
            setIsVisible(false);
        }
    }, [error, autoHide, duration, onDismiss]);
    if (!error || !isVisible) {
        return null;
    }
    const icon = errorIcons[error.type] || '❌';
    const colorClass = errorColors[error.type] || errorColors[ErrorType.UNKNOWN_ERROR];
    return (_jsx("div", { className: "fixed top-4 right-4 z-50 max-w-sm w-full", children: _jsx("div", { className: `${colorClass} border rounded-lg shadow-lg p-4 transform transition-all duration-300 ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`, children: _jsxs("div", { className: "flex items-start", children: [_jsx("div", { className: "flex-shrink-0 text-lg mr-3", children: icon }), _jsxs("div", { className: "flex-1", children: [_jsx("h3", { className: "text-sm font-medium mb-1", children: getErrorTitle(error.type) }), _jsx("p", { className: "text-sm", children: error.userMessage || error.message || 'Erro desconhecido' }), process.env.NODE_ENV === 'development' && (_jsxs("details", { className: "mt-2", children: [_jsx("summary", { className: "text-xs cursor-pointer hover:underline", children: "Detalhes t\u00E9cnicos" }), _jsxs("div", { className: "mt-1 text-xs font-mono bg-black bg-opacity-10 p-2 rounded", children: [_jsxs("div", { children: ["Status: ", error.statusCode || 'N/A'] }), _jsxs("div", { children: ["Endpoint: ", error.endpoint || 'N/A'] }), _jsxs("div", { children: ["Timestamp: ", error.timestamp] }), error.originalError && (_jsxs("div", { children: ["Original: ", error.originalError.message] }))] })] }))] }), _jsx("button", { onClick: () => {
                            setIsVisible(false);
                            setTimeout(onDismiss, 300);
                        }, className: "flex-shrink-0 ml-2 text-gray-400 hover:text-gray-600", children: _jsx("svg", { className: "w-4 h-4", fill: "currentColor", viewBox: "0 0 20 20", children: _jsx("path", { fillRule: "evenodd", d: "M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z", clipRule: "evenodd" }) }) })] }) }) }));
};
function getErrorTitle(errorType) {
    const titles = {
        [ErrorType.NETWORK_ERROR]: 'Erro de Conexão',
        [ErrorType.TIMEOUT_ERROR]: 'Timeout',
        [ErrorType.UNAUTHORIZED]: 'Não Autorizado',
        [ErrorType.FORBIDDEN]: 'Acesso Negado',
        [ErrorType.NOT_FOUND]: 'Não Encontrado',
        [ErrorType.VALIDATION_ERROR]: 'Dados Inválidos',
        [ErrorType.SERVER_ERROR]: 'Erro do Servidor',
        [ErrorType.UNKNOWN_ERROR]: 'Erro Desconhecido'
    };
    return titles[errorType] || 'Erro';
}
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
export function useErrorToast() {
    const [error, setError] = useState(null);
    const showError = useCallback((apiError) => {
        setError(apiError);
    }, []);
    const dismissError = useCallback(() => {
        setError(null);
    }, []);
    return {
        error,
        showError,
        dismissError
    };
}
//# sourceMappingURL=ErrorToast.js.map