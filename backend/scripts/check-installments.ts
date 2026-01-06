import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkInstallments(requestId: string) {
  try {
    console.log(`\n🔍 Verificando parcelas para a solicitação: ${requestId}\n`);

    // Verificar se a solicitação existe
    const request = await prisma.paymentRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        paymentMethod: true,
        grossAmount: true,
        description: true,
        status: true,
      }
    });

    if (!request) {
      console.log('❌ Solicitação não encontrada!');
      return;
    }

    console.log('📋 Informações da Solicitação:');
    console.log(`   ID: ${request.id}`);
    console.log(`   Método de Pagamento: ${request.paymentMethod}`);
    console.log(`   Valor: R$ ${Number(request.grossAmount).toFixed(2)}`);
    console.log(`   Status: ${request.status}`);
    console.log(`   Descrição: ${request.description || 'N/A'}`);

    // Verificar parcelas
    const installments = await prisma.paymentInstallment.findMany({
      where: { paymentRequestId: requestId },
      orderBy: { installmentNumber: 'asc' }
    });

    console.log(`\n📦 Parcelas encontradas: ${installments.length}\n`);

    if (installments.length === 0) {
      console.log('⚠️  NENHUMA PARCELA ENCONTRADA NO BANCO DE DADOS!');
      console.log('   Isso significa que as parcelas não foram criadas quando a solicitação foi criada.');
      console.log('   Possíveis causas:');
      console.log('   1. As parcelas não foram enviadas no payload de criação');
      console.log('   2. Houve um erro ao criar as parcelas');
      console.log('   3. A solicitação foi criada antes da implementação de parcelas\n');
    } else {
      console.log('✅ Parcelas encontradas:\n');
      installments.forEach((inst, index) => {
        console.log(`   Parcela ${index + 1}:`);
        console.log(`   - Número: ${inst.installmentNumber}${inst.isDownPayment ? ' (Entrada)' : ''}`);
        console.log(`   - Valor: R$ ${Number(inst.amount).toFixed(2)}`);
        console.log(`   - Vencimento: ${inst.dueDate.toLocaleDateString('pt-BR')}`);
        console.log(`   - Paga: ${inst.paidAt ? `Sim (em ${inst.paidAt.toLocaleDateString('pt-BR')})` : 'Não'}`);
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ Erro ao verificar parcelas:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// ID da solicitação do console
const requestId = process.argv[2] || 'f2d032b1-238e-4e19-ae4d-6370b3dbf823';

checkInstallments(requestId);







