const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkAllForms() {
  console.log('🔍 Buscando TODOS os formulários no banco...\n');

  try {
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

    console.log(`📋 Total: ${forms.length} formulários\n`);

    forms.forEach((form, index) => {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`FORMULÁRIO ${index + 1}`);
      console.log(`${'='.repeat(60)}`);
      console.log(`ID: ${form.id}`);
      console.log(`Título: ${form.title}`);
      console.log(`Submissões: ${form._count.submissions}`);
      console.log(`FormSchema existe: ${!!form.formSchema}`);
      
      if (form.formSchema) {
        const schema = typeof form.formSchema === 'string' 
          ? JSON.parse(form.formSchema) 
          : form.formSchema;
        
        if (schema.fields && schema.fields.length > 0) {
          console.log(`\n📝 ${schema.fields.length} campos:`);
          schema.fields.forEach((field, i) => {
            console.log(`  ${i + 1}. [${field.id}]`);
            console.log(`     Label: "${field.label}"`);
            console.log(`     Type: ${field.type}`);
          });
        } else {
          console.log(`⚠️ FormSchema SEM campos!`);
        }
      } else {
        console.log(`❌ FormSchema é NULL`);
      }
    });

    // Buscar submissões com field IDs estranhos
    console.log(`\n\n${'='.repeat(60)}`);
    console.log('🔍 Buscando submissões com IDs estranhos...');
    console.log(`${'='.repeat(60)}\n`);

    const submissions = await prisma.formSubmission.findMany({
      take: 10,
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

    submissions.forEach((sub, index) => {
      const subData = typeof sub.submissionData === 'string' 
        ? JSON.parse(sub.submissionData) 
        : sub.submissionData;
      
      const fieldIds = Object.keys(subData);
      const hasWeirdIds = fieldIds.some(id => 
        id.includes('_') && id.length > 20
      );

      if (hasWeirdIds) {
        console.log(`\n━━━ Submissão ${index + 1} (IDs ESTRANHOS) ━━━`);
        console.log(`ID: ${sub.id}`);
        console.log(`Form: ${sub.form?.title || 'N/A'}`);
        console.log(`\nField IDs na submissionData:`);
        fieldIds.forEach(id => {
          console.log(`  - ${id}`);
        });

        if (sub.form?.formSchema) {
          const schema = typeof sub.form.formSchema === 'string' 
            ? JSON.parse(sub.form.formSchema) 
            : sub.form.formSchema;
          
          if (schema.fields) {
            console.log(`\nField IDs no formSchema:`);
            schema.fields.forEach(field => {
              console.log(`  - ${field.id} (${field.label})`);
            });
          }
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAllForms();


