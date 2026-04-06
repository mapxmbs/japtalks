import { PaymentRequest, PaymentRequestStatus, PaymentRequestType } from '../services/types';
import { formatCurrencyBRL } from './transformers';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable, { UserOptions } from 'jspdf-autotable';

// Tipos de relatórios
export type ReportType = 
  | 'listagem'
  | 'resumo'
  | 'por_status'
  | 'por_centro_custo'
  | 'por_fornecedor'
  | 'fluxo_caixa'
  | 'personalizado';

export interface ReportOptions {
  title?: string;
  includeSummary?: boolean;
  groupBy?: 'status' | 'costCenter' | 'supplier' | 'date';
  dateFormat?: string;
}

// Função auxiliar para download de arquivo
const downloadFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Exportar para Excel - Relatório Completo
export const exportToExcel = async (
  data: PaymentRequest[],
  reportType: ReportType = 'listagem', // Mantido para compatibilidade, mas não usado
  options: ReportOptions = {}
) => {
  const { title = 'Relatório de Solicitações' } = options;
  
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'JapHub';
  workbook.created = new Date();

  const addObjectSheet = (
    name: string,
    rows: Record<string, string | number>[],
    widths?: number[]
  ) => {
    const sheet = workbook.addWorksheet(name);
    if (rows.length === 0) return;
    const keys = Object.keys(rows[0]!);
    sheet.columns = keys.map((key, i) => ({
      header: key,
      key,
      width: widths?.[i] ?? 15,
    }));
    sheet.addRows(rows);
    const hr = sheet.getRow(1);
    hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hr.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2563EB' },
    };
    hr.alignment = { horizontal: 'center', vertical: 'middle' };
  };

  // Função auxiliar para formatar data sem problemas de timezone
  const formatDateWithoutTimezone = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A';
    try {
      // Extrair apenas a parte da data (YYYY-MM-DD) da string ISO
      const dateOnly = dateString.split('T')[0];
      if (!dateOnly || !/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return 'N/A';
      const [year, month, day] = dateOnly.split('-');
      return `${day}/${month}/${year}`;
    } catch {
      return 'N/A';
    }
  };

  // Aba 1: Listagem Completa (com data de vencimento e data de pagamento)
  // Solicitações com parcelas geram uma linha por parcela para detalhamento
  const listData: Record<string, string | number>[] = [];
  data.forEach((request) => {
    const hasInstallments = request.installments && request.installments.length > 1;
    if (hasInstallments) {
      const totalInstallments = request.installments!.length;
      request.installments!.forEach((inst) => {
        const installmentStatus = inst.paidAt
          ? `Paga (Parcela ${inst.installmentNumber}/${totalInstallments})`
          : `Pendente (Parcela ${inst.installmentNumber}/${totalInstallments})`;
        listData.push({
          'ID': request.id.slice(-8).toUpperCase(),
          'Solicitante': request.requester?.name || 'N/A',
          'Data de Criação': formatDateWithoutTimezone(request.createdAt),
          'Tipo': getRequestTypeLabel(request.requestType),
          'Status': installmentStatus,
          'Valor (R$)': inst.amount,
          'Data de Vencimento': formatDateWithoutTimezone(inst.dueDate),
          'Data de Pagamento': formatDateWithoutTimezone(inst.paidAt || null),
          'Fornecedor': request.supplierName || request.physicalPersonName || 'N/A',
          'CNPJ': request.supplierCnpj || request.cpf || 'N/A',
          'Centro de Custo': request.costCenter,
          'Método de Pagamento': request.paymentMethod || 'N/A',
          'Descrição': request.description || '',
        });
      });
    } else {
      listData.push({
        'ID': request.id.slice(-8).toUpperCase(),
        'Solicitante': request.requester?.name || 'N/A',
        'Data de Criação': formatDateWithoutTimezone(request.createdAt),
        'Tipo': getRequestTypeLabel(request.requestType),
        'Status': getStatusLabel(request.status),
        'Valor (R$)': request.grossAmount,
        'Data de Vencimento': formatDateWithoutTimezone(request.dueDate),
        'Data de Pagamento': formatDateWithoutTimezone(getPaymentDate(request)),
        'Fornecedor': request.supplierName || request.physicalPersonName || 'N/A',
        'CNPJ': request.supplierCnpj || request.cpf || 'N/A',
        'Centro de Custo': request.costCenter,
        'Método de Pagamento': request.paymentMethod || 'N/A',
        'Descrição': request.description || '',
      });
    }
  });
  
  addObjectSheet(
    'Listagem Completa',
    listData,
    [10, 20, 15, 12, 25, 15, 18, 18, 25, 18, 20, 18, 40]
  );
  
  // Aba 2: Resumo Executivo
  const summary = calculateSummary(data);
  const summaryData = [
    { 'Métrica': 'Total de Solicitações', 'Valor': summary.total },
    { 'Métrica': 'Valor Total (R$)', 'Valor': summary.totalAmount },
    { 'Métrica': 'Valor Médio (R$)', 'Valor': summary.averageAmount },
    { 'Métrica': 'Pendentes', 'Valor': summary.pending },
    { 'Métrica': 'Concluídas', 'Valor': summary.completed },
    { 'Métrica': 'Reprovadas', 'Valor': summary.rejected },
  ];
  addObjectSheet('Resumo Executivo', summaryData, [25, 15]);
  
  // Aba 3: Por Status
  const byStatus = groupByStatus(data);
  const statusData = Object.entries(byStatus).map(([status, items]) => ({
    'Status': getStatusLabel(status as PaymentRequestStatus),
    'Quantidade': items.length,
    'Valor Total (R$)': items.reduce((sum, r) => sum + r.grossAmount, 0),
  }));
  addObjectSheet('Por Status', statusData, [20, 12, 18]);
  
  // Aba 4: Por Centro de Custo
  const byCostCenter = groupByCostCenter(data);
  const costCenterData = Object.entries(byCostCenter)
    .map(([costCenter, items]) => ({
      'Centro de Custo': costCenter,
      'Quantidade': items.length,
      'Valor Total (R$)': items.reduce((sum, r) => sum + r.grossAmount, 0),
    }))
    .sort((a, b) => b['Valor Total (R$)'] - a['Valor Total (R$)']);
  addObjectSheet('Por Centro de Custo', costCenterData, [25, 12, 18]);
  
  // Aba 5: Por Fornecedor
  const bySupplier = groupBySupplier(data);
  const supplierData = Object.entries(bySupplier)
    .filter(([supplier]) => supplier && supplier !== 'N/A')
    .map(([supplier, items]) => ({
      'Fornecedor': supplier,
      'Quantidade': items.length,
      'Valor Total (R$)': items.reduce((sum, r) => sum + r.grossAmount, 0),
    }))
    .sort((a, b) => b['Valor Total (R$)'] - a['Valor Total (R$)']);
  addObjectSheet('Por Fornecedor', supplierData, [30, 12, 18]);
  
  // Aba 6: Fluxo de Caixa
  const cashFlow = calculateCashFlow(data);
  const cashFlowData = [
    { 'Período': 'Vencidas', 'Valor (R$)': cashFlow.overdue },
    { 'Período': 'Próximos 7 dias', 'Valor (R$)': cashFlow.next7Days },
    { 'Período': 'Próximos 30 dias', 'Valor (R$)': cashFlow.next30Days },
    { 'Período': 'Total', 'Valor (R$)': cashFlow.total },
  ];
  addObjectSheet('Fluxo de Caixa', cashFlowData, [20, 18]);

  const excelBuffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  
  const filename = `${title.replace(/\s+/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
  downloadFile(blob, filename);
};

// Exportar para PDF - Relatório Completo
export const exportToPDF = async (
  data: PaymentRequest[],
  reportType: ReportType = 'listagem', // Mantido para compatibilidade, mas não usado
  options: ReportOptions = {}
) => {
  const { title = 'Relatório de Solicitações' } = options;
  
  const doc = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPosition = 20;
  
  // Cabeçalho
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, yPosition);
  
  yPosition += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em: ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`, 14, yPosition);
  
  yPosition += 10;
  
  // Resumo Executivo
  if (data.length > 0) {
    const summary = calculateSummary(data);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Resumo Executivo', 14, yPosition);
    yPosition += 7;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const summaryText = [
      `Total de Solicitações: ${summary.total}`,
      `Valor Total: ${formatCurrencyBRL(summary.totalAmount)}`,
      `Valor Médio: ${formatCurrencyBRL(summary.averageAmount)}`,
      `Pendentes: ${summary.pending} | Concluídas: ${summary.completed} | Reprovadas: ${summary.rejected}`,
    ];
    
    summaryText.forEach((text) => {
      doc.text(text, 14, yPosition);
      yPosition += 6;
    });
    
    yPosition += 5;
  }
  
  // Função auxiliar para formatar data sem problemas de timezone
  const formatDateWithoutTimezone = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A';
    try {
      // Extrair apenas a parte da data (YYYY-MM-DD) da string ISO
      const dateOnly = dateString.split('T')[0];
      if (!dateOnly || !/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return 'N/A';
      const [year, month, day] = dateOnly.split('-');
      return `${day}/${month}/${year}`;
    } catch {
      return 'N/A';
    }
  };

  // Tabela principal - Listagem Completa (com data de vencimento e data de pagamento)
  // Solicitações com parcelas geram uma linha por parcela para detalhamento
  const tableData: string[][] = [];
  data.forEach((request) => {
    const hasInstallments = request.installments && request.installments.length > 1;
    if (hasInstallments) {
      const totalInstallments = request.installments!.length;
      request.installments!.forEach((inst) => {
        const installmentStatus = inst.paidAt
          ? `Paga (${inst.installmentNumber}/${totalInstallments})`
          : `Pend. (${inst.installmentNumber}/${totalInstallments})`;
        tableData.push([
          request.id.slice(-8).toUpperCase(),
          request.requester?.name || 'N/A',
          formatDateWithoutTimezone(request.createdAt),
          getRequestTypeLabel(request.requestType),
          installmentStatus,
          formatCurrencyBRL(inst.amount),
          formatDateWithoutTimezone(inst.dueDate),
          formatDateWithoutTimezone(inst.paidAt || null),
          (request.supplierName || request.physicalPersonName || 'N/A').substring(0, 25),
          request.costCenter,
        ]);
      });
    } else {
      tableData.push([
        request.id.slice(-8).toUpperCase(),
        request.requester?.name || 'N/A',
        formatDateWithoutTimezone(request.createdAt),
        getRequestTypeLabel(request.requestType),
        getStatusLabel(request.status),
        formatCurrencyBRL(request.grossAmount),
        formatDateWithoutTimezone(request.dueDate),
        formatDateWithoutTimezone(getPaymentDate(request)),
        (request.supplierName || request.physicalPersonName || 'N/A').substring(0, 25),
        request.costCenter,
      ]);
    }
  });
  
  autoTable(doc, {
    head: [['ID', 'Solicitante', 'Criação', 'Tipo', 'Status', 'Valor', 'Vencimento', 'Pagamento', 'Fornecedor', 'Centro de Custo']],
    body: tableData,
    startY: yPosition,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [32, 33, 33], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    margin: { left: 14, right: 14 },
    tableWidth: 'auto',
  });
  
  // Página 2: Por Status
  doc.addPage();
  yPosition = 20;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Distribuição por Status', 14, yPosition);
  yPosition += 10;
  
  const byStatus = groupByStatus(data);
  const statusData = Object.entries(byStatus).map(([status, items]) => [
    getStatusLabel(status as PaymentRequestStatus),
    items.length.toString(),
    formatCurrencyBRL(items.reduce((sum, r) => sum + r.grossAmount, 0)),
  ]);
  
  autoTable(doc, {
    head: [['Status', 'Quantidade', 'Valor Total']],
    body: statusData,
    startY: yPosition,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [32, 33, 33], textColor: 255 },
  });
  
  // Página 3: Por Centro de Custo
  doc.addPage();
  yPosition = 20;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Distribuição por Centro de Custo', 14, yPosition);
  yPosition += 10;
  
  const byCostCenter = groupByCostCenter(data);
  const costCenterData = Object.entries(byCostCenter)
    .map(([costCenter, items]) => {
      const total = items.reduce((sum, r) => sum + r.grossAmount, 0);
      return {
        costCenter,
        count: items.length,
        total,
        formatted: formatCurrencyBRL(total),
      };
    })
    .sort((a, b) => b.total - a.total)
    .map(({ costCenter, count, formatted }) => [costCenter, count.toString(), formatted]);
  
  autoTable(doc, {
    head: [['Centro de Custo', 'Quantidade', 'Valor Total']],
    body: costCenterData,
    startY: yPosition,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [32, 33, 33], textColor: 255 },
  });
  
  // Página 4: Por Fornecedor
  doc.addPage();
  yPosition = 20;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Distribuição por Fornecedor', 14, yPosition);
  yPosition += 10;
  
  const bySupplier = groupBySupplier(data);
  const supplierData = Object.entries(bySupplier)
    .filter(([supplier]) => supplier && supplier !== 'N/A')
    .map(([supplier, items]) => {
      const total = items.reduce((sum, r) => sum + r.grossAmount, 0);
      return {
        supplier: supplier.substring(0, 40),
        count: items.length,
        total,
        formatted: formatCurrencyBRL(total),
      };
    })
    .sort((a, b) => b.total - a.total)
    .map(({ supplier, count, formatted }) => [supplier, count.toString(), formatted]);
  
  autoTable(doc, {
    head: [['Fornecedor', 'Quantidade', 'Valor Total']],
    body: supplierData,
    startY: yPosition,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [32, 33, 33], textColor: 255 },
  });
  
  // Página 5: Fluxo de Caixa
  doc.addPage();
  yPosition = 20;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Fluxo de Caixa', 14, yPosition);
  yPosition += 10;
  
  const cashFlow = calculateCashFlow(data);
  const cashFlowData = [
    ['Vencidas', formatCurrencyBRL(cashFlow.overdue)],
    ['Próximos 7 dias', formatCurrencyBRL(cashFlow.next7Days)],
    ['Próximos 30 dias', formatCurrencyBRL(cashFlow.next30Days)],
    ['Total', formatCurrencyBRL(cashFlow.total)],
  ];
  
  autoTable(doc, {
    head: [['Período', 'Valor']],
    body: cashFlowData,
    startY: yPosition,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [32, 33, 33], textColor: 255 },
  });
  
  // Salvar PDF
  const filename = `${title.replace(/\s+/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  doc.save(filename);
};

// Funções auxiliares

function getPaymentDate(request: PaymentRequest): string | null {
  const paidSchedule = request.schedules?.find((s) => s.status === 'PAID');
  if (paidSchedule?.executedDate) return paidSchedule.executedDate;

  if (request.installments && request.installments.length > 0) {
    const paidDates = request.installments
      .filter((i) => i.paidAt)
      .map((i) => i.paidAt!)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    if (paidDates.length > 0) return paidDates[0];
  }

  if (['PAID', 'CLOSED'].includes(request.status)) return request.updatedAt;

  return null;
}

function getRequestTypeLabel(type: PaymentRequestType): string {
  const labels: Record<PaymentRequestType, string> = {
    INTERNAL: 'Interno',
    SUPPLIER: 'Fornecedor',
    BILLS: 'Contas',
  };
  return labels[type] || type;
}

function getStatusLabel(status: PaymentRequestStatus): string {
  const labels: Record<PaymentRequestStatus, string> = {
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
  return labels[status] || status;
}

function calculateSummary(data: PaymentRequest[]): {
  total: number;
  totalAmount: number;
  averageAmount: number;
  pending: number;
  completed: number;
  rejected: number;
} {
  const total = data.length;
  const totalAmount = data.reduce((sum, r) => sum + r.grossAmount, 0);
  const averageAmount = total > 0 ? totalAmount / total : 0;
  
  const pending = data.filter((r) =>
    ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED'].includes(r.status)
  ).length;
  
  const completed = data.filter((r) => ['PAID', 'CLOSED'].includes(r.status)).length;
  
  const rejected = data.filter((r) =>
    ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'].includes(r.status)
  ).length;
  
  return { total, totalAmount, averageAmount, pending, completed, rejected };
}

function groupByStatus(data: PaymentRequest[]): Record<string, PaymentRequest[]> {
  return data.reduce((acc, request) => {
    const status = request.status;
    if (!acc[status]) acc[status] = [];
    acc[status].push(request);
    return acc;
  }, {} as Record<string, PaymentRequest[]>);
}

function groupByCostCenter(data: PaymentRequest[]): Record<string, PaymentRequest[]> {
  return data.reduce((acc, request) => {
    const costCenter = request.costCenter || 'Sem Centro de Custo';
    if (!acc[costCenter]) acc[costCenter] = [];
    acc[costCenter].push(request);
    return acc;
  }, {} as Record<string, PaymentRequest[]>);
}

function groupBySupplier(data: PaymentRequest[]): Record<string, PaymentRequest[]> {
  return data.reduce((acc, request) => {
    const supplier = request.supplierName || request.physicalPersonName || 'N/A';
    if (!acc[supplier]) acc[supplier] = [];
    acc[supplier].push(request);
    return acc;
  }, {} as Record<string, PaymentRequest[]>);
}

function calculateCashFlow(data: PaymentRequest[]): {
  overdue: number;
  next7Days: number;
  next30Days: number;
  total: number;
} {
  const now = new Date();
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const next30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  let overdue = 0;
  let next7 = 0;
  let next30 = 0;
  
  data.forEach((request) => {
    const dueDate = new Date(request.dueDate);
    const amount = request.grossAmount;
    
    if (dueDate < now) {
      overdue += amount;
    } else if (dueDate <= next7Days) {
      next7 += amount;
    } else if (dueDate <= next30Days) {
      next30 += amount;
    }
  });
  
  return {
    overdue,
    next7Days: next7,
    next30Days: next30,
    total: overdue + next7 + next30,
  };
}
