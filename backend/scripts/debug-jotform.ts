/**
 * Script de debug: busca formulário do JotForm pelo nome e salva JSON bruto para análise.
 * Uso: ts-node scripts/debug-jotform.ts <NOME_DO_FORMULARIO> [API_KEY] [CUSTOM_DOMAIN]
 *
 * Exemplo:
 *   ts-node scripts/debug-jotform.ts "EXPEDIÇÃO" 10e46ef56df4eefe878c28c4201c65f3 japurapneus.jotform.com
 */

import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { FieldMapper } from '../src/services/jotform/fieldMapper';

const GENERIC_NAME_PREFIXES = [
  'insira', 'digite', 'selecione', 'escolha', 'preencha', 'informe',
  'clique', 'marque', 'indique', 'escreva', 'coloque',
  'enter', 'typea', 'typeyo', 'typehe', 'select', 'choose', 'input',
  'write', 'click', 'pick', 'fill', 'please',
];

function isGenericName(name: string): boolean {
  const lower = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return GENERIC_NAME_PREFIXES.some(p => lower.startsWith(p));
}

async function main() {
  const formName   = process.argv[2] || 'EXPEDIÇÃO';
  const apiKey     = process.argv[3] || '10e46ef56df4eefe878c28c4201c65f3';
  const customDomain = process.argv[4] || 'japurapneus.jotform.com';

  let domain = customDomain.replace(/^https?:\/\//, '').replace(/\/API\/?$/i, '').replace(/\/$/, '');
  const baseURL = `https://${domain}/API/`;

  console.log(`\n🔍 Conectando em: ${baseURL}`);
  console.log(`📝 Buscando formulário: "${formName}"\n`);

  const client = axios.create({
    baseURL,
    params: { apiKey },
    timeout: 30000,
  });

  // 1. Listar formulários e encontrar pelo nome
  console.log('⏳ Listando formulários...');
  const formsRes = await client.get('user/forms', { params: { limit: 1000 } });
  const allForms: any[] = formsRes.data.content || [];

  console.log(`   Total de formulários encontrados: ${allForms.length}`);

  // Busca por nome (case-insensitive, ignora acentos)
  const normalize = (s: string) =>
    s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  const searchNorm = normalize(formName);
  const matched = allForms.filter((f: any) =>
    normalize(f.title || '').includes(searchNorm)
  );

  if (matched.length === 0) {
    console.error(`\n❌ Nenhum formulário encontrado com o nome "${formName}".`);
    console.log('\n📋 Formulários disponíveis:');
    allForms.slice(0, 30).forEach((f: any) => console.log(`   [${f.id}] ${f.title}`));
    process.exit(1);
  }

  if (matched.length > 1) {
    console.log(`\n⚠️  Mais de um formulário encontrado com "${formName}":`);
    matched.forEach((f: any) => console.log(`   [${f.id}] ${f.title}`));
    console.log(`\n   Usando o primeiro: [${matched[0].id}] ${matched[0].title}`);
  }

  const targetForm = matched[0];
  const formId = String(targetForm.id);
  console.log(`\n✅ Formulário encontrado: [${formId}] ${targetForm.title}\n`);

  // 2. Buscar dados brutos em paralelo
  console.log('⏳ Buscando questões, condições e propriedades...');
  const [questionsRes, conditionsRes, propertiesRes] = await Promise.allSettled([
    client.get(`form/${formId}/questions`),
    client.get(`form/${formId}/conditions`),
    client.get(`form/${formId}/properties`),
  ]);

  const rawQuestions  = questionsRes.status  === 'fulfilled' ? (questionsRes.value.data.content || {})  : {};
  const rawConditions = conditionsRes.status === 'fulfilled' ? (conditionsRes.value.data.content || {}) : {};
  const rawProperties = propertiesRes.status === 'fulfilled' ? (propertiesRes.value.data.content || {}) : {};

  // 3. Análise dos campos
  const fieldAnalysis: any[] = [];
  for (const [qid, q] of Object.entries(rawQuestions) as [string, any][]) {
    const generic = isGenericName(q.name || '');
    fieldAnalysis.push({
      qid,
      name: q.name,
      text: q.text,
      label: q.label,
      type: q.type,
      order: q.order,
      required: q.required,
      isGenericName: generic,
      hasText: !!q.text,
      hasLabel: !!q.label,
      allKeys: Object.keys(q),
    });
  }
  fieldAnalysis.sort((a, b) => Number(a.order || 999) - Number(b.order || 999));

  const suspiciousFields = fieldAnalysis.filter(f => f.isGenericName);

  // 4. Simular conversão do FieldMapper
  let convertedFields: any[] = [];
  let conversionWarnings: string[] = [];
  try {
    const result = FieldMapper.convertJotFormFields(rawQuestions);
    convertedFields = result.fields;
    conversionWarnings = result.warnings;
  } catch (err: any) {
    console.error('⚠️  Erro na conversão:', err.message);
  }

  // 5. Montar payload de debug
  const debugData = {
    capturedAt: new Date().toISOString(),
    formId,
    formTitle: targetForm.title,
    form: targetForm,
    questions: rawQuestions,
    conditions: rawConditions,
    properties: rawProperties,
    fieldAnalysis,
    suspiciousFields,
    convertedFields,
    conversionWarnings,
  };

  // 5. Salvar em disco
  const debugDir = path.resolve(__dirname, '../debug');
  if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `jotform_debug_${formId}_${timestamp}.json`;
  const filePath = path.join(debugDir, fileName);
  fs.writeFileSync(filePath, JSON.stringify(debugData, null, 2), 'utf-8');

  // 6. Resumo no console
  console.log('═══════════════════════════════════════════════════════');
  console.log(`  Total de campos:        ${fieldAnalysis.length}`);
  console.log(`  Campos com nome genérico: ${suspiciousFields.length}`);
  console.log('═══════════════════════════════════════════════════════\n');

  if (suspiciousFields.length > 0) {
    console.log('⚠️  CAMPOS SUSPEITOS (nome genérico detectado):');
    suspiciousFields.forEach((f: any) => {
      console.log(`\n  QID ${f.qid}:`);
      console.log(`    name (JotForm): "${f.name}"`);
      console.log(`    text (label):   "${f.text || '(vazio)'}"`);
      console.log(`    type:           ${f.type}`);
      console.log(`    hasText:        ${f.hasText}`);
      console.log(`    allKeys:        [${f.allKeys.join(', ')}]`);
    });
  } else {
    console.log('✅ Nenhum campo com nome genérico detectado.');
  }

  // 7. Mostrar campos convertidos suspeitos
  if (conversionWarnings.length > 0) {
    console.log('\n⚠️  AVISOS DA CONVERSÃO:');
    conversionWarnings.forEach(w => console.log('  •', w));
  }

  if (convertedFields.length > 0) {
    console.log('\n✅ CAMPOS APÓS CONVERSÃO (JAPFORM):');
    convertedFields.forEach((f: any) => {
      const marker = conversionWarnings.some((w: string) => w.includes(f.label)) ? ' ⚠️ ' : '    ';
      console.log(`${marker}[${f.type}] label="${f.label}"  name="${f.name}"${f.options ? '  opções=[' + f.options.slice(0,3).join(', ') + (f.options.length > 3 ? '...' : '') + ']' : ''}`);
    });
  }

  console.log(`\n📁 JSON completo salvo em:\n   ${filePath}\n`);
}

main().catch(err => {
  console.error('\n❌ Erro:', err.message);
  if (err.response?.data) {
    console.error('   Resposta da API:', JSON.stringify(err.response.data, null, 2));
  }
  process.exit(1);
});
