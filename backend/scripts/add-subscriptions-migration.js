const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function runMigration() {
  try {
    console.log('🔄 Executando migration de Assinaturas...\n');
    
    // Comandos SQL separados
    const commands = [
      // 1. Criar enum
      `DO $$ BEGIN
          CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELED');
      EXCEPTION
          WHEN duplicate_object THEN null;
      END $$;`,
      
      // 2. Criar tabela cards
      `CREATE TABLE IF NOT EXISTS "cards" (
          "id" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "last_digits" TEXT NOT NULL,
          "user_id" TEXT NOT NULL,
          "is_active" BOOLEAN NOT NULL DEFAULT true,
          "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updated_at" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "cards_pkey" PRIMARY KEY ("id")
      );`,
      
      // 3. Criar tabela subscriptions
      `CREATE TABLE IF NOT EXISTS "subscriptions" (
          "id" TEXT NOT NULL,
          "service_name" TEXT NOT NULL,
          "amount" DECIMAL(14,2) NOT NULL,
          "due_day" INTEGER NOT NULL,
          "card_id" TEXT NOT NULL,
          "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
          "user_id" TEXT NOT NULL,
          "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updated_at" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
      );`,
      
      // 4. Criar índices para cards
      `CREATE INDEX IF NOT EXISTS "cards_user_id_idx" ON "cards"("user_id");`,
      `CREATE INDEX IF NOT EXISTS "cards_is_active_idx" ON "cards"("is_active");`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "cards_user_id_last_digits_key" ON "cards"("user_id", "last_digits");`,
      
      // 5. Criar índices para subscriptions
      `CREATE INDEX IF NOT EXISTS "subscriptions_card_id_idx" ON "subscriptions"("card_id");`,
      `CREATE INDEX IF NOT EXISTS "subscriptions_user_id_idx" ON "subscriptions"("user_id");`,
      `CREATE INDEX IF NOT EXISTS "subscriptions_status_idx" ON "subscriptions"("status");`,
      `CREATE INDEX IF NOT EXISTS "subscriptions_due_day_idx" ON "subscriptions"("due_day");`,
      
      // 6. Adicionar foreign keys
      `DO $$ BEGIN
          ALTER TABLE "cards" ADD CONSTRAINT "cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION
          WHEN duplicate_object THEN null;
      END $$;`,
      
      `DO $$ BEGIN
          ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "cards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      EXCEPTION
          WHEN duplicate_object THEN null;
      END $$;`,
      
      `DO $$ BEGIN
          ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION
          WHEN duplicate_object THEN null;
      END $$;`,
    ];
    
    // Executar cada comando separadamente
    for (let i = 0; i < commands.length; i++) {
      try {
        await prisma.$executeRawUnsafe(commands[i]);
        console.log(`   ✅ Comando ${i + 1}/${commands.length} executado`);
      } catch (error) {
        // Ignorar erros de "já existe" ou "duplicado"
        if (error.message.includes('already exists') || 
            error.message.includes('duplicate') ||
            error.code === '42P07' || // relation already exists
            error.code === '42710') { // duplicate object
          console.log(`   ℹ️  Comando ${i + 1}/${commands.length} já existe (ignorado)`);
        } else {
          throw error;
        }
      }
    }
    
    console.log('\n   ✅ Tabelas de Cartões e Assinaturas criadas com sucesso!');
    
  } catch (error) {
    console.error('   ❌ Erro ao executar migration:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

runMigration()
  .then(() => {
    console.log('\n✅ Migration concluída com sucesso!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Erro na migration:', error);
    process.exit(1);
  });
