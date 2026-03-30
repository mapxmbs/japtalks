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

import React, { useEffect, useState, useCallback } from 'react';
import { ApiError, ErrorType } from '../types/ApiError';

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

export const ErrorToast: React.FC<ErrorToastProps> = ({
  error,
  onDismiss,
  autoHide = true,
  duration = 5000
}) => {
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
    } else {
      setIsVisible(false);
    }
  }, [error, autoHide, duration, onDismiss]);

  if (!error || !isVisible) {
    return null;
  }

  const icon = errorIcons[error.type] || '❌';
  const colorClass = errorColors[error.type] || errorColors[ErrorType.UNKNOWN_ERROR];

  return (
    <div className="fixed top-4 right-4 z-[340] max-w-sm w-full pr-[max(0.5rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))]">
      <div
        className={`${colorClass} border rounded-lg shadow-lg p-4 transform transition-all duration-300 ${
          isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
        }`}
      >
        <div className="flex items-start">
          <div className="flex-shrink-0 text-base mr-3">
            {icon}
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-medium mb-1">
              {getErrorTitle(error.type)}
            </h3>
            <p className="text-sm">
              {error.userMessage || error.message || 'Erro desconhecido'}
            </p>
            {process.env.NODE_ENV === 'development' && (
              <details className="mt-2">
                <summary className="text-sm cursor-pointer hover:underline">
                  Detalhes técnicos
                </summary>
                <div className="mt-1 text-sm font-mono bg-black bg-opacity-10 p-2 rounded">
                  <div>Status: {error.statusCode || 'N/A'}</div>
                  <div>Endpoint: {error.endpoint || 'N/A'}</div>
                  <div>Timestamp: {error.timestamp}</div>
                  {error.originalError && (
                    <div>Original: {error.originalError.message}</div>
                  )}
                </div>
              </details>
            )}
          </div>
          <button
            onClick={() => {
              setIsVisible(false);
              setTimeout(onDismiss, 300);
            }}
            className="flex-shrink-0 ml-2 text-gray-400 hover:text-gray-600"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

function getErrorTitle(errorType: ErrorType): string {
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
  const [error, setError] = useState<ApiError | null>(null);

  const showError = useCallback((apiError: ApiError) => {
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
