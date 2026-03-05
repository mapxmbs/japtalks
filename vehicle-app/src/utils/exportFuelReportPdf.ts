import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FuelStats, FuelEntry } from '../types/vehicle';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(value);

const formatDate = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return dateStr;
  }
};

/**
 * Gera e faz download de um PDF com o relatório de abastecimento (estatísticas, consumo por veículo, despesas mensais e últimos abastecimentos).
 */
export async function exportFuelReportPdf(stats: FuelStats, entries: FuelEntry[]): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = margin;

  // Título
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Relatório de Abastecimento', margin, y);
  y += 10;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, margin, y);
  y += 12;

  // Resumo (KPIs)
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumo', margin, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Gasto total no mês: ${formatCurrency(stats.totalSpentMonth)}`, margin, y);
  y += 6;
  doc.text(`Volume no mês: ${stats.totalVolumeMonth.toLocaleString('pt-BR')} L`, margin, y);
  y += 6;
  doc.text(`Total de abastecimentos (geral): ${stats.count} — ${formatCurrency(stats.totalAmount)}`, margin, y);
  y += 12;

  // Consumo por veículo
  if (stats.vehicleRanking.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Consumo médio por veículo (km/L)', margin, y);
    y += 8;

    autoTable(doc, {
      startY: y,
      head: [['Veículo', 'Placa', 'km/L', 'Status']],
      body: stats.vehicleRanking.map((v) => {
        let status = 'Sem dados';
        let kmL = '—';
        if (v.kmPerLiter !== null) {
          kmL = v.kmPerLiter.toFixed(1);
          if (v.kmPerLiter >= 4) status = 'Eficiente';
          else if (v.kmPerLiter >= 3) status = 'Na média';
          else status = 'Abaixo da meta';
        }
        return [v.model, v.plate, kmL, status];
      }),
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: [34, 197, 94], fontSize: 9 },
      styles: { fontSize: 9 },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'center' } },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // Despesas mensais
  if (stats.monthlyChart.length > 0) {
    if (y > 240) {
      doc.addPage();
      y = margin;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Despesas por mês', margin, y);
    y += 8;

    autoTable(doc, {
      startY: y,
      head: [['Mês', 'Custo (R$)']],
      body: stats.monthlyChart.map((c) => [c.month, formatCurrency(c.amount)]),
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: [34, 197, 94], fontSize: 9 },
      styles: { fontSize: 9 },
      columnStyles: { 1: { halign: 'right' } },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // Últimos abastecimentos
  if (entries.length > 0) {
    if (y > 220) {
      doc.addPage();
      y = margin;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Últimos abastecimentos', margin, y);
    y += 8;

    const rows = entries.slice(0, 30).map((e) => {
      const vehicle = e.vehicle ? `${e.vehicle.plate} - ${e.vehicle.model}` : e.vehicleId;
      return [
        formatDate(e.refuelDate),
        vehicle,
        `${e.liters.toLocaleString('pt-BR')} L`,
        formatCurrency(e.amount),
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [['Data', 'Veículo', 'Litros', 'Valor']],
      body: rows,
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: [34, 197, 94], fontSize: 9 },
      styles: { fontSize: 8 },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
    });
  }

  const fileName = `relatorio-abastecimento-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
}
