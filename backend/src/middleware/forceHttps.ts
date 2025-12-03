import { Request, Response, NextFunction } from 'express';

export const forceHttps = (req: Request, res: Response, next: NextFunction) => {
  // Só em produção
  if (process.env['NODE_ENV'] !== 'production') {
    return next();
  }
  
  // Verificar se requisição é HTTP
  const isHttps = req.secure || 
                  req.headers['x-forwarded-proto'] === 'https' ||
                  req.headers['x-forwarded-ssl'] === 'on';
  
  if (!isHttps) {
    // Redirecionar para HTTPS
    const httpsUrl = `https://${req.hostname}${req.url}`;
    console.warn(`⚠️ Redirecionando HTTP → HTTPS: ${httpsUrl}`);
    return res.redirect(301, httpsUrl);
  }
  
  next();
};

// Middleware para verificar ambiente seguro
export const validateSecureEnvironment = (req: Request, _res: Response, next: NextFunction) => {
  if (process.env['NODE_ENV'] === 'production') {
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    
    if (!isHttps) {
      console.error('🚨 ALERTA: Requisição HTTP em produção!', {
        url: req.url,
        headers: req.headers
      });
    }
  }
  
  next();
};

