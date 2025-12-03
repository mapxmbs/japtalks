const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkFormSchema() {
  console.log('🔍 Verificando formSchema no banco...\n');

  try {
    // Buscar um formulário
    const forms = await prisma.form.findMany({
      take: 3,
      select: {
        id: true,
        title: true,
        formSchema: true
      }
    });

    console.log(`📋 Total de formulários encontrados: ${forms.length}\n`);

    forms.forEach((form, index) => {
      console.log(`\n━━━ Formulário ${index + 1} ━━━`);
      console.log(`ID: ${form.id}`);
      console.log(`Título: ${form.title}`);
      console.log(`FormSchema existe: ${!!form.formSchema}`);
      console.log(`FormSchema tipo: ${typeof form.formSchema}`);
      
      if (form.formSchema) {
        console.log(`FormSchema (primeiros 200 chars):`);
        const schemaStr = typeof form.formSchema === 'string' 
          ? form.formSchema 
          : JSON.stringify(form.formSchema);
        console.log(schemaStr.substring(0, 200) + '...');
        
        // Tentar parsear se for string
        try {
          const parsed = typeof form.formSchema === 'string' 
            ? JSON.parse(form.formSchema) 
            : form.formSchema;
          
          console.log(`\n🔍 Estrutura:`);
          console.log(`  - Tem fields: ${!!parsed.fields}`);
          console.log(`  - Quantidade de fields: ${parsed.fields?.length || 0}`);
          
          if (parsed.fields && parsed.fields.length > 0) {
            console.log(`\n  📝 Campos:`);
            parsed.fields.forEach((field, i) => {
              console.log(`    ${i + 1}. ID: ${field.id} | Label: ${field.label} | Type: ${field.type}`);
            });
          }
        } catch (e) {
          console.log(`❌ Erro ao parsear: ${e.message}`);
        }
      } else {
        console.log(`⚠️ FormSchema está NULL ou VAZIO`);
      }
    });

    // Agora buscar submissões com seus formulários
    console.log('\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔍 Verificando submissões...\n');

    const submissions = await prisma.formSubmission.findMany({
      take: 2,
      include: {
        form: {
          select: {
            id: true,
            title: true,
            formSchema: true
          }
        }
      }
    });

    console.log(`📋 Total de submissões encontradas: ${submissions.length}\n`);

    submissions.forEach((sub, index) => {
      console.log(`\n━━━ Submissão ${index + 1} ━━━`);
      console.log(`ID: ${sub.id}`);
      console.log(`Form ID: ${sub.formId}`);
      console.log(`Form título: ${sub.form?.title || 'N/A'}`);
      console.log(`Form tem formSchema: ${!!sub.form?.formSchema}`);
      
      console.log(`\n📊 Dados da submissão (submissionData):`);
      const subData = typeof sub.submissionData === 'string' 
        ? JSON.parse(sub.submissionData) 
        : sub.submissionData;
      
      console.log(JSON.stringify(subData, null, 2).substring(0, 300));
    });

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkFormSchema();


