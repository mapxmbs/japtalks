import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { securityConfig } from '../config/security';

const isDev = process.env['NODE_ENV'] === 'development';
const config = isDev ? securityConfig.rateLimit.development : securityConfig.rateLimit.production;

// Log de debug para verificar configuração
console.log('🔍 [RATE LIMITING] Configuração carregada:', {
  NODE_ENV: process.env['NODE_ENV'],
  isDev,
  apiMax: config.max,
  loginMax: isDev ? 99999 : 50,
  createMax: isDev ? 99999 : 200,
  uploadMax: isDev ? 99999 : 100,
  formMax: isDev ? 99999 : 100
});

// Rate limiting para login (mais restritivo)
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: isDev ? 99999 : 50, // 50 tentativas em produção (proteção real contra brute force), ilimitado em dev
  message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    // Log da tentativa de rate limiting
    console.log(`Rate limit excedido para login - IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: 'Muitas tentativas de login. Tente novamente em 15 minutos.'
    });
  }
});

// Rate limiting para API geral
export const apiLimiter = rateLimit({
  windowMs: config.windowMs,
  max: config.max,
  message: 'Muitas requisições. Tente novamente mais tarde.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    console.log(`🚨 RATE LIMIT EXCEDIDO! IP: ${req.ip}, URL: ${req.url}, Limite: ${config.max}`);
    res.status(429).json({
      success: false,
      message: 'Muitas requisições. Tente novamente mais tarde.'
    });
  }
});

// Rate limit para criação de recursos - prevenir spam
export const createLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: isDev ? 99999 : 200, // 200 criações por minuto em produção (uso normal), ilimitado em dev
  message: 'Muitas criações. Aguarde um momento.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    console.log(`🚨 CREATE LIMIT EXCEDIDO! IP: ${req.ip}, URL: ${req.url}, Limite: ${isDev ? 99999 : 200}`);
    res.status(429).json({
      success: false,
      message: 'Muitas criações. Aguarde um momento.'
    });
  }
});

// Rate limiting para upload de arquivos
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: isDev ? 99999 : 100, // 100 uploads por hora em produção (razoável), ilimitado em dev
  message: {
    success: false,
    message: 'Limite de uploads excedido. Tente novamente em 1 hora.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    console.log(`🚨 UPLOAD LIMIT EXCEDIDO! IP: ${req.ip}, URL: ${req.url}, Limite: ${isDev ? 99999 : 100}`);
    res.status(429).json({
      success: false,
      message: 'Limite de uploads excedido. Tente novamente em 1 hora.'
    });
  }
});

// Rate limiting para criação de formulários
export const formCreationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: isDev ? 99999 : 100, // 100 formulários por hora em produção (razoável), ilimitado em dev
  message: {
    success: false,
    message: 'Limite de criação de formulários excedido. Tente novamente em 1 hora.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    console.log(`🚨 FORM CREATION LIMIT EXCEDIDO! IP: ${req.ip}, URL: ${req.url}, Limite: ${isDev ? 99999 : 100}`);
    res.status(429).json({
      success: false,
      message: 'Limite de criação de formulários excedido. Tente novamente em 1 hora.'
    });
  }
});

// Rate limiter padrão (alias para apiLimiter)
export const rateLimiter = apiLimiter;

// Função para limpar rate limits em desenvolvimento
export const clearRateLimits = () => {
  if (process.env['NODE_ENV'] === 'development') {
    console.log('🧹 Limpando rate limits para desenvolvimento...');
    // Resetar contadores dos rate limiters
    loginLimiter.resetKey?.('*');
    apiLimiter.resetKey?.('*');
    createLimiter.resetKey?.('*');
    uploadLimiter.resetKey?.('*');
    formCreationLimiter.resetKey?.('*');
    console.log('✅ Rate limits limpos!');
  }
};