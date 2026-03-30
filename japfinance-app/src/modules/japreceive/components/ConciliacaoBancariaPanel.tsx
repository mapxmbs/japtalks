import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  PlayCircle,
  RefreshCw,
  Upload,
  TrendingUp,
  XCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { japreceiveApi, type JapReceiveConciliacaoItem, type JapReceiveConciliacaoLancamento } from '../../../services/japreceive/japreceiveApi';
import { ConciliacaoDetalheView } from './ConciliacaoDetalheView';

export function ConciliacaoBancariaPanel() {
  const [processando, setProcessando] = useState(false);
  const [acaoRapidaEmAndamento, setAcaoRapidaEmAndamento] = useState<string | null>(null);
  const [baixandoPdfId, setBaixandoPdfId] = useState<string | null>(null);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [empresa, setEmpresa] = useState<'JAPURA' | 'MSM'>('JAPURA');
  const [arquivoBancarioSelecionado, setArquivoBancarioSelecionado] = useState('');
  const [arquivoSistemaSelecionado, setArquivoSistemaSelecionado] = useState('');
  const [arquivoBancarioFile, setArquivoBancarioFile] = useState<File | null>(null);
  const [arquivoSistemaFile, setArquivoSistemaFile] = useState<File | null>(null);
  const [relatorioExpandido, setRelatorioExpandido] = useState<string | null>(null);
  const [historico, setHistorico] = useState<JapReceiveConciliacaoItem[]>([]);
  const [lancamentosByConciliacao, setLancamentosByConciliacao] = useState<Record<string, JapReceiveConciliacaoLancamento[]>>({});
  const [erroTela, setErroTela] = useState<string | null>(null);
  const [detalheConciliacaoId, setDetalheConciliacaoId] = useState<string | null>(null);
  const bancoInputRef = useRef<HTMLInputElement | null>(null);
  const sistemaInputRef = useRef<HTMLInputElement | null>(null);

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor);
  };

  const formatarData = (iso: string) =>
    new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  const semanaAtual = useMemo(() => {
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    const monday = new Date(now);
    monday.setDate(now.getDate() - diffToMonday);
    monday.setHours(0, 0, 0, 0);
    const friday = new Date(monday);
    friday.setDate(monday.getDate() + 4);
    return {
      inicio: monday.toISOString().slice(0, 10),
      fim: friday.toISOString().slice(0, 10),
    };
  }, []);

  const carregarHistorico = async () => {
    try {
      setErroTela(null);
      setCarregandoHistorico(true);
      const items = await japreceiveApi.getConciliacaoHistorico(empresa);
      setHistorico(items);
    } catch (e: any) {
      setErroTela(e?.response?.data?.message ?? e?.message ?? 'Erro ao carregar histórico de conciliação');
    } finally {
      setCarregandoHistorico(false);
    }
  };

  useEffect(() => {
    void carregarHistorico();
  }, [empresa]);

  const processarConciliacao = async () => {
    if (!arquivoBancarioFile || !arquivoSistemaFile) return;
    setProcessando(true);
    try {
      setErroTela(null);
      await japreceiveApi.createConciliacao({
        empresa,
        semanaInicio: semanaAtual.inicio,
        semanaFim: semanaAtual.fim,
        arquivoBancarioNome: arquivoBancarioFile.name,
        arquivoSistemaNome: arquivoSistemaFile.name,
        arquivoBancarioFile,
        arquivoSistemaFile,
      });
      await carregarHistorico();
      setArquivoBancarioSelecionado('');
      setArquivoSistemaSelecionado('');
      setArquivoBancarioFile(null);
      setArquivoSistemaFile(null);
    } catch (e: any) {
      setErroTela(e?.response?.data?.message ?? e?.message ?? 'Erro ao processar conciliação');
    } finally {
      setProcessando(false);
    }
  };

  const carregarLancamentos = async (id: string) => {
    const list = await japreceiveApi.getConciliacaoLancamentos(id, { status: 'TODOS' });
    setLancamentosByConciliacao((prev) => ({ ...prev, [id]: list }));
  };

  const toggleExpandirRelatorio = async (id: string) => {
    if (relatorioExpandido === id) {
      setRelatorioExpandido(null);
      return;
    }
    setRelatorioExpandido(id);
    if (!lancamentosByConciliacao[id]) {
      try {
        await carregarLancamentos(id);
      } catch (e: any) {
        setErroTela(e?.response?.data?.message ?? e?.message ?? 'Erro ao carregar lançamentos da conciliação');
      }
    }
  };

  const marcarLote = async (id: string, statusUsuario: 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE') => {
    const lancamentos = lancamentosByConciliacao[id] ?? [];
    const idsPendentes = lancamentos.filter((l) => l.statusUsuario === null).map((l) => l.id);
    if (idsPendentes.length === 0) return;
    setAcaoRapidaEmAndamento(`${id}:${statusUsuario}`);
    try {
      await japreceiveApi.marcarConciliacaoLancamentos(id, { ids: idsPendentes, statusUsuario });
      await carregarHistorico();
      await carregarLancamentos(id);
    } finally {
      setAcaoRapidaEmAndamento(null);
    }
  };

  const finalizar = async (id: string) => {
    const relatorio = historico.find((item) => item.id === id);
    if (!relatorio || relatorio.resumo.pendentes > 0) return;
    const confirmar = window.confirm(
      `Finalizar a conciliação de ${relatorio.empresa} (${relatorio.semanaInicio} até ${relatorio.semanaFim})?`
    );
    if (!confirmar) return;
    setAcaoRapidaEmAndamento(`${id}:finalizar`);
    try {
      await japreceiveApi.finalizarConciliacao(id);
      await carregarHistorico();
    } finally {
      setAcaoRapidaEmAndamento(null);
    }
  };

  const baixarPdf = async (id: string) => {
    setBaixandoPdfId(id);
    try {
      setErroTela(null);
      const blob = await japreceiveApi.downloadConciliacaoPdf(id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `conciliacao-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      setErroTela(e?.response?.data?.message ?? e?.message ?? 'Erro ao baixar PDF da conciliacao');
    } finally {
      setBaixandoPdfId(null);
    }
  };

  const ultimoRelatorio = historico[0];
  const existeHistorico = historico.length > 0;

  if (detalheConciliacaoId) {
    return (
      <div className="min-h-screen bg-[#F0EFEE] px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
        <div className="max-w-[1440px] mx-auto">
          <ConciliacaoDetalheView
            conciliacaoId={detalheConciliacaoId}
            onBack={() => setDetalheConciliacaoId(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0EFEE] px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Título movido para o header do FinanceLayout */}
        {erroTela && (
          <div className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
            {erroTela}
          </div>
        )}

      {/* Cards de Resumo do Último Relatório */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-[12px] text-[#827F7F] mb-1">Total Divergências</p>
              <p className="text-[24px] font-bold text-red-600">{ultimoRelatorio?.resumo?.divergentes ?? 0}</p>
            </div>
            <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-[12px] text-[#827F7F]">Última semana processada</p>
        </div>

        <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-[12px] text-[#827F7F] mb-1">Valores Divergentes</p>
              <p className="text-[24px] font-bold text-orange-600">{ultimoRelatorio?.resumo?.pendentes ?? 0}</p>
            </div>
            <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-[12px] text-[#827F7F]">Linhas com match parcial</p>
        </div>

        <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-[12px] text-[#827F7F] mb-1">Não Encontrados</p>
              <p className="text-[24px] font-bold text-yellow-600">{ultimoRelatorio?.resumo?.totalLancamentos ?? 0}</p>
            </div>
            <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-[12px] text-[#827F7F]">Apenas no extrato bancário</p>
        </div>

        <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-[12px] text-[#827F7F] mb-1">Impacto Financeiro</p>
              <p className="text-[20px] font-bold text-blue-600">
                {formatarMoeda(
                  ((ultimoRelatorio?.resumo?.confirmados ?? 0) + (ultimoRelatorio?.resumo?.estornos ?? 0)) * 100
                )}
              </p>
            </div>
            <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-[12px] text-[#827F7F]">Entrada total divergente</p>
        </div>
      </div>

      {/* Painel de Processamento */}
      <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-5 shadow-sm">
        <h2 className="text-[16px] font-bold text-black mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-blue-600" />
          Nova Conciliação Semanal
        </h2>
        <div className="mb-3">
          <label className="block text-[12px] font-semibold text-black mb-2">Empresa</label>
          <select
            value={empresa}
            onChange={(e) => setEmpresa(e.target.value as 'JAPURA' | 'MSM')}
            className="h-10 px-3 rounded-[12px] border border-[#F0EFEE] text-[13px] bg-white"
          >
            <option value="JAPURA">JAPURÁ</option>
            <option value="MSM">MSM</option>
          </select>
        </div>

        <div className="mb-4 rounded-[12px] border border-blue-100 bg-blue-50 px-4 py-3 text-[12px] text-blue-900">
          <p className="font-semibold">Semana de processamento sugerida</p>
          <p className="mt-1">
            De <strong>{semanaAtual.inicio}</strong> até <strong>{semanaAtual.fim}</strong>. Confirme se os dois arquivos enviados correspondem ao mesmo período.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Upload Extrato Bancário */}
          <div>
            <label className="block text-[12px] font-semibold text-black mb-2">
              1. Extrato Bancário (Google Drive)
            </label>
            <div className="border-2 border-dashed border-[#F0EFEE] rounded-[12px] p-4 text-center hover:border-blue-500 transition-colors cursor-pointer">
              <FileSpreadsheet className="w-8 h-8 text-[#827F7F] mx-auto mb-2" />
              <p className="text-[12px] font-medium text-black mb-1">
                {arquivoBancarioSelecionado || 'Clique para anexar extrato bancário'}
              </p>
              <p className="text-[12px] text-[#827F7F] mb-2">Formato: .xlsx ou .xls</p>
              <input
                ref={bancoInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setArquivoBancarioFile(f);
                  setArquivoBancarioSelecionado(f?.name ?? '');
                }}
              />
              <button 
                onClick={() => bancoInputRef.current?.click()}
                className="px-3 py-1.5 bg-blue-50 text-blue-600 text-[12px] font-semibold rounded-[12px] hover:bg-blue-100 transition-colors"
              >
                Anexar arquivo
              </button>
            </div>
            <p className="mt-2 text-[12px] text-[#827F7F]">
              {arquivoBancarioFile ? `Arquivo selecionado: ${arquivoBancarioFile.name}` : 'Nenhum arquivo bancário selecionado.'}
            </p>
          </div>

          {/* Upload Relatório Sistema */}
          <div>
            <label className="block text-[12px] font-semibold text-black mb-2">
              2. Relatório de Boletos (Sistema/ERP)
            </label>
            <div className="border-2 border-dashed border-[#F0EFEE] rounded-[12px] p-4 text-center hover:border-blue-500 transition-colors cursor-pointer">
              <FileText className="w-8 h-8 text-[#827F7F] mx-auto mb-2" />
              <p className="text-[12px] font-medium text-black mb-1">
                {arquivoSistemaSelecionado || 'Clique para anexar relatório do sistema'}
              </p>
              <p className="text-[12px] text-[#827F7F] mb-2">Formato: .xls</p>
              <input
                ref={sistemaInputRef}
                type="file"
                accept=".xls,.xlsx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setArquivoSistemaFile(f);
                  setArquivoSistemaSelecionado(f?.name ?? '');
                }}
              />
              <button 
                onClick={() => sistemaInputRef.current?.click()}
                className="px-3 py-1.5 bg-blue-50 text-blue-600 text-[12px] font-semibold rounded-[12px] hover:bg-blue-100 transition-colors"
              >
                Anexar arquivo
              </button>
            </div>
            <p className="mt-2 text-[12px] text-[#827F7F]">
              {arquivoSistemaFile ? `Arquivo selecionado: ${arquivoSistemaFile.name}` : 'Nenhum relatório do sistema selecionado.'}
            </p>
          </div>
        </div>

        {/* Fluxo Visual Compacto */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-[12px] p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-1 text-[12px] font-bold">
                1
              </div>
              <p className="text-[12px] font-semibold text-black">Extrato Bancário</p>
            </div>
            
            <div className="flex-1 flex items-center justify-center">
              <div className="h-0.5 w-full bg-blue-300"></div>
            </div>
            
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-1 text-[12px] font-bold">
                2
              </div>
              <p className="text-[12px] font-semibold text-black">Boletos ERP</p>
            </div>
            
            <div className="flex-1 flex items-center justify-center">
              <div className="h-0.5 w-full bg-blue-300"></div>
            </div>
            
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center mx-auto mb-1 text-[12px] font-bold">
                3
              </div>
              <p className="text-[12px] font-semibold text-black">Cruzamento</p>
            </div>
            
            <div className="flex-1 flex items-center justify-center">
              <div className="h-0.5 w-full bg-blue-300"></div>
            </div>
            
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center mx-auto mb-1 text-[12px] font-bold">
                4
              </div>
              <p className="text-[12px] font-semibold text-black">Relatório PDF</p>
            </div>
          </div>
        </div>

        {/* Botão de Processar */}
        <button
          onClick={processarConciliacao}
          disabled={!arquivoBancarioSelecionado || !arquivoSistemaSelecionado || processando}
          className={`w-full h-11 py-3 rounded-[12px] font-bold text-[16px] flex items-center justify-center gap-2 transition-all ${
            !arquivoBancarioFile || !arquivoSistemaFile || processando
              ? 'bg-[#F0EFEE] text-[#827F7F] cursor-not-allowed'
              : 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-md hover:shadow-lg'
          }`}
        >
          {processando ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Processando Conciliação...
            </>
          ) : (
            <>
              <PlayCircle className="w-5 h-5" />
              Processar Conciliação Semanal
            </>
          )}
        </button>

        {(!arquivoBancarioFile || !arquivoSistemaFile) && (
          <p className="mt-3 text-[12px] text-[#827F7F]">
            Para iniciar a conciliação, selecione o extrato bancário e o relatório do sistema.
          </p>
        )}
      </div>

      {/* Histórico de Relatórios */}
      <div className="bg-white rounded-[20px] border border-[#F0EFEE] shadow-sm">
        <div className="p-4 border-b border-[#F0EFEE]">
          <h2 className="text-[16px] font-bold text-black flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            Histórico de Conciliações
          </h2>
          <p className="text-[12px] text-[#827F7F] mt-1">Relatórios gerados semanalmente</p>
        </div>

        <div className="divide-y divide-[#F0EFEE]">
          {historico.map((relatorio) => (
            <div key={relatorio.id} className="p-4">
              {/* Cabeçalho do Relatório */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-bold text-black">
                      {relatorio.empresa} — {relatorio.semanaInicio} até {relatorio.semanaFim}
                    </h3>
                    <p className="text-[12px] text-[#827F7F] flex items-center gap-1">
                      {formatarData(relatorio.criadoEm)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-[12px] font-semibold rounded-full border border-green-200">
                      {relatorio.status === 'FINALIZADO' ? '✓ Concluído' : 'Em validação'}
                  </span>
                  <button
                    onClick={() => void toggleExpandirRelatorio(relatorio.id)}
                    className="px-3 py-1.5 bg-white border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[12px] font-medium rounded-[12px] transition-all flex items-center gap-1"
                  >
                    {relatorioExpandido === relatorio.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    {relatorioExpandido === relatorio.id ? 'Ocultar resumo' : 'Ações rápidas'}
                  </button>
                  <button
                    onClick={() => setDetalheConciliacaoId(relatorio.id)}
                    className="px-3 py-1.5 bg-white border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[12px] font-medium rounded-[12px] transition-all flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    Abrir detalhes
                  </button>
                  <button
                    onClick={() => relatorio.status === 'FINALIZADO' && void baixarPdf(relatorio.id)}
                    disabled={relatorio.status !== 'FINALIZADO' || baixandoPdfId === relatorio.id}
                    className={`px-3 py-1.5 text-[12px] font-semibold rounded-[12px] shadow-sm transition-all flex items-center gap-1 ${
                      relatorio.status === 'FINALIZADO' && baixandoPdfId !== relatorio.id
                        ? 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white'
                        : 'bg-[#F0EFEE] text-[#827F7F] cursor-not-allowed'
                    }`}
                  >
                    <Download className="w-3 h-3" />
                    {baixandoPdfId === relatorio.id
                      ? 'Baixando PDF...'
                      : relatorio.status === 'FINALIZADO'
                        ? 'Baixar PDF'
                        : 'PDF após finalização'}
                  </button>
                </div>
              </div>

              {/* Métricas Rápidas */}
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div className="bg-red-50 rounded-[12px] p-2 border border-red-100">
                  <p className="text-[12px] text-[#827F7F] mb-0.5">Total Divergências</p>
                  <p className="text-[20px] font-bold text-red-600">{relatorio.resumo.divergentes}</p>
                </div>
                <div className="bg-orange-50 rounded-[12px] p-2 border border-orange-100">
                  <p className="text-[12px] text-[#827F7F] mb-0.5">Pendentes</p>
                  <p className="text-[20px] font-bold text-orange-600">{relatorio.resumo.pendentes}</p>
                </div>
                <div className="bg-yellow-50 rounded-[12px] p-2 border border-yellow-100">
                  <p className="text-[12px] text-[#827F7F] mb-0.5">Confirmados</p>
                  <p className="text-[20px] font-bold text-yellow-600">{relatorio.resumo.confirmados}</p>
                </div>
              </div>

              {/* Detalhes Expandidos */}
              {relatorioExpandido === relatorio.id && (
                <div className="bg-[#F0EFEE] rounded-[12px] p-4 mt-3 space-y-3">
                  <div>
                    <h4 className="text-[12px] font-bold text-black mb-2">Ações rápidas</h4>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => void marcarLote(relatorio.id, 'CONFIRMADO')}
                        disabled={acaoRapidaEmAndamento !== null || relatorio.resumo.pendentes === 0}
                        className={`px-3 py-1.5 rounded-[12px] text-[12px] font-semibold ${
                          acaoRapidaEmAndamento !== null || relatorio.resumo.pendentes === 0
                            ? 'bg-green-200 text-green-800 cursor-not-allowed'
                            : 'bg-green-600 text-white'
                        }`}
                      >
                        Marcar pendentes como Confirmado
                      </button>
                      <button
                        onClick={() => void marcarLote(relatorio.id, 'ESTORNO')}
                        disabled={acaoRapidaEmAndamento !== null || relatorio.resumo.pendentes === 0}
                        className={`px-3 py-1.5 rounded-[12px] text-[12px] font-semibold ${
                          acaoRapidaEmAndamento !== null || relatorio.resumo.pendentes === 0
                            ? 'bg-yellow-200 text-yellow-800 cursor-not-allowed'
                            : 'bg-yellow-600 text-white'
                        }`}
                      >
                        Marcar pendentes como Estorno
                      </button>
                      <button
                        disabled={relatorio.resumo.pendentes > 0 || acaoRapidaEmAndamento !== null}
                        onClick={() => void finalizar(relatorio.id)}
                        className={`px-3 py-1.5 rounded-[12px] text-[12px] font-semibold ${
                          relatorio.resumo.pendentes > 0 || acaoRapidaEmAndamento !== null ? 'bg-gray-300 text-gray-600' : 'bg-blue-600 text-white'
                        }`}
                      >
                        Finalizar Conciliação
                      </button>
                    </div>
                    <p className="mt-2 text-[12px] text-[#827F7F]">
                      As ações rápidas atuam apenas sobre lançamentos pendentes. Para revisar item a item, abra os detalhes.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-[12px] font-bold text-black mb-2">Lançamentos (amostra)</h4>
                    <div className="space-y-1">
                      {(lancamentosByConciliacao[relatorio.id] ?? []).slice(0, 8).map((l) => (
                        <div key={l.id} className="bg-white rounded-[12px] p-2 border border-[#F0EFEE] text-[12px] flex items-center justify-between gap-2">
                          <span className="font-medium">{l.bancoNomeAba}</span>
                          <span className="text-[#827F7F]">{l.historicoBanco}</span>
                          <span className="font-semibold">{l.statusUsuario ?? 'PENDENTE'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
          {!carregandoHistorico && historico.length === 0 && (
            <div className="p-6 text-[13px] text-[#827F7F]">Nenhuma conciliação encontrada para a empresa selecionada.</div>
          )}
          {carregandoHistorico && (
            <div className="p-6 text-[13px] text-[#827F7F]">Carregando histórico...</div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
