import type { ReportsSummary, FuelStats } from '../types/vehicle';

const SEP = ';';

const fmtBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(v);

const fmtNum = (v: number | null) =>
  v != null ? v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }) : '-';

function esc(v: string): string {
  const s = String(v);
  if (s.includes(SEP) || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function row(...cells: string[]): string {
  return cells.map(esc).join(SEP);
}

/**
 * Gera e faz download de um CSV com o relatório financeiro completo.
 */
export function exportReportsCsv(
  summary: ReportsSummary,
  fuelRanking: FuelStats['vehicleRanking'],
): void {
  const lines: string[] = [];
  const today = new Date().toLocaleString('pt-BR');
  const periodFrom = summary.period.from
    ? new Date(summary.period.from).toLocaleDateString('pt-BR')
    : '';
  const periodTo = summary.period.to
    ? new Date(summary.period.to).toLocaleDateString('pt-BR')
    : '';

  // ─── Header ──────────────────────────────────────────────────────────────
  lines.push('Relatório Financeiro - JapFleet');
  lines.push(`Gerado em ${today}`);
  lines.push(`Período: ${periodFrom} a ${periodTo}`);
  lines.push('');

  // ─── KPIs ─────────────────────────────────────────────────────────────────
  lines.push('INDICADORES');
  lines.push(row('Indicador', 'Valor'));
  lines.push(row('Gasto Total', fmtBRL(summary.totalCost)));
  lines.push(row('Custo Médio / km', fmtNum(summary.avgCostPerKm)));
  lines.push(row('Alertas Ativos', String(summary.activeAlertsCount)));
  lines.push(row('Alertas Críticos', String(summary.dangerAlertsCount)));
  lines.push(row('Manutenções no Período', String(summary.maintenanceCount)));
  lines.push('');

  // ─── Expense distribution ─────────────────────────────────────────────────
  lines.push('DISTRIBUIÇÃO DE DESPESAS');
  lines.push(row('Categoria', 'Valor (R$)', '% do Total'));
  const total = summary.totalCost;
  const pct = (v: number) => (total > 0 ? ((v / total) * 100).toFixed(1) + '%' : '-');
  lines.push(row('Combustível', fmtBRL(summary.expenseDistribution.fuel), pct(summary.expenseDistribution.fuel)));
  lines.push(row('Manutenção Corretiva', fmtBRL(summary.expenseDistribution.corrective), pct(summary.expenseDistribution.corrective)));
  lines.push(row('Manutenção Preventiva', fmtBRL(summary.expenseDistribution.preventive), pct(summary.expenseDistribution.preventive)));
  lines.push(row('Multas', fmtBRL(summary.expenseDistribution.fines ?? 0), pct(summary.expenseDistribution.fines ?? 0)));
  lines.push(row('Outros', fmtBRL(summary.expenseDistribution.other), pct(summary.expenseDistribution.other)));
  lines.push('');

  // ─── Monthly cost trend ───────────────────────────────────────────────────
  lines.push('TENDÊNCIA MENSAL DE CUSTOS');
  lines.push(row('Mês', 'Combustível (R$)', 'Manutenção (R$)', 'Total (R$)'));
  for (const pt of summary.monthlyCosts) {
    lines.push(row(pt.month, fmtBRL(pt.fuel), fmtBRL(pt.maintenance), fmtBRL(pt.total)));
  }
  lines.push('');

  // ─── Vehicle ranking ─────────────────────────────────────────────────────
  lines.push('VEÍCULOS MAIS CAROS (PERÍODO)');
  lines.push(
    row('Placa', 'Marca', 'Modelo', 'Ano', 'Custo Total (R$)', 'Combustível (R$)', 'Manutenção (R$)', 'Multas (R$)', 'Custo/km', 'Manutenções', 'Problema Principal'),
  );
  for (const v of summary.vehicleRanking) {
    lines.push(
      row(
        v.plate,
        v.brand,
        v.model,
        String(v.year),
        fmtBRL(v.totalCost),
        fmtBRL(v.fuelCost),
        fmtBRL(v.maintenanceCost),
        fmtBRL(v.finesCost ?? 0),
        fmtNum(v.avgCostPerKm),
        String(v.maintenanceCount),
        v.mainProblem,
      ),
    );
  }
  lines.push('');

  // ─── Fuel consumption ranking ─────────────────────────────────────────────
  if (fuelRanking.length > 0) {
    lines.push('RANKING DE CONSUMO (km/L)');
    lines.push(row('Placa', 'Modelo', 'km/L'));
    for (const v of fuelRanking) {
      lines.push(row(v.plate, v.model, v.kmPerLiter != null ? v.kmPerLiter.toFixed(2) : '-'));
    }
  }

  const csv = lines.join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `relatorio-financeiro-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
