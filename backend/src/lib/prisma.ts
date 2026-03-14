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

// Configuração de connection pool para evitar "MaxClientsInSessionMode"
// Limitar conexões do Prisma para não exceder o pool_size do PgBouncer/Railway
// O datasource url pode incluir ?connection_limit=X, mas também limitamos aqui
const connectionLimit = parseInt(process.env['DATABASE_CONNECTION_LIMIT'] || '5', 10);

// Adicionar connection_limit à URL se não existir
let finalDatabaseUrl = databaseUrl;
if (!databaseUrl.includes('connection_limit')) {
  const separator = databaseUrl.includes('?') ? '&' : '?';
  finalDatabaseUrl = `${databaseUrl}${separator}connection_limit=${connectionLimit}`;
}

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

