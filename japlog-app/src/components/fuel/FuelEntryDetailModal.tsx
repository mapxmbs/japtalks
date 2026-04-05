import React from 'react';
import { X, Truck, Fuel, MapPin, UserCircle, FileText } from 'lucide-react';
import { format } from 'date-fns';
import type { FuelEntry } from '@/types/vehicle';

interface Props {
  entry: FuelEntry;
  onClose: () => void;
}

const fmtNum = (v: number | undefined | null, decimals = 2) =>
  v != null ? Number(v).toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : null;

const fmtCurrency = (v: number | undefined | null) =>
  v != null ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : null;

const maskCard = (v: string | undefined | null) =>
  v ? `****${v.slice(-4)}` : null;

const maskCpf = (v: string | undefined | null) =>
  v ? v.replace(/^.{3}\.?.{3}\.?/, '***.***.') : null;

function Section({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="py-3">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-gray-400" />
        <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{title}</h4>
      </div>
      <div className="space-y-1.5 pl-6">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (value == null || value === '' || value === '-') return null;
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{value}</span>
    </div>
  );
}

export const FuelEntryDetailModal: React.FC<Props> = ({ entry, onClose }) => {
  const stationName = entry.gasStationName || entry.stationName || null;
  const isVeloe = entry.source === 'veloe';
  const hasDriver = entry.driverName && !entry.driverName.toLowerCase().includes('sem motorista');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-xl">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Detalhes do Abastecimento</h3>
            <p className="text-sm text-gray-500">
              {format(new Date(entry.refuelDate), 'dd/MM/yyyy HH:mm')}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="px-5 divide-y divide-gray-100">
          {/* Veículo */}
          <Section icon={Truck} title="Veículo">
            <Row
              label="Modelo"
              value={entry.vehicle ? `${entry.vehicle.brand} ${entry.vehicle.model}` : null}
            />
            <Row label="Placa" value={entry.vehicle?.plate} />
          </Section>

          {/* Abastecimento */}
          <Section icon={Fuel} title="Abastecimento">
            <Row label="Litros" value={fmtNum(entry.liters, 2) ? `${fmtNum(entry.liters, 2)} L` : null} />
            <Row label="Valor" value={fmtCurrency(entry.amount)} />
            <Row label="Preço/L" value={fmtCurrency(entry.pricePerLiter)} />
            <Row label="Combustível" value={entry.fuelType || null} />
          </Section>

          {/* Quilometragem */}
          {(entry.odometerKm || entry.kmTraveled || entry.effectiveAverage || entry.costPerKm) && (
            <Section icon={Truck} title="Quilometragem">
              <Row label="Odômetro" value={fmtNum(entry.odometerKm, 0) ? `${fmtNum(entry.odometerKm, 0)} km` : null} />
              <Row
                label="Percorrido"
                value={entry.kmTraveled != null && Number(entry.kmTraveled) > 0
                  ? `+${fmtNum(entry.kmTraveled, 0)} km`
                  : null}
              />
              <Row
                label="Consumo real"
                value={entry.effectiveAverage != null && Number(entry.effectiveAverage) > 0
                  ? `${fmtNum(entry.effectiveAverage)} km/L`
                  : null}
              />
              <Row
                label="Consumo padrão"
                value={entry.standardAverage != null && Number(entry.standardAverage) > 0
                  ? `${fmtNum(entry.standardAverage)} km/L`
                  : null}
              />
              <Row
                label="Desvio"
                value={entry.consumptionDeviation != null
                  ? `${Number(entry.consumptionDeviation) > 0 ? '+' : ''}${fmtNum(entry.consumptionDeviation)}%`
                  : null}
              />
              <Row label="Custo/km" value={fmtCurrency(entry.costPerKm)} />
            </Section>
          )}

          {/* Posto */}
          {(stationName || entry.gasStationAddress) && (
            <Section icon={MapPin} title="Posto">
              <Row label="Nome" value={stationName} />
              <Row label="Endereço" value={entry.gasStationAddress || null} />
            </Section>
          )}

          {/* Motorista */}
          {(hasDriver || entry.driverDocument || entry.veloeCardId) && (
            <Section icon={UserCircle} title="Motorista">
              <Row label="Nome" value={hasDriver ? entry.driverName : null} />
              <Row label="CPF" value={maskCpf(entry.driverDocument)} />
              <Row label="Cartão Veloe" value={maskCard(entry.veloeCardId)} />
            </Section>
          )}

          {/* Registro */}
          <Section icon={FileText} title="Registro">
            <Row label="Fonte" value={isVeloe ? 'Veloe' : 'Manual'} />
            <Row
              label="Status"
              value={entry.veloeStatus ? (
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                  entry.veloeStatus === 'NEGADA'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-green-100 text-green-700'
                }`}>
                  {entry.veloeStatus === 'NEGADA' ? 'Negada' : 'Aprovada'}
                </span>
              ) : null}
            />
            <Row
              label="Cadastrado por"
              value={entry.createdByUser?.name || (isVeloe ? 'Integração Veloe' : null)}
            />
            <Row
              label="Cadastrado em"
              value={entry.createdAt ? format(new Date(entry.createdAt), 'dd/MM/yyyy HH:mm') : null}
            />
          </Section>
        </div>

        <div className="px-5 py-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
