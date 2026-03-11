import { useState, useEffect, useCallback } from 'react';
import { FileText, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { JapReceiveTituloListItem } from '../../../services/japreceive/types';

const PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'PAGO', label: 'Pago' },
  { value: 'CANCELADO', label: 'Cancelado' },
  { value: 'RENEGOCIADO', label: 'Renegociado' },
  { value: 'PARCIAL', label: 'Parcial' },
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDate(value: string): string {
  try {
    return new Date(value).toLocaleDateString('pt-BR');
  } catch {
    return value;
  }
}

export function TitulosPanel() {
  const [items, setItems] = useState<JapReceiveTituloListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [diasMin, setDiasMin] = useState<string>('');
  const [diasMax, setDiasMax] = useState<string>('');

  const fetchTitulos = useCallback(async () => {
    setLoading(true);
    try {
      const params: Parameters<typeof japreceiveApi.getTitulos>[0] = {
        page,
        pageSize: PAGE_SIZE,
      };
      if (status) params.status = status;
      const dMin = diasMin !== '' ? Number(diasMin) : undefined;
      const dMax = diasMax !== '' ? Number(diasMax) : undefined;
      if (dMin != null && !Number.isNaN(dMin)) params.diasMin = dMin;
      if (dMax != null && !Number.isNaN(dMax)) params.diasMax = dMax;
      const { items: list, total: t } = await japreceiveApi.getTitulos(params);
      setItems(list);
      setTotal(t);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, status, diasMin, diasMax]);

  useEffect(() => {
    fetchTitulos();
  }, [fetchTitulos]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleApplyFilters = () => {
    setPage(1);
    fetchTitulos();
  };

  const handleClearFilters = () => {
    setStatus('');
    setDiasMin('');
    setDiasMax('');
    setPage(1);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-semibold text-[#111827] flex items-center gap-2">
          <FileText className="size-7 text-[#374151]" />
          Títulos
        </h1>
      </div>

      <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] bg-[#F9FAFB]">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#6B7280]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#6B7280]">Dias atraso (mín)</label>
              <input
                type="number"
                min={0}
                value={diasMin}
                onChange={(e) => setDiasMin(e.target.value)}
                placeholder="—"
                className="w-24 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#6B7280]">Dias atraso (máx)</label>
              <input
                type="number"
                min={0}
                value={diasMax}
                onChange={(e) => setDiasMax(e.target.value)}
                placeholder="—"
                className="w-24 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyFilters}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#374151]"
            >
              <Filter className="size-4" />
              Filtrar
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center rounded-lg border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#6B7280] hover:bg-[#F3F4F6]"
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-[#6B7280]">Carregando títulos...</div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center text-[#6B7280]">Nenhum título encontrado.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-4 py-3 font-semibold text-[#374151]">Cliente</th>
                  <th className="px-4 py-3 font-semibold text-[#374151]">Documento</th>
                  <th className="px-4 py-3 font-semibold text-[#374151]">Vencimento</th>
                  <th className="px-4 py-3 font-semibold text-[#374151]">Valor</th>
                  <th className="px-4 py-3 font-semibold text-[#374151]">Saldo</th>
                  <th className="px-4 py-3 font-semibold text-[#374151]">Status</th>
                  <th className="px-4 py-3 font-semibold text-[#374151]">Dias atraso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3 text-[#111827] font-medium">
                      {t.cliente?.nome ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-[#6B7280]">
                      {t.numeroDocumento ?? t.externalId ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-[#6B7280]">{formatDate(t.vencimento)}</td>
                    <td className="px-4 py-3 text-[#111827] font-medium">{formatCurrency(t.valor)}</td>
                    <td className="px-4 py-3 text-[#111827]">{formatCurrency(t.saldo)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          t.status === 'PAGO'
                            ? 'bg-green-100 text-green-800'
                            : t.status === 'ABERTO'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#6B7280]">
                      {t.diasAtraso != null ? String(t.diasAtraso) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!loading && total > 0 && (
          <div className="p-4 border-t border-[#E5E7EB] bg-[#F9FAFB]">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-sm text-[#6B7280]">
                Mostrando <span className="font-medium text-[#111827]">{start}-{end}</span> de{' '}
                <span className="font-medium text-[#111827]">{total}</span> títulos
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F3F4F6] disabled:opacity-50 disabled:pointer-events-none"
                >
                  <ChevronLeft className="size-4" />
                  Anterior
                </button>
                <span className="text-sm text-[#6B7280] px-2">
                  Página {page} de {totalPages || 1}
                </span>
                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F3F4F6] disabled:opacity-50 disabled:pointer-events-none"
                >
                  Próxima
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
