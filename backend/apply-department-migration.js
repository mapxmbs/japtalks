const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function applyMigration() {
  try {
    console.log('🚀 Iniciando migration para adicionar department_id...');
    
    // Ler o arquivo SQL
    const sqlPath = path.join(__dirname, 'prisma', 'add_department_id_column.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('📄 SQL a ser executado:');
    console.log(sql);
    console.log('\n');
    
    // Executar a migration
    await prisma.$executeRawUnsafe(sql);
    
    console.log('✅ Migration executada com sucesso!');
    console.log('');
    
    // Verificar se a coluna foi criada
    const result = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'payment_requests'
      AND column_name = 'department_id'
    `;
    
    console.log('🔍 Verificação da coluna department_id:');
    console.log(result);
    
    if (result.length > 0) {
      console.log('✅ Coluna department_id está presente no banco de dados!');
    } else {
      console.log('❌ Coluna department_id NÃO foi encontrada no banco de dados!');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ Erro ao executar migration:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

applyMigration();

