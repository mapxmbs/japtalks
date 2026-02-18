import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Vehicle, Maintenance } from '@/types/vehicle';
import { Modal } from '@/components/ui/Modal';
import { Truck, Shield, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { calculateHealth, getHealthColor } from './FleetVehicleCard';
import { vehicleApi } from '@/services/vehicleApi';

const getStatusConfig = (status: Vehicle['status']) => {
  switch (status) {
    case 'active':
      return { label: 'Ativo', bg: 'bg-green-100', text: 'text-green-800' };
    case 'maintenance':
      return { label: 'Manutenção', bg: 'bg-yellow-100', text: 'text-yellow-800' };
    case 'inactive':
      return { label: 'Inativo', bg: 'bg-gray-100', text: 'text-gray-800' };
    default:
      return { label: status, bg: 'bg-gray-100', text: 'text-gray-800' };
  }
};

interface VehicleDetailModalProps {
  vehicle: Vehicle | null;
  lastMaintenance?: Maintenance | null;
  isOpen: boolean;
  onClose: () => void;
}

export const VehicleDetailModal: React.FC<VehicleDetailModalProps> = ({
  vehicle,
  lastMaintenance,
  isOpen,
  onClose,
}) => {
  const [activeWarranties, setActiveWarranties] = useState<Array<{
    id: string;
    warrantyType: 'service' | 'part';
    description?: string;
    endDate: string;
    warrantyDays: number;
  }>>([]);
  const [loadingWarranties, setLoadingWarranties] = useState(false);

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
    } else {
      setActiveWarranties([]);
    }
  }, [isOpen, vehicle?.id]);

  if (!vehicle?.id) return null;

  const statusConfig = getStatusConfig(vehicle.status);
  const health = calculateHealth(vehicle, lastMaintenance ?? undefined);
  const healthColor = health !== null ? getHealthColor(health) : 'bg-gray-300';
  const lastRevisionText = lastMaintenance?.date
    ? format(new Date(lastMaintenance.date), 'dd/MM/yyyy')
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

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detalhes do veículo" size="lg">
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600 shrink-0">
            <Truck className="w-7 h-7" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-bold text-gray-900">{vehicle.plate}</h3>
            <p className="text-sm text-gray-500 mt-0.5">
              {vehicle.brand} {vehicle.model} &bull; {vehicle.year}
            </p>
            <span
              className={`inline-flex items-center mt-2 px-2.5 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}
            >
              {statusConfig.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Quilometragem</div>
            <div className="font-semibold text-gray-900">
              {Number(vehicle.currentMileage).toLocaleString('pt-BR')} km
            </div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Última Revisão</div>
            <div className="font-semibold text-gray-900">{lastRevisionText}</div>
          </div>
          {vehicle.color ? (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-xs text-gray-500 mb-1">Cor</div>
              <div className="font-semibold text-gray-900">{vehicle.color}</div>
            </div>
          ) : null}
          {vehicle.department?.name ? (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-xs text-gray-500 mb-1">Departamento</div>
              <div className="font-semibold text-gray-900">{vehicle.department.name}</div>
            </div>
          ) : null}
        </div>

        <div>
          <div className="text-sm font-medium text-gray-700 mb-2">Saúde do veículo</div>
          {health !== null ? (
            <>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                <div
                  className={`${healthColor} h-2 rounded-full transition-all`}
                  style={{ width: `${health}%` }}
                />
              </div>
              <div className="text-sm text-gray-500">{health}%</div>
            </>
          ) : (
            <div className="text-sm text-gray-400">N/A</div>
          )}
        </div>

        {vehicle.notes ? (
          <div>
            <div className="text-xs text-gray-500 mb-1">Observações</div>
            <p className="text-sm text-gray-900">{vehicle.notes}</p>
          </div>
        ) : null}

        {/* Garantias Ativas */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-gray-600" />
            <div className="text-sm font-medium text-gray-700">Garantias Ativas</div>
          </div>
          {loadingWarranties ? (
            <div className="text-sm text-gray-400">Carregando...</div>
          ) : activeWarranties.length === 0 ? (
            <div className="text-sm text-gray-400">Nenhuma garantia ativa</div>
          ) : (
            <div className="space-y-2">
              {activeWarranties.map((warranty) => {
                const status = getWarrantyStatus(warranty.endDate);
                return (
                  <div
                    key={warranty.id}
                    className={`p-3 rounded-lg border ${status.bg} border-gray-200`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-gray-700">
                            {warranty.warrantyType === 'service' ? 'Garantia de Serviço' : 'Garantia de Peça'}
                          </span>
                        </div>
                        {warranty.description && (
                          <p className="text-xs text-gray-600 mb-1">{warranty.description}</p>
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

        <div className="pt-2 border-t border-gray-100">
          <Link
            to="/japfleet/maintenance"
            className="text-sm font-medium text-green-600 hover:text-green-700"
          >
            Ver todas as manutenções →
          </Link>
        </div>
      </div>
    </Modal>
  );
};
