import {
  PrismaClient,
  Prisma,
  PaymentRequestType,
  PaymentRequestStatus,
  PaymentBudgetStatus,
  PaymentComplianceStatus,
  PaymentMethod,
  PaymentScheduleStatus
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

// Usar conexão direta para seed (pooler não suporta prepared statements)
const databaseUrl = process.env['DIRECT_URL'] || process.env['DATABASE_URL'];

if (!databaseUrl) {
  throw new Error('DATABASE_URL ou DIRECT_URL deve estar definido no arquivo .env');
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: databaseUrl
    }
  }
});

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...');

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const testPasswordHash = await bcrypt.hash('teste123', 10);

  // Admin padrão — update sempre redefine senha (seed reexecutável com credenciais conhecidas)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@japura.com.br' },
    update: {
      name: 'Administrador JAPHub',
      role: 'admin',
      department: 'TI',
      passwordHash: adminPasswordHash,
      isActive: true,
    },
    create: {
      email: 'admin@japura.com.br',
      name: 'Administrador JAPHub',
      role: 'admin',
      department: 'TI',
      passwordHash: adminPasswordHash,
      isActive: true,
    },
  });

  console.log('✅ Usuário admin criado/atualizado:', adminUser.email);

  const testUser = await prisma.user.upsert({
    where: { email: 'teste@japura.com.br' },
    update: {
      name: 'Usuário de Teste',
      role: 'user',
      department: 'RH',
      passwordHash: testPasswordHash,
      isActive: true,
    },
    create: {
      email: 'teste@japura.com.br',
      name: 'Usuário de Teste',
      role: 'user',
      department: 'RH',
      passwordHash: testPasswordHash,
      isActive: true,
    },
  });

  console.log('✅ Usuário de teste criado:', testUser.email);

  // Usuário para testar permissões ao JapStation no Sistema Admin (sem app japstation no seed)
  const mairaDpi = await prisma.user.upsert({
    where: { email: 'maira.dpi@japura.com.br' },
    update: {
      name: 'Maira (DPI — teste permissões JapStation)',
      isActive: true,
    },
    create: {
      email: 'maira.dpi@japura.com.br',
      name: 'Maira (DPI — teste permissões JapStation)',
      role: 'user',
      department: 'Inovação / DPI',
      passwordHash: await bcrypt.hash('maira123', 10),
      isActive: true,
    },
  });
  for (const appName of ['frontend', 'dashboard'] as const) {
    await prisma.appAccess.upsert({
      where: { userId_appName: { userId: mairaDpi.id, appName } },
      update: { hasAccess: true },
      create: { userId: mairaDpi.id, appName, hasAccess: true },
    });
  }
  console.log('✅ Usuário DPI (teste JapStation) criado:', mairaDpi.email, '— hub ok; conceda japstation no Admin');

  // Criar usuários do módulo financeiro
  const controllerUser = await prisma.user.upsert({
    where: { email: 'controller@japura.com.br' },
    update: {},
    create: {
      email: 'controller@japura.com.br',
      name: 'Controller Financeiro',
      role: 'manager',
      department: 'Controladoria',
      passwordHash: await bcrypt.hash('finance123', 10),
      isActive: true,
    },
  });

  const accountsPayableUser = await prisma.user.upsert({
    where: { email: 'contasapagar@japura.com.br' },
    update: {},
    create: {
      email: 'contasapagar@japura.com.br',
      name: 'Analista Contas a Pagar',
      role: 'manager',
      department: 'Financeiro',
      passwordHash: await bcrypt.hash('pagamentos123', 10),
      isActive: true,
    },
  });

  console.log('✅ Usuários financeiros criados:', controllerUser.email, accountsPayableUser.email);

  // Criar formulário de exemplo
  const exampleForm = await prisma.form.create({
    data: {
      title: 'Formulário de Exemplo - Supabase',
      description: 'Formulário criado automaticamente para testar a integração com Supabase',
      formSchema: {
        fields: [
          {
            id: 'field_1',
            type: 'text',
            label: 'Nome Completo',
            required: true,
            placeholder: 'Digite seu nome completo',
            validation: {
              minLength: 2,
              maxLength: 100
            }
          },
          {
            id: 'field_2',
            type: 'email',
            label: 'Email',
            required: true,
            placeholder: 'seu@email.com',
            validation: {
              pattern: '^[\\w\\.-]+@[\\w\\.-]+\\.[a-zA-Z]{2,}$'
            }
          },
          {
            id: 'field_3',
            type: 'select',
            label: 'Departamento',
            required: true,
            options: [
              { value: 'ti', label: 'Tecnologia da Informação' },
              { value: 'rh', label: 'Recursos Humanos' },
              { value: 'financeiro', label: 'Financeiro' },
              { value: 'comercial', label: 'Comercial' }
            ]
          },
          {
            id: 'field_4',
            type: 'textarea',
            label: 'Comentários',
            required: false,
            placeholder: 'Digite seus comentários aqui...',
            validation: {
              maxLength: 500
            }
          }
        ],
        settings: {
          allowMultipleSubmissions: true,
          requireAuthentication: false,
          showProgressBar: true,
          submitButtonText: 'Enviar Formulário',
          successMessage: 'Formulário enviado com sucesso! Obrigado pela sua participação.',
          theme: {
            primaryColor: '#3B82F6',
            secondaryColor: '#F3F4F6'
          }
        }
      },
      isPublished: true,
      isActive: true,
      createdBy: adminUser.id,
    },
  });

  console.log('✅ Formulário de exemplo criado:', exampleForm.title);

  // Criar configurações do sistema
  await prisma.systemSetting.upsert({
    where: { key: 'app_name' },
    update: {},
    create: {
      key: 'app_name',
      value: 'JAPHub',
      description: 'Nome da aplicação'
    },
  });

  await prisma.systemSetting.upsert({
    where: { key: 'app_version' },
    update: {},
    create: {
      key: 'app_version',
      value: '2.0.0',
      description: 'Versão da aplicação'
    },
  });

  await prisma.systemSetting.upsert({
    where: { key: 'max_file_size' },
    update: {},
    create: {
      key: 'max_file_size',
      value: 10485760, // 10MB
      description: 'Tamanho máximo de arquivo em bytes'
    },
  });

  console.log('✅ Configurações do sistema criadas');

  // Criar algumas submissões de exemplo
  const submission1 = await prisma.formSubmission.create({
    data: {
      formId: exampleForm.id,
      submittedBy: testUser.id,
      submissionData: {
        field_1: 'João Silva',
        field_2: 'joao.silva@empresa.com',
        field_3: 'ti',
        field_4: 'Este é um teste da integração com Supabase!'
      },
      status: 'approved',
      isApproved: true,
      approvedBy: adminUser.id,
      approvedAt: new Date(),
      comments: 'Aprovado automaticamente pelo sistema de seed'
    },
  });

  console.log('✅ Submissão de exemplo criada:', submission1.id);

  // Conceder acesso ao JAPFinance
  await prisma.appAccess.upsert({
    where: {
      userId_appName: {
        userId: adminUser.id,
        appName: 'JAPFinance'
      }
    },
    update: {
      hasAccess: true
    },
    create: {
      userId: adminUser.id,
      appName: 'JAPFinance',
      hasAccess: true
    }
  });

  await prisma.appAccess.upsert({
    where: {
      userId_appName: {
        userId: controllerUser.id,
        appName: 'JAPFinance'
      }
    },
    update: {
      hasAccess: true
    },
    create: {
      userId: controllerUser.id,
      appName: 'JAPFinance',
      hasAccess: true
    }
  });

  await prisma.appAccess.upsert({
    where: {
      userId_appName: {
        userId: accountsPayableUser.id,
        appName: 'JAPFinance'
      }
    },
    update: {
      hasAccess: true
    },
    create: {
      userId: accountsPayableUser.id,
      appName: 'JAPFinance',
      hasAccess: true
    }
  });

  console.log('✅ Acessos ao JAPFinance atribuídos');

  // Criar solicitações de pagamento de exemplo
  // NOTA: Os códigos de centro de custo serão atualizados após criar os centros de custo
  // Por enquanto, vamos criar as solicitações sem centro de custo ou usar um código genérico
  const supplierRequest = await prisma.paymentRequest.create({
    data: {
      requesterId: adminUser.id,
      requestType: PaymentRequestType.SUPPLIER,
      expenseType: 'Serviços de Tecnologia',
      costCenter: 'TI-INFRA', // Será atualizado após criar os centros de custo
      supplierName: 'Tech Serviços Integrados LTDA',
      supplierCnpj: '45.123.678/0001-55',
      documentNumber: 'NF-892134',
      grossAmount: new Prisma.Decimal('12500.50'),
      netAmount: new Prisma.Decimal('12300.00'),
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      description: 'Execução do contrato mensal de manutenção da infraestrutura cloud.',
      status: PaymentRequestStatus.AWAITING_SCHEDULING,
      budgetRequired: false,
      complianceNotes: 'Documentação completa e CNPJ regular.',
      budgetChecks: {
        create: {
          status: PaymentBudgetStatus.APPROVED,
          availableBudget: new Prisma.Decimal('50000.00'),
          committedBudget: new Prisma.Decimal('25000.00'),
          pendingBudget: new Prisma.Decimal('15000.00'),
          requestedAmount: new Prisma.Decimal('12500.50'),
          thresholdExceeded: false,
          notes: 'Fornecedor com contrato vigente.',
          checkedBy: controllerUser.id
        }
      },
      complianceReviews: {
        create: {
          analystId: controllerUser.id,
          status: PaymentComplianceStatus.APPROVED,
          notes: 'NF válida e contrato anexado.',
          invoiceValid: true,
          cnpjValid: true,
          contractAttached: true,
          documentsComplete: true,
          policyCompliant: true,
          bankDataVerified: true,
          reviewedAt: new Date()
        }
      },
      schedules: {
        create: {
          paymentMethod: PaymentMethod.PIX,
          bankName: 'Banco Inter',
          pixKey: 'financeiro@techservicos.com',
          scheduledDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
          status: PaymentScheduleStatus.SCHEDULED,
          responsibleId: accountsPayableUser.id,
          notes: 'Programado para execução automática.'
        }
      },
      statusHistory: {
        create: [
          {
            toStatus: PaymentRequestStatus.SUBMITTED,
            changedBy: adminUser.id,
            notes: 'Solicitação criada pelo solicitante.'
          },
          {
            fromStatus: PaymentRequestStatus.SUBMITTED,
            toStatus: PaymentRequestStatus.COMPLIANCE_PENDING,
            changedBy: controllerUser.id,
            notes: 'Encaminhado para compliance após validação orçamentária.'
          },
          {
            fromStatus: PaymentRequestStatus.COMPLIANCE_PENDING,
            toStatus: PaymentRequestStatus.COMPLIANCE_APPROVED,
            changedBy: controllerUser.id,
            notes: 'Compliance aprovado.'
          },
          {
            fromStatus: PaymentRequestStatus.COMPLIANCE_APPROVED,
            toStatus: PaymentRequestStatus.AWAITING_SCHEDULING,
            changedBy: accountsPayableUser.id,
            notes: 'Aguardando programação de pagamento.'
          }
        ]
      }
    }
  });

  const internalRequest = await prisma.paymentRequest.create({
    data: {
      requesterId: testUser.id,
      requestType: PaymentRequestType.INTERNAL,
      expenseType: 'Reembolso de Despesas de Viagem',
      costCenter: 'RH-TREINAMENTO', // Será atualizado após criar os centros de custo
      grossAmount: new Prisma.Decimal('1500.00'),
      netAmount: new Prisma.Decimal('1500.00'),
      documentNumber: 'RBM-2025-041',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      description: 'Viagem a São Paulo para reunião com fornecedores chave.',
      status: PaymentRequestStatus.COMPLIANCE_PENDING,
      budgetRequired: true,
      budgetChecks: {
        create: {
          status: PaymentBudgetStatus.WARNING,
          availableBudget: new Prisma.Decimal('1200.00'),
          committedBudget: new Prisma.Decimal('800.00'),
          pendingBudget: new Prisma.Decimal('400.00'),
          requestedAmount: new Prisma.Decimal('1500.00'),
          thresholdExceeded: true,
          notes: 'Centro de custo ultrapassou limite mensal.',
          checkedBy: controllerUser.id
        }
      },
      complianceReviews: {
        create: {
          status: PaymentComplianceStatus.PENDING,
          notes: 'Aguardando anexos completos.',
          invoiceValid: false,
          cnpjValid: true,
          contractAttached: false,
          documentsComplete: false,
          policyCompliant: false,
          bankDataVerified: false
        }
      },
      statusHistory: {
        create: [
          {
            toStatus: PaymentRequestStatus.SUBMITTED,
            changedBy: testUser.id,
            notes: 'Solicitação iniciada pelo colaborador.'
          },
          {
            fromStatus: PaymentRequestStatus.SUBMITTED,
            toStatus: PaymentRequestStatus.BUDGET_WARNING,
            changedBy: controllerUser.id,
            notes: 'Budget aprovado com alerta por extrapolar limite.'
          },
          {
            fromStatus: PaymentRequestStatus.BUDGET_WARNING,
            toStatus: PaymentRequestStatus.COMPLIANCE_PENDING,
            changedBy: controllerUser.id,
            notes: 'Encaminhado para compliance com observações.'
          }
        ]
      }
    }
  });

  console.log('✅ Solicitações JAPFinance criadas:', supplierRequest.id, internalRequest.id);

  // ========== CRIAR CENTROS DE CUSTO FICTÍCIOS ==========
  console.log('🌱 Criando centros de custo fictícios...');

  const currentYear = new Date().getFullYear();

  // Criar gestores (se não existirem)
  const managerTI = await prisma.user.upsert({
    where: { email: 'gestor.ti@japura.com.br' },
    update: {},
    create: {
      email: 'gestor.ti@japura.com.br',
      name: 'João Silva - Gestor TI',
      role: 'manager',
      department: 'TI',
      passwordHash: await bcrypt.hash('senha123', 10),
      isActive: true,
    },
  });

  const managerMKT = await prisma.user.upsert({
    where: { email: 'gestor.mkt@japura.com.br' },
    update: {},
    create: {
      email: 'gestor.mkt@japura.com.br',
      name: 'Maria Santos - Gestor Marketing',
      role: 'manager',
      department: 'Marketing',
      passwordHash: await bcrypt.hash('senha123', 10),
      isActive: true,
    },
  });

  const managerRH = await prisma.user.upsert({
    where: { email: 'gestor.rh@japura.com.br' },
    update: {},
    create: {
      email: 'gestor.rh@japura.com.br',
      name: 'Pedro Costa - Gestor RH',
      role: 'manager',
      department: 'RH',
      passwordHash: await bcrypt.hash('senha123', 10),
      isActive: true,
    },
  });

  // Criar departamentos
  const deptTI = await prisma.department.upsert({
    where: { name: 'Tecnologia da Informação' },
    update: {},
    create: {
      name: 'Tecnologia da Informação',
      description: 'Departamento de TI',
      managerId: managerTI.id,
      isActive: true,
    },
  });

  const deptMKT = await prisma.department.upsert({
    where: { name: 'Marketing' },
    update: {},
    create: {
      name: 'Marketing',
      description: 'Departamento de Marketing',
      managerId: managerMKT.id,
      isActive: true,
    },
  });

  const deptRH = await prisma.department.upsert({
    where: { name: 'Recursos Humanos' },
    update: {},
    create: {
      name: 'Recursos Humanos',
      description: 'Departamento de RH',
      managerId: managerRH.id,
      isActive: true,
    },
  });

  // Centros de custo fictícios (sem números, usando códigos descritivos)
  const costCentersData = [
    {
      code: 'TI-INFRA',
      description: 'TI - Infraestrutura e Servidores',
      department: deptTI,
      budget: 100000.00,
      tolerance: 0.85,
    },
    {
      code: 'TI-DEV',
      description: 'TI - Desenvolvimento de Software',
      department: deptTI,
      budget: 150000.00,
      tolerance: 0.80,
    },
    {
      code: 'TI-SUPORTE',
      description: 'TI - Suporte e Manutenção',
      department: deptTI,
      budget: 80000.00,
      tolerance: 0.90,
    },
    {
      code: 'MKT-CAMPANHAS',
      description: 'Marketing - Campanhas Publicitárias',
      department: deptMKT,
      budget: 200000.00,
      tolerance: 0.90,
    },
    {
      code: 'MKT-EVENTOS',
      description: 'Marketing - Eventos e Promoções',
      department: deptMKT,
      budget: 120000.00,
      tolerance: 0.85,
    },
    {
      code: 'RH-TREINAMENTO',
      description: 'RH - Treinamento e Desenvolvimento',
      department: deptRH,
      budget: 90000.00,
      tolerance: 0.85,
    },
    {
      code: 'RH-RECRUTAMENTO',
      description: 'RH - Recrutamento e Seleção',
      department: deptRH,
      budget: 60000.00,
      tolerance: 0.80,
    },
  ];

  // Criar centros de custo e seus saldos
  for (const cc of costCentersData) {
    const costCenter = await prisma.costCenter.upsert({
      where: { code: cc.code },
      update: {},
      create: {
        code: cc.code,
        description: cc.description,
        departmentId: cc.department.id,
        budgetYear: currentYear,
        budgetTotal: new Prisma.Decimal(cc.budget.toFixed(2)),
        tolerancePercentage: new Prisma.Decimal(cc.tolerance.toFixed(4)),
        priority: 1,
      },
    });

    await prisma.costCenterBalance.upsert({
      where: {
        costCenterId_budgetYear: {
          costCenterId: costCenter.id,
          budgetYear: currentYear,
        },
      },
      update: {},
      create: {
        costCenterId: costCenter.id,
        budgetYear: currentYear,
        budgetTotal: new Prisma.Decimal(cc.budget.toFixed(2)),
        budgetCommitted: new Prisma.Decimal('0.00'),
        budgetSpent: new Prisma.Decimal('0.00'),
        budgetAvailable: new Prisma.Decimal(cc.budget.toFixed(2)),
      },
    });

    console.log(`✅ Centro de custo criado: ${cc.code} - R$ ${cc.budget.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  }

  console.log('🎉 Seed de centros de custo concluído!');
  // ========== FIM ==========

  // ========== JAPReceive — Régua de Cobrança (17 etapas) ==========
  const reguaEtapas = [
    { code: 'D-7', dayOffset: -7, tipo: 'AUTOMATICA', canal: 'EMAIL' },
    { code: 'D-3', dayOffset: -3, tipo: 'AUTOMATICA', canal: 'EMAIL' },
    { code: 'D0', dayOffset: 0, tipo: 'AUTOMATICA', canal: 'EMAIL' },
    { code: 'D+1', dayOffset: 1, tipo: 'AUTOMATICA', canal: 'EMAIL' },
    { code: 'D+5', dayOffset: 5, tipo: 'AUTOMATICA', canal: 'EMAIL' },
    { code: 'D+10', dayOffset: 10, tipo: 'AUTOMATICA', canal: 'EMAIL' },
    { code: 'D+15', dayOffset: 15, tipo: 'MANUAL', canal: 'TELEFONE' },
    { code: 'D+20', dayOffset: 20, tipo: 'MANUAL', canal: 'TELEFONE' },
    { code: 'D+27', dayOffset: 27, tipo: 'MANUAL', canal: 'TELEFONE' },
    { code: 'D+30', dayOffset: 30, tipo: 'ADMINISTRATIVA', canal: 'SERASA' },
    { code: 'D+33', dayOffset: 33, tipo: 'MANUAL', canal: 'WHATSAPP' },
    { code: 'D+40', dayOffset: 40, tipo: 'MANUAL', canal: 'TELEFONE' },
    { code: 'D+47', dayOffset: 47, tipo: 'MANUAL', canal: 'WHATSAPP' },
    { code: 'D+48', dayOffset: 48, tipo: 'ADMINISTRATIVA', canal: null },
    { code: 'D+60', dayOffset: 60, tipo: 'MANUAL', canal: 'WHATSAPP' },
    { code: 'D+75', dayOffset: 75, tipo: 'MANUAL', canal: 'TELEFONE' },
    { code: 'D+90', dayOffset: 90, tipo: 'MANUAL', canal: 'JURIDICO' },
  ];
  for (let i = 0; i < reguaEtapas.length; i++) {
    const e = reguaEtapas[i];
    await prisma.japReceiveReguaConfig.upsert({
      where: { codigo: e.code },
      update: { dayOffset: e.dayOffset, tipo: e.tipo, canal: e.canal, ordemExecucao: i + 1 },
      create: {
        codigo: e.code,
        dayOffset: e.dayOffset,
        tipo: e.tipo,
        canal: e.canal,
        ativo: true,
        ordemExecucao: i + 1,
      },
    });
  }
  console.log('✅ JAPReceive: 17 etapas da régua de cobrança configuradas.');
  // ========== FIM JAPReceive ==========

  console.log('🎉 Seed executado com sucesso!');
  console.log('');
  console.log('📋 Credenciais de acesso:');
  console.log('👤 Admin: admin@japura.com.br / admin123');
  console.log('👤 Teste: teste@japura.com.br / teste123');
  console.log('👤 Maira (teste permissões JapStation): maira.dpi@japura.com.br / maira123');
  console.log('   → No Sistema Admin, atribua o app JapStation a este usuário para testar o módulo.');
  console.log('');
  console.log('🔗 Acesse o dashboard do Supabase para ver os dados criados');
}

main()
  .catch((e) => {
    console.error('❌ Erro durante o seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
