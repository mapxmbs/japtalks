import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';

interface SecurityLog {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  type: 'AUTH' | 'ACCESS' | 'SECURITY' | 'ERROR';
  message: string;
  ip: string;
  userAgent: string;
  path: string;
  method: string;
  userId?: string | undefined;
}

const logSecurityEvent = (log: SecurityLog) => {
  const logDir = path.join(process.cwd(), 'logs');
  const logFile = path.join(logDir, 'security.log');
  
  // Criar diretório de logs se não existir
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  
  const logEntry = JSON.stringify(log) + '\n';
  fs.appendFileSync(logFile, logEntry);
  
  // Também logar no console em desenvolvimento
  if (process.env['NODE_ENV'] === 'development') {
    console.log(`[${log.level}] ${log.type}: ${log.message} - IP: ${log.ip}`);
  }
};

export const securityLogger = (req: Request, res: Response, next: NextFunction) => {
  const originalSend = res.send;
  
  res.send = function(data) {
    // Log de tentativas de acesso
    const log: SecurityLog = {
      timestamp: new Date().toISOString(),
      level: res.statusCode >= 400 ? 'WARN' : 'INFO',
      type: 'ACCESS',
      message: `${req.method} ${req.path} - Status: ${res.statusCode}`,
      ip: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.get('User-Agent') || 'unknown',
      path: req.path,
      method: req.method,
      userId: (req as any).user?.id
    };
    
    logSecurityEvent(log);
    
    return originalSend.call(this, data);
  };
  
  next();
};

export const logAuthAttempt = (req: Request, success: boolean, email?: string) => {
  const log: SecurityLog = {
    timestamp: new Date().toISOString(),
    level: success ? 'INFO' : 'WARN',
    type: 'AUTH',
    message: success ? 'Login bem-sucedido' : 'Tentativa de login falhada',
    ip: req.ip || req.connection.remoteAddress || 'unknown',
    userAgent: req.get('User-Agent') || 'unknown',
    path: req.path,
    method: req.method,
    userId: email || undefined
  };
  
  logSecurityEvent(log);
};

export const logSecurityViolation = (req: Request, message: string) => {
  const log: SecurityLog = {
    timestamp: new Date().toISOString(),
    level: 'ERROR',
    type: 'SECURITY',
    message,
    ip: req.ip || req.connection.remoteAddress || 'unknown',
    userAgent: req.get('User-Agent') || 'unknown',
    path: req.path,
    method: req.method
  };
  
  logSecurityEvent(log);
};
