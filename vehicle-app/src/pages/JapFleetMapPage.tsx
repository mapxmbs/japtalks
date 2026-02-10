import React, { useState, useEffect } from 'react';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import { MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

interface LocationItem {
  id: string;
  vehicleId: string;
  lat: number;
  lng: number;
  recordedAt: string;
  vehicle?: { plate: string; brand: string; model: string };
}

export const JapFleetMapPage: React.FC = () => {
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const token = getToken();
        const res = await fetch(apiUrl.vehicleLocations.latest(), { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error('Erro ao carregar');
        const json = await res.json();
        setLocations(json.data ?? []);
      } catch (e: any) {
        toast.error(e?.message || 'Erro ao carregar localizações');
        setLocations([]);
      } finally {
        setLoading(false);
      }
    };
    fetchLatest();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-japhub-gray-dark mx-auto" />
          <p className="mt-4 text-japhub-gray-medium">Carregando localizações...</p>
        </div>
      </div>
    );
  }

  const hasLocations = locations.length > 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-japhub-black">Mapa da Frota</h1>
        <p className="text-japhub-gray-medium mt-1">Localização dos veículos (última posição conhecida)</p>
      </div>
      <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50 min-h-[400px] flex items-center justify-center">
        {hasLocations ? (
          <a
            href={`https://www.google.com/maps?q=${locations[0]?.lat},${locations[0]?.lng}&z=14`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-info-600 hover:underline"
          >
            Abrir no Google Maps (primeira localização)
          </a>
        ) : (
          <div className="text-center p-8">
            <MapPin className="h-12 w-12 text-japhub-gray-medium mx-auto mb-4" />
            <p className="text-japhub-gray-medium">Nenhuma localização registrada.</p>
            <p className="text-sm text-japhub-gray-medium mt-2">O app mobile JapFleet enviará as posições dos veículos quando disponível.</p>
          </div>
        )}
      </div>
      {hasLocations && (
        <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
          <h2 className="px-4 py-3 font-semibold text-japhub-black border-b border-neutral-200">Últimas posições</h2>
          <ul className="divide-y divide-neutral-100">
            {locations.slice(0, 20).map((loc) => (
              <li key={loc.id} className="px-4 py-3 flex items-center gap-3">
                <MapPin className="h-5 w-5 text-japhub-gray-medium flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-japhub-black">
                    {loc.vehicle?.plate ?? loc.vehicleId} · {loc.vehicle?.brand} {loc.vehicle?.model}
                  </p>
                  <p className="text-xs text-japhub-gray-medium">
                    {Number(loc.lat).toFixed(5)}, {Number(loc.lng).toFixed(5)} · {new Date(loc.recordedAt).toLocaleString('pt-BR')}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps?q=${loc.lat},${loc.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-info-600 hover:underline flex-shrink-0"
                >
                  Ver no mapa
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
