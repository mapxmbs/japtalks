import helmet from 'helmet';

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      connectSrc: ["'self'", "https://api.japhub.com.br"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"]
    }
  },
  
  // HSTS - Forçar HTTPS por 1 ano
  hsts: {
    maxAge: 31536000, // 1 ano em segundos
    includeSubDomains: true,
    preload: true
  },
  
  // Prevenir clickjacking
  frameguard: { 
    action: 'deny' 
  },
  
  // Prevenir MIME sniffing
  noSniff: true,
  
  // XSS Protection
  xssFilter: true,
  
  // Esconder versão do Express
  hidePoweredBy: true,
  
  // Referrer Policy
  referrerPolicy: { 
    policy: 'strict-origin-when-cross-origin' 
  }
});


