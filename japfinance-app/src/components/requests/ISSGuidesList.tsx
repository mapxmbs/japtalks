import { useState, useRef, useCallback } from 'react';
import { Plus, Trash2, CheckCircle2, Upload, Clipboard, AlertCircle, FileText, Loader2, Sparkles, Building2, User } from 'lucide-react';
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
  anexos: UploadedFile[];
}

interface ISSGuidesListProps {
  issType: ISSType;
  pessoaTipo?: ISSPessoaTipo; // Apenas para ISS_PROPRIO
  onPessoaTipoChange?: (tipo: ISSPessoaTipo) => void;
  guias: ISSGuideItem[];
  onChange: (guias: ISSGuideItem[]) => void;
}

const MESES = [
  { value: 1, label: 'Janeiro', short: 'Jan' },
  { value: 2, label: 'Fevereiro', short: 'Fev' },
  { value: 3, label: 'Março', short: 'Mar' },
  { value: 4, label: 'Abril', short: 'Abr' },
  { value: 5, label: 'Maio', short: 'Mai' },
  { value: 6, label: 'Junho', short: 'Jun' },
  { value: 7, label: 'Julho', short: 'Jul' },
  { value: 8, label: 'Agosto', short: 'Ago' },
  { value: 9, label: 'Setembro', short: 'Set' },
  { value: 10, label: 'Outubro', short: 'Out' },
  { value: 11, label: 'Novembro', short: 'Nov' },
  { value: 12, label: 'Dezembro', short: 'Dez' },
];

export const ISSGuidesList = ({
  issType,
  pessoaTipo,
  onPessoaTipoChange,
  guias,
  onChange,
}: ISSGuidesListProps) => {
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState('');
  const [isProcessingPDF, setIsProcessingPDF] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  // Competência padrão: mês anterior
  const hoje = new Date();
  const mesAnterior = hoje.getMonth() === 0 ? 12 : hoje.getMonth();
  const anoCompetencia = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
  
  const currentYear = hoje.getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 3 + i);

  // Adicionar nova guia
  const addGuia = useCallback(() => {
    const novaGuia: ISSGuideItem = {
      id: `guia-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      competenciaMes: mesAnterior,
      competenciaAno: anoCompetencia,
      valor: 0,
      vencimento: '',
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
            📋 Guias de {issType === 'ISS_PROPRIO' ? 'ISS Próprio' : 'ISS Retido'}
          </h4>
          <p className="text-xs text-amber-700 mt-0.5">
            {issType === 'ISS_PROPRIO' 
              ? 'Adicione as guias de ISS a recolher (próprio)'
              : 'Adicione as guias de ISS retido na fonte'}
          </p>
        </div>
      </div>

      {/* Seletor de Pessoa Física/Jurídica - apenas para ISS Próprio */}
      {issType === 'ISS_PROPRIO' && onPessoaTipoChange && (
        <div className="grid grid-cols-2 gap-3">
          {/* Pessoa Jurídica */}
          <button
            type="button"
            onClick={() => onPessoaTipoChange('PJ')}
            className={`relative flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
              pessoaTipo === 'PJ'
                ? 'border-amber-500 bg-amber-50 shadow-md'
                : 'border-neutral-200 bg-white hover:border-amber-300 hover:bg-amber-50/50'
            }`}
          >
            <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${
              pessoaTipo === 'PJ' ? 'bg-amber-500 text-white' : 'bg-neutral-100 text-neutral-500'
            }`}>
              <Building2 className="h-5 w-5" />
            </div>
            <div className="text-left">
              <p className={`text-sm font-semibold ${pessoaTipo === 'PJ' ? 'text-amber-900' : 'text-neutral-700'}`}>
                Pessoa Jurídica
              </p>
              <p className="text-xs text-neutral-500">
                Empresa / CNPJ
              </p>
            </div>
            {pessoaTipo === 'PJ' && (
              <div className="absolute top-2 right-2">
                <CheckCircle2 className="h-4 w-4 text-amber-500" />
              </div>
            )}
          </button>

          {/* Pessoa Física */}
          <button
            type="button"
            onClick={() => onPessoaTipoChange('PF')}
            className={`relative flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
              pessoaTipo === 'PF'
                ? 'border-amber-500 bg-amber-50 shadow-md'
                : 'border-neutral-200 bg-white hover:border-amber-300 hover:bg-amber-50/50'
            }`}
          >
            <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${
              pessoaTipo === 'PF' ? 'bg-amber-500 text-white' : 'bg-neutral-100 text-neutral-500'
            }`}>
              <User className="h-5 w-5" />
            </div>
            <div className="text-left">
              <p className={`text-sm font-semibold ${pessoaTipo === 'PF' ? 'text-amber-900' : 'text-neutral-700'}`}>
                Pessoa Física
              </p>
              <p className="text-xs text-neutral-500">
                Autônomo / CPF
              </p>
            </div>
            {pessoaTipo === 'PF' && (
              <div className="absolute top-2 right-2">
                <CheckCircle2 className="h-4 w-4 text-amber-500" />
              </div>
            )}
          </button>
        </div>
      )}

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
              <Sparkles className="h-4 w-4" />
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
        <FileText className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-blue-700">
          <strong>Dica:</strong> Use "Importar PDF" para extrair automaticamente os dados da guia (competência, valor, vencimento e linha digitável). 
          Você pode editar os dados manualmente após a importação.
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
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-mono shadow-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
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
                  <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider w-28">
                    Competência
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider w-28">
                    Valor
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider w-28">
                    Vencimento
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-amber-800 uppercase tracking-wider">
                    Linha Digitável
                  </th>
                  <th className="px-2 py-2 text-center text-xs font-semibold text-amber-800 uppercase tracking-wider w-12">
                    📎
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
                    <td className="px-2 py-1.5 align-middle">
                      <div className="flex gap-1">
                        <select
                          value={guia.competenciaMes}
                          onChange={(e) => updateGuia(guia.id, { competenciaMes: Number(e.target.value) })}
                          className="w-16 rounded border border-neutral-200 bg-white px-1 py-1 text-xs shadow-sm focus:border-amber-400 focus:outline-none"
                        >
                          {MESES.map(m => (
                            <option key={m.value} value={m.value}>{m.short}</option>
                          ))}
                        </select>
                        <select
                          value={guia.competenciaAno}
                          onChange={(e) => updateGuia(guia.id, { competenciaAno: Number(e.target.value) })}
                          className="w-14 rounded border border-neutral-200 bg-white px-1 py-1 text-xs shadow-sm focus:border-amber-400 focus:outline-none"
                        >
                          {years.map(y => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <CurrencyInput
                        value={guia.valor}
                        onChange={(v) => updateGuia(guia.id, { valor: v || 0 })}
                        className="w-full rounded border border-neutral-200 bg-white px-2 py-1 text-xs shadow-sm focus:border-amber-400 focus:outline-none"
                        placeholder="0,00"
                      />
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <input
                        type="date"
                        value={guia.vencimento}
                        onChange={(e) => updateGuia(guia.id, { vencimento: e.target.value })}
                        className="w-full rounded border border-neutral-200 bg-white px-2 py-1 text-xs shadow-sm focus:border-amber-400 focus:outline-none"
                      />
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <input
                        type="text"
                        value={guia.linhaDigitavel || ''}
                        onChange={(e) => processarLinhaDigitavel(guia.id, e.target.value)}
                        placeholder="Cole a linha digitável..."
                        className="w-full rounded border border-neutral-200 bg-white px-2 py-1 text-xs font-mono shadow-sm focus:border-amber-400 focus:outline-none"
                      />
                    </td>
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
                        className="p-1 text-neutral-400 hover:text-error-600 hover:bg-error-50 rounded transition-colors"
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
