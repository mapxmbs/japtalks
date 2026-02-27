const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function verifyTables() {
  try {
    console.log('🔍 Verificando se as tabelas foram criadas...\n');
    
    // Verificar tabela cards
    const cardsTable = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'cards'
    `;
    
    // Verificar tabela subscriptions
    const subscriptionsTable = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'subscriptions'
    `;
    
    // Verificar enum
    const enumType = await prisma.$queryRaw`
      SELECT typname 
      FROM pg_type 
      WHERE typname = 'SubscriptionStatus'
    `;
    
    // Verificar coluna de permissão
    const permissionColumn = await prisma.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'module_permissions' 
      AND column_name = 'can_access_subscriptions'
    `;
    
    console.log('📊 Resultados da Verificação:\n');
    console.log('   ✅ Tabela cards:', cardsTable.length > 0 ? 'EXISTE' : '❌ NÃO ENCONTRADA');
    console.log('   ✅ Tabela subscriptions:', subscriptionsTable.length > 0 ? 'EXISTE' : '❌ NÃO ENCONTRADA');
    console.log('   ✅ Enum SubscriptionStatus:', enumType.length > 0 ? 'EXISTE' : '❌ NÃO ENCONTRADO');
    console.log('   ✅ Coluna can_access_subscriptions:', permissionColumn.length > 0 ? 'EXISTE' : '❌ NÃO ENCONTRADA');
    
    if (cardsTable.length > 0 && subscriptionsTable.length > 0 && enumType.length > 0 && permissionColumn.length > 0) {
      console.log('\n✅ Todas as estruturas foram criadas com sucesso!');
      return true;
    } else {
      console.log('\n⚠️ Algumas estruturas não foram encontradas. Verifique a execução da query.');
      return false;
    }
    
  } catch (error) {
    console.error('   ❌ Erro ao verificar:', error.message);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

verifyTables()
  .then((success) => {
    if (success) {
      console.log('\n✅ Verificação concluída!');
      process.exit(0);
    } else {
      console.log('\n❌ Verificação falhou. Execute a query SQL novamente.');
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error('Erro:', error);
    process.exit(1);
  });
