import { useState, useMemo, useEffect } from 'react';
import { FileSpreadsheet, FileText, Download, X, Eye, Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { OverlayModal } from '../ui/OverlayModal';
import { PaymentRequest } from '../../services/types';
import { exportToExcel, exportToPDF, ReportType, ReportOptions } from '../../utils/reportExport';
import { formatCurrencyBRL } from '../../utils/transformers';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ReportGeneratorProps {
  data: PaymentRequest[];
  isOpen: boolean;
  onClose: () => void;
  defaultReportType?: ReportType;
  defaultOptions?: ReportOptions;
  fetchAllData?: () => Promise<PaymentRequest[]>;
}

const REPORT_TYPES: Array<{ value: ReportType; label: string; description: string }> = [
  {
    value: 'listagem',
    label: 'Listagem Completa',
    description: 'Todas as solicitações com todos os dados',
  },
  {
    value: 'resumo',
    label: 'Resumo Executivo',
    description: 'Totais, médias e contagens gerais',
  },
  {
    value: 'por_status',
    label: 'Por Status',
    description: 'Agrupado por status das solicitações',
  },
  {
    value: 'por_centro_custo',
    label: 'Por Centro de Custo',
    description: 'Agrupado por centro de custo',
  },
  {
    value: 'por_fornecedor',
    label: 'Por Fornecedor',
    description: 'Agrupado por fornecedor/empresa',
  },
  {
    value: 'fluxo_caixa',
    label: 'Fluxo de Caixa',
    description: 'Previsão de pagamentos por período',
  },
  {
    value: 'personalizado',
    label: 'Personalizado',
    description: 'Combine múltiplos filtros e colunas',
  },
];

export const ReportGenerator = ({
  data,
  isOpen,
  onClose,
  defaultReportType = 'listagem',
  defaultOptions = {},
  fetchAllData,
}: ReportGeneratorProps) => {
  const [reportType, setReportType] = useState<ReportType>(defaultReportType);
  const [exportFormat, setExportFormat] = useState<'excel' | 'pdf'>('excel');
  const [isExporting, setIsExporting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [title, setTitle] = useState(defaultOptions.title || 'Relatório de Solicitações');
  const [includeSummary, setIncludeSummary] = useState(defaultOptions.includeSummary ?? true);
  const [reportData, setReportData] = useState<PaymentRequest[]>(data);

  // Atualizar dados quando props mudarem
  useEffect(() => {
    setReportData(data);
  }, [data]);

  // Buscar todos os dados quando o modal abrir (se fetchAllData estiver disponível)
  useEffect(() => {
    if (isOpen && fetchAllData) {
      setIsLoadingData(true);
      fetchAllData()
        .then((allData) => {
          setReportData(allData);
        })
        .catch((error) => {
          console.error('Erro ao buscar todos os dados para relatório:', error);
          // Em caso de erro, usar os dados já disponíveis
        })
        .finally(() => {
          setIsLoadingData(false);
        });
    }
  }, [isOpen, fetchAllData]);

  const preview = useMemo(() => {
    if (reportData.length === 0) {
      return {
        total: 0,
        totalAmount: 0,
        averageAmount: 0,
        pending: 0,
        completed: 0,
        rejected: 0,
      };
    }

    const total = reportData.length;
    const totalAmount = reportData.reduce((sum, r) => sum + r.grossAmount, 0);
    const averageAmount = total > 0 ? totalAmount / total : 0;

    const pending = reportData.filter((r) =>
      ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED'].includes(r.status)
    ).length;

    const completed = reportData.filter((r) => ['PAID', 'CLOSED'].includes(r.status)).length;

    const rejected = reportData.filter((r) =>
      ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'].includes(r.status)
    ).length;

    return { total, totalAmount, averageAmount, pending, completed, rejected };
  }, [reportData]);

  const handleExport = async () => {
    // Garantir que temos todos os dados antes de exportar
    let dataToExport = reportData;
    
    if (fetchAllData && reportData.length < 100) {
      // Se temos poucos dados e há função de busca, buscar todos
      setIsLoadingData(true);
      try {
        dataToExport = await fetchAllData();
        setReportData(dataToExport);
      } catch (error) {
        console.error('Erro ao buscar todos os dados:', error);
        // Continuar com os dados já disponíveis
      } finally {
        setIsLoadingData(false);
      }
    }

    if (dataToExport.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    setIsExporting(true);
    try {
      const options: ReportOptions = {
        title,
        includeSummary,
        groupBy: reportType === 'por_status' ? 'status' :
                reportType === 'por_centro_custo' ? 'costCenter' :
                reportType === 'por_fornecedor' ? 'supplier' : undefined,
      };

      if (exportFormat === 'excel') {
        await exportToExcel(dataToExport, reportType, options);
      } else {
        await exportToPDF(dataToExport, reportType, options);
      }

      onClose();
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      alert('Erro ao gerar relatório. Tente novamente.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Gerar Relatório">
      <div className="space-y-6">
        {/* Tipo de Relatório */}
        <div>
          <label className="block text-sm font-semibold text-japhub-black mb-2">
            Tipo de Relatório
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {REPORT_TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => setReportType(type.value)}
                className={`p-3 rounded-lg border-2 text-left transition-all ${
                  reportType === type.value
                    ? 'border-japhub-gray-dark bg-japhub-gray-light'
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <div className="font-medium text-sm text-japhub-black">{type.label}</div>
                <div className="text-xs text-japhub-gray-medium mt-1">{type.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Formato de Exportação */}
        <div>
          <label className="block text-sm font-semibold text-japhub-black mb-2">
            Formato
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setExportFormat('excel')}
              className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                exportFormat === 'excel'
                  ? 'border-info-500 bg-info-50'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <FileSpreadsheet className="h-6 w-6 mx-auto mb-2 text-info-600" />
              <div className="font-medium text-sm text-japhub-black">Excel (.xlsx)</div>
              <div className="text-xs text-japhub-gray-medium mt-1">
                Planilha com formatação e múltiplas abas
              </div>
            </button>
            <button
              type="button"
              onClick={() => setExportFormat('pdf')}
              className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                exportFormat === 'pdf'
                  ? 'border-info-500 bg-info-50'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <FileText className="h-6 w-6 mx-auto mb-2 text-info-600" />
              <div className="font-medium text-sm text-japhub-black">PDF (.pdf)</div>
              <div className="text-xs text-japhub-gray-medium mt-1">
                Documento para impressão e compartilhamento
              </div>
            </button>
          </div>
        </div>

        {/* Opções */}
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-japhub-black">
            Título do Relatório
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
            placeholder="Relatório de Solicitações"
          />

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSummary}
              onChange={(e) => setIncludeSummary(e.target.checked)}
              className="rounded border-neutral-300 text-info-600 focus:ring-info-500"
            />
            <span className="text-sm text-japhub-black">Incluir resumo executivo</span>
          </label>
        </div>

        {/* Prévia */}
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-japhub-black">Prévia dos Dados</h3>
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="text-xs text-info-600 hover:text-info-700 flex items-center gap-1"
            >
              <Eye className="h-3.5 w-3.5" />
              {showPreview ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            <div>
              <div className="text-japhub-gray-medium text-xs">Total de Registros</div>
              <div className="font-semibold text-japhub-black">{preview.total.toLocaleString('pt-BR')}</div>
            </div>
            <div>
              <div className="text-japhub-gray-medium text-xs">Valor Total</div>
              <div className="font-semibold text-japhub-black">{formatCurrencyBRL(preview.totalAmount)}</div>
            </div>
            <div>
              <div className="text-japhub-gray-medium text-xs">Valor Médio</div>
              <div className="font-semibold text-japhub-black">{formatCurrencyBRL(preview.averageAmount)}</div>
            </div>
            <div>
              <div className="text-japhub-gray-medium text-xs">Pendentes</div>
              <div className="font-semibold text-info-600">{preview.pending}</div>
            </div>
            <div>
              <div className="text-japhub-gray-medium text-xs">Concluídas</div>
              <div className="font-semibold text-success-600">{preview.completed}</div>
            </div>
            <div>
              <div className="text-japhub-gray-medium text-xs">Reprovadas</div>
              <div className="font-semibold text-error-600">{preview.rejected}</div>
            </div>
          </div>

          {isLoadingData && (
            <div className="mt-4 pt-4 border-t border-neutral-200">
              <div className="text-xs text-info-600 flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Carregando todos os dados do período filtrado...
              </div>
            </div>
          )}

          {showPreview && reportData.length > 0 && (
            <div className="mt-4 pt-4 border-t border-neutral-200">
              <div className="text-xs text-japhub-gray-medium mb-2">
                Primeiros 5 registros:
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {reportData.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="text-xs p-2 bg-white rounded border border-neutral-200"
                  >
                    <div className="font-medium text-japhub-black">
                      {item.id.slice(-8).toUpperCase()} - {formatCurrencyBRL(item.grossAmount)}
                    </div>
                    <div className="text-japhub-gray-medium">
                      {item.requester?.name || 'N/A'} • {item.supplierName || 'N/A'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Informações */}
        <div className="rounded-lg border border-info-200 bg-info-50 p-3">
          <div className="text-xs text-info-700">
            <strong>Nota:</strong> O relatório será gerado com base em todos os {reportData.length.toLocaleString('pt-BR')} registro(s) 
            do período filtrado. {fetchAllData ? 'Todos os dados do período serão incluídos, mesmo que não estejam visíveis na tela.' : 'Certifique-se de que os filtros aplicados estão corretos.'}
          </div>
        </div>

        {/* Ações */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200">
          <Button variant="secondary" onClick={onClose} disabled={isExporting}>
            Cancelar
          </Button>
          <Button
            onClick={handleExport}
            disabled={isExporting || isLoadingData || reportData.length === 0}
            isLoading={isExporting || isLoadingData}
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Gerando...' : 'Gerar Relatório'}
          </Button>
        </div>
      </div>
    </OverlayModal>
  );
};
