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
    request.supplierName || 'N/A',
    request.supplierCnpj || 'N/A',
    request.costCenter,
    request.description || '',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  // Adicionar BOM para Excel reconhecer UTF-8
  return '\uFEFF' + csvContent;
};

// Converter dados para Excel (formato CSV com extensão .xlsx não funciona, então usamos CSV)
// Para Excel real, seria necessário usar uma biblioteca como xlsx ou exceljs
export const exportToCSV = async (data: PaymentRequest[], filename: string = 'export') => {
  const csv = convertToCSV(data);
  downloadFile(csv, `${filename}.csv`, 'text/csv;charset=utf-8;');
};

export const exportToExcel = async (data: PaymentRequest[], filename: string = 'export') => {
  // Por enquanto, exportamos como CSV (Excel pode abrir CSV)
  // Para Excel real (.xlsx), seria necessário instalar: npm install xlsx
  // e usar a biblioteca para criar um arquivo Excel binário
  const csv = convertToCSV(data);
  downloadFile(csv, `${filename}.csv`, 'application/vnd.ms-excel');
};





