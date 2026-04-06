import React, { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Truck, X, Paperclip, Upload, Download, Trash2, Eye, Pencil, CheckCircle, XCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/Modal';
import { vehicleApi } from '@/services/vehicleApi';
import type { Maintenance } from '@/types/vehicle';

type AttachmentItem = { id: string; originalName: string; mimeType: string; size: number; createdAt: string };

const getTypeLabel = (type: Maintenance['type']) => {
  switch (type) {
    case 'preventive':
      return 'Preventiva';
    case 'corrective':
      return 'Corretiva';
    case 'inspection':
      return 'Inspeção';
    case 'other':
      return 'Outra';
    default:
      return type;
  }
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

interface MaintenanceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  maintenanceId: string | null;
  /** Mostrar botão Editar (aba Registradas); ao clicar chama onEdit(maintenance) e fecha o modal */
  allowEdit?: boolean;
  onEdit?: (maintenance: Maintenance) => void;
  /** Chamado após excluir (cancelar) a manutenção para o parent atualizar a lista */
  onMaintenanceDeleted?: () => void;
  /** Aprovação da OS do checklist (só na aba Solicitadas) */
  onApprove?: (id: string) => Promise<void>;
  onReject?: (id: string) => Promise<void>;
}

export const MaintenanceDetailModal: React.FC<MaintenanceDetailModalProps> = ({
  isOpen,
  onClose,
  maintenanceId,
  allowEdit = false,
  onEdit,
  onMaintenanceDeleted,
  onApprove,
  onReject,
}) => {
  const [maintenance, setMaintenance] = useState<Maintenance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadingViewId, setLoadingViewId] = useState<string | null>(null);
  const [loadingDownloadId, setLoadingDownloadId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadAttachments = (id: string) => {
    setAttachmentsLoading(true);
    vehicleApi
      .listMaintenanceFiles(id)
      .then(setAttachments)
      .catch(() => setAttachments([]))
      .finally(() => setAttachmentsLoading(false));
  };

  useEffect(() => {
    if (!isOpen || !maintenanceId) {
      setMaintenance(null);
      setError(null);
      setAttachments([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    vehicleApi
      .getMaintenance(maintenanceId)
      .then((data) => {
        if (!cancelled) {
          setMaintenance(data);
          loadAttachments(maintenanceId);
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message || 'Erro ao carregar detalhes');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, maintenanceId]);

  // Prefetch das URLs de todos os anexos ao exibir a lista (visualizar/baixar fica instantâneo após ~1s)
  useEffect(() => {
    if (attachments.length > 0) {
      attachments.forEach((a) => vehicleApi.prefetchSignedUrl(a.id));
    }
  }, [attachments]);

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detalhes da Manutenção" size="xl">
      <div className="max-h-[70vh] overflow-y-auto">
        {loading && (
          <div className="py-12 text-center text-zinc-500">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-zinc-400 mx-auto" />
            <p className="mt-2 text-sm">Carregando...</p>
          </div>
        )}
        {error && (
          <div className="py-8 text-center">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 rounded-lg text-sm font-medium"
            >
              Fechar
            </button>
          </div>
        )}
        {!loading && !error && maintenance && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Veículo</p>
                <div className="flex items-center gap-2 mt-1">
                  <Truck className="w-4 h-4 text-zinc-400" />
                  <span className="font-medium text-zinc-900">
                    {maintenance.vehicle?.plate ?? '—'} · {maintenance.vehicle ? `${maintenance.vehicle.brand} ${maintenance.vehicle.model}` : '—'}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Data</p>
                <p className="mt-1 text-zinc-900">
                  {maintenance.date ? format(new Date(maintenance.date.slice(0, 10) + 'T12:00:00'), "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Quilometragem</p>
                <p className="mt-1 text-zinc-900">
                  {maintenance.mileage != null && maintenance.mileage > 0
                    ? `${maintenance.mileage.toLocaleString('pt-BR')} km`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Tipo</p>
                <p className="mt-1 text-zinc-900">{getTypeLabel(maintenance.type)}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Fornecedor / Serviço</p>
              <p className="mt-1 text-zinc-900">{maintenance.serviceProvider || '—'}</p>
            </div>

            {maintenance.performedByUser?.name && (
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Cadastrado por</p>
                <p className="mt-1 text-zinc-900">{maintenance.performedByUser.name}</p>
              </div>
            )}

            {maintenance.description && (
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Descrição</p>
                <p className="mt-1 text-zinc-700">{maintenance.description}</p>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Valor</p>
              <p className="mt-1 text-lg font-bold text-zinc-900">{formatCurrency(maintenance.totalCost)}</p>
            </div>

            {(maintenance.warrantyMonths != null || maintenance.warrantyExpiry) && (
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Garantia</p>
                <p className="mt-1 text-zinc-700">
                  {maintenance.warrantyMonths != null && `${maintenance.warrantyMonths} meses`}
                  {maintenance.warrantyMonths != null && maintenance.warrantyExpiry && ' · '}
                  {maintenance.warrantyExpiry &&
                    `Vence em ${format(new Date(maintenance.warrantyExpiry), "dd/MM/yyyy", { locale: ptBR })}`}
                </p>
              </div>
            )}

            {maintenance.parts && maintenance.parts.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Peças substituídas</p>
                <div className="border-0 shadow-card rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200">
                        <th className="py-2 px-3 text-left font-semibold text-zinc-600">Nome</th>
                        <th className="py-2 px-3 text-right font-semibold text-zinc-600">Qtd</th>
                        <th className="py-2 px-3 text-right font-semibold text-zinc-600">Preço</th>
                      </tr>
                    </thead>
                    <tbody>
                      {maintenance.parts.map((part) => (
                        <tr key={part.id} className="border-b border-zinc-100 last:border-0">
                          <td className="py-2 px-3 text-zinc-900">{part.name}</td>
                          <td className="py-2 px-3 text-right text-zinc-600">{part.quantity}</td>
                          <td className="py-2 px-3 text-right font-medium text-zinc-900">
                            {formatCurrency(part.unitPrice)} {part.quantity > 1 && ` (${formatCurrency(part.totalPrice)} total)`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Documentos anexados (nota fiscal, garantia, etc.) */}
            <div>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5" />
                Documentos anexados
              </p>
              {attachmentsLoading ? (
                <p className="text-sm text-zinc-500">Carregando...</p>
              ) : (
                <>
                  <div className="space-y-2">
                    {attachments.length === 0 ? (
                      <p className="text-sm text-zinc-500">Nenhum documento anexado.</p>
                    ) : (
                      attachments.map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 py-2 px-3 bg-zinc-50 rounded-lg border border-zinc-100"
                        >
                          <span className="text-sm text-zinc-900 truncate flex-1" title={f.originalName}>
                            {f.originalName}
                          </span>
                          <span className="text-xs text-zinc-500 flex-shrink-0">
                            {(f.size / 1024).toFixed(1)} KB
                          </span>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              disabled={loadingViewId === f.id}
                              onMouseEnter={() => vehicleApi.prefetchSignedUrl(f.id)}
                              onClick={() => {
                                setLoadingViewId(f.id);
                                vehicleApi
                                  .viewFile(f.id)
                                  .catch((err: Error) => toast.error(err?.message || 'Erro ao abrir arquivo'))
                                  .finally(() => setLoadingViewId(null));
                              }}
                              className="p-1.5 text-zinc-500 hover:text-blue-600 hover:bg-blue-50 rounded transition disabled:opacity-50"
                              title="Visualizar"
                            >
                              {loadingViewId === f.id ? (
                                <span className="inline-block w-4 h-4 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={loadingDownloadId === f.id}
                              onMouseEnter={() => vehicleApi.prefetchSignedUrl(f.id)}
                              onClick={() => {
                                setLoadingDownloadId(f.id);
                                vehicleApi
                                  .downloadFile(f.id, f.originalName)
                                  .catch((err: Error) => toast.error(err?.message || 'Erro ao baixar arquivo'))
                                  .finally(() => setLoadingDownloadId(null));
                              }}
                              className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200 rounded transition disabled:opacity-50"
                              title="Baixar"
                            >
                              {loadingDownloadId === f.id ? (
                                <span className="inline-block w-4 h-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600" />
                              ) : (
                                <Download className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!window.confirm('Excluir este anexo?')) return;
                                vehicleApi
                                  .deleteFile(f.id)
                                  .then(() => {
                                    setAttachments((prev) => prev.filter((a) => a.id !== f.id));
                                    toast.success('Anexo excluído');
                                  })
                                  .catch(() => toast.error('Erro ao excluir'));
                              }}
                              className="p-1.5 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded transition"
                              title="Excluir"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="mt-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !maintenanceId) return;
                        e.target.value = '';
                        setUploading(true);
                        try {
                          await vehicleApi.uploadMaintenanceFile(maintenanceId, file);
                          loadAttachments(maintenanceId);
                          toast.success('Documento anexado');
                        } catch (err: any) {
                          toast.error(err?.message || 'Erro ao anexar');
                        } finally {
                          setUploading(false);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 transition disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" />
                      {uploading ? 'Enviando...' : 'Anexar nota fiscal ou documento'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Bloco de aprovação (só para OS do checklist aguardando) */}
            {maintenance.approvalStatus === 'PENDING_APPROVAL' && onApprove && onReject && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                <div className="flex items-center gap-2 text-amber-700">
                  <Clock className="w-4 h-4 flex-shrink-0" />
                  <p className="text-sm font-medium">Ordem de serviço aguardando aprovação</p>
                </div>
                <p className="text-xs text-amber-600">
                  Esta manutenção foi gerada automaticamente pelo checklist. Aprove para confirmar a execução ou rejeite para cancelar.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={approving || rejecting}
                    onClick={async () => {
                      if (!maintenanceId) return;
                      setApproving(true);
                      try {
                        await onApprove(maintenanceId);
                        onClose();
                      } finally {
                        setApproving(false);
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
                  >
                    {approving ? (
                      <span className="inline-block w-4 h-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    {approving ? 'Aprovando...' : 'Aprovar manutenção'}
                  </button>
                  <button
                    type="button"
                    disabled={approving || rejecting}
                    onClick={async () => {
                      if (!maintenanceId) return;
                      if (!window.confirm('Rejeitar esta manutenção? Ela será cancelada e não poderá ser aprovada depois.')) return;
                      setRejecting(true);
                      try {
                        await onReject(maintenanceId);
                        onClose();
                      } finally {
                        setRejecting(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium transition disabled:opacity-50"
                  >
                    {rejecting ? (
                      <span className="inline-block w-4 h-4 animate-spin rounded-full border-2 border-red-300 border-t-red-600" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    {rejecting ? 'Rejeitando...' : 'Rejeitar'}
                  </button>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {allowEdit && onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(maintenance);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 hover:text-emerald-700"
                  >
                    <Pencil className="w-4 h-4" />
                    Editar (oficina, custo, dados reais)
                  </button>
                )}
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                  if (!maintenanceId) return;
                  if (!window.confirm('Excluir esta manutenção? Ela será cancelada e não aparecerá como ativa. Esta ação não pode ser desfeita.')) return;
                  setDeleting(true);
                  vehicleApi
                    .deleteMaintenance(maintenanceId)
                    .then(() => {
                      toast.success('Manutenção excluída.');
                      onClose();
                      onMaintenanceDeleted?.();
                    })
                    .catch((err: Error) => toast.error(err?.message || 'Erro ao excluir manutenção'))
                    .finally(() => setDeleting(false));
                }}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? 'Excluindo...' : 'Excluir manutenção'}
              </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-800 transition"
              >
                <X className="w-4 h-4" />
                Fechar
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
