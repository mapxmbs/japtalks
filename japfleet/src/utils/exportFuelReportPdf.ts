import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FuelStats, FuelEntry } from '../types/vehicle';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(value);

const formatDateTime = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return dateStr;
  }
};

/**
 * Gera e faz download de um PDF com o relatório de abastecimento (estatísticas, consumo por veículo, despesas mensais e últimos abastecimentos).
 */
export async function exportFuelReportPdf(stats: FuelStats, entries: FuelEntry[]): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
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

    const fmtNum = (v: number | undefined | null) => v != null && Number(v) > 0 ? Number(v).toLocaleString('pt-BR') : '';
    const stationLabel = (e: FuelEntry) => e.gasStationName ?? e.stationName ?? '';

    const rows = entries.slice(0, 50).map((e) => {
      const plate = e.vehicle?.plate ?? '';
      const model = e.vehicle ? `${e.vehicle.brand} ${e.vehicle.model}` : '';
      return [
        formatDateTime(e.refuelDate),
        `${plate}\n${model}`,
        `${e.liters.toLocaleString('pt-BR')} L`,
        formatCurrency(e.amount),
        e.fuelType ?? '',
        e.odometerKm != null ? `${fmtNum(e.odometerKm)} km` : '',
        fmtNum(e.effectiveAverage) ? `${fmtNum(e.effectiveAverage)} km/L` : '',
        e.driverName && !e.driverName.toLowerCase().includes('sem motorista') ? e.driverName : '',
        stationLabel(e),
        e.gasStationAddress ?? '',
        e.source === 'veloe' ? 'Veloe' : 'Manual',
        e.veloeStatus === 'NEGADA' ? 'Negada' : e.veloeStatus ?? '',
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [['Data', 'Veículo', 'Litros', 'Valor', 'Comb.', 'KM', 'Consumo', 'Motorista', 'Posto', 'Endereço', 'Fonte', 'Status']],
      body: rows,
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: [34, 197, 94], fontSize: 7 },
      styles: { fontSize: 7, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 24 },
        2: { halign: 'right', cellWidth: 16 },
        3: { halign: 'right', cellWidth: 20 },
        4: { cellWidth: 16 },
        5: { halign: 'right', cellWidth: 20 },
        6: { halign: 'right', cellWidth: 18 },
        10: { cellWidth: 14 },
        11: { cellWidth: 16 },
      },
    });
  }

  const fileName = `relatorio-abastecimento-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
}
