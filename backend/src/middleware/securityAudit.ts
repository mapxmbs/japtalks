import { Request } from 'express';

interface AuditLog {
  timestamp: Date;
  userId?: string;
  action: string;
  resource: string;
  ip: string;
  userAgent: string;
  success: boolean;
  details?: any;
}

const auditLogs: AuditLog[] = [];

export const logSecurityEvent = (
  req: Request,
  action: string,
  resource: string,
  success: boolean,
  details?: any
) => {
  const log: AuditLog = {
    timestamp: new Date(),
    userId: (req as any).user?.id,
    action,
    resource,
    ip: req.ip || req.socket.remoteAddress || 'unknown',
    userAgent: req.headers['user-agent'] || 'unknown',
    success,
    details
  };
  
  auditLogs.push(log);
  
  // Log para console em desenvolvimento
  if (process.env['NODE_ENV'] === 'development') {
    console.log(`[AUDIT] ${action} on ${resource} - ${success ? 'SUCCESS' : 'FAILED'}`, details);
  }
  
  // TODO: Enviar para serviço de log em produção (Sentry, CloudWatch, etc)
};

export const getAuditLogs = (filters?: {
  userId?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
}) => {
  let filtered = [...auditLogs];
  
  if (filters?.userId) {
    filtered = filtered.filter(log => log.userId === filters.userId);
  }
  
  if (filters?.action) {
    filtered = filtered.filter(log => log.action === filters.action);
  }
  
  if (filters?.startDate) {
    filtered = filtered.filter(log => log.timestamp >= filters.startDate!);
  }
  
  if (filters?.endDate) {
    filtered = filtered.filter(log => log.timestamp <= filters.endDate!);
  }
  
  return filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
};

// Middleware para audit automático
export const auditMiddleware = (action: string, resource: string) => {
  return (req: Request, res: any, next: any) => {
    const originalSend = res.json;
    
    res.json = function(data: any) {
      const success = res.statusCode < 400;
      logSecurityEvent(req, action, resource, success, { statusCode: res.statusCode });
      return originalSend.call(this, data);
    };
    
    next();
  };
};

