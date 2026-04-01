import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, AlertTriangle, Filter } from 'lucide-react';
import { japreceiveApi, type JapReceiveConciliacaoItem, type JapReceiveConciliacaoLancamento } from '../../../services/japreceive/japreceiveApi';

interface Props {
  conciliacaoId: string;
  onBack: () => void;
}

type StatusFiltro = 'TODOS' | 'PENDENTE' | 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE';
type N8nStatusFiltro = 'TODOS' | 'CONCILIADO_SOMA' | 'CONCILIADO_EXATO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA';

function badgeStatus(s: JapReceiveConciliacaoLancamento['statusUsuario']) {
  if (s === 'CONFIRMADO') return 'bg-green-100 text-green-700';
  if (s === 'ESTORNO') return 'bg-yellow-100 text-yellow-700';
  if (s === 'DIVERGENTE') return 'bg-red-100 text-red-700';
  return 'bg-japhub-gray-light text-japhub-gray-dark';
}

function moneyFromCent(c: number): string {
  return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function badgeN8n(s?: JapReceiveConciliacaoLancamento['n8nStatus']) {
  if (s === 'CONCILIADO_SOMA' || s === 'CONCILIADO_EXATO') return 'bg-emerald-100 text-emerald-700';
  if (s === 'NAO_ENCONTRADO_NO_SISTEMA') return 'bg-orange-100 text-orange-700';
  if (s === 'DIVERGENTE_BANCO' || s === 'DIVERGENTE_SISTEMA') return 'bg-rose-100 text-rose-700';
  return 'bg-slate-100 text-slate-700';
}

export function ConciliacaoDetalheView({ conciliacaoId, onBack }: Props) {
  const [conciliacao, setConciliacao] = useState<JapReceiveConciliacaoItem | null>(null);
  const [lancamentos, setLancamentos] = useState<JapReceiveConciliacaoLancamento[]>([]);
  const [loading, setLoading] = useState(false);
  const [acaoEmAndamento, setAcaoEmAndamento] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const [fBanco, setFBanco] = useState<string>('');
  const [fStatus, setFStatus] = useState<StatusFiltro>('TODOS');
  const [fN8nStatus, setFN8nStatus] = useState<N8nStatusFiltro>('TODOS');
  const [fValor, setFValor] = useState<string>('');
  const [fTexto, setFTexto] = useState<string>('');
  const [fTipo, setFTipo] = useState<'AMBOS' | 'ENTRADA' | 'SAIDA'>('AMBOS');
  const [fDataDe, setFDataDe] = useState<string>('');
  const [fDataAte, setFDataAte] = useState<string>('');

  const bancos = useMemo(
    () => Array.from(new Set(lancamentos.map((x) => x.bancoNomeAba))).sort((a, b) => a.localeCompare(b)),
    [lancamentos]
  );

  const progresso = useMemo(() => {
    if (!conciliacao || conciliacao.resumo.totalLancamentos <= 0) return 0;
    return Math.round(((conciliacao.resumo.totalLancamentos - conciliacao.resumo.pendentes) / conciliacao.resumo.totalLancamentos) * 100);
  }, [conciliacao]);

  const selectableIds = useMemo(
    () => lancamentos.filter((item) => item.statusUsuario === null).map((item) => item.id),
    [lancamentos]
  );
  const selectedIds = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected]);
  const resumoN8n = useMemo(() => {
    const base = {
      CONCILIADO_SOMA: 0,
      CONCILIADO_EXATO: 0,
      DIVERGENTE_BANCO: 0,
      NAO_ENCONTRADO_NO_SISTEMA: 0,
      DIVERGENTE_SISTEMA: 0,
      SEM_STATUS: 0,
    };
    for (const l of lancamentos) {
      if (l.n8nStatus && l.n8nStatus in base) {
        base[l.n8nStatus]++;
      } else {
        base.SEM_STATUS++;
      }
    }
    return base;
  }, [lancamentos]);

  const loadHeader = useCallback(async () => {
    const c = await japreceiveApi.getConciliacaoById(conciliacaoId);
    setConciliacao(c);
  }, [conciliacaoId]);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setErro(null);
    try {
      const list = await japreceiveApi.getConciliacaoLancamentos(conciliacaoId, {
        ...(fBanco ? { banco: fBanco } : {}),
        status: fStatus,
        n8nStatus: fN8nStatus,
        ...(fValor ? { valor: Number(fValor.replace(',', '.')) } : {}),
        ...(fTexto ? { texto: fTexto } : {}),
        ...(fTipo ? { tipo: fTipo } : {}),
        ...(fDataDe ? { dataDe: fDataDe } : {}),
        ...(fDataAte ? { dataAte: fDataAte } : {}),
      });
      setLancamentos(list);
      setSelected({});
    } catch (e: any) {
      setErro(e?.response?.data?.message ?? e?.message ?? 'Erro ao carregar lançamentos');
    } finally {
      setLoading(false);
    }
  }, [conciliacaoId, fBanco, fStatus, fN8nStatus, fValor, fTexto, fTipo, fDataDe, fDataAte]);

  const limparFiltros = () => {
    setFBanco('');
    setFStatus('TODOS');
    setFN8nStatus('TODOS');
    setFValor('');
    setFTexto('');
    setFTipo('AMBOS');
    setFDataDe('');
    setFDataAte('');
  };

  useEffect(() => {
    void loadHeader();
  }, [loadHeader, conciliacaoId]);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const marcarSelecionados = async (statusUsuario: 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE') => {
    if (selectedIds.length === 0) return;
    setAcaoEmAndamento(true);
    try {
      await japreceiveApi.marcarConciliacaoLancamentos(conciliacaoId, { ids: selectedIds, statusUsuario });
      await loadHeader();
      await loadRows();
    } finally {
      setAcaoEmAndamento(false);
    }
  };

  const finalizar = async () => {
    if ((conciliacao?.resumo.pendentes ?? 0) > 0) return;
    const confirmar = window.confirm('Finalizar esta conciliação? Depois disso ela ficará marcada como concluída.');
    if (!confirmar) return;
    setAcaoEmAndamento(true);
    try {
      await japreceiveApi.finalizarConciliacao(conciliacaoId);
      await loadHeader();
    } finally {
      setAcaoEmAndamento(false);
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-sm text-japhub-gray-medium hover:text-japhub-gray-dark">
        <ArrowLeft className="w-4 h-4" /> Voltar para histórico
      </button>

      <div className="bg-white rounded-xl border border-japhub-gray-light p-4">
        <h3 className="text-2xl font-semibold text-japhub-gray-dark">Detalhe Completo da Conciliação</h3>
        <p className="text-sm text-japhub-gray-medium mt-1">
          {conciliacao?.empresa} | Semana {conciliacao?.semanaInicio} até {conciliacao?.semanaFim} | Status: {conciliacao?.status}
        </p>
        <div className="mt-3 grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
          <div className="rounded-lg bg-japhub-gray-light p-2">Total: <strong>{conciliacao?.resumo.totalLancamentos ?? 0}</strong></div>
          <div className="rounded-lg bg-green-50 p-2">Confirmados: <strong>{conciliacao?.resumo.confirmados ?? 0}</strong></div>
          <div className="rounded-lg bg-yellow-50 p-2">Estornos: <strong>{conciliacao?.resumo.estornos ?? 0}</strong></div>
          <div className="rounded-lg bg-red-50 p-2">Divergentes: <strong>{conciliacao?.resumo.divergentes ?? 0}</strong></div>
          <div className="rounded-lg bg-orange-50 p-2">Pendentes: <strong>{conciliacao?.resumo.pendentes ?? 0}</strong></div>
        </div>
        <div className="mt-3">
          <div className="h-2 bg-japhub-gray-light rounded-full overflow-hidden">
            <div className="h-full bg-blue-600" style={{ width: `${progresso}%` }} />
          </div>
          <p className="text-sm text-japhub-gray-medium mt-1">Progresso de validação: {progresso}%</p>
        </div>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2 text-sm">
          <div className="rounded-lg bg-emerald-50 p-2">Conciliado soma: <strong>{resumoN8n.CONCILIADO_SOMA}</strong></div>
          <div className="rounded-lg bg-green-50 p-2">Conciliado exato: <strong>{resumoN8n.CONCILIADO_EXATO}</strong></div>
          <div className="rounded-lg bg-red-50 p-2">Divergente banco: <strong>{resumoN8n.DIVERGENTE_BANCO}</strong></div>
          <div className="rounded-lg bg-orange-50 p-2">Não encontrado: <strong>{resumoN8n.NAO_ENCONTRADO_NO_SISTEMA}</strong></div>
          <div className="rounded-lg bg-rose-50 p-2">Divergente sistema: <strong>{resumoN8n.DIVERGENTE_SISTEMA}</strong></div>
          <div className="rounded-lg bg-slate-50 p-2">Sem status n8n: <strong>{resumoN8n.SEM_STATUS}</strong></div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-japhub-gray-light p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold"><Filter className="w-4 h-4" /> Filtros</div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <select value={fBanco} onChange={(e) => setFBanco(e.target.value)} className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20">
            <option value="">Todos os bancos</option>
            {bancos.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value as StatusFiltro)} className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20">
            <option value="TODOS">Todos</option>
            <option value="PENDENTE">Pendentes</option>
            <option value="CONFIRMADO">Confirmados</option>
            <option value="ESTORNO">Estornos</option>
            <option value="DIVERGENTE">Divergentes</option>
          </select>
          <select value={fN8nStatus} onChange={(e) => setFN8nStatus(e.target.value as N8nStatusFiltro)} className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20">
            <option value="TODOS">Status n8n (todos)</option>
            <option value="CONCILIADO_SOMA">CONCILIADO_SOMA</option>
            <option value="CONCILIADO_EXATO">CONCILIADO_EXATO</option>
            <option value="DIVERGENTE_BANCO">DIVERGENTE_BANCO</option>
            <option value="NAO_ENCONTRADO_NO_SISTEMA">NAO_ENCONTRADO_NO_SISTEMA</option>
            <option value="DIVERGENTE_SISTEMA">DIVERGENTE_SISTEMA</option>
          </select>
          <input value={fValor} onChange={(e) => setFValor(e.target.value)} placeholder="Valor (ex: 1005.88)" className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20" />
          <input value={fTexto} onChange={(e) => setFTexto(e.target.value)} placeholder="Buscar no histórico" className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20" />
          <select value={fTipo} onChange={(e) => setFTipo(e.target.value as 'AMBOS' | 'ENTRADA' | 'SAIDA')} className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20">
            <option value="AMBOS">Entradas e Saídas</option>
            <option value="ENTRADA">Só Entradas</option>
            <option value="SAIDA">Só Saídas</option>
          </select>
          <input type="date" value={fDataDe} onChange={(e) => setFDataDe(e.target.value)} className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20" />
          <input type="date" value={fDataAte} onChange={(e) => setFDataAte(e.target.value)} className="h-10 px-3 rounded-lg border border-japhub-gray-medium/20" />
          <button onClick={limparFiltros} className="h-10 rounded-lg border border-japhub-gray-medium/20 text-japhub-gray-medium text-sm inline-flex items-center justify-center">
            Limpar filtros
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-japhub-gray-light p-4">
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            onClick={() => void marcarSelecionados('CONFIRMADO')}
            disabled={selectedIds.length === 0 || acaoEmAndamento}
            className={`px-3 py-2 rounded-lg text-sm ${
              selectedIds.length === 0 || acaoEmAndamento ? 'bg-green-200 text-green-800 cursor-not-allowed' : 'bg-green-600 text-white'
            }`}
          >
            Marcar selecionados como Confirmado
          </button>
          <button
            onClick={() => void marcarSelecionados('ESTORNO')}
            disabled={selectedIds.length === 0 || acaoEmAndamento}
            className={`px-3 py-2 rounded-lg text-sm ${
              selectedIds.length === 0 || acaoEmAndamento ? 'bg-yellow-200 text-yellow-800 cursor-not-allowed' : 'bg-yellow-600 text-white'
            }`}
          >
            Marcar selecionados como Estorno
          </button>
          <button
            onClick={() => void marcarSelecionados('DIVERGENTE')}
            disabled={selectedIds.length === 0 || acaoEmAndamento}
            className={`px-3 py-2 rounded-lg text-sm ${
              selectedIds.length === 0 || acaoEmAndamento ? 'bg-red-200 text-red-800 cursor-not-allowed' : 'bg-red-600 text-white'
            }`}
          >
            Marcar selecionados como Divergente
          </button>
          <button
            disabled={(conciliacao?.resumo.pendentes ?? 1) > 0 || acaoEmAndamento}
            onClick={() => void finalizar()}
            className={`px-3 py-2 rounded-lg text-sm ${
              (conciliacao?.resumo.pendentes ?? 1) > 0 || acaoEmAndamento ? 'bg-japhub-gray-medium text-japhub-gray-dark' : 'bg-blue-600 text-white'
            }`}
          >
            Finalizar Conciliação
          </button>
        </div>

        <div className="mb-3 rounded-lg border border-japhub-gray-medium/20 bg-japhub-gray-light px-3 py-2 text-sm text-japhub-gray-medium">
          <strong>{lancamentos.length}</strong> lançamentos exibidos, <strong>{selectableIds.length}</strong> ainda pendentes e <strong>{selectedIds.length}</strong> selecionados.
        </div>

        {(conciliacao?.resumo.pendentes ?? 0) > 0 && (
          <div className="mb-3 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm text-orange-800">
            A conciliação só pode ser finalizada quando todos os lançamentos pendentes forem classificados.
          </div>
        )}

        {erro && <div className="mb-3 text-sm rounded-lg px-3 py-2 bg-red-50 text-red-700">{erro}</div>}
        {loading ? (
          <div className="text-sm text-japhub-gray-medium py-6">Carregando lançamentos...</div>
        ) : (
          <div className="overflow-auto rounded-lg border border-japhub-gray-light">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light">
                <tr>
                  <th className="p-2 text-left">
                    <input
                      type="checkbox"
                      checked={selectableIds.length > 0 && selectedIds.length === selectableIds.length}
                      onChange={(e) => {
                        const v = e.target.checked;
                        if (!v) setSelected({});
                        else setSelected(Object.fromEntries(selectableIds.map((id) => [id, true])));
                      }}
                    />
                  </th>
                  <th className="p-2 text-left">Banco</th>
                  <th className="p-2 text-left">Data</th>
                  <th className="p-2 text-left">Histórico Banco</th>
                  <th className="p-2 text-left">Histórico Sistema</th>
                  <th className="p-2 text-right">Entrada</th>
                  <th className="p-2 text-right">Saída</th>
                  <th className="p-2 text-left">Match</th>
                  <th className="p-2 text-left">Status n8n</th>
                  <th className="p-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {lancamentos.map((l) => (
                  <tr key={l.id} className="border-t border-japhub-gray-light">
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={!!selected[l.id]}
                        disabled={l.statusUsuario !== null || acaoEmAndamento}
                        onChange={(e) => setSelected((prev) => ({ ...prev, [l.id]: e.target.checked }))}
                      />
                    </td>
                    <td className="p-2">{l.bancoNomeAba}</td>
                    <td className="p-2">{l.dataBanco}</td>
                    <td className="p-2 max-w-[300px] truncate">{l.historicoBanco}</td>
                    <td className="p-2 max-w-[260px] truncate text-japhub-gray-medium">{l.historicoSistema ?? '—'}</td>
                    <td className="p-2 text-right">{l.entradaBancoCentavos > 0 ? moneyFromCent(l.entradaBancoCentavos) : '—'}</td>
                    <td className="p-2 text-right">{l.saidaBancoCentavos > 0 ? moneyFromCent(l.saidaBancoCentavos) : '—'}</td>
                    <td className="p-2">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-700">
                        {l.tipoMatch === 'EXATO' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                        {l.tipoMatch}
                      </span>
                    </td>
                    <td className="p-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-lg ${badgeN8n(l.n8nStatus)}`}>
                        {l.n8nStatus ?? '—'}
                      </span>
                    </td>
                    <td className="p-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-lg ${badgeStatus(l.statusUsuario)}`}>
                        {l.statusUsuario ?? 'PENDENTE'}
                      </span>
                    </td>
                  </tr>
                ))}
                {lancamentos.length === 0 && (
                  <tr>
                    <td className="p-4 text-japhub-gray-medium" colSpan={10}>Nenhum lançamento com os filtros atuais.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

