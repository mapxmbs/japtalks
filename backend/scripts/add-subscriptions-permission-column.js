const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addPermissionColumn() {
  try {
    console.log('🔄 Adicionando coluna canAccessSubscriptions na tabela module_permissions...\n');
    
    // Verificar se a coluna já existe
    const columnExists = await prisma.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'module_permissions' 
      AND column_name = 'can_access_subscriptions'
    `;
    
    if (columnExists.length > 0) {
      console.log('   ✅ Coluna can_access_subscriptions já existe no banco de dados');
      return;
    }
    
    // Adicionar a coluna
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "module_permissions"
      ADD COLUMN "can_access_subscriptions" BOOLEAN NOT NULL DEFAULT false
    `);
    
    // Adicionar comentário na coluna
    await prisma.$executeRawUnsafe(`
      COMMENT ON COLUMN "module_permissions"."can_access_subscriptions" IS 'Acesso a Gestão de Assinaturas'
    `);
    
    console.log('   ✅ Coluna can_access_subscriptions adicionada com sucesso!');
    console.log('   ✅ Comentário adicionado na coluna');
    
  } catch (error) {
    console.error('   ❌ Erro ao adicionar coluna:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

addPermissionColumn()
  .then(() => {
    console.log('\n✅ Migration de permissão concluída com sucesso!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Erro na migration:', error);
    process.exit(1);
  });
