import React, { useState } from 'react';
import { X, RotateCcw, Archive, Pencil, MapPin, Calendar, DollarSign, Gauge } from 'lucide-react';
import type { Tyre, TyrePosition, Vehicle } from '@/types/vehicle';
import { tyresApi } from '@/services/vehicleApi';
import { TyrePositionBadge } from './TyrePositionBadge';
import { TyreInstallForm } from './TyreInstallForm';
import { TyreRotationForm } from './TyreRotationForm';
import { TyreRetireForm } from './TyreRetireForm';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const STATUS_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  ACTIVE: { bg: 'bg-green-100', text: 'text-green-700', label: 'Ativo' },
  WORN: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Desgastado' },
  RETIRED: { bg: 'bg-gray-100', text: 'text-gray-500', label: 'Aposentado' },
  STOCK: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Em estoque' },
};

interface TyreDetailPanelProps {
  tyre: Tyre | null;
  onClose: () => void;
  onTyreUpdate: (updated: Tyre) => void;
  onEdit: (tyre: Tyre) => void;
  vehicles?: Vehicle[];
  canManage?: boolean;
  hasDualRear?: boolean;
}

export function TyreDetailPanel({ tyre, onClose, onTyreUpdate, onEdit, vehicles = [], canManage = false, hasDualRear = false }: TyreDetailPanelProps) {
  const [installOpen, setInstallOpen] = useState(false);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [retireOpen, setRetireOpen] = useState(false);

  if (!tyre) return null;

  const statusConfig = STATUS_COLORS[tyre.status] ?? STATUS_COLORS['STOCK']!;
  const tyreName = `${tyre.brand} ${tyre.model} ${tyre.size}`;

  const handleInstall = async (params: { vehicleId: string; position: TyrePosition; mileageNow: number }) => {
    const updated = await tyresApi.install(tyre.id, params);
    onTyreUpdate(updated);
  };

  const handleRotate = async (params: { toPosition: TyrePosition; mileageNow: number; notes?: string }) => {
    await tyresApi.rotate(tyre.id, params);
    const updated = await tyresApi.get(tyre.id);
    onTyreUpdate(updated);
  };

  const handleRetire = async (params: { mileageNow: number; reason: string }) => {
    const updated = await tyresApi.retire(tyre.id, params);
    onTyreUpdate(updated);
  };

  return (
    <>
      <div className="fixed inset-y-0 right-0 z-40 w-full max-w-sm bg-white shadow-2xl flex flex-col border-l border-gray-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-gray-900 truncate">{tyre.brand} {tyre.model}</h3>
              <p className="text-sm text-gray-500 mt-0.5">{tyre.size}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusConfig.bg} ${statusConfig.text}`}>
                  {statusConfig.label}
                </span>
                {tyre.position && <TyrePositionBadge position={tyre.position} short />}
              </div>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 shrink-0">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Action buttons */}
          {canManage && (
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => onEdit(tyre)}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-600">
                <Pencil className="w-3 h-3" /> Editar
              </button>
              {tyre.status !== 'RETIRED' && !tyre.vehicleId && (
                <button onClick={() => setInstallOpen(true)}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border border-green-300 rounded-lg hover:bg-green-50 text-green-700">
                  <MapPin className="w-3 h-3" /> Instalar
                </button>
              )}
              {tyre.vehicleId && tyre.status !== 'RETIRED' && (
                <button onClick={() => setRotateOpen(true)}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border border-blue-300 rounded-lg hover:bg-blue-50 text-blue-700">
                  <RotateCcw className="w-3 h-3" /> Rodar
                </button>
              )}
              {tyre.status !== 'RETIRED' && (
                <button onClick={() => setRetireOpen(true)}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border border-red-300 rounded-lg hover:bg-red-50 text-red-700">
                  <Archive className="w-3 h-3" /> Aposentar
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Details */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Dados do pneu</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {tyre.dotCode && (
                <div><span className="text-gray-500 text-xs">DOT</span><p className="font-medium">{tyre.dotCode}</p></div>
              )}
              {tyre.vehicle && (
                <div><span className="text-gray-500 text-xs">Veículo</span><p className="font-medium">{tyre.vehicle.plate}</p></div>
              )}
              {tyre.purchaseDate && (
                <div className="flex items-center gap-1.5 col-span-2">
                  <Calendar className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs text-gray-500">Comprado em</span>
                  <span className="text-xs font-medium">{format(new Date(tyre.purchaseDate), 'dd/MM/yyyy')}</span>
                </div>
              )}
              {tyre.purchaseCost != null && (
                <div className="flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs text-gray-500">Custo</span>
                  <span className="text-xs font-medium">
                    {tyre.purchaseCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
              )}
              {tyre.mileageAtInstall != null && (
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs text-gray-500">Km instalação</span>
                  <span className="text-xs font-medium">{Number(tyre.mileageAtInstall).toLocaleString('pt-BR')} km</span>
                </div>
              )}
              {tyre.treadDepthMm != null && (
                <div>
                  <span className="text-gray-500 text-xs">Sulco atual</span>
                  <p className={`font-medium text-xs ${Number(tyre.treadDepthMm) <= 1.6 ? 'text-red-600' : 'text-gray-900'}`}>
                    {Number(tyre.treadDepthMm).toFixed(1)} mm
                    {Number(tyre.treadDepthMm) <= 1.6 && ' ⚠️ Abaixo do mínimo'}
                  </p>
                </div>
              )}
              {tyre.kmAlertThreshold != null && (
                <div>
                  <span className="text-gray-500 text-xs">Alerta km</span>
                  <p className="font-medium text-xs">{tyre.kmAlertThreshold.toLocaleString('pt-BR')} km</p>
                </div>
              )}
            </div>
          </div>

          {tyre.retiredReason && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <span className="text-xs font-medium text-gray-500">Motivo do descarte:</span>
              <p className="text-sm text-gray-700 mt-0.5">{tyre.retiredReason}</p>
            </div>
          )}

          {tyre.notes && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <span className="text-xs font-medium text-gray-500">Obs:</span>
              <p className="text-sm text-gray-700 mt-0.5">{tyre.notes}</p>
            </div>
          )}

          {/* Rotation history */}
          {tyre.rotations && tyre.rotations.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Histórico de movimentações</h4>
              <div className="space-y-2">
                {tyre.rotations.map((r) => (
                  <div key={r.id} className="flex items-start gap-2 text-xs">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                    <div>
                      <div className="text-gray-700 font-medium">
                        {r.fromPosition ? POSITION_LABELS[r.fromPosition] : 'Estoque'} → {r.toPosition ? POSITION_LABELS[r.toPosition] : '—'}
                      </div>
                      <div className="text-gray-400">
                        {format(new Date(r.eventDate), "dd/MM/yyyy", { locale: ptBR })} · {Number(r.mileageAtEvent).toLocaleString('pt-BR')} km
                        {r.performedBy && ` · ${r.performedBy.name}`}
                      </div>
                      {r.notes && <div className="text-gray-400 italic">{r.notes}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sub-modals */}
      <TyreInstallForm
        isOpen={installOpen}
        onClose={() => setInstallOpen(false)}
        onSubmit={handleInstall}
        vehicles={vehicles}
        tyreName={tyreName}
      />
      <TyreRotationForm
        isOpen={rotateOpen}
        onClose={() => setRotateOpen(false)}
        onSubmit={handleRotate}
        tyreName={tyreName}
        currentPosition={tyre.position}
        hasDualRear={hasDualRear}
      />
      <TyreRetireForm
        isOpen={retireOpen}
        onClose={() => setRetireOpen(false)}
        onSubmit={handleRetire}
        tyreName={tyreName}
      />
    </>
  );
}

// Re-export for use in detail panel
import { POSITION_LABELS } from './TyrePositionBadge';
