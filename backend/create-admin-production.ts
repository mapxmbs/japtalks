// create-admin-production.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs'; // Usar bcryptjs (mesma biblioteca do backend)
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    console.log('🔐 Criando usuário administrador...\n');

    // DEFINIR AQUI A SENHA DO ADMIN
    const password = 'admin123'; // ALTERE ESTA SENHA!
    const email = 'admin@japura.com.br';

    // Gerar hash usando bcryptjs (mesma biblioteca que o backend usa)
    console.log('📝 Gerando hash da senha...');
    const passwordHash = await bcrypt.hash(password, 10);
    console.log('✅ Hash gerado:', passwordHash.substring(0, 30) + '...\n');

    // Criar ou atualizar usuário admin
    console.log('👤 Criando/atualizando usuário admin...');
    const adminUser = await prisma.user.upsert({
      where: { email },
      update: {
        role: 'admin',
        passwordHash,
        name: 'Administrador JAPHub',
        department: 'TI',
        isActive: true,
      },
      create: {
        email,
        name: 'Administrador JAPHub',
        passwordHash,
        role: 'admin',
        department: 'TI',
        isActive: true,
      },
    });

    console.log('✅ Usuário admin criado/atualizado!');
    console.log('   ID:', adminUser.id);
    console.log('   Email:', adminUser.email);
    console.log('   Role:', adminUser.role);
    console.log('   Ativo:', adminUser.isActive);
    console.log('');

    // Apps disponíveis
    const apps = ['frontend', 'dashboard', 'submission', 'japfinance'];

    // Criar acesso a todos os apps
    console.log('📱 Concedendo acesso aos apps...');
    for (const appName of apps) {
      await prisma.appAccess.upsert({
        where: {
          userId_appName: {
            userId: adminUser.id,
            appName,
          },
        },
        update: {
          hasAccess: true,
        },
        create: {
          userId: adminUser.id,
          appName,
          hasAccess: true,
        },
      });
      console.log(`   ✅ Acesso ao app '${appName}' concedido`);
    }
    console.log('');

    // Módulos disponíveis
    const modules = ['japfinance', 'jappay'];

    // Criar permissões completas para cada módulo
    console.log('🔑 Configurando permissões dos módulos...');
    for (const moduleName of modules) {
      await prisma.modulePermission.upsert({
        where: {
          userId_moduleName: {
            userId: adminUser.id,
            moduleName,
          },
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
          userId: adminUser.id,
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
      console.log(`   ✅ Permissões completas para módulo '${moduleName}' configuradas`);
    }

    console.log('\n🎉 ========================================');
    console.log('✅ Administrador criado com sucesso!');
    console.log('========================================\n');
    console.log('📧 Email:', email);
    console.log('🔑 Senha:', password);
    console.log('⚠️  IMPORTANTE: Altere a senha após o primeiro login!\n');

    // Testar o hash
    console.log('🧪 Testando hash da senha...');
    const testHash = await bcrypt.compare(password, passwordHash);
    console.log('   Hash válido:', testHash ? '✅ SIM' : '❌ NÃO');
    console.log('');

  } catch (error) {
    console.error('❌ Erro ao criar administrador:', error);
    if (error instanceof Error) {
      console.error('   Mensagem:', error.message);
      console.error('   Stack:', error.stack);
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();










