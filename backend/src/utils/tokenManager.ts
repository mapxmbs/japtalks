import jwt from 'jsonwebtoken';

interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export const generateAccessToken = (payload: TokenPayload): string => {
  const secret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024';
  return jwt.sign(payload, secret, { expiresIn: '8h' });
};

export const generateRefreshToken = (payload: { userId: string }): string => {
  const secret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024';
  return jwt.sign(payload, secret, { expiresIn: '30d' });
};

export const verifyRefreshToken = (token: string): any => {
  const secret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024';
  return jwt.verify(token, secret);
};

// Armazenamento em memória de refresh tokens (migrar para Redis em produção)
const refreshTokenStore = new Map<string, { userId: string; expiresAt: Date }>();

export const storeRefreshToken = (token: string, userId: string) => {
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  refreshTokenStore.set(token, { userId, expiresAt });
};

export const isRefreshTokenValid = (token: string): boolean => {
  const stored = refreshTokenStore.get(token);
  if (!stored) return false;
  if (stored.expiresAt < new Date()) {
    refreshTokenStore.delete(token);
    return false;
  }
  return true;
};

export const revokeRefreshToken = (token: string) => {
  refreshTokenStore.delete(token);
};

