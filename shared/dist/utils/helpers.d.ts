/**
 * Funções utilitárias compartilhadas
 */
import { ApiError } from '../types/ApiError';
/**
 * Verifica se um erro é do tipo ApiError
 */
export declare function isApiError(error: any): error is ApiError;
/**
 * Verifica se um erro é de rede
 */
export declare function isNetworkError(error: any): boolean;
/**
 * Verifica se um erro é de timeout
 */
export declare function isTimeoutError(error: any): boolean;
/**
 * Verifica se um erro é de autorização
 */
export declare function isAuthError(error: any): boolean;
/**
 * Verifica se um erro é de permissão
 */
export declare function isPermissionError(error: any): boolean;
/**
 * Verifica se um erro é de validação
 */
export declare function isValidationError(error: any): boolean;
/**
 * Formata data para exibição
 */
export declare function formatDate(date: string | Date): string;
/**
 * Formata data relativa (ex: "há 2 horas")
 */
export declare function formatRelativeDate(date: string | Date): string;
/**
 * Debounce function
 */
export declare function debounce<T extends (...args: any[]) => any>(func: T, wait: number): (...args: Parameters<T>) => void;
/**
 * Throttle function
 */
export declare function throttle<T extends (...args: any[]) => any>(func: T, limit: number): (...args: Parameters<T>) => void;
/**
 * Gera ID único
 */
export declare function generateId(prefix?: string): string;
/**
 * Valida email
 */
export declare function isValidEmail(email: string): boolean;
/**
 * Valida URL
 */
export declare function isValidUrl(url: string): boolean;
/**
 * Capitaliza primeira letra
 */
export declare function capitalize(str: string): string;
/**
 * Converte string para slug
 */
export declare function slugify(str: string): string;
/**
 * Trunca texto
 */
export declare function truncate(str: string, length: number, suffix?: string): string;
/**
 * Remove acentos
 */
export declare function removeAccents(str: string): string;
/**
 * Converte bytes para formato legível
 */
export declare function formatBytes(bytes: number, decimals?: number): string;
//# sourceMappingURL=helpers.d.ts.map