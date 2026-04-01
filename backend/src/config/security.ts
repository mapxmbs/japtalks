export const securityConfig = {
  cors: {
    development: [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://localhost:5176',
      'http://localhost:5177',
      'http://localhost:5178',
      'http://localhost:5179',
      'http://localhost:8080',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
      'http://127.0.0.1:5175',
      'http://127.0.0.1:5176',
      'http://127.0.0.1:5177',
      'http://127.0.0.1:5178',
      'http://127.0.0.1:5179',
      'http://127.0.0.1:8080',
    ],
    production: [
      'https://admin.japhub.com.br',
      'https://dashboard.japhub.com.br',
      'https://forms.japhub.com.br',
      'https://auth.japhub.com.br',
      'https://japhub-japfinance.vercel.app',
      'https://japhub-vehicle.vercel.app',
      'https://vehicle.japhub.com.br',
      'https://japstation-app.vercel.app',
      'https://japhub-authapp.vercel.app',
    ]
  },
  
  rateLimit: {
    development: {
      windowMs: 15 * 60 * 1000,
      max: 99999 // Praticamente ilimitado para desenvolvimento
    },
    production: {
      windowMs: 15 * 60 * 1000,
      max: 5000 // 5000 requests a cada 15 min (~333 por minuto) - valor realista
    }
  },
  
  jwt: {
    accessTokenExpiry: '15m',
    refreshTokenExpiry: '7d'
  }
};

export const getAllowedOrigins = () => {
  // Localmente o nodemon costuma não definir NODE_ENV → não pode cair em produção (bloqueia localhost no login).
  const isProduction = process.env['NODE_ENV'] === 'production';
  const base = isProduction ? securityConfig.cors.production : securityConfig.cors.development;

  // CORS_ORIGINS acrescenta origens, sem substituir a lista (evita bloquear login/auth ao configurar só o backend).
  if (process.env['CORS_ORIGINS']) {
    const extra = process.env['CORS_ORIGINS']
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);
    if (extra.length > 0) {
      return [...new Set([...base, ...extra])];
    }
  }

  return base;
};

/** Verifica se a origin é permitida (lista fixa + CORS_ORIGINS + *.vercel.app em produção) */
export const isOriginAllowed = (origin: string | undefined): boolean => {
  if (!origin) return true;
  const allowed = getAllowedOrigins();
  if (allowed.includes(origin)) return true;
  if (process.env['NODE_ENV'] === 'production' && /^https:\/\/[a-z0-9-][a-z0-9-]*\.vercel\.app$/i.test(origin)) {
    return true;
  }
  return false;
};

