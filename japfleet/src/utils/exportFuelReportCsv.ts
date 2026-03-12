import type { FuelStats, FuelEntry } from '../types/vehicle';

const SEP = ';';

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

function escapeCsvCell(value: string): string {
  const s = String(value);
  if (s.includes(SEP) || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function stationLabel(entry: FuelEntry): string {
  return entry.gasStationName ?? entry.stationName ?? '';
}

/**
 * Gera e faz download de um CSV com o relatório de abastecimento (resumo + tabela de abastecimentos).
 */
export function exportFuelReportCsv(stats: FuelStats, entries: FuelEntry[]): void {
  const lines: string[] = [];

  // Resumo
  lines.push('Relatório de Abastecimento');
  lines.push(`Gerado em ${new Date().toLocaleString('pt-BR')}`);
  lines.push('');
  lines.push(escapeCsvCell('Gasto total no mês') + SEP + escapeCsvCell(formatCurrency(stats.totalSpentMonth)));
  lines.push(escapeCsvCell('Volume no mês (L)') + SEP + escapeCsvCell(stats.totalVolumeMonth.toLocaleString('pt-BR')));
  lines.push(escapeCsvCell('Total de abastecimentos') + SEP + escapeCsvCell(String(stats.count)));
  lines.push(escapeCsvCell('Valor total (geral)') + SEP + escapeCsvCell(formatCurrency(stats.totalAmount)));
  lines.push('');

  // Tabela de abastecimentos
  const headers = [
    'Data', 'Veículo', 'Placa', 'Litros', 'Valor (R$)', 'Combustível', 'Preço/L',
    'KM Atual', 'KM Percorrido', 'Consumo (km/L)', 'Custo/km',
    'Posto', 'Endereço Posto', 'Motorista', 'CPF Motorista',
    'Fonte', 'Status', 'Cadastrado por',
  ];
  lines.push(headers.map(escapeCsvCell).join(SEP));

  for (const e of entries) {
    const vehicle = e.vehicle ? `${e.vehicle.brand ?? ''} ${e.vehicle.model ?? ''}`.trim() || '-' : '-';
    const plate = e.vehicle?.plate ?? '-';
    const cadastradoPor = e.createdByUser?.name ?? '';
    const fmtNum = (v: number | undefined | null) => v != null ? Number(v).toLocaleString('pt-BR') : '';
    const row = [
      formatDateTime(e.refuelDate),
      vehicle,
      plate,
      e.liters.toLocaleString('pt-BR'),
      formatCurrency(e.amount),
      e.fuelType ?? '',
      e.pricePerLiter != null ? formatCurrency(e.pricePerLiter) : '',
      e.odometerKm != null ? String(e.odometerKm) : '',
      fmtNum(e.kmTraveled),
      fmtNum(e.effectiveAverage),
      e.costPerKm != null ? formatCurrency(e.costPerKm) : '',
      stationLabel(e),
      e.gasStationAddress ?? '',
      e.driverName ?? '',
      e.driverDocument ? e.driverDocument.replace(/^.{3}\.?.{3}\.?/, '***.***.') : '',
      e.source === 'veloe' ? 'Veloe' : 'Manual',
      e.veloeStatus ?? '',
      cadastradoPor,
    ];
    lines.push(row.map(escapeCsvCell).join(SEP));
  }

  const csv = lines.join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `relatorio-abastecimento-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
