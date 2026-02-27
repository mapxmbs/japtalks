const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function verifyColumn() {
  try {
    console.log('🔍 Verificando se a coluna is_already_paid existe...\n');
    
    const column = await prisma.$queryRaw`
      SELECT 
        column_name, 
        data_type, 
        is_nullable, 
        column_default
      FROM information_schema.columns 
      WHERE table_name = 'payment_requests' 
      AND column_name = 'is_already_paid'
    `;
    
    if (column.length > 0) {
      console.log('   ✅ Coluna encontrada:');
      console.log('   - Nome:', column[0].column_name);
      console.log('   - Tipo:', column[0].data_type);
      console.log('   - Nullable:', column[0].is_nullable);
      console.log('   - Default:', column[0].column_default);
      console.log('\n✅ Coluna is_already_paid está presente no banco de dados!');
    } else {
      console.log('   ❌ Coluna não encontrada!');
    }
    
  } catch (error) {
    console.error('   ❌ Erro ao verificar coluna:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verifyColumn()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Erro:', error);
    process.exit(1);
  });
