import React from 'react';
import { Globe } from 'lucide-react';
import { mockFleetVehicles } from '../../data/resumoMockData';

const colorMap = {
  green: 'bg-green-500',
  blue: 'bg-blue-500',
  yellow: 'bg-yellow-500',
} as const;

export const FleetMapPreview: React.FC = () => {
  return (
    <div className="bg-white rounded-xl shadow-card border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-gray-500" />
          <h3 className="font-semibold text-gray-900">Visão Geral da Frota</h3>
        </div>
        <button className="text-sm text-gray-700 font-medium hover:underline">
          Expandir Mapa
        </button>
      </div>

      {/* Map placeholder */}
      <div className="h-64 w-full bg-gradient-to-br from-gray-200 via-gray-300 to-gray-200 relative overflow-hidden group">
        {/* Simulated map texture */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-8 left-12 w-32 h-px bg-gray-400" />
          <div className="absolute top-16 left-8 w-48 h-px bg-gray-400" />
          <div className="absolute top-24 left-20 w-40 h-px bg-gray-400" />
          <div className="absolute top-12 left-24 w-px h-32 bg-gray-400" />
          <div className="absolute top-8 left-40 w-px h-40 bg-gray-400" />
          <div className="absolute top-20 right-20 w-36 h-px bg-gray-400" />
          <div className="absolute top-10 right-32 w-px h-36 bg-gray-400" />
        </div>

        {/* Vehicle markers */}
        {mockFleetVehicles.map((vehicle) => (
          <div
            key={vehicle.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 group/pin"
            style={{ top: vehicle.top, left: vehicle.left }}
          >
            <div className="relative flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
              {vehicle.animate && (
                <div
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full ${colorMap[vehicle.color]} opacity-75`}
                />
              )}
              <span
                className={`relative inline-flex rounded-full h-4 w-4 ${colorMap[vehicle.color]} border-2 border-white shadow-md`}
              />
              {/* Tooltip */}
              <div className="absolute bottom-6 bg-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap opacity-0 group-hover/pin:opacity-100 transition-opacity pointer-events-none text-gray-700 font-medium">
                {vehicle.label}
              </div>
            </div>
          </div>
        ))}

        {/* Map label */}
        <div className="absolute bottom-3 left-3 bg-white/80 backdrop-blur-sm rounded px-2 py-1 text-xs text-gray-500">
          {mockFleetVehicles.length} veículos rastreados
        </div>
      </div>
    </div>
  );
};
