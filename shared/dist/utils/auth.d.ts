/**
 * Utilitários de autenticação
 */
/**
 * Verifica se o token JWT está expirado
 */
export declare const isTokenExpired: (token: string) => boolean;
/**
 * Obtém o tempo restante do token em segundos
 */
export declare const getTokenTimeRemaining: (token: string) => number;
/**
 * Obtém token do localStorage
 */
export declare const getToken: () => string | null;
/**
 * Obtém dados do usuário do localStorage
 */
export declare const getUser: () => any | null;
/**
 * Salva token no localStorage
 */
export declare const saveToken: (token: string) => void;
/**
 * Salva dados do usuário no localStorage
 */
export declare const saveUser: (user: any) => void;
/**
 * Remove token e dados do usuário do localStorage
 */
export declare const clearAuth: () => void;
/**
 * Verifica se o usuário está autenticado e o token é válido
 */
export declare const isAuthenticated: () => boolean;
/**
 * Obtém headers de autenticação para requisições
 */
export declare const getAuthHeaders: () => Record<string, string>;
//# sourceMappingURL=auth.d.ts.map