import React, { useState, useMemo, useEffect } from 'react';
import { Vehicle, Maintenance } from '@/types/vehicle';
import { FleetVehicleCard } from './FleetVehicleCard';
import { Truck } from 'lucide-react';

interface FleetGridProps {
  vehicles: Vehicle[];
  maintenanceMap: Map<string, Maintenance>;
  /** Mapa vehicleId -> custo de combustível no mês */
  fuelByVehicleMap?: Map<string, number>;
  searchTerm: string;
  statusFilter: string;
  onEditVehicle?: (vehicle: Vehicle) => void;
  onViewDetails?: (vehicle: Vehicle) => void;
  onNewLog?: (vehicle: Vehicle) => void;
  onClearFilters?: () => void;
  onOpenNewVehicle?: () => void;
}

const ITEMS_PER_PAGE = 6;

export const FleetGrid: React.FC<FleetGridProps> = ({
  vehicles,
  maintenanceMap,
  fuelByVehicleMap,
  searchTerm,
  statusFilter,
  onEditVehicle,
  onViewDetails,
  onNewLog,
  onClearFilters,
  onOpenNewVehicle,
}) => {
  const [currentPage, setCurrentPage] = useState(1);

  const filteredVehicles = useMemo(() => {
    let filtered = [...vehicles];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (v) =>
          v.plate.toLowerCase().includes(search) ||
          v.brand.toLowerCase().includes(search) ||
          v.model.toLowerCase().includes(search)
      );
    }

    if (statusFilter === 'pending') {
      filtered = filtered.filter((v) => v.year === 0 || v.brand === 'A definir');
    } else if (statusFilter !== 'all') {
      filtered = filtered.filter((v) => v.status === statusFilter);
    }

    return filtered;
  }, [vehicles, searchTerm, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIdx = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredVehicles.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const getPageNumbers = (): (number | '...')[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [1];
    if (safeCurrentPage > 3) pages.push('...');
    for (
      let i = Math.max(2, safeCurrentPage - 1);
      i <= Math.min(totalPages - 1, safeCurrentPage + 1);
      i++
    ) {
      pages.push(i);
    }
    if (safeCurrentPage < totalPages - 2) pages.push('...');
    if (totalPages > 1) pages.push(totalPages);
    return pages;
  };

  if (filteredVehicles.length === 0) {
    return (
      <div className="text-center py-14 px-4 rounded-2xl border border-gray-200 bg-white shadow-md">
        <Truck className="w-12 h-12 mx-auto mb-3 text-japhub-gray-medium opacity-50" />
        {vehicles.length === 0 ? (
          <>
            <p className="text-sm font-medium text-japhub-text">Nenhum veículo cadastrado.</p>
            <p className="text-sm mt-1 text-japhub-gray-medium">Clique em Novo Veículo para começar.</p>
            {onOpenNewVehicle && (
              <button
                type="button"
                onClick={onOpenNewVehicle}
                className="mt-4 px-5 py-2.5 bg-japhub-gray-dark text-white rounded-xl text-sm font-medium hover:bg-japhub-black transition-colors"
              >
                Novo Veículo
              </button>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-japhub-gray-medium">Nenhum veículo encontrado para os filtros aplicados.</p>
            {onClearFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-4 px-5 py-2.5 bg-japhub-gray-light border border-gray-200 text-japhub-text rounded-xl text-sm font-medium hover:bg-gray-200/80 transition-colors"
              >
                Limpar filtros
              </button>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {paginatedItems.map((vehicle) => (
          <FleetVehicleCard
            key={vehicle.id}
            vehicle={vehicle}
            lastMaintenance={maintenanceMap.get(vehicle.id)}
            monthlyFuelCost={fuelByVehicleMap?.get(vehicle.id)}
            onEdit={onEditVehicle ? () => onEditVehicle(vehicle) : undefined}
            onViewDetails={onViewDetails ? () => onViewDetails(vehicle) : undefined}
            onNewLog={onNewLog ? () => onNewLog(vehicle) : undefined}
          />
        ))}
      </div>

      {/* Pagination */}
      {filteredVehicles.length > ITEMS_PER_PAGE && (
        <div className="flex items-center justify-between border-t border-gray-200 mt-8 pt-4">
          <div className="text-sm text-gray-500">
            Mostrando{' '}
            <span className="font-medium text-gray-900">{startIdx + 1}</span> a{' '}
            <span className="font-medium text-gray-900">
              {Math.min(startIdx + ITEMS_PER_PAGE, filteredVehicles.length)}
            </span>{' '}
            de{' '}
            <span className="font-medium text-gray-900">{filteredVehicles.length}</span>{' '}
            resultados
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            {getPageNumbers().map((page, idx) =>
              page === '...' ? (
                <span key={`dots-${idx}`} className="px-2 py-2 text-gray-500">
                  ...
                </span>
              ) : (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-4 py-2 text-sm font-medium rounded-md ${
                    page === safeCurrentPage
                      ? 'text-white bg-green-500 hover:bg-green-600'
                      : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              )
            )}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Próximo
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
