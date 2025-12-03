import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function testPrisma() {
  try {
    console.log('🧪 Testando conexão com Prisma + Supabase...');
    
    // Testar conexão
    await prisma.$connect();
    console.log('✅ Conectado ao banco via Prisma');
    
    // Testar consulta de usuários
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true
      }
    });
    
    console.log('✅ Usuários encontrados:', users.length);
    users.forEach(user => {
      console.log(`  - ${user.name} (${user.email}) - ${user.role}`);
    });
    
    // Testar consulta de formulários
    const forms = await prisma.form.findMany({
      select: {
        id: true,
        title: true,
        isPublished: true,
        creator: {
          select: {
            name: true
          }
        }
      }
    });
    
    console.log('✅ Formulários encontrados:', forms.length);
    forms.forEach(form => {
      console.log(`  - ${form.title} (${form.isPublished ? 'Publicado' : 'Rascunho'}) - Criado por: ${form.creator.name}`);
    });
    
    // Testar consulta de submissões
    const submissions = await prisma.formSubmission.findMany({
      select: {
        id: true,
        status: true,
        isApproved: true,
        form: {
          select: {
            title: true
          }
        },
        submitter: {
          select: {
            name: true
          }
        }
      }
    });
    
    console.log('✅ Submissões encontradas:', submissions.length);
    submissions.forEach(submission => {
      console.log(`  - ${submission.form.title} - ${submission.submitter.name} - ${submission.status} (${submission.isApproved ? 'Aprovado' : 'Pendente'})`);
    });
    
    console.log('🎉 Prisma funcionando perfeitamente com Supabase!');
    
  } catch (error) {
    console.error('❌ Erro no teste do Prisma:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testPrisma();
