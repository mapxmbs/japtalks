import { memo, useMemo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { Receipt, Building2, User, Copy, CheckCircle2, FileText, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { ViewContext } from './ContextualInfoSection';

interface ISSGuidesSectionProps {
  request: PaymentRequest;
  viewContext?: ViewContext;
}

interface ParsedISSGuide {
  numero: number;
  competenciaMes: string;
  competenciaAno: string;
  valor: number;
  valorFormatted: string;
  vencimento: string;
  unidade?: string;
  linhaDigitavel?: string;
  pessoaTipo?: 'PF' | 'PJ';
}

interface ParsedISSData {
  tipoISS: 'ISS_PROPRIO' | 'ISS_RETIDO';
  guias: ParsedISSGuide[];
  observacoes?: string;
}

/**
 * Faz parse da descrição da solicitação para extrair dados das guias de ISS
 */
function parseISSDescription(description: string): ParsedISSData | null {
  if (!description) return null;
  
  // Verificar se é uma solicitação de ISS
  const isISSProprio = description.toLowerCase().includes('iss próprio') || description.toLowerCase().includes('iss proprio');
  const isISSRetido = description.toLowerCase().includes('iss retido');
  
  if (!isISSProprio && !isISSRetido) return null;
  
  // O tipo de pessoa (PF/PJ) agora é por guia, não global
  
  // Extrair guias
  const guias: ParsedISSGuide[] = [];
  
  // Padrão novo: "1. (PJ) Comp: Jan/2026 | Valor: R$ 25,88 | Venc: 12/01/2026 | Unidade: Matriz | Linha: 816200..."
  // Padrão antigo: "1. Comp: Jan/2026 | Valor: R$ 25,88 | Venc: 12/01/2026 | Linha: 816200..."
  const guiaPattern = /(\d+)\.\s*(?:\(?(PF|PJ)\)?\.?\s*)?Comp:\s*(\w+)\/(\d{4})\s*\|\s*Valor:\s*R\$\s*([\d.,]+)\s*\|\s*Venc:\s*(\d{2}\/\d{2}\/\d{4})(?:\s*\|\s*Unidade:\s*([^\n|]+))?(?:\s*\|\s*Linha:\s*([^\n]+))?/g;
  
  // Parsear apenas o trecho antes da seção "Observações" para evitar duplicação
  // (bug histórico: edições repetidas podiam duplicar o bloco de guias na descrição)
  const descSemObs = description.split(/\nObservações:\n/)[0];

  let match;
  const seenNumeros = new Set<number>();
  while ((match = guiaPattern.exec(descSemObs)) !== null) {
    const numero = parseInt(match[1], 10);
    if (seenNumeros.has(numero)) continue; // deduplicar guias com mesmo número
    seenNumeros.add(numero);
    const valorStr = match[5].replace(/\./g, '').replace(',', '.');
    guias.push({
      numero,
      pessoaTipo: match[2] as 'PF' | 'PJ' | undefined,
      competenciaMes: match[3],
      competenciaAno: match[4],
      valor: parseFloat(valorStr),
      valorFormatted: `R$ ${match[5]}`,
      vencimento: match[6],
      unidade: match[7]?.trim(),
      linhaDigitavel: match[8]?.trim().replace('...', ''),
    });
  }
  
  // Extrair observações (texto após o marcador, que NÃO é bloco de guias ISS)
  const obsMatch = description.match(/\nObservações:\n([\s\S]+)$/);
  const observacoesRaw = obsMatch ? obsMatch[1].trim() : undefined;
  // Se o conteúdo das observações ainda for um bloco ISS (regressão), descartá-lo
  const observacoes = observacoesRaw && /Guias \(\d+\)/.test(observacoesRaw) ? undefined : observacoesRaw;
  
  if (guias.length === 0) return null;
  
  return {
    tipoISS: isISSProprio ? 'ISS_PROPRIO' : 'ISS_RETIDO',
    guias,
    observacoes,
  };
}

/**
 * Verifica o status de pagamento de uma parcela/guia
 */
function getInstallmentStatus(installment: any): { isPaid: boolean; paidAt?: string } {
  if (!installment) return { isPaid: false };
  return {
    isPaid: !!installment.paidAt || installment.status === 'PAID',
    paidAt: installment.paidAt,
  };
}

/**
 * Copia a linha digitável para a área de transferência
 */
async function copyLinhaDigitavel(linha: string, guiaNum: number) {
  try {
    await navigator.clipboard.writeText(linha);
    toast.success(`Linha da guia ${guiaNum} copiada!`, { duration: 2000 });
  } catch {
    toast.error('Erro ao copiar');
  }
}

export const ISSGuidesSection = memo(({ request, viewContext }: ISSGuidesSectionProps) => {
  // Parse da descrição para extrair dados das guias
  const issData = useMemo(() => {
    return parseISSDescription(request.description || '');
  }, [request.description]);
  
  // Também verificar pelo nome do item se é ISS
  const isISSByItem = useMemo(() => {
    const item = request.item?.toLowerCase() || '';
    return item.includes('iss próprio') || item.includes('iss proprio') || 
           item.includes('iss retido') || item.includes('issqn');
  }, [request.item]);
  
  // Obter parcelas da solicitação (cada guia = uma parcela)
  const installments = request.installments || [];
  
  // Se não encontrou dados de ISS, não renderizar
  if (!issData && !isISSByItem) return null;
  
  // Se é ISS mas não conseguiu fazer parse (descrição diferente), mostrar versão simplificada
  if (!issData) {
    return (
      <div className="mt-3 pt-3 border-t border-neutral-200 bg-japhub-gray-light rounded-lg p-3">
        <div className="flex items-center gap-2 mb-2">
          <Receipt className="h-4 w-4 text-japhub-gray-dark" />
          <span className="text-xs font-semibold text-japhub-black uppercase tracking-wide">
            Guia de ISS
          </span>
        </div>
        <p className="text-xs text-neutral-600">
          Esta é uma solicitação de guia de ISS. Consulte os detalhes para mais informações.
        </p>
      </div>
    );
  }
  
  // Calcular total das guias
  const totalGuias = issData.guias.reduce((sum, g) => sum + g.valor, 0);
  
  // Calcular totais pagos e pendentes
  const totalPago = installments.reduce((sum, inst) => sum + (inst.paidAt ? inst.amount : 0), 0);
  const totalPendente = totalGuias - totalPago;
  const guiasPagas = installments.filter(inst => inst.paidAt).length;
  const guiasPendentes = issData.guias.length - guiasPagas;
  
  // Determinar cor baseada no contexto
  const bgColor = viewContext === 'compliance' ? 'bg-japhub-gray-light' :
                  viewContext === 'scheduling' ? 'bg-japhub-gray-light' :
                  viewContext === 'payable' ? 'bg-warning-50' :
                  viewContext === 'paid' ? 'bg-success-50' : 'bg-japhub-gray-light';

  const borderColor = viewContext === 'payable' ? 'border-warning-200' :
                      viewContext === 'paid' ? 'border-success-200' : 'border-neutral-200';
  const iconColor = viewContext === 'payable' ? 'text-warning-600' :
                    viewContext === 'paid' ? 'text-success-600' : 'text-japhub-gray-dark';
  const titleColor = viewContext === 'payable' ? 'text-warning-900' :
                     viewContext === 'paid' ? 'text-success-900' : 'text-japhub-black';

  return (
    <div className={`mt-3 pt-3 border-t border-neutral-200 ${bgColor} rounded-lg p-3 space-y-3`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt className={`h-4 w-4 ${iconColor}`} />
          <span className={`text-xs font-semibold ${titleColor} uppercase tracking-wide`}>
            {issData.tipoISS === 'ISS_PROPRIO' ? 'ISS Próprio' : 'ISS Retido'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {guiasPagas > 0 && (
            <span className="text-xs font-medium text-success-600 bg-success-100 px-2 py-0.5 rounded-full">
              {guiasPagas} paga{guiasPagas !== 1 ? 's' : ''}
            </span>
          )}
          {guiasPendentes > 0 && (
            <span className="text-xs font-medium text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-full">
              {guiasPendentes} pendente{guiasPendentes !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>
      
      {/* Tabela de Guias */}
      <div className={`border ${borderColor} rounded-lg overflow-hidden bg-white`}>
        <table className="w-full text-xs">
          <thead className="bg-neutral-50 border-b border-neutral-200">
            <tr>
              <th className="px-2 py-1.5 text-left font-semibold text-neutral-600">#</th>
              {issData.tipoISS === 'ISS_PROPRIO' && issData.guias.some(g => g.pessoaTipo) && (
                <th className="px-2 py-1.5 text-center font-semibold text-neutral-600">Tipo</th>
              )}
              {issData.guias.some(g => g.unidade) && (
                <th className="px-2 py-1.5 text-left font-semibold text-neutral-600">Loja</th>
              )}
              <th className="px-2 py-1.5 text-right font-semibold text-neutral-600">Valor</th>
              <th className="px-2 py-1.5 text-left font-semibold text-neutral-600">Vencimento</th>
              <th className="px-2 py-1.5 text-center font-semibold text-neutral-600">Status</th>
              {(viewContext === 'scheduling' || viewContext === 'payable') && (
                <th className="px-2 py-1.5 text-center font-semibold text-neutral-600 w-8">Ação</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {issData.guias.map((guia) => {
              // Encontrar a parcela correspondente (por número/índice)
              const installment = installments.find(inst => inst.installmentNumber === guia.numero);
              const isPaid = installment?.paidAt;
              
              return (
                <tr key={guia.numero} className={`hover:bg-neutral-50 transition-colors ${isPaid ? 'bg-success-50/50' : ''}`}>
                  <td className="px-2 py-1.5 font-medium text-neutral-500">{guia.numero}</td>
                  {issData.tipoISS === 'ISS_PROPRIO' && issData.guias.some(g => g.pessoaTipo) && (
                    <td className="px-2 py-1.5 text-center">
                      {guia.pessoaTipo && (
                        <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-medium ${
                          guia.pessoaTipo === 'PJ'
                            ? 'bg-info-100 text-info-700'
                            : 'bg-neutral-100 text-neutral-700'
                        }`}>
                          {guia.pessoaTipo === 'PJ' ? (
                            <Building2 className="h-2.5 w-2.5" />
                          ) : (
                            <User className="h-2.5 w-2.5" />
                          )}
                          {guia.pessoaTipo}
                        </span>
                      )}
                    </td>
                  )}
                  {issData.guias.some(g => g.unidade) && (
                    <td className="px-2 py-1.5 text-neutral-700 max-w-[120px] truncate" title={guia.unidade}>
                      {guia.unidade ? (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3 w-3 text-neutral-400 shrink-0" />
                          <span className="truncate">{guia.unidade}</span>
                        </span>
                      ) : (
                        <span className="text-neutral-300">—</span>
                      )}
                    </td>
                  )}
                  <td className={`px-2 py-1.5 text-right font-semibold ${isPaid ? 'text-success-700' : 'text-neutral-800'}`}>
                    {guia.valorFormatted}
                  </td>
                  <td className="px-2 py-1.5 text-neutral-700">{guia.vencimento}</td>
                  <td className="px-2 py-1.5 text-center">
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-100 text-success-700 text-xs font-medium">
                        <CheckCircle2 className="h-3 w-3" />
                        Pago
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 text-xs font-medium">
                        Pendente
                      </span>
                    )}
                  </td>
                  {(viewContext === 'scheduling' || viewContext === 'payable') && (
                    <td className="px-2 py-1.5 text-center">
                      {!isPaid && guia.linhaDigitavel ? (
                        <button
                          onClick={() => copyLinhaDigitavel(guia.linhaDigitavel!, guia.numero)}
                          className="p-1 rounded hover:bg-neutral-100 transition-colors text-neutral-600 hover:text-neutral-700"
                          title="Copiar linha digitável"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="text-neutral-300">—</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          {/* Footer com Total */}
          <tfoot className="bg-neutral-50 border-t border-neutral-200">
            <tr>
              <td colSpan={2} className="px-2 py-2 font-semibold text-neutral-700">
                Total
              </td>
              <td className="px-2 py-2 text-right font-bold text-japhub-text">
                R$ {totalGuias.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </td>
              <td className="px-2 py-2">
                {totalPago > 0 && (
                  <span className="text-xs text-success-600">
                    Pago: R$ {totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                )}
              </td>
              <td colSpan={2}></td>
            </tr>
          </tfoot>
        </table>
      </div>
      
      {/* Ações rápidas para Compliance */}
      {viewContext === 'compliance' && (
        <div className="flex items-center gap-2 text-xs text-neutral-600">
          <FileText className="h-3.5 w-3.5" />
          <span>Cada guia é uma parcela com vencimento próprio. Verifique os comprovantes anexados.</span>
        </div>
      )}
      
      {/* Info para Pagamento */}
      {(viewContext === 'scheduling' || viewContext === 'payable') && guiasPendentes > 0 && (
        <div className="flex items-center gap-2 text-xs text-neutral-600">
          <ExternalLink className="h-3.5 w-3.5" />
          <span>
            {guiasPendentes} guia{guiasPendentes !== 1 ? 's' : ''} pendente{guiasPendentes !== 1 ? 's' : ''} de pagamento. 
            Clique no ícone para copiar a linha digitável.
          </span>
        </div>
      )}
      
      {/* Observações */}
      {issData.observacoes && (
        <div className="pt-2 border-t border-neutral-200">
          <p className="text-xs text-neutral-600">
            <strong>Obs:</strong> {issData.observacoes}
          </p>
        </div>
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.description === nextProps.request.description &&
    prevProps.viewContext === nextProps.viewContext
  );
});

ISSGuidesSection.displayName = 'ISSGuidesSection';
