/**
 * Script de migração: corrige campos control_yesno importados do JotForm
 * que ficaram com opções "Sim"/"Não" ao invés dos textos customizados originais.
 *
 * O script:
 * 1. Busca todos os formulários no banco que possuem metadata.jotformFormId
 * 2. Para cada formulário, consulta a API do JotForm com o ID original
 * 3. Identifica campos control_yesno com opções customizadas
 * 4. Atualiza o formSchema.fields[].options no banco
 *
 * Uso:
 *   npx ts-node scripts/fix-yesno-options.ts <JOTFORM_API_KEY> [CUSTOM_DOMAIN]
 *
 * Exemplo:
 *   npx ts-node scripts/fix-yesno-options.ts abc123 japurapneus.jotform.com
 */

import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { PrismaClient } from '@prisma/client';
import { JotFormApiClient } from '../src/services/jotform/jotformApiClient';

const prisma = new PrismaClient();

function extractYesNoOptions(jotformQuestion: any): string[] | null {
  if (jotformQuestion.type !== 'control_yesno') return null;

  // 1. Tentar extrair de options (formato mais comum na API JotForm)
  if (jotformQuestion.options) {
    if (typeof jotformQuestion.options === 'string' && jotformQuestion.options.includes('|')) {
      const opts = jotformQuestion.options.split('|').map((o: string) => o.trim()).filter(Boolean);
      if (opts.length >= 2) return opts;
    } else if (Array.isArray(jotformQuestion.options)) {
      const opts = jotformQuestion.options
        .map((o: any) => typeof o === 'object' ? String(o.text || o.label || o.value || o) : String(o))
        .filter(Boolean);
      if (opts.length >= 2) return opts;
    } else if (typeof jotformQuestion.options === 'object') {
      const opts = Object.values(jotformQuestion.options)
        .map((o: any) => typeof o === 'object' ? String((o as any).text || (o as any).label || (o as any).value || o) : String(o))
        .filter(Boolean);
      if (opts.length >= 2) return opts;
    }
  }

  // 2. Fallback para propriedades alternativas
  const yesText = jotformQuestion.yesText || jotformQuestion.yes || jotformQuestion.labelYes || jotformQuestion.positiveAnswer;
  const noText  = jotformQuestion.noText  || jotformQuestion.no  || jotformQuestion.labelNo  || jotformQuestion.negativeAnswer;
  if (yesText || noText) {
    return [yesText || 'Sim', noText || 'Não'];
  }

  return null;
}

function isDefaultSimNao(options: string[]): boolean {
  if (!options || options.length !== 2) return false;
  const [a, b] = options.map(o => o.trim().toLowerCase());
  return (a === 'sim' && b === 'não') || (a === 'sim' && b === 'nao');
}

async function main() {
  const apiKey = process.argv[2];
  const customDomain = process.argv[3];

  if (!apiKey) {
    console.error('Uso: npx ts-node scripts/fix-yesno-options.ts <JOTFORM_API_KEY> [CUSTOM_DOMAIN]');
    process.exit(1);
  }

  console.log('=== Fix YesNo Options — Migração ===\n');

  const apiClient = new JotFormApiClient(apiKey, customDomain);

  // 1. Buscar todos os formulários com metadata.jotformFormId
  const allForms = await prisma.form.findMany({
    select: { id: true, title: true, formSchema: true }
  });

  const importedForms = allForms.filter((f: any) => {
    const metadata = (f.formSchema as any)?.metadata;
    return metadata?.jotformFormId;
  });

  console.log(`Formulários importados do JotForm: ${importedForms.length}\n`);

  let totalFixed = 0;
  let totalForms = 0;

  for (const form of importedForms) {
    const schema = form.formSchema as any;
    const jotformFormId = schema.metadata.jotformFormId;
    const qidMapping = schema.metadata.jotformQidMapping || {};

    // Inverter o mapeamento: fieldName → QID
    const nameToQid = new Map<string, string>();
    for (const [qid, fieldName] of Object.entries(qidMapping)) {
      nameToQid.set(fieldName as string, qid);
    }

    // Verificar se tem campos Sim/Não
    const simNaoFields = schema.fields.filter((f: any) =>
      (f.type === 'radio' || f.type === 'select') && isDefaultSimNao(f.options)
    );

    if (simNaoFields.length === 0) continue;

    console.log(`\n📋 ${form.title} (JotForm: ${jotformFormId})`);
    console.log(`   Campos com Sim/Não: ${simNaoFields.length}`);

    // 2. Buscar perguntas originais do JotForm
    let jotformQuestions: Record<string, any>;
    try {
      jotformQuestions = await apiClient.getQuestions(jotformFormId);
    } catch (err: any) {
      console.log(`   ⚠️  Erro ao buscar JotForm ${jotformFormId}: ${err.message}`);
      continue;
    }

    let fixedInThisForm = 0;
    const updatedFields = [...schema.fields];

    for (const field of simNaoFields) {
      // Encontrar o QID correspondente
      const qid = nameToQid.get(field.name);
      if (!qid) {
        console.log(`   ⚠️  Campo "${field.label}" (name: ${field.name}) — QID não encontrado no mapeamento`);
        continue;
      }

      const jotformQuestion = jotformQuestions[qid];
      if (!jotformQuestion) {
        console.log(`   ⚠️  Campo "${field.label}" — QID ${qid} não encontrado no JotForm`);
        continue;
      }

      const realOptions = extractYesNoOptions(jotformQuestion);
      if (!realOptions || isDefaultSimNao(realOptions)) {
        console.log(`   ℹ️  Campo "${field.label}" — opções originais já são Sim/Não (correto)`);
        continue;
      }

      // Atualizar opções no schema
      const fieldIndex = updatedFields.findIndex((f: any) => f.id === field.id);
      if (fieldIndex >= 0) {
        const oldOptions = updatedFields[fieldIndex].options;
        updatedFields[fieldIndex] = { ...updatedFields[fieldIndex], options: realOptions };
        console.log(`   ✅ "${field.label}": [${oldOptions.join(', ')}] → [${realOptions.join(', ')}]`);
        fixedInThisForm++;
      }
    }

    if (fixedInThisForm > 0) {
      // 3. Salvar no banco
      const updatedSchema = { ...schema, fields: updatedFields };
      await prisma.form.update({
        where: { id: form.id },
        data: { formSchema: updatedSchema }
      });
      console.log(`   💾 Salvo — ${fixedInThisForm} campo(s) corrigido(s)`);
      totalFixed += fixedInThisForm;
      totalForms++;
    }

    // Delay entre formulários para rate limiting
    await new Promise(r => setTimeout(r, 1000));
  }

  console.log(`\n=== Resultado ===`);
  console.log(`Formulários atualizados: ${totalForms}`);
  console.log(`Campos corrigidos: ${totalFixed}`);
  console.log(`=================\n`);

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error('Erro fatal:', err);
  await prisma.$disconnect();
  process.exit(1);
});
