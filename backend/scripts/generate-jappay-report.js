require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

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

async function main() {
  console.log('Carregando dados de produção do JAPPAY...');

  const requests = loadJSON('d4d69310-7d31-4cd8-9725-6f8520918ae4.txt');
  const requestItems = loadJSON('0c1a7162-595d-4cdd-925f-79af6f7e2156.txt');
  const paidSchedules = loadJSON('90cf62cc-9868-4414-90d4-14a003726ef7.txt');

  console.log(`Solicitações: ${requests.length}`);
  console.log(`Itens detalhados: ${requestItems.length}`);
  console.log(`Pagamentos executados: ${paidSchedules.length}`);

  const itemsByRequest = {};
  requestItems.forEach((it) => {
    if (!itemsByRequest[it.payment_request_id]) itemsByRequest[it.payment_request_id] = [];
    itemsByRequest[it.payment_request_id].push(it);
  });

  const paidDateByRequest = {};
  paidSchedules.forEach((ps) => {
    if (!paidDateByRequest[ps.request_id] || new Date(ps.executed_date) > new Date(paidDateByRequest[ps.request_id])) {
      paidDateByRequest[ps.request_id] = ps.executed_date;
    }
  });

  // ──────────────────────────────────────────────
  // HELPERS
  // ──────────────────────────────────────────────
  const fmtDate = (d) => {
    if (!d) return '';
    try {
      const str = String(d);
      const dateOnly = str.split('T')[0] || str.split(' ')[0];
      if (!dateOnly || dateOnly.length < 10) return '';
      const [yy, mm, dd] = dateOnly.split('-');
      return `${dd}/${mm}/${yy}`;
    } catch { return ''; }
  };

  const num = (v) => Number(v) || 0;

  const statusLabels = {
    DRAFT: 'Rascunho', SUBMITTED: 'Submetida', BUDGET_APPROVED: 'Aprovada (Orçamento)',
    BUDGET_WARNING: 'Aviso (Orçamento)', BUDGET_REJECTED: 'Rejeitada (Orçamento)',
    COMPLIANCE_PENDING: 'Pendente (Compliance)', COMPLIANCE_APPROVED: 'Aprovada (Compliance)',
    COMPLIANCE_REJECTED: 'Rejeitada (Compliance)', AWAITING_SCHEDULING: 'Aguardando Programação',
    SCHEDULED: 'Programada', PAID: 'Paga', CLOSED: 'Fechada', CANCELED: 'Cancelada',
  };

  const typeLabels = { INTERNAL: 'Interno', SUPPLIER: 'Fornecedor', BILLS: 'Contas' };

  const methodLabels = {
    PIX: 'PIX', BOLETO: 'Boleto', CARD: 'Cartão', TED: 'TED', TRANSFER: 'Transferência',
    TEF: 'TEF', ENCONTRO_DE_CONTAS: 'Encontro de Contas', ARQUIVO_BANCARIO: 'Arquivo Bancário',
    DINHEIRO: 'Dinheiro', DINHEIRO_LOGISTICA: 'Dinheiro (Logística)', DEBITO_AUTOMATICO: 'Débito Automático',
  };

  const getPaymentDate = (r) => {
    if (paidDateByRequest[r.id]) return paidDateByRequest[r.id];
    if (['PAID', 'CLOSED'].includes(r.status)) return r.last_paid_at || r.updated_at;
    return null;
  };

  // ──────────────────────────────────────────────
  // Montar todas as linhas detalhadas (1 linha por item)
  // ──────────────────────────────────────────────
  const allRows = [];

  requests.forEach((r) => {
    const items = itemsByRequest[r.id];
    if (items && items.length > 0) {
      items.forEach((it) => {
        allRows.push({
          requestId: r.id,
          date: r.created_at,
          requester: r.requester_name || '',
          type: typeLabels[r.request_type] || r.request_type,
          status: statusLabels[r.status] || r.status,
          department: r.department_name || '',
          costCenter: r.cost_center || '',
          item: it.item || '',
          itemCode: it.item_code || '',
          itemCategory: it.item_category || '',
          company: r.item_company || '',
          supplier: r.supplier_name || '',
          cnpj: r.supplier_cnpj || '',
          amount: num(it.amount),
          method: methodLabels[r.payment_method] || r.payment_method || '',
          dueDate: r.due_date,
          paymentDate: getPaymentDate(r),
          description: r.description || '',
          rawStatus: r.status,
        });
      });
    } else {
      allRows.push({
        requestId: r.id,
        date: r.created_at,
        requester: r.requester_name || '',
        type: typeLabels[r.request_type] || r.request_type,
        status: statusLabels[r.status] || r.status,
        department: r.department_name || '',
        costCenter: r.cost_center || '',
        item: r.item || '',
        itemCode: r.item_code || '',
        itemCategory: r.item_category || '',
        company: r.item_company || '',
        supplier: r.supplier_name || '',
        cnpj: r.supplier_cnpj || '',
        amount: num(r.gross_amount),
        method: methodLabels[r.payment_method] || r.payment_method || '',
        dueDate: r.due_date,
        paymentDate: getPaymentDate(r),
        description: r.description || '',
        rawStatus: r.status,
      });
    }
  });

  console.log(`Total de linhas detalhadas: ${allRows.length}`);

  // ──────────────────────────────────────────────
  // Construir a planilha ÚNICA com seções
  // ──────────────────────────────────────────────
  const wb = XLSX.utils.book_new();
  const sheetData = [];

  const EMPTY = {};
  const addEmpty = (n = 1) => { for (let i = 0; i < n; i++) sheetData.push(EMPTY); };

  // ═══ CABEÇALHO DO RELATÓRIO ═══
  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;
  const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

  sheetData.push({ A: '═══════════════════════════════════════════════════════════════════════════' });
  sheetData.push({ A: 'RELATÓRIO JAPPAY — GASTOS POR ITEM E SETOR', B: '', C: '', D: `Gerado em: ${dateStr} às ${timeStr}` });
  sheetData.push({ A: `Banco de Produção • ${requests.length} solicitações • ${allRows.length} linhas detalhadas` });
  sheetData.push({ A: '═══════════════════════════════════════════════════════════════════════════' });
  addEmpty();

  // ═══ SEÇÃO 1: RESUMO EXECUTIVO ═══
  const totalGross = requests.reduce((s, r) => s + num(r.gross_amount), 0);
  const paidReqs = requests.filter(r => ['PAID', 'CLOSED'].includes(r.status));
  const paidAmount = paidReqs.reduce((s, r) => s + num(r.gross_amount), 0);
  const pendingReqs = requests.filter(r => ['SUBMITTED','BUDGET_APPROVED','BUDGET_WARNING','COMPLIANCE_PENDING','COMPLIANCE_APPROVED','AWAITING_SCHEDULING','SCHEDULED'].includes(r.status));
  const pendingAmount = pendingReqs.reduce((s, r) => s + num(r.gross_amount), 0);
  const rejectedReqs = requests.filter(r => ['BUDGET_REJECTED','COMPLIANCE_REJECTED','CANCELED'].includes(r.status));
  const rejectedAmount = rejectedReqs.reduce((s, r) => s + num(r.gross_amount), 0);

  sheetData.push({ A: '▌ RESUMO EXECUTIVO' });
  sheetData.push({ A: 'Métrica', B: 'Quantidade', C: 'Valor (R$)' });
  sheetData.push({ A: 'Total de Solicitações', B: requests.length, C: totalGross });
  sheetData.push({ A: 'Pagas / Fechadas', B: paidReqs.length, C: paidAmount });
  sheetData.push({ A: 'Pendentes', B: pendingReqs.length, C: pendingAmount });
  sheetData.push({ A: 'Rejeitadas / Canceladas', B: rejectedReqs.length, C: rejectedAmount });
  sheetData.push({ A: 'Valor Médio por Solicitação', B: '', C: requests.length > 0 ? totalGross / requests.length : 0 });
  addEmpty(2);

  // ═══ SEÇÃO 2: TOTAIS POR SETOR ═══
  sheetData.push({ A: '▌ TOTAIS POR SETOR (DEPARTAMENTO)' });
  sheetData.push({ A: 'Setor', B: 'Qtd', C: 'Valor Total (R$)', D: 'Valor Pago (R$)', E: 'Valor Pendente (R$)', F: '% do Total' });

  const deptMap = {};
  requests.forEach(r => {
    const d = r.department_name || 'Sem Setor';
    if (!deptMap[d]) deptMap[d] = { count: 0, total: 0, paid: 0, pending: 0 };
    deptMap[d].count++;
    deptMap[d].total += num(r.gross_amount);
    if (['PAID','CLOSED'].includes(r.status)) deptMap[d].paid += num(r.gross_amount);
    if (['SUBMITTED','BUDGET_APPROVED','BUDGET_WARNING','COMPLIANCE_PENDING','COMPLIANCE_APPROVED','AWAITING_SCHEDULING','SCHEDULED'].includes(r.status)) deptMap[d].pending += num(r.gross_amount);
  });

  Object.entries(deptMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .forEach(([name, v]) => {
      sheetData.push({
        A: name, B: v.count, C: v.total, D: v.paid, E: v.pending,
        F: totalGross > 0 ? ((v.total / totalGross) * 100).toFixed(1) + '%' : '0%',
      });
    });
  addEmpty(2);

  // ═══ SEÇÃO 3: TOTAIS POR ITEM ═══
  sheetData.push({ A: '▌ TOTAIS POR ITEM' });
  sheetData.push({ A: 'Item', B: 'Código', C: 'Categoria', D: 'Qtd', E: 'Valor Total (R$)', F: '% do Total' });

  const itemMap = {};
  allRows.forEach(r => {
    const key = `${r.item || 'Sem Item'}||${r.itemCode}||${r.itemCategory}`;
    if (!itemMap[key]) itemMap[key] = { item: r.item || 'Sem Item', code: r.itemCode, category: r.itemCategory, count: 0, total: 0 };
    itemMap[key].count++;
    itemMap[key].total += r.amount;
  });

  Object.values(itemMap)
    .sort((a, b) => b.total - a.total)
    .forEach(v => {
      const totalAllItems = allRows.reduce((s, r) => s + r.amount, 0);
      sheetData.push({
        A: v.item, B: v.code, C: v.category, D: v.count, E: v.total,
        F: totalAllItems > 0 ? ((v.total / totalAllItems) * 100).toFixed(1) + '%' : '0%',
      });
    });
  addEmpty(2);

  // ═══ SEÇÃO 4: TABELA CRUZADA ITEM x SETOR ═══
  sheetData.push({ A: '▌ ITEM x SETOR (TABELA CRUZADA — VALORES EM R$)' });

  const pivotMap = {};
  const allDepts = new Set();
  allRows.forEach(r => {
    const dept = r.department || 'Sem Setor';
    const item = r.item || 'Sem Item';
    allDepts.add(dept);
    if (!pivotMap[item]) pivotMap[item] = {};
    if (!pivotMap[item][dept]) pivotMap[item][dept] = 0;
    pivotMap[item][dept] += r.amount;
  });

  const sortedDepts = [...allDepts].sort();
  const pivotHeader = { A: 'Item \\ Setor' };
  sortedDepts.forEach((d, i) => { pivotHeader[String.fromCharCode(66 + i)] = d; });
  pivotHeader[String.fromCharCode(66 + sortedDepts.length)] = 'TOTAL';
  sheetData.push(pivotHeader);

  const pivotEntries = Object.entries(pivotMap)
    .map(([item, depts]) => {
      let rowTotal = 0;
      sortedDepts.forEach(d => { rowTotal += (depts[d] || 0); });
      return { item, depts, rowTotal };
    })
    .sort((a, b) => b.rowTotal - a.rowTotal);

  pivotEntries.forEach(({ item, depts, rowTotal }) => {
    const row = { A: item };
    sortedDepts.forEach((d, i) => { row[String.fromCharCode(66 + i)] = depts[d] || 0; });
    row[String.fromCharCode(66 + sortedDepts.length)] = rowTotal;
    sheetData.push(row);
  });

  const totalPivotRow = { A: 'TOTAL GERAL' };
  let pivotGrandTotal = 0;
  sortedDepts.forEach((d, i) => {
    const deptTotal = pivotEntries.reduce((s, e) => s + (e.depts[d] || 0), 0);
    totalPivotRow[String.fromCharCode(66 + i)] = deptTotal;
    pivotGrandTotal += deptTotal;
  });
  totalPivotRow[String.fromCharCode(66 + sortedDepts.length)] = pivotGrandTotal;
  sheetData.push(totalPivotRow);
  addEmpty(2);

  // ═══ SEÇÃO 5: POR CENTRO DE CUSTO ═══
  sheetData.push({ A: '▌ TOTAIS POR CENTRO DE CUSTO' });
  sheetData.push({ A: 'Centro de Custo', B: 'Setor', C: 'Qtd', D: 'Valor Total (R$)', E: 'Valor Pago (R$)' });

  const ccMap = {};
  requests.forEach(r => {
    const cc = r.cost_center || 'Sem CC';
    if (!ccMap[cc]) ccMap[cc] = { dept: r.department_name || '', count: 0, total: 0, paid: 0 };
    ccMap[cc].count++;
    ccMap[cc].total += num(r.gross_amount);
    if (['PAID','CLOSED'].includes(r.status)) ccMap[cc].paid += num(r.gross_amount);
  });

  Object.entries(ccMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .forEach(([cc, v]) => { sheetData.push({ A: cc, B: v.dept, C: v.count, D: v.total, E: v.paid }); });
  addEmpty(2);

  // ═══ SEÇÃO 6: POR FORNECEDOR ═══
  sheetData.push({ A: '▌ TOTAIS POR FORNECEDOR' });
  sheetData.push({ A: 'Fornecedor', B: 'CNPJ', C: 'Qtd', D: 'Valor Total (R$)' });

  const suppMap = {};
  requests.forEach(r => {
    const s = r.supplier_name;
    if (!s) return;
    if (!suppMap[s]) suppMap[s] = { cnpj: r.supplier_cnpj || '', count: 0, total: 0 };
    suppMap[s].count++;
    suppMap[s].total += num(r.gross_amount);
  });

  Object.entries(suppMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .forEach(([name, v]) => { sheetData.push({ A: name, B: v.cnpj, C: v.count, D: v.total }); });
  addEmpty(2);

  // ═══ SEÇÃO 7: POR STATUS ═══
  sheetData.push({ A: '▌ TOTAIS POR STATUS' });
  sheetData.push({ A: 'Status', B: 'Qtd', C: 'Valor Total (R$)' });

  const statMap = {};
  requests.forEach(r => {
    if (!statMap[r.status]) statMap[r.status] = { count: 0, total: 0 };
    statMap[r.status].count++;
    statMap[r.status].total += num(r.gross_amount);
  });

  Object.entries(statMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .forEach(([st, v]) => { sheetData.push({ A: statusLabels[st] || st, B: v.count, C: v.total }); });
  addEmpty(2);

  // ═══ SEÇÃO 8: LISTAGEM DETALHADA ═══
  sheetData.push({ A: '▌ LISTAGEM DETALHADA — TODOS OS ITENS' });
  sheetData.push({
    A: 'ID', B: 'Data', C: 'Solicitante', D: 'Tipo', E: 'Status',
    F: 'Setor', G: 'Centro de Custo', H: 'Item', I: 'Cód. Item',
    J: 'Categoria', K: 'Fornecedor', L: 'CNPJ', M: 'Valor (R$)',
    N: 'Método Pgto', O: 'Vencimento', P: 'Dt Pagamento', Q: 'Descrição',
  });

  allRows.forEach(r => {
    sheetData.push({
      A: r.requestId.slice(-8).toUpperCase(),
      B: fmtDate(r.date),
      C: r.requester,
      D: r.type,
      E: r.status,
      F: r.department,
      G: r.costCenter,
      H: r.item,
      I: r.itemCode,
      J: r.itemCategory,
      K: r.supplier,
      L: r.cnpj,
      M: r.amount,
      N: r.method,
      O: fmtDate(r.dueDate),
      P: fmtDate(r.paymentDate),
      Q: r.description,
    });
  });

  // ──────────────────────────────────────────────
  // Converter para worksheet
  // ──────────────────────────────────────────────
  const allCols = 'ABCDEFGHIJKLMNOPQ'.split('');
  const wsData = sheetData.map(row => {
    if (row === EMPTY) return allCols.map(() => '');
    return allCols.map(c => row[c] !== undefined ? row[c] : '');
  });

  const ws = XLSX.utils.aoa_to_sheet(wsData);

  ws['!cols'] = [
    { wch: 32 }, // A
    { wch: 18 }, // B
    { wch: 25 }, // C
    { wch: 14 }, // D
    { wch: 24 }, // E
    { wch: 22 }, // F
    { wch: 22 }, // G
    { wch: 32 }, // H
    { wch: 14 }, // I
    { wch: 20 }, // J
    { wch: 30 }, // K
    { wch: 18 }, // L
    { wch: 16 }, // M
    { wch: 18 }, // N
    { wch: 14 }, // O
    { wch: 14 }, // P
    { wch: 40 }, // Q
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Relatório JAPPAY');

  // ──────────────────────────────────────────────
  // SALVAR
  // ──────────────────────────────────────────────
  const fileDate = now.toISOString().split('T')[0];
  const filename = `Relatorio_JAPPAY_Producao_${fileDate}.xlsx`;
  const outputPath = path.join(__dirname, '..', '..', filename);

  XLSX.writeFile(wb, outputPath);

  console.log('');
  console.log('═══════════════════════════════════════════');
  console.log(`✅ Relatório de PRODUÇÃO gerado com sucesso!`);
  console.log(`📁 Arquivo: ${outputPath}`);
  console.log(`📊 ${requests.length} solicitações | ${allRows.length} linhas detalhadas`);
  console.log(`💰 Valor total: R$ ${totalGross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`📋 Aba única com seções: Resumo, Por Setor, Por Item, Item×Setor, Centro de Custo, Fornecedor, Status, Listagem Detalhada`);
  console.log('═══════════════════════════════════════════');
}

main().catch(e => { console.error('Erro:', e); process.exit(1); });
