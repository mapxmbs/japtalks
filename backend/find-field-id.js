const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const searchFieldId = 'field_1760035177891_8ioufzjvo';

async function findForm() {
  console.log(`🔍 Procurando formulário com field ID: ${searchFieldId}\n`);

  try {
    const forms = await prisma.form.findMany({
      select: {
        id: true,
        title: true,
        formSchema: true
      }
    });

    console.log(`📋 Verificando ${forms.length} formulários...\n`);

    for (const form of forms) {
      if (form.formSchema) {
        const schema = typeof form.formSchema === 'string' 
          ? JSON.parse(form.formSchema) 
          : form.formSchema;

        if (schema.fields) {
          const hasField = schema.fields.some(f => f.id === searchFieldId);
          
          if (hasField) {
            console.log(`✅ ENCONTRADO!`);
            console.log(`\nFormulário: ${form.title}`);
            console.log(`ID: ${form.id}`);
            console.log(`\nCampos:`);
            schema.fields.forEach((field, i) => {
              console.log(`  ${i + 1}. ${field.id}`);
              console.log(`     Label: "${field.label}"`);
              console.log(`     Type: ${field.type}\n`);
            });
            return;
          }
        }
      }
    }

    console.log(`❌ Nenhum formulário encontrado com esse field ID`);
    console.log(`\nIsso pode significar que:`);
    console.log(`  1. O formulário foi deletado`);
    console.log(`  2. O formSchema não foi salvo corretamente`);
    console.log(`  3. O field ID mudou\n`);

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await prisma.$disconnect();
  }
}

findForm();


