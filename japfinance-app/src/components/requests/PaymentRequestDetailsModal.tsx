import { useEffect, useState, useMemo } from 'react';
import { X, Calendar, User, Building2, FileText, Download, Clock, CheckCircle2, Check, AlertTriangle, XCircle, DollarSign, Hash, MapPin, CreditCard, FileCheck, Copy, Image as ImageIcon, FileSpreadsheet, FileCode, Eye, Receipt, Layers, Printer, Edit, Save, Clipboard, Trash2, Pencil } from 'lucide-react';
import { PaymentRequest, FileAttachment } from '../../services/types';
import { CurrencyInput } from '../ui/CurrencyInput';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { LazyImage } from '../ui/LazyImage';
import { formatCurrencyBRL, formatCNPJ, formatCPF, getDueDateLabel, formatDateLocal } from '../../utils/transformers';
import { filesApi, japFinanceApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';
import { getBudgetStatusStyle, getComplianceStatusStyle, getDisplayStatus } from '../../utils/status';
import { getUser } from '@japhub/shared';

interface PaymentRequestDetailsModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: () => void;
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
  
  return 'text-zinc-600 bg-zinc-50';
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

// Interface para guias de ISS parseadas
interface ParsedISSGuide {
  numero: number;
  competencia: string;
  valor: string;
  vencimento: string;
  unidade?: string;
  linhaDigitavel?: string;
}

interface ParsedISSData {
  tipoISS: string;
  pessoaTipo?: string;
  guias: ParsedISSGuide[];
  observacoes?: string;
}

// Função para fazer parse da descrição e extrair dados das guias de ISS
const parseISSFromDescription = (description: string): ParsedISSData | null => {
  if (!description) return null;
  
  // Verificar se é uma solicitação de ISS
  const isISSProprio = description.toLowerCase().includes('iss próprio') || description.toLowerCase().includes('iss proprio');
  const isISSRetido = description.toLowerCase().includes('iss retido');
  
  if (!isISSProprio && !isISSRetido) return null;
  
  // Extrair tipo
  let tipoISS = isISSProprio ? 'ISS Próprio' : 'ISS Retido';
  
  // Extrair tipo de pessoa (para ISS Próprio)
  let pessoaTipo: string | undefined;
  if (isISSProprio) {
    if (description.toLowerCase().includes('pessoa física') || description.toLowerCase().includes('pessoa fisica')) {
      pessoaTipo = 'Pessoa Física';
    } else if (description.toLowerCase().includes('pessoa jurídica') || description.toLowerCase().includes('pessoa juridica')) {
      pessoaTipo = 'Pessoa Jurídica';
    }
  }
  
  // Extrair guias
  const guias: ParsedISSGuide[] = [];
  
  // Padrão: "1. Comp: Jan/2026 | Valor: R$ 25,88 | Venc: 12/01/2026 | Unidade: Matriz | Linha: 816200..."
  const guiaPattern = /(\d+)\.\s*(?:\(?(?:PF|PJ)\)?\.?\s*)?Comp:\s*(\w+\/\d{4})\s*\|\s*Valor:\s*(R\$\s*[\d.,]+)\s*\|\s*Venc:\s*(\d{2}\/\d{2}\/\d{4})(?:\s*\|\s*Unidade:\s*([^\n|]+))?(?:\s*\|\s*Linha:\s*([^\n]+))?/g;
  
  let match;
  while ((match = guiaPattern.exec(description)) !== null) {
    guias.push({
      numero: parseInt(match[1], 10),
      competencia: match[2],
      valor: match[3],
      vencimento: match[4],
      unidade: match[5]?.trim(),
      linhaDigitavel: match[6]?.trim().replace('...', ''),
    });
  }
  
  // Extrair observações
  const obsMatch = description.match(/Observações:\n(.+)/s);
  const observacoes = obsMatch ? obsMatch[1].trim() : undefined;
  
  if (guias.length === 0) return null;
  
  return {
    tipoISS,
    pessoaTipo,
    guias,
    observacoes,
  };
};

export const PaymentRequestDetailsModal = ({ request, isOpen, onClose, onUpdated }: PaymentRequestDetailsModalProps) => {
  const [fullRequest, setFullRequest] = useState<PaymentRequest | null>(null);
  const [isLoadingRequest, setIsLoadingRequest] = useState(false);
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [imageThumbnails, setImageThumbnails] = useState<Record<string, string>>({});
  const [previewingImage, setPreviewingImage] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<string | null>(null);
  
  const currentUser = useMemo(() => getUser(), []);
  const isRequester = currentUser?.id && request?.requesterId && currentUser.id === request.requesterId;
  const isAdmin = currentUser?.role === 'admin';
  
  const STATUSES_BLOCK_DELETE = ['COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];
  const canDeleteAttachments = isRequester && request?.status && !STATUSES_BLOCK_DELETE.includes(request.status);
  
  // Estados para edição inline de valor (apenas admins)
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const [editedAmount, setEditedAmount] = useState<number | undefined>(undefined);
  const [isSavingAmount, setIsSavingAmount] = useState(false);

  // Estados para edição de vencimentos
  const [isEditingDueDates, setIsEditingDueDates] = useState(false);
  const [editedDueDates, setEditedDueDates] = useState<Map<string, string>>(new Map()); // installmentId → dueDate (YYYY-MM-DD)
  const [isSavingDueDates, setIsSavingDueDates] = useState(false);

  // Buscar dados atualizados quando o modal abrir ou quando o request mudar
  useEffect(() => {
    // Limpar estado imediatamente quando o request.id mudar ou quando fechar
    if (!isOpen || !request?.id) {
      setFullRequest(null);
      setCurrentRequestId(null);
      setAttachments([]);
      setImageThumbnails({});
      setIsLoadingRequest(false);
      return;
    }

    // Se o request.id mudou, limpar estado anterior ANTES de carregar novo request
    if (currentRequestId !== request.id) {
      setFullRequest(null);
      setCurrentRequestId(request.id);
      setAttachments([]);
      setImageThumbnails({});
    }

    setIsLoadingRequest(true);

    const fetchFullRequest = async () => {
      try {
        // Usar modo 'modal' para include mais leve (otimização)
        const full = await japFinanceApi.getRequest(request.id, 'modal');
        // Só atualizar se ainda estamos carregando o mesmo request (evita race condition)
        if (currentRequestId === request.id || currentRequestId === null) {
          // Garantir que arrays estejam definidos
          if (full) {
            if (!Array.isArray(full.statusHistory)) {
              full.statusHistory = [];
            }
            if (!Array.isArray(full.schedules)) {
              full.schedules = [];
            }
            if (!Array.isArray(full.installments)) {
              full.installments = [];
            }
            if (!Array.isArray(full.budgetChecks)) {
              full.budgetChecks = [];
            }
            if (!Array.isArray(full.complianceReviews)) {
              full.complianceReviews = [];
            }
          }
          setFullRequest(full);
          setCurrentRequestId(request.id);
        }
      } catch (error: any) {
        console.error('Erro ao carregar solicitação atualizada:', error);
        // Só usar fallback se ainda estamos no mesmo request
        if (currentRequestId === request.id || currentRequestId === null) {
          setFullRequest(request);
          setCurrentRequestId(request.id);
        }
      } finally {
        setIsLoadingRequest(false);
      }
    };

    fetchFullRequest();
  }, [isOpen, request?.id, currentRequestId]);
  
  // Recarregar quando o request prop mudar (mesmo que o ID seja o mesmo)
  useEffect(() => {
    if (isOpen && request?.id && fullRequest?.id === request.id) {
      // Se o request prop mudou mas o ID é o mesmo, recarregar os dados
      const fetchFullRequest = async () => {
        try {
          setIsLoadingRequest(true);
          const full = await japFinanceApi.getRequest(request.id);
          if (full) {
            if (!Array.isArray(full.statusHistory)) {
              full.statusHistory = [];
            }
            if (!Array.isArray(full.schedules)) {
              full.schedules = [];
            }
            if (!Array.isArray(full.installments)) {
              full.installments = [];
            }
            if (!Array.isArray(full.budgetChecks)) {
              full.budgetChecks = [];
            }
            if (!Array.isArray(full.complianceReviews)) {
              full.complianceReviews = [];
            }
          }
          setFullRequest(full);
        } catch (error: any) {
          console.error('Erro ao recarregar solicitação:', error);
        } finally {
          setIsLoadingRequest(false);
        }
      };
      
      // Só recarregar se o request realmente mudou (comparar installments/schedules)
      const currentInstallments = JSON.stringify(fullRequest?.installments || []);
      const newInstallments = JSON.stringify(request?.installments || []);
      const currentSchedules = JSON.stringify(fullRequest?.schedules || []);
      const newSchedules = JSON.stringify(request?.schedules || []);
      
      if (currentInstallments !== newInstallments || currentSchedules !== newSchedules) {
        fetchFullRequest();
      }
    }
  }, [isOpen, request, fullRequest?.id]);

  // Usar fullRequest se disponível. 
  // IMPORTANTE: Não usar request prop enquanto está carregando para evitar mostrar dados antigos
  // Só usar request como fallback se a requisição falhar E ainda estivermos no mesmo request
  const displayRequest = fullRequest || (isLoadingRequest ? null : (request?.id === currentRequestId ? request : null));

  const loadAttachments = async () => {
    const currentRequest = displayRequest || request;
    if (!currentRequest?.id) {
      setAttachments([]);
      return;
    }

    const mapFileToAttachment = (file: any): FileAttachment => ({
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
    });
    
    try {
      setLoadingAttachments(true);
      
      const uniqueMap = new Map<string, FileAttachment>();

      // 1) Anexos que já vieram no objeto request (relação direta paymentRequestId)
      if (currentRequest.attachments && Array.isArray(currentRequest.attachments)) {
        currentRequest.attachments.forEach((att: any) => {
          if (att.id) uniqueMap.set(att.id, mapFileToAttachment(att));
        });
      }

      // 2) Anexos dos schedules que já vieram no objeto request (relação paymentScheduleId)
      if (currentRequest.schedules && Array.isArray(currentRequest.schedules)) {
        currentRequest.schedules.forEach((schedule: any) => {
          if (schedule.attachments && Array.isArray(schedule.attachments)) {
            schedule.attachments.forEach((att: any) => {
              if (att.id && !uniqueMap.has(att.id)) {
                uniqueMap.set(att.id, mapFileToAttachment(att));
              }
            });
          }
        });
      }

      // Se já temos anexos do cache, usar eles
      if (uniqueMap.size > 0) {
        const cached = Array.from(uniqueMap.values());
        setAttachments(cached);
        console.log(`✅ ${cached.length} anexo(s) carregado(s) do cache para ${currentRequest.id}`);
      } else {
        // Buscar da API: arquivos do request + arquivos dos schedules
        try {
          const fetchPromises: Promise<any[]>[] = [
            filesApi.getFilesByPaymentRequest(currentRequest.id).catch(() => []),
          ];

          // Buscar comprovantes de cada schedule
          if (currentRequest.schedules && Array.isArray(currentRequest.schedules)) {
            currentRequest.schedules.forEach((schedule: any) => {
              if (schedule.id) {
                fetchPromises.push(
                  filesApi.getFilesByPaymentSchedule(schedule.id).catch(() => [])
                );
              }
            });
          }

          const results = await Promise.all(fetchPromises);
          
          results.forEach((files) => {
            (files || []).forEach((file: any) => {
              if (file.id && !uniqueMap.has(file.id)) {
                uniqueMap.set(file.id, mapFileToAttachment(file));
              }
            });
          });

          const allFiles = Array.from(uniqueMap.values());
          setAttachments(allFiles);
          
          if (allFiles.length > 0) {
            console.log(`✅ ${allFiles.length} anexo(s) buscado(s) da API para ${currentRequest.id}`);
          } else {
            console.log(`ℹ️ Nenhum anexo encontrado para ${currentRequest.id}`);
          }
        } catch (apiError: any) {
          console.error('Erro ao buscar anexos da API:', apiError);
          setAttachments([]);
          
          if (apiError?.response?.status && apiError.response.status !== 404) {
            const errorMessage = apiError?.response?.data?.message || apiError?.message || 'Erro desconhecido';
            toast.error(`Não foi possível carregar os anexos: ${errorMessage}`);
          }
        }
      }
    } catch (error: any) {
      console.error('Erro geral ao carregar anexos:', error);
      setAttachments([]);
    } finally {
      setLoadingAttachments(false);
    }
  };

  useEffect(() => {
    const currentRequest = displayRequest || request;
    if (currentRequest?.id && isOpen) {
      // Sempre recarregar anexos quando o modal abrir
      loadAttachments();
    } else {
      // Limpar anexos quando fechar o modal
      setAttachments([]);
      setLoadingAttachments(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayRequest?.id, isOpen]);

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

  // Funções para edição de vencimentos
  const handleStartEditingDueDates = () => {
    // Inicializar datas editadas com as datas atuais
    const initialDates = new Map<string, string>();
    const currentRequest = displayRequest || request;
    if (currentRequest?.installments) {
      currentRequest.installments.forEach(inst => {
        if (inst.id && inst.dueDate) {
          // Converter ISO para YYYY-MM-DD
          const dateStr = inst.dueDate.includes('T') 
            ? inst.dueDate.split('T')[0] 
            : inst.dueDate.substring(0, 10);
          initialDates.set(inst.id, dateStr);
        }
      });
    }
    setEditedDueDates(initialDates);
    setIsEditingDueDates(true);
  };

  const handleCancelEditingDueDates = () => {
    setIsEditingDueDates(false);
    setEditedDueDates(new Map());
  };

  const handleStartEditingAmount = () => {
    const currentRequest = fullRequest || request;
    if (!currentRequest) return;
    setEditedAmount(currentRequest.amount ?? currentRequest.grossAmount ?? 0);
    setIsEditingAmount(true);
  };

  const handleCancelEditingAmount = () => {
    setIsEditingAmount(false);
    setEditedAmount(undefined);
  };

  const handleSaveAmount = async () => {
    const currentRequest = fullRequest || request;
    if (!currentRequest || editedAmount === undefined || editedAmount <= 0) {
      toast.error('Informe um valor válido.');
      return;
    }
    const originalAmount = currentRequest.amount ?? currentRequest.grossAmount ?? 0;
    if (editedAmount === originalAmount) {
      setIsEditingAmount(false);
      return;
    }
    try {
      setIsSavingAmount(true);
      await japFinanceApi.updateRequest(currentRequest.id, { amount: editedAmount });
      toast.success('Valor atualizado com sucesso!');
      const updated = await japFinanceApi.getRequest(currentRequest.id, 'modal');
      setFullRequest(updated);
      setIsEditingAmount(false);
      setEditedAmount(undefined);
      onUpdated?.();
    } catch (error: any) {
      console.error('Erro ao salvar valor:', error);
      toast.error(error?.response?.data?.message || 'Não foi possível atualizar o valor.');
    } finally {
      setIsSavingAmount(false);
    }
  };

  const handleDueDateChange = (installmentId: string, newDate: string) => {
    setEditedDueDates(prev => {
      const updated = new Map(prev);
      updated.set(installmentId, newDate);
      return updated;
    });
  };

  const handleSaveDueDates = async () => {
    const currentRequest = displayRequest || request;
    if (!currentRequest) return;

    try {
      setIsSavingDueDates(true);

      // Encontrar parcelas que foram alteradas
      const installmentsToUpdate = currentRequest.installments?.filter(inst => {
        if (!inst.id || !inst.dueDate) return false;
        const originalDate = inst.dueDate.includes('T') 
          ? inst.dueDate.split('T')[0] 
          : inst.dueDate.substring(0, 10);
        const editedDate = editedDueDates.get(inst.id);
        return editedDate && editedDate !== originalDate;
      }) || [];

      if (installmentsToUpdate.length === 0) {
        toast('Nenhuma data foi alterada.');
        setIsEditingDueDates(false);
        return;
      }

      // Atualizar cada parcela alterada
      for (const inst of installmentsToUpdate) {
        const newDate = editedDueDates.get(inst.id!);
        if (newDate) {
          // Converter YYYY-MM-DD para ISO (meio-dia local para evitar timezone)
          const isoDate = `${newDate}T12:00:00`;
          await japFinanceApi.updateInstallment(inst.id!, {
            dueDate: isoDate,
          });
        }
      }

      toast.success(`${installmentsToUpdate.length} vencimento(s) atualizado(s) com sucesso!`);
      
      // Recarregar request para mostrar dados atualizados
      const updated = await japFinanceApi.getRequest(currentRequest.id, 'modal');
      setFullRequest(updated);
      
      // Sair do modo de edição
      setIsEditingDueDates(false);
      setEditedDueDates(new Map());
    } catch (error: any) {
      console.error('Erro ao salvar vencimentos:', error);
      toast.error(error?.response?.data?.message || 'Não foi possível atualizar os vencimentos.');
    } finally {
      setIsSavingDueDates(false);
    }
  };

  const handleCopyId = async () => {
    const currentRequest = displayRequest || request;
    if (!currentRequest) return;
    try {
      await navigator.clipboard.writeText(currentRequest.id);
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
      let errorMessage = error?.response?.data?.message || error?.message || 'Erro desconhecido';
      
      // Melhorar mensagem de erro para arquivo não encontrado
      if (errorMessage.includes('Arquivo físico não encontrado') || errorMessage.includes('Arquivo não encontrado')) {
        errorMessage = 'O arquivo não foi encontrado no servidor. Ele pode ter sido removido ou não foi salvo corretamente. Entre em contato com o suporte.';
      }
      
      toast.error(`Erro ao baixar arquivo: ${errorMessage}`, {
        duration: 6000,
      });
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

  const handleDeleteAttachment = async (fileId: string) => {
    try {
      setDeletingFileId(fileId);
      await filesApi.deleteFile(fileId);
      setAttachments((prev) => prev.filter((f) => f.id !== fileId));
      setConfirmDeleteFileId(null);
      toast.success('Anexo excluído com sucesso');
      loadAttachments();
    } catch (error: any) {
      console.error('Erro ao excluir anexo:', error);
      const msg = error?.response?.data?.message || error?.message || 'Erro ao excluir anexo';
      toast.error(msg);
    } finally {
      setDeletingFileId(null);
    }
  };

  const handlePrint = () => {
    const currentRequest = displayRequest || request;
    if (!currentRequest) return;

    // Criar uma nova janela para impressão
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Não foi possível abrir a janela de impressão. Verifique se o bloqueador de pop-ups está desativado.');
      return;
    }

    // Função para escapar HTML
    const escapeHtml = (text: string | null | undefined): string => {
      if (!text) return '';
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    };

    // Formatar dados para impressão
    const formatDateForPrint = (date: string) => {
      return formatDateLocal(date);
    };

    const getStatusLabel = (status: string) => {
      const statusMap: Record<string, string> = {
        'PENDING': 'Pendente',
        'APPROVED': 'Aprovada',
        'REJECTED': 'Rejeitada',
        'SCHEDULED': 'Programada',
        'PAID': 'Paga',
        'CLOSED': 'Fechada',
        'CANCELED': 'Cancelada',
        'AWAITING_SCHEDULING': 'Aguardando Programação',
        'AWAITING_COMPLIANCE': 'Aguardando Compliance',
      };
      return statusMap[status] || status;
    };

    const getPaymentMethodLabel = (method: string) => {
      const methodMap: Record<string, string> = {
        'PIX': 'PIX',
        'BOLETO': 'BOLETO',
        'CARD': 'CARTÃO',
        'TED': 'TED',
        'TRANSFER': 'TRANSFERÊNCIA',
        'TEF': 'TEF',
        'ENCONTRO_DE_CONTAS': 'ENCONTRO DE CONTAS',
        'ARQUIVO_BANCARIO': 'ARQUIVO BANCÁRIO',
        'DINHEIRO': 'DINHEIRO',
        'DINHEIRO_LOGISTICA': 'DINHEIRO LOGÍSTICA',
      };
      return methodMap[method] || method;
    };

    // Construir HTML para impressão
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
            <title>Detalhes da Solicitação - ${currentRequest.id.slice(0, 8)}</title>
          <style>
            @media print {
              @page {
                margin: 1.5cm;
              }
              body {
                margin: 0;
                padding: 0;
              }
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              font-size: 12px;
              line-height: 1.6;
              color: #1a1a1a;
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              border-bottom: 3px solid #3b82f6;
              padding-bottom: 15px;
              margin-bottom: 20px;
            }
            .header h1 {
              font-size: 24px;
              margin: 0 0 10px 0;
              color: #1a1a1a;
            }
            .header-info {
              display: flex;
              justify-content: space-between;
              font-size: 11px;
              color: #666;
              margin-top: 10px;
            }
            .section {
              margin-bottom: 25px;
              page-break-inside: avoid;
            }
            .section-title {
              font-size: 16px;
              font-weight: bold;
              color: #3b82f6;
              margin-bottom: 12px;
              padding-bottom: 8px;
              border-bottom: 2px solid #e5e7eb;
            }
            .info-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 15px;
              margin-bottom: 15px;
            }
            .info-item {
              margin-bottom: 10px;
            }
            .info-label {
              font-size: 10px;
              text-transform: uppercase;
              color: #666;
              margin-bottom: 4px;
              font-weight: 600;
            }
            .info-value {
              font-size: 13px;
              font-weight: 600;
              color: #1a1a1a;
            }
            .highlight-box {
              background: #eff6ff;
              border: 1px solid #bfdbfe;
              border-radius: 8px;
              padding: 15px;
              margin-bottom: 15px;
            }
            .highlight-value {
              font-size: 20px;
              font-weight: bold;
              color: #1e40af;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }
            table th {
              background: #f3f4f6;
              padding: 10px;
              text-align: left;
              font-size: 11px;
              font-weight: 600;
              text-transform: uppercase;
              color: #374151;
              border-bottom: 2px solid #d1d5db;
            }
            table td {
              padding: 10px;
              border-bottom: 1px solid #e5e7eb;
              font-size: 12px;
            }
            table tr:last-child td {
              border-bottom: none;
            }
            .status-badge {
              display: inline-block;
              padding: 4px 12px;
              border-radius: 12px;
              font-size: 10px;
              font-weight: 600;
              text-transform: uppercase;
            }
            .footer {
              margin-top: 30px;
              padding-top: 15px;
              border-top: 1px solid #e5e7eb;
              font-size: 10px;
              color: #666;
              text-align: center;
            }
            @media print {
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${escapeHtml(currentRequest.expenseType || currentRequest.itemCategory || currentRequest.description?.substring(0, 50) || 'Solicitação de Pagamento')}</h1>
            <div class="header-info">
              <div>
                <strong>ID:</strong> ${currentRequest.id}<br>
                <strong>Criada em:</strong> ${formatDateForPrint(currentRequest.createdAt)}
                ${currentRequest.updatedAt && currentRequest.updatedAt !== currentRequest.createdAt ? `<br><strong>Atualizada em:</strong> ${formatDateForPrint(currentRequest.updatedAt)}` : ''}
              </div>
              <div>
                <strong>Status:</strong> 
                <span class="status-badge" style="background: #dbeafe; color: #1e40af;">
                  ${getStatusLabel(currentRequest.status)}
                </span>
                <div style="margin-top: 8px; font-size: 10px; color: #666;">
                  Relatório gerado em: ${new Date().toLocaleString('pt-BR', { 
                    day: '2-digit', 
                    month: '2-digit', 
                    year: 'numeric', 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Informações Principais</div>
            <div class="highlight-box">
              <div class="info-label">Valor Total</div>
              <div class="highlight-value">${formatCurrencyBRL(currentRequest.amount ?? currentRequest.grossAmount)}</div>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">${getDueDateLabel(currentRequest.paymentMethod || null)}</div>
                <div class="info-value">${formatDateForPrint(currentRequest.dueDate)}</div>
              </div>
              ${currentRequest.paymentMethod ? `
              <div class="info-item">
                <div class="info-label">Forma de Pagamento</div>
                <div class="info-value">${getPaymentMethodLabel(currentRequest.paymentMethod)}</div>
              </div>
              ` : ''}
              ${(() => {
                // Buscar data programada (primeira schedule SCHEDULED ou PAID)
                const scheduledPayment = currentRequest.schedules?.find(s => s.status === 'SCHEDULED' || s.status === 'PAID');
                if (scheduledPayment && scheduledPayment.scheduledDate) {
                  return `
                    <div class="info-item">
                      <div class="info-label">Data Programada</div>
                      <div class="info-value">${formatDateForPrint(scheduledPayment.scheduledDate)}</div>
                    </div>
                  `;
                }
                return '';
              })()}
              ${(() => {
                // Buscar data de pagamento (primeira schedule PAID ou installment pago)
                const paidSchedule = currentRequest.schedules?.find(s => s.status === 'PAID' && s.executedDate);
                const paidInstallment = currentRequest.installments?.find(i => i.paidAt);
                if (paidSchedule && paidSchedule.executedDate) {
                  return `
                    <div class="info-item">
                      <div class="info-label">Data de Pagamento</div>
                      <div class="info-value">${formatDateForPrint(paidSchedule.executedDate)}</div>
                    </div>
                  `;
                } else if (paidInstallment && paidInstallment.paidAt) {
                  return `
                    <div class="info-item">
                      <div class="info-label">Data de Pagamento</div>
                      <div class="info-value">${formatDateForPrint(paidInstallment.paidAt)}</div>
                    </div>
                  `;
                }
                return '';
              })()}
              <div class="info-item">
                <div class="info-label">Solicitante</div>
                <div class="info-value">${escapeHtml(currentRequest.requester?.name || 'N/A')}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Centro de Custo</div>
                <div class="info-value">${escapeHtml(currentRequest.costCenter)}</div>
              </div>
              ${currentRequest.department ? `
              <div class="info-item">
                <div class="info-label">Departamento</div>
                <div class="info-value">${escapeHtml(currentRequest.department.name)}</div>
              </div>
              ` : ''}
            </div>
          </div>

          ${(currentRequest.supplierName || currentRequest.supplierCnpj || currentRequest.documentNumber || currentRequest.physicalPersonName || currentRequest.cpf) ? `
          <div class="section">
            <div class="section-title">${(() => {
              const itemNormalized = currentRequest.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
              const isRPA = itemNormalized.includes('RPA');
              const isPensao = itemNormalized.includes('PENSAO');
              if (isRPA) return 'Dados do Autônomo (RPA)';
              if (isPensao) return 'Dados do Beneficiário (Pessoa Física)';
              return 'Fornecedor e Documentação';
            })()}</div>
            <div class="info-grid">
              ${(() => {
                const itemNormalized = currentRequest.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
                const isRPA = itemNormalized.includes('RPA');
                const isPensao = itemNormalized.includes('PENSAO');
                const isPhysicalPersonItem = isRPA || isPensao;
                
                if (isPhysicalPersonItem) {
                  return `
                    ${currentRequest.physicalPersonName ? `
                    <div class="info-item">
                      <div class="info-label">Pessoa Física</div>
                      <div class="info-value">${escapeHtml(currentRequest.physicalPersonName)}</div>
                    </div>
                    ` : ''}
                    ${currentRequest.cpf ? `
                    <div class="info-item">
                      <div class="info-label">CPF</div>
                      <div class="info-value">${formatCPF(currentRequest.cpf)}</div>
                    </div>
                    ` : ''}
                  `;
                } else {
                  return `
                    ${currentRequest.supplierName ? `
                    <div class="info-item">
                      <div class="info-label">Fornecedor</div>
                      <div class="info-value">${escapeHtml(currentRequest.supplierName)}</div>
                    </div>
                    ` : ''}
                    ${currentRequest.supplierCnpj ? `
                    <div class="info-item">
                      <div class="info-label">CNPJ</div>
                      <div class="info-value">${formatCNPJ(currentRequest.supplierCnpj)}</div>
                    </div>
                    ` : ''}
                    ${currentRequest.documentNumber ? `
                    <div class="info-item">
                      <div class="info-label">Número do Documento</div>
                      <div class="info-value">${escapeHtml(currentRequest.documentNumber)}</div>
                    </div>
                    ` : ''}
                  `;
                }
              })()}
            </div>
            ${currentRequest.invoiceLaunched !== undefined ? `
            <div style="margin-top: 15px; padding: 10px; background: ${currentRequest.invoiceLaunched ? '#d1fae5' : '#fef3c7'}; border-radius: 6px;">
              <strong>Status da Nota Fiscal:</strong> ${currentRequest.invoiceLaunched ? 'NF Lançada no Sistema Contábil' : 'NF Pendente de Lançamento'}
            </div>
            ` : ''}
          </div>
          ` : ''}

          ${currentRequest.description ? `
          <div class="section">
            <div class="section-title">Descrição</div>
            <p style="margin: 0; line-height: 1.8;">${escapeHtml(currentRequest.description)}</p>
          </div>
          ` : ''}

          ${currentRequest.installments && currentRequest.installments.length > 0 ? `
          <div class="section">
            <div class="section-title">Parcelas (${currentRequest.installments.length})</div>
            <table>
              <thead>
                <tr>
                  <th>Parcela</th>
                  <th>Valor</th>
                  <th>Vencimento</th>
                  <th>Valor Pago</th>
                  <th>Data Pagamento</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${(currentRequest.installments || []).map((inst) => {
                  const isPaid = !!inst.paidAt;
                  const dueDate = inst.dueDate ? new Date(inst.dueDate) : null;
                  const isOverdue = dueDate && dueDate < new Date() && !isPaid && inst.amount > 0;
                  return `
                    <tr>
                      <td>${inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª Parcela`}</td>
                      <td><strong>${formatCurrencyBRL(inst.amount)}</strong></td>
                      <td>${inst.dueDate ? formatDateForPrint(inst.dueDate) : '—'}</td>
                      <td>${inst.paidAmount ? formatCurrencyBRL(inst.paidAmount) : '—'}</td>
                      <td>${inst.paidAt ? formatDateForPrint(inst.paidAt) : '—'}</td>
                      <td>${isPaid ? '✓ Paga' : isOverdue ? '⚠ Vencida' : 'Pendente'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
              <tfoot>
                <tr style="background: #f3f4f6; font-weight: bold;">
                  <td colspan="2">Total</td>
                  <td colspan="4">${formatCurrencyBRL((currentRequest.installments || []).reduce((sum, inst) => sum + inst.amount, 0))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          ` : ''}

          ${currentRequest.schedules && currentRequest.schedules.length > 0 ? `
          <div class="section">
            <div class="section-title">Programações de Pagamento (${currentRequest.schedules.length})</div>
            <table>
              <thead>
                <tr>
                  <th>Método</th>
                  <th>Data Programada</th>
                  <th>Data Executada</th>
                  <th>Status</th>
                  <th>Observações</th>
                </tr>
              </thead>
              <tbody>
                ${currentRequest.schedules.map((schedule) => {
                  return `
                    <tr>
                      <td>${getPaymentMethodLabel(schedule.paymentMethod)}</td>
                      <td>${formatDateForPrint(schedule.scheduledDate)}</td>
                      <td>${schedule.executedDate ? formatDateForPrint(schedule.executedDate) : '—'}</td>
                      <td>${schedule.status === 'PAID' ? '✓ Paga' : schedule.status === 'SCHEDULED' ? 'Programada' : schedule.status === 'PENDING' ? 'Pendente' : schedule.status === 'CANCELED' ? 'Cancelada' : schedule.status}</td>
                      <td>${schedule.notes ? escapeHtml(schedule.notes) : '—'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          ` : ''}

          ${(currentRequest.bankName || currentRequest.agency || currentRequest.account || currentRequest.pixKey || currentRequest.beneficiaryName) ? `
          <div class="section">
            <div class="section-title">Dados Bancários</div>
            <div class="info-grid">
              ${currentRequest.bankName ? `
              <div class="info-item">
                <div class="info-label">Banco</div>
                <div class="info-value">${escapeHtml(currentRequest.bankName)}</div>
              </div>
              ` : ''}
              ${currentRequest.agency ? `
              <div class="info-item">
                <div class="info-label">Agência</div>
                <div class="info-value">${escapeHtml(currentRequest.agency)}</div>
              </div>
              ` : ''}
              ${currentRequest.account ? `
              <div class="info-item">
                <div class="info-label">Conta</div>
                <div class="info-value">${escapeHtml(currentRequest.account)}</div>
              </div>
              ` : ''}
              ${currentRequest.pixKey ? `
              <div class="info-item">
                <div class="info-label">Chave PIX</div>
                <div class="info-value">${escapeHtml(currentRequest.pixKey)}</div>
              </div>
              ` : ''}
              ${currentRequest.beneficiaryName ? `
              <div class="info-item">
                <div class="info-label">Nome do Beneficiário</div>
                <div class="info-value">${escapeHtml(currentRequest.beneficiaryName)}</div>
              </div>
              ` : ''}
            </div>
          </div>
          ` : ''}

          ${currentRequest.status === 'CANCELED' && currentRequest.cancellationReason ? `
          <div class="section">
            <div class="section-title">Motivo do Cancelamento</div>
            <div style="padding: 15px; background: #fee2e2; border: 1px solid #fecaca; border-radius: 6px;">
              <p style="margin: 0; color: #991b1b;">${escapeHtml(currentRequest.cancellationReason)}</p>
            </div>
          </div>
          ` : ''}

          ${currentRequest.complianceNotes ? `
          <div class="section">
            <div class="section-title">Notas de Compliance</div>
            <div style="padding: 15px; background: #dbeafe; border: 1px solid #bfdbfe; border-radius: 6px;">
              <p style="margin: 0; color: #1e40af;">${escapeHtml(currentRequest.complianceNotes)}</p>
            </div>
          </div>
          ` : ''}

          <div class="footer">
            <p>Documento gerado em ${new Date().toLocaleString('pt-BR')}</p>
            <p>JAPHub - Sistema de Gestão Financeira</p>
          </div>
        </body>
      </html>
    `;

    // Escrever conteúdo e imprimir
    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // Aguardar carregamento e imprimir
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
        // Fechar a janela após impressão (opcional)
        // printWindow.close();
      }, 250);
    };
  };

  // Combinar anexos do request, dos schedules e da API (evitar duplicatas)
  // IMPORTANTE: Todos os hooks devem vir ANTES de qualquer return condicional
  const allAttachments = useMemo(() => {
    const currentRequest = displayRequest || request;
    if (!currentRequest) return [];
    
    const requestAttachments: FileAttachment[] = currentRequest.attachments || [];
    const apiAttachments: FileAttachment[] = attachments || [];
    
    const uniqueAttachments = new Map<string, FileAttachment>();
    
    requestAttachments.forEach((att) => {
      uniqueAttachments.set(att.id, att);
    });
    
    // Incluir anexos dos schedules (comprovantes vinculados ao paymentScheduleId)
    if (currentRequest.schedules && Array.isArray(currentRequest.schedules)) {
      currentRequest.schedules.forEach((schedule: any) => {
        if (schedule.attachments && Array.isArray(schedule.attachments)) {
          schedule.attachments.forEach((att: any) => {
            if (att.id && !uniqueAttachments.has(att.id)) {
              uniqueAttachments.set(att.id, {
                id: att.id,
                filename: att.filename || att.id,
                originalName: att.originalName || att.filename || 'Arquivo sem nome',
                path: att.path || '',
                mimeType: att.mimeType || 'application/octet-stream',
                size: typeof att.size === 'number' ? att.size : Number(att.size) || 0,
                createdAt: typeof att.createdAt === 'string' ? att.createdAt : new Date(att.createdAt).toISOString(),
              });
            }
          });
        }
      });
    }
    
    apiAttachments.forEach((att) => {
      if (!uniqueAttachments.has(att.id)) {
        uniqueAttachments.set(att.id, att);
      }
    });
    
    return Array.from(uniqueAttachments.values());
  }, [displayRequest, displayRequest?.attachments, displayRequest?.schedules, request, request?.attachments, request?.schedules, attachments]);

  // Não usar request prop enquanto está carregando para evitar mostrar dados antigos
  // Se displayRequest for null e estiver carregando, mostrar loading
  // Se displayRequest for null e não estiver carregando, usar request como fallback (caso de erro)
  const currentRequest = displayRequest || (!isLoadingRequest ? request : null);
  
  // Mostrar loading se estiver carregando e não tiver dados para exibir
  if (isLoadingRequest && !currentRequest) {
    return (
      <OverlayModal isOpen={isOpen} onClose={onClose} title="Detalhes da Solicitação" size="xl">
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-4">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-info-200 border-t-info-600"></div>
            <div className="text-center">
              <p className="text-sm font-medium text-japhub-gray-medium">Carregando detalhes...</p>
              <p className="mt-1 text-xs text-japhub-gray-medium">Por favor, aguarde</p>
            </div>
          </div>
        </div>
      </OverlayModal>
    );
  }
  
  if (!currentRequest) return null;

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
    return formatDateLocal(date);
  };

  const displayTitle = currentRequest.expenseType || currentRequest.itemCategory || currentRequest.description?.substring(0, 50) || 'Solicitação de pagamento';

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Detalhes da Solicitação" size="xl">
      <div className="space-y-6">
        {/* Header com Status */}
        <div className="flex items-start justify-between border-b border-neutral-200 pb-5">
          <div className="flex-1">
            <h2 className="font-sans text-2xl font-semibold text-japhub-text">{displayTitle}</h2>
            {currentRequest.description && (
              <p className="mt-2 text-sm text-japhub-gray-medium leading-relaxed">{currentRequest.description}</p>
            )}
            <div className="mt-3 flex items-center gap-4 text-xs text-japhub-gray-medium">
              <button
                onClick={handleCopyId}
                className="flex items-center gap-1.5 hover:text-info-600 transition-colors group"
                title="Clique para copiar ID completo"
                aria-label="Copiar ID da solicitação"
              >
                <span className="font-mono">ID: {currentRequest.id.slice(0, 8)}...</span>
                <Copy className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
              </button>
              <span>•</span>
              <span>Criada em {formatShortDate(currentRequest.createdAt)}</span>
              {currentRequest.updatedAt && currentRequest.updatedAt !== currentRequest.createdAt && (
                <>
                  <span>•</span>
                  <span>Atualizada em {formatShortDate(currentRequest.updatedAt)}</span>
                </>
              )}
            </div>
          </div>
          <div className="ml-4 flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrint}
              title="Imprimir detalhes da solicitação"
              aria-label="Imprimir solicitação"
              disabled={isLoadingRequest}
            >
              <Printer className="h-4 w-4" />
              <span className="ml-2 hidden sm:inline">Imprimir</span>
            </Button>
            <StatusBadge value={getDisplayStatus(currentRequest)} />
          </div>
        </div>

        {/* Informações Primordiais - Destaque */}
        <div className="rounded-xl border border-neutral-200 bg-gradient-to-br from-white to-neutral-50/50 p-5">
          <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-info-600" />
            Informações Principais
          </h3>
        <div className="grid gap-4 md:grid-cols-2">
            {/* Coluna Esquerda - Informações Financeiras e Temporais */}
            <div className="space-y-4">
              {/* Valor - Destacado */}
              <div className="rounded-lg border border-info-200 bg-info-50/50 p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-info-600" />
                    <span className="text-sm font-medium text-japhub-gray-medium">Valor Total</span>
                  </div>
                  {isAdmin && !isEditingAmount && (
                    <button
                      type="button"
                      onClick={handleStartEditingAmount}
                      title="Ajustar valor"
                      className="rounded-md p-1 text-info-500 hover:bg-info-100 hover:text-info-700 transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {isEditingAmount ? (
                  <div className="space-y-2">
                    <CurrencyInput
                      value={editedAmount}
                      onChange={setEditedAmount}
                      className="w-full rounded-lg border border-info-300 bg-white px-3 py-2 text-lg font-bold text-japhub-text shadow-sm focus:border-info-500 focus:outline-none focus:ring-2 focus:ring-info-500/20"
                      min={0.01}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleSaveAmount}
                        disabled={isSavingAmount}
                        className="flex items-center gap-1.5 rounded-md bg-info-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-info-700 disabled:opacity-60 transition-colors"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {isSavingAmount ? 'Salvando...' : 'Salvar'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEditingAmount}
                        disabled={isSavingAmount}
                        className="flex items-center gap-1.5 rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium text-japhub-text hover:bg-neutral-50 disabled:opacity-60 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-2xl font-bold text-japhub-text">
                    {formatCurrencyBRL(currentRequest.amount ?? currentRequest.grossAmount)}
                  </p>
                )}
              </div>
              
              {/* Valor Pago - Mostrar sempre que houver valor pago */}
              {(() => {
                // Calcular valor total pago:
                // 1. Soma dos paidAmount dos schedules (prática recomendada - Single Source of Truth)
                // 2. Fallback: soma dos paidAmount das parcelas (para compatibilidade)
                const totalPaidFromSchedules = currentRequest.schedules?.reduce((sum, sched) => sum + (sched.paidAmount || 0), 0) || 0;
                const totalPaidFromInstallments = currentRequest.installments?.reduce((sum, inst) => sum + (inst.paidAmount || 0), 0) || 0;
                const totalPaid = totalPaidFromSchedules > 0 ? totalPaidFromSchedules : totalPaidFromInstallments;
                
                if (totalPaid > 0) {
                  return (
                    <div className="rounded-lg border border-success-200 bg-success-50/50 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="h-5 w-5 text-success-600" />
                        <span className="text-sm font-medium text-japhub-gray-medium">Valor Pago</span>
                      </div>
                      <p className="text-2xl font-bold text-success-700">
                        {formatCurrencyBRL(totalPaid)}
                      </p>
                    </div>
                  );
                }
                return null;
              })()}
              
              {/* Data Limite / Vencimento */}
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">{getDueDateLabel(currentRequest.paymentMethod || null)}</p>
                  <p className="text-sm font-semibold text-japhub-text">{formatShortDate(currentRequest.dueDate)}</p>
                </div>
              </div>

              {/* Forma de Pagamento */}
              {currentRequest.paymentMethod && (
                <div className="flex items-start gap-3">
                  <CreditCard className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Forma de Pagamento</p>
                    <p className="text-sm font-semibold text-japhub-text">
                      {currentRequest.paymentMethod === 'PIX' && 'PIX'}
                      {currentRequest.paymentMethod === 'BOLETO' && 'BOLETO'}
                      {currentRequest.paymentMethod === 'CARD' && 'CARTÃO'}
                      {currentRequest.paymentMethod === 'TED' && 'TED'}
                      {currentRequest.paymentMethod === 'TRANSFER' && 'TRANSFERÊNCIA'}
                      {currentRequest.paymentMethod === 'TEF' && 'TEF'}
                      {currentRequest.paymentMethod === 'ENCONTRO_DE_CONTAS' && 'ENCONTRO DE CONTAS'}
                      {currentRequest.paymentMethod === 'ARQUIVO_BANCARIO' && 'ARQUIVO BANCÁRIO'}
                      {currentRequest.paymentMethod === 'DINHEIRO' && 'DINHEIRO'}
                      {currentRequest.paymentMethod === 'DINHEIRO_LOGISTICA' && 'DINHEIRO LOGÍSTICA'}
                    </p>
                  </div>
                </div>
              )}

              {/* Data Programada */}
              {(() => {
                const scheduledPayment = currentRequest.schedules?.find(s => s.status === 'SCHEDULED' || s.status === 'PAID');
                if (scheduledPayment && scheduledPayment.scheduledDate) {
                  return (
                    <div className="flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Data Programada</p>
                        <p className="text-sm font-semibold text-japhub-text">{formatShortDate(scheduledPayment.scheduledDate)}</p>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Data de Pagamento */}
              {(() => {
                const paidSchedule = currentRequest.schedules?.find(s => s.status === 'PAID' && s.executedDate);
                const paidInstallment = currentRequest.installments?.find(i => i.paidAt);
                if (paidSchedule && paidSchedule.executedDate) {
                  return (
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-success-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Data de Pagamento</p>
                        <p className="text-sm font-semibold text-success-700">{formatShortDate(paidSchedule.executedDate)}</p>
                      </div>
                    </div>
                  );
                } else if (paidInstallment && paidInstallment.paidAt) {
                  return (
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-success-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Data de Pagamento</p>
                        <p className="text-sm font-semibold text-success-700">{formatShortDate(paidInstallment.paidAt)}</p>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            {/* Coluna Direita - Informações de Requisição e Fornecedor */}
            <div className="space-y-4">
              {/* Solicitante */}
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Solicitante</p>
                  <p className="text-sm font-semibold text-japhub-text">{currentRequest.requester?.name ?? 'N/A'}</p>
                  {currentRequest.requester?.email && (
                    <p className="text-xs text-japhub-gray-medium mt-0.5">{currentRequest.requester.email}</p>
                  )}
                </div>
              </div>

              {/* Centro de Custo */}
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Centro de Custo</p>
                  <p className="text-sm font-semibold text-japhub-text">{currentRequest.costCenter}</p>
                </div>
              </div>

              {/* Departamento */}
              {currentRequest.department && (
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Departamento</p>
                    <p className="text-sm font-semibold text-japhub-text">{currentRequest.department.name}</p>
            </div>
            </div>
              )}

              {/* Unidade de Despesa */}
              {currentRequest.expenseUnit && (
                <div className="flex items-start gap-3">
                  <Building2 className="h-5 w-5 text-japhub-gray-medium shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Unidade de Despesa</p>
                    <p className="text-sm font-semibold text-japhub-text">
                      {currentRequest.expenseUnit.name || 'N/A'}
                      {currentRequest.expenseUnit.code && (
                        <span className="text-japhub-gray-medium ml-1">({currentRequest.expenseUnit.code})</span>
                      )}
                    </p>
            </div>
            </div>
              )}
            </div>
            </div>
          </div>

        {/* Informações do Fornecedor ou RPA (se aplicável) */}
        {(currentRequest.supplierName || currentRequest.supplierCnpj || currentRequest.documentNumber || currentRequest.physicalPersonName || currentRequest.cpf) && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            {(() => {
              const itemNormalized = currentRequest.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
              const isRPA = itemNormalized.includes('RPA');
              const isPensao = itemNormalized.includes('PENSAO');
              const isPhysicalPersonItem = isRPA || isPensao;
              
              const sectionTitle = isRPA
                ? 'Dados do Autônomo (RPA)'
                : isPensao
                  ? 'Dados do Beneficiário (Pessoa Física)'
                  : 'Fornecedor e Documentação';
              
              return (
                <>
                  <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-info-600" />
                    {sectionTitle}
                  </h3>
                  <div className="grid gap-4 md:grid-cols-3">
                    {isPhysicalPersonItem ? (
                      <>
                        {currentRequest.physicalPersonName && (
                          <div>
                            <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Pessoa Física</p>
                            <p className="text-sm font-semibold text-japhub-text">{currentRequest.physicalPersonName}</p>
                          </div>
                        )}
                        {currentRequest.cpf && (
                          <div>
                            <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">CPF</p>
                            <p className="text-sm font-semibold text-japhub-text">{formatCPF(currentRequest.cpf)}</p>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {currentRequest.supplierName && (
                          <div>
                            <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Fornecedor</p>
                            <p className="text-sm font-semibold text-japhub-text">{currentRequest.supplierName}</p>
                          </div>
                        )}
                        {currentRequest.supplierCnpj && (
                          <div>
                            <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">CNPJ</p>
                            <p className="text-sm font-semibold text-japhub-text">{formatCNPJ(currentRequest.supplierCnpj)}</p>
                          </div>
                        )}
                        {currentRequest.documentNumber && (
                          <div>
                            <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Número do Documento</p>
                            <p className="text-sm font-semibold text-japhub-text">{currentRequest.documentNumber}</p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </>
              );
            })()}
            
            {/* Status NF Lançada */}
            {currentRequest.invoiceLaunched !== undefined && (
              <div className="mt-4 pt-4 border-t border-neutral-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg ${currentRequest.invoiceLaunched ? 'bg-success-100' : 'bg-neutral-100'}`}>
                      {currentRequest.invoiceLaunched ? (
                        <FileCheck className="h-5 w-5 text-success-600" />
                      ) : (
                        <Receipt className="h-5 w-5 text-neutral-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Status da Nota Fiscal</p>
                      <p className={`text-sm font-semibold ${currentRequest.invoiceLaunched ? 'text-success-700' : 'text-japhub-gray-medium'}`}>
                        {currentRequest.invoiceLaunched ? 'NF Lançada no Sistema Contábil' : 'NF Pendente de Lançamento'}
                      </p>
                    </div>
                  </div>
                  {currentRequest.invoiceLaunched && (
                    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium bg-success-100 text-success-700 border border-success-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Lançada
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Informações Complementares */}
        {(() => {
          // Para solicitações em lote, não mostrar item individual nas informações complementares
          const isBatchRequest = currentRequest.isBatchRequest && currentRequest.items && currentRequest.items.length > 0;
          const hasValidItem = !isBatchRequest && currentRequest.item && currentRequest.item.trim() !== '' && currentRequest.item !== '0';
          const hasValidCategory = !isBatchRequest && currentRequest.itemCategory && currentRequest.itemCategory.trim() !== '' && currentRequest.itemCategory !== '0';
          const hasValidCompany = !isBatchRequest && currentRequest.itemCompany && currentRequest.itemCompany.trim() !== '' && currentRequest.itemCompany !== '0';
          const hasSchedules = currentRequest.schedules && currentRequest.schedules.length > 0;
          
          const hasAnyValidData = hasValidItem || hasValidCategory || hasValidCompany || hasSchedules;
          
          if (!hasAnyValidData) return null;
          
          return (
            <div className="rounded-xl border border-neutral-200 bg-white p-5">
              <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
                <Hash className="h-5 w-5 text-info-600" />
                Informações Complementares
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {hasValidItem && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Item</p>
                  <p className="text-sm font-semibold text-japhub-text">
                    {currentRequest.item} {currentRequest.itemCode && currentRequest.itemCode.trim() !== '' && currentRequest.itemCode !== '0' && (
                      <span className="text-japhub-gray-medium">({currentRequest.itemCode})</span>
                    )}
                  </p>
              </div>
            )}
                {hasValidCategory && (
                  <div>
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Categoria</p>
                    <p className="text-sm font-semibold text-japhub-text">{currentRequest.itemCategory}</p>
                  </div>
                )}
                {hasValidCompany && (
                  <div>
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Empresa</p>
                    <p className="text-sm font-semibold text-japhub-text">{currentRequest.itemCompany}</p>
              </div>
            )}
                {hasSchedules && currentRequest.schedules && currentRequest.schedules.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Programado para</p>
                    <p className="text-sm font-semibold text-japhub-text">
                      {formatShortDate(currentRequest.schedules[0].scheduledDate)}
                    </p>
              </div>
            )}
              </div>
            </div>
          );
        })()}

        {/* Itens em Lote - apenas para solicitações em lote */}
        {currentRequest.isBatchRequest && currentRequest.items && currentRequest.items.length > 0 && (
          <div className="rounded-xl border border-info-200 bg-info-50/30 p-5">
            <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
              <Layers className="h-5 w-5 text-info-600" />
              Itens em Lote ({currentRequest.items.length} {currentRequest.items.length === 1 ? 'item' : 'itens'})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-info-200">
                    <th className="text-left py-2 px-3 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Item
                    </th>
                    {currentRequest.items.some(item => item.itemCode) && (
                      <th className="text-left py-2 px-3 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                        Código
                      </th>
                    )}
                    {currentRequest.items.some(item => item.itemCategory) && (
                      <th className="text-left py-2 px-3 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                        Categoria
                      </th>
                    )}
                    <th className="text-right py-2 px-3 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {currentRequest.items.map((item, index) => (
                    <tr key={item.id || index} className="border-b border-info-100 last:border-b-0 hover:bg-info-50/50 transition-colors">
                      <td className="py-3 px-3 text-sm font-medium text-japhub-text">
                        {item.item}
                      </td>
                      {currentRequest.items?.some(i => i.itemCode) && (
                        <td className="py-3 px-3 text-sm text-japhub-gray-medium">
                          {item.itemCode || '—'}
                        </td>
                      )}
                      {currentRequest.items?.some(i => i.itemCategory) && (
                        <td className="py-3 px-3 text-sm text-japhub-gray-medium">
                          {item.itemCategory || '—'}
                        </td>
                      )}
                      <td className="py-3 px-3 text-sm font-semibold text-japhub-text text-right">
                        {formatCurrencyBRL(item.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-info-300 bg-info-100/50">
                    <td 
                      colSpan={(() => {
                        const hasCode = currentRequest.items.some(i => i.itemCode);
                        const hasCategory = currentRequest.items.some(i => i.itemCategory);
                        if (hasCode && hasCategory) return 3;
                        if (hasCode || hasCategory) return 2;
                        return 1;
                      })()}
                      className="py-3 px-3 text-sm font-bold text-japhub-text text-right"
                    >
                      Total:
                    </td>
                    <td className="py-3 px-3 text-sm font-bold text-japhub-text text-right">
                      {formatCurrencyBRL(currentRequest.items.reduce((sum, item) => sum + item.amount, 0))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {currentRequest.itemCompany && (
              <div className="mt-4 pt-4 border-t border-info-200">
                <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Empresa</p>
                <p className="text-sm font-semibold text-japhub-text">{currentRequest.itemCompany}</p>
              </div>
            )}
          </div>
        )}

        {/* Informações da Solicitação */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
            <FileText className="h-5 w-5 text-info-600" />
            Informações da Solicitação
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {/* Tipo de Despesa */}
            {currentRequest.expenseType && (
              <div>
                <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Tipo de Despesa</p>
                <p className="text-sm font-semibold text-japhub-text">{currentRequest.expenseType}</p>
              </div>
            )}

            {/* Data de Criação */}
            <div>
              <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Data de Criação</p>
              <p className="text-sm font-semibold text-japhub-text">{formatDate(currentRequest.createdAt)}</p>
            </div>

            {/* Data de Atualização */}
            {currentRequest.updatedAt && (
              <div>
                <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Última Atualização</p>
                <p className="text-sm font-semibold text-japhub-text">{formatDate(currentRequest.updatedAt)}</p>
              </div>
            )}
          </div>

          {/* Motivo do Cancelamento */}
          {currentRequest.status === 'CANCELED' && currentRequest.cancellationReason && (
            <div className="mt-4 pt-4 border-t border-neutral-200">
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <div className="flex items-start gap-3">
                  <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-red-900 uppercase tracking-wide mb-1">Motivo do Cancelamento</p>
                    <p className="text-sm text-red-800">{currentRequest.cancellationReason}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notas de Compliance */}
          {currentRequest.complianceNotes && (
            <div className="mt-4 pt-4 border-t border-neutral-200">
              <div className="rounded-lg border border-info-200 bg-info-50 p-4">
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-info-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-info-900 uppercase tracking-wide mb-1">Notas de Compliance</p>
                    <p className="text-sm text-info-800">{currentRequest.complianceNotes}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dados Bancários (quando aplicável) */}
        {(currentRequest.bankName || currentRequest.agency || currentRequest.account || currentRequest.pixKey || currentRequest.beneficiaryName) && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
              <Building2 className="h-5 w-5 text-info-600" />
              Dados Bancários
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {currentRequest.bankName && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Banco</p>
                  <p className="text-sm font-semibold text-japhub-text">{currentRequest.bankName}</p>
                </div>
              )}
              {currentRequest.agency && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Agência</p>
                  <p className="text-sm font-semibold text-japhub-text">{currentRequest.agency}</p>
                </div>
              )}
              {currentRequest.account && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Conta</p>
                  <p className="text-sm font-semibold text-japhub-text">{currentRequest.account}</p>
                </div>
              )}
              {currentRequest.pixKey && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Chave PIX</p>
                  <p className="text-sm font-semibold text-japhub-text">{currentRequest.pixKey}</p>
                </div>
              )}
              {currentRequest.beneficiaryName && (
                <div className="md:col-span-2">
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Nome do Beneficiário</p>
                  <p className="text-sm font-semibold text-japhub-text">{currentRequest.beneficiaryName}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Informações de Cartão (quando paymentMethod === 'CARD') */}
        {currentRequest.paymentMethod === 'CARD' && (currentRequest.cardLastDigits || currentRequest.cardInvoiceDueDate || currentRequest.cardInvoiceStatus) && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-info-600" />
              Informações do Cartão
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {currentRequest.cardLastDigits && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Últimos Dígitos</p>
                  <p className="text-sm font-semibold text-japhub-text">**** {currentRequest.cardLastDigits}</p>
                </div>
              )}
              {currentRequest.cardInvoiceDueDate && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Vencimento da Fatura</p>
                  <p className="text-sm font-semibold text-japhub-text">{formatShortDate(currentRequest.cardInvoiceDueDate)}</p>
                </div>
              )}
              {currentRequest.cardInvoiceStatus && (
                <div>
                  <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Status da Fatura</p>
                  <p className="text-sm font-semibold text-japhub-text">
                    {currentRequest.cardInvoiceStatus === 'PENDING' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-medium text-yellow-700">
                        Pendente
                      </span>
                    )}
                    {currentRequest.cardInvoiceStatus === 'PAID' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-success-100 px-2.5 py-1 text-xs font-medium text-success-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Paga
                      </span>
                    )}
                    {currentRequest.cardInvoiceStatus === 'OVERDUE' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Vencida
                      </span>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Alerta de Despesa Não Contabilizada */}
        {currentRequest.isUnaccountedExpense && (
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

        {/* Alerta de Despesa Não Prevista */}
        {currentRequest.isUnplannedExpense && (
          <div className="rounded-xl border border-orange-300 bg-orange-50 p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-orange-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-orange-900">Despesa não prevista</p>
                <p className="text-xs text-orange-700 mt-0.5">Esta despesa não estava prevista no orçamento e não consome o budget do centro de custo.</p>
                {currentRequest.unplannedJustification && (
                  <div className="mt-2 p-2 bg-orange-100 rounded-lg">
                    <p className="text-xs font-medium text-orange-800">Justificativa:</p>
                    <p className="text-sm text-orange-900 mt-1">{currentRequest.unplannedJustification}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Parcelas - Só mostrar se realmente houver parcelas (não apenas installment artificial para pagamento único) */}
        {(() => {
          // Verificar se os installments são reais ou artificiais
          // Um installment é considerado artificial se:
          // - Há apenas 1 installment
          // - E ele tem paidAt (foi pago)
          // - E installmentNumber é 1
          // - E não é entrada (isDownPayment = false)
          // Isso indica que foi criado apenas para armazenar o valor pago de um pagamento único
          const installments = currentRequest.installments;
          const hasRealInstallments = installments && installments.length > 0;
          if (!hasRealInstallments) return false;
          
          const isArtificialInstallment = 
            installments!.length === 1 &&
            installments![0].paidAt &&
            installments![0].installmentNumber === 1 &&
            !installments![0].isDownPayment;
          
          // Só mostrar se não for um installment artificial
          return !isArtificialInstallment;
        })() && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-japhub-text flex items-center gap-2">
                <Calendar className="h-5 w-5 text-info-600" />
                Parcelas
                <span className="ml-2 rounded-full bg-info-100 px-2.5 py-0.5 text-xs font-medium text-info-700">
                  {currentRequest.installments?.length || 0}
                </span>
              </h3>
              <div className="flex items-center gap-3">
                {/* Mostrar método de pagamento se houver */}
                {currentRequest.paymentMethod && !isEditingDueDates && (
                  <span className="text-xs font-medium text-japhub-gray-medium">
                    Pagamento via{' '}
                    {currentRequest.paymentMethod === 'PIX' && 'PIX'}
                    {currentRequest.paymentMethod === 'BOLETO' && 'BOLETO'}
                    {currentRequest.paymentMethod === 'CARD' && 'CARTÃO'}
                    {currentRequest.paymentMethod === 'TED' && 'TED'}
                    {currentRequest.paymentMethod === 'TRANSFER' && 'TRANSFERÊNCIA'}
                    {currentRequest.paymentMethod === 'TEF' && 'TEF'}
                    {currentRequest.paymentMethod === 'ENCONTRO_DE_CONTAS' && 'ENCONTRO DE CONTAS'}
                    {currentRequest.paymentMethod === 'ARQUIVO_BANCARIO' && 'ARQUIVO BANCÁRIO'}
                    {currentRequest.paymentMethod === 'DINHEIRO' && 'DINHEIRO'}
                    {currentRequest.paymentMethod === 'DINHEIRO_LOGISTICA' && 'DINHEIRO LOGÍSTICA'}
                  </span>
                )}
                {/* Botões de edição */}
                {!isEditingDueDates && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleStartEditingDueDates}
                    disabled={!currentRequest.installments || currentRequest.installments.length === 0}
                  >
                    <Edit className="h-4 w-4" />
                    Editar vencimentos
                  </Button>
                )}
                {isEditingDueDates && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCancelEditingDueDates}
                      disabled={isSavingDueDates}
                    >
                      <X className="h-4 w-4" />
                      Cancelar
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleSaveDueDates}
                      disabled={isSavingDueDates}
                    >
                      <Save className="h-4 w-4" />
                      {isSavingDueDates ? 'Salvando...' : 'Salvar'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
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
                      Valor Pago
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Vencimento
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                      Tipo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {currentRequest.installments && currentRequest.installments.length > 0 ? (currentRequest.installments || []).map((inst, idx) => {
                    const isPaid = !!inst.paidAt;
                    const dueDate = inst.dueDate ? new Date(inst.dueDate) : null;
                    const isOverdue = dueDate && dueDate < new Date() && !isPaid && inst.amount > 0;
                    const canEdit = isEditingDueDates && !isPaid && inst.id; // Apenas parcelas não pagas podem ser editadas
                    const editedDate = inst.id ? editedDueDates.get(inst.id) : undefined;
                    
                    return (
                      <tr key={idx} className={isOverdue ? 'bg-red-50/50' : isPaid ? 'bg-success-50/30' : 'hover:bg-neutral-50/50 transition-colors'}>
                        <td className="px-4 py-3 text-sm font-medium text-japhub-text">
                          {inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-japhub-text">
                          {formatCurrencyBRL(inst.amount)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-japhub-text">
                          {inst.paidAmount ? (
                            <span className="text-success-600">{formatCurrencyBRL(inst.paidAmount)}</span>
                          ) : (
                            <span className="text-japhub-gray-medium">—</span>
                          )}
                        </td>
                        <td className={`px-4 py-3 text-sm ${isOverdue ? 'text-red-600 font-semibold' : 'text-japhub-text'}`}>
                          <div className="flex items-center gap-2">
                            {canEdit ? (
                              <input
                                type="date"
                                value={editedDate || ''}
                                onChange={(e) => inst.id && handleDueDateChange(inst.id, e.target.value)}
                                className="rounded-lg border border-neutral-300 px-2 py-1 text-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                              />
                            ) : (
                              <>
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
                              </>
                            )}
                            {isEditingDueDates && isPaid && (
                              <span className="text-xs text-japhub-gray-medium italic">
                                (paga)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-japhub-gray-medium">
                          {inst.isDownPayment ? 'Entrada' : 'Parcela'}
                        </td>
                      </tr>
                    );
                  }) : null}
                </tbody>
                <tfoot className="bg-neutral-50 border-t-2 border-neutral-200">
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-sm font-bold text-japhub-text">
                      Total
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-success-600">
                      {formatCurrencyBRL((currentRequest.installments || []).reduce((sum, inst) => sum + (inst.paidAmount || 0), 0))}
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-japhub-text">
                      {formatCurrencyBRL((currentRequest.installments || []).reduce((sum, inst) => sum + inst.amount, 0))}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Seção de Guias de ISS - se aplicável */}
        {(() => {
          const issData = parseISSFromDescription(currentRequest.description || '');
          if (!issData) return null;
          
          // Função para copiar linha digitável
          const copyLinhaDigitavel = async (linha: string, guiaNum: number) => {
            try {
              await navigator.clipboard.writeText(linha);
              toast.success(`Linha da guia ${guiaNum} copiada!`, { duration: 2000 });
            } catch {
              toast.error('Erro ao copiar');
            }
          };
          
          // Função para baixar anexo de uma guia específica
          const handleDownloadGuiaAttachment = async (guiaIndex: number) => {
            // Os anexos das guias estão na ordem em que foram adicionados
            // Cada guia tem seu anexo correspondente pelo índice
            if (allAttachments.length > guiaIndex) {
              const file = allAttachments[guiaIndex];
              if (file) {
                setDownloadingFileId(file.id);
                try {
                  const blob = await filesApi.downloadFile(file.id);
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = file.originalName || file.filename || 'arquivo';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  window.URL.revokeObjectURL(url);
                  toast.success('Download iniciado!');
                } catch (error) {
                  toast.error('Erro ao baixar arquivo');
                } finally {
                  setDownloadingFileId(null);
                }
              }
            } else {
              toast.error('Anexo não encontrado para esta guia');
            }
          };
          
          return (
            <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-6">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-semibold text-amber-900 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                    <Receipt className="h-5 w-5" />
                  </div>
                  <span className="text-lg">{issData.tipoISS}</span>
                  {issData.pessoaTipo && (
                    <span className="ml-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                      {issData.pessoaTipo}
                    </span>
                  )}
                </h3>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                  {issData.guias.length} {issData.guias.length === 1 ? 'guia' : 'guias'}
                </span>
              </div>
              
              {/* Tabela de Guias */}
              <div className="overflow-hidden rounded-lg border border-amber-200 bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-amber-100 border-b border-amber-200">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-amber-900">#</th>
                      <th className="px-4 py-3 text-left font-semibold text-amber-900">Competência</th>
                      <th className="px-4 py-3 text-right font-semibold text-amber-900">Valor</th>
                      <th className="px-4 py-3 text-left font-semibold text-amber-900">Vencimento</th>
                      {issData.guias.some(g => g.unidade) && (
                        <th className="px-4 py-3 text-left font-semibold text-amber-900">Unidade</th>
                      )}
                      <th className="px-4 py-3 text-center font-semibold text-amber-900">Linha Digitável</th>
                      <th className="px-4 py-3 text-center font-semibold text-amber-900">Anexo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {issData.guias.map((guia, index) => {
                      const hasAttachment = allAttachments.length > index;
                      const attachment = hasAttachment ? allAttachments[index] : null;
                      const isDownloading = !!(attachment && downloadingFileId === attachment.id);
                      
                      return (
                        <tr key={guia.numero} className="hover:bg-amber-50 transition-colors">
                          <td className="px-4 py-3 font-semibold text-amber-700">{guia.numero}</td>
                          <td className="px-4 py-3 font-medium text-neutral-800">{guia.competencia}</td>
                          <td className="px-4 py-3 text-right font-bold text-japhub-text">{guia.valor}</td>
                          <td className="px-4 py-3 text-neutral-700">{guia.vencimento}</td>
                          {issData.guias.some(g => g.unidade) && (
                            <td className="px-4 py-3 text-neutral-700">{guia.unidade || '—'}</td>
                          )}
                          <td className="px-4 py-3 text-center">
                            {guia.linhaDigitavel ? (
                              <button
                                onClick={() => copyLinhaDigitavel(guia.linhaDigitavel!, guia.numero)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors text-xs font-medium"
                                title={`Copiar: ${guia.linhaDigitavel}`}
                              >
                                <Clipboard className="h-3.5 w-3.5" />
                                Copiar
                              </button>
                            ) : (
                              <span className="text-neutral-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {hasAttachment ? (
                              <button
                                onClick={() => handleDownloadGuiaAttachment(index)}
                                disabled={isDownloading}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-info-100 text-info-700 hover:bg-info-200 transition-colors text-xs font-medium disabled:opacity-50"
                                title={attachment?.originalName || 'Baixar anexo'}
                              >
                                {isDownloading ? (
                                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-info-300 border-t-info-600" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                                {attachment?.mimeType === 'application/pdf' ? 'PDF' : 'Baixar'}
                              </button>
                            ) : (
                              <span className="text-neutral-400 text-xs">Sem anexo</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-amber-100 border-t border-amber-200">
                    <tr>
                      <td colSpan={2} className="px-4 py-3 font-bold text-amber-900">Total</td>
                      <td className="px-4 py-3 text-right font-bold text-amber-900">
                        {formatCurrencyBRL(issData.guias.reduce((sum, g) => {
                          const valor = parseFloat(g.valor.replace('R$', '').replace(/\./g, '').replace(',', '.').trim());
                          return sum + (isNaN(valor) ? 0 : valor);
                        }, 0))}
                      </td>
                      <td colSpan={issData.guias.some(g => g.unidade) ? 4 : 3}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              
              {/* Observações */}
              {issData.observacoes && (
                <div className="mt-4 p-3 bg-white rounded-lg border border-amber-200">
                  <p className="text-sm text-neutral-700">
                    <strong className="text-amber-900">Observações:</strong> {issData.observacoes}
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {/* Seção de Anexos - Design Premium */}
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-semibold text-japhub-text flex items-center gap-2.5">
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
                            <LazyImage
                              src={imageThumbnails[file.id]}
                              alt={fileName}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-200 group-hover:bg-black/20">
                              <div className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100">
                                <Eye className="h-5 w-5 text-japhub-text" />
                                <span className="text-sm font-medium text-japhub-text">Visualizar</span>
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
                            className="text-sm font-semibold text-japhub-text line-clamp-2 mb-1.5 leading-snug"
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
                          <span className="font-medium text-japhub-text">{fileSize}</span>
                        </div>
                        {fileDate && (
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5" />
                              Data
                            </span>
                            <span className="font-medium text-japhub-text">{fileDate}</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Botões de Ação */}
                      {confirmDeleteFileId === file.id ? (
                        <div className="space-y-2">
                          <p className="text-xs text-red-600 font-medium text-center">Excluir este anexo?</p>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmDeleteFileId(null)}
                              disabled={deletingFileId === file.id}
                              className="flex-1"
                            >
                              Cancelar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteAttachment(file.id)}
                              disabled={deletingFileId === file.id}
                              className="flex-1 border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                            >
                              {deletingFileId === file.id ? (
                                <div className="mr-1.5 h-4 w-4 animate-spin rounded-full border-2 border-red-400 border-t-transparent" />
                              ) : (
                                <Trash2 className="h-4 w-4 mr-1" />
                              )}
                              Excluir
                            </Button>
                          </div>
                        </div>
                      ) : (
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
                            className={`${isImage ? 'flex-1' : 'flex-1'} ${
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
                          {canDeleteAttachments && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmDeleteFileId(file.id)}
                              className="flex-shrink-0 border-red-200 text-red-500 hover:bg-red-50 hover:border-red-300 px-2.5"
                              title="Excluir anexo"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      )}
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

        {/* Histórico de Compliance */}
        {currentRequest.complianceReviews && currentRequest.complianceReviews.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-info-600" />
              Revisões de Compliance
              <span className="ml-2 rounded-full bg-info-100 px-2.5 py-0.5 text-xs font-medium text-info-700">
                {currentRequest.complianceReviews.length}
              </span>
            </h3>
            <div className="space-y-3">
              {currentRequest.complianceReviews.map((review, index) => {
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
                      {review.invoiceValid && (
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                          <span className="text-success-700">NF válida</span>
                        </div>
                      )}
                      {review.cnpjValid && (
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                          <span className="text-success-700">CNPJ válido</span>
                        </div>
                      )}
                      {review.contractAttached && (
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                          <span className="text-success-700">Contrato anexado</span>
                        </div>
                      )}
                      {review.documentsComplete && (
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                          <span className="text-success-700">Documentos completos</span>
                        </div>
                      )}
                      {review.policyCompliant && (
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                          <span className="text-success-700">Políticas</span>
                        </div>
                      )}
                      {review.bankDataVerified && (
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                          <span className="text-success-700">Dados bancários</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Histórico de Status */}
        {currentRequest.statusHistory && currentRequest.statusHistory.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-japhub-text flex items-center gap-2">
              <Clock className="h-5 w-5 text-info-600" />
              Histórico de Status
              <span className="ml-2 rounded-full bg-info-100 px-2.5 py-0.5 text-xs font-medium text-info-700">
                {currentRequest.statusHistory.length}
              </span>
            </h3>
            <div className="space-y-3">
              {currentRequest.statusHistory.map((history, index) => (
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

