// Script para criar usuário Maira DPI (admin)
// Uso: npx ts-node create-user-maira.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const EMAIL = 'maira.dpi@japura.com.br';
const NAME = 'Maira DPI';
// Senha inicial – altere após o primeiro login
const PASSWORD = 'Japura2025!';

async function createUser() {
  try {
    console.log('🔐 Criando usuário administrador...\n');
    console.log('📧 Email:', EMAIL);
    console.log('👤 Nome:', NAME);
    console.log('🔑 Senha inicial:', PASSWORD);
    console.log('');

    const passwordHash = await bcrypt.hash(PASSWORD, 10);

    const user = await prisma.user.upsert({
      where: { email: EMAIL },
      update: {
        role: 'admin',
        passwordHash,
        name: NAME,
        department: 'DPI',
        isActive: true,
      },
      create: {
        email: EMAIL,
        name: NAME,
        passwordHash,
        role: 'admin',
        department: 'DPI',
        isActive: true,
      },
    });

    console.log('✅ Usuário criado/atualizado! ID:', user.id);

    const apps = ['frontend', 'dashboard', 'submission', 'japfinance'];
    for (const appName of apps) {
      await prisma.appAccess.upsert({
        where: {
          userId_appName: { userId: user.id, appName },
        },
        update: { hasAccess: true },
        create: { userId: user.id, appName, hasAccess: true },
      });
    }
    console.log('✅ Acesso aos apps concedido');

    const modules = ['japfinance', 'jappay'];
    for (const moduleName of modules) {
      await prisma.modulePermission.upsert({
        where: {
          userId_moduleName: { userId: user.id, moduleName },
        },
        update: {
          canAccess: true,
          canCreateRequests: true,
          canViewAllCostCenters: true,
          canViewAllRequests: true,
          canApprove: true,
          canExecutePayments: true,
          departmentIds: [],
        },
        create: {
          userId: user.id,
          moduleName,
          canAccess: true,
          canCreateRequests: true,
          canViewAllCostCenters: true,
          canViewAllRequests: true,
          canApprove: true,
          canExecutePayments: true,
          departmentIds: [],
        },
      });
    }
    console.log('✅ Permissões de módulos configuradas');

    console.log('\n🎉 Pronto! Use estes dados para entrar:');
    console.log('   Email:', EMAIL);
    console.log('   Senha:', PASSWORD);
    console.log('   ⚠️  Altere a senha após o primeiro login.\n');
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createUser();
