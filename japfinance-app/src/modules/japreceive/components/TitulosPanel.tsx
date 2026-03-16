import { useState, useEffect, useCallback } from 'react';
import { FileText, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { JapReceiveTituloListItem } from '../../../services/japreceive/types';

const PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'PAGO', label: 'Pago' },
  { value: 'ESTORNADO', label: 'Estornado' },
];

const SITUACAO_OPTIONS = [
  { value: '', label: 'Todas as Situações' },
  { value: 'NORMAL', label: 'NORMAL' },
  { value: 'SPC', label: 'SPC' },
  { value: 'CARTÃO', label: 'CARTÃO' },
  { value: 'CONVEN', label: 'CONVEN' },
  { value: 'FUNC', label: 'FUNC' },
  { value: 'ORGPUB', label: 'ORGPUB' },
  { value: 'PROTES', label: 'PROTES' },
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
  const [situacaoCobranca, setSituacaoCobranca] = useState('');
  const [clienteNome, setClienteNome] = useState('');

  const fetchTitulos = useCallback(async () => {
    setLoading(true);
    try {
      const params: Parameters<typeof japreceiveApi.getTitulos>[0] = {
        page,
        pageSize: PAGE_SIZE,
      };
      if (status) params.status = status;
      if (situacaoCobranca) params.situacaoCobranca = situacaoCobranca;
      if (clienteNome.trim()) params.clienteNome = clienteNome.trim();
      const { items: list, total: t } = await japreceiveApi.getTitulos(params);
      setItems(list);
      setTotal(t);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, status, situacaoCobranca, clienteNome]);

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
    setSituacaoCobranca('');
    setClienteNome('');
    setPage(1);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="px-10 py-8 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-[24px] font-semibold text-black flex items-center gap-2">
          <FileText className="w-6 h-6 text-[#827F7F]" />
          Títulos
        </h1>
      </div>

      <div className="bg-white rounded-[20px] border border-[#F0EFEE] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#F0EFEE] bg-[#F0EFEE]">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-[#827F7F]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-11 rounded-[12px] border border-[#F0EFEE] bg-white px-3 py-2 text-[14px] text-black focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-[#827F7F]">Sit. de cobrança</label>
              <select
                value={situacaoCobranca}
                onChange={(e) => setSituacaoCobranca(e.target.value)}
                className="h-11 rounded-[12px] border border-[#F0EFEE] bg-white px-3 py-2 text-[14px] text-black focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              >
                {SITUACAO_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-[#827F7F]">Nome do cliente</label>
              <input
                type="text"
                value={clienteNome}
                onChange={(e) => setClienteNome(e.target.value)}
                placeholder="Digite o nome"
                className="w-48 h-11 rounded-[12px] border border-[#F0EFEE] bg-white px-3 py-2 text-[14px] text-black focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyFilters}
              className="inline-flex items-center gap-2 h-11 rounded-[12px] bg-black px-4 py-2 text-[14px] font-medium text-white hover:bg-[#3E3F40]"
            >
              <Filter className="w-4 h-4" />
              Filtrar
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center h-11 rounded-[12px] border border-[#F0EFEE] px-4 py-2 text-[14px] font-medium text-[#827F7F] hover:bg-[#F0EFEE]"
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-[#827F7F]">Carregando títulos...</div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center text-[#827F7F]">Nenhum título encontrado.</div>
          ) : (
            <table className="w-full text-left text-[14px]">
              <thead className="bg-[#F0EFEE] border-b border-[#F0EFEE]">
                <tr>
                  <th className="px-4 py-3 font-semibold text-[#827F7F]">Cliente</th>
                  <th className="px-4 py-3 font-semibold text-[#827F7F]">Documento</th>
                  <th className="px-4 py-3 font-semibold text-[#827F7F]">Vencimento</th>
                  <th className="px-4 py-3 font-semibold text-[#827F7F]">Valor</th>
                  <th className="px-4 py-3 font-semibold text-[#827F7F]">Saldo</th>
                  <th className="px-4 py-3 font-semibold text-[#827F7F]">Status</th>
                  <th className="px-4 py-3 font-semibold text-[#827F7F]">Sit. cobrança</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEE]">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F0EFEE]">
                    <td className="px-4 py-3 text-black font-medium">
                      {t.cliente?.nome ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-[#827F7F]">
                      {t.numeroDocumento ?? t.externalId ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-[#827F7F]">{formatDate(t.vencimento)}</td>
                    <td className="px-4 py-3 text-black font-medium">{formatCurrency(t.valor)}</td>
                    <td className="px-4 py-3 text-black">{formatCurrency(t.saldo)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-medium ${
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
                    <td className="px-4 py-3 text-[#827F7F]">
                      {t.situacaoCobranca ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!loading && total > 0 && (
          <div className="p-4 border-t border-[#F0EFEE] bg-[#F0EFEE]">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-[14px] text-[#827F7F]">
                Mostrando <span className="font-medium text-black">{start}-{end}</span> de{' '}
                <span className="font-medium text-black">{total}</span> títulos
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 h-11 rounded-[12px] border border-[#F0EFEE] bg-white px-3 py-2 text-[14px] font-medium text-[#827F7F] hover:bg-[#F0EFEE] disabled:opacity-50 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Anterior
                </button>
                <span className="text-[14px] text-[#827F7F] px-2">
                  Página {page} de {totalPages || 1}
                </span>
                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 h-11 rounded-[12px] border border-[#F0EFEE] bg-white px-3 py-2 text-[14px] font-medium text-[#827F7F] hover:bg-[#F0EFEE] disabled:opacity-50 disabled:pointer-events-none"
                >
                  Próxima
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
