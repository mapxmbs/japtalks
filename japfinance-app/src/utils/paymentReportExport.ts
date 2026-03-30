import { exportData } from '../../../shared/utils/exportUtils';
import { formatCurrencyBRL, formatDateLocal } from './transformers';
import { PaymentRequest } from '../services/types';

interface PaymentReportRow {
  id: string;
  date?: string;
  description: string;
  amount: number;
}

interface PaymentReportData {
  rows: PaymentReportRow[];
  isSingleDay: boolean;
  startDate?: string;
  endDate?: string;
}

/**
 * Processa os pagamentos e gera dados do relatório
 */
export const generatePaymentReportData = (
  requests: PaymentRequest[],
  paidStart: string,
  paidEnd: string
): PaymentReportData => {
  const rows: PaymentReportRow[] = [];
  
  // Determinar se é um único dia ou período
  const isSingleDay = paidStart === paidEnd || (!paidEnd && !!paidStart);
  
  // Converter datas para comparação
  const startDateObj = paidStart ? new Date(paidStart + 'T00:00:00') : null;
  const endDateObj = paidEnd ? new Date(paidEnd + 'T23:59:59') : null;
  
  // Se não há filtro de data, usar data atual
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(today);
  todayEnd.setHours(23, 59, 59, 999);
  
  const filterStart = startDateObj || today;
  const filterEnd = endDateObj || todayEnd;

  requests.forEach((request) => {
    // Formatar descrição: Fornecedor - Descrição
    const supplierName = request.supplierName || 'N/A';
    const description = request.description || request.expenseType || 'Sem descrição';
    const paymentDescription = `${supplierName} - ${description}`;

    // Verificar se tem parcelas
    if (request.installments && request.installments.length > 0) {
      // Processar parcelas pagas
      request.installments.forEach((installment) => {
        if (installment.paidAt) {
          const paidDate = new Date(installment.paidAt);
          
          // Verificar se a data de pagamento está no período
          if (paidDate >= filterStart && paidDate <= filterEnd) {
            rows.push({
              id: `${request.id}-${installment.id || installment.installmentNumber}`,
              date: isSingleDay ? undefined : formatDateLocal(installment.paidAt),
              description: paymentDescription,
              amount: Number(installment.amount),
            });
          }
        }
      });
    } else {
      // Pagamento único - verificar schedules pagos
      if (request.schedules && request.schedules.length > 0) {
        request.schedules.forEach((schedule) => {
          if (schedule.status === 'PAID' && schedule.executedDate) {
            const executedDate = new Date(schedule.executedDate);
            
            // Verificar se a data de execução está no período
            if (executedDate >= filterStart && executedDate <= filterEnd) {
              rows.push({
                id: `${request.id}-${schedule.id}`,
                date: isSingleDay ? undefined : formatDateLocal(schedule.executedDate),
                description: paymentDescription,
                amount: Number(request.amount || request.grossAmount),
              });
            }
          }
        });
      } else if (request.status === 'PAID' || request.status === 'CLOSED') {
        // Se não tem schedule mas está pago, usar data de atualização como fallback
        const updatedDate = new Date(request.updatedAt);
        
        if (updatedDate >= filterStart && updatedDate <= filterEnd) {
          rows.push({
            id: request.id,
            date: isSingleDay ? undefined : formatDateLocal(request.updatedAt),
            description: paymentDescription,
            amount: Number(request.amount || request.grossAmount),
          });
        }
      }
    }
  });

  return {
    rows,
    isSingleDay,
    startDate: paidStart,
    endDate: paidEnd,
  };
};

/**
 * Exporta relatório de pagamentos realizados
 */
export const exportPaymentReport = async (
  reportData: PaymentReportData,
  format: 'excel' | 'pdf' | 'csv'
): Promise<void> => {
  if (reportData.rows.length === 0) {
    throw new Error('Não há pagamentos no período selecionado para exportar');
  }

  // Definir colunas baseado no tipo de relatório
  const columns = reportData.isSingleDay
    ? [
        {
          id: 'description',
          label: 'O que foi pago',
          key: 'description',
          type: 'string',
          visible: true,
        },
        {
          id: 'amount',
          label: 'Valor',
          key: 'amount',
          type: 'string',
          visible: true,
        },
      ]
    : [
        {
          id: 'date',
          label: 'Data',
          key: 'date',
          type: 'string',
          visible: true,
        },
        {
          id: 'description',
          label: 'O que foi pago',
          key: 'description',
          type: 'string',
          visible: true,
        },
        {
          id: 'amount',
          label: 'Valor',
          key: 'amount',
          type: 'string',
          visible: true,
        },
      ];

  // Formatar dados para exportação
  // O exportUtils espera que os dados tenham as chaves correspondentes às colunas
  const formattedData = reportData.rows.map((row) => {
    const formatted: any = {
      id: row.id,
    };
    
    // Adicionar campos baseado nas colunas
    if (!reportData.isSingleDay && row.date) {
      formatted.date = row.date;
    }
    
    formatted.description = row.description;
    formatted.amount = row.amount; // Manter como número para formatação automática
    
    return formatted;
  });

  // Gerar nome do arquivo
  let filename = 'pagamentos_realizados';
  if (reportData.isSingleDay && reportData.startDate) {
    const dateStr = reportData.startDate.replace(/-/g, '');
    filename = `${filename}_${dateStr}`;
  } else if (reportData.startDate && reportData.endDate) {
    const startStr = reportData.startDate.replace(/-/g, '');
    const endStr = reportData.endDate.replace(/-/g, '');
    filename = `${filename}_${startStr}_a_${endStr}`;
  } else if (reportData.startDate) {
    const dateStr = reportData.startDate.replace(/-/g, '');
    filename = `${filename}_${dateStr}`;
  }

  // Título para PDF
  const title = reportData.isSingleDay
    ? `Relatório de Pagamentos Realizados - ${formatDateLocal(reportData.startDate || new Date().toISOString())}`
    : `Relatório de Pagamentos Realizados - ${formatDateLocal(reportData.startDate || '')} a ${formatDateLocal(reportData.endDate || '')}`;

  await exportData(formattedData, columns, format, filename, title);
};

