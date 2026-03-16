/**
 * Script de correção para formulários importados do JotForm Enterprise
 * que tiveram campos mapeados incorretamente como 'text'.
 *
 * Corrige:
 *  - control_widget (geolocation via frameSrc) → geolocation
 *  - control_appointment → datetime
 *
 * Uso: npx ts-node src/utils/fixImportedFieldTypes.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface FieldMapping {
  uniqueName: string;
  jotformOriginalName: string;
  type: string;
}

const GEOLOCATION_KEYWORDS = ['geoloc', 'gps', 'location', 'localiza', 'coordenada'];

function isLikelyGeolocation(field: any, mapping: FieldMapping | undefined): boolean {
  const label = (field.label || '').toLowerCase();
  const name = (field.name || '').toLowerCase();

  if (mapping && mapping.type === 'control_widget') {
    return GEOLOCATION_KEYWORDS.some(kw => label.includes(kw) || name.includes(kw));
  }
  return false;
}

async function fixImportedFieldTypes() {
  console.log('Iniciando correção de tipos de campos importados do JotForm...\n');

  const forms = await prisma.form.findMany({
    select: { id: true, title: true, formSchema: true },
  });

  let formsUpdated = 0;
  let fieldsFixed = 0;
  const changes: Array<{ formId: string; title: string; field: string; from: string; to: string }> = [];

  for (const form of forms) {
    const schema = form.formSchema as any;
    if (!schema?.fields || !Array.isArray(schema.fields)) continue;
    if (!schema.metadata?.jotformFieldMapping) continue;

    const fieldMapping: Record<string, FieldMapping> = schema.metadata.jotformFieldMapping;
    let formChanged = false;

    for (const field of schema.fields) {
      if (field.type !== 'text') continue;

      const mapping = Object.values(fieldMapping).find(
        (m) => m.uniqueName === field.name
      );
      if (!mapping) continue;

      let newType: string | null = null;

      if (mapping.type === 'control_appointment') {
        newType = 'datetime';
      } else if (mapping.type === 'control_widget' && isLikelyGeolocation(field, mapping)) {
        newType = 'geolocation';
      }

      if (newType) {
        changes.push({
          formId: form.id,
          title: form.title,
          field: `${field.label} (${field.name})`,
          from: field.type,
          to: newType,
        });
        field.type = newType;
        formChanged = true;
        fieldsFixed++;
      }
    }

    if (formChanged) {
      await prisma.form.update({
        where: { id: form.id },
        data: { formSchema: schema },
      });
      formsUpdated++;
    }
  }

  console.log('=== Resultado ===\n');

  if (changes.length === 0) {
    console.log('Nenhum campo precisou de correção.');
  } else {
    for (const c of changes) {
      console.log(`[${c.title}] "${c.field}": ${c.from} -> ${c.to}`);
    }
    console.log(`\n${fieldsFixed} campo(s) corrigido(s) em ${formsUpdated} formulário(s).`);
  }
}

fixImportedFieldTypes()
  .catch((err) => {
    console.error('Erro ao executar correção:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
