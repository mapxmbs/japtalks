/**
 * Cria ou atualiza os usuários padrão: Administrador e Teste.
 * Execute quando o banco estiver acessível: npm run db:create-users
 *
 * Administrador: admin@japura.com.br / admin123
 * Teste: teste@japura.com.br / teste123
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

// Preferir pooler (DATABASE_URL) — costuma ser mais estável; fallback para conexão direta
const databaseUrl = process.env['DATABASE_URL'] || process.env['DIRECT_URL'];
if (!databaseUrl) {
  throw new Error('DATABASE_URL ou DIRECT_URL deve estar definido no .env');
}

const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});

async function main() {
  console.log('🌱 Criando/atualizando usuários padrão...\n');

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@japura.com.br' },
    update: {
      name: 'Administrador JAPHub',
      role: 'admin',
      department: 'TI',
      passwordHash: await bcrypt.hash('admin123', 10),
      isActive: true,
    },
    create: {
      email: 'admin@japura.com.br',
      name: 'Administrador JAPHub',
      role: 'admin',
      department: 'TI',
      passwordHash: await bcrypt.hash('admin123', 10),
      isActive: true,
    },
  });
  console.log('✅ Administrador:', adminUser.email, '(senha: admin123)');

  const testUser = await prisma.user.upsert({
    where: { email: 'teste@japura.com.br' },
    update: {
      name: 'Usuário de Teste',
      role: 'user',
      department: 'RH',
      passwordHash: await bcrypt.hash('teste123', 10),
      isActive: true,
    },
    create: {
      email: 'teste@japura.com.br',
      name: 'Usuário de Teste',
      role: 'user',
      department: 'RH',
      passwordHash: await bcrypt.hash('teste123', 10),
      isActive: true,
    },
  });
  console.log('✅ Teste:', testUser.email, '(senha: teste123)');

  // App JAPFinance: necessário para o usuário ver o app no seletor de aplicativos (auth) e entrar no japfinance-app
  await prisma.appAccess.upsert({
    where: {
      userId_appName: { userId: testUser.id, appName: 'japfinance' },
    },
    update: { hasAccess: true },
    create: {
      userId: testUser.id,
      appName: 'japfinance',
      hasAccess: true,
    },
  });
  console.log('✅ Acesso ao app JAPFinance atribuído ao usuário de teste.');

  // Permissão japfinance para o usuário de teste: permite acessar Centros de Custo e o módulo JAPReceive (tela do usuário)
  await prisma.modulePermission.upsert({
    where: {
      userId_moduleName: { userId: testUser.id, moduleName: 'japfinance' },
    },
    update: { canAccess: true },
    create: {
      userId: testUser.id,
      moduleName: 'japfinance',
      canAccess: true,
    },
  });
  console.log('✅ Permissão japfinance (Centros de Custo + JAPReceive) atribuída ao usuário de teste.');

  console.log('\n🎉 Pronto. Use essas credenciais para login.');
}

main()
  .catch((e) => {
    console.error('❌ Erro:', e.message || e);
    if (e.message?.includes("Can't reach database server")) {
      console.error('\n💡 Dicas:');
      console.error('   • Projeto Supabase pode estar pausado → acesse o dashboard e restaure o projeto.');
      console.error('   • Verifique firewall/VPN ou se DATABASE_URL/DIRECT_URL no .env estão corretos.');
    }
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
