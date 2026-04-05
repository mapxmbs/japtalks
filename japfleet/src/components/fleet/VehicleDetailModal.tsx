import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Vehicle, Maintenance, VehicleFine, VehicleFineFormData } from '@/types/vehicle';
import { Modal } from '@/components/ui/Modal';
import { Shield, AlertCircle, Paperclip, Upload, Download, Trash2, Eye, Camera, Plus, Pencil, FileWarning, CreditCard } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { vehicleApi, finesApi } from '@/services/vehicleApi';
import { FineForm } from '@/components/fines/FineForm';

type AttachmentItem = { id: string; originalName: string; mimeType: string; size: number; createdAt: string };

const getStatusConfig = (status: Vehicle['status']) => {
  switch (status) {
    case 'active':
      return { label: 'Ativo', bg: 'bg-green-100', text: 'text-green-800' };
    case 'maintenance':
      return { label: 'Manutenção', bg: 'bg-yellow-100', text: 'text-yellow-800' };
    case 'inactive':
      return { label: 'Inativo', bg: 'bg-zinc-100', text: 'text-zinc-800' };
    default:
      return { label: status, bg: 'bg-zinc-100', text: 'text-zinc-800' };
  }
};

interface VehicleDetailModalProps {
  vehicle: Vehicle | null;
  lastMaintenance?: Maintenance | null;
  isOpen: boolean;
  onClose: () => void;
  /** Chamado quando a foto de perfil é alterada (para atualizar a lista no parent) */
  onVehicleUpdated?: (vehicle: Vehicle) => void;
}

export const VehicleDetailModal: React.FC<VehicleDetailModalProps> = ({
  vehicle,
  lastMaintenance,
  isOpen,
  onClose,
  onVehicleUpdated,
}) => {
  const [displayVehicle, setDisplayVehicle] = useState<Vehicle | null>(vehicle);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [uploadingProfilePhoto, setUploadingProfilePhoto] = useState(false);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDisplayVehicle(vehicle);
  }, [vehicle]);

  useEffect(() => {
    if (!displayVehicle?.profilePhotoId) {
      setProfilePhotoUrl(null);
      return;
    }
    let cancelled = false;
    vehicleApi.getSignedUrl(displayVehicle.profilePhotoId).then((url) => {
      if (!cancelled && url) setProfilePhotoUrl(url);
    }).catch(() => { if (!cancelled) setProfilePhotoUrl(null); });
    return () => { cancelled = true; };
  }, [displayVehicle?.profilePhotoId]);

  const [activeWarranties, setActiveWarranties] = useState<Array<{
    id: string;
    warrantyType: 'service' | 'part';
    description?: string;
    endDate: string;
    warrantyDays: number;
  }>>([]);
  const [loadingWarranties, setLoadingWarranties] = useState(false);
  const [fines, setFines] = useState<VehicleFine[]>([]);
  const [loadingFines, setLoadingFines] = useState(false);
  const [fineFormOpen, setFineFormOpen] = useState(false);
  const [editingFine, setEditingFine] = useState<VehicleFine | null>(null);
  const [vehicleFiles, setVehicleFiles] = useState<AttachmentItem[]>([]);
  const [vehicleFilesLoading, setVehicleFilesLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadingViewId, setLoadingViewId] = useState<string | null>(null);
  const [loadingDownloadId, setLoadingDownloadId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFines = (vehicleId: string) => {
    setLoadingFines(true);
    finesApi.list({ vehicleId })
      .then(setFines)
      .catch(() => setFines([]))
      .finally(() => setLoadingFines(false));
  };

  const loadVehicleFiles = (vehicleId: string) => {
    setVehicleFilesLoading(true);
    vehicleApi
      .listVehicleFiles(vehicleId)
      .then(setVehicleFiles)
      .catch(() => setVehicleFiles([]))
      .finally(() => setVehicleFilesLoading(false));
  };

  useEffect(() => {
    if (isOpen && vehicle?.id) {
      setLoadingWarranties(true);
      vehicleApi.getActiveWarranties(vehicle.id)
        .then((warranties) => {
          setActiveWarranties(warranties);
        })
        .catch(() => {
          setActiveWarranties([]);
        })
        .finally(() => {
          setLoadingWarranties(false);
        });
      loadVehicleFiles(vehicle.id);
      loadFines(vehicle.id);
    } else {
      setActiveWarranties([]);
      setVehicleFiles([]);
      setFines([]);
    }
  }, [isOpen, vehicle?.id]);

  // Prefetch das URLs de todos os documentos ao exibir a lista (visualizar/baixar fica instantâneo após ~1s)
  useEffect(() => {
    if (vehicleFiles.length > 0) {
      vehicleFiles.forEach((f) => vehicleApi.prefetchSignedUrl(f.id));
    }
  }, [vehicleFiles]);

  if (!vehicle?.id) return null;

  const statusConfig = getStatusConfig(displayVehicle?.status ?? vehicle.status);
  const lastRevisionText = lastMaintenance?.date
    ? format(new Date(lastMaintenance.date.slice(0, 10) + 'T12:00:00'), 'dd/MM/yyyy')
    : 'N/A';

  const getWarrantyStatus = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    const daysUntilExpiry = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 0) {
      return { label: 'Expirada', color: 'text-red-600', bg: 'bg-red-50' };
    } else if (daysUntilExpiry <= 7) {
      return { label: `Expira em ${daysUntilExpiry} dias`, color: 'text-yellow-600', bg: 'bg-yellow-50' };
    } else {
      return { label: `Válida até ${format(end, 'dd/MM/yyyy')}`, color: 'text-green-600', bg: 'bg-green-50' };
    }
  };

  const FINE_STATUS_MAP = {
    pending: { label: 'Pendente', bg: 'bg-yellow-100', text: 'text-yellow-800' },
    paid: { label: 'Paga', bg: 'bg-green-100', text: 'text-green-800' },
    contested: { label: 'Contestada', bg: 'bg-blue-100', text: 'text-blue-800' },
  };

  const handleFineSubmit = async (data: VehicleFineFormData, id?: string) => {
    if (id) {
      const updated = await finesApi.update(id, data);
      setFines((prev) => prev.map((f) => (f.id === id ? updated : f)));
      toast.success('Multa atualizada.');
    } else {
      const created = await finesApi.create(data);
      setFines((prev) => [created, ...prev]);
      toast.success('Multa adicionada.');
    }
    setEditingFine(null);
  };

  const handleDeleteFine = async (id: string) => {
    if (!window.confirm('Excluir esta multa?')) return;
    await finesApi.delete(id);
    setFines((prev) => prev.filter((f) => f.id !== id));
    toast.success('Multa removida.');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detalhes do veículo" size="lg">
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <div className="w-20 h-20 min-w-[5rem] min-h-[5rem] bg-zinc-100 rounded-lg flex items-center justify-center text-zinc-500 overflow-hidden border border-zinc-200 relative shrink-0">
              {profilePhotoUrl ? (
                <img
                  src={profilePhotoUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              ) : (
                <Camera className="w-9 h-9 shrink-0" aria-hidden />
              )}
            </div>
            <input
              ref={profilePhotoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file || !vehicle?.id) return;
                setUploadingProfilePhoto(true);
                vehicleApi
                  .uploadVehicleProfilePhoto(vehicle.id, file)
                  .then((updated) => {
                    setDisplayVehicle(updated);
                    onVehicleUpdated?.(updated);
                    toast.success('Foto atualizada.');
                  })
                  .catch((err: Error) => toast.error(err?.message || 'Erro ao enviar foto'))
                  .finally(() => {
                    setUploadingProfilePhoto(false);
                    e.target.value = '';
                  });
              }}
            />
            <button
              type="button"
              disabled={uploadingProfilePhoto}
              onClick={() => profilePhotoInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 p-1.5 bg-green-600 text-white rounded-full shadow hover:bg-green-700 transition disabled:opacity-50"
              title={displayVehicle?.profilePhotoId ? 'Trocar foto' : 'Enviar foto'}
            >
              <Upload className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-bold text-zinc-900">{vehicle.plate}</h3>
            <p className="text-sm text-zinc-500 mt-0.5">
              {vehicle.brand} {vehicle.model} &bull; {vehicle.year}
            </p>
            <span
              className={`inline-flex items-center mt-2 px-2.5 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}
            >
              {statusConfig.label}
            </span>
            <p className="text-xs text-zinc-500 mt-2">
              {displayVehicle?.profilePhotoId ? 'Clique no ícone verde para trocar a foto.' : 'Clique no ícone verde para enviar uma foto do veículo.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-zinc-50 p-4 rounded-lg">
            <div className="text-xs text-zinc-500 mb-1">Quilometragem</div>
            <div className="font-semibold text-zinc-900">
              {Number(vehicle.currentMileage).toLocaleString('pt-BR')} km
            </div>
          </div>
          <div className="bg-zinc-50 p-4 rounded-lg">
            <div className="text-xs text-zinc-500 mb-1">Última Revisão</div>
            <div className="font-semibold text-zinc-900">{lastRevisionText}</div>
          </div>
          {vehicle.color ? (
            <div className="bg-zinc-50 p-4 rounded-lg">
              <div className="text-xs text-zinc-500 mb-1">Cor</div>
              <div className="font-semibold text-zinc-900">{vehicle.color}</div>
            </div>
          ) : null}
          {vehicle.department?.name ? (
            <div className="bg-zinc-50 p-4 rounded-lg">
              <div className="text-xs text-zinc-500 mb-1">Departamento</div>
              <div className="font-semibold text-zinc-900">{vehicle.department.name}</div>
            </div>
          ) : null}
          {vehicle.createdByUser?.name ? (
            <div className="bg-zinc-50 p-4 rounded-lg">
              <div className="text-xs text-zinc-500 mb-1">Cadastrado por</div>
              <div className="font-semibold text-zinc-900">{vehicle.createdByUser.name}</div>
            </div>
          ) : null}
        </div>

        {/* Veloe */}
        {vehicle.veloeLinkedAt ? (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="w-4 h-4 text-zinc-600" />
              <div className="text-sm font-medium text-zinc-700">Veloe</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-50 p-3 rounded-lg">
                <div className="text-xs text-zinc-500 mb-0.5">Cartão</div>
                <div className="text-sm font-semibold text-zinc-900">
                  {vehicle.veloeCardNumber
                    ? `****${vehicle.veloeCardNumber.slice(-4)}`
                    : '-'}
                </div>
              </div>
              <div className="bg-zinc-50 p-3 rounded-lg">
                <div className="text-xs text-zinc-500 mb-0.5">Status</div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    (vehicle.veloeCardStatus ?? '').toLowerCase().includes('ativo') && !(vehicle.veloeCardStatus ?? '').toLowerCase().includes('bloq')
                      ? 'bg-green-100 text-green-800'
                      : (vehicle.veloeCardStatus ?? '').toLowerCase().includes('bloq')
                        ? 'bg-red-100 text-red-800'
                        : 'bg-zinc-100 text-zinc-800'
                  }`}
                >
                  {vehicle.veloeCardStatus ?? '-'}
                </span>
              </div>
              <div className="bg-zinc-50 p-3 rounded-lg">
                <div className="text-xs text-zinc-500 mb-0.5">Saldo</div>
                <div className="text-sm font-semibold text-zinc-900">
                  {vehicle.veloeCardBalance != null
                    ? `R$ ${Number(vehicle.veloeCardBalance).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                    : '-'}
                </div>
              </div>
              <div className="bg-zinc-50 p-3 rounded-lg">
                <div className="text-xs text-zinc-500 mb-0.5">Vinculado em</div>
                <div className="text-sm font-semibold text-zinc-900">
                  {format(new Date(vehicle.veloeLinkedAt), 'dd/MM/yyyy')}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {vehicle.notes ? (
          <div>
            <div className="text-xs text-zinc-500 mb-1">Observações</div>
            <p className="text-sm text-zinc-900">{vehicle.notes}</p>
          </div>
        ) : null}

        {/* Garantias Ativas */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-zinc-600" />
            <div className="text-sm font-medium text-zinc-700">Garantias Ativas</div>
          </div>
          {loadingWarranties ? (
            <div className="text-sm text-zinc-400">Carregando...</div>
          ) : activeWarranties.length === 0 ? (
            <div className="text-sm text-zinc-400">Nenhuma garantia ativa</div>
          ) : (
            <div className="space-y-2">
              {activeWarranties.map((warranty) => {
                const status = getWarrantyStatus(warranty.endDate);
                return (
                  <div
                    key={warranty.id}
                    className={`p-3 rounded-lg border ${status.bg} border-zinc-200`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-zinc-700">
                            {warranty.warrantyType === 'service' ? 'Garantia de Serviço' : 'Garantia de Peça'}
                          </span>
                        </div>
                        {warranty.description && (
                          <p className="text-xs text-zinc-600 mb-1">{warranty.description}</p>
                        )}
                        <p className={`text-xs font-medium ${status.color}`}>{status.label}</p>
                      </div>
                      {status.label.includes('Expirada') && (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Documentos do veículo (CRLV, seguro, etc.) */}
        {vehicle?.id && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Paperclip className="w-4 h-4 text-zinc-600" />
              <div className="text-sm font-medium text-zinc-700">Documentos do veículo</div>
            </div>
            <p className="text-xs text-zinc-500 mb-2">
              CRLV, apólice de seguro, contratos ou outros documentos. Formatos: PDF, imagens, Word, Excel.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file || !vehicle?.id) return;
                setUploading(true);
                vehicleApi
                  .uploadVehicleFile(vehicle.id, file)
                  .then(() => {
                    toast.success('Documento anexado.');
                    loadVehicleFiles(vehicle.id);
                  })
                  .catch((err: Error) => toast.error(err?.message || 'Erro ao anexar'))
                  .finally(() => {
                    setUploading(false);
                    e.target.value = '';
                  });
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg border border-zinc-300 transition disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Enviando...' : 'Anexar documento'}
            </button>
            {vehicleFilesLoading ? (
              <div className="mt-2 text-sm text-zinc-400">Carregando...</div>
            ) : vehicleFiles.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {vehicleFiles.map((f) => (
                  <li
                    key={f.id}
                    className="flex items-center justify-between gap-2 py-2 px-3 bg-zinc-50 rounded-lg border border-zinc-100"
                  >
                    <span className="text-sm text-zinc-800 truncate">{f.originalName}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={loadingViewId === f.id}
                        onMouseEnter={() => vehicleApi.prefetchSignedUrl(f.id)}
                        onClick={() => {
                          setLoadingViewId(f.id);
                          vehicleApi
                            .viewFile(f.id)
                            .catch((err: Error) => toast.error(err?.message || 'Erro ao abrir'))
                            .finally(() => setLoadingViewId(null));
                        }}
                        className="p-1.5 text-zinc-500 hover:text-blue-600 rounded disabled:opacity-50"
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
                            .catch((err: Error) => toast.error(err?.message || 'Erro ao baixar'))
                            .finally(() => setLoadingDownloadId(null));
                        }}
                        className="p-1.5 text-zinc-500 hover:text-green-600 rounded disabled:opacity-50"
                        title="Baixar"
                      >
                        {loadingDownloadId === f.id ? (
                          <span className="inline-block w-4 h-4 animate-spin rounded-full border-2 border-zinc-300 border-t-green-600" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm('Excluir este documento?')) return;
                          vehicleApi
                            .deleteFile(f.id)
                            .then(() => {
                              toast.success('Documento removido.');
                              loadVehicleFiles(vehicle.id!);
                            })
                            .catch((err: Error) => toast.error(err?.message || 'Erro ao excluir'));
                        }}
                        className="p-1.5 text-zinc-500 hover:text-red-600 rounded"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-2 text-sm text-zinc-400">Nenhum documento anexado</div>
            )}
          </div>
        )}

        {/* Multas e Infrações */}
        {vehicle?.id && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FileWarning className="w-4 h-4 text-zinc-600" />
                <div className="text-sm font-medium text-zinc-700">Multas e Infrações</div>
              </div>
              <button
                type="button"
                onClick={() => { setEditingFine(null); setFineFormOpen(true); }}
                className="inline-flex items-center gap-1 text-xs font-medium text-green-600 hover:text-green-700"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar
              </button>
            </div>
            {loadingFines ? (
              <div className="text-sm text-zinc-400">Carregando...</div>
            ) : fines.length === 0 ? (
              <div className="text-sm text-zinc-400">Nenhuma multa registrada</div>
            ) : (
              <ul className="space-y-2">
                {fines.map((fine) => {
                  const st = FINE_STATUS_MAP[fine.status as keyof typeof FINE_STATUS_MAP] ?? FINE_STATUS_MAP.pending;
                  return (
                    <li
                      key={fine.id}
                      className="flex items-start justify-between gap-3 py-2 px-3 bg-zinc-50 rounded-lg border border-zinc-100"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-zinc-900 truncate">{fine.description}</span>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${st.bg} ${st.text}`}>
                            {st.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 text-xs text-zinc-500">
                          <span>{format(new Date(fine.date.slice(0, 10) + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                          <span className="font-medium text-zinc-700">
                            R$ {Number(fine.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                          {fine.points ? <span>{fine.points} pts</span> : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => { setEditingFine(fine); setFineFormOpen(true); }}
                          className="p-1.5 text-zinc-400 hover:text-blue-600 rounded"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFine(fine.id)}
                          className="p-1.5 text-zinc-400 hover:text-red-600 rounded"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-zinc-100">
          <Link
            to="/japfleet/maintenance"
            className="text-sm font-medium text-green-600 hover:text-green-700"
          >
            Ver todas as manutenções →
          </Link>
        </div>
      </div>

      <FineForm
        isOpen={fineFormOpen}
        onClose={() => { setFineFormOpen(false); setEditingFine(null); }}
        onSubmit={handleFineSubmit}
        vehicles={vehicle ? [vehicle as Vehicle] : []}
        defaultVehicleId={vehicle?.id}
        initialFine={editingFine}
      />
    </Modal>
  );
};
