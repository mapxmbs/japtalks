const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateExpenseType() {
  try {
    console.log('🔄 Tornando expenseType nullable...\n');

    // Alterar coluna para nullable
    await prisma.$executeRaw`
      ALTER TABLE payment_requests 
      ALTER COLUMN expense_type DROP NOT NULL
    `;

    console.log('✅ Coluna expense_type agora é nullable!');
    console.log('\n📝 Próximo passo: Reinicie o backend para aplicar as mudanças');

  } catch (error) {
    if (error.message.includes('does not exist')) {
      console.log('ℹ️  Coluna expense_type já é nullable');
    } else {
      console.error('\n❌ Erro ao atualizar:', error);
      process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }
}

updateExpenseType();

