import { PrismaClient } from '@prisma/client';

// Singleton pattern para Prisma Client
// Isso previne múltiplas instâncias em desenvolvimento com hot reload
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env['NODE_ENV'] === 'development' ? ['query', 'error', 'warn'] : ['error'],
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

