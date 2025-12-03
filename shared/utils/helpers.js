/**
 * Funções utilitárias compartilhadas
 */
import { ApiError, ErrorType } from '../types/ApiError';
/**
 * Verifica se um erro é do tipo ApiError
 */
export function isApiError(error) {
    return error instanceof ApiError;
}
/**
 * Verifica se um erro é de rede
 */
export function isNetworkError(error) {
    return (error?.name === 'TypeError' &&
        error?.message.includes('fetch')) || error?.type === ErrorType.NETWORK_ERROR;
}
/**
 * Verifica se um erro é de timeout
 */
export function isTimeoutError(error) {
    return (error?.name === 'AbortError' ||
        error?.message.includes('timeout')) || error?.type === ErrorType.TIMEOUT_ERROR;
}
/**
 * Verifica se um erro é de autorização
 */
export function isAuthError(error) {
    return (error?.status === 401 ||
        error?.statusCode === 401 ||
        error?.type === ErrorType.UNAUTHORIZED);
}
/**
 * Verifica se um erro é de permissão
 */
export function isPermissionError(error) {
    return (error?.status === 403 ||
        error?.statusCode === 403 ||
        error?.type === ErrorType.FORBIDDEN);
}
/**
 * Verifica se um erro é de validação
 */
export function isValidationError(error) {
    return (error?.status === 422 ||
        error?.statusCode === 422 ||
        error?.type === ErrorType.VALIDATION_ERROR);
}
/**
 * Formata data para exibição
 */
export function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
/**
 * Formata data relativa (ex: "há 2 horas")
 */
export function formatRelativeDate(date) {
    const now = new Date();
    const target = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - target.getTime()) / 1000);
    if (diffInSeconds < 60) {
        return 'agora mesmo';
    }
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
        return `há ${diffInMinutes} minuto${diffInMinutes > 1 ? 's' : ''}`;
    }
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
        return `há ${diffInHours} hora${diffInHours > 1 ? 's' : ''}`;
    }
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 30) {
        return `há ${diffInDays} dia${diffInDays > 1 ? 's' : ''}`;
    }
    return formatDate(date);
}
/**
 * Debounce function
 */
export function debounce(func, wait) {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
}
/**
 * Throttle function
 */
export function throttle(func, limit) {
    let inThrottle;
    return (...args) => {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}
/**
 * Gera ID único
 */
export function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
/**
 * Valida email
 */
export function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
/**
 * Valida URL
 */
export function isValidUrl(url) {
    try {
        new URL(url);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * Capitaliza primeira letra
 */
export function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}
/**
 * Converte string para slug
 */
export function slugify(str) {
    return str
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
}
/**
 * Trunca texto
 */
export function truncate(str, length, suffix = '...') {
    if (str.length <= length)
        return str;
    return str.slice(0, length) + suffix;
}
/**
 * Remove acentos
 */
export function removeAccents(str) {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
/**
 * Converte bytes para formato legível
 */
export function formatBytes(bytes, decimals = 2) {
    if (bytes === 0)
        return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
//# sourceMappingURL=helpers.js.map