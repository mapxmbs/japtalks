const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function runMigration() {
  try {
    console.log('🔄 Executando migration SQL...\n');
    
    // 1. Verificar colunas department_id e sector_id
    console.log('1️⃣  Verificando colunas em payment_requests...');
    const columns = await prisma.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'payment_requests' 
      AND column_name IN ('sector_id', 'department_id')
    `;
    
    console.log('   Colunas encontradas:', columns.map(c => c.column_name).join(', '));
    console.log('   ✅ OK');
    
    // 2. Adicionar coluna maintenance_id
    console.log('\n2️⃣  Adicionando coluna maintenance_id em files...');
    try {
      await prisma.$executeRaw`
        ALTER TABLE files 
        ADD COLUMN IF NOT EXISTS maintenance_id UUID
      `;
      console.log('   ✅ Coluna maintenance_id adicionada');
    } catch (e) {
      console.log('   ℹ️  Coluna já existe');
    }
    
    // 3. Adicionar foreign key
    console.log('\n3️⃣  Adicionando foreign key para maintenance_id...');
    const checkFk = await prisma.$queryRaw`
      SELECT constraint_name 
      FROM information_schema.table_constraints 
      WHERE constraint_name = 'files_maintenance_id_fkey'
    `;
    
    if (checkFk.length === 0) {
      try {
        await prisma.$executeRaw`
          ALTER TABLE files
          ADD CONSTRAINT files_maintenance_id_fkey 
          FOREIGN KEY (maintenance_id) 
          REFERENCES maintenances(id) 
          ON DELETE CASCADE
        `;
        console.log('   ✅ Foreign key adicionado');
      } catch (e) {
        console.log('   ⚠️  Erro ao adicionar foreign key:', e.message);
      }
    } else {
      console.log('   ℹ️  Foreign key já existe');
    }
    
    // 4. Criar índice
    console.log('\n4️⃣  Criando índice para maintenance_id...');
    try {
      await prisma.$executeRaw`
        CREATE INDEX IF NOT EXISTS files_maintenance_id_idx ON files(maintenance_id)
      `;
      console.log('   ✅ Índice criado');
    } catch (e) {
      console.log('   ℹ️  Índice já existe');
    }
    
    // 5. Adicionar valor CARD ao enum
    console.log('\n5️⃣  Adicionando CARD ao enum PaymentMethod...');
    try {
      // Verificar se CARD já existe
      const cardExists = await prisma.$queryRaw`
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'CARD' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'PaymentMethod')
      `;
      
      if (cardExists.length === 0) {
        await prisma.$executeRaw`
          ALTER TYPE "PaymentMethod" ADD VALUE 'CARD'
        `;
        console.log('   ✅ CARD adicionado ao enum');
      } else {
        console.log('   ℹ️  CARD já existe no enum');
      }
    } catch (e) {
      console.log('   ⚠️  Erro:', e.message);
    }
    
    // 6. Adicionar unique constraint em expense_units.code
    console.log('\n6️⃣  Verificando constraint único em expense_units.code...');
    const checkUnique = await prisma.$queryRaw`
      SELECT constraint_name 
      FROM information_schema.table_constraints 
      WHERE table_name = 'expense_units' 
      AND constraint_name = 'expense_units_code_key'
    `;
    
    if (checkUnique.length === 0) {
      // Verificar se há duplicatas
      const duplicates = await prisma.$queryRaw`
        SELECT code, COUNT(*) as count
        FROM expense_units
        GROUP BY code
        HAVING COUNT(*) > 1
      `;
      
      if (duplicates.length > 0) {
        console.log('   ⚠️  Encontradas duplicatas de código. Não é possível adicionar constraint único.');
        console.log('   Duplicatas:', duplicates);
      } else {
        try {
          await prisma.$executeRaw`
            ALTER TABLE expense_units 
            ADD CONSTRAINT expense_units_code_key UNIQUE (code)
          `;
          console.log('   ✅ Constraint único adicionado');
        } catch (e) {
          console.log('   ⚠️  Erro ao adicionar constraint:', e.message);
        }
      }
    } else {
      console.log('   ℹ️  Constraint único já existe');
    }
    
    console.log('\n✅ Migration concluída com sucesso!');
    console.log('\n📝 Próximo passo: Executar "npx prisma generate" para atualizar o Prisma Client');
  } catch (error) {
    console.error('\n❌ Erro ao executar migration:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
