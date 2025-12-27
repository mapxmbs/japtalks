import { useEffect, useState, useMemo } from 'react';
import { X, Calendar, User, Building2, FileText, Download, Clock, CheckCircle2, Check, AlertTriangle, XCircle, DollarSign, Hash, MapPin, CreditCard, FileCheck, Copy, Image as ImageIcon, FileSpreadsheet, FileCode, Eye } from 'lucide-react';
import { PaymentRequest, FileAttachment } from '../../services/types';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { formatCurrencyBRL, formatCNPJ } from '../../utils/transformers';
import { filesApi, japFinanceApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';
import { getBudgetStatusStyle, getComplianceStatusStyle } from '../../utils/status';

interface PaymentRequestDetailsModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
}

// Função helper para formatar tamanho de arquivo
const formatFileSize = (bytes: number): string => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

// Função helper para obter ícone baseado no tipo de arquivo
const getFileIcon = (mimeType?: string) => {
  if (!mimeType) return FileText;
  
  if (mimeType.startsWith('image/')) return ImageIcon;
  if (mimeType === 'application/pdf') return FileText;
  if (mimeType.includes('word') || mimeType.includes('document') || mimeType.includes('text/plain')) return FileText;
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet') || mimeType.includes('sheet')) return FileSpreadsheet;
  if (mimeType.includes('code') || mimeType.includes('javascript') || mimeType.includes('json')) return FileCode;
  
  return FileText;
};

// Função helper para obter cor do ícone baseado no tipo
const getFileIconColor = (mimeType?: string): string => {
  if (!mimeType) return 'text-blue-600 bg-blue-50';
  
  if (mimeType.startsWith('image/')) return 'text-purple-600 bg-purple-50';
  if (mimeType === 'application/pdf') return 'text-red-600 bg-red-50';
  if (mimeType.includes('word') || mimeType.includes('document')) return 'text-blue-600 bg-blue-50';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'text-green-600 bg-green-50';
  if (mimeType.includes('code') || mimeType.includes('json')) return 'text-orange-600 bg-orange-50';
  
  return 'text-gray-600 bg-gray-50';
};

// Função helper para obter label do tipo de arquivo
const getFileTypeLabel = (mimeType?: string): string => {
  if (!mimeType) return 'Arquivo';
  
  if (mimeType.startsWith('image/')) return 'Imagem';
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.includes('word') || mimeType.includes('document')) return 'Documento';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'Planilha';
  if (mimeType.includes('text/plain')) return 'Texto';
  
  return mimeType.split('/')[1]?.toUpperCase() || 'Arquivo';
};

export const PaymentRequestDetailsModal = ({ request, isOpen, onClose }: PaymentRequestDetailsModalProps) => {
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  // Mapa de installmentId -> FileAttachment[] para arquivos vinculados a parcelas
  const [attachmentsByInstallment, setAttachmentsByInstallment] = useState<Record<string, FileAttachment[]>>({});
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [imageThumbnails, setImageThumbnails] = useState<Record<string, string>>({});
  const [previewingImage, setPreviewingImage] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [currentRequest, setCurrentRequest] = useState<PaymentRequest | null>(request);

  const loadAttachments = async () => {
    const requestToUse = currentRequest || request;
    if (!requestToUse?.id) {
      setAttachments([]);
      return;
    }
    
    try {
      setLoadingAttachments(true);
      
      // Primeiro, verificar se o request já tem attachments (pode vir do backend)
      let requestAttachments: FileAttachment[] = [];
      if (requestToUse.attachments && Array.isArray(requestToUse.attachments) && requestToUse.attachments.length > 0) {
        requestAttachments = requestToUse.attachments.map((att: any) => ({
          id: att.id,
          filename: att.filename || att.id,
          originalName: att.originalName || att.filename || 'Arquivo sem nome',
          path: att.path || '',
          mimeType: att.mimeType || 'application/octet-stream',
          size: typeof att.size === 'number' ? att.size : Number(att.size) || 0,
          createdAt: typeof att.createdAt === 'string' ? att.createdAt : new Date(att.createdAt).toISOString(),
        }));
      }
      
      // Sempre buscar anexos da API para garantir dados atualizados e completos
      try {
        const apiFiles = await filesApi.getFilesByPaymentRequest(requestToUse.id);
        
        // Normalizar estrutura retornada pela API para FileAttachment
        const apiAttachments: FileAttachment[] = (apiFiles || []).map((file: any) => ({
          id: file.id,
          filename: file.filename || file.id,
          originalName: file.originalName || file.filename || 'Arquivo sem nome',
          path: file.path || '',
          mimeType: file.mimeType || 'application/octet-stream',
          size: file.size != null 
            ? (typeof file.size === 'bigint' || typeof file.size === 'number' 
                ? Number(file.size) 
                : parseInt(String(file.size), 10) || 0)
            : 0,
          createdAt: file.createdAt 
            ? (typeof file.createdAt === 'string' 
                ? file.createdAt 
                : new Date(file.createdAt).toISOString())
            : new Date().toISOString(),
          paymentScheduleId: file.paymentScheduleId || null, // Incluir paymentScheduleId se disponível
        }));
        
        // Buscar arquivos por schedule para vincular às parcelas
        const attachmentsByInst: Record<string, FileAttachment[]> = {};
        if (requestToUse.schedules && requestToUse.schedules.length > 0) {
          console.log(`🔍 Buscando arquivos para ${requestToUse.schedules.length} schedule(s)`);
          for (const schedule of requestToUse.schedules) {
            const installmentId = (schedule as any).installmentId;
            console.log(`📋 Schedule ${schedule.id}: installmentId=${installmentId}, status=${schedule.status}`);
            
            if (schedule.id && installmentId) {
              try {
                const scheduleFiles = await filesApi.getFilesByPaymentSchedule(schedule.id);
                console.log(`✅ Encontrados ${scheduleFiles?.length || 0} arquivo(s) para schedule ${schedule.id} (parcela ${installmentId})`);
                
                if (!attachmentsByInst[installmentId]) {
                  attachmentsByInst[installmentId] = [];
                }
                
                const normalizedScheduleFiles: FileAttachment[] = (scheduleFiles || []).map((file: any) => ({
                  id: file.id,
                  filename: file.filename || file.id,
                  originalName: file.originalName || file.filename || 'Arquivo sem nome',
                  path: file.path || '',
                  mimeType: file.mimeType || 'application/octet-stream',
                  size: file.size != null 
                    ? (typeof file.size === 'bigint' || typeof file.size === 'number' 
                        ? Number(file.size) 
                        : parseInt(String(file.size), 10) || 0)
                    : 0,
                  createdAt: file.createdAt 
                    ? (typeof file.createdAt === 'string' 
                        ? file.createdAt 
                        : new Date(file.createdAt).toISOString())
                    : new Date().toISOString(),
                  paymentScheduleId: file.paymentScheduleId || schedule.id,
                }));
                
                attachmentsByInst[installmentId].push(...normalizedScheduleFiles);
              } catch (error) {
                console.error(`❌ Erro ao buscar arquivos do schedule ${schedule.id}:`, error);
              }
            } else {
              console.warn(`⚠️ Schedule ${schedule.id} sem installmentId ou sem ID`);
            }
          }
        } else {
          console.log('ℹ️ Request sem schedules ou schedules vazio');
        }
        console.log(`📦 Arquivos agrupados por parcela:`, attachmentsByInst);
        setAttachmentsByInstallment(attachmentsByInst);
        
        // Separar arquivos vinculados a schedules dos arquivos gerais
        const scheduleFileIds = new Set<string>();
        Object.values(attachmentsByInst).forEach(files => {
          files.forEach(file => scheduleFileIds.add(file.id));
        });
        
        // Arquivos gerais são os que não estão vinculados a nenhum schedule/parcela
        const generalAttachments = apiAttachments.filter(file => !scheduleFileIds.has(file.id));
        
        // Combinar anexos do request e arquivos gerais (evitar duplicatas)
        const uniqueAttachments = new Map<string, FileAttachment>();
        
        // Adicionar anexos do request primeiro
        requestAttachments.forEach((att) => {
          if (!scheduleFileIds.has(att.id)) {
            uniqueAttachments.set(att.id, att);
          }
        });
        
        // Adicionar arquivos gerais da API (sobrescrever se já existir)
        generalAttachments.forEach((att) => {
          uniqueAttachments.set(att.id, att);
        });
        
        const allAttachmentsArray = Array.from(uniqueAttachments.values());
        setAttachments(allAttachmentsArray);
        
        // Log para debug
        if (allAttachmentsArray.length > 0) {
          console.log(`✅ ${allAttachmentsArray.length} anexo(s) encontrado(s) para a solicitação ${requestToUse.id}`);
        } else {
          console.log(`ℹ️ Nenhum anexo encontrado para a solicitação ${requestToUse.id}`);
        }
      } catch (apiError: any) {
        console.error('Erro ao buscar anexos da API:', apiError);
        
        // Se a API falhar, usar anexos do request se disponíveis
        if (requestAttachments.length > 0) {
          setAttachments(requestAttachments);
          console.log(`⚠️ Usando ${requestAttachments.length} anexo(s) do request (API falhou)`);
        } else {
          setAttachments([]);
        }
        
        // Só mostrar erro se não for 404 (arquivo não encontrado é ok)
        if (apiError?.response?.status && apiError.response.status !== 404) {
          const errorMessage = apiError?.response?.data?.message || apiError?.message || 'Erro desconhecido';
          toast.error(`Não foi possível carregar os anexos: ${errorMessage}`);
        }
      }
    } catch (error: any) {
      console.error('Erro geral ao carregar anexos:', error);
      setAttachments([]);
    } finally {
      setLoadingAttachments(false);
    }
  };

  // Recarregar request completo quando o modal abrir para garantir dados atualizados
  useEffect(() => {
    if (request?.id && isOpen) {
      const reloadRequest = async () => {
        try {
          const updatedRequest = await japFinanceApi.getRequest(request.id);
          setCurrentRequest(updatedRequest);
        } catch (error) {
          console.error('Erro ao recarregar request:', error);
          setCurrentRequest(request);
        }
      };
      reloadRequest();
    } else {
      setCurrentRequest(request);
    }
  }, [request, isOpen]);

  useEffect(() => {
    if (currentRequest?.id && isOpen) {
      // Sempre recarregar anexos quando o modal abrir
      loadAttachments();
    } else {
      // Limpar anexos quando fechar o modal
      setAttachments([]);
      setAttachmentsByInstallment({});
      setLoadingAttachments(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRequest?.id, isOpen]);

  // Limpar preview ao fechar o modal
  useEffect(() => {
    if (!isOpen && previewingImage) {
      URL.revokeObjectURL(previewingImage);
      setPreviewingImage(null);
    }
  }, [isOpen, previewingImage]);

  // Carregar thumbnails das imagens (lazy loading)
  const loadImageThumbnail = async (fileId: string) => {
    if (imageThumbnails[fileId]) {
      return; // Já carregado
    }
    
    try {
      const blob = await filesApi.downloadFile(fileId);
      const url = URL.createObjectURL(blob);
      setImageThumbnails(prev => ({ ...prev, [fileId]: url }));
    } catch (error) {
      console.error(`Erro ao carregar thumbnail para ${fileId}:`, error);
    }
  };

  // Cleanup de thumbnails ao fechar modal
  useEffect(() => {
    return () => {
      if (!isOpen) {
        Object.values(imageThumbnails).forEach(url => {
          URL.revokeObjectURL(url);
        });
        setImageThumbnails({});
      }
    };
  }, [isOpen]);

  const handleCopyId = async () => {
    const requestToUse = currentRequest || request;
    if (!requestToUse) return;
    try {
      await navigator.clipboard.writeText(requestToUse.id);
      toast.success('ID copiado para a área de transferência!');
    } catch (error) {
      console.error('Erro ao copiar ID:', error);
      toast.error('Não foi possível copiar o ID. Tente novamente.');
    }
  };

  const handleDownload = async (fileId: string, filename: string) => {
    try {
      setDownloadingFileId(fileId);
      const blob = await filesApi.downloadFile(fileId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Arquivo baixado com sucesso');
    } catch (error: any) {
      console.error('Erro ao baixar arquivo:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Erro desconhecido';
      toast.error(`Erro ao baixar arquivo: ${errorMessage}`);
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handlePreviewImage = async (fileId: string) => {
    try {
      const blob = await filesApi.downloadFile(fileId);
      const url = window.URL.createObjectURL(blob);
      setPreviewingImage(url);
    } catch (error: any) {
      console.error('Erro ao carregar preview:', error);
      toast.error('Não foi possível visualizar a imagem');
    }
  };

  // Combinar anexos do request e da API (evitar duplicatas)
  // IMPORTANTE: Todos os hooks devem vir ANTES de qualquer return condicional
  const allAttachments = useMemo(() => {
    const requestToUse = currentRequest || request;
    if (!requestToUse) return [];
    
    const requestAttachments: FileAttachment[] = requestToUse.attachments || [];
    const apiAttachments: FileAttachment[] = attachments || [];
    
    // Criar um mapa para evitar duplicatas baseado no ID
    const uniqueAttachments = new Map<string, FileAttachment>();
    
    requestAttachments.forEach((att) => {
      uniqueAttachments.set(att.id, att);
    });
    
    apiAttachments.forEach((att) => {
      if (!uniqueAttachments.has(att.id)) {
        uniqueAttachments.set(att.id, att);
      }
    });
    
    return Array.from(uniqueAttachments.values());
  }, [currentRequest, request, request?.attachments, attachments]);

  const requestToDisplay = currentRequest || request;
  if (!requestToDisplay) return null;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatShortDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const displayTitle = requestToDisplay.expenseType || requestToDisplay.itemCategory || requestToDisplay.description?.substring(0, 50) || 'Solicitação de pagamento';

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Detalhes da Solicitação" size="xl">
      <div className="space-y-6">
        {/* Header com Status */}
        <div className="flex items-start justify-between border-b border-neutral-200 pb-5">
          <div className="flex-1">
            <h2 className="font-sans text-2xl font-semibold text-japhub-black">{displayTitle}</h2>
            {requestToDisplay.description && (
              <p className="mt-2 text-sm text-japhub-gray-medium leading-relaxed">{requestToDisplay.description}</p>
            )}
            <div className="mt-3 flex items-center gap-4 text-xs text-japhub-gray-medium">
              <button
                onClick={handleCopyId}
                className="flex items-center gap-1.5 hover:text-info-600 transition-colors group"
                title="Clique para copiar ID completo"
                aria-label="Copiar ID da solicitação"
              >
                <span className="font-mono">ID: {requestToDisplay.id.slice(0, 8)}...</span>
                <Copy className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
              </button>
              <span>•</span>
              <span>Criada em {formatShortDate(requestToDisplay.createdAt)}</span>
            </div>
          </div>
          <div className="ml-4">
          <StatusBadge value={requestToDisplay.status} />
          </div>
        </div>

        {/* Informações Primordiais - Destaque */}
        <div className="rounded-xl border border-neutral-200 bg-gradient-to-br from-white to-neutral-50/50 p-5">
          <h3 className="mb-4 font-semibold text-japhub-black flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-info-600" />
            Informações Principais
          </h3>
        <div className="grid gap-4 md:grid-cols-2">
            {/* Coluna Esquerda - Informações Financeiras e Temporais */}
            <div className="space-y-4">
              {/* Valor - Destacado */}
              <div className="rounded-lg border border-info-200 bg-info-50/50 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="h-5 w-5 text-info-600" />
                  <span className="text-sm font-medium text-japhub-gray-medium">Valor Total</span>
                </div>
                <p className="text-2xl font-bold text-japhub-black">
                  {formatCurrencyBRL(requestToDisplay.amount ?? requestToDisplay.grossAmount)}
                </p>
              </div>
              
              {/* Data Limite */}
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Data Limite</p>
                  <p className="text-sm font-semibold text-japhub-black">{formatShortDate(requestToDisplay.dueDate)}</p>
                </div>
              </div>

              {/* Forma de Pagamento */}
              {requestToDisplay.paymentMethod && (
                <div className="flex items-start gap-3">
                  <CreditCard className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Forma de Pagamento</p>
                    <p className="text-sm font-semibold text-japhub-black">
                      {requestToDisplay.paymentMethod === 'PIX' && 'PIX'}
                      {requestToDisplay.paymentMethod === 'BOLETO' && 'BOLETO'}
                      {requestToDisplay.paymentMethod === 'CARD' && 'CARTÃO'}
                      {requestToDisplay.paymentMethod === 'TED' && 'TED'}
                      {requestToDisplay.paymentMethod === 'TRANSFER' && 'TRANSFERÊNCIA'}
                      {requestToDisplay.paymentMethod === 'TEF' && 'TEF'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Coluna Direita - Informações de Requisição e Fornecedor */}
            <div className="space-y-4">
              {/* Solicitante */}
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Solicitante</p>
                  <p className="text-sm font-semibold text-japhub-black">{requestToDisplay.requester?.name ?? 'N/A'}</p>
                  {requestToDisplay.requester?.email && (
                    <p className="text-xs text-japhub-gray-medium mt-0.5">{requestToDisplay.requester.email}</p>
                  )}
                </div>
              </div>

              {/* Centro de Custo */}
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Centro de Custo</p>
                  <p className="text-sm font-semibold text-japhub-black">{requestToDisplay.costCenter}</p>
                </div>
              </div>

              {/* Departamento */}
              {requestToDisplay.department && (
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Departamento</p>
                    <p className="text-sm font-semibold text-japhub-black">{requestToDisplay.department.name}</p>
            </div>
            </div>
              )}
            </div>
            </div>
          </div>

        {/* Informações do Fornecedor (se aplicável) */}
        {(requestToDisplay.supplierName || requestToDisplay.supplierCnpj || requestToDisplay.documentNumber) && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-black flex items-center gap-2">
              <Building2 className="h-5 w-5 text-info-600" />
              Fornecedor e Documentação
            </h3>
            <div className="grid gap-4 md:grid-cols-3">
            {requestToDisplay.supplierName && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Fornecedor</p>
                  <p className="text-sm font-semibold text-japhub-black">{requestToDisplay.supplierName}</p>
              </div>
            )}
            {requestToDisplay.supplierCnpj && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">CNPJ</p>
                  <p className="text-sm font-semibold text-japhub-black">{formatCNPJ(requestToDisplay.supplierCnpj)}</p>
              </div>
            )}
            {requestToDisplay.documentNumber && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Número do Documento</p>
                  <p className="text-sm font-semibold text-japhub-black">{requestToDisplay.documentNumber}</p>
              </div>
            )}
            </div>
              </div>
            )}

        {/* Informações Complementares */}
        {(() => {
          const hasValidItem = requestToDisplay.item && requestToDisplay.item.trim() !== '' && requestToDisplay.item !== '0';
          const hasValidCategory = requestToDisplay.itemCategory && requestToDisplay.itemCategory.trim() !== '' && requestToDisplay.itemCategory !== '0';
          const hasValidCompany = requestToDisplay.itemCompany && requestToDisplay.itemCompany.trim() !== '' && requestToDisplay.itemCompany !== '0';
          const hasValidExpenseUnit = requestToDisplay.expenseUnit && requestToDisplay.expenseUnit.name && requestToDisplay.expenseUnit.name.trim() !== '' && requestToDisplay.expenseUnit.name !== '0';
          const hasSchedules = requestToDisplay.schedules && requestToDisplay.schedules.length > 0;
          
          const hasAnyValidData = hasValidItem || hasValidCategory || hasValidCompany || hasValidExpenseUnit || hasSchedules;
          
          if (!hasAnyValidData) return null;
          
          return (
            <div className="rounded-xl border border-neutral-200 bg-white p-5">
              <h3 className="mb-4 font-semibold text-japhub-black flex items-center gap-2">
                <Hash className="h-5 w-5 text-info-600" />
                Informações Complementares
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {hasValidItem && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Item</p>
                  <p className="text-sm font-semibold text-japhub-black">
                    {requestToDisplay.item} {requestToDisplay.itemCode && requestToDisplay.itemCode.trim() !== '' && requestToDisplay.itemCode !== '0' && (
                      <span className="text-japhub-gray-medium">({requestToDisplay.itemCode})</span>
                    )}
                  </p>
              </div>
            )}
                {hasValidCategory && (
                  <div>
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Categoria</p>
                    <p className="text-sm font-semibold text-japhub-black">{requestToDisplay.itemCategory}</p>
                  </div>
                )}
                {hasValidCompany && (
                  <div>
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Empresa</p>
                    <p className="text-sm font-semibold text-japhub-black">{requestToDisplay.itemCompany}</p>
              </div>
            )}
                {hasValidExpenseUnit && requestToDisplay.expenseUnit && (
                  <div>
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Unidade da Despesa</p>
                    <p className="text-sm font-semibold text-japhub-black">
                      {requestToDisplay.expenseUnit.name} {requestToDisplay.expenseUnit.code && requestToDisplay.expenseUnit.code.trim() !== '' && requestToDisplay.expenseUnit.code !== '0' && (
                        <span className="text-japhub-gray-medium">({requestToDisplay.expenseUnit.code})</span>
                      )}
                    </p>
              </div>
            )}
                {hasSchedules && (
                  <div>
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Programado para</p>
                    <p className="text-sm font-semibold text-japhub-black">
                      {formatShortDate(requestToDisplay.schedules[0].scheduledDate)}
                    </p>
              </div>
            )}
              </div>
            </div>
          );
        })()}

        {/* Alerta de Despesa Não Contabilizada */}
        {requestToDisplay.isUnaccountedExpense && (
          <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-yellow-900">Despesa não contabilizada</p>
                <p className="text-xs text-yellow-700 mt-0.5">Esta despesa não está sendo contabilizada no sistema.</p>
              </div>
                </div>
              </div>
            )}

        {/* Parcelas */}
        {requestToDisplay.installments && requestToDisplay.installments.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-black flex items-center gap-2">
              <Calendar className="h-5 w-5 text-info-600" />
              Parcelas
              <span className="ml-2 rounded-full bg-info-100 px-2.5 py-0.5 text-xs font-medium text-info-700">
                {requestToDisplay.installments.length}
              </span>
            </h3>
            <div className="overflow-x-auto rounded-lg border border-neutral-200">
              <table className="min-w-full divide-y divide-neutral-200">
                <thead className="bg-neutral-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Parcela
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Valor
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Vencimento
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Tipo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Comprovantes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {requestToDisplay.installments.map((inst, idx) => {
                    const isPaid = !!inst.paidAt;
                    const dueDate = inst.dueDate ? new Date(inst.dueDate) : null;
                    // Comparar apenas as datas (sem hora) - só está vencida se for anterior ao dia de hoje
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const dueDateOnly = dueDate ? new Date(dueDate) : null;
                    if (dueDateOnly) {
                      dueDateOnly.setHours(0, 0, 0, 0);
                    }
                    const isOverdue = dueDateOnly && dueDateOnly < today && !isPaid && inst.amount > 0;
                    
                    // Buscar anexos vinculados a esta parcela
                    const installmentAttachments = inst.id ? (attachmentsByInstallment[inst.id] || []) : [];
                    
                    // Debug log
                    if (inst.id && idx === 0) {
                      console.log(`🔍 Parcela ${inst.id} (${inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}): ${installmentAttachments.length} anexo(s) encontrado(s)`);
                    }
                    
                    return (
                      <tr key={idx} className={isOverdue ? 'bg-red-50/50' : isPaid ? 'bg-success-50/30' : 'hover:bg-neutral-50/50 transition-colors'}>
                        <td className="px-4 py-3 text-sm font-medium text-japhub-black">
                          {inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-japhub-black">
                          {formatCurrencyBRL(inst.amount)}
                        </td>
                        <td className={`px-4 py-3 text-sm ${isOverdue ? 'text-red-600 font-semibold' : 'text-japhub-black'}`}>
                          <div className="flex items-center gap-2">
                            {inst.dueDate ? formatShortDate(inst.dueDate) : '—'}
                            {isPaid ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-success-100 px-2 py-0.5 text-xs font-medium text-success-700">
                                <Check className="h-3 w-3" />
                                Paga
                              </span>
                            ) : isOverdue ? (
                              <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                                Vencida
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-japhub-gray-medium">
                          {inst.isDownPayment ? 'Entrada' : 'Parcela'}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {installmentAttachments.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-2">
                              {installmentAttachments.map((file) => (
                                <a
                                  key={file.id}
                                  href={`/api/files/${file.id}/download`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-info-200 bg-info-50 px-2 py-1 text-xs font-medium text-info-700 hover:bg-info-100 hover:border-info-300 transition-colors"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleDownload(file.id, file.originalName || file.filename);
                                  }}
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  <span className="max-w-[120px] truncate">
                                    {file.originalName || file.filename}
                                  </span>
                                </a>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-japhub-gray-medium">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-neutral-50 border-t-2 border-neutral-200">
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-sm font-bold text-japhub-black">
                      Total
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-japhub-black">
                      {formatCurrencyBRL(requestToDisplay.installments.reduce((sum, inst) => sum + inst.amount, 0))}
                    </td>
                    <td></td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Seção de Anexos - Design Premium */}
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-semibold text-japhub-black flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-info-500 to-info-600 text-white shadow-sm">
                <FileText className="h-5 w-5" />
              </div>
              <span className="text-lg">Documentos Anexados</span>
              {!loadingAttachments && allAttachments.length > 0 && (
                <span className="ml-2 rounded-full bg-info-100 px-3 py-1 text-xs font-semibold text-info-700">
                  {allAttachments.length} {allAttachments.length === 1 ? 'arquivo' : 'arquivos'}
                </span>
              )}
            </h3>
          </div>
          
          {loadingAttachments ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center gap-4">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-info-200 border-t-info-600"></div>
                <div className="text-center">
                  <p className="text-sm font-medium text-japhub-gray-medium">Carregando documentos...</p>
                  <p className="mt-1 text-xs text-japhub-gray-medium">Por favor, aguarde</p>
                </div>
              </div>
            </div>
          ) : allAttachments.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {allAttachments.map((file) => {
                const FileIcon = getFileIcon(file.mimeType);
                const iconColorClass = getFileIconColor(file.mimeType);
                const fileSize = formatFileSize(file.size);
                const fileDate = file.createdAt ? formatShortDate(file.createdAt) : '';
                const fileTypeLabel = getFileTypeLabel(file.mimeType);
                const isImage = file.mimeType?.startsWith('image/');
                const fileName = file.originalName || file.filename || 'Arquivo sem nome';
                const isDownloading = downloadingFileId === file.id;
                
                return (
                  <div
                    key={file.id}
                    className="group relative overflow-hidden rounded-xl border border-neutral-200 bg-white transition-all duration-200 hover:border-info-300 hover:shadow-lg hover:shadow-info-500/10"
                  >
                    {/* Preview de Imagem */}
                    {isImage && (
                      <div 
                        className="relative h-48 w-full cursor-pointer overflow-hidden bg-gradient-to-br from-neutral-50 to-neutral-100 transition-all duration-200 group-hover:brightness-95"
                        onClick={() => handlePreviewImage(file.id)}
                        onMouseEnter={() => {
                          if (!imageThumbnails[file.id]) {
                            loadImageThumbnail(file.id);
                          }
                        }}
                      >
                        {imageThumbnails[file.id] ? (
                          <>
                            <img
                              src={imageThumbnails[file.id]}
                              alt={fileName}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-200 group-hover:bg-black/20">
                              <div className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100">
                                <Eye className="h-5 w-5 text-japhub-black" />
                                <span className="text-sm font-medium text-japhub-black">Visualizar</span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-neutral-100">
                            <div className="text-center">
                              <ImageIcon className="mx-auto h-12 w-12 text-neutral-400" />
                              <p className="mt-2 text-xs text-neutral-500">Clique para visualizar</p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Conteúdo do Card */}
                    <div className={`p-4 ${isImage ? '' : 'pt-5'}`}>
                      {/* Ícone e Tipo */}
                      <div className="mb-3 flex items-start gap-3">
                        {!isImage && (
                          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconColorClass} shadow-sm transition-all duration-200 group-hover:scale-110`}>
                            <FileIcon className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p 
                            className="text-sm font-semibold text-japhub-black line-clamp-2 mb-1.5 leading-snug"
                            title={fileName}
                          >
                            {fileName}
                          </p>
                          <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-japhub-gray-medium">
                            {fileTypeLabel}
                          </span>
                        </div>
                      </div>
                      
                      {/* Informações Adicionais */}
                      <div className="mb-4 space-y-1.5 text-xs text-japhub-gray-medium">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5" />
                            Tamanho
                          </span>
                          <span className="font-medium text-japhub-black">{fileSize}</span>
                        </div>
                        {fileDate && (
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5" />
                              Data
                            </span>
                            <span className="font-medium text-japhub-black">{fileDate}</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Botões de Ação */}
                      <div className="flex items-center gap-2">
                        {isImage && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePreviewImage(file.id)}
                            className="flex-1 border-info-200 text-info-700 hover:bg-info-50 hover:border-info-300"
                          >
                            <Eye className="h-4 w-4 mr-1.5" />
                            Visualizar
                          </Button>
                        )}
                        <Button
                          variant={isImage ? "outline" : "primary"}
                          size="sm"
                          onClick={() => handleDownload(file.id, fileName)}
                          disabled={isDownloading}
                          className={`${isImage ? 'flex-1' : 'w-full'} ${
                            isImage 
                              ? 'border-info-200 text-info-700 hover:bg-info-50 hover:border-info-300' 
                              : 'bg-info-600 hover:bg-info-700'
                          }`}
                        >
                          {isDownloading ? (
                            <>
                              <div className="mr-1.5 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                              Baixando...
                            </>
                          ) : (
                            <>
                              <Download className="h-4 w-4 mr-1.5" />
                              Baixar
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                    
                    {/* Efeito de Hover */}
                    <div className="absolute inset-0 pointer-events-none rounded-xl bg-gradient-to-br from-info-500/0 to-info-500/0 transition-all duration-200 group-hover:from-info-500/5 group-hover:to-info-500/0" />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-neutral-100 to-neutral-200">
                <FileText className="h-10 w-10 text-neutral-400" />
              </div>
              <p className="text-base font-semibold text-japhub-gray-medium">Nenhum documento anexado</p>
              <p className="mt-1.5 max-w-sm text-sm text-japhub-gray-medium">
                Esta solicitação ainda não possui documentos anexados. Os anexos aparecerão aqui quando forem adicionados.
              </p>
            </div>
          )}
        </div>
        
        {/* Modal de Preview de Imagem */}
        {previewingImage && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => {
              setPreviewingImage(null);
              URL.revokeObjectURL(previewingImage);
            }}
          >
            <div className="relative max-h-full max-w-4xl">
              <button
                onClick={() => {
                  setPreviewingImage(null);
                  URL.revokeObjectURL(previewingImage);
                }}
                className="absolute -right-12 top-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                aria-label="Fechar preview"
              >
                <X className="h-6 w-6" />
              </button>
              <img
                src={previewingImage}
                alt="Preview"
                className="max-h-[90vh] max-w-full rounded-lg object-contain shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
        )}

        {/* Histórico de Validação Orçamentária */}
        {requestToDisplay.budgetChecks && requestToDisplay.budgetChecks.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-black flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-info-600" />
              Validações Orçamentárias
              <span className="ml-2 rounded-full bg-info-100 px-2.5 py-0.5 text-xs font-medium text-info-700">
                {requestToDisplay.budgetChecks.length}
              </span>
            </h3>
            <div className="space-y-3">
              {requestToDisplay.budgetChecks.map((check, index) => {
                const style = getBudgetStatusStyle(check.status);
                return (
                  <div key={index} className="rounded-lg border border-neutral-200 bg-neutral-50/50 p-4">
                    <div className="flex items-start justify-between mb-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${style.className}`}>
                        {style.label}
                      </span>
                      <span className="text-xs text-japhub-gray-medium">
                        {formatDate(check.checkedAt)}
                      </span>
                    </div>
                    <div className="grid gap-2 text-sm mt-3">
                      <div className="flex justify-between">
                        <span className="text-japhub-gray-medium">Saldo disponível:</span>
                        <span className="font-medium text-japhub-black">
                          {formatCurrencyBRL(check.availableBudget)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-japhub-gray-medium">Valor solicitado:</span>
                        <span className="font-medium text-japhub-black">
                          {formatCurrencyBRL(check.requestedAmount)}
                        </span>
                      </div>
                      {check.notes && (
                        <p className="text-sm text-japhub-gray-medium mt-2">{check.notes}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Histórico de Compliance */}
        {requestToDisplay.complianceReviews && requestToDisplay.complianceReviews.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-black flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-info-600" />
              Revisões de Compliance
              <span className="ml-2 rounded-full bg-info-100 px-2.5 py-0.5 text-xs font-medium text-info-700">
                {requestToDisplay.complianceReviews.length}
              </span>
            </h3>
            <div className="space-y-3">
              {requestToDisplay.complianceReviews.map((review, index) => {
                const style = getComplianceStatusStyle(review.status);
                return (
                  <div key={index} className="rounded-lg border border-neutral-200 bg-neutral-50/50 p-4">
                    <div className="flex items-start justify-between mb-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${style.className}`}>
                        {style.label}
                      </span>
                      <span className="text-xs text-japhub-gray-medium">
                        {review.reviewedAt ? formatDate(review.reviewedAt) : 'Pendente'}
                      </span>
                    </div>
                    {review.notes && (
                      <p className="text-sm text-japhub-gray-medium mt-2">{review.notes}</p>
                    )}
                    <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                      <div className="flex items-center gap-1">
                        {review.invoiceValid ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>NF válida</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {review.cnpjValid ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>CNPJ válido</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {review.contractAttached ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>Contrato anexado</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {review.documentsComplete ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>Documentos completos</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Histórico de Status */}
        {requestToDisplay.statusHistory && requestToDisplay.statusHistory.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-black flex items-center gap-2">
              <Clock className="h-5 w-5 text-info-600" />
              Histórico de Status
              <span className="ml-2 rounded-full bg-info-100 px-2.5 py-0.5 text-xs font-medium text-info-700">
                {requestToDisplay.statusHistory.length}
              </span>
            </h3>
            <div className="space-y-3">
              {requestToDisplay.statusHistory.map((history, index) => (
                <div key={index} className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50/50 p-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {history.fromStatus && (
                        <>
                          <StatusBadge value={history.fromStatus} />
                          <span className="text-japhub-gray-medium">→</span>
                        </>
                      )}
                      <StatusBadge value={history.toStatus} />
                    </div>
                    {history.notes && (
                      <p className="text-sm text-japhub-gray-medium mt-1">{history.notes}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2 text-xs text-japhub-gray-medium">
                      <User className="h-3 w-3" />
                      <span>{history.user?.name ?? 'Sistema'}</span>
                      <span>•</span>
                      <span>{formatDate(history.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </OverlayModal>
  );
};

