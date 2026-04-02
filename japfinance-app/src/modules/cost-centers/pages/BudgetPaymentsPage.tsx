import { useCallback, useEffect, useState, useMemo } from 'react';
import { CreditCard, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetPaymentItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

type StatusFilterKey = 'ALL' | 'PAID' | 'SUBMITTED' | 'COMPLIANCE_PENDING' | 'AWAITING_SCHEDULING' | 'SCHEDULED' | 'CANCELED' | 'REJECTED';

const STATUS_TABS: Array<{ id: StatusFilterKey; label: string }> = [
  { id: 'ALL', label: 'Todos' },
  { id: 'PAID', label: 'Pago' },
  { id: 'SUBMITTED', label: 'Enviado' },
  { id: 'COMPLIANCE_PENDING', label: 'Compliance' },
  { id: 'AWAITING_SCHEDULING', label: 'Agendamento' },
  { id: 'SCHEDULED', label: 'Agendado' },
  { id: 'CANCELED', label: 'Cancelado' },
  { id: 'REJECTED', label: 'Rejeitado' },
];

const STATUS_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  PAID: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Pago' },
  CLOSED: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Fechado' },
  SUBMITTED: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Enviado' },
  COMPLIANCE_PENDING: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Compliance' },
  AWAITING_SCHEDULING: { bg: 'bg-purple-50', text: 'text-purple-700', label: 'Agendamento' },
  SCHEDULED: { bg: 'bg-indigo-50', text: 'text-indigo-700', label: 'Agendado' },
  CANCELED: { bg: 'bg-red-50', text: 'text-red-700', label: 'Cancelado' },
  REJECTED: { bg: 'bg-red-50', text: 'text-red-700', label: 'Rejeitado' },
  DRAFT: { bg: 'bg-zinc-100', text: 'text-zinc-600', label: 'Rascunho' },
};

const getStatusBadge = (status: string) => STATUS_BADGE[status] ?? { bg: 'bg-zinc-100', text: 'text-zinc-600', label: status };

type SortKey = 'data' | 'fornecedor' | 'item' | 'categoria' | 'costCenterCode' | 'valor' | 'status' | 'tipo' | 'numeroDocumento';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 50;

export const BudgetPaymentsPage = () => {
  const [payments, setPayments] = useState<BudgetPaymentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('ALL');
  const [year, setYear] = useState(new Date().getFullYear());
  const [costCenterFilter, setCostCenterFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('data');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const fetchPayments = useCallback(async () => {
    try {
      setIsLoading(true);
      const statusParam = statusFilter !== 'ALL' ? [statusFilter] : undefined;
      const res = await japBudgetApi.getPayments({ page, limit: PAGE_SIZE, year, status: statusParam });
      setPayments(res.data ?? []);
      setTotal(res.pagination?.total ?? 0);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar os pagamentos.');
      setPayments([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, year, page]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => { setPage(1); }, [statusFilter, year, searchTerm, costCenterFilter]);

  const costCenters = useMemo(() => {
    const set = new Set<string>();
    payments.forEach((p) => { if (p.costCenterCode) set.add(p.costCenterCode); });
    return Array.from(set).sort();
  }, [payments]);

  const filtered = useMemo(() => {
    let list = payments;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (p) =>
          p.fornecedor.toLowerCase().includes(q) ||
          p.item.toLowerCase().includes(q) ||
          p.categoria.toLowerCase().includes(q) ||
          p.costCenterCode?.toLowerCase().includes(q) ||
          p.numeroDocumento?.toLowerCase().includes(q),
      );
    }
    if (costCenterFilter) {
      list = list.filter((p) => p.costCenterCode === costCenterFilter);
    }
    return list;
  }, [payments, searchTerm, costCenterFilter]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let va: string | number = '';
      let vb: string | number = '';
      switch (sortKey) {
        case 'valor': va = a.valor; vb = b.valor; break;
        case 'data': va = a.data; vb = b.data; break;
        case 'fornecedor': va = a.fornecedor.toLowerCase(); vb = b.fornecedor.toLowerCase(); break;
        case 'item': va = a.item.toLowerCase(); vb = b.item.toLowerCase(); break;
        case 'categoria': va = a.categoria.toLowerCase(); vb = b.categoria.toLowerCase(); break;
        case 'costCenterCode': va = (a.costCenterCode ?? '').toLowerCase(); vb = (b.costCenterCode ?? '').toLowerCase(); break;
        case 'status': va = a.status.toLowerCase(); vb = b.status.toLowerCase(); break;
        case 'tipo': va = (a.tipo ?? '').toLowerCase(); vb = (b.tipo ?? '').toLowerCase(); break;
        case 'numeroDocumento': va = (a.numeroDocumento ?? '').toLowerCase(); vb = (b.numeroDocumento ?? '').toLowerCase(); break;
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const totalValor = useMemo(() => filtered.reduce((acc, p) => acc + p.valor, 0), [filtered]);
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="inline w-3.5 h-3.5 ml-1 opacity-40" />;
    return sortDir === 'asc'
      ? <ChevronUp className="inline w-3.5 h-3.5 ml-1" />
      : <ChevronDown className="inline w-3.5 h-3.5 ml-1" />;
  };

  const thClass = 'p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium cursor-pointer select-none hover:text-japhub-gray-dark transition-colors';

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={STATUS_TABS}
          activeFilter={statusFilter}
          onFilterChange={(id) => setStatusFilter(id as StatusFilterKey)}
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar fornecedor, item, categoria, CC, documento..."
          customActions={
            <div className="flex items-center gap-2">
              <select value={costCenterFilter} onChange={(e) => setCostCenterFilter(e.target.value)} className={jappaySelect}>
                <option value="">Todos os setores</option>
                {costCenters.map((cc) => <option key={cc} value={cc}>{cc}</option>)}
              </select>
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
                {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          }
        />
      }
    >
      {isLoading ? (
        <LoadingView inline />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={searchTerm || costCenterFilter ? 'Nenhum resultado' : 'Nenhum pagamento encontrado'}
          description={searchTerm || costCenterFilter ? 'Nenhum pagamento corresponde aos filtros aplicados.' : 'Nenhum lançamento encontrado para os filtros selecionados.'}
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="text-sm text-japhub-gray-medium">
              <span className="font-semibold text-japhub-gray-dark">{total}</span> lançamento{total !== 1 ? 's' : ''}
              {costCenterFilter && <span className="ml-1">em <span className="font-semibold">{costCenterFilter}</span></span>}
            </p>
            <p className="text-sm text-japhub-gray-medium">
              Total: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyBRL(totalValor)}</span>
            </p>
          </div>
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                  <tr>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('data')}>Data<SortIcon col="data" /></th>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('fornecedor')}>Fornecedor<SortIcon col="fornecedor" /></th>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('item')}>Item<SortIcon col="item" /></th>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('categoria')}>Categoria<SortIcon col="categoria" /></th>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('costCenterCode')}>Centro Custo<SortIcon col="costCenterCode" /></th>
                    <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('valor')}>Valor<SortIcon col="valor" /></th>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('status')}>Status<SortIcon col="status" /></th>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('tipo')}>Tipo<SortIcon col="tipo" /></th>
                    <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('numeroDocumento')}>Documento<SortIcon col="numeroDocumento" /></th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((p) => {
                    const badge = getStatusBadge(p.status);
                    return (
                      <tr key={p.id} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                        <td className="p-3 text-japhub-gray-medium whitespace-nowrap">{p.data}</td>
                        <td className="p-3 font-medium text-japhub-gray-dark">{p.fornecedor}</td>
                        <td className="p-3 text-japhub-gray-dark">{p.item}</td>
                        <td className="p-3 text-japhub-gray-medium">{p.categoria}</td>
                        <td className="p-3 text-japhub-gray-medium">{p.costCenterCode ?? '—'}</td>
                        <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(p.valor)}</td>
                        <td className="p-3">
                          <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-medium ${badge.bg} ${badge.text}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="p-3 text-japhub-gray-medium text-sm">{p.tipo ?? '—'}</td>
                        <td className="p-3 text-japhub-gray-medium">{p.numeroDocumento ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-1 pt-1">
              <p className="text-sm text-japhub-gray-medium">
                Página {page} de {totalPages}
              </p>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 rounded-lg border border-japhub-gray-medium/20 text-sm font-medium text-japhub-gray-dark disabled:opacity-40 disabled:cursor-not-allowed hover:bg-japhub-gray-light transition-colors">
                  Anterior
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg border border-japhub-gray-medium/20 text-sm font-medium text-japhub-gray-dark disabled:opacity-40 disabled:cursor-not-allowed hover:bg-japhub-gray-light transition-colors">
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </JappayPageScaffold>
  );
};
