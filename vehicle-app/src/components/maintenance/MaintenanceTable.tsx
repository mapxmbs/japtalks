import React, { useState, useMemo } from 'react';
import { Vehicle, Maintenance } from '@/types/vehicle';
import { Badge } from '@/components/ui/Badge';
import {
  History,
  Download,
  Eye,
  Upload,
  Receipt,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Truck,
} from 'lucide-react';
import { format } from 'date-fns';
import { MaintenanceDetailModal } from './MaintenanceDetailModal';

interface MaintenanceTableProps {
  maintenances: Maintenance[];
  vehicles: Vehicle[];
  searchTerm: string;
}

const ITEMS_PER_PAGE = 4;

const vehicleIconColors = [
  { bg: 'bg-blue-100', text: 'text-blue-600' },
  { bg: 'bg-orange-100', text: 'text-orange-600' },
  { bg: 'bg-purple-100', text: 'text-purple-600' },
];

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

const getTypeBadgeVariant = (type: Maintenance['type']): 'success' | 'error' | 'info' | 'neutral' => {
  switch (type) {
    case 'preventive':
      return 'success';
    case 'corrective':
      return 'error';
    case 'inspection':
      return 'info';
    default:
      return 'neutral';
  }
};

export const MaintenanceTable: React.FC<MaintenanceTableProps> = ({
  maintenances,
  vehicles,
  searchTerm,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [periodFilter, setPeriodFilter] = useState<'30d' | 'month' | 'year'>('30d');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedMaintenanceId, setSelectedMaintenanceId] = useState<string | null>(null);

  const vehicleMap = useMemo(() => {
    const map = new Map<string, Vehicle>();
    vehicles.forEach((v) => map.set(v.id, v));
    return map;
  }, [vehicles]);

  const filteredMaintenances = useMemo(() => {
    let filtered = [...maintenances];

    // Filtro de busca (por placa/marca/modelo do veículo)
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter((m) => {
        const vehicle = vehicleMap.get(m.vehicleId);
        if (!vehicle) return false;
        return (
          vehicle.plate.toLowerCase().includes(search) ||
          vehicle.brand.toLowerCase().includes(search) ||
          vehicle.model.toLowerCase().includes(search)
        );
      });
    }

    // Filtro de período
    const now = new Date();
    if (periodFilter === '30d') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      filtered = filtered.filter((m) => new Date(m.date) >= thirtyDaysAgo);
    } else if (periodFilter === 'month') {
      filtered = filtered.filter((m) => {
        const d = new Date(m.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    }
    // 'year' = sem filtro de período (mostra tudo do ano/todos)

    // Filtro de tipo
    if (typeFilter !== 'all') {
      filtered = filtered.filter((m) => m.type === typeFilter);
    }

    // Ordenar por data descendente
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return filtered;
  }, [maintenances, searchTerm, periodFilter, typeFilter, vehicleMap]);

  const totalPages = Math.max(1, Math.ceil(filteredMaintenances.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIdx = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredMaintenances.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const isWarrantyValid = (warrantyExpiry?: string) => {
    if (!warrantyExpiry) return false;
    return new Date(warrantyExpiry) > new Date();
  };

  // Reset page when filters change
  const handlePeriodChange = (value: '30d' | 'month' | 'year') => {
    setPeriodFilter(value);
    setCurrentPage(1);
  };

  const handleTypeChange = (value: string) => {
    setTypeFilter(value);
    setCurrentPage(1);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="bg-gray-100 p-2 rounded-lg">
            <History className="w-5 h-5 text-gray-500" />
          </div>
          <h3 className="font-bold text-gray-900">Histórico de Manutenções</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={periodFilter}
            onChange={(e) => handlePeriodChange(e.target.value as '30d' | 'month' | 'year')}
            className="bg-white border border-gray-200 text-gray-700 py-2 pl-3 pr-8 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
          >
            <option value="30d">Últimos 30 dias</option>
            <option value="month">Este Mês</option>
            <option value="year">Ano Passado</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => handleTypeChange(e.target.value)}
            className="bg-white border border-gray-200 text-gray-700 py-2 pl-3 pr-8 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
          >
            <option value="all">Todos os tipos</option>
            <option value="preventive">Preventiva</option>
            <option value="corrective">Corretiva</option>
            <option value="inspection">Inspeção</option>
          </select>
          <button
            onClick={() => {
              const headers = ['Data', 'Veículo', 'Tipo', 'Fornecedor', 'Descrição', 'Custo', 'Garantia'];
              const rows = filteredMaintenances.map((m) => {
                const vehicle = vehicleMap.get(m.vehicleId);
                const plate = vehicle?.plate ?? 'N/A';
                const typeLabel = getTypeLabel(m.type);
                const cost = m.totalCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                const garantia = m.warrantyExpiry && isWarrantyValid(m.warrantyExpiry) ? 'Sim' : 'Não';
                const data = format(new Date(m.date), 'dd/MM/yyyy');
                return [data, plate, typeLabel, m.serviceProvider, m.description, cost, garantia];
              });
              const escape = (v: string) => (v.includes(',') || v.includes('"') || v.includes('\n') ? `"${String(v).replace(/"/g, '""')}"` : v);
              const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map((c) => escape(String(c))).join(','))].join('\n');
              const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `manutencoes-${format(new Date(), 'yyyy-MM-dd')}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="flex items-center gap-1 text-gray-600 hover:bg-gray-100 px-3 py-2 rounded-lg text-sm font-medium transition"
          >
            <Download className="w-4 h-4" />
            Exportar
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Data
              </th>
              <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Veículo
              </th>
              <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Serviço
              </th>
              <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Oficina
              </th>
              <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Custo
              </th>
              <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">
                Garantia
              </th>
              <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-500">
                  <History className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Nenhuma manutenção encontrada.</p>
                </td>
              </tr>
            ) : (
              paginatedItems.map((maintenance, idx) => {
                const vehicle = vehicleMap.get(maintenance.vehicleId);
                const colorIdx = idx % vehicleIconColors.length;
                const iconColor = vehicleIconColors[colorIdx]!;

                return (
                  <tr
                    key={maintenance.id}
                    className="hover:bg-gray-50 transition group"
                  >
                    {/* Data */}
                    <td className="py-4 px-6 text-sm text-gray-900">
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {format(new Date(maintenance.date), 'dd MMM yyyy')}
                        </span>
                        <span className="text-xs text-gray-500">
                          {format(new Date(maintenance.date), 'HH:mm')}
                        </span>
                      </div>
                    </td>

                    {/* Veículo */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded ${iconColor.bg} flex items-center justify-center ${iconColor.text}`}
                        >
                          <Truck className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {vehicle?.plate ?? 'N/A'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {vehicle ? `${vehicle.brand} ${vehicle.model}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Serviço */}
                    <td className="py-4 px-6">
                      <div className="text-sm text-gray-900 font-medium">
                        {maintenance.description}
                      </div>
                      <Badge variant={getTypeBadgeVariant(maintenance.type)} className="mt-1">
                        {getTypeLabel(maintenance.type)}
                      </Badge>
                    </td>

                    {/* Oficina */}
                    <td className="py-4 px-6 text-sm text-gray-600">
                      {maintenance.serviceProvider}
                    </td>

                    {/* Custo */}
                    <td className="py-4 px-6 text-sm font-bold text-gray-900">
                      {maintenance.totalCost.toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </td>

                    {/* Garantia */}
                    <td className="py-4 px-6 text-center">
                      {isWarrantyValid(maintenance.warrantyExpiry) ? (
                        <CheckCircle className="w-5 h-5 text-green-500 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </td>

                    {/* Ações */}
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => {
                          setSelectedMaintenanceId(maintenance.id);
                          setDetailModalOpen(true);
                        }}
                        className="text-gray-400 hover:text-green-600 transition"
                        title="Ver Detalhes"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMaintenanceId(maintenance.id);
                          setDetailModalOpen(true);
                        }}
                        className="ml-2 text-gray-400 hover:text-blue-600 transition"
                        title="Anexos / Nota fiscal"
                        aria-label="Anexos"
                      >
                        {isWarrantyValid(maintenance.warrantyExpiry) ? (
                          <Receipt className="w-5 h-5" />
                        ) : (
                          <Upload className="w-5 h-5" />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filteredMaintenances.length > 0 && (
        <div className="p-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-xs text-gray-500">
            Mostrando{' '}
            <span className="font-medium text-gray-900">{startIdx + 1}</span> a{' '}
            <span className="font-medium text-gray-900">
              {Math.min(startIdx + ITEMS_PER_PAGE, filteredMaintenances.length)}
            </span>{' '}
            de{' '}
            <span className="font-medium text-gray-900">
              {filteredMaintenances.length}
            </span>{' '}
            resultados
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 disabled:opacity-50"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-3 py-1 rounded text-sm font-medium ${
                  page === safeCurrentPage
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 disabled:opacity-50"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <MaintenanceDetailModal
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedMaintenanceId(null);
        }}
        maintenanceId={selectedMaintenanceId}
      />
    </div>
  );
};
