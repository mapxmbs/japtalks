import { useState } from 'react';
import {
  FileText,
  Upload,
  Download,
  PlayCircle,
  CheckCircle,
  AlertCircle,
  XCircle,
  Calendar,
  TrendingUp,
  FileSpreadsheet,
  Clock,
  Eye,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface RelatorioSemanal {
  id: number;
  semana: string;
  dataProcessamento: string;
  status: 'concluido' | 'processando' | 'erro';
  totalDivergencias: number;
  valoresDivergentes: number;
  naoEncontrados: number;
  impactoFinanceiro: {
    valoresDivergentesEntrada: number;
    valoresDivergentesSaida: number;
    naoEncontradosEntrada: number;
    naoEncontradosSaida: number;
  };
  arquivoBancario: string;
  arquivoSistema: string;
  pdfUrl?: string;
}

export function ConciliacaoBancariaPanel() {
  const [processando, setProcessando] = useState(false);
  const [arquivoBancarioSelecionado, setArquivoBancarioSelecionado] = useState('');
  const [arquivoSistemaSelecionado, setArquivoSistemaSelecionado] = useState('');
  const [relatorioExpandido, setRelatorioExpandido] = useState<number | null>(null);

  const relatoriosSemanais: RelatorioSemanal[] = [
    {
      id: 1,
      semana: 'Semana 17/02 - 23/02/2026',
      dataProcessamento: '23/02/2026 15:44:38',
      status: 'concluido',
      totalDivergencias: 140,
      valoresDivergentes: 46,
      naoEncontrados: 94,
      impactoFinanceiro: {
        valoresDivergentesEntrada: 523775.96,
        valoresDivergentesSaida: 242327.42,
        naoEncontradosEntrada: 772762.76,
        naoEncontradosSaida: 772328.31
      },
      arquivoBancario: 'Extrato_Bancario_Semana_07.xlsx',
      arquivoSistema: 'Boletos_Sistema_Semana_07.xls',
      pdfUrl: '/relatorios/conciliacao_semana_07.pdf'
    },
    {
      id: 2,
      semana: 'Semana 10/02 - 16/02/2026',
      dataProcessamento: '16/02/2026 18:22:15',
      status: 'concluido',
      totalDivergencias: 87,
      valoresDivergentes: 32,
      naoEncontrados: 55,
      impactoFinanceiro: {
        valoresDivergentesEntrada: 345620.50,
        valoresDivergentesSaida: 156890.25,
        naoEncontradosEntrada: 528945.80,
        naoEncontradosSaida: 445632.90
      },
      arquivoBancario: 'Extrato_Bancario_Semana_06.xlsx',
      arquivoSistema: 'Boletos_Sistema_Semana_06.xls',
      pdfUrl: '/relatorios/conciliacao_semana_06.pdf'
    },
    {
      id: 3,
      semana: 'Semana 03/02 - 09/02/2026',
      dataProcessamento: '09/02/2026 16:55:42',
      status: 'concluido',
      totalDivergencias: 103,
      valoresDivergentes: 41,
      naoEncontrados: 62,
      impactoFinanceiro: {
        valoresDivergentesEntrada: 412580.75,
        valoresDivergentesSaida: 189450.30,
        naoEncontradosEntrada: 645870.20,
        naoEncontradosSaida: 534290.15
      },
      arquivoBancario: 'Extrato_Bancario_Semana_05.xlsx',
      arquivoSistema: 'Boletos_Sistema_Semana_05.xls',
      pdfUrl: '/relatorios/conciliacao_semana_05.pdf'
    }
  ];

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor);
  };

  const processarConciliacao = () => {
    setProcessando(true);
    setTimeout(() => {
      setProcessando(false);
      alert('Conciliação processada com sucesso! PDF gerado.');
    }, 3000);
  };

  const gerarPDF = (relatorio: RelatorioSemanal) => {
    alert(`Gerando PDF para ${relatorio.semana}...`);
  };

  const ultimoRelatorio = relatoriosSemanais[0];

  return (
    <div className="min-h-screen bg-japhub-gray-light px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
      <div className="max-w-[1440px] mx-auto space-y-5">
        <header className="mb-1">
          <h1 className="text-3xl font-bold text-japhub-black">Conciliação</h1>
          <p className="text-sm text-japhub-gray-medium mt-1">Confronto entre extrato bancário e boletos do ERP</p>
        </header>

      {/* Cards de Resumo do Último Relatório */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-japhub-gray-light p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-japhub-gray-medium mb-1">Total Divergências</p>
              <p className="text-2xl font-bold text-red-600">{ultimoRelatorio.totalDivergencias}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-japhub-gray-medium">Última semana processada</p>
        </div>

        <div className="bg-white rounded-xl border border-japhub-gray-light p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-japhub-gray-medium mb-1">Valores Divergentes</p>
              <p className="text-2xl font-bold text-orange-600">{ultimoRelatorio.valoresDivergentes}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-japhub-gray-medium">Linhas com match parcial</p>
        </div>

        <div className="bg-white rounded-xl border border-japhub-gray-light p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-japhub-gray-medium mb-1">Não Encontrados</p>
              <p className="text-2xl font-bold text-yellow-600">{ultimoRelatorio.naoEncontrados}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-japhub-gray-medium">Apenas no extrato bancário</p>
        </div>

        <div className="bg-white rounded-xl border border-japhub-gray-light p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-japhub-gray-medium mb-1">Impacto Financeiro</p>
              <p className="text-xl font-bold text-blue-600">
                {formatarMoeda(
                  ultimoRelatorio.impactoFinanceiro.valoresDivergentesEntrada +
                  ultimoRelatorio.impactoFinanceiro.naoEncontradosEntrada
                )}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-japhub-gray-medium">Entrada total divergente</p>
        </div>
      </div>

      {/* Painel de Processamento */}
      <div className="bg-white rounded-xl border border-japhub-gray-light p-5 shadow-sm">
        <h2 className="text-base font-bold text-japhub-black mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-blue-600" />
          Nova Conciliação Semanal
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Upload Extrato Bancário */}
          <div>
            <label className="block text-xs font-semibold text-japhub-black mb-2">
              1. Extrato Bancário (Google Drive)
            </label>
            <div className="border-2 border-dashed border-japhub-gray-light rounded-lg p-4 text-center hover:border-blue-500 transition-colors cursor-pointer">
              <FileSpreadsheet className="w-8 h-8 text-japhub-gray-medium mx-auto mb-2" />
              <p className="text-xs font-medium text-japhub-black mb-1">
                {arquivoBancarioSelecionado || 'Clique para selecionar do Drive'}
              </p>
              <p className="text-xs text-japhub-gray-medium mb-2">Formato: .xlsx ou .xls</p>
              <button 
                onClick={() => setArquivoBancarioSelecionado('Extrato_Bancario_Semana_08.xlsx')}
                className="px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-semibold rounded-lg hover:bg-blue-100 transition-colors"
              >
                Buscar no Google Drive
              </button>
            </div>
          </div>

          {/* Upload Relatório Sistema */}
          <div>
            <label className="block text-xs font-semibold text-japhub-black mb-2">
              2. Relatório de Boletos (Sistema/ERP)
            </label>
            <div className="border-2 border-dashed border-japhub-gray-light rounded-lg p-4 text-center hover:border-blue-500 transition-colors cursor-pointer">
              <FileText className="w-8 h-8 text-japhub-gray-medium mx-auto mb-2" />
              <p className="text-xs font-medium text-japhub-black mb-1">
                {arquivoSistemaSelecionado || 'Clique para selecionar do Drive'}
              </p>
              <p className="text-xs text-japhub-gray-medium mb-2">Formato: .xls</p>
              <button 
                onClick={() => setArquivoSistemaSelecionado('Boletos_Sistema_Semana_08.xls')}
                className="px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-semibold rounded-lg hover:bg-blue-100 transition-colors"
              >
                Buscar no Google Drive
              </button>
            </div>
          </div>
        </div>

        {/* Fluxo Visual Compacto */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-1 text-xs font-bold">
                1
              </div>
              <p className="text-xs font-semibold text-japhub-black">Extrato Bancário</p>
            </div>
            
            <div className="flex-1 flex items-center justify-center">
              <div className="h-0.5 w-full bg-blue-300"></div>
            </div>
            
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-1 text-xs font-bold">
                2
              </div>
              <p className="text-xs font-semibold text-japhub-black">Boletos ERP</p>
            </div>
            
            <div className="flex-1 flex items-center justify-center">
              <div className="h-0.5 w-full bg-blue-300"></div>
            </div>
            
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center mx-auto mb-1 text-xs font-bold">
                3
              </div>
              <p className="text-xs font-semibold text-japhub-black">Cruzamento</p>
            </div>
            
            <div className="flex-1 flex items-center justify-center">
              <div className="h-0.5 w-full bg-blue-300"></div>
            </div>
            
            <div className="flex-1 text-center">
              <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center mx-auto mb-1 text-xs font-bold">
                4
              </div>
              <p className="text-xs font-semibold text-japhub-black">Relatório PDF</p>
            </div>
          </div>
        </div>

        {/* Botão de Processar */}
        <button
          onClick={processarConciliacao}
          disabled={!arquivoBancarioSelecionado || !arquivoSistemaSelecionado || processando}
          className={`w-full h-11 py-3 rounded-lg font-bold text-base flex items-center justify-center gap-2 transition-all ${
            !arquivoBancarioSelecionado || !arquivoSistemaSelecionado || processando
              ? 'bg-japhub-gray-light text-japhub-gray-medium cursor-not-allowed'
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
      </div>

      {/* Histórico de Relatórios */}
      <div className="bg-white rounded-xl border border-japhub-gray-light shadow-sm">
        <div className="p-4 border-b border-japhub-gray-light">
          <h2 className="text-base font-bold text-japhub-black flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            Histórico de Conciliações
          </h2>
          <p className="text-xs text-japhub-gray-medium mt-1">Relatórios gerados semanalmente</p>
        </div>

        <div className="divide-y divide-[#F0EFEE]">
          {relatoriosSemanais.map((relatorio) => (
            <div key={relatorio.id} className="p-4">
              {/* Cabeçalho do Relatório */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-japhub-black">{relatorio.semana}</h3>
                    <p className="text-xs text-japhub-gray-medium flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {relatorio.dataProcessamento}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full border border-green-200">
                    ✓ Concluído
                  </span>
                  <button
                    onClick={() => setRelatorioExpandido(relatorioExpandido === relatorio.id ? null : relatorio.id)}
                    className="px-3 py-1.5 bg-white border border-japhub-gray-light hover:bg-japhub-gray-light text-japhub-black text-xs font-medium rounded-lg transition-all flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    {relatorioExpandido === relatorio.id ? 'Ocultar' : 'Detalhes'}
                    {relatorioExpandido === relatorio.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={() => gerarPDF(relatorio)}
                    className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Baixar PDF
                  </button>
                </div>
              </div>

              {/* Métricas Rápidas */}
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div className="bg-red-50 rounded-lg p-2 border border-red-100">
                  <p className="text-xs text-japhub-gray-medium mb-0.5">Total Divergências</p>
                  <p className="text-xl font-bold text-red-600">{relatorio.totalDivergencias}</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-2 border border-orange-100">
                  <p className="text-xs text-japhub-gray-medium mb-0.5">Valores Divergentes</p>
                  <p className="text-xl font-bold text-orange-600">{relatorio.valoresDivergentes}</p>
                </div>
                <div className="bg-yellow-50 rounded-lg p-2 border border-yellow-100">
                  <p className="text-xs text-japhub-gray-medium mb-0.5">Não Encontrados</p>
                  <p className="text-xl font-bold text-yellow-600">{relatorio.naoEncontrados}</p>
                </div>
              </div>

              {/* Detalhes Expandidos */}
              {relatorioExpandido === relatorio.id && (
                <div className="bg-japhub-gray-light rounded-lg p-4 mt-3 space-y-3">
                  {/* Impacto Financeiro */}
                  <div>
                    <h4 className="text-xs font-bold text-japhub-black mb-2 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-blue-600" />
                      Impacto Financeiro
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                        <p className="text-xs text-japhub-gray-medium mb-1.5">Valores Divergentes</p>
                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-japhub-gray-medium">Entrada:</span>
                            <span className="text-xs font-bold text-green-600">
                              {formatarMoeda(relatorio.impactoFinanceiro.valoresDivergentesEntrada)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-japhub-gray-medium">Saída:</span>
                            <span className="text-xs font-bold text-red-600">
                              {formatarMoeda(relatorio.impactoFinanceiro.valoresDivergentesSaida)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                        <p className="text-xs text-japhub-gray-medium mb-1.5">Não Encontrado no Sistema</p>
                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-japhub-gray-medium">Entrada:</span>
                            <span className="text-xs font-bold text-green-600">
                              {formatarMoeda(relatorio.impactoFinanceiro.naoEncontradosEntrada)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-japhub-gray-medium">Saída:</span>
                            <span className="text-xs font-bold text-red-600">
                              {formatarMoeda(relatorio.impactoFinanceiro.naoEncontradosSaida)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Arquivos Processados */}
                  <div>
                    <h4 className="text-xs font-bold text-japhub-black mb-2 flex items-center gap-1">
                      <FileSpreadsheet className="w-3 h-3 text-blue-600" />
                      Arquivos Processados
                    </h4>
                    <div className="space-y-2">
                      <div className="bg-white rounded-lg p-2 border border-japhub-gray-light flex items-center gap-2">
                        <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-japhub-black">{relatorio.arquivoBancario}</p>
                          <p className="text-xs text-japhub-gray-medium">Extrato Bancário</p>
                        </div>
                      </div>
                      <div className="bg-white rounded-lg p-2 border border-japhub-gray-light flex items-center gap-2">
                        <FileText className="w-4 h-4 text-green-600" />
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-japhub-black">{relatorio.arquivoSistema}</p>
                          <p className="text-xs text-japhub-gray-medium">Relatório do Sistema</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}
