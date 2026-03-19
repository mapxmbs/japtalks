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
  const installments = loadJSON('929467b8-fadb-4e77-86b3-f29dfebeff0c.txt');

  console.log(`Solicitações: ${requests.length}`);
  console.log(`Itens detalhados: ${requestItems.length}`);
  console.log(`Pagamentos executados: ${paidSchedules.length}`);
  console.log(`Parcelas: ${installments.length}`);

  // Indexar itens por solicitação
  const itemsByRequest = {};
  requestItems.forEach((it) => {
    if (!itemsByRequest[it.payment_request_id]) itemsByRequest[it.payment_request_id] = [];
    itemsByRequest[it.payment_request_id].push(it);
  });

  // Indexar data de pagamento por solicitação
  const paidDateByRequest = {};
  paidSchedules.forEach((ps) => {
    if (!paidDateByRequest[ps.request_id] || new Date(ps.executed_date) > new Date(paidDateByRequest[ps.request_id])) {
      paidDateByRequest[ps.request_id] = ps.executed_date;
    }
  });

  // Indexar parcelas por solicitação
  const installmentsByRequest = {};
  installments.forEach((inst) => {
    if (!installmentsByRequest[inst.payment_request_id]) installmentsByRequest[inst.payment_request_id] = [];
    installmentsByRequest[inst.payment_request_id].push(inst);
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
  // Calcular valor EFETIVAMENTE PAGO por solicitação
  // Lógica:
  //   - CARD + SUBMITTED → pago (cartão já debitou, sistema não avança para PAID)
  //   - Se status = PAID/CLOSED → gross_amount inteiro
  //   - Se tem parcelas com paid_at → soma apenas paid_amount das parcelas pagas
  //   - Se não tem parcelas e status != PAID/CLOSED → 0
  // ──────────────────────────────────────────────
  const isCardPaid = (r) => r.payment_method === 'CARD' && r.status === 'SUBMITTED';

  function getEffectivelyPaid(r) {
    const insts = installmentsByRequest[r.id];
    if (['PAID', 'CLOSED'].includes(r.status) || isCardPaid(r)) {
      return num(r.gross_amount);
    }
    if (insts && insts.length > 0) {
      return insts
        .filter(i => i.paid_at !== null)
        .reduce((sum, i) => sum + num(i.paid_amount || i.amount), 0);
    }
    return 0;
  }

  function getEffectivelyPending(r) {
    const insts = installmentsByRequest[r.id];
    if (['PAID', 'CLOSED'].includes(r.status) || isCardPaid(r)) return 0;
    if (['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'].includes(r.status)) return 0;
    if (insts && insts.length > 0) {
      return insts
        .filter(i => i.paid_at === null)
        .reduce((sum, i) => sum + num(i.amount), 0);
    }
    return num(r.gross_amount);
  }

  function getEffectiveStatus(r) {
    if (isCardPaid(r)) return 'Paga (Cartão)';
    return statusLabels[r.status] || r.status;
  }

  // ──────────────────────────────────────────────
  // Montar todas as linhas detalhadas (1 linha por item)
  // ──────────────────────────────────────────────
  const allRows = [];

  requests.forEach((r) => {
    const effectPaid = getEffectivelyPaid(r);
    const effectPending = getEffectivelyPending(r);
    const items = itemsByRequest[r.id];

    if (items && items.length > 0) {
      const itemTotal = items.reduce((s, it) => s + num(it.amount), 0);
      items.forEach((it) => {
        const proportion = itemTotal > 0 ? num(it.amount) / itemTotal : 0;
        allRows.push({
          requestId: r.id,
          date: r.created_at,
          requester: r.requester_name || '',
          type: typeLabels[r.request_type] || r.request_type,
          status: getEffectiveStatus(r),
          department: r.department_name || '',
          costCenter: r.cost_center || '',
          item: it.item || '',
          itemCode: it.item_code || '',
          itemCategory: it.item_category || '',
          company: r.item_company || '',
          supplier: r.supplier_name || '',
          cnpj: r.supplier_cnpj || '',
          amount: num(it.amount),
          effectPaid: effectPaid * proportion,
          effectPending: effectPending * proportion,
          method: methodLabels[r.payment_method] || r.payment_method || '',
          dueDate: r.due_date,
          paymentDate: getPaymentDate(r),
          description: r.description || '',
          rawStatus: r.status,
          isCardExpense: r.payment_method === 'CARD',
          hasInstallments: !!(installmentsByRequest[r.id]?.length),
        });
      });
    } else {
      allRows.push({
        requestId: r.id,
        date: r.created_at,
        requester: r.requester_name || '',
        type: typeLabels[r.request_type] || r.request_type,
        status: getEffectiveStatus(r),
        department: r.department_name || '',
        costCenter: r.cost_center || '',
        item: r.item || '',
        itemCode: r.item_code || '',
        itemCategory: r.item_category || '',
        company: r.item_company || '',
        supplier: r.supplier_name || '',
        cnpj: r.supplier_cnpj || '',
        amount: num(r.gross_amount),
        effectPaid: effectPaid,
        effectPending: effectPending,
        method: methodLabels[r.payment_method] || r.payment_method || '',
        dueDate: r.due_date,
        paymentDate: getPaymentDate(r),
        description: r.description || '',
        rawStatus: r.status,
        isCardExpense: r.payment_method === 'CARD',
        hasInstallments: !!(installmentsByRequest[r.id]?.length),
      });
    }
  });

  console.log(`Total de linhas detalhadas: ${allRows.length}`);

  const wb = XLSX.utils.book_new();
  const now = new Date();

  // Totais globais
  const totalGross = requests.reduce((s, r) => s + num(r.gross_amount), 0);
  const totalEffPaid = requests.reduce((s, r) => s + getEffectivelyPaid(r), 0);
  const totalEffPending = requests.reduce((s, r) => s + getEffectivelyPending(r), 0);
  const rejectedReqs = requests.filter(r => ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'].includes(r.status));
  const rejectedAmount = rejectedReqs.reduce((s, r) => s + num(r.gross_amount), 0);
  const paidFullReqs = requests.filter(r => ['PAID', 'CLOSED'].includes(r.status));
  const cardSubmittedReqs = requests.filter(r => isCardPaid(r));
  const cardSubmittedAmount = cardSubmittedReqs.reduce((s, r) => s + num(r.gross_amount), 0);
  const partialPaidReqs = requests.filter(r => {
    if (['PAID', 'CLOSED'].includes(r.status) || isCardPaid(r)) return false;
    const insts = installmentsByRequest[r.id];
    return insts && insts.some(i => i.paid_at !== null) && insts.some(i => i.paid_at === null);
  });
  const partialPaidAmount = partialPaidReqs.reduce((s, r) => s + getEffectivelyPaid(r), 0);

  console.log(`\nValor bruto total: R$ ${totalGross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`Valor efetivamente pago: R$ ${totalEffPaid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`  - Solicitações 100% pagas (PAID/CLOSED): ${paidFullReqs.length} (R$ ${paidFullReqs.reduce((s,r) => s + num(r.gross_amount), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})`);
  console.log(`  - Despesas de cartão SUBMITTED: ${cardSubmittedReqs.length} (R$ ${cardSubmittedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})`);
  console.log(`  - Parcelas pagas de solicit. parciais: ${partialPaidReqs.length} solicit. (R$ ${partialPaidAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})`);
  console.log(`Valor pendente: R$ ${totalEffPending.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);

  // ═══ ABA 1: LISTAGEM COMPLETA ═══
  console.log('\nGerando aba: Listagem Completa...');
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
    'Valor Bruto (R$)': r.amount,
    'Valor Efet. Pago (R$)': r.effectPaid,
    'Valor Pendente (R$)': r.effectPending,
    'Parcelada': r.hasInstallments ? 'Sim' : 'Não',
    'Cartão': r.isCardExpense ? 'Sim' : 'Não',
    'Método Pgto': r.method,
    'Vencimento': fmtDate(r.dueDate),
    'Dt Pagamento': fmtDate(r.paymentDate),
    'Descrição': r.description,
  }));
  const listSheet = XLSX.utils.json_to_sheet(listData);
  listSheet['!cols'] = [
    { wch: 10 }, { wch: 13 }, { wch: 25 }, { wch: 12 }, { wch: 22 },
    { wch: 22 }, { wch: 22 }, { wch: 32 }, { wch: 14 }, { wch: 20 },
    { wch: 18 }, { wch: 28 }, { wch: 18 }, { wch: 16 }, { wch: 18 },
    { wch: 18 }, { wch: 10 }, { wch: 8 }, { wch: 16 }, { wch: 13 }, { wch: 13 }, { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, listSheet, 'Listagem Completa');

  // ═══ ABA 2: RESUMO EXECUTIVO ═══
  console.log('Gerando aba: Resumo Executivo...');
  const uniqueDepts = new Set(requests.map(r => r.department_name).filter(Boolean));
  const uniqueItems = new Set();
  allRows.forEach(r => { if (r.item) uniqueItems.add(r.item); });
  const uniqueSuppliers = new Set(requests.map(r => r.supplier_name).filter(Boolean));
  const allCardReqs = requests.filter(r => r.payment_method === 'CARD');
  const allCardAmount = allCardReqs.reduce((s, r) => s + num(r.gross_amount), 0);

  const summaryRows = [
    { 'Métrica': 'Total de Solicitações', 'Valor': requests.length },
    { 'Métrica': 'Valor Bruto Total (R$)', 'Valor': totalGross },
    { 'Métrica': 'Valor Médio por Solicitação (R$)', 'Valor': requests.length > 0 ? totalGross / requests.length : 0 },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── VALORES EFETIVOS ──', 'Valor': '' },
    { 'Métrica': 'Valor Efetivamente Pago (R$)', 'Valor': totalEffPaid },
    { 'Métrica': '  Solicitações 100% pagas (PAID/CLOSED)', 'Valor': paidFullReqs.reduce((s, r) => s + num(r.gross_amount), 0) },
    { 'Métrica': `  (${paidFullReqs.length} solicitações)`, 'Valor': '' },
    { 'Métrica': '  Despesas de Cartão (SUBMITTED → pago)', 'Valor': cardSubmittedAmount },
    { 'Métrica': `  (${cardSubmittedReqs.length} solicitações CARD que não avançam no fluxo)`, 'Valor': '' },
    { 'Métrica': '  Parcelas pagas de solicit. em andamento', 'Valor': partialPaidAmount },
    { 'Métrica': `  (${partialPaidReqs.length} solicitações com pagamento parcial)`, 'Valor': '' },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': 'Valor Pendente de Pagamento (R$)', 'Valor': totalEffPending },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': 'Valor Rejeitado/Cancelado (R$)', 'Valor': rejectedAmount },
    { 'Métrica': `  (${rejectedReqs.length} solicitações)`, 'Valor': '' },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── DESPESAS DE CARTÃO ──', 'Valor': '' },
    { 'Métrica': 'Total de solicitações via Cartão', 'Valor': allCardReqs.length },
    { 'Métrica': 'Valor total via Cartão (R$)', 'Valor': allCardAmount },
    { 'Métrica': '  Com status PAID no sistema', 'Valor': allCardReqs.filter(r => ['PAID', 'CLOSED'].includes(r.status)).length },
    { 'Métrica': '  Com status SUBMITTED (pago via cartão)', 'Valor': cardSubmittedReqs.length },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── DIMENSÕES ──', 'Valor': '' },
    { 'Métrica': 'Total de Setores', 'Valor': uniqueDepts.size },
    { 'Métrica': 'Total de Itens Distintos', 'Valor': uniqueItems.size },
    { 'Métrica': 'Total de Fornecedores', 'Valor': uniqueSuppliers.size },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── NOTA ──', 'Valor': '' },
    { 'Métrica': 'Inclui todas as solicitações (inclusive canceladas e rejeitadas).', 'Valor': '' },
    { 'Métrica': 'Valor Efet. Pago inclui parcelas pagas de solicitações parceladas.', 'Valor': '' },
    { 'Métrica': 'Despesas de cartão SUBMITTED são tratadas como pagas (cartão já debitou).', 'Valor': '' },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 52 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumo Executivo');

  // ═══ ABA 3: POR ITEM ═══
  console.log('Gerando aba: Por Item...');
  const itemMap = {};
  allRows.forEach(r => {
    const key = `${r.item || 'Sem Item'}||${r.itemCode}||${r.itemCategory}`;
    if (!itemMap[key]) itemMap[key] = { item: r.item || 'Sem Item', code: r.itemCode, category: r.itemCategory, company: r.company, count: 0, total: 0, paid: 0, pending: 0 };
    itemMap[key].count++;
    itemMap[key].total += r.amount;
    itemMap[key].paid += r.effectPaid;
    itemMap[key].pending += r.effectPending;
  });
  const totalAllItems = allRows.reduce((s, r) => s + r.amount, 0);
  const itemData = Object.values(itemMap)
    .sort((a, b) => b.total - a.total)
    .map(v => ({
      'Item': v.item, 'Código': v.code, 'Categoria': v.category, 'Empresa': v.company,
      'Qtd': v.count, 'Valor Bruto (R$)': v.total,
      'Efet. Pago (R$)': v.paid, 'Pendente (R$)': v.pending,
      '% do Total': totalAllItems > 0 ? ((v.total / totalAllItems) * 100).toFixed(1) + '%' : '0%',
    }));
  const itemSheet = XLSX.utils.json_to_sheet(itemData);
  itemSheet['!cols'] = [{ wch: 35 }, { wch: 14 }, { wch: 22 }, { wch: 20 }, { wch: 8 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, itemSheet, 'Por Item');

  // ═══ ABA 4: POR SETOR ═══
  console.log('Gerando aba: Por Setor...');
  const deptMap = {};
  requests.forEach(r => {
    const d = r.department_name || 'Sem Setor';
    if (!deptMap[d]) deptMap[d] = { count: 0, total: 0, paid: 0, pending: 0 };
    deptMap[d].count++;
    deptMap[d].total += num(r.gross_amount);
    deptMap[d].paid += getEffectivelyPaid(r);
    deptMap[d].pending += getEffectivelyPending(r);
  });
  const deptData = Object.entries(deptMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([name, v]) => ({
      'Setor': name, 'Qtd': v.count, 'Valor Bruto (R$)': v.total,
      'Efet. Pago (R$)': v.paid, 'Pendente (R$)': v.pending,
      '% do Total': totalGross > 0 ? ((v.total / totalGross) * 100).toFixed(1) + '%' : '0%',
    }));
  const deptSheet = XLSX.utils.json_to_sheet(deptData);
  deptSheet['!cols'] = [{ wch: 28 }, { wch: 8 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 10 }];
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
    pivotMap[item][dept] += r.effectPaid;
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
  XLSX.utils.book_append_sheet(wb, pivotSheet, 'Item x Setor (Pago)');

  // ═══ ABA 6: POR CENTRO DE CUSTO ═══
  console.log('Gerando aba: Por Centro de Custo...');
  const ccMap = {};
  requests.forEach(r => {
    const cc = r.cost_center || 'Sem CC';
    if (!ccMap[cc]) ccMap[cc] = { dept: r.department_name || '', count: 0, total: 0, paid: 0, pending: 0 };
    ccMap[cc].count++;
    ccMap[cc].total += num(r.gross_amount);
    ccMap[cc].paid += getEffectivelyPaid(r);
    ccMap[cc].pending += getEffectivelyPending(r);
  });
  const ccData = Object.entries(ccMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([cc, v]) => ({ 'Centro de Custo': cc, 'Setor': v.dept, 'Qtd': v.count, 'Valor Bruto (R$)': v.total, 'Efet. Pago (R$)': v.paid, 'Pendente (R$)': v.pending }));
  const ccSheet = XLSX.utils.json_to_sheet(ccData);
  ccSheet['!cols'] = [{ wch: 28 }, { wch: 22 }, { wch: 8 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, ccSheet, 'Por Centro de Custo');

  // ═══ ABA 7: POR FORNECEDOR ═══
  console.log('Gerando aba: Por Fornecedor...');
  const suppMap = {};
  requests.forEach(r => {
    const s = r.supplier_name;
    if (!s) return;
    if (!suppMap[s]) suppMap[s] = { cnpj: r.supplier_cnpj || '', count: 0, total: 0, paid: 0 };
    suppMap[s].count++;
    suppMap[s].total += num(r.gross_amount);
    suppMap[s].paid += getEffectivelyPaid(r);
  });
  const suppData = Object.entries(suppMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([name, v]) => ({ 'Fornecedor': name, 'CNPJ': v.cnpj, 'Qtd': v.count, 'Valor Bruto (R$)': v.total, 'Efet. Pago (R$)': v.paid }));
  const suppSheet = XLSX.utils.json_to_sheet(suppData);
  suppSheet['!cols'] = [{ wch: 35 }, { wch: 20 }, { wch: 8 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, suppSheet, 'Por Fornecedor');

  // ═══ ABA 8: POR STATUS ═══
  console.log('Gerando aba: Por Status...');
  const statMap = {};
  requests.forEach(r => {
    const effStatus = getEffectiveStatus(r);
    if (!statMap[effStatus]) statMap[effStatus] = { count: 0, total: 0, paid: 0, pending: 0 };
    statMap[effStatus].count++;
    statMap[effStatus].total += num(r.gross_amount);
    statMap[effStatus].paid += getEffectivelyPaid(r);
    statMap[effStatus].pending += getEffectivelyPending(r);
  });
  const statData = Object.entries(statMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([st, v]) => ({
      'Status': st, 'Qtd': v.count, 'Valor Bruto (R$)': v.total,
      'Efet. Pago (R$)': v.paid, 'Pendente (R$)': v.pending,
    }));
  const statSheet = XLSX.utils.json_to_sheet(statData);
  statSheet['!cols'] = [{ wch: 25 }, { wch: 8 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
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
    'Valor Bruto (R$)': r.amount,
    'Efet. Pago (R$)': r.effectPaid,
    'Pendente (R$)': r.effectPending,
    'Parcelada': r.hasInstallments ? 'Sim' : 'Não',
    'Cartão': r.isCardExpense ? 'Sim' : 'Não',
  }));
  const detailSheet = XLSX.utils.json_to_sheet(detailData);
  detailSheet['!cols'] = [
    { wch: 14 }, { wch: 13 }, { wch: 22 }, { wch: 22 }, { wch: 28 },
    { wch: 22 }, { wch: 32 }, { wch: 14 }, { wch: 20 }, { wch: 16 },
    { wch: 16 }, { wch: 16 }, { wch: 10 }, { wch: 8 },
  ];
  XLSX.utils.book_append_sheet(wb, detailSheet, 'Itens Detalhados');

  // ──────────────────────────────────────────────
  // SALVAR
  // ──────────────────────────────────────────────
  const fileDate = now.toISOString().split('T')[0];
  const timeStamp = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  const filename = `Relatorio_JAPPAY_Producao_${fileDate}_${timeStamp}.xlsx`;
  const outputPath = path.join(__dirname, '..', '..', filename);

  XLSX.writeFile(wb, outputPath);

  console.log('');
  console.log('═══════════════════════════════════════════');
  console.log(`✅ Relatório de PRODUÇÃO gerado com sucesso!`);
  console.log(`📁 Arquivo: ${outputPath}`);
  console.log(`📊 ${requests.length} solicitações | ${allRows.length} linhas detalhadas`);
  console.log(`💰 Valor bruto total: R$ ${totalGross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`💰 Valor efetivamente pago: R$ ${totalEffPaid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`📋 9 abas: Listagem, Resumo, Por Item, Por Setor, Item×Setor, CC, Fornecedor, Status, Itens Detalhados`);
  console.log('═══════════════════════════════════════════');
}

main().catch(e => { console.error('Erro:', e); process.exit(1); });
