import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ReportsSummary, FuelStats } from '../types/vehicle';

const PRIMARY_COLOR: [number, number, number] = [29, 133, 237];

const fmtBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(v);

const fmtNum = (v: number | null) =>
  v != null
    ? `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`
    : '-';

/**
 * Gera e faz download de um PDF com o relatório financeiro completo da frota.
 */
export async function exportReportsPdf(
  summary: ReportsSummary,
  fuelRanking: FuelStats['vehicleRanking'],
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = margin;

  const periodFrom = summary.period.from
    ? new Date(summary.period.from).toLocaleDateString('pt-BR')
    : '';
  const periodTo = summary.period.to
    ? new Date(summary.period.to).toLocaleDateString('pt-BR')
    : '';

  // ─── Title ────────────────────────────────────────────────────────────────
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.text('Relatório Financeiro · JapFleet', margin, y);
  y += 8;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Gerado em ${new Date().toLocaleString('pt-BR')}  ·  Período: ${periodFrom} a ${periodTo}`,
    margin,
    y,
  );
  y += 12;

  // ─── KPI summary table ────────────────────────────────────────────────────
  doc.setTextColor(17, 24, 39);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Indicadores do Período', margin, y);
  y += 6;

  const total = summary.totalCost;
  const pct = (v: number) => (total > 0 ? `${((v / total) * 100).toFixed(1)}%` : '-');

  autoTable(doc, {
    startY: y,
    head: [['Indicador', 'Valor']],
    body: [
      ['Gasto Total', fmtBRL(summary.totalCost)],
      ['Custo Médio / km', fmtNum(summary.avgCostPerKm)],
      ['Alertas Ativos', String(summary.activeAlertsCount)],
      ['Alertas Críticos', String(summary.dangerAlertsCount)],
      ['Manutenções no Período', String(summary.maintenanceCount)],
    ],
    margin: { left: margin, right: margin },
    theme: 'striped',
    headStyles: { fillColor: PRIMARY_COLOR, fontSize: 9, fontStyle: 'bold' },
    styles: { fontSize: 9 },
    columnStyles: { 1: { halign: 'right' } },
  });
  y = (doc as any).lastAutoTable.finalY + 10;

  // ─── Expense distribution ─────────────────────────────────────────────────
  if (y > 220) { doc.addPage(); y = margin; }

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 24, 39);
  doc.text('Distribuição de Despesas', margin, y);
  y += 6;

  autoTable(doc, {
    startY: y,
    head: [['Categoria', 'Valor (R$)', '% do Total']],
    body: [
      ['Combustível', fmtBRL(summary.expenseDistribution.fuel), pct(summary.expenseDistribution.fuel)],
      ['Manutenção Corretiva', fmtBRL(summary.expenseDistribution.corrective), pct(summary.expenseDistribution.corrective)],
      ['Manutenção Preventiva', fmtBRL(summary.expenseDistribution.preventive), pct(summary.expenseDistribution.preventive)],
      ['Multas', fmtBRL(summary.expenseDistribution.fines ?? 0), pct(summary.expenseDistribution.fines ?? 0)],
      ['Outros', fmtBRL(summary.expenseDistribution.other), pct(summary.expenseDistribution.other)],
    ],
    margin: { left: margin, right: margin },
    theme: 'striped',
    headStyles: { fillColor: PRIMARY_COLOR, fontSize: 9, fontStyle: 'bold' },
    styles: { fontSize: 9 },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
  });
  y = (doc as any).lastAutoTable.finalY + 10;

  // ─── Monthly cost trend ───────────────────────────────────────────────────
  if (summary.monthlyCosts.length > 0) {
    if (y > 220) { doc.addPage(); y = margin; }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 24, 39);
    doc.text('Tendência Mensal de Custos', margin, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['Mês', 'Combustível', 'Manutenção', 'Total']],
      body: summary.monthlyCosts.map(pt => [
        pt.month,
        fmtBRL(pt.fuel),
        fmtBRL(pt.maintenance),
        fmtBRL(pt.total),
      ]),
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: PRIMARY_COLOR, fontSize: 9, fontStyle: 'bold' },
      styles: { fontSize: 9 },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right', fontStyle: 'bold' },
      },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ─── Top costly vehicles ──────────────────────────────────────────────────
  if (summary.vehicleRanking.length > 0) {
    if (y > 200) { doc.addPage(); y = margin; }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 24, 39);
    doc.text('Veículos Mais Caros (Período)', margin, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['Placa', 'Modelo', 'Ano', 'Custo Total', 'Combustível', 'Manutenção', 'Multas', 'R$/km', 'Manutenções', 'Problema']],
      body: summary.vehicleRanking.map(v => [
        v.plate,
        `${v.brand} ${v.model}`,
        String(v.year),
        fmtBRL(v.totalCost),
        fmtBRL(v.fuelCost),
        fmtBRL(v.maintenanceCost),
        fmtBRL(v.finesCost ?? 0),
        fmtNum(v.avgCostPerKm),
        String(v.maintenanceCount),
        v.mainProblem,
      ]),
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: PRIMARY_COLOR, fontSize: 8, fontStyle: 'bold' },
      styles: { fontSize: 8 },
      columnStyles: {
        3: { halign: 'right', fontStyle: 'bold' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right' },
        7: { halign: 'center' },
      },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ─── Fuel consumption ranking ─────────────────────────────────────────────
  if (fuelRanking.length > 0) {
    if (y > 220) { doc.addPage(); y = margin; }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 24, 39);
    doc.text('Ranking de Consumo (km/L)', margin, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['Placa', 'Modelo', 'km/L', 'Status']],
      body: fuelRanking.map(v => {
        const kmPerLiter = v.kmPerLiter ?? 0;
        let status = 'Abaixo da meta';
        if (kmPerLiter >= 4) status = 'Eficiente';
        else if (kmPerLiter >= 3) status = 'Na média';
        return [v.plate, v.model, v.kmPerLiter != null ? kmPerLiter.toFixed(2) : '-', status];
      }),
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: PRIMARY_COLOR, fontSize: 9, fontStyle: 'bold' },
      styles: { fontSize: 9 },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'center' } },
    });
  }

  doc.save(`relatorio-financeiro-${new Date().toISOString().slice(0, 10)}.pdf`);
}
