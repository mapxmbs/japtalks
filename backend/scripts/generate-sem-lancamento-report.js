const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const AGENT_TOOLS = 'C:\\Users\\Japura\\.cursor\\projects\\c-Users-Japura-Documents-JapHub-restored\\agent-tools';

function loadJSON(filename) {
  const raw = fs.readFileSync(path.join(AGENT_TOOLS, filename), 'utf-8');
  let content = raw;
  try {
    const outer = JSON.parse(raw);
    if (outer.result) content = outer.result;
  } catch {}
  const start = content.indexOf('[{');
  const end = content.lastIndexOf('}]');
  if (start >= 0 && end >= 0) return JSON.parse(content.slice(start, end + 2));
  if (content.includes('[]')) return [];
  return JSON.parse(content);
}

function main() {
  console.log('Carregando dados...');

  const items = loadJSON('f8df3293-f93e-411e-835a-50414bf63366.txt');
  console.log(`Total de itens sem lançamento: ${items.length}`);

  const wb = XLSX.utils.book_new();
  const now = new Date();

  // ═══════════════════════════════════════
  // ABA 1: RESUMO POR SETOR
  // ═══════════════════════════════════════
  console.log('Gerando aba: Resumo por Setor...');

  const sectorMap = {};
  items.forEach(it => {
    const dept = it.department_name || 'Sem Setor';
    if (!sectorMap[dept]) sectorMap[dept] = {
      cc: it.cc_code || '',
      ccDesc: it.cc_description || '',
      budget: Number(it.budget_total) || 0,
      count: 0,
      categories: new Set(),
    };
    sectorMap[dept].count++;
    if (it.category) sectorMap[dept].categories.add(it.category);
  });

  const sectorData = Object.entries(sectorMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([name, v]) => ({
      'Setor': name,
      'Centro de Custo': v.cc,
      'Descrição CC': v.ccDesc,
      'Orçamento Total (R$)': v.budget,
      'Itens Sem Lançamento': v.count,
      'Categorias Afetadas': v.categories.size,
      'Categorias': [...v.categories].sort().join(', '),
    }));

  const totalSemLanc = items.length;
  sectorData.push({
    'Setor': 'TOTAL',
    'Centro de Custo': '',
    'Descrição CC': '',
    'Orçamento Total (R$)': Object.values(sectorMap).reduce((s, v) => s + v.budget, 0),
    'Itens Sem Lançamento': totalSemLanc,
    'Categorias Afetadas': '',
    'Categorias': '',
  });

  const sectorSheet = XLSX.utils.json_to_sheet(sectorData);
  sectorSheet['!cols'] = [
    { wch: 25 }, { wch: 16 }, { wch: 35 }, { wch: 20 },
    { wch: 20 }, { wch: 20 }, { wch: 80 },
  ];
  XLSX.utils.book_append_sheet(wb, sectorSheet, 'Resumo por Setor');

  // ═══════════════════════════════════════
  // ABA 2: RESUMO POR CATEGORIA
  // ═══════════════════════════════════════
  console.log('Gerando aba: Resumo por Categoria...');

  const catMap = {};
  items.forEach(it => {
    const cat = it.category || 'Sem Categoria';
    if (!catMap[cat]) catMap[cat] = { count: 0, sectors: new Set(), codes: new Set() };
    catMap[cat].count++;
    if (it.department_name) catMap[cat].sectors.add(it.department_name);
    if (it.code) catMap[cat].codes.add(it.code);
  });

  const catData = Object.entries(catMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([name, v]) => ({
      'Categoria': name,
      'Conta Contábil (Código)': [...v.codes].join(', '),
      'Itens Sem Lançamento': v.count,
      'Setores Afetados': v.sectors.size,
      'Setores': [...v.sectors].sort().join(', '),
    }));

  const catSheet = XLSX.utils.json_to_sheet(catData);
  catSheet['!cols'] = [
    { wch: 50 }, { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 80 },
  ];
  XLSX.utils.book_append_sheet(wb, catSheet, 'Resumo por Categoria');

  // ═══════════════════════════════════════
  // ABA 3: RESUMO POR CONTA CONTÁBIL
  // ═══════════════════════════════════════
  console.log('Gerando aba: Resumo por Conta Contábil...');

  const codeMap = {};
  items.forEach(it => {
    const code = it.code || 'Sem Código';
    if (!codeMap[code]) codeMap[code] = { count: 0, categories: new Set(), sectors: new Set(), items: [] };
    codeMap[code].count++;
    if (it.category) codeMap[code].categories.add(it.category);
    if (it.department_name) codeMap[code].sectors.add(it.department_name);
    codeMap[code].items.push(it.item);
  });

  const codeData = Object.entries(codeMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([code, v]) => ({
      'Conta Contábil (Código)': code,
      'Categorias': [...v.categories].sort().join(', '),
      'Itens Sem Lançamento': v.count,
      'Setores Afetados': v.sectors.size,
      'Setores': [...v.sectors].sort().join(', '),
    }));

  const codeSheet = XLSX.utils.json_to_sheet(codeData);
  codeSheet['!cols'] = [
    { wch: 22 }, { wch: 50 }, { wch: 20 }, { wch: 18 }, { wch: 80 },
  ];
  XLSX.utils.book_append_sheet(wb, codeSheet, 'Por Conta Contábil');

  // ═══════════════════════════════════════
  // ABA 4: LISTAGEM COMPLETA
  // ═══════════════════════════════════════
  console.log('Gerando aba: Listagem Completa...');

  const fullData = items.map(it => ({
    'Setor': it.department_name || 'Sem Setor',
    'Centro de Custo': it.cc_code || '',
    'Item': it.item,
    'Código (Conta Contábil)': it.code,
    'Categoria': it.category,
    'Empresa': it.company,
    'Orçamento CC (R$)': Number(it.budget_total) || 0,
  }));

  const fullSheet = XLSX.utils.json_to_sheet(fullData);
  fullSheet['!cols'] = [
    { wch: 25 }, { wch: 16 }, { wch: 60 }, { wch: 22 },
    { wch: 45 }, { wch: 18 }, { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, fullSheet, 'Listagem Completa');

  // ═══════════════════════════════════════
  // ABAS POR SETOR (uma aba para cada setor)
  // ═══════════════════════════════════════
  console.log('Gerando abas por setor...');

  const byDept = {};
  items.forEach(it => {
    const dept = it.department_name || 'Sem Setor';
    if (!byDept[dept]) byDept[dept] = [];
    byDept[dept].push(it);
  });

  const deptEntries = Object.entries(byDept).sort(([, a], [, b]) => b.length - a.length);

  deptEntries.forEach(([dept, deptItems]) => {
    const tabName = dept.length > 28 ? dept.slice(0, 28) + '..' : dept;

    const sheetData = deptItems
      .sort((a, b) => (a.category || '').localeCompare(b.category || '') || (a.item || '').localeCompare(b.item || ''))
      .map(it => ({
        'Item': it.item,
        'Código (Conta Contábil)': it.code,
        'Categoria': it.category,
        'Empresa': it.company,
        'Centro de Custo': it.cc_code || '',
      }));

    const sheet = XLSX.utils.json_to_sheet(sheetData);
    sheet['!cols'] = [
      { wch: 60 }, { wch: 22 }, { wch: 45 }, { wch: 18 }, { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, sheet, tabName);
  });

  // ═══════════════════════════════════════
  // SALVAR
  // ═══════════════════════════════════════
  const fileDate = now.toISOString().split('T')[0];
  const timeStamp = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  const filename = `Itens_Sem_Lancamento_JAPPAY_${fileDate}_${timeStamp}.xlsx`;
  const outputPath = path.join(__dirname, '..', '..', filename);

  XLSX.writeFile(wb, outputPath);

  console.log('');
  console.log('═══════════════════════════════════════════');
  console.log(`✅ Relatório gerado com sucesso!`);
  console.log(`📁 Arquivo: ${outputPath}`);
  console.log(`📊 ${items.length} itens sem lançamento`);
  console.log(`📋 ${4 + deptEntries.length} abas: Resumo Setor, Resumo Categoria, Conta Contábil, Listagem + ${deptEntries.length} abas por setor`);
  console.log('═══════════════════════════════════════════');
}

main();
