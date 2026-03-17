require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { PrismaClient } = require('@prisma/client');
const XLSX = require('xlsx');
const path = require('path');

const prisma = new PrismaClient();

async function main() {
  console.log('Buscando dados do JAPPAY...');

  const requests = await prisma.paymentRequest.findMany({
    include: {
      requester: { select: { id: true, name: true, email: true } },
      department: { select: { id: true, name: true, description: true } },
      expenseItem: { select: { id: true, item: true, code: true, category: true, company: true } },
      expenseUnit: { select: { id: true, name: true, code: true } },
      costCenterRef: { select: { id: true, code: true, description: true, budgetTotal: true } },
      items: {
        include: {
          expenseItem: { select: { id: true, item: true, code: true, category: true, company: true } },
        },
      },
      schedules: { select: { id: true, status: true, executedDate: true } },
      installments: { select: { id: true, installmentNumber: true, amount: true, dueDate: true, paidAt: true, paidAmount: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  console.log(`Total de solicitações encontradas: ${requests.length}`);

  const workbook = XLSX.utils.book_new();

  // ──────────────────────────────────────────────
  // HELPERS
  // ──────────────────────────────────────────────
  const fmtDate = (d) => {
    if (!d) return '';
    const dt = new Date(d);
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const yy = dt.getUTCFullYear();
    return `${dd}/${mm}/${yy}`;
  };

  const fmtMoney = (v) => {
    const num = Number(v) || 0;
    return num;
  };

  const statusLabels = {
    DRAFT: 'Rascunho',
    SUBMITTED: 'Submetida',
    BUDGET_APPROVED: 'Aprovada (Orçamento)',
    BUDGET_WARNING: 'Aviso (Orçamento)',
    BUDGET_REJECTED: 'Rejeitada (Orçamento)',
    COMPLIANCE_PENDING: 'Pendente (Compliance)',
    COMPLIANCE_APPROVED: 'Aprovada (Compliance)',
    COMPLIANCE_REJECTED: 'Rejeitada (Compliance)',
    AWAITING_SCHEDULING: 'Aguardando Programação',
    SCHEDULED: 'Programada',
    PAID: 'Paga',
    CLOSED: 'Fechada',
    CANCELED: 'Cancelada',
  };

  const typeLabels = {
    INTERNAL: 'Interno',
    SUPPLIER: 'Fornecedor',
    BILLS: 'Contas',
  };

  const methodLabels = {
    PIX: 'PIX',
    BOLETO: 'Boleto',
    CARD: 'Cartão',
    TED: 'TED',
    TRANSFER: 'Transferência',
    TEF: 'TEF',
    ENCONTRO_DE_CONTAS: 'Encontro de Contas',
    ARQUIVO_BANCARIO: 'Arquivo Bancário',
    DINHEIRO: 'Dinheiro',
    DINHEIRO_LOGISTICA: 'Dinheiro (Logística)',
    DEBITO_AUTOMATICO: 'Débito Automático',
  };

  const getPaymentDate = (req) => {
    const paidSchedule = req.schedules?.find((s) => s.status === 'PAID');
    if (paidSchedule?.executedDate) return paidSchedule.executedDate;
    if (req.installments?.length > 0) {
      const paidDates = req.installments.filter((i) => i.paidAt).map((i) => i.paidAt).sort((a, b) => new Date(b) - new Date(a));
      if (paidDates.length > 0) return paidDates[0];
    }
    if (['PAID', 'CLOSED'].includes(req.status)) return req.updatedAt;
    return null;
  };

  const applyHeaderStyle = (ws, colCount) => {
    if (!ws['!cols']) ws['!cols'] = [];
  };

  // ──────────────────────────────────────────────
  // ABA 1: LISTAGEM COMPLETA
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Listagem Completa...');
  const listData = requests.map((r) => ({
    'ID': r.id.slice(-8).toUpperCase(),
    'Data Criação': fmtDate(r.createdAt),
    'Solicitante': r.requester?.name || '',
    'Tipo': typeLabels[r.requestType] || r.requestType,
    'Status': statusLabels[r.status] || r.status,
    'Setor': r.department?.name || '',
    'Centro de Custo': r.costCenter || '',
    'Item': r.item || '',
    'Código Item': r.itemCode || '',
    'Categoria Item': r.itemCategory || '',
    'Empresa': r.itemCompany || '',
    'Fornecedor': r.supplierName || '',
    'CNPJ': r.supplierCnpj || '',
    'Valor Bruto (R$)': fmtMoney(r.grossAmount),
    'Método Pgto': methodLabels[r.paymentMethod] || r.paymentMethod || '',
    'Data Vencimento': fmtDate(r.dueDate),
    'Data Pagamento': fmtDate(getPaymentDate(r)),
    'Descrição': r.description || '',
  }));

  const listSheet = XLSX.utils.json_to_sheet(listData);
  listSheet['!cols'] = [
    { wch: 10 }, { wch: 13 }, { wch: 25 }, { wch: 12 }, { wch: 22 },
    { wch: 22 }, { wch: 22 }, { wch: 30 }, { wch: 14 }, { wch: 20 },
    { wch: 18 }, { wch: 28 }, { wch: 18 }, { wch: 16 }, { wch: 16 },
    { wch: 15 }, { wch: 15 }, { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(workbook, listSheet, 'Listagem Completa');

  // ──────────────────────────────────────────────
  // ABA 2: POR ITEM (agrupado)
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Por Item...');
  const itemMap = {};

  requests.forEach((r) => {
    if (r.items && r.items.length > 0) {
      r.items.forEach((it) => {
        const itemName = it.item || 'Sem Item';
        const key = `${itemName}||${it.itemCode || ''}||${it.itemCategory || ''}`;
        if (!itemMap[key]) {
          itemMap[key] = {
            item: itemName,
            code: it.itemCode || '',
            category: it.itemCategory || '',
            company: it.expenseItem?.company || r.itemCompany || '',
            count: 0,
            total: 0,
          };
        }
        itemMap[key].count++;
        itemMap[key].total += Number(it.amount) || 0;
      });
    } else {
      const itemName = r.item || 'Sem Item';
      const key = `${itemName}||${r.itemCode || ''}||${r.itemCategory || ''}`;
      if (!itemMap[key]) {
        itemMap[key] = {
          item: itemName,
          code: r.itemCode || '',
          category: r.itemCategory || '',
          company: r.itemCompany || '',
          count: 0,
          total: 0,
        };
      }
      itemMap[key].count++;
      itemMap[key].total += Number(r.grossAmount) || 0;
    }
  });

  const itemData = Object.values(itemMap)
    .sort((a, b) => b.total - a.total)
    .map((v) => ({
      'Item': v.item,
      'Código': v.code,
      'Categoria': v.category,
      'Empresa': v.company,
      'Qtd Solicitações': v.count,
      'Valor Total (R$)': fmtMoney(v.total),
    }));

  const itemSheet = XLSX.utils.json_to_sheet(itemData);
  itemSheet['!cols'] = [
    { wch: 35 }, { wch: 14 }, { wch: 22 }, { wch: 20 }, { wch: 16 }, { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(workbook, itemSheet, 'Por Item');

  // ──────────────────────────────────────────────
  // ABA 3: POR SETOR (Departamento)
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Por Setor...');
  const deptMap = {};

  requests.forEach((r) => {
    const deptName = r.department?.name || 'Sem Setor';
    if (!deptMap[deptName]) {
      deptMap[deptName] = { count: 0, total: 0, paid: 0, pending: 0 };
    }
    deptMap[deptName].count++;
    deptMap[deptName].total += Number(r.grossAmount) || 0;
    if (['PAID', 'CLOSED'].includes(r.status)) {
      deptMap[deptName].paid += Number(r.grossAmount) || 0;
    } else if (!['CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED'].includes(r.status)) {
      deptMap[deptName].pending += Number(r.grossAmount) || 0;
    }
  });

  const deptData = Object.entries(deptMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([name, v]) => ({
      'Setor': name,
      'Qtd Solicitações': v.count,
      'Valor Total (R$)': fmtMoney(v.total),
      'Valor Pago (R$)': fmtMoney(v.paid),
      'Valor Pendente (R$)': fmtMoney(v.pending),
    }));

  const deptSheet = XLSX.utils.json_to_sheet(deptData);
  deptSheet['!cols'] = [
    { wch: 28 }, { wch: 16 }, { wch: 18 }, { wch: 18 }, { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(workbook, deptSheet, 'Por Setor');

  // ──────────────────────────────────────────────
  // ABA 4: ITEM x SETOR (tabela cruzada)
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Item x Setor...');
  const pivotMap = {};
  const allDepts = new Set();

  requests.forEach((r) => {
    const deptName = r.department?.name || 'Sem Setor';
    allDepts.add(deptName);

    if (r.items && r.items.length > 0) {
      r.items.forEach((it) => {
        const itemName = it.item || 'Sem Item';
        if (!pivotMap[itemName]) pivotMap[itemName] = {};
        if (!pivotMap[itemName][deptName]) pivotMap[itemName][deptName] = 0;
        pivotMap[itemName][deptName] += Number(it.amount) || 0;
      });
    } else {
      const itemName = r.item || 'Sem Item';
      if (!pivotMap[itemName]) pivotMap[itemName] = {};
      if (!pivotMap[itemName][deptName]) pivotMap[itemName][deptName] = 0;
      pivotMap[itemName][deptName] += Number(r.grossAmount) || 0;
    }
  });

  const sortedDepts = [...allDepts].sort();
  const pivotData = Object.entries(pivotMap)
    .map(([itemName, depts]) => {
      const row = { 'Item': itemName };
      let rowTotal = 0;
      sortedDepts.forEach((d) => {
        const val = depts[d] || 0;
        row[d] = fmtMoney(val);
        rowTotal += val;
      });
      row['TOTAL'] = fmtMoney(rowTotal);
      return { row, rowTotal };
    })
    .sort((a, b) => b.rowTotal - a.rowTotal)
    .map((r) => r.row);

  // Linha de totais por setor
  const totalRow = { 'Item': 'TOTAL GERAL' };
  let grandTotal = 0;
  sortedDepts.forEach((d) => {
    const deptTotal = Object.values(pivotMap).reduce((sum, depts) => sum + (depts[d] || 0), 0);
    totalRow[d] = fmtMoney(deptTotal);
    grandTotal += deptTotal;
  });
  totalRow['TOTAL'] = fmtMoney(grandTotal);
  pivotData.push(totalRow);

  const pivotSheet = XLSX.utils.json_to_sheet(pivotData);
  const pivotCols = [{ wch: 35 }];
  sortedDepts.forEach(() => pivotCols.push({ wch: 18 }));
  pivotCols.push({ wch: 18 });
  pivotSheet['!cols'] = pivotCols;
  XLSX.utils.book_append_sheet(workbook, pivotSheet, 'Item x Setor');

  // ──────────────────────────────────────────────
  // ABA 5: POR CENTRO DE CUSTO
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Por Centro de Custo...');
  const ccMap = {};

  requests.forEach((r) => {
    const cc = r.costCenter || 'Sem Centro de Custo';
    const dept = r.department?.name || 'Sem Setor';
    if (!ccMap[cc]) {
      ccMap[cc] = { dept, count: 0, total: 0, paid: 0 };
    }
    ccMap[cc].count++;
    ccMap[cc].total += Number(r.grossAmount) || 0;
    if (['PAID', 'CLOSED'].includes(r.status)) {
      ccMap[cc].paid += Number(r.grossAmount) || 0;
    }
  });

  const ccData = Object.entries(ccMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([cc, v]) => ({
      'Centro de Custo': cc,
      'Setor': v.dept,
      'Qtd Solicitações': v.count,
      'Valor Total (R$)': fmtMoney(v.total),
      'Valor Pago (R$)': fmtMoney(v.paid),
    }));

  const ccSheet = XLSX.utils.json_to_sheet(ccData);
  ccSheet['!cols'] = [
    { wch: 28 }, { wch: 22 }, { wch: 16 }, { wch: 18 }, { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(workbook, ccSheet, 'Por Centro de Custo');

  // ──────────────────────────────────────────────
  // ABA 6: POR FORNECEDOR
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Por Fornecedor...');
  const suppMap = {};

  requests.forEach((r) => {
    const supp = r.supplierName || '';
    if (!supp) return;
    if (!suppMap[supp]) {
      suppMap[supp] = { cnpj: r.supplierCnpj || '', count: 0, total: 0 };
    }
    suppMap[supp].count++;
    suppMap[supp].total += Number(r.grossAmount) || 0;
  });

  const suppData = Object.entries(suppMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([name, v]) => ({
      'Fornecedor': name,
      'CNPJ': v.cnpj,
      'Qtd Solicitações': v.count,
      'Valor Total (R$)': fmtMoney(v.total),
    }));

  const suppSheet = XLSX.utils.json_to_sheet(suppData);
  suppSheet['!cols'] = [
    { wch: 35 }, { wch: 20 }, { wch: 16 }, { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(workbook, suppSheet, 'Por Fornecedor');

  // ──────────────────────────────────────────────
  // ABA 7: POR STATUS
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Por Status...');
  const statMap = {};

  requests.forEach((r) => {
    const st = r.status;
    if (!statMap[st]) statMap[st] = { count: 0, total: 0 };
    statMap[st].count++;
    statMap[st].total += Number(r.grossAmount) || 0;
  });

  const statData = Object.entries(statMap)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([st, v]) => ({
      'Status': statusLabels[st] || st,
      'Qtd Solicitações': v.count,
      'Valor Total (R$)': fmtMoney(v.total),
    }));

  const statSheet = XLSX.utils.json_to_sheet(statData);
  statSheet['!cols'] = [{ wch: 25 }, { wch: 16 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(workbook, statSheet, 'Por Status');

  // ──────────────────────────────────────────────
  // ABA 8: RESUMO EXECUTIVO
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Resumo Executivo...');
  const totalReqs = requests.length;
  const totalGross = requests.reduce((s, r) => s + (Number(r.grossAmount) || 0), 0);
  const avgAmount = totalReqs > 0 ? totalGross / totalReqs : 0;
  const paidCount = requests.filter((r) => ['PAID', 'CLOSED'].includes(r.status)).length;
  const paidAmount = requests.filter((r) => ['PAID', 'CLOSED'].includes(r.status)).reduce((s, r) => s + (Number(r.grossAmount) || 0), 0);
  const pendingCount = requests.filter((r) => ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING', 'SCHEDULED'].includes(r.status)).length;
  const pendingAmount = requests.filter((r) => ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING', 'SCHEDULED'].includes(r.status)).reduce((s, r) => s + (Number(r.grossAmount) || 0), 0);
  const rejectedCount = requests.filter((r) => ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'].includes(r.status)).length;
  const rejectedAmount = requests.filter((r) => ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'].includes(r.status)).reduce((s, r) => s + (Number(r.grossAmount) || 0), 0);

  const uniqueDepts = new Set(requests.map((r) => r.department?.name).filter(Boolean));
  const uniqueItems = new Set();
  requests.forEach((r) => {
    if (r.items?.length > 0) r.items.forEach((it) => uniqueItems.add(it.item));
    else if (r.item) uniqueItems.add(r.item);
  });
  const uniqueSuppliers = new Set(requests.map((r) => r.supplierName).filter(Boolean));

  const now = new Date();
  const summaryRows = [
    { 'Métrica': 'RELATÓRIO JAPPAY - RESUMO EXECUTIVO', 'Valor': '' },
    { 'Métrica': `Gerado em: ${fmtDate(now)} às ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`, 'Valor': '' },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── VISÃO GERAL ──', 'Valor': '' },
    { 'Métrica': 'Total de Solicitações', 'Valor': totalReqs },
    { 'Métrica': 'Valor Total (R$)', 'Valor': fmtMoney(totalGross) },
    { 'Métrica': 'Valor Médio por Solicitação (R$)', 'Valor': fmtMoney(avgAmount) },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── PAGAMENTOS ──', 'Valor': '' },
    { 'Métrica': 'Solicitações Pagas/Fechadas', 'Valor': paidCount },
    { 'Métrica': 'Valor Pago (R$)', 'Valor': fmtMoney(paidAmount) },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── PENDÊNCIAS ──', 'Valor': '' },
    { 'Métrica': 'Solicitações Pendentes', 'Valor': pendingCount },
    { 'Métrica': 'Valor Pendente (R$)', 'Valor': fmtMoney(pendingAmount) },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── REJEITADAS/CANCELADAS ──', 'Valor': '' },
    { 'Métrica': 'Solicitações Rejeitadas/Canceladas', 'Valor': rejectedCount },
    { 'Métrica': 'Valor Rejeitado/Cancelado (R$)', 'Valor': fmtMoney(rejectedAmount) },
    { 'Métrica': '', 'Valor': '' },
    { 'Métrica': '── DIMENSÕES ──', 'Valor': '' },
    { 'Métrica': 'Total de Setores', 'Valor': uniqueDepts.size },
    { 'Métrica': 'Total de Itens Distintos', 'Valor': uniqueItems.size },
    { 'Métrica': 'Total de Fornecedores', 'Valor': uniqueSuppliers.size },
  ];

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 40 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumo Executivo');

  // ──────────────────────────────────────────────
  // ABA 9: DETALHAMENTO ITENS POR SOLICITAÇÃO
  // ──────────────────────────────────────────────
  console.log('Gerando aba: Itens Detalhados...');
  const detailRows = [];

  requests.forEach((r) => {
    if (r.items && r.items.length > 0) {
      r.items.forEach((it) => {
        detailRows.push({
          'ID Solicitação': r.id.slice(-8).toUpperCase(),
          'Data': fmtDate(r.createdAt),
          'Setor': r.department?.name || '',
          'Centro de Custo': r.costCenter || '',
          'Fornecedor': r.supplierName || '',
          'Status': statusLabels[r.status] || r.status,
          'Item': it.item || '',
          'Código Item': it.itemCode || '',
          'Categoria': it.itemCategory || '',
          'Valor Item (R$)': fmtMoney(it.amount),
        });
      });
    } else {
      detailRows.push({
        'ID Solicitação': r.id.slice(-8).toUpperCase(),
        'Data': fmtDate(r.createdAt),
        'Setor': r.department?.name || '',
        'Centro de Custo': r.costCenter || '',
        'Fornecedor': r.supplierName || '',
        'Status': statusLabels[r.status] || r.status,
        'Item': r.item || '',
        'Código Item': r.itemCode || '',
        'Categoria': r.itemCategory || '',
        'Valor Item (R$)': fmtMoney(r.grossAmount),
      });
    }
  });

  const detailSheet = XLSX.utils.json_to_sheet(detailRows);
  detailSheet['!cols'] = [
    { wch: 14 }, { wch: 13 }, { wch: 22 }, { wch: 22 }, { wch: 28 },
    { wch: 22 }, { wch: 30 }, { wch: 14 }, { wch: 20 }, { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(workbook, detailSheet, 'Itens Detalhados');

  // ──────────────────────────────────────────────
  // SALVAR ARQUIVO
  // ──────────────────────────────────────────────
  const dateStr = now.toISOString().split('T')[0];
  const filename = `Relatorio_JAPPAY_${dateStr}.xlsx`;
  const outputPath = path.join(__dirname, '..', '..', filename);

  XLSX.writeFile(workbook, outputPath);

  console.log('');
  console.log('═══════════════════════════════════════════');
  console.log(`✅ Relatório gerado com sucesso!`);
  console.log(`📁 Arquivo: ${outputPath}`);
  console.log(`📊 ${totalReqs} solicitações processadas`);
  console.log(`💰 Valor total: R$ ${totalGross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`📋 Abas: Listagem Completa, Por Item, Por Setor, Item x Setor, Por Centro de Custo, Por Fornecedor, Por Status, Resumo Executivo, Itens Detalhados`);
  console.log('═══════════════════════════════════════════');
}

main()
  .catch((e) => {
    console.error('Erro ao gerar relatório:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
