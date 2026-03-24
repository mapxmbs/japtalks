import { useState, useEffect, useCallback } from 'react';
import { FileText, Filter, ChevronLeft, ChevronRight, Eye, X, ChevronUp, ChevronDown } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { JapReceiveTituloListItem } from '../../../services/japreceive/types';

const DEFAULT_PAGE_SIZE = 50;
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

function applyCpfCnpjMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (!digits) return '';

  // CPF: 000.000.000-00
  if (digits.length <= 11) {
    return digits
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }

  // CNPJ: 00.000.000/0000-00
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

  // Carrega as variações (ex.: DUP-ADTCAR) para o filtro de seleção "Tipo de Doc".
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
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchTitulos = useCallback(async () => {
    setLoading(true);
    try {
      const params: Parameters<typeof japreceiveApi.getTitulos>[0] = {
        page,
        pageSize,
      };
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
  }, [
    page,
    pageSize,
    status,
    situacaoCobranca,
    debouncedClienteNome,
    vencimentoDe,
    vencimentoAte,
    empresa,
    debouncedEstabelecimento,
    debouncedTipoDocumento,
    tipoDocumentoCodigo,
  ]);

  useEffect(() => {
    fetchTitulos();
  }, [fetchTitulos]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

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
  const activeFiltersCount = [
    status,
    situacaoCobranca,
    clienteNome.trim(),
    vencimentoDe,
    vencimentoAte,
    empresa,
    estabelecimento.trim(),
    tipoDocumento.trim(),
    tipoDocumentoCodigo.trim(),
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-japhub-gray-light px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
      <div className="max-w-[1440px] mx-auto">
      <header className="mb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-japhub-black flex items-center gap-2">
            <FileText className="w-7 h-7 text-japhub-gray-medium shrink-0" />
            Títulos
          </h1>
          <p className="text-sm text-japhub-gray-medium mt-1 sm:ml-9">Listagem e consulta de títulos</p>
        </div>
      </header>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 p-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-japhub-gray-dark text-white shadow-sm">
                <Filter className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-xl font-semibold text-japhub-gray-dark leading-tight">Central de Filtros</h2>
                <p className="text-sm text-gray-500">Refine seus resultados em tempo real</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <div className="inline-flex items-center gap-3 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-600">
                <span>
                  <span className="font-semibold text-japhub-gray-dark">{activeFiltersCount}</span> ativos
                </span>
                {total > 0 && (
                  <span className="border-l border-gray-200 pl-3">
                    <span className="font-semibold text-japhub-gray-dark">{total.toLocaleString('pt-BR')}</span> registros
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFiltersCollapsed((prev) => !prev)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {filtersCollapsed ? 'Expandir' : 'Recolher'}
                {filtersCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {!filtersCollapsed && (
          <div className="p-5 bg-white border-b border-gray-200 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-gray-500">Filtros aplicados automaticamente</span>
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-9 px-3 rounded-lg border border-gray-200 bg-japhub-gray-dark text-xs font-medium text-white hover:bg-japhub-black"
              >
                Limpar filtros
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-japhub-gray-dark">Status e Situação</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Status</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Sit. de cobrança</label>
              <select
                value={situacaoCobranca}
                onChange={(e) => {
                  setSituacaoCobranca(e.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {SITUACAO_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Empresa</label>
              <select
                value={empresa}
                onChange={(e) => {
                  setEmpresa(e.target.value as 'MSM' | 'JAPURA' | '');
                  setPage(1);
                }}
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Todas</option>
                <option value="MSM">MSM</option>
                <option value="JAPURA">JAPURA</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Tipo de Doc</label>
              <select
                value={tipoDocumentoCodigo}
                onChange={(e) => {
                  setTipoDocumentoCodigo(e.target.value);
                  setPage(1);
                }}
                disabled={loadingTipoDocumentoCodigoOptions}
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="">Todos</option>
                {tipoDocumentoCodigoOptions.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-japhub-gray-dark">Identificação do Cliente</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Documento (CPF/CNPJ)</label>
              <input
                type="text"
                value={tipoDocumento}
                onChange={(e) => {
                  const input = e.target.value;
                  const hasLetters = /[a-zA-Z]/.test(input);
                  const next = hasLetters ? input.toUpperCase() : applyCpfCnpjMask(input);
                  setTipoDocumento(next);
                  setPage(1);
                }}
                placeholder="Digite CPF ou CNPJ"
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

              <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Nome do cliente</label>
              <input
                type="text"
                value={clienteNome}
                onChange={(e) => {
                  setClienteNome(e.target.value);
                  setPage(1);
                }}
                placeholder="Digite o nome"
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

              <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Estabelecimento</label>
              <input
                type="text"
                value={estabelecimento}
                onChange={(e) => {
                  setEstabelecimento(e.target.value);
                  setPage(1);
                }}
                placeholder="Ex.: 16"
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-japhub-gray-dark">Período de Vencimento</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Vencimento (De)</label>
              <input
                type="date"
                value={vencimentoDe}
                onChange={(e) => {
                  setVencimentoDe(e.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

              <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-japhub-gray-medium">Vencimento (Até)</label>
              <input
                type="date"
                value={vencimentoAte}
                onChange={(e) => {
                  setVencimentoAte(e.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-black focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto bg-white p-2">
          {loading ? (
            <div className="p-12 text-center text-japhub-gray-medium">Carregando títulos...</div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center text-japhub-gray-medium">Nenhum título encontrado.</div>
          ) : (
            <table className="w-full text-left text-sm min-w-[900px]">
              <thead className="bg-japhub-gray-light border-b border-japhub-gray-light">
                <tr>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium">Cliente</th>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium">Documento</th>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium">Vencimento</th>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium">Valor</th>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium">Saldo</th>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium">Status</th>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium">Sit. cobrança</th>
                  <th className="px-4 py-3 font-semibold text-japhub-gray-medium w-[90px]"> </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEE]">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-japhub-gray-light">
                    <td className="px-4 py-3 text-japhub-black font-medium">
                      {t.cliente?.nome ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-japhub-gray-medium">
                      {t.numeroDocumento ?? t.externalId ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-japhub-gray-medium">{formatDate(t.vencimento)}</td>
                    <td className="px-4 py-3 text-japhub-black font-medium">{formatCurrency(t.valor)}</td>
                    <td className="px-4 py-3 text-japhub-black">{formatCurrency(t.saldo)}</td>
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
                    <td className="px-4 py-3 text-japhub-gray-medium">
                      {t.situacaoCobranca ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTitulo(t)}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-japhub-gray-light bg-white hover:bg-japhub-gray-light transition-colors"
                        aria-label={`Ver detalhes do título ${t.externalId ?? t.id}`}
                        title="Ver detalhes"
                      >
                        <Eye className="w-4 h-4 text-japhub-gray-medium" strokeWidth={2} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!loading && total > 0 && (
          <div className="p-4 border-t border-japhub-gray-light bg-japhub-gray-light">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-sm text-japhub-gray-medium">
                Mostrando <span className="font-medium text-japhub-black">{start}-{end}</span> de{' '}
                <span className="font-medium text-japhub-black">{total}</span> títulos
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm font-medium text-japhub-gray-dark focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  aria-label="Linhas por página"
                  title="Linhas por página"
                >
                  <option value={50}>50 linhas</option>
                  <option value={75}>75 linhas</option>
                  <option value={100}>100 linhas</option>
                </select>
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm font-medium text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-50 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Anterior
                </button>
                <span className="text-sm text-japhub-gray-medium px-2">
                  Página {page} de {totalPages || 1}
                </span>
                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 h-11 rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm font-medium text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-50 disabled:pointer-events-none"
                >
                  Próxima
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {selectedTitulo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Fechar detalhes"
              className="absolute inset-0 bg-black/40"
              onClick={() => setSelectedTitulo(null)}
            />

            <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden">
              <div className="p-5 bg-japhub-gray-light border-b border-japhub-gray-light flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-japhub-black truncate">Detalhes do Título</h3>
                  <p className="text-sm text-japhub-gray-medium truncate">
                    ID: {selectedTitulo.externalId ?? selectedTitulo.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTitulo(null)}
                  className="w-10 h-10 rounded-xl border border-japhub-gray-light bg-white hover:bg-japhub-gray-light flex items-center justify-center transition-colors"
                  aria-label="Fechar"
                  title="Fechar"
                >
                  <X className="w-5 h-5 text-japhub-gray-medium" strokeWidth={2} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-japhub-gray-light p-4">
                    <p className="text-xs font-medium text-japhub-gray-medium">Cliente</p>
                    <p className="text-base font-semibold text-japhub-black">
                      {selectedTitulo.cliente?.nome ?? '—'}
                    </p>
                    <p className="text-sm text-japhub-gray-medium mt-1">
                      Documento: {selectedTitulo.cliente?.doc ?? selectedTitulo.numeroDocumento ?? '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-japhub-gray-light p-4">
                    <p className="text-xs font-medium text-japhub-gray-medium">Situação</p>
                    <p className="text-base font-semibold text-japhub-black">
                      {selectedTitulo.status}
                    </p>
                    <p className="text-sm text-japhub-gray-medium mt-1">
                      Sit. cobrança: {selectedTitulo.situacaoCobranca ?? '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-japhub-gray-light p-4">
                    <p className="text-xs font-medium text-japhub-gray-medium">Vencimento</p>
                    <p className="text-base font-semibold text-japhub-black">
                      {formatDate(selectedTitulo.vencimento)}
                    </p>
                    <p className="text-sm text-japhub-gray-medium mt-1">
                      Dias em atraso: {selectedTitulo.diasAtraso ?? '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-japhub-gray-light p-4">
                    <p className="text-xs font-medium text-japhub-gray-medium">Valores</p>
                    <p className="text-base font-semibold text-japhub-black">
                      Valor: {formatCurrency(selectedTitulo.valor)}
                    </p>
                    <p className="text-sm text-japhub-gray-medium mt-1">
                      Saldo: {formatCurrency(selectedTitulo.saldo)}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-japhub-gray-light p-4">
                  <p className="text-xs font-medium text-japhub-gray-medium">Contato & Identificadores</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
                    <div>
                      <p className="text-sm font-medium text-japhub-black">Tipo Doc.</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.tipoDocumento ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-japhub-black">Empresa</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.nomeEmpresa ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-japhub-black">Estabelecimento</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.estabelecimento ?? '—'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                    <div>
                      <p className="text-sm font-medium text-japhub-black">E-mail</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.contato?.email ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-japhub-black">Telefone</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.contato?.telefone ?? '—'}</p>
                    </div>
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

