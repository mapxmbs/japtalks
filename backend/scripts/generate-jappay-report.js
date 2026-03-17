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

  const wb = XLSX.utils.book_new();
  const now = new Date();

  const totalGross = requests.reduce((s, r) => s + num(r.gross_amount), 0);
  const paidReqs = requests.filter(r => ['PAID', 'CLOSED'].includes(r.status));
  const paidAmount = paidReqs.reduce((s, r) => s + num(r.gross_amount), 0);
  const pendingReqs = requests.filter(r => ['SUBMITTED','BUDGET_APPROVED','BUDGET_WARNING','COMPLIANCE_PENDING','COMPLIANCE_APPROVED','AWAITING_SCHEDULING','SCHEDULED'].includes(r.status));
  const pendingAmount = pendingReqs.reduce((s, r) => s + num(r.gross_amount), 0);
  const rejectedReqs = requests.filter(r => ['BUDGET_REJECTED','COMPLIANCE_REJECTED','CANCELED'].includes(r.status));
  const rejectedAmount = rejectedReqs.reduce((s, r) => s + num(r.gross_amount), 0);

  // ═══ ABA 1: LISTAGEM COMPLETA ═══
  console.log('Gerando aba: Listagem Completa...');
  const listData = allRows.map(r => ({
    'ID': r.requestId.slice(-8).toUpperCase(),
    'Data Criação': fmtDate(r.date),
    'Solicitante': r.requester,
    'Tipo': r.type,
    'Status': r.status,
    'Setor': r.department,
    'Centro de Custo': r.costCenter,
    'Item': r.item,
    'Código Item': r.itemCode,
    'Categoria Item': r.itemCategory,
    'Empresa': r.company,
    'Fornecedor': r.supplier,
    'CNPJ': r.cnpj,
    'Valor (R$)': r.amount,
    'Método Pgto': r.method,
    'Vencimento': fmtDate(r.dueDate),
    'Dt Pagamento': fmtDate(r.paymentDate),
    'Descrição': r.description,
  }));
  const listSheet = XLSX.utils.json_to_sheet(listData);
  listSheet['!cols'] = [
    { wch: 10 }, { wch: 13 }, { wch: 25 }, { wch: 12 }, { wch: 22 },
    { wch: 22 }, { wch: 22 }, { wch: 32 }, { wch: 14 }, { wch: 20 },
    { wch: 18 }, { wch: 28 }, { wch: 18 }, { wch: 16 }, { wch: 16 },
    { wch: 13 }, { wch: 13 }, { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, listSheet, 'Listagem Completa');

  // ═══ ABA 2: RESUMO EXECUTIVO ═══
  console.log('Gerando aba: Resumo Executivo...');
  const uniqueDepts = new Set(requests.map(r => r.department_name).filter(Boolean));
  const uniqueItems = new Set();
  allRows.forEach(r => { if (r.item) uniqueItems.add(r.item); });
  const uniqueSuppliers = new Set(requests.map(r => r.supplier_name).filter(Boolean));
  const dateStr2 = fmtDate(now.toISOString());
  const summaryRows = [
    { 'Métrica': 'Total de Solicitações', 'Valor': requests.length },
    { 'Métrica': 'Valor Total (R$)', 'Valor': totalGross },
    { 'Métrica': 'Valor Médio por Solicitação (R$)', 'Valor': requests.length > 0 ? totalGross / requests.length : 0 },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': 'Solicitações Pagas/Fechadas', 'Valor': paidReqs.length },
    { 'Métrica': 'Valor Pago (R$)', 'Valor': paidAmount },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': 'Solicitações Pendentes', 'Valor': pendingReqs.length },
    { 'Métrica': 'Valor Pendente (R$)', 'Valor': pendingAmount },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': 'Solicitações Rejeitadas/Canceladas', 'Valor': rejectedReqs.length },
    { 'Métrica': 'Valor Rejeitado/Cancelado (R$)', 'Valor': rejectedAmount },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': 'Total de Setores', 'Valor': uniqueDepts.size },
    { 'Métrica': 'Total de Itens Distintos', 'Valor': uniqueItems.size },
    { 'Métrica': 'Total de Fornecedores', 'Valor': uniqueSuppliers.size },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 40 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumo Executivo');

  // ═══ ABA 3: POR ITEM ═══
  console.log('Gerando aba: Por Item...');
  const itemMap = {};
  allRows.forEach(r => {
    const key = `${r.item || 'Sem Item'}||${r.itemCode}||${r.itemCategory}`;
    if (!itemMap[key]) itemMap[key] = { item: r.item || 'Sem Item', code: r.itemCode, category: r.itemCategory, company: r.company, count: 0, total: 0 };
    itemMap[key].count++;
    itemMap[key].total += r.amount;
  });
  const totalAllItems = allRows.reduce((s, r) => s + r.amount, 0);
  const itemData = Object.values(itemMap)
    .sort((a, b) => b.total - a.total)
    .map(v => ({
      'Item': v.item, 'Código': v.code, 'Categoria': v.category, 'Empresa': v.company,
      'Qtd Solicitações': v.count, 'Valor Total (R$)': v.total,
      '% do Total': totalAllItems > 0 ? ((v.total / totalAllItems) * 100).toFixed(1) + '%' : '0%',
    }));
  const itemSheet = XLSX.utils.json_to_sheet(itemData);
  itemSheet['!cols'] = [{ wch: 35 }, { wch: 14 }, { wch: 22 }, { wch: 20 }, { wch: 16 }, { wch: 18 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, itemSheet, 'Por Item');

  // ═══ ABA 4: POR SETOR ═══
  console.log('Gerando aba: Por Setor...');
  const deptMap = {};
  requests.forEach(r => {
    const d = r.department_name || 'Sem Setor';
    if (!deptMap[d]) deptMap[d] = { count: 0, total: 0, paid: 0, pending: 0 };
    deptMap[d].count++;
    deptMap[d].total += num(r.gross_amount);
    if (['PAID','CLOSED'].includes(r.status)) deptMap[d].paid += num(r.gross_amount);
    if (['SUBMITTED','BUDGET_APPROVED','BUDGET_WARNING','COMPLIANCE_PENDING','COMPLIANCE_APPROVED','AWAITING_SCHEDULING','SCHEDULED'].includes(r.status)) deptMap[d].pending += num(r.gross_amount);
  });
  const deptData = Object.entries(deptMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .map(([name, v]) => ({
      'Setor': name, 'Qtd Solicitações': v.count, 'Valor Total (R$)': v.total,
      'Valor Pago (R$)': v.paid, 'Valor Pendente (R$)': v.pending,
      '% do Total': totalGross > 0 ? ((v.total / totalGross) * 100).toFixed(1) + '%' : '0%',
    }));
  const deptSheet = XLSX.utils.json_to_sheet(deptData);
  deptSheet['!cols'] = [{ wch: 28 }, { wch: 16 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, deptSheet, 'Por Setor');

  // ═══ ABA 5: ITEM x SETOR ═══
  console.log('Gerando aba: Item x Setor...');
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
  const pivotData = Object.entries(pivotMap)
    .map(([item, depts]) => {
      const row = { 'Item': item };
      let rowTotal = 0;
      sortedDepts.forEach(d => { row[d] = depts[d] || 0; rowTotal += (depts[d] || 0); });
      row['TOTAL'] = rowTotal;
      return { row, rowTotal };
    })
    .sort((a, b) => b.rowTotal - a.rowTotal)
    .map(r => r.row);
  const totalPivotRow = { 'Item': 'TOTAL GERAL' };
  let pivotGrandTotal = 0;
  sortedDepts.forEach(d => {
    const t = Object.values(pivotMap).reduce((s, depts) => s + (depts[d] || 0), 0);
    totalPivotRow[d] = t;
    pivotGrandTotal += t;
  });
  totalPivotRow['TOTAL'] = pivotGrandTotal;
  pivotData.push(totalPivotRow);
  const pivotSheet = XLSX.utils.json_to_sheet(pivotData);
  const pivotCols = [{ wch: 35 }];
  sortedDepts.forEach(() => pivotCols.push({ wch: 18 }));
  pivotCols.push({ wch: 18 });
  pivotSheet['!cols'] = pivotCols;
  XLSX.utils.book_append_sheet(wb, pivotSheet, 'Item x Setor');

  // ═══ ABA 6: POR CENTRO DE CUSTO ═══
  console.log('Gerando aba: Por Centro de Custo...');
  const ccMap = {};
  requests.forEach(r => {
    const cc = r.cost_center || 'Sem CC';
    if (!ccMap[cc]) ccMap[cc] = { dept: r.department_name || '', count: 0, total: 0, paid: 0 };
    ccMap[cc].count++;
    ccMap[cc].total += num(r.gross_amount);
    if (['PAID','CLOSED'].includes(r.status)) ccMap[cc].paid += num(r.gross_amount);
  });
  const ccData = Object.entries(ccMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .map(([cc, v]) => ({ 'Centro de Custo': cc, 'Setor': v.dept, 'Qtd Solicitações': v.count, 'Valor Total (R$)': v.total, 'Valor Pago (R$)': v.paid }));
  const ccSheet = XLSX.utils.json_to_sheet(ccData);
  ccSheet['!cols'] = [{ wch: 28 }, { wch: 22 }, { wch: 16 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ccSheet, 'Por Centro de Custo');

  // ═══ ABA 7: POR FORNECEDOR ═══
  console.log('Gerando aba: Por Fornecedor...');
  const suppMap = {};
  requests.forEach(r => {
    const s = r.supplier_name;
    if (!s) return;
    if (!suppMap[s]) suppMap[s] = { cnpj: r.supplier_cnpj || '', count: 0, total: 0 };
    suppMap[s].count++;
    suppMap[s].total += num(r.gross_amount);
  });
  const suppData = Object.entries(suppMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .map(([name, v]) => ({ 'Fornecedor': name, 'CNPJ': v.cnpj, 'Qtd Solicitações': v.count, 'Valor Total (R$)': v.total }));
  const suppSheet = XLSX.utils.json_to_sheet(suppData);
  suppSheet['!cols'] = [{ wch: 35 }, { wch: 20 }, { wch: 16 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, suppSheet, 'Por Fornecedor');

  // ═══ ABA 8: POR STATUS ═══
  console.log('Gerando aba: Por Status...');
  const statMap = {};
  requests.forEach(r => {
    if (!statMap[r.status]) statMap[r.status] = { count: 0, total: 0 };
    statMap[r.status].count++;
    statMap[r.status].total += num(r.gross_amount);
  });
  const statData = Object.entries(statMap)
    .sort(([,a],[,b]) => b.total - a.total)
    .map(([st, v]) => ({ 'Status': statusLabels[st] || st, 'Qtd Solicitações': v.count, 'Valor Total (R$)': v.total }));
  const statSheet = XLSX.utils.json_to_sheet(statData);
  statSheet['!cols'] = [{ wch: 25 }, { wch: 16 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, statSheet, 'Por Status');

  // ═══ ABA 9: ITENS DETALHADOS ═══
  console.log('Gerando aba: Itens Detalhados...');
  const detailData = allRows.map(r => ({
    'ID Solicitação': r.requestId.slice(-8).toUpperCase(),
    'Data': fmtDate(r.date),
    'Setor': r.department,
    'Centro de Custo': r.costCenter,
    'Fornecedor': r.supplier,
    'Status': r.status,
    'Item': r.item,
    'Código Item': r.itemCode,
    'Categoria': r.itemCategory,
    'Valor Item (R$)': r.amount,
  }));
  const detailSheet = XLSX.utils.json_to_sheet(detailData);
  detailSheet['!cols'] = [
    { wch: 14 }, { wch: 13 }, { wch: 22 }, { wch: 22 }, { wch: 28 },
    { wch: 22 }, { wch: 32 }, { wch: 14 }, { wch: 20 }, { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, detailSheet, 'Itens Detalhados');

  // ──────────────────────────────────────────────
  // SALVAR
  // ──────────────────────────────────────────────
  const fileDate = now.toISOString().split('T')[0];
  const timeStamp = `${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
  const filename = `Relatorio_JAPPAY_Producao_${fileDate}_${timeStamp}.xlsx`;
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
