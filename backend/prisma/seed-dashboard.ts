import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed do dashboard...')

  // Criar setores
  const sectors = await Promise.all([
    prisma.sector.upsert({
      where: { name: 'Recursos Humanos' },
      update: {},
      create: {
        name: 'Recursos Humanos',
        description: 'Setor responsável pela gestão de pessoas',
        color: '#3B82F6',
        icon: 'users'
      }
    }),
    prisma.sector.upsert({
      where: { name: 'Qualidade' },
      update: {},
      create: {
        name: 'Qualidade',
        description: 'Setor responsável pela qualidade dos processos',
        color: '#10B981',
        icon: 'star'
      }
    }),
    prisma.sector.upsert({
      where: { name: 'Financeiro' },
      update: {},
      create: {
        name: 'Financeiro',
        description: 'Setor responsável pela gestão financeira',
        color: '#F59E0B',
        icon: 'dollar-sign'
      }
    })
  ])

  console.log('✅ Setores criados:', sectors.length)

  // Criar usuário administrador
  const admin = await prisma.user.upsert({
    where: { email: 'admin@japura.com.br' },
    update: {},
    create: {
      email: 'admin@japura.com.br',
      passwordHash: '$2b$10$example', // Hash de exemplo
      name: 'Administrador',
      role: 'admin',
      department: 'TI',
      isActive: true
    }
  })

  console.log('✅ Usuário administrador criado')

  // Criar formulários de exemplo
  const forms = await Promise.all([
    prisma.form.upsert({
      where: { id: 'form-1' },
      update: {},
      create: {
        id: 'form-1',
        title: 'Formulário de Cadastro de Funcionário',
        description: 'Formulário para cadastro de novos funcionários na empresa',
        formSchema: {
          fields: [
            {
              id: 'field_1',
              type: 'text',
              label: 'Nome Completo',
              placeholder: 'Digite seu nome completo',
              required: true,
              helpText: 'Nome como aparece no documento'
            },
            {
              id: 'field_2',
              type: 'email',
              label: 'E-mail',
              placeholder: 'seu@email.com',
              required: true,
              helpText: 'E-mail válido para contato'
            },
            {
              id: 'field_3',
              type: 'phone',
              label: 'Telefone',
              placeholder: '(11) 99999-9999',
              required: false,
              helpText: 'Telefone com DDD'
            },
            {
              id: 'field_4',
              type: 'select',
              label: 'Cargo',
              required: true,
              options: ['Desenvolvedor', 'Designer', 'Gerente', 'Analista'],
              helpText: 'Selecione seu cargo'
            },
            {
              id: 'field_5',
              type: 'textarea',
              label: 'Observações',
              placeholder: 'Digite suas observações aqui...',
              required: false,
              helpText: 'Informações adicionais'
            }
          ],
          settings: {
            allowMultipleSubmissions: false,
            requireAuthentication: true,
            submitButtonText: 'Enviar Cadastro',
            successMessage: 'Cadastro realizado com sucesso!'
          }
        },
        isPublished: true,
        isActive: true,
        createdBy: admin.id,
        sectorId: sectors[0].id
      }
    }),
    prisma.form.upsert({
      where: { id: 'form-2' },
      update: {},
      create: {
        id: 'form-2',
        title: 'Formulário de Feedback',
        description: 'Avalie nossos serviços e nos ajude a melhorar',
        formSchema: {
          fields: [
            {
              id: 'field_1',
              type: 'rating',
              label: 'Avaliação Geral',
              required: true,
              helpText: 'Avalie de 1 a 5 estrelas'
            },
            {
              id: 'field_2',
              type: 'textarea',
              label: 'Comentários',
              placeholder: 'Deixe seu feedback aqui...',
              required: true,
              helpText: 'Sua opinião é muito importante para nós'
            },
            {
              id: 'field_3',
              type: 'email',
              label: 'E-mail (opcional)',
              placeholder: 'seu@email.com',
              required: false,
              helpText: 'Para respondermos seu feedback'
            }
          ],
          settings: {
            allowMultipleSubmissions: true,
            requireAuthentication: false,
            submitButtonText: 'Enviar Feedback',
            successMessage: 'Obrigado pelo seu feedback!'
          }
        },
        isPublished: true,
        isActive: true,
        createdBy: admin.id,
        sectorId: sectors[1].id
      }
    })
  ])

  console.log('✅ Formulários criados:', forms.length)

  // Criar algumas submissões de exemplo
  const submissions = await Promise.all([
    prisma.formSubmission.create({
      data: {
        formId: forms[0].id,
        submittedBy: admin.id,
        submissionData: {
          field_1: 'João Silva',
          field_2: 'joao@japura.com.br',
          field_3: '(11) 99999-9999',
          field_4: 'Desenvolvedor',
          field_5: 'Funcionário exemplar'
        },
        status: 'approved',
        isApproved: true,
        approvedBy: admin.id,
        approvedAt: new Date()
      }
    }),
    prisma.formSubmission.create({
      data: {
        formId: forms[1].id,
        submittedBy: admin.id,
        submissionData: {
          field_1: 5,
          field_2: 'Excelente atendimento!',
          field_3: 'feedback@japura.com.br'
        },
        status: 'pending'
      }
    })
  ])

  console.log('✅ Submissões criadas:', submissions.length)
  console.log('🎉 Seed do dashboard concluído!')
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
