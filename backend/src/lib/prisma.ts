import dotenv from 'dotenv';
import path from 'path';

// Carregar .env antes de ler DATABASE_URL (index.ts importa prisma antes de chamar dotenv.config())
const envPath = path.resolve(__dirname, '..', '..', '.env');
dotenv.config({ path: envPath });

import { PrismaClient } from '@prisma/client';

// Singleton pattern para Prisma Client
// Isso previne múltiplas instâncias em desenvolvimento com hot reload
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Validar DATABASE_URL (trim remove \r, espaços etc. que quebram o parse da URL)
const databaseUrl = (process.env['DATABASE_URL'] || '').trim();
if (!databaseUrl) {
  throw new Error('DATABASE_URL não está definida nas variáveis de ambiente');
}

// Configuração otimizada de connection pooling
const logConfig: Array<'error' | 'warn' | 'info' | 'query'> = 
  process.env['NODE_ENV'] === 'development' 
    ? ['error', 'warn']
    : ['error'];

// Pool reduzido para não saturar o pgbouncer do Supabase (pool_size limitado no free tier).
// 5 conexões permitem requests HTTP + crons sem esgotar o pool do pgbouncer.
const connectionLimit = parseInt(process.env['DATABASE_CONNECTION_LIMIT'] || '5', 10);

// connection_limit + connect_timeout para não travar se o banco estiver indisponível
let finalDatabaseUrl = databaseUrl;
const urlParams = new URLSearchParams(databaseUrl.includes('?') ? databaseUrl.split('?')[1] : '');
if (!urlParams.has('connection_limit')) urlParams.set('connection_limit', String(connectionLimit));
if (!urlParams.has('connect_timeout')) urlParams.set('connect_timeout', '15');
if (!urlParams.has('pool_timeout')) urlParams.set('pool_timeout', '15');
if (!urlParams.has('pgbouncer') && databaseUrl.includes(':6543')) urlParams.set('pgbouncer', 'true');
const baseUrl = databaseUrl.split('?')[0];
finalDatabaseUrl = `${baseUrl}?${urlParams.toString()}`;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: logConfig,
    errorFormat: 'minimal',
    datasources: {
      db: {
        url: finalDatabaseUrl,
      },
    },
  });

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Desconectar ao encerrar o processo
const disconnect = async () => {
  try {
    await prisma.$disconnect();
  } catch (error) {
    console.error('Erro ao desconectar Prisma:', error);
  }
};

process.on('beforeExit', disconnect);
process.on('SIGINT', disconnect);
process.on('SIGTERM', disconnect);

