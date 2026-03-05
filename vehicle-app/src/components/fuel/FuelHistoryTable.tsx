import React, { useState, useMemo } from 'react';
import { Search, Fuel, Truck, ChevronLeft, ChevronRight, Paperclip, User, Trash2, Pencil } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { FuelEntryAttachmentsModal } from './FuelEntryAttachmentsModal';
import { vehicleApi } from '@/services/vehicleApi';
import type { FuelEntry } from '@/types/vehicle';

interface FuelHistoryTableProps {
  entries: FuelEntry[];
  loading: boolean;
  /** Chamado após excluir um registro (para o parent atualizar a lista) */
  onEntryDeleted?: () => void;
  /** Chamado quando o usuário clica em Editar */
  onEditEntry?: (entry: FuelEntry) => void;
}

const ITEMS_PER_PAGE = 10;

export const FuelHistoryTable: React.FC<FuelHistoryTableProps> = ({ entries, loading, onEntryDeleted, onEditEntry }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [attachmentsEntry, setAttachmentsEntry] = useState<FuelEntry | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return entries;
    const term = searchTerm.toLowerCase();
    return entries.filter(
      (e) =>
        (e.vehicle?.plate ?? '').toLowerCase().includes(term) ||
        (e.vehicle?.model ?? '').toLowerCase().includes(term) ||
        (e.stationName ?? '').toLowerCase().includes(term) ||
        (e.gasStationName ?? '').toLowerCase().includes(term)
    );
  }, [entries, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const stationLabel = (entry: FuelEntry) =>
    entry.gasStationName ?? entry.stationName ?? '-';

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-card border border-gray-200 p-12">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-700 mx-auto" />
            <p className="mt-3 text-sm text-gray-500">Carregando abastecimentos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-card border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Histórico de Abastecimentos</h3>
          <p className="text-sm text-gray-500">Registros recentes com comprovantes</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Buscar por placa, posto..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:ring-1 focus:ring-green-500 focus:border-green-500"
          />
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center">
          <Fuel className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Nenhum abastecimento encontrado.</p>
          {searchTerm && (
            <p className="text-sm text-gray-400 mt-1">Tente ajustar o termo de busca.</p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">Data/Hora</th>
                <th className="px-5 py-3.5">Veículo</th>
                <th className="px-5 py-3.5 text-center">Litros</th>
                <th className="px-5 py-3.5 text-center">Valor (R$)</th>
                <th className="px-5 py-3.5 text-center">KM Atual</th>
                <th className="px-5 py-3.5">Posto / Fonte</th>
                <th className="px-5 py-3.5">Cadastrado por</th>
                <th className="px-5 py-3.5 text-center w-24">Anexos</th>
                <th className="px-3 py-3.5 text-center w-12">Editar</th>
                <th className="px-3 py-3.5 text-center w-12">Excluir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginated.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50 transition">
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {format(new Date(entry.refuelDate.slice(0, 10) + 'T12:00:00'), 'dd MMM')}
                      {entry.createdAt
                        ? `, ${format(new Date(entry.createdAt), 'HH:mm')}`
                        : ''}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      {entry.source === 'veloe' ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-700">
                          Veloe
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600">
                          Manual
                        </span>
                      )}
                      {entry.veloeStatus === 'NEGADA' && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-700">
                          Negada
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center">
                        <Truck className="w-4 h-4 text-gray-400" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {entry.vehicle ? `${entry.vehicle.brand} ${entry.vehicle.model}` : '-'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {entry.vehicle?.plate ?? '-'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-center">
                    <Badge variant="info">
                      {Number(entry.liters).toLocaleString('pt-BR')} L
                    </Badge>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-center text-sm font-medium text-gray-900">
                    {formatCurrency(Number(entry.amount))}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                    {entry.odometerKm
                      ? `${Number(entry.odometerKm).toLocaleString('pt-BR')} km`
                      : '-'}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-700">{stationLabel(entry)}</div>
                    {entry.fuelType && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-700 mt-0.5">
                        {entry.fuelType}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    {entry.createdByUser?.name ? (
                      <span className="inline-flex items-center gap-1.5 text-sm text-gray-700">
                        <User className="w-4 h-4 text-gray-400" />
                        {entry.createdByUser.name}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-center">
                    <button
                      type="button"
                      onClick={() => setAttachmentsEntry(entry)}
                      className="inline-flex items-center gap-1.5 px-2 py-1.5 text-sm font-medium text-gray-600 hover:text-green-600 hover:bg-gray-50 rounded-lg transition"
                      title="Ver e anexar documentos"
                    >
                      <Paperclip className="w-4 h-4" />
                      Anexos
                    </button>
                  </td>
                  <td className="px-3 py-4 whitespace-nowrap text-center">
                    <button
                      type="button"
                      onClick={() => onEditEntry?.(entry)}
                      className="inline-flex items-center justify-center p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition"
                      title="Editar abastecimento"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </td>
                  <td className="px-3 py-4 whitespace-nowrap text-center">
                    <button
                      type="button"
                      disabled={deletingId === entry.id}
                      onClick={() => {
                        if (!window.confirm('Excluir este abastecimento? Os anexos também serão removidos. Esta ação não pode ser desfeita.')) return;
                        setDeletingId(entry.id);
                        vehicleApi
                          .deleteFuelEntry(entry.id)
                          .then(() => {
                            toast.success('Abastecimento excluído.');
                            onEntryDeleted?.();
                          })
                          .catch((e: Error) => toast.error(e?.message || 'Erro ao excluir'))
                          .finally(() => setDeletingId(null));
                      }}
                      className="inline-flex items-center justify-center p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition disabled:opacity-50"
                      title="Excluir abastecimento"
                    >
                      {deletingId === entry.id ? (
                        <span className="inline-block w-3.5 h-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-red-500" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {filtered.length > 0 && (
        <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex items-center justify-between">
          <span className="text-sm text-gray-500">
            Mostrando {Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, filtered.length)}–
            {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} de {filtered.length} registros
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-300 text-gray-500 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-300 text-gray-500 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <FuelEntryAttachmentsModal
        isOpen={!!attachmentsEntry}
        onClose={() => setAttachmentsEntry(null)}
        fuelEntryId={attachmentsEntry?.id ?? null}
        entryLabel={attachmentsEntry ? `${format(new Date(attachmentsEntry.refuelDate.slice(0, 10) + 'T12:00:00'), 'dd/MM')} · ${attachmentsEntry.vehicle?.plate ?? '-'}` : undefined}
      />
    </div>
  );
};
