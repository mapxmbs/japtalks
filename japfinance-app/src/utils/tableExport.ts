import ExcelJS from 'exceljs';
import { PaymentRequest } from '../services/types';
import { formatCurrencyBRL } from './transformers';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Função auxiliar para criar e baixar arquivo
const downloadFile = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Converter dados para CSV
const convertToCSV = (data: PaymentRequest[]): string => {
  const headers = [
    'ID',
    'Solicitante',
    'Data de Criação',
    'Tipo',
    'Status',
    'Valor',
    'Vencimento',
    'Fornecedor',
    'CNPJ',
    'Centro de Custo',
    'Descrição',
  ];

  const rows = data.map((request) => [
    request.id.slice(-8).toUpperCase(),
    request.requester?.name || 'N/A',
    format(new Date(request.createdAt), 'dd/MM/yyyy', { locale: ptBR }),
    request.requestType,
    request.status,
    request.grossAmount.toString(),
    format(new Date(request.dueDate), 'dd/MM/yyyy', { locale: ptBR }),
    request.supplierName || request.physicalPersonName || 'N/A',
    request.supplierCnpj || request.cpf || 'N/A',
    request.costCenter,
    request.description || '',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  return '\uFEFF' + csvContent;
};

export const exportToCSV = async (data: PaymentRequest[], filename: string = 'export') => {
  const csv = convertToCSV(data);
  downloadFile(csv, `${filename}.csv`, 'text/csv;charset=utf-8;');
};

export const exportToExcel = async (data: PaymentRequest[], filename: string = 'export') => {
  const headers = [
    'ID',
    'Solicitante',
    'Data de Criação',
    'Tipo',
    'Status',
    'Valor (R$)',
    'Vencimento',
    'Fornecedor',
    'CNPJ',
    'Centro de Custo',
    'Descrição',
  ];

  const rowValues = data.map((request) => [
    request.id.slice(-8).toUpperCase(),
    request.requester?.name || 'N/A',
    format(new Date(request.createdAt), 'dd/MM/yyyy', { locale: ptBR }),
    request.requestType,
    request.status,
    formatCurrencyBRL(request.grossAmount),
    format(new Date(request.dueDate), 'dd/MM/yyyy', { locale: ptBR }),
    request.supplierName || request.physicalPersonName || 'N/A',
    request.supplierCnpj || request.cpf || 'N/A',
    request.costCenter,
    request.description || '',
  ]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'JapHub';
  const sheet = workbook.addWorksheet('Solicitações', {
    views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }],
  });
  sheet.addRow(headers);
  rowValues.forEach((r) => sheet.addRow(r));

  const hr = sheet.getRow(1);
  hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hr.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2563EB' },
  };
  hr.alignment = { horizontal: 'center', vertical: 'middle' };

  headers.forEach((h, i) => {
    const col = i + 1;
    const maxLen = Math.max(
      h.length,
      ...rowValues.map((row) => String(row[i] ?? '').length)
    );
    sheet.getColumn(col).width = Math.min(maxLen + 2, 50);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
