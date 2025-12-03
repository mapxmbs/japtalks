const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

async function testConnection() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔍 Testando conexão com Supabase...');
    console.log('📡 DATABASE_URL:', process.env.DATABASE_URL?.replace(/:[^:]*@/, ':***@'));
    
    await prisma.$connect();
    console.log('✅ Conexão com Supabase bem-sucedida!');
    
    // Testar uma query simples
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Query de teste executada:', result);
    
  } catch (error) {
    console.error('❌ Erro na conexão:', error.message);
    console.error('💡 Verifique se:');
    console.error('   - Projeto Supabase está ativo');
    console.error('   - DATABASE_URL está correto');
    console.error('   - Senha está correta');
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
