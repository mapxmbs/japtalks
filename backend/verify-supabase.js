const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

async function verifySupabase() {
  console.log('🔍 VERIFICAÇÃO DETALHADA DO SUPABASE');
  console.log('====================================');
  
  // 1. Verificar variáveis de ambiente
  console.log('\n📋 1. VARIÁVEIS DE AMBIENTE:');
  console.log('NODE_ENV:', process.env.NODE_ENV);
  console.log('DATABASE_URL existe:', !!process.env.DATABASE_URL);
  
  if (process.env.DATABASE_URL) {
    const url = process.env.DATABASE_URL;
    console.log('DATABASE_URL (mascarado):', url.replace(/:[^:]*@/, ':***@'));
    
    // Analisar URL
    try {
      const urlObj = new URL(url);
      console.log('\n🔗 2. ANÁLISE DA URL:');
      console.log('Protocolo:', urlObj.protocol);
      console.log('Hostname:', urlObj.hostname);
      console.log('Porta:', urlObj.port);
      console.log('Database:', urlObj.pathname);
      console.log('Usuário:', urlObj.username);
      console.log('Senha existe:', !!urlObj.password);
      console.log('Senha length:', urlObj.password?.length || 0);
    } catch (error) {
      console.error('❌ URL inválida:', error.message);
    }
  } else {
    console.error('❌ DATABASE_URL não encontrada');
    return;
  }
  
  // 2. Testar diferentes configurações
  console.log('\n🔌 3. TESTANDO CONEXÕES:');
  
  const configs = [
    {
      name: 'URL Atual',
      url: process.env.DATABASE_URL
    },
    {
      name: 'URL com pooler (6543)',
      url: process.env.DATABASE_URL?.replace(':5432', ':6543').replace('db.', 'aws-0-sa-east-1.pooler.')
    },
    {
      name: 'URL direta (5432)',
      url: process.env.DATABASE_URL?.replace('aws-0-sa-east-1.pooler.', 'db.').replace(':6543', ':5432')
    }
  ];
  
  for (const config of configs) {
    if (!config.url) continue;
    
    console.log(`\n🧪 Testando: ${config.name}`);
    console.log('URL (mascarado):', config.url.replace(/:[^:]*@/, ':***@'));
    
    const prisma = new PrismaClient({
      datasources: {
        db: {
          url: config.url
        }
      }
    });
    
    try {
      await prisma.$connect();
      console.log('✅ SUCESSO! Conexão estabelecida');
      
      // Testar query
      const result = await prisma.$queryRaw`SELECT 1 as test, NOW() as current_time`;
      console.log('✅ Query executada:', result);
      
      await prisma.$disconnect();
      console.log('🎉 CONFIGURAÇÃO FUNCIONANDO!');
      return;
      
    } catch (error) {
      console.log('❌ Falhou:', error.message);
      await prisma.$disconnect();
    }
  }
  
  console.log('\n💡 POSSÍVEIS SOLUÇÕES:');
  console.log('1. Verificar se o projeto Supabase está realmente ativo');
  console.log('2. Verificar se a senha está correta');
  console.log('3. Verificar se o usuário está correto');
  console.log('4. Verificar se a região está correta');
  console.log('5. Verificar se há firewall bloqueando');
  
  console.log('\n🏁 VERIFICAÇÃO CONCLUÍDA');
}

verifySupabase().catch(console.error);
