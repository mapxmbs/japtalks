/**
 * Auditoria completa: analisa campos JotForm vs capacidades do JAPFORM.
 * Verifica se cada campo mapeado tem suporte funcional real no JAPFORM.
 */

import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { FieldMapper } from '../src/services/jotform/fieldMapper';

// Tipos que o JAPFORM realmente suporta com componente de renderização
const JAPFORM_SUPPORTED_TYPES: Record<string, { supported: boolean; notes: string; hasRenderer: boolean }> = {
  'text':        { supported: true,  hasRenderer: true,  notes: 'Input texto simples' },
  'email':       { supported: true,  hasRenderer: true,  notes: 'Input email com validação' },
  'number':      { supported: true,  hasRenderer: true,  notes: 'Input numérico com min/max' },
  'textarea':    { supported: true,  hasRenderer: true,  notes: 'Textarea com rows configurável' },
  'url':         { supported: true,  hasRenderer: true,  notes: 'Input URL com validação' },
  'date':        { supported: true,  hasRenderer: true,  notes: 'Input date com min/max' },
  'time':        { supported: true,  hasRenderer: true,  notes: 'Input time' },
  'datetime':    { supported: true,  hasRenderer: true,  notes: 'Input datetime-local' },
  'select':      { supported: true,  hasRenderer: true,  notes: 'Dropdown com options[]' },
  'radio':       { supported: true,  hasRenderer: true,  notes: 'Radio buttons com options[]' },
  'checkbox':    { supported: true,  hasRenderer: true,  notes: 'Checkboxes múltipla seleção' },
  'rating':      { supported: true,  hasRenderer: true,  notes: 'Estrelas 1-5 (fixo)' },
  'phone':       { supported: true,  hasRenderer: true,  notes: 'Input tel com máscara' },
  'cep':         { supported: true,  hasRenderer: true,  notes: 'Input CEP com máscara' },
  'cpf':         { supported: true,  hasRenderer: true,  notes: 'Input CPF com validação' },
  'cnpj':        { supported: true,  hasRenderer: true,  notes: 'Input CNPJ com validação' },
  'file':        { supported: true,  hasRenderer: true,  notes: 'FileUploadField com accept/maxSize/multiple' },
  'signature':   { supported: true,  hasRenderer: true,  notes: 'Botão assinar (sem canvas real)' },
  'table':       { supported: true,  hasRenderer: true,  notes: 'Tabela editável rows×columns' },
  'geolocation': { supported: true,  hasRenderer: true,  notes: 'GeolocationField com autoCapture' },
  'address':     { supported: true,  hasRenderer: true,  notes: 'Textarea 3 linhas (sem autocomplete)' },
  'hidden':      { supported: false, hasRenderer: false, notes: 'NÃO tem renderer — cai no default como input texto VISÍVEL' },
};

async function main() {
  const apiKey = process.argv[2] || '10e46ef56df4eefe878c28c4201c65f3';
  const customDomain = process.argv[3] || 'japurapneus.jotform.com';
  const domain = customDomain.replace(/^https?:\/\//, '').replace(/\/API\/?$/i, '').replace(/\/$/, '');
  const baseURL = `https://${domain}/API/`;

  const client = axios.create({ baseURL, params: { apiKey }, timeout: 30000 });

  console.log(`\n🔍 Conectando em: ${baseURL}`);

  const formsRes = await client.get('user/forms', { params: { limit: 1000 } });
  const allForms: any[] = (formsRes.data.content || []).filter((f: any) => f.status === 'ENABLED');

  // Selecionar 10 aleatórios
  const shuffled = allForms.sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, 10);

  console.log(`📊 Auditando ${selected.length} formulários (de ${allForms.length} ativos)\n`);

  const allIssues: string[] = [];
  const typeUsage: Record<string, number> = {};
  const jotformTypeUsage: Record<string, number> = {};

  for (let i = 0; i < selected.length; i++) {
    const form = selected[i];
    const fid = String(form.id);
    if (i > 0) await new Promise(r => setTimeout(r, 600));

    process.stdout.write(`[${i + 1}/${selected.length}] ${form.title}...`);

    try {
      const qRes = await client.get(`form/${fid}/questions`);
      const rawQuestions: Record<string, any> = qRes.data.content || {};

      // Contar tipos JotForm raw
      for (const q of Object.values(rawQuestions)) {
        jotformTypeUsage[q.type] = (jotformTypeUsage[q.type] || 0) + 1;
      }

      // Conversão
      const { fields, warnings } = FieldMapper.convertJotFormFields(rawQuestions);

      let formIssues = 0;

      for (const field of fields) {
        const japType = field.type;
        typeUsage[japType] = (typeUsage[japType] || 0) + 1;

        const support = JAPFORM_SUPPORTED_TYPES[japType];

        if (!support) {
          allIssues.push(`❌ [${form.title}] Campo "${field.label}" → tipo "${japType}" NÃO EXISTE no JAPFORM`);
          formIssues++;
        } else if (!support.hasRenderer) {
          allIssues.push(`⚠️  [${form.title}] Campo "${field.label}" → tipo "${japType}" sem renderer (${support.notes})`);
          formIssues++;
        }

        // Campos de seleção sem opções
        if (['select', 'radio', 'checkbox'].includes(japType) && (!field.options || field.options.length === 0)) {
          allIssues.push(`⚠️  [${form.title}] Campo "${field.label}" (${japType}) convertido SEM OPÇÕES`);
          formIssues++;
        }

        // Label vazio ou genérico
        if (!field.label || field.label.trim() === '') {
          allIssues.push(`⚠️  [${form.title}] Campo "${field.name}" (${japType}) com LABEL VAZIO`);
          formIssues++;
        }

        // Rating com max diferente de 5
        if (japType === 'rating' && field.properties?.max && field.properties.max !== 5) {
          allIssues.push(`⚠️  [${form.title}] Campo "${field.label}" rating max=${field.properties.max}, mas JAPFORM é fixo 5`);
          formIssues++;
        }

        // Signature sem canvas real
        if (japType === 'signature') {
          allIssues.push(`ℹ️  [${form.title}] Campo "${field.label}" (signature) → JAPFORM usa botão simples, não canvas`);
        }

        // Address sem autocomplete
        if (japType === 'address') {
          allIssues.push(`ℹ️  [${form.title}] Campo "${field.label}" (address) → JAPFORM renderiza como textarea simples, sem campos estruturados`);
        }

        // Hidden ficará visível
        if (japType === 'hidden') {
          allIssues.push(`⚠️  [${form.title}] Campo "${field.label}" (hidden) → vai aparecer VISÍVEL no JAPFORM (sem renderer)`);
          formIssues++;
        }

        // File: verificar múltiplo
        if (japType === 'file' && field.properties?.multiple) {
          // ok, suportado
        }

        // Table: verificar colunas/linhas
        if (japType === 'table') {
          const cols = field.properties?.columns?.length || 0;
          const rows = field.properties?.rows?.length || 0;
          if (cols === 0 || rows === 0) {
            allIssues.push(`⚠️  [${form.title}] Campo "${field.label}" (table) sem colunas ou linhas definidas`);
            formIssues++;
          }
        }
      }

      // Avisos de conversão
      for (const w of warnings) {
        allIssues.push(`🔄 [${form.title}] ${w}`);
      }

      console.log(formIssues > 0 ? ` ⚠️  ${formIssues} problema(s), ${fields.length} campos` : ` ✅ ${fields.length} campos`);

    } catch (err: any) {
      console.log(` ❌ ERRO: ${err.message}`);
      allIssues.push(`❌ [${form.title}] Erro fatal: ${err.message}`);
    }
  }

  // Relatório
  console.log('\n\n' + '═'.repeat(80));
  console.log('  AUDITORIA COMPLETA: JAPFORM vs JOTFORM');
  console.log('═'.repeat(80));

  // Tipos JotForm encontrados
  console.log('\n📊 TIPOS JOTFORM ENCONTRADOS (raw):');
  const sortedJF = Object.entries(jotformTypeUsage).sort((a, b) => b[1] - a[1]);
  for (const [t, c] of sortedJF) {
    console.log(`   ${t.padEnd(30)} ${c}x`);
  }

  // Tipos JAPFORM resultantes
  console.log('\n📊 TIPOS JAPFORM RESULTANTES (após conversão):');
  const sortedJP = Object.entries(typeUsage).sort((a, b) => b[1] - a[1]);
  for (const [t, c] of sortedJP) {
    const support = JAPFORM_SUPPORTED_TYPES[t];
    const status = !support ? '❌ NÃO EXISTE' : !support.hasRenderer ? '⚠️  SEM RENDERER' : '✅';
    console.log(`   ${t.padEnd(15)} ${String(c).padStart(3)}x  ${status}  ${support ? support.notes : ''}`);
  }

  // Issues por severidade
  const criticals = allIssues.filter(i => i.startsWith('❌'));
  const warnings2 = allIssues.filter(i => i.startsWith('⚠️'));
  const infos = allIssues.filter(i => i.startsWith('ℹ️'));
  const conversions = allIssues.filter(i => i.startsWith('🔄'));

  console.log('\n' + '─'.repeat(80));
  console.log(`  ❌ Erros críticos:       ${criticals.length}`);
  console.log(`  ⚠️  Avisos:              ${warnings2.length}`);
  console.log(`  ℹ️  Informações:          ${infos.length}`);
  console.log(`  🔄 Ajustes de conversão: ${conversions.length}`);
  console.log('─'.repeat(80));

  if (criticals.length > 0) {
    console.log('\n❌ ERROS CRÍTICOS:');
    criticals.forEach(i => console.log(`  ${i}`));
  }
  if (warnings2.length > 0) {
    console.log('\n⚠️  AVISOS:');
    warnings2.forEach(i => console.log(`  ${i}`));
  }
  if (infos.length > 0) {
    console.log('\nℹ️  INFORMAÇÕES:');
    infos.forEach(i => console.log(`  ${i}`));
  }
  if (conversions.length > 0) {
    console.log('\n🔄 AJUSTES DE CONVERSÃO:');
    conversions.forEach(i => console.log(`  ${i}`));
  }

  // Tipos JAPFORM NÃO usados
  const unusedTypes = Object.entries(JAPFORM_SUPPORTED_TYPES)
    .filter(([t]) => !typeUsage[t] && JAPFORM_SUPPORTED_TYPES[t]!.supported)
    .map(([t]) => t);
  if (unusedTypes.length > 0) {
    console.log(`\n📭 TIPOS JAPFORM NÃO ENCONTRADOS NA AMOSTRA: ${unusedTypes.join(', ')}`);
  }

  // Salvar
  const debugDir = path.resolve(__dirname, '../debug');
  if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const fp = path.join(debugDir, `jotform_audit_${ts}.json`);
  fs.writeFileSync(fp, JSON.stringify({ generatedAt: new Date().toISOString(), typeUsage, jotformTypeUsage, allIssues, forms: selected.map((f: any) => ({ id: f.id, title: f.title })) }, null, 2), 'utf-8');
  console.log(`\n📁 Relatório salvo: ${fp}\n`);
}

main().catch(err => {
  console.error('❌ Erro fatal:', err.message);
  process.exit(1);
});
