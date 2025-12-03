const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function debugComplete() {
  console.log('\n' + '='.repeat(80));
  console.log('🔬 DEBUG COMPLETO - DIAGNÓSTICO DEFINITIVO');
  console.log('='.repeat(80) + '\n');

  try {
    // ETAPA 1: Verificar formulários no banco
    console.log('📋 ETAPA 1: Verificando formulários no banco...\n');
    
    const forms = await prisma.form.findMany({
      select: {
        id: true,
        title: true,
        formSchema: true,
        _count: {
          select: { submissions: true }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`Total de formulários: ${forms.length}\n`);

    if (forms.length === 0) {
      console.log('❌ PROBLEMA ENCONTRADO: Nenhum formulário no banco!');
      console.log('   Solução: Criar formulário no FormBuilder\n');
      return;
    }

    forms.forEach((form, index) => {
      console.log(`${index + 1}. ${form.title}`);
      console.log(`   ID: ${form.id}`);
      console.log(`   Submissões: ${form._count.submissions}`);
      console.log(`   FormSchema existe: ${!!form.formSchema}`);
      console.log(`   FormSchema é NULL: ${form.formSchema === null}`);
      console.log(`   FormSchema tipo: ${typeof form.formSchema}`);
      
      if (form.formSchema) {
        try {
          const schema = typeof form.formSchema === 'string' 
            ? JSON.parse(form.formSchema) 
            : form.formSchema;
          
          console.log(`   ✅ FormSchema válido:`);
          console.log(`      - Tem fields: ${!!schema.fields}`);
          console.log(`      - Quantidade: ${schema.fields?.length || 0}`);
          
          if (schema.fields && schema.fields.length > 0) {
            console.log(`      - Campos:`);
            schema.fields.slice(0, 3).forEach((field, i) => {
              console.log(`        ${i + 1}. ID: ${field.id}`);
              console.log(`           Label: "${field.label}"`);
            });
            if (schema.fields.length > 3) {
              console.log(`        ... e mais ${schema.fields.length - 3} campos`);
            }
          } else {
            console.log(`      ⚠️ FormSchema SEM campos (fields array vazio)!`);
          }
        } catch (e) {
          console.log(`   ❌ Erro ao parsear formSchema: ${e.message}`);
        }
      } else {
        console.log(`   ❌ FormSchema é NULL ou vazio!`);
      }
      console.log('');
    });

    // ETAPA 2: Verificar submissões
    console.log('\n' + '='.repeat(80));
    console.log('📊 ETAPA 2: Verificando submissões...\n');

    const submissions = await prisma.formSubmission.findMany({
      take: 5,
      include: {
        form: {
          select: {
            id: true,
            title: true,
            formSchema: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`Total de submissões: ${submissions.length}\n`);

    if (submissions.length === 0) {
      console.log('⚠️ Nenhuma submissão encontrada.');
      console.log('   Solução: Criar submissão pelo Submission App\n');
      return;
    }

    submissions.forEach((sub, index) => {
      console.log(`${index + 1}. Submissão ID: ${sub.id.substring(0, 8)}...`);
      console.log(`   Formulário: ${sub.form?.title || 'N/A'}`);
      console.log(`   Form tem formSchema: ${!!sub.form?.formSchema}`);
      
      // Analisar submissionData
      const subData = typeof sub.submissionData === 'string'
        ? JSON.parse(sub.submissionData)
        : sub.submissionData;
      
      const fieldIds = Object.keys(subData);
      console.log(`   Campo IDs na submissão:`);
      fieldIds.slice(0, 3).forEach(id => {
        console.log(`      - ${id}`);
      });
      if (fieldIds.length > 3) {
        console.log(`      ... e mais ${fieldIds.length - 3} campos`);
      }

      // CRÍTICO: Verificar se os IDs batem
      if (sub.form?.formSchema) {
        const schema = typeof sub.form.formSchema === 'string'
          ? JSON.parse(sub.form.formSchema)
          : sub.form.formSchema;

        if (schema.fields && schema.fields.length > 0) {
          const schemaFieldIds = schema.fields.map(f => f.id);
          console.log(`   Campo IDs no formSchema:`);
          schemaFieldIds.slice(0, 3).forEach(id => {
            console.log(`      - ${id}`);
          });

          // Verificar compatibilidade
          const match = fieldIds.some(id => schemaFieldIds.includes(id));
          if (match) {
            console.log(`   ✅ IDs BATEM! Os labels devem funcionar.`);
          } else {
            console.log(`   ❌ IDs NÃO BATEM! Por isso aparecem "Campo 1", "Campo 2".`);
            console.log(`      Motivo: Formulário foi alterado após a submissão,`);
            console.log(`              ou são formulários diferentes.`);
          }
        } else {
          console.log(`   ❌ FormSchema existe MAS não tem fields!`);
        }
      } else {
        console.log(`   ❌ Formulário NÃO tem formSchema!`);
        console.log(`      Por isso aparecem "Campo 1", "Campo 2", etc.`);
      }
      console.log('');
    });

    // ETAPA 3: Simular resposta da API
    console.log('\n' + '='.repeat(80));
    console.log('🌐 ETAPA 3: Simulando resposta da API...\n');

    const apiSimulation = await prisma.formSubmission.findMany({
      take: 1,
      include: {
        form: {
          select: {
            id: true,
            title: true,
            description: true,
            formSchema: true
          }
        },
        submitter: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (apiSimulation.length > 0) {
      const submission = apiSimulation[0];
      
      console.log('Resposta que seria enviada pela API:');
      console.log(JSON.stringify({
        id: submission.id,
        formId: submission.formId,
        submissionData: submission.submissionData,
        form: {
          id: submission.form?.id,
          title: submission.form?.title,
          formSchema: submission.form?.formSchema
        }
      }, null, 2));

      // Análise final
      console.log('\n' + '='.repeat(80));
      console.log('🎯 ANÁLISE FINAL:\n');

      if (!submission.form) {
        console.log('❌ PROBLEMA: Formulário não encontrado (foi deletado?)');
      } else if (!submission.form.formSchema) {
        console.log('❌ PROBLEMA: FormSchema é NULL');
        console.log('   Causa: Formulário foi criado sem formSchema');
        console.log('   Solução: Criar novo formulário pelo FormBuilder');
      } else {
        const schema = typeof submission.form.formSchema === 'string'
          ? JSON.parse(submission.form.formSchema)
          : submission.form.formSchema;

        if (!schema.fields || schema.fields.length === 0) {
          console.log('❌ PROBLEMA: FormSchema existe mas não tem campos');
          console.log('   Causa: Erro ao salvar o formulário');
        } else {
          console.log('✅ FormSchema está correto!');
          console.log(`   Total de campos: ${schema.fields.length}`);
          console.log('   Se ainda aparece "Campo 1", o problema é:');
          console.log('   1. No processamento da API (serialização)');
          console.log('   2. No frontend (mapeamento)');
          console.log('   3. IDs não batem (formulário foi alterado)');
        }
      }
    }

  } catch (error) {
    console.error('\n❌ ERRO:', error);
  } finally {
    await prisma.$disconnect();
  }

  console.log('\n' + '='.repeat(80));
  console.log('FIM DO DEBUG');
  console.log('='.repeat(80) + '\n');
}

debugComplete();


