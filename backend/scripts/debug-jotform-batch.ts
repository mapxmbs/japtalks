/**
 * Script de debug em LOTE: analisa múltiplos formulários do JotForm.
 * Uso: ts-node scripts/debug-jotform-batch.ts [QTD] [API_KEY] [CUSTOM_DOMAIN]
 *
 * Exemplo: ts-node scripts/debug-jotform-batch.ts 10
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

interface FormReport {
  formId: string;
  title: string;
  totalFields: number;
  genericFields: number;
  emptyLabelFields: number;
  conversionWarnings: number;
  conversionErrors: string[];
  issues: string[];
  fieldsAfterConversion: { label: string; name: string; type: string; options?: string[] }[];
}

async function analyzeForm(client: any, formId: string, title: string): Promise<FormReport> {
  const report: FormReport = {
    formId,
    title,
    totalFields: 0,
    genericFields: 0,
    emptyLabelFields: 0,
    conversionWarnings: 0,
    conversionErrors: [],
    issues: [],
    fieldsAfterConversion: [],
  };

  try {
    const questionsRes = await client.get(`form/${formId}/questions`);
    const rawQuestions = questionsRes.data.content || {};
    const questionEntries = Object.entries(rawQuestions) as [string, any][];

    const ignoredTypes = ['control_pagebreak', 'control_button', 'control_captcha', 'control_head', 'control_text', 'control_divider', 'control_image', 'control_collapse'];

    for (const [qid, q] of questionEntries) {
      if (ignoredTypes.includes(q.type)) continue;
      report.totalFields++;

      if (q.name && isGenericName(q.name)) {
        report.genericFields++;
        const hasLabel = !!(q.text || q.label);
        if (!hasLabel) {
          report.emptyLabelFields++;
          report.issues.push(`QID ${qid}: nome genérico "${q.name}" + label VAZIO (type: ${q.type})`);
        } else {
          report.issues.push(`QID ${qid}: nome genérico "${q.name}" → label existe: "${q.text || q.label}" (type: ${q.type})`);
        }
      }

      // Verificar campos de seleção sem opções
      if (['control_radio', 'control_checkbox', 'control_dropdown', 'control_listbox'].includes(q.type)) {
        const hasOptions = q.options || q.listItems || q.answerChoices || q.choices;
        if (!hasOptions) {
          report.issues.push(`QID ${qid}: campo ${q.type} "${q.text || q.name}" SEM OPÇÕES`);
        }
      }

      // Verificar yesno com textos custom
      if (q.type === 'control_yesno') {
        let customOpts: string[] = [];
        if (q.options) {
          if (typeof q.options === 'string' && q.options.includes('|')) {
            customOpts = q.options.split('|').map((o: string) => o.trim()).filter(Boolean);
          } else if (Array.isArray(q.options)) {
            customOpts = q.options.map((o: any) => String(o.text || o.label || o.value || o));
          }
        }
        if (customOpts.length === 0) {
          const yesText = q.yesText || q.yes || q.labelYes || q.positiveAnswer;
          const noText = q.noText || q.no || q.labelNo || q.negativeAnswer;
          if (yesText || noText) customOpts = [yesText || 'Sim', noText || 'Não'];
        }
        if (customOpts.length >= 2) {
          report.issues.push(`QID ${qid}: yesno customizado → "${customOpts[0]}" / "${customOpts[1]}"`);
        }
      }
    }

    // Testar a conversão FieldMapper
    try {
      const { fields, warnings } = FieldMapper.convertJotFormFields(rawQuestions);
      report.conversionWarnings = warnings.length;
      report.fieldsAfterConversion = fields.map((f: any) => ({
        label: f.label,
        name: f.name,
        type: f.type,
        ...(f.options ? { options: f.options.slice(0, 4) } : {}),
      }));

      // Verificar problemas na conversão
      for (const field of fields) {
        if (field.label && field.label.startsWith('Campo ') && field.label.match(/^Campo \d+$/)) {
          report.issues.push(`CONVERSÃO: label ficou genérico "${field.label}" (name: ${field.name})`);
        }
        if (field.label && isGenericName(field.label)) {
          report.issues.push(`CONVERSÃO FALHA: label AINDA é genérico! "${field.label}" (name: ${field.name})`);
        }
        if (field.name && isGenericName(field.name)) {
          report.issues.push(`CONVERSÃO FALHA: name AINDA é genérico! label="${field.label}" name="${field.name}"`);
        }
      }
    } catch (err: any) {
      report.conversionErrors.push(err.message);
    }
  } catch (err: any) {
    report.conversionErrors.push(`Erro ao buscar questões: ${err.message}`);
  }

  return report;
}

async function main() {
  const qty        = parseInt(process.argv[2] || '10');
  const apiKey     = process.argv[3] || '10e46ef56df4eefe878c28c4201c65f3';
  const customDomain = process.argv[4] || 'japurapneus.jotform.com';

  const domain = customDomain.replace(/^https?:\/\//, '').replace(/\/API\/?$/i, '').replace(/\/$/, '');
  const baseURL = `https://${domain}/API/`;

  console.log(`\n🔍 Conectando em: ${baseURL}`);
  console.log(`📊 Testando ${qty} formulários aleatórios\n`);

  const client = axios.create({ baseURL, params: { apiKey }, timeout: 30000 });

  const formsRes = await client.get('user/forms', { params: { limit: 1000 } });
  const allForms: any[] = formsRes.data.content || [];
  const enabledForms = allForms.filter((f: any) => f.status === 'ENABLED');

  console.log(`Total de formulários: ${allForms.length} (${enabledForms.length} ativos)\n`);

  // Selecionar formulários aleatórios
  const shuffled = enabledForms.sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(qty, shuffled.length));

  const reports: FormReport[] = [];
  let totalIssues = 0;
  let totalConversionFails = 0;

  for (let i = 0; i < selected.length; i++) {
    const form = selected[i];
    const idx = `[${i + 1}/${selected.length}]`;
    process.stdout.write(`${idx} Analisando [${form.id}] ${form.title}...`);

    // Rate limiting
    if (i > 0) await new Promise(r => setTimeout(r, 600));

    const report = await analyzeForm(client, String(form.id), form.title);
    reports.push(report);

    const hasProblems = report.issues.length > 0 || report.conversionErrors.length > 0;
    totalIssues += report.issues.length;
    totalConversionFails += report.conversionErrors.length;

    if (hasProblems) {
      console.log(` ⚠️  ${report.issues.length} problema(s)`);
    } else {
      console.log(` ✅`);
    }
  }

  // Relatório consolidado
  console.log('\n\n' + '═'.repeat(70));
  console.log('  RELATÓRIO CONSOLIDADO');
  console.log('═'.repeat(70));
  console.log(`  Formulários analisados:  ${reports.length}`);
  console.log(`  Total de campos:         ${reports.reduce((s, r) => s + r.totalFields, 0)}`);
  console.log(`  Campos com nome genérico: ${reports.reduce((s, r) => s + r.genericFields, 0)}`);
  console.log(`  Campos sem label:         ${reports.reduce((s, r) => s + r.emptyLabelFields, 0)}`);
  console.log(`  Avisos de conversão:      ${reports.reduce((s, r) => s + r.conversionWarnings, 0)}`);
  console.log(`  Erros de conversão:       ${totalConversionFails}`);
  console.log(`  Total de problemas:       ${totalIssues}`);
  console.log('═'.repeat(70));

  // Formulários com problemas
  const problemReports = reports.filter(r => r.issues.length > 0 || r.conversionErrors.length > 0);
  if (problemReports.length > 0) {
    console.log(`\n⚠️  FORMULÁRIOS COM PROBLEMAS (${problemReports.length}):\n`);
    for (const r of problemReports) {
      console.log(`  📋 [${r.formId}] ${r.title} (${r.totalFields} campos)`);
      for (const issue of r.issues) {
        console.log(`     • ${issue}`);
      }
      for (const err of r.conversionErrors) {
        console.log(`     ❌ ${err}`);
      }
      console.log('');
    }
  } else {
    console.log('\n✅ Nenhum problema encontrado em nenhum formulário!\n');
  }

  // Formulários OK
  const okReports = reports.filter(r => r.issues.length === 0 && r.conversionErrors.length === 0);
  if (okReports.length > 0) {
    console.log(`✅ FORMULÁRIOS OK (${okReports.length}):`);
    for (const r of okReports) {
      console.log(`   [${r.formId}] ${r.title} — ${r.totalFields} campos`);
    }
  }

  // Salvar relatório completo em disco
  const debugDir = path.resolve(__dirname, '../debug');
  if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `jotform_batch_report_${timestamp}.json`;
  const filePath = path.join(debugDir, fileName);
  fs.writeFileSync(filePath, JSON.stringify({ generatedAt: new Date().toISOString(), reports }, null, 2), 'utf-8');

  console.log(`\n📁 Relatório completo salvo em:\n   ${filePath}\n`);
}

main().catch(err => {
  console.error('\n❌ Erro fatal:', err.message);
  process.exit(1);
});
