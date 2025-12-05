import { PrismaClient } from '@prisma/client';

// Singleton pattern para Prisma Client
// Isso previne múltiplas instâncias em desenvolvimento com hot reload
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Validar DATABASE_URL
const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) {
  throw new Error('DATABASE_URL não está definida nas variáveis de ambiente');
}

// Configuração otimizada de connection pooling
const logConfig: Array<'error' | 'warn' | 'info' | 'query'> = 
  process.env['NODE_ENV'] === 'development' 
    ? ['error', 'warn']
    : ['error'];

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: logConfig,
    errorFormat: 'minimal',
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

