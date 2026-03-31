import { useState, useRef, useCallback } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Upload,
  Clipboard,
  AlertCircle,
  Loader2,
  Building2,
  User,
  ClipboardList,
  Paperclip,
  Info,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { CurrencyInput } from '../ui/CurrencyInput';
import { UploadedFile } from '../ui/FileUpload';
import { parseLinhaDigitavel } from '../../utils/barcodeParser';
import { extractTextFromPDF } from '../../utils/pdfTextExtractor';
import { parseISSGuiaFromText, enhanceWithBarcodeData } from '../../utils/issGuiaParser';
import { filesApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';

// Tipos de ISS
export type ISSType = 'ISS_PROPRIO' | 'ISS_RETIDO';
export type ISSPessoaTipo = 'PF' | 'PJ';

export interface ISSGuideItem {
  id: string;
  competenciaMes: number;
  competenciaAno: number;
  valor: number;
  vencimento: string;
  linhaDigitavel?: string;
  pessoaTipo?: ISSPessoaTipo; // PF ou PJ - apenas para ISS_PROPRIO
  expenseUnitId?: string; // Unidade de despesa
  anexos: UploadedFile[];
}

interface ExpenseUnit {
  id: string;
  name: string;
  code?: string;
}

interface ISSGuidesListProps {
  issType: ISSType;
  guias: ISSGuideItem[];
  onChange: (guias: ISSGuideItem[]) => void;
  expenseUnits?: ExpenseUnit[]; // Lista de unidades de despesa disponíveis
}

// Meses para formatação na descrição
const MESES_LABELS = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export const ISSGuidesList = ({
  issType,
  guias,
  onChange,
  expenseUnits = [],
}: ISSGuidesListProps) => {
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState('');
  const [isProcessingPDF, setIsProcessingPDF] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  // Competência padrão: mês anterior (usado ao criar novas guias)
  const hoje = new Date();
  const mesAnterior = hoje.getMonth() === 0 ? 12 : hoje.getMonth();
  const anoCompetencia = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();

  // Adicionar nova guia
  const addGuia = useCallback(() => {
    const novaGuia: ISSGuideItem = {
      id: `guia-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      competenciaMes: mesAnterior,
      competenciaAno: anoCompetencia,
      valor: 0,
      vencimento: '',
      pessoaTipo: issType === 'ISS_PROPRIO' ? 'PJ' : undefined, // Padrão PJ para ISS Próprio
      anexos: [],
    };
    onChange([...guias, novaGuia]);
    
    // Scroll para nova linha
    setTimeout(() => {
      const lastRow = tableRef.current?.querySelector('tbody tr:last-child');
      lastRow?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  }, [guias, onChange, mesAnterior, anoCompetencia]);

  // Remover guia
  const removeGuia = (id: string) => {
    onChange(guias.filter(g => g.id !== id));
  };

  // Atualizar guia
  const updateGuia = (id: string, updates: Partial<ISSGuideItem>) => {
    onChange(guias.map(g => g.id === id ? { ...g, ...updates } : g));
  };

  // Processar linha digitável
  const processarLinhaDigitavel = (id: string, linha: string) => {
    updateGuia(id, { linhaDigitavel: linha });
    
    if (linha.replace(/[\s.\-]/g, '').length >= 47) {
      const parsed = parseLinhaDigitavel(linha);
      
      if (parsed.isValid) {
        const updates: Partial<ISSGuideItem> = {};
        
        if (parsed.valor && parsed.valor > 0) {
          updates.valor = parsed.valor;
          toast.success(`Valor extraído: R$ ${parsed.valor.toFixed(2).replace('.', ',')}`, { duration: 2000 });
        }
        
        if (parsed.vencimento) {
          updates.vencimento = parsed.vencimento;
          toast.success('Vencimento extraído automaticamente', { duration: 2000 });
        }
        
        if (Object.keys(updates).length > 0) {
          updateGuia(id, updates);
        }
      }
    }
  };

  // Processar colagem em massa
  const processarColagemEmMassa = () => {
    const linhas = bulkPasteText.split('\n').filter(l => l.trim().length > 0);
    
    if (linhas.length === 0) {
      toast.error('Nenhuma linha digitável encontrada');
      return;
    }

    let sucessos = 0;
    const novasGuias: ISSGuideItem[] = [];

    linhas.forEach(linha => {
      const parsed = parseLinhaDigitavel(linha.trim());
      
      const novaGuia: ISSGuideItem = {
        id: `guia-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        competenciaMes: mesAnterior,
        competenciaAno: anoCompetencia,
        valor: parsed.valor || 0,
        vencimento: parsed.vencimento || '',
        linhaDigitavel: linha.trim(),
        pessoaTipo: issType === 'ISS_PROPRIO' ? 'PJ' : undefined,
        anexos: [],
      };
      
      novasGuias.push(novaGuia);
      if (parsed.isValid) sucessos++;
    });

    onChange([...guias, ...novasGuias]);
    toast.success(`${sucessos} guia(s) adicionada(s)`);

    setBulkPasteText('');
    setShowBulkPaste(false);
  };

  // Upload de arquivo para uma guia
  const handleFileUpload = async (guiaId: string, file: File) => {
    try {
      const uploadedFile = await filesApi.upload(file);
      onChange(guias.map(g => {
        if (g.id === guiaId) {
          return { ...g, anexos: [...g.anexos, uploadedFile] };
        }
        return g;
      }));
      toast.success('Arquivo anexado');
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao anexar arquivo');
    }
  };

  // Processar PDF e criar guia automaticamente
  const handlePDFUpload = async (file: File) => {
    if (!file.type.includes('pdf')) {
      toast.error('Por favor, selecione um arquivo PDF');
      return;
    }

    setIsProcessingPDF(true);
    const toastId = toast.loading('Processando PDF...');

    try {
      // 1. Extrair texto do PDF
      const pdfResult = await extractTextFromPDF(file);
      
      if (!pdfResult.success) {
        toast.error(`Erro ao ler PDF: ${pdfResult.error}`, { id: toastId });
        return;
      }

      // 2. Parsear os dados da guia
      let guiaData = parseISSGuiaFromText(pdfResult.text);
      
      // 3. Tentar complementar com dados do código de barras se houver
      if (guiaData.linhaDigitavel) {
        guiaData = enhanceWithBarcodeData(guiaData, (linha) => {
          const parsed = parseLinhaDigitavel(linha);
          return { valor: parsed.valor, vencimento: parsed.vencimento };
        });
      }

      // 4. Fazer upload do arquivo
      const uploadedFile = await filesApi.upload(file);

      // 5. Criar nova guia com os dados extraídos
      const novaGuia: ISSGuideItem = {
        id: `guia-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        competenciaMes: guiaData.competenciaMes || mesAnterior,
        competenciaAno: guiaData.competenciaAno || anoCompetencia,
        valor: guiaData.valor || 0,
        vencimento: guiaData.vencimento || '',
        linhaDigitavel: guiaData.linhaDigitavel || '',
        pessoaTipo: issType === 'ISS_PROPRIO' ? 'PJ' : undefined,
        anexos: [uploadedFile],
      };

      onChange([...guias, novaGuia]);

      // 6. Feedback ao usuário
      const camposExtraidos: string[] = [];
      if (guiaData.competenciaMes && guiaData.competenciaAno) camposExtraidos.push('competência');
      if (guiaData.valor) camposExtraidos.push('valor');
      if (guiaData.vencimento) camposExtraidos.push('vencimento');
      if (guiaData.linhaDigitavel) camposExtraidos.push('linha digitável');

      if (camposExtraidos.length > 0) {
        toast.success(
          `Guia adicionada! Extraídos: ${camposExtraidos.join(', ')}. ` + 
          `(Confiança: ${guiaData.confidence}%)`,
          { id: toastId, duration: 4000 }
        );
      } else {
        toast.success(
          'Guia adicionada. Não foi possível extrair dados automaticamente - preencha manualmente.',
          { id: toastId, duration: 4000 }
        );
      }

      // Scroll para nova linha
      setTimeout(() => {
        const lastRow = tableRef.current?.querySelector('tbody tr:last-child');
        lastRow?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);

    } catch (error) {
      console.error('Erro ao processar PDF:', error);
      toast.error('Erro ao processar PDF', { id: toastId });
    } finally {
      setIsProcessingPDF(false);
      // Limpar input
      if (pdfInputRef.current) {
        pdfInputRef.current.value = '';
      }
    }
  };

  // Calcular total
  const total = guias.reduce((sum, g) => sum + (g.valor || 0), 0);

  return (
    <div className="space-y-4 p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-amber-900 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 shrink-0 text-amber-800" aria-hidden />
            Guias de {issType === 'ISS_PROPRIO' ? 'ISS Próprio' : 'ISS Retido'}
          </h4>
          <p className="text-xs text-amber-700 mt-0.5">
            {issType === 'ISS_PROPRIO' 
              ? 'Adicione as guias de ISS a recolher (próprio)'
              : 'Adicione as guias de ISS retido na fonte'}
          </p>
        </div>
      </div>

      {/* Botões de ação */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addGuia}
          className="gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-100"
        >
          <Plus className="h-4 w-4" />
          Adicionar Guia
        </Button>

        {/* Botão de upload de PDF com extração automática */}
        <label className="inline-flex">
          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePDFUpload(file);
            }}
            disabled={isProcessingPDF}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => pdfInputRef.current?.click()}
            disabled={isProcessingPDF}
            className="gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-100 bg-gradient-to-r from-amber-50 to-orange-50"
          >
            {isProcessingPDF ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden />
            )}
            Importar PDF
          </Button>
        </label>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowBulkPaste(!showBulkPaste)}
          className="gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-100"
        >
          <Clipboard className="h-4 w-4" />
          Colar Linhas
        </Button>
      </div>

      {/* Dica sobre importação de PDF */}
      <div className="flex items-start gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
        <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" aria-hidden />
        <p className="text-xs text-blue-700">
          <strong>Dica:</strong> Use "Importar PDF" para extrair automaticamente os dados da guia. 
          Você pode editar os valores manualmente após a importação.
        </p>
      </div>

      {/* Área de colagem em massa */}
      {showBulkPaste && (
        <div className="p-3 bg-white rounded-lg border border-amber-200 space-y-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-amber-800">
              Cole as linhas digitáveis (uma por linha):
            </span>
            <textarea
              value={bulkPasteText}
              onChange={(e) => setBulkPasteText(e.target.value)}
              rows={3}
              placeholder="83620000001242280000009057220240116769123456780&#10;83640000000892000000005722024012076912345678012"
              className="rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-xs font-sans tabular-nums shadow-sm focus:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
            />
          </label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={processarColagemEmMassa}
              disabled={!bulkPasteText.trim()}
              className="bg-amber-600 hover:bg-amber-700"
            >
              Processar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowBulkPaste(false);
                setBulkPasteText('');
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Lista de guias */}
      {guias.length === 0 ? (
        <div className="rounded-lg border border-dashed border-amber-300 bg-white/50 p-6 text-center">
          <p className="text-sm text-amber-700 mb-2">
            Nenhuma guia adicionada
          </p>
          <p className="text-xs text-amber-600">
            Clique em "Adicionar Guia" ou cole linhas digitáveis
          </p>
        </div>
      ) : (
        <div 
          ref={tableRef}
          className="border border-amber-200 rounded-lg overflow-hidden bg-white shadow-sm"
        >
          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full border-collapse min-w-[600px]">
              <thead className="bg-amber-100 sticky top-0 z-10 border-b border-amber-200">
                <tr>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider w-8">
                    #
                  </th>
                  {issType === 'ISS_PROPRIO' && (
                    <th className="px-2 py-2 text-center text-xs font-semibold text-amber-800 uppercase tracking-wider w-20">
                      Tipo
                    </th>
                  )}
                  <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider w-24">
                    Valor
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider w-28">
                    Vencimento
                  </th>
                  {expenseUnits.length > 0 && (
                    <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider">
                      Unidade
                    </th>
                  )}
                  <th className="px-2 py-2 text-center text-xs font-semibold text-amber-800 uppercase tracking-wider w-12">
                    <span className="inline-flex items-center justify-center" title="Anexos">
                      <Paperclip className="h-3.5 w-3.5 mx-auto" aria-hidden />
                    </span>
                  </th>
                  <th className="px-2 py-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100">
                {guias.map((guia, index) => (
                  <tr key={guia.id} className="hover:bg-amber-50 transition-colors">
                    <td className="px-2 py-1.5 align-middle">
                      <span className="text-xs font-semibold text-amber-600">
                        {index + 1}
                      </span>
                    </td>
                    {/* Seletor PF/PJ - apenas para ISS Próprio */}
                    {issType === 'ISS_PROPRIO' && (
                      <td className="px-2 py-1.5 align-middle">
                        <div className="flex gap-0.5 justify-center">
                          <button
                            type="button"
                            onClick={() => updateGuia(guia.id, { pessoaTipo: 'PJ' })}
                            className={`flex items-center gap-1 px-2 py-1 rounded-l-lg text-xs font-medium transition-all ${
                              guia.pessoaTipo === 'PJ'
                                ? 'bg-blue-500 text-white'
                                : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-medium/15'
                            }`}
                            title="Pessoa Jurídica"
                          >
                            <Building2 className="h-3 w-3" />
                            PJ
                          </button>
                          <button
                            type="button"
                            onClick={() => updateGuia(guia.id, { pessoaTipo: 'PF' })}
                            className={`flex items-center gap-1 px-2 py-1 rounded-r-lg text-xs font-medium transition-all ${
                              guia.pessoaTipo === 'PF'
                                ? 'bg-purple-500 text-white'
                                : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-medium/15'
                            }`}
                            title="Pessoa Física"
                          >
                            <User className="h-3 w-3" />
                            PF
                          </button>
                        </div>
                      </td>
                    )}
                    <td className="px-2 py-1.5 align-middle">
                      <CurrencyInput
                        value={guia.valor}
                        onChange={(v) => updateGuia(guia.id, { valor: v || 0 })}
                        className="w-full rounded border border-japhub-gray-light bg-white px-2 py-1 text-xs shadow-sm focus:border-amber-400 focus:outline-none"
                        placeholder="0,00"
                      />
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <input
                        type="date"
                        value={guia.vencimento}
                        onChange={(e) => updateGuia(guia.id, { vencimento: e.target.value })}
                        className="w-full rounded border border-japhub-gray-light bg-white px-2 py-1 text-xs shadow-sm focus:border-amber-400 focus:outline-none"
                      />
                    </td>
                    {expenseUnits.length > 0 && (
                      <td className="px-2 py-1.5 align-middle">
                        <select
                          value={guia.expenseUnitId || ''}
                          onChange={(e) => updateGuia(guia.id, { expenseUnitId: e.target.value || undefined })}
                          className="w-full rounded border border-japhub-gray-light bg-white px-1 py-1 text-xs shadow-sm focus:border-amber-400 focus:outline-none"
                        >
                          <option value="">Selecione...</option>
                          {expenseUnits.map(unit => (
                            <option key={unit.id} value={unit.id}>
                              {unit.code ? `${unit.code} - ` : ''}{unit.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    )}
                    <td className="px-2 py-1.5 align-middle text-center">
                      {guia.anexos.length > 0 ? (
                        <div className="flex items-center justify-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-success-600" />
                          <span className="text-xs text-success-700">{guia.anexos.length}</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer p-1 rounded hover:bg-amber-100 transition-colors inline-flex">
                          <Upload className="h-3.5 w-3.5 text-amber-500" />
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileUpload(guia.id, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </td>
                    <td className="px-2 py-1.5 align-middle text-center">
                      <button
                        type="button"
                        onClick={() => removeGuia(guia.id)}
                        className="p-1 text-japhub-gray-medium/70 hover:text-error-600 hover:bg-error-50 rounded transition-colors"
                        title="Remover guia"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Resumo */}
      {guias.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-gradient-to-r from-amber-100 to-orange-100 p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-amber-900">
                Total das Guias
              </span>
              <span className="text-xs font-medium text-amber-700 bg-white px-2 py-0.5 rounded-full border border-amber-200">
                {guias.length} {guias.length === 1 ? 'guia' : 'guias'}
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-sm font-medium text-amber-700">R$</span>
              <span className="text-xl font-bold text-amber-900">
                {total.toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Aviso sobre validação */}
      {guias.length > 0 && guias.some(g => g.valor <= 0 || !g.vencimento) && (
        <div className="flex items-start gap-2 p-2 bg-warning-50 rounded-lg border border-warning-200">
          <AlertCircle className="h-4 w-4 text-warning-600 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-warning-700">
            Preencha o <strong>valor</strong> e o <strong>vencimento</strong> de todas as guias.
          </p>
        </div>
      )}
    </div>
  );
};
