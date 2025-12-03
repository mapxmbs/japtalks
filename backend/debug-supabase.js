const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

async function debugSupabase() {
  console.log('🔍 DIAGNÓSTICO COMPLETO DO SUPABASE');
  console.log('=====================================');
  
  // 1. Verificar variáveis de ambiente
  console.log('\n📋 1. VARIÁVEIS DE AMBIENTE:');
  console.log('NODE_ENV:', process.env.NODE_ENV);
  console.log('DATABASE_URL existe:', !!process.env.DATABASE_URL);
  console.log('DATABASE_URL (mascarado):', process.env.DATABASE_URL?.replace(/:[^:]*@/, ':***@'));
  
  // 2. Verificar formato da URL
  console.log('\n🔗 2. ANÁLISE DA URL:');
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl) {
    try {
      const url = new URL(dbUrl);
      console.log('Protocolo:', url.protocol);
      console.log('Hostname:', url.hostname);
      console.log('Porta:', url.port);
      console.log('Database:', url.pathname);
      console.log('Usuário:', url.username);
      console.log('Senha existe:', !!url.password);
    } catch (error) {
      console.error('❌ URL inválida:', error.message);
    }
  } else {
    console.error('❌ DATABASE_URL não encontrada');
  }
  
  // 3. Testar conexão
  console.log('\n🔌 3. TESTE DE CONEXÃO:');
  const prisma = new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
  });
  
  try {
    console.log('Tentando conectar...');
    await prisma.$connect();
    console.log('✅ Conexão bem-sucedida!');
    
    // Testar query simples
    console.log('Testando query...');
    const result = await prisma.$queryRaw`SELECT 1 as test, NOW() as current_time`;
    console.log('✅ Query executada:', result);
    
  } catch (error) {
    console.error('❌ Erro na conexão:');
    console.error('Código:', error.code);
    console.error('Mensagem:', error.message);
    console.error('Detalhes:', error.meta);
    
    // Análise do erro
    if (error.code === 'P1001') {
      console.log('\n💡 DIAGNÓSTICO P1001:');
      console.log('- Projeto Supabase pode estar pausado');
      console.log('- URL pode estar incorreta');
      console.log('- Firewall pode estar bloqueando');
      console.log('- Credenciais podem estar erradas');
    }
    
  } finally {
    await prisma.$disconnect();
  }
  
  console.log('\n🏁 DIAGNÓSTICO CONCLUÍDO');
}

debugSupabase().catch(console.error);
