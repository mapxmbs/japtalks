/**
 * Utilitários de autenticação
 */
import { STORAGE_KEYS } from './config';
/**
 * Decodifica token JWT (simples, sem verificação de assinatura)
 */
const decodeJWT = (token) => {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) {
            return null;
        }
        const payload = parts[1];
        const decoded = JSON.parse(atob(payload));
        return decoded;
    }
    catch (error) {
        console.error('Erro ao decodificar token:', error);
        return null;
    }
};
/**
 * Verifica se o token JWT está expirado
 */
export const isTokenExpired = (token) => {
    try {
        const decoded = decodeJWT(token);
        if (!decoded || !decoded.exp) {
            return true;
        }
        const currentTime = Math.floor(Date.now() / 1000);
        return decoded.exp < currentTime;
    }
    catch (error) {
        console.error('Erro ao verificar expiração do token:', error);
        return true;
    }
};
/**
 * Obtém o tempo restante do token em segundos
 */
export const getTokenTimeRemaining = (token) => {
    try {
        const decoded = decodeJWT(token);
        if (!decoded || !decoded.exp) {
            return 0;
        }
        const currentTime = Math.floor(Date.now() / 1000);
        return Math.max(0, decoded.exp - currentTime);
    }
    catch (error) {
        console.error('Erro ao obter tempo restante do token:', error);
        return 0;
    }
};
/**
 * Obtém token do localStorage
 */
export const getToken = () => {
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
};
/**
 * Obtém dados do usuário do localStorage
 */
export const getUser = () => {
    try {
        const userStr = localStorage.getItem(STORAGE_KEYS.USER);
        return userStr ? JSON.parse(userStr) : null;
    }
    catch (error) {
        console.error('Erro ao obter usuário:', error);
        return null;
    }
};
/**
 * Salva token no localStorage
 */
export const saveToken = (token) => {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
};
/**
 * Salva dados do usuário no localStorage
 */
export const saveUser = (user) => {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
};
/**
 * Remove token e dados do usuário do localStorage
 */
export const clearAuth = () => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
};
/**
 * Verifica se o usuário está autenticado e o token é válido
 */
export const isAuthenticated = () => {
    const token = getToken();
    if (!token) {
        return false;
    }
    return !isTokenExpired(token);
};
/**
 * Obtém headers de autenticação para requisições
 */
export const getAuthHeaders = () => {
    const token = getToken();
    if (!token) {
        return {};
    }
    return {
        'Authorization': `Bearer ${token}`
    };
};
