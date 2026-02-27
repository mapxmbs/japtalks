const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addIsAlreadyPaidColumn() {
  try {
    console.log('🔄 Adicionando coluna is_already_paid na tabela payment_requests...\n');
    
    // Verificar se a coluna já existe
    const columnExists = await prisma.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'payment_requests' 
      AND column_name = 'is_already_paid'
    `;
    
    if (columnExists.length > 0) {
      console.log('   ✅ Coluna is_already_paid já existe no banco de dados');
      return;
    }
    
    // Adicionar a coluna
    await prisma.$executeRaw`
      ALTER TABLE "payment_requests"
      ADD COLUMN "is_already_paid" BOOLEAN NOT NULL DEFAULT false
    `;
    
    // Adicionar comentário na coluna
    await prisma.$executeRaw`
      COMMENT ON COLUMN "payment_requests"."is_already_paid" IS 'Indica se o pagamento já foi realizado e deve ir direto para status PAID sem passar pelo fluxo de aprovação'
    `;
    
    console.log('   ✅ Coluna is_already_paid adicionada com sucesso!');
    console.log('   ✅ Comentário adicionado na coluna');
    
  } catch (error) {
    console.error('   ❌ Erro ao adicionar coluna:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

addIsAlreadyPaidColumn()
  .then(() => {
    console.log('\n✅ Migration concluída com sucesso!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Erro na migration:', error);
    process.exit(1);
  });
