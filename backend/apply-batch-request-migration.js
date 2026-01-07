const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function applyMigration() {
  try {
    console.log('🚀 Iniciando migration para adicionar is_batch_request e payment_request_items...');
    console.log('');
    
    // ===== PARTE 1: Adicionar coluna is_batch_request =====
    console.log('📋 PARTE 1: Verificando coluna is_batch_request...');
    
    const checkColumn = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'payment_requests'
      AND column_name = 'is_batch_request'
    `;
    
    if (checkColumn.length > 0) {
      console.log('✅ Coluna is_batch_request já existe no banco de dados!');
    } else {
      console.log('📝 Adicionando coluna is_batch_request...');
      
      await prisma.$executeRawUnsafe(`
        ALTER TABLE payment_requests 
        ADD COLUMN is_batch_request BOOLEAN NOT NULL DEFAULT false;
      `);
      
      console.log('✅ Coluna is_batch_request adicionada com sucesso!');
    }
    console.log('');
    
    // ===== PARTE 2: Criar tabela payment_request_items =====
    console.log('📋 PARTE 2: Verificando tabela payment_request_items...');
    
    const checkTable = await prisma.$queryRaw`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name = 'payment_request_items'
    `;
    
    if (checkTable.length > 0) {
      console.log('✅ Tabela payment_request_items já existe no banco de dados!');
    } else {
      console.log('📝 Criando tabela payment_request_items...');
      
      // Criar a tabela
      await prisma.$executeRawUnsafe(`
        CREATE TABLE payment_request_items (
          id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
          payment_request_id TEXT NOT NULL,
          item VARCHAR(200) NOT NULL,
          item_id TEXT,
          item_code VARCHAR(50),
          item_category VARCHAR(100),
          amount DECIMAL(14,2) NOT NULL,
          created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT payment_request_items_pkey PRIMARY KEY (id)
        );
      `);
      
      console.log('✅ Tabela payment_request_items criada!');
      
      // Criar índices
      console.log('📝 Criando índices...');
      
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_payment_request_items_payment_request_id 
        ON payment_request_items(payment_request_id);
      `);
      
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_payment_request_items_item_id 
        ON payment_request_items(item_id);
      `);
      
      console.log('✅ Índices criados!');
      
      // Criar foreign keys
      console.log('📝 Criando foreign keys...');
      
      // Verificar se a constraint já existe antes de criar
      const checkFk1 = await prisma.$queryRaw`
        SELECT constraint_name
        FROM information_schema.table_constraints
        WHERE table_name = 'payment_request_items'
        AND constraint_name = 'payment_request_items_payment_request_id_fkey'
      `;
      
      if (checkFk1.length === 0) {
        await prisma.$executeRawUnsafe(`
          ALTER TABLE payment_request_items
          ADD CONSTRAINT payment_request_items_payment_request_id_fkey
          FOREIGN KEY (payment_request_id)
          REFERENCES payment_requests(id)
          ON DELETE CASCADE;
        `);
        console.log('✅ Foreign key para payment_requests criada!');
      }
      
      const checkFk2 = await prisma.$queryRaw`
        SELECT constraint_name
        FROM information_schema.table_constraints
        WHERE table_name = 'payment_request_items'
        AND constraint_name = 'payment_request_items_item_id_fkey'
      `;
      
      if (checkFk2.length === 0) {
        await prisma.$executeRawUnsafe(`
          ALTER TABLE payment_request_items
          ADD CONSTRAINT payment_request_items_item_id_fkey
          FOREIGN KEY (item_id)
          REFERENCES expense_items(id)
          ON DELETE SET NULL;
        `);
        console.log('✅ Foreign key para expense_items criada!');
      }
    }
    console.log('');
    
    // ===== VERIFICAÇÃO FINAL =====
    console.log('🔍 VERIFICAÇÃO FINAL:');
    console.log('');
    
    const finalCheckColumn = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'payment_requests'
      AND column_name = 'is_batch_request'
    `;
    
    const finalCheckTable = await prisma.$queryRaw`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name = 'payment_request_items'
    `;
    
    if (finalCheckColumn.length > 0 && finalCheckTable.length > 0) {
      console.log('✅ ✅ ✅ Migration concluída com sucesso! ✅ ✅ ✅');
      console.log('');
      console.log('📋 Resumo:');
      console.log('  - Coluna is_batch_request: ✅');
      console.log('  - Tabela payment_request_items: ✅');
    } else {
      console.log('❌ Algo deu errado na verificação final!');
      if (finalCheckColumn.length === 0) {
        console.log('  - Coluna is_batch_request: ❌');
      }
      if (finalCheckTable.length === 0) {
        console.log('  - Tabela payment_request_items: ❌');
      }
      process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ Erro ao executar migration:', error);
    console.error('Stack:', error.stack);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

applyMigration();

