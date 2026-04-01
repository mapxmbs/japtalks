import { useState, useEffect, useCallback, useMemo } from 'react';
import { Filter, ChevronLeft, ChevronRight, Eye, X, ChevronUp, ChevronDown, FileSpreadsheet, RotateCcw, AlertTriangle, CheckCircle, Clock, DollarSign, FileText, Building2, Mail, Phone, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import clsx from 'clsx';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { JapReceiveTituloListItem } from '../../../services/japreceive/types';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { LoadingView } from '../../../components/ui/LoadingView';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import toast from 'react-hot-toast';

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

const MOCK_TITULOS: JapReceiveTituloListItem[] = [
  {
    id: 'mock-titulo-001', externalId: 'EXT-2026-88421', numeroDocumento: 'NF-44210', status: 'ABERTO', situacaoCobranca: 'NORMAL', valor: 12890.5, saldo: 12890.5, vencimento: '2026-02-15', diasAtraso: 12, nomeEmpresa: 'MSM', estabelecimento: '16', tipoDocumento: 'DUPLICATA', doc: '45.362.438/0001-83',
    cliente: { id: 'mc1', nome: 'Distribuidora Central Sul LTDA', doc: '45.362.438/0001-83', externalId: null },
    contato: { email: 'financeiro@centralsul.com.br', whatsapp: '+5511987654321', telefone: '(11) 3876-2210', consentEmail: true, consentWhatsapp: true },
  },
  {
    id: 'mock-titulo-002', externalId: 'EXT-2026-90102', numeroDocumento: 'BOL-77821', status: 'PAGO', situacaoCobranca: 'CARTÃO', valor: 3420.0, saldo: 0, vencimento: '2026-01-28', diasAtraso: 0, nomeEmpresa: 'JAPURA', estabelecimento: '03', tipoDocumento: 'BOLETO', doc: '07.526.557/0001-00',
    cliente: { id: 'mc2', nome: 'Comercial Porto Alegre EIRELI', doc: '07.526.557/0001-00', externalId: null },
    contato: { email: 'cobranca@portoalegrecomercial.com.br', whatsapp: null, telefone: '(51) 3321-8890', consentEmail: true, consentWhatsapp: false },
  },
  {
    id: 'mock-titulo-003', externalId: 'EXT-2026-91033', numeroDocumento: 'NF-99102', status: 'ABERTO', situacaoCobranca: 'SPC', valor: 25600.75, saldo: 18900.0, vencimento: '2026-03-10', diasAtraso: 45, nomeEmpresa: 'MSM', estabelecimento: '22', tipoDocumento: 'DUPLICATA', doc: '33.000.167/0001-01',
    cliente: { id: 'mc3', nome: 'Indústria Metalúrgica Horizonte S.A.', doc: '33.000.167/0001-01', externalId: null },
    contato: { email: null, whatsapp: '+5521983344556', telefone: '(21) 98334-4556', consentEmail: false, consentWhatsapp: true },
  },
  {
    id: 'mock-titulo-004', externalId: 'EXT-2026-91544', numeroDocumento: 'CTE-2201', status: 'ABERTO', situacaoCobranca: 'CONVEN', valor: 875.25, saldo: 875.25, vencimento: '2026-02-28', diasAtraso: 0, nomeEmpresa: 'JAPURA', estabelecimento: '07', tipoDocumento: 'CONHECIMENTO', doc: '61.105.035/0001-58',
    cliente: { id: 'mc4', nome: 'Transportes Rodoveloz LTDA', doc: '61.105.035/0001-58', externalId: null },
    contato: { email: 'faturamento@rodoveloz.com.br', whatsapp: '+5531998877665', telefone: '(31) 3222-1144', consentEmail: true, consentWhatsapp: true },
  },
  {
    id: 'mock-titulo-005', externalId: 'EXT-2026-92055', numeroDocumento: 'NF-55120', status: 'PAGO', situacaoCobranca: 'NORMAL', valor: 15440.0, saldo: 0, vencimento: '2026-01-10', diasAtraso: 0, nomeEmpresa: 'MSM', estabelecimento: '16', tipoDocumento: 'DUPLICATA', doc: '60.746.948/0001-12',
    cliente: { id: 'mc5', nome: 'Atacado Bom Preço Comércio LTDA', doc: '60.746.948/0001-12', externalId: null },
    contato: { email: 'contas@bompreco-atacado.com.br', whatsapp: null, telefone: '(85) 3456-7788', consentEmail: true, consentWhatsapp: false },
  },
  {
    id: 'mock-titulo-006', externalId: 'EXT-2026-92566', numeroDocumento: 'BOL-33001', status: 'ABERTO', situacaoCobranca: 'FUNC', valor: 2100.9, saldo: 2100.9, vencimento: '2026-03-22', diasAtraso: 5, nomeEmpresa: 'JAPURA', estabelecimento: '03', tipoDocumento: 'BOLETO', doc: '04.252.011/0001-10',
    cliente: { id: 'mc6', nome: 'Padaria e Confeitaria Pão Dourado ME', doc: '04.252.011/0001-10', externalId: null },
    contato: { email: 'paodourado@gmail.com', whatsapp: '+5515999123456', telefone: '(15) 3241-0098', consentEmail: true, consentWhatsapp: true },
  },
  {
    id: 'mock-titulo-007', externalId: 'EXT-2026-93077', numeroDocumento: 'NF-66200', status: 'ABERTO', situacaoCobranca: 'ORGPUB', valor: 48200.0, saldo: 35000.0, vencimento: '2026-02-05', diasAtraso: 28, nomeEmpresa: 'MSM', estabelecimento: '16', tipoDocumento: 'DUPLICATA', doc: '47.960.950/0001-21',
    cliente: { id: 'mc7', nome: 'Construtora Vale Verde S.A.', doc: '47.960.950/0001-21', externalId: null },
    contato: { email: 'obra@valeverde.com.br', whatsapp: '+5548987651234', telefone: '(48) 3033-9090', consentEmail: true, consentWhatsapp: false },
  },
  {
    id: 'mock-titulo-008', externalId: 'EXT-2026-93588', numeroDocumento: 'NF-77331', status: 'PAGO', situacaoCobranca: 'CARTÃO', valor: 990.0, saldo: 0, vencimento: '2026-03-01', diasAtraso: 0, nomeEmpresa: 'JAPURA', estabelecimento: '07', tipoDocumento: 'DUPLICATA', doc: '18.334.025/0001-44',
    cliente: { id: 'mc8', nome: 'Farmácia Saúde Popular LTDA', doc: '18.334.025/0001-44', externalId: null },
    contato: { email: 'admin@saudpopular.com.br', whatsapp: '+5561994455667', telefone: '(61) 3344-5566', consentEmail: true, consentWhatsapp: true },
  },
  {
    id: 'mock-titulo-009', externalId: 'EXT-2026-94099', numeroDocumento: 'BOL-44112', status: 'ABERTO', situacaoCobranca: 'PROTES', valor: 16750.0, saldo: 16750.0, vencimento: '2026-03-18', diasAtraso: 0, nomeEmpresa: 'MSM', estabelecimento: '22', tipoDocumento: 'BOLETO', doc: '28.633.228/0001-59',
    cliente: { id: 'mc9', nome: 'Móveis Planejados Arte Casa EIRELI', doc: '28.633.228/0001-59', externalId: null },
    contato: { email: null, whatsapp: null, telefone: '(19) 3888-1200', consentEmail: false, consentWhatsapp: false },
  },
  {
    id: 'mock-titulo-010', externalId: 'EXT-2026-94610', numeroDocumento: 'NF-88004', status: 'ABERTO', situacaoCobranca: 'SPC', valor: 6234.6, saldo: 4000.0, vencimento: '2026-01-20', diasAtraso: 55, nomeEmpresa: 'JAPURA', estabelecimento: '03', tipoDocumento: 'DUPLICATA', doc: '53.113.876/0001-48',
    cliente: { id: 'mc10', nome: 'Supermercado Economia Familiar LTDA', doc: '53.113.876/0001-48', externalId: null },
    contato: { email: 'financeiro@economiafamiliar.com.br', whatsapp: '+5581982233445', telefone: '(81) 3222-3344', consentEmail: true, consentWhatsapp: true },
  },
  {
    id: 'mock-titulo-011', externalId: 'EXT-2026-95121', numeroDocumento: 'NF-102938', status: 'PAGO', situacaoCobranca: 'NORMAL', valor: 450000.0, saldo: 0, vencimento: '2026-02-20', diasAtraso: 0, nomeEmpresa: 'MSM', estabelecimento: '16', tipoDocumento: 'DUPLICATA', doc: '59.281.253/0001-23',
    cliente: { id: 'mc11', nome: 'Agropecuária Santa Fé S.A.', doc: '59.281.253/0001-23', externalId: null },
    contato: { email: 'tesouraria@santafeagro.com.br', whatsapp: '+5567998877665', telefone: '(67) 3321-4455', consentEmail: true, consentWhatsapp: false },
  },
  {
    id: 'mock-titulo-012', externalId: 'EXT-2026-95632', numeroDocumento: 'BOL-55667', status: 'ABERTO', situacaoCobranca: 'CARTÃO', valor: 1180.45, saldo: 1180.45, vencimento: '2026-03-25', diasAtraso: 0, nomeEmpresa: 'JAPURA', estabelecimento: '07', tipoDocumento: 'BOLETO', doc: '08.979.013/0001-29',
    cliente: { id: 'mc12', nome: 'Lanchonete e Restaurante Sabor & Cia ME', doc: '08.979.013/0001-29', externalId: null },
    contato: { email: 'contato@saborecia.com.br', whatsapp: '+5527996655443', telefone: '(27) 99665-5443', consentEmail: true, consentWhatsapp: true },
  },
  {
    id: 'mock-titulo-013', externalId: 'EXT-2026-96143', numeroDocumento: 'NF-220077', status: 'ABERTO', situacaoCobranca: 'NORMAL', valor: 7890.0, saldo: 7890.0, vencimento: '2026-02-12', diasAtraso: 8, nomeEmpresa: 'MSM', estabelecimento: '22', tipoDocumento: 'DUPLICATA', doc: '42.594.153/0001-92',
    cliente: { id: 'mc13', nome: 'Tecidos e Aviamentos Moda Brasil LTDA', doc: '42.594.153/0001-92', externalId: null },
    contato: { email: 'vendas@modabrasil.com.br', whatsapp: null, telefone: '(11) 4567-8901', consentEmail: true, consentWhatsapp: false },
  },
  {
    id: 'mock-titulo-014', externalId: 'EXT-2026-96654', numeroDocumento: 'CTE-8844', status: 'PAGO', situacaoCobranca: 'CONVEN', valor: 2340.8, saldo: 0, vencimento: '2026-03-05', diasAtraso: 0, nomeEmpresa: 'JAPURA', estabelecimento: '03', tipoDocumento: 'CONHECIMENTO', doc: '17.217.985/0001-21',
    cliente: { id: 'mc14', nome: 'Logística Integrada Sul LogiSul LTDA', doc: '17.217.985/0001-21', externalId: null },
    contato: { email: 'faturamento@logisul.com.br', whatsapp: '+5541998877660', telefone: '(41) 3020-7788', consentEmail: true, consentWhatsapp: true },
  },
];

const INPUT_CLS = 'h-9 rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm text-japhub-black placeholder:text-japhub-gray-medium/60 focus-visible:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDate(value: string): string {
  try { return new Date(value).toLocaleDateString('pt-BR'); } catch { return value; }
}

function applyCpfCnpjMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (!digits) return '';
  if (digits.length <= 11)
    return digits.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2');
  return digits.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
}

function statusBadge(s: string) {
  switch (s) {
    case 'PAGO': return { bg: 'bg-success-100 text-success-800 border-success-200', icon: CheckCircle, label: 'Pago' };
    case 'ABERTO': return { bg: 'bg-warning-100 text-warning-800 border-warning-200', icon: Clock, label: 'Aberto' };
    case 'ESTORNADO': return { bg: 'bg-info-100 text-info-800 border-info-200', icon: RotateCcw, label: 'Estornado' };
    default: return { bg: 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/15', icon: FileText, label: s };
  }
}

function situacaoBadge(s: string | null | undefined) {
  switch (s) {
    case 'SPC': return 'bg-error-100 text-error-800 border-error-200';
    case 'PROTES': return 'bg-error-50 text-error-700 border-error-200';
    case 'ORGPUB': return 'bg-info-100 text-info-800 border-info-200';
    case 'CARTÃO': return 'bg-violet-100 text-violet-800 border-violet-200';
    case 'CONVEN': return 'bg-cyan-100 text-cyan-800 border-cyan-200';
    case 'FUNC': return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'NORMAL': return 'bg-success-50 text-success-700 border-success-200';
    default: return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/15';
  }
}

function diasAtrasoBadge(dias: number | null | undefined) {
  if (!dias || dias <= 0) return null;
  if (dias >= 30) return { cls: 'text-error-700 bg-error-50', label: `${dias}d` };
  if (dias >= 15) return { cls: 'text-warning-700 bg-warning-50', label: `${dias}d` };
  return { cls: 'text-japhub-gray-dark bg-japhub-gray-light', label: `${dias}d` };
}

type SortKey = 'cliente' | 'documento' | 'empresa' | 'vencimento' | 'atraso' | 'valor' | 'saldo' | 'status' | 'situacao';
type SortDir = 'asc' | 'desc';

function getSortValue(t: JapReceiveTituloListItem, key: SortKey): string | number {
  switch (key) {
    case 'cliente': return (t.cliente?.nome ?? '').toLowerCase();
    case 'documento': return (t.numeroDocumento ?? '').toLowerCase();
    case 'empresa': return (t.nomeEmpresa ?? '').toLowerCase();
    case 'vencimento': return t.vencimento ?? '';
    case 'atraso': return t.diasAtraso ?? 0;
    case 'valor': return t.valor;
    case 'saldo': return t.saldo;
    case 'status': return t.status.toLowerCase();
    case 'situacao': return (t.situacaoCobranca ?? '').toLowerCase();
    default: return '';
  }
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
  const [filtersCollapsed, setFiltersCollapsed] = useState(true);
  const [debouncedClienteNome, setDebouncedClienteNome] = useState('');
  const [debouncedEstabelecimento, setDebouncedEstabelecimento] = useState('');
  const [debouncedTipoDocumento, setDebouncedTipoDocumento] = useState('');
  const [selectedTitulo, setSelectedTitulo] = useState<JapReceiveTituloListItem | null>(null);
  const [goToPageInput, setGoToPageInput] = useState('');
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  useEffect(() => { const t = setTimeout(() => setDebouncedClienteNome(clienteNome), 350); return () => clearTimeout(t); }, [clienteNome]);
  useEffect(() => { const t = setTimeout(() => setDebouncedEstabelecimento(estabelecimento), 350); return () => clearTimeout(t); }, [estabelecimento]);
  useEffect(() => { const t = setTimeout(() => setDebouncedTipoDocumento(tipoDocumento), 350); return () => clearTimeout(t); }, [tipoDocumento]);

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
      if (list.length === 0 && t === 0) {
        setItems(MOCK_TITULOS);
        setTotal(MOCK_TITULOS.length);
      } else {
        setItems(list);
        setTotal(t);
      }
    } catch {
      setItems(MOCK_TITULOS);
      setTotal(MOCK_TITULOS.length);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, status, situacaoCobranca, debouncedClienteNome, vencimentoDe, vencimentoAte, empresa, debouncedEstabelecimento, debouncedTipoDocumento, tipoDocumentoCodigo]);

  useEffect(() => { fetchTitulos(); }, [fetchTitulos]);

  const handleClearFilters = () => {
    setStatus(''); setSituacaoCobranca(''); setClienteNome(''); setVencimentoDe(''); setVencimentoAte('');
    setEmpresa(''); setEstabelecimento(''); setTipoDocumento(''); setTipoDocumentoCodigo(''); setPage(1);
  };

  const totalPages = Math.ceil(total / pageSize);
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const activeFiltersCount = [status, situacaoCobranca, clienteNome.trim(), vencimentoDe, vencimentoAte, empresa, estabelecimento.trim(), tipoDocumento.trim(), tipoDocumentoCodigo.trim()].filter(Boolean).length;

  const handleGoToPage = () => {
    const n = parseInt(goToPageInput, 10);
    if (n >= 1 && n <= totalPages) { setPage(n); setGoToPageInput(''); }
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(null); setSortDir('asc'); }
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedItems = useMemo(() => {
    if (!sortKey) return items;
    return [...items].sort((a, b) => {
      const va = getSortValue(a, sortKey);
      const vb = getSortValue(b, sortKey);
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') cmp = va - vb;
      else cmp = String(va).localeCompare(String(vb), 'pt-BR');
      return sortDir === 'desc' ? -cmp : cmp;
    });
  }, [items, sortKey, sortDir]);

  const summary = useMemo(() => {
    const abertos = items.filter(t => t.status === 'ABERTO');
    const totalAberto = abertos.reduce((s, t) => s + t.saldo, 0);
    const vencidos = abertos.filter(t => (t.diasAtraso ?? 0) > 0);
    const totalVencido = vencidos.reduce((s, t) => s + t.saldo, 0);
    return { abertos: abertos.length, totalAberto, vencidos: vencidos.length, totalVencido };
  }, [items]);

  const handleExport = useCallback(() => {
    if (!items.length) { toast('Nenhum dado para exportar.'); return; }
    const header = ['Cliente', 'Documento', 'Vencimento', 'Dias Atraso', 'Valor', 'Saldo', 'Status', 'Situação', 'Empresa', 'Estabelecimento'];
    const rows = items.map(t => [
      t.cliente?.nome ?? '', t.numeroDocumento ?? '', t.vencimento ?? '', String(t.diasAtraso ?? 0),
      String(t.valor), String(t.saldo), t.status, t.situacaoCobranca ?? '', t.nomeEmpresa ?? '', t.estabelecimento ?? '',
    ]);
    const csv = [header, ...rows].map(r => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'titulos-japreceive.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Arquivo exportado com sucesso!');
  }, [items]);

  const pillBtn = clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar por nome do cliente..."
          searchValue={clienteNome}
          onSearchChange={(v) => { setClienteNome(v); setPage(1); }}
          customActions={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFiltersCollapsed((prev) => !prev)}
                className={pillBtn}
              >
                <Filter className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Filtros</span>
                {activeFiltersCount > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-4 rounded-full bg-japhub-gray-dark text-white text-[10px] font-bold px-1">
                    {activeFiltersCount}
                  </span>
                )}
                {filtersCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
              <button type="button" onClick={handleExport} className={pillBtn} title="Exportar CSV">
                <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Exportar</span>
              </button>
            </div>
          }
        />
      }
      filters={
        !filtersCollapsed ? (
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-japhub-gray-medium">Filtros aplicados automaticamente</span>
              <button type="button" onClick={handleClearFilters} className={pillBtn}>
                <X className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            </div>
            <div>
              <h3 className="text-sm font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Status e Situação</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">Status</label>
                  <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={INPUT_CLS}>
                    {STATUS_OPTIONS.map((opt) => <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">Sit. de cobrança</label>
                  <select value={situacaoCobranca} onChange={(e) => { setSituacaoCobranca(e.target.value); setPage(1); }} className={INPUT_CLS}>
                    {SITUACAO_OPTIONS.map((opt) => <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">Empresa</label>
                  <select value={empresa} onChange={(e) => { setEmpresa(e.target.value as 'MSM' | 'JAPURA' | ''); setPage(1); }} className={INPUT_CLS}>
                    <option value="">Todas</option>
                    <option value="MSM">MSM</option>
                    <option value="JAPURA">JAPURA</option>
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">Tipo de Doc</label>
                  <select value={tipoDocumentoCodigo} onChange={(e) => { setTipoDocumentoCodigo(e.target.value); setPage(1); }} disabled={loadingTipoDocumentoCodigoOptions} className={`${INPUT_CLS} disabled:opacity-60`}>
                    <option value="">Todos</option>
                    {tipoDocumentoCodigoOptions.map((code) => <option key={code} value={code}>{code}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Identificação do Cliente</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">Documento (CPF/CNPJ)</label>
                  <input
                    type="text"
                    value={tipoDocumento}
                    onChange={(e) => {
                      const input = e.target.value;
                      setTipoDocumento(/[a-zA-Z]/.test(input) ? input.toUpperCase() : applyCpfCnpjMask(input));
                      setPage(1);
                    }}
                    placeholder="CPF ou CNPJ"
                    className={INPUT_CLS}
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">Estabelecimento</label>
                  <input type="text" value={estabelecimento} onChange={(e) => { setEstabelecimento(e.target.value); setPage(1); }} placeholder="Ex.: 16" className={INPUT_CLS} />
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Período de Vencimento</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">De</label>
                  <input type="date" value={vencimentoDe} onChange={(e) => { setVencimentoDe(e.target.value); setPage(1); }} className={INPUT_CLS} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-sm text-japhub-gray-medium">Até</label>
                  <input type="date" value={vencimentoAte} onChange={(e) => { setVencimentoAte(e.target.value); setPage(1); }} className={INPUT_CLS} />
                </div>
              </div>
            </div>
          </div>
        ) : undefined
      }
    >
      {/* KPIs rápidos */}
      {!loading && items.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-info-50">
              <FileText className="w-4 h-4 text-info-700" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{total.toLocaleString('pt-BR')}</p>
              <p className="text-sm text-japhub-gray-medium truncate">Total de títulos</p>
            </div>
          </div>
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning-50">
              <Clock className="w-4 h-4 text-warning-700" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{summary.abertos}</p>
              <p className="text-sm text-japhub-gray-medium truncate">Em aberto</p>
            </div>
          </div>
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-error-50">
              <AlertTriangle className="w-4 h-4 text-error-700" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold tabular-nums text-error-700 leading-tight">{summary.vencidos}</p>
              <p className="text-sm text-japhub-gray-medium truncate">Vencidos</p>
            </div>
          </div>
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-success-50">
              <DollarSign className="w-4 h-4 text-success-700" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{formatCurrency(summary.totalAberto)}</p>
              <p className="text-sm text-japhub-gray-medium truncate">Saldo em aberto</p>
            </div>
          </div>
        </div>
      )}

      {/* Tabela */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <LoadingView inline />
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4">
              <FileText className="w-10 h-10 text-japhub-gray-medium/40 mb-3" />
              <p className="text-sm font-medium text-japhub-gray-dark">Nenhum título encontrado</p>
              <p className="text-sm text-japhub-gray-medium mt-1">Ajuste os filtros ou limpe a busca para ver resultados.</p>
            </div>
          ) : (
            <table className="w-full text-left min-w-[1000px]">
              <thead>
                <tr className="border-b border-zinc-300 bg-zinc-200/80">
                  {([
                    { key: 'cliente' as SortKey, label: 'Cliente', align: '' },
                    { key: 'documento' as SortKey, label: 'Documento', align: '' },
                    { key: 'empresa' as SortKey, label: 'Empresa', align: '' },
                    { key: 'vencimento' as SortKey, label: 'Vencimento', align: '' },
                    { key: 'atraso' as SortKey, label: 'Atraso', align: 'text-center' },
                    { key: 'valor' as SortKey, label: 'Valor', align: 'text-right' },
                    { key: 'saldo' as SortKey, label: 'Saldo', align: 'text-right' },
                    { key: 'status' as SortKey, label: 'Status', align: 'text-center' },
                    { key: 'situacao' as SortKey, label: 'Situação', align: 'text-center' },
                  ]).map((col) => (
                    <th
                      key={col.key}
                      className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', col.align)}
                      onClick={() => toggleSort(col.key)}
                    >
                      <span className={clsx('inline-flex items-center gap-1', col.align === 'text-right' ? 'justify-end' : col.align === 'text-center' ? 'justify-center' : '')}>
                        {col.label}
                        {sortKey === col.key ? (
                          sortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-30" />
                        )}
                      </span>
                    </th>
                  ))}
                  <th className="px-3 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-japhub-gray-light">
                {sortedItems.map((t) => {
                  const sb = statusBadge(t.status);
                  const atraso = diasAtrasoBadge(t.diasAtraso);
                  const StatusIcon = sb.icon;
                  return (
                    <tr
                      key={t.id}
                      className="group hover:bg-japhub-gray-light/50 transition-colors cursor-pointer"
                      onClick={() => setSelectedTitulo(t)}
                    >
                      <td className="px-3 py-2 max-w-[200px]">
                        <p className="text-sm font-medium text-japhub-black truncate" title={t.cliente?.nome ?? '—'}>
                          {t.cliente?.nome ?? '—'}
                        </p>
                        <p className="text-xs text-japhub-gray-medium truncate" title={t.doc ?? ''}>{t.doc ?? ''}</p>
                      </td>
                      <td className="px-3 py-2">
                        <p className="text-sm text-japhub-black tabular-nums">{t.numeroDocumento ?? '—'}</p>
                        <p className="text-xs text-japhub-gray-medium">{t.tipoDocumento ?? ''}</p>
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold bg-zinc-100 text-zinc-700 border-zinc-200">
                          {t.nomeEmpresa ?? '—'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">
                        {formatDate(t.vencimento)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {atraso ? (
                          <span className={clsx('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold tabular-nums', atraso.cls)}>
                            {atraso.label}
                          </span>
                        ) : (
                          <span className="text-xs text-japhub-gray-medium">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-sm font-medium text-japhub-black text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(t.valor)}
                      </td>
                      <td className="px-3 py-2 text-sm text-right tabular-nums whitespace-nowrap">
                        <span className={t.saldo > 0 ? 'font-semibold text-warning-700' : 'text-japhub-gray-medium'}>
                          {formatCurrency(t.saldo)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={clsx('inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-semibold', sb.bg)}>
                          <StatusIcon className="w-3 h-3" strokeWidth={2} />
                          {sb.label}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={clsx('inline-flex rounded border px-1.5 py-0.5 text-xs font-semibold', situacaoBadge(t.situacaoCobranca))}>
                          {t.situacaoCobranca ?? '—'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setSelectedTitulo(t); }}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-japhub-gray-medium/15 bg-white hover:bg-japhub-gray-light transition-colors opacity-0 group-hover:opacity-100"
                          aria-label={`Ver detalhes do título ${t.externalId ?? t.id}`}
                          title="Ver detalhes"
                        >
                          <Eye className="w-3.5 h-3.5 text-japhub-gray-medium" strokeWidth={2} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Paginação */}
        {!loading && total > 0 && (
          <div className="px-4 py-2.5 border-t border-japhub-gray-medium/12 bg-japhub-gray-light/40">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="text-sm text-japhub-gray-medium tabular-nums">
                Mostrando <span className="font-medium text-japhub-gray-dark">{start}–{end}</span> de{' '}
                <span className="font-medium text-japhub-gray-dark">{total.toLocaleString('pt-BR')}</span>
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="h-7 rounded-md border border-japhub-gray-medium/15 bg-white px-1.5 text-sm text-japhub-gray-dark focus-visible:outline-none"
                  aria-label="Linhas por página"
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <button
                  type="button" onClick={() => setPage(1)} disabled={page <= 1}
                  className="inline-flex items-center h-7 px-1.5 rounded-md border border-japhub-gray-medium/15 bg-white text-sm text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-40 disabled:pointer-events-none"
                  title="Primeira página"
                >
                  <ChevronLeft className="w-3 h-3" /><ChevronLeft className="w-3 h-3 -ml-1.5" />
                </button>
                <button
                  type="button" onClick={() => setPage(page - 1)} disabled={page <= 1}
                  className="inline-flex items-center h-7 px-2 rounded-md border border-japhub-gray-medium/15 bg-white text-sm text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-sm text-japhub-gray-medium px-2 tabular-nums whitespace-nowrap">
                  {page} / {totalPages || 1}
                </span>
                <button
                  type="button" onClick={() => setPage(page + 1)} disabled={page >= totalPages}
                  className="inline-flex items-center h-7 px-2 rounded-md border border-japhub-gray-medium/15 bg-white text-sm text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button" onClick={() => setPage(totalPages)} disabled={page >= totalPages}
                  className="inline-flex items-center h-7 px-1.5 rounded-md border border-japhub-gray-medium/15 bg-white text-sm text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-40 disabled:pointer-events-none"
                  title="Última página"
                >
                  <ChevronRight className="w-3 h-3" /><ChevronRight className="w-3 h-3 -ml-1.5" />
                </button>
                <form onSubmit={(e) => { e.preventDefault(); handleGoToPage(); }} className="flex items-center gap-1 ml-1">
                  <input
                    type="text" value={goToPageInput}
                    onChange={(e) => setGoToPageInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ir p/"
                    className="h-7 w-14 rounded-md border border-japhub-gray-medium/15 bg-white px-1.5 text-sm text-center text-japhub-gray-dark focus-visible:outline-none focus-visible:border-japhub-gray-dark"
                    aria-label="Ir para página"
                  />
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de detalhes */}
      {selectedTitulo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Fechar detalhes" className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedTitulo(null)} />
          <div className="relative w-full max-w-3xl bg-white rounded-xl overflow-hidden shadow-xl">
            {/* Header */}
            <div className="px-5 py-4 border-b border-japhub-gray-medium/15 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base font-bold text-japhub-black truncate">{selectedTitulo.cliente?.nome ?? 'Título'}</h3>
                  {(() => {
                    const sb = statusBadge(selectedTitulo.status);
                    const StatusIcon = sb.icon;
                    return (
                      <span className={clsx('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-sm font-medium shrink-0', sb.bg)}>
                        <StatusIcon className="w-3 h-3" strokeWidth={2} />
                        {sb.label}
                      </span>
                    );
                  })()}
                </div>
                <p className="text-sm text-japhub-gray-medium">
                  {selectedTitulo.numeroDocumento ?? selectedTitulo.externalId ?? selectedTitulo.id} • {selectedTitulo.tipoDocumento ?? ''}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedTitulo(null)} className="w-8 h-8 rounded-lg border border-japhub-gray-medium/15 bg-white hover:bg-japhub-gray-light flex items-center justify-center shrink-0" aria-label="Fechar">
                <X className="w-4 h-4 text-japhub-gray-medium" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Valores destaque */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="rounded-lg bg-japhub-gray-light/60 p-3 text-center">
                  <p className="text-sm text-japhub-gray-medium">Valor</p>
                  <p className="text-lg font-bold text-japhub-black tabular-nums">{formatCurrency(selectedTitulo.valor)}</p>
                </div>
                <div className="rounded-lg bg-japhub-gray-light/60 p-3 text-center">
                  <p className="text-sm text-japhub-gray-medium">Saldo</p>
                  <p className={clsx('text-lg font-bold tabular-nums', selectedTitulo.saldo > 0 ? 'text-warning-700' : 'text-success-700')}>
                    {formatCurrency(selectedTitulo.saldo)}
                  </p>
                </div>
                <div className="rounded-lg bg-japhub-gray-light/60 p-3 text-center">
                  <p className="text-sm text-japhub-gray-medium">Vencimento</p>
                  <p className="text-lg font-bold text-japhub-black tabular-nums">{formatDate(selectedTitulo.vencimento)}</p>
                </div>
                <div className="rounded-lg bg-japhub-gray-light/60 p-3 text-center">
                  <p className="text-sm text-japhub-gray-medium">Dias em atraso</p>
                  <p className={clsx('text-lg font-bold tabular-nums', (selectedTitulo.diasAtraso ?? 0) > 0 ? 'text-error-700' : 'text-success-700')}>
                    {selectedTitulo.diasAtraso ?? 0}
                  </p>
                </div>
              </div>

              {/* Informações do cliente */}
              <div className="rounded-lg border border-japhub-gray-medium/15 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Building2 className="w-4 h-4 text-japhub-gray-medium" />
                  <h4 className="text-sm font-semibold text-japhub-black">Dados do Cliente</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-japhub-gray-medium">Nome:</span>
                    <span className="ml-1 font-medium text-japhub-black">{selectedTitulo.cliente?.nome ?? '—'}</span>
                  </div>
                  <div>
                    <span className="text-japhub-gray-medium">CPF/CNPJ:</span>
                    <span className="ml-1 font-medium text-japhub-black tabular-nums">{selectedTitulo.cliente?.doc ?? selectedTitulo.doc ?? '—'}</span>
                  </div>
                  <div>
                    <span className="text-japhub-gray-medium">Empresa:</span>
                    <span className="ml-1 font-medium text-japhub-black">{selectedTitulo.nomeEmpresa ?? '—'}</span>
                  </div>
                  <div>
                    <span className="text-japhub-gray-medium">Estabelecimento:</span>
                    <span className="ml-1 font-medium text-japhub-black">{selectedTitulo.estabelecimento ?? '—'}</span>
                  </div>
                </div>
              </div>

              {/* Situação */}
              <div className="rounded-lg border border-japhub-gray-medium/15 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="w-4 h-4 text-japhub-gray-medium" />
                  <h4 className="text-sm font-semibold text-japhub-black">Situação do Título</h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const sb = statusBadge(selectedTitulo.status);
                    const StatusIcon = sb.icon;
                    return (
                      <span className={clsx('inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm font-medium', sb.bg)}>
                        <StatusIcon className="w-3.5 h-3.5" strokeWidth={2} />
                        {sb.label}
                      </span>
                    );
                  })()}
                  <span className={clsx('inline-flex rounded-md border px-2.5 py-1 text-sm font-medium', situacaoBadge(selectedTitulo.situacaoCobranca))}>
                    {selectedTitulo.situacaoCobranca ?? '—'}
                  </span>
                  {(selectedTitulo.diasAtraso ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-error-200 bg-error-50 text-error-700 px-2.5 py-1 text-sm font-bold tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {selectedTitulo.diasAtraso} dias em atraso
                    </span>
                  )}
                </div>
              </div>

              {/* Contato */}
              {selectedTitulo.contato && (
                <div className="rounded-lg border border-japhub-gray-medium/15 p-4">
                  <h4 className="text-sm font-semibold text-japhub-black mb-3">Contato</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    {selectedTitulo.contato.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-japhub-gray-medium shrink-0" />
                        <span className="text-japhub-black truncate">{selectedTitulo.contato.email}</span>
                      </div>
                    )}
                    {selectedTitulo.contato.telefone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-japhub-gray-medium shrink-0" />
                        <span className="text-japhub-black">{selectedTitulo.contato.telefone}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
