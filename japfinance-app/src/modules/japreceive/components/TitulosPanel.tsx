import { useState, useEffect, useCallback } from 'react';
import { Filter, ChevronLeft, ChevronRight, Eye, X, ChevronUp, ChevronDown } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { JapReceiveTituloListItem } from '../../../services/japreceive/types';

const DEFAULT_PAGE_SIZE = 15;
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

const INPUT_CLS = 'h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-japhub-black placeholder:text-japhub-gray-medium/60 focus-visible:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20';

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

function applyCpfCnpjMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (!digits) return '';
  if (digits.length <= 11) {
    return digits
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function TitulosPanel() {
  const [items, setItems] = useState<JapReceiveTituloListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [situacaoCobranca, setSituacaoCobranca] = useState('');
  const [clienteNome, setClienteNome] = useState('');
  const [vencimentoDe, setVencimentoDe] = useState('');
  const [vencimentoAte, setVencimentoAte] = useState('');
  const [empresa, setEmpresa] = useState<'MSM' | 'JAPURA' | ''>('');
  const [estabelecimento, setEstabelecimento] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('');
  const [tipoDocumentoCodigo, setTipoDocumentoCodigo] = useState('');
  const [tipoDocumentoCodigoOptions, setTipoDocumentoCodigoOptions] = useState<string[]>([]);
  const [loadingTipoDocumentoCodigoOptions, setLoadingTipoDocumentoCodigoOptions] = useState(false);
  /** Central de filtros inicia recolhida (menos ruído na listagem). */
  const [filtersCollapsed, setFiltersCollapsed] = useState(true);
  const [debouncedClienteNome, setDebouncedClienteNome] = useState('');
  const [debouncedEstabelecimento, setDebouncedEstabelecimento] = useState('');
  const [debouncedTipoDocumento, setDebouncedTipoDocumento] = useState('');
  const [selectedTitulo, setSelectedTitulo] = useState<JapReceiveTituloListItem | null>(null);
  const [goToPageInput, setGoToPageInput] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedClienteNome(clienteNome), 350);
    return () => clearTimeout(t);
  }, [clienteNome]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedEstabelecimento(estabelecimento), 350);
    return () => clearTimeout(t);
  }, [estabelecimento]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedTipoDocumento(tipoDocumento), 350);
    return () => clearTimeout(t);
  }, [tipoDocumento]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoadingTipoDocumentoCodigoOptions(true);
      try {
        const list = await japreceiveApi.getTipoDocumentoOptions();
        if (cancelled) return;
        setTipoDocumentoCodigoOptions(list);
      } catch {
        if (cancelled) return;
        setTipoDocumentoCodigoOptions([]);
      } finally {
        if (cancelled) return;
        setLoadingTipoDocumentoCodigoOptions(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, []);

  const fetchTitulos = useCallback(async () => {
    setLoading(true);
    try {
      const params: Parameters<typeof japreceiveApi.getTitulos>[0] = { page, pageSize };
      if (status) params.status = status;
      if (situacaoCobranca) params.situacaoCobranca = situacaoCobranca;
      if (debouncedClienteNome.trim()) params.clienteNome = debouncedClienteNome.trim();
      if (vencimentoDe) params.vencimentoDe = vencimentoDe;
      if (vencimentoAte) params.vencimentoAte = vencimentoAte;
      if (empresa) params.empresa = empresa;
      if (debouncedEstabelecimento.trim()) params.estabelecimento = debouncedEstabelecimento.trim();
      if (debouncedTipoDocumento.trim()) params.tipoDocumento = debouncedTipoDocumento.trim();
      if (tipoDocumentoCodigo) params.tipoDocumentoCodigo = tipoDocumentoCodigo;
      const { items: list, total: t } = await japreceiveApi.getTitulos(params);
      setItems(list);
      setTotal(t);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, status, situacaoCobranca, debouncedClienteNome, vencimentoDe, vencimentoAte, empresa, debouncedEstabelecimento, debouncedTipoDocumento, tipoDocumentoCodigo]);

  useEffect(() => { fetchTitulos(); }, [fetchTitulos]);

  const handleClearFilters = () => {
    setStatus('');
    setSituacaoCobranca('');
    setClienteNome('');
    setVencimentoDe('');
    setVencimentoAte('');
    setEmpresa('');
    setEstabelecimento('');
    setTipoDocumento('');
    setTipoDocumentoCodigo('');
    setPage(1);
  };

  const totalPages = Math.ceil(total / pageSize);
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const activeFiltersCount = [status, situacaoCobranca, clienteNome.trim(), vencimentoDe, vencimentoAte, empresa, estabelecimento.trim(), tipoDocumento.trim(), tipoDocumentoCodigo.trim()].filter(Boolean).length;

  const handleGoToPage = () => {
    const n = parseInt(goToPageInput, 10);
    if (n >= 1 && n <= totalPages) {
      setPage(n);
      setGoToPageInput('');
    }
  };

  return (
    <div className="min-h-screen bg-japhub-gray-light px-4 sm:px-6 lg:px-8 py-4">
      <div className="max-w-[1440px] mx-auto">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

        {/* ── Header filtros ── */}
        <div className="border-b border-gray-200 bg-japhub-gray-light px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-japhub-gray-dark text-white">
                <Filter className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm font-semibold text-japhub-gray-dark">Filtros</h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-japhub-gray-medium">
                <span><span className="font-semibold text-japhub-gray-dark">{activeFiltersCount}</span> ativos</span>
                {total > 0 && (
                  <span className="border-l border-gray-200 pl-2">
                    <span className="font-semibold text-japhub-gray-dark">{total.toLocaleString('pt-BR')}</span> registros
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFiltersCollapsed((prev) => !prev)}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-japhub-gray-dark hover:bg-japhub-gray-light"
              >
                {filtersCollapsed ? 'Expandir' : 'Recolher'}
                {filtersCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Painel de filtros expandido ── */}
        {!filtersCollapsed && (
          <div className="px-4 py-3 bg-white border-b border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-japhub-gray-medium">Filtros aplicados automaticamente</span>
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-6 px-2 rounded border border-gray-200 bg-japhub-gray-dark text-[11px] font-medium text-white hover:bg-japhub-black"
              >
                Limpar filtros
              </button>
            </div>

            {/* Status e Situação */}
            <div>
              <h3 className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Status e Situação</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Status</label>
                  <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={INPUT_CLS}>
                    {STATUS_OPTIONS.map((opt) => <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Sit. de cobrança</label>
                  <select value={situacaoCobranca} onChange={(e) => { setSituacaoCobranca(e.target.value); setPage(1); }} className={INPUT_CLS}>
                    {SITUACAO_OPTIONS.map((opt) => <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Empresa</label>
                  <select value={empresa} onChange={(e) => { setEmpresa(e.target.value as 'MSM' | 'JAPURA' | ''); setPage(1); }} className={INPUT_CLS}>
                    <option value="">Todas</option>
                    <option value="MSM">MSM</option>
                    <option value="JAPURA">JAPURA</option>
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Tipo de Doc</label>
                  <select value={tipoDocumentoCodigo} onChange={(e) => { setTipoDocumentoCodigo(e.target.value); setPage(1); }} disabled={loadingTipoDocumentoCodigoOptions} className={`${INPUT_CLS} disabled:opacity-60`}>
                    <option value="">Todos</option>
                    {tipoDocumentoCodigoOptions.map((code) => <option key={code} value={code}>{code}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Identificação do Cliente */}
            <div>
              <h3 className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Identificação do Cliente</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Documento (CPF/CNPJ)</label>
                  <input
                    type="text"
                    value={tipoDocumento}
                    onChange={(e) => {
                      const input = e.target.value;
                      const hasLetters = /[a-zA-Z]/.test(input);
                      setTipoDocumento(hasLetters ? input.toUpperCase() : applyCpfCnpjMask(input));
                      setPage(1);
                    }}
                    placeholder="CPF ou CNPJ"
                    className={INPUT_CLS}
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Nome do cliente</label>
                  <input type="text" value={clienteNome} onChange={(e) => { setClienteNome(e.target.value); setPage(1); }} placeholder="Nome" className={INPUT_CLS} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Estabelecimento</label>
                  <input type="text" value={estabelecimento} onChange={(e) => { setEstabelecimento(e.target.value); setPage(1); }} placeholder="Ex.: 16" className={INPUT_CLS} />
                </div>
              </div>
            </div>

            {/* Período */}
            <div>
              <h3 className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Período de Vencimento</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">De</label>
                  <input type="date" value={vencimentoDe} onChange={(e) => { setVencimentoDe(e.target.value); setPage(1); }} className={INPUT_CLS} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-[11px] text-japhub-gray-medium">Até</label>
                  <input type="date" value={vencimentoAte} onChange={(e) => { setVencimentoAte(e.target.value); setPage(1); }} className={INPUT_CLS} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Tabela ── */}
        <div className="overflow-x-auto bg-white">
          {loading ? (
            <div className="p-10 text-center text-xs text-japhub-gray-medium">Carregando títulos...</div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center text-xs text-japhub-gray-medium">Nenhum título encontrado.</div>
          ) : (
            <table className="w-full text-left min-w-[900px]">
              <thead>
                <tr className="border-b border-gray-200 bg-japhub-gray-light">
                  <th className="px-3 py-2.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Cliente</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Documento</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Vencimento</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide text-right">Valor</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide text-right">Saldo</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Status</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Sit.</th>
                  <th className="px-3 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-japhub-gray-light/50 transition-colors cursor-pointer" onClick={() => setSelectedTitulo(t)}>
                    <td className="px-3 py-2.5 text-sm font-medium text-japhub-black max-w-[200px] truncate" title={t.cliente?.nome ?? '—'}>
                      {t.cliente?.nome ?? '—'}
                    </td>
                    <td className="px-3 py-2.5 text-sm text-japhub-gray-medium max-w-[200px] truncate font-sans tabular-nums" title={t.numeroDocumento ?? t.externalId ?? '—'}>
                      {t.numeroDocumento ?? t.externalId ?? '—'}
                    </td>
                    <td className="px-3 py-2.5 text-sm text-japhub-gray-medium tabular-nums">{formatDate(t.vencimento)}</td>
                    <td className="px-3 py-2.5 text-sm font-medium text-japhub-black text-right tabular-nums">{formatCurrency(t.valor)}</td>
                    <td className="px-3 py-2.5 text-sm text-japhub-black text-right tabular-nums">{formatCurrency(t.saldo)}</td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                        t.status === 'PAGO'
                          ? 'bg-success-100 text-success-800'
                          : t.status === 'ABERTO'
                            ? 'bg-warning-100 text-warning-800'
                            : 'bg-gray-100 text-japhub-gray-dark'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-sm text-japhub-gray-medium">{t.situacaoCobranca ?? '—'}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTitulo(t)}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-gray-200 bg-white hover:bg-japhub-gray-light transition-colors"
                        aria-label={`Ver detalhes do título ${t.externalId ?? t.id}`}
                        title="Ver detalhes"
                      >
                        <Eye className="w-3.5 h-3.5 text-japhub-gray-medium" strokeWidth={2} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* ── Paginação ── */}
        {!loading && total > 0 && (
          <div className="px-3 py-2 border-t border-gray-200 bg-japhub-gray-light">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="text-xs text-japhub-gray-medium">
                <span className="font-medium text-japhub-black">{start}–{end}</span> de{' '}
                <span className="font-medium text-japhub-black">{total.toLocaleString('pt-BR')}</span>
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="h-7 rounded border border-gray-200 bg-white px-1.5 text-xs text-japhub-gray-dark focus-visible:outline-none"
                  aria-label="Linhas por página"
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <button
                  type="button"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex items-center h-7 px-2 rounded border border-gray-200 bg-white text-xs text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs text-japhub-gray-medium px-1 tabular-nums">
                  {page}/{totalPages || 1}
                </span>
                <button
                  type="button"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  className="inline-flex items-center h-7 px-2 rounded border border-gray-200 bg-white text-xs text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <form
                  onSubmit={(e) => { e.preventDefault(); handleGoToPage(); }}
                  className="flex items-center gap-1 ml-1"
                >
                  <input
                    type="text"
                    value={goToPageInput}
                    onChange={(e) => setGoToPageInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ir p/"
                    className="h-7 w-14 rounded border border-gray-200 bg-white px-1.5 text-xs text-center text-japhub-gray-dark focus-visible:outline-none focus-visible:border-japhub-gray-dark"
                    aria-label="Ir para página"
                  />
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ── Modal detalhes ── */}
        {selectedTitulo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button type="button" aria-label="Fechar detalhes" className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedTitulo(null)} />
            <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl overflow-hidden">
              <div className="px-5 py-4 bg-japhub-gray-light border-b border-gray-200 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-japhub-black truncate">Detalhes do Título</h3>
                  <p className="text-xs text-japhub-gray-medium truncate">ID: {selectedTitulo.externalId ?? selectedTitulo.id}</p>
                </div>
                <button type="button" onClick={() => setSelectedTitulo(null)} className="w-8 h-8 rounded-lg border border-gray-200 bg-white hover:bg-japhub-gray-light flex items-center justify-center" aria-label="Fechar">
                  <X className="w-4 h-4 text-japhub-gray-medium" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-gray-200 p-3">
                    <p className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider">Cliente</p>
                    <p className="text-sm font-semibold text-japhub-black mt-1">{selectedTitulo.cliente?.nome ?? '—'}</p>
                    <p className="text-xs text-japhub-gray-medium mt-0.5">Doc: {selectedTitulo.cliente?.doc ?? selectedTitulo.numeroDocumento ?? '—'}</p>
                  </div>
                  <div className="rounded-lg border border-gray-200 p-3">
                    <p className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider">Situação</p>
                    <p className="text-sm font-semibold text-japhub-black mt-1">{selectedTitulo.status}</p>
                    <p className="text-xs text-japhub-gray-medium mt-0.5">Cobrança: {selectedTitulo.situacaoCobranca ?? '—'}</p>
                  </div>
                  <div className="rounded-lg border border-gray-200 p-3">
                    <p className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider">Vencimento</p>
                    <p className="text-sm font-semibold text-japhub-black mt-1">{formatDate(selectedTitulo.vencimento)}</p>
                    <p className="text-xs text-japhub-gray-medium mt-0.5">Dias em atraso: {selectedTitulo.diasAtraso ?? '—'}</p>
                  </div>
                  <div className="rounded-lg border border-gray-200 p-3">
                    <p className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider">Valores</p>
                    <p className="text-sm font-semibold text-japhub-black mt-1">Valor: {formatCurrency(selectedTitulo.valor)}</p>
                    <p className="text-xs text-japhub-gray-medium mt-0.5">Saldo: {formatCurrency(selectedTitulo.saldo)}</p>
                  </div>
                </div>
                <div className="rounded-lg border border-gray-200 p-3">
                  <p className="text-[11px] font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Contato & Identificadores</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div><span className="font-medium text-japhub-black">Tipo Doc:</span> <span className="text-japhub-gray-medium">{selectedTitulo.tipoDocumento ?? '—'}</span></div>
                    <div><span className="font-medium text-japhub-black">Empresa:</span> <span className="text-japhub-gray-medium">{selectedTitulo.nomeEmpresa ?? '—'}</span></div>
                    <div><span className="font-medium text-japhub-black">Estab:</span> <span className="text-japhub-gray-medium">{selectedTitulo.estabelecimento ?? '—'}</span></div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs mt-2">
                    <div><span className="font-medium text-japhub-black">E-mail:</span> <span className="text-japhub-gray-medium">{selectedTitulo.contato?.email ?? '—'}</span></div>
                    <div><span className="font-medium text-japhub-black">Telefone:</span> <span className="text-japhub-gray-medium">{selectedTitulo.contato?.telefone ?? '—'}</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
