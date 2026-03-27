import { useState, useMemo, useEffect } from 'react';
import { FileSpreadsheet, FileText, Download, X, Eye, Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { OverlayModal } from '../ui/OverlayModal';
import { PaymentRequest } from '../../services/types';
import { exportToExcel, exportToPDF, ReportOptions } from '../../utils/reportExport';
import { formatCurrencyBRL } from '../../utils/transformers';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ReportGeneratorProps {
  data: PaymentRequest[];
  isOpen: boolean;
  onClose: () => void;
  defaultOptions?: ReportOptions;
  fetchAllData?: () => Promise<PaymentRequest[]>;
}

export const ReportGenerator = ({
  data,
  isOpen,
  onClose,
  defaultOptions = {},
  fetchAllData,
}: ReportGeneratorProps) => {
  const [exportFormat, setExportFormat] = useState<'excel' | 'pdf'>('excel');
  const [isExporting, setIsExporting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [title, setTitle] = useState(defaultOptions.title || 'Relatório de Solicitações');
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
      };

      if (exportFormat === 'excel') {
        await exportToExcel(dataToExport, 'listagem', options);
      } else {
        await exportToPDF(dataToExport, 'listagem', options);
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
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Gerar Relatório Completo">
      <div className="space-y-6">
        {/* Informação sobre o relatório */}
        <div className="rounded-lg border border-info-200 bg-info-50 p-4">
          <div className="text-sm text-info-700">
            <strong>Relatório Completo:</strong> Este relatório inclui todas as informações disponíveis:
            <ul className="list-disc list-inside mt-2 space-y-1 text-xs">
              <li>Listagem completa com todos os dados (incluindo data de vencimento)</li>
              <li>Resumo executivo com métricas gerais</li>
              <li>Análise por status</li>
              <li>Análise por centro de custo</li>
              <li>Análise por fornecedor</li>
              <li>Fluxo de caixa</li>
            </ul>
          </div>
        </div>

        {/* Formato de Exportação */}
        <div>
          <label className="block text-sm font-semibold text-japhub-text mb-2">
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
              <div className="font-medium text-sm text-japhub-text">Excel (.xlsx)</div>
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
              <div className="font-medium text-sm text-japhub-text">PDF (.pdf)</div>
              <div className="text-xs text-japhub-gray-medium mt-1">
                Documento para impressão e compartilhamento
              </div>
            </button>
          </div>
        </div>

        {/* Opções */}
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-japhub-text">
            Título do Relatório
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
            placeholder="Relatório de Solicitações"
          />
        </div>

        {/* Prévia */}
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-japhub-text">Prévia dos Dados</h3>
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
              <div className="font-semibold text-japhub-text">{preview.total.toLocaleString('pt-BR')}</div>
            </div>
            <div>
              <div className="text-japhub-gray-medium text-xs">Valor Total</div>
              <div className="font-semibold text-japhub-text">{formatCurrencyBRL(preview.totalAmount)}</div>
            </div>
            <div>
              <div className="text-japhub-gray-medium text-xs">Valor Médio</div>
              <div className="font-semibold text-japhub-text">{formatCurrencyBRL(preview.averageAmount)}</div>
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
                    <div className="font-medium text-japhub-text">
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
            <strong>Nota:</strong> O relatório completo será gerado com base em todos os {reportData.length.toLocaleString('pt-BR')} registro(s) 
            do período filtrado. {fetchAllData ? 'Todos os dados do período serão incluídos, mesmo que não estejam visíveis na tela.' : 'Certifique-se de que os filtros aplicados estão corretos.'}
            <br />
            <br />
            <strong>Conteúdo do relatório:</strong>
            <br />• Excel: 6 abas (Listagem Completa, Resumo Executivo, Por Status, Por Centro de Custo, Por Fornecedor, Fluxo de Caixa)
            <br />• PDF: 5 páginas com todas as análises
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
