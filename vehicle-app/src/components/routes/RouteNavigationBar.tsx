import React, { useState } from 'react';
import { Map, Zap, MapPin, Share2, Copy, Check, Loader2, Navigation } from 'lucide-react';
import type { Route } from '@/types/vehicle';
import { routesApi } from '@/services/vehicleApi';

interface RouteNavigationBarProps {
  route: Route;
  onRouteUpdate: (updated: Route) => void;
  canManage?: boolean;
}

export function RouteNavigationBar({ route, onRouteUpdate, canManage = false }: RouteNavigationBarProps) {
  const [optimizing, setOptimizing] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stopsWithCoords = route.stops.filter((s) => s.lat != null && s.lng != null);
  const stopsMissingCoords = route.stops.filter((s) => s.lat == null || s.lng == null);

  const handleOptimize = async () => {
    setOptimizing(true);
    setError(null);
    try {
      const updated = await routesApi.optimizeRoute(route.id);
      onRouteUpdate(updated);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao otimizar');
    } finally {
      setOptimizing(false);
    }
  };

  const handleGeocode = async () => {
    setGeocoding(true);
    setError(null);
    try {
      const result = await routesApi.geocodeStops(route.id);
      const updated = await routesApi.get(route.id);
      onRouteUpdate(updated);
      if (result.failed > 0) {
        setError(`${result.geocoded} paradas geocodificadas, ${result.failed} não encontradas`);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao geocodificar');
    } finally {
      setGeocoding(false);
    }
  };

  const handleShare = async () => {
    setSharing(true);
    setError(null);
    try {
      const data = await routesApi.shareRoute(route.id);
      setShareUrl(data.shareUrl);
      setWhatsappUrl(data.whatsappUrl);
      onRouteUpdate({ ...route, shareToken: data.shareToken, shareExpiresAt: data.expiresAt });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao compartilhar');
    } finally {
      setSharing(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayShareUrl = shareUrl ?? (route.shareToken ? `${window.location.origin}/rotas/publica/${route.shareToken}` : null);
  const displayWhatsappUrl = whatsappUrl;

  const hasNavigation = route.navigationUrl ?? (stopsWithCoords.length >= 1);

  return (
    <div style={{ padding: '12px 0', borderTop: '1px solid #e5e7eb' }}>
      {/* Summary badge */}
      {route.totalDistanceKm != null && route.totalDurationMin != null && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          background: '#eff6ff', border: '1px solid #bfdbfe',
          borderRadius: 20, padding: '3px 12px', marginBottom: 10, fontSize: 13,
        }}>
          <Navigation size={13} color="#3b82f6" />
          <span style={{ color: '#1d4ed8', fontWeight: 500 }}>
            {Number(route.totalDistanceKm).toFixed(1)} km · {route.totalDurationMin} min
          </span>
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {/* Open in Google Maps */}
        {hasNavigation && (
          <a
            href={route.navigationUrl ?? `https://www.google.com/maps/dir/${stopsWithCoords.map((s) => `${s.lat},${s.lng}`).join('/')}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', background: '#4285f4', color: 'white',
              borderRadius: 6, fontSize: 13, fontWeight: 500, textDecoration: 'none',
            }}
          >
            <Map size={14} />
            Abrir no Google Maps
          </a>
        )}

        {/* Optimize */}
        {canManage && stopsWithCoords.length >= 2 && (
          <button
            onClick={handleOptimize}
            disabled={optimizing}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', background: '#7c3aed', color: 'white',
              border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 500,
              cursor: optimizing ? 'not-allowed' : 'pointer', opacity: optimizing ? 0.7 : 1,
            }}
          >
            {optimizing ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Zap size={14} />}
            Otimizar ordem
          </button>
        )}

        {/* Geocode missing stops */}
        {canManage && stopsMissingCoords.length > 0 && (
          <button
            onClick={handleGeocode}
            disabled={geocoding}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', background: '#ea580c', color: 'white',
              border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 500,
              cursor: geocoding ? 'not-allowed' : 'pointer', opacity: geocoding ? 0.7 : 1,
            }}
          >
            {geocoding ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <MapPin size={14} />}
            Geocodificar ({stopsMissingCoords.length})
          </button>
        )}

        {/* Share */}
        {canManage && (
          <button
            onClick={handleShare}
            disabled={sharing}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', background: '#059669', color: 'white',
              border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 500,
              cursor: sharing ? 'not-allowed' : 'pointer', opacity: sharing ? 0.7 : 1,
            }}
          >
            {sharing ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Share2 size={14} />}
            Compartilhar
          </button>
        )}
      </div>

      {/* Share result */}
      {displayShareUrl && (
        <div style={{
          marginTop: 10, padding: '10px 12px',
          background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8,
        }}>
          <div style={{ fontSize: 12, color: '#15803d', fontWeight: 600, marginBottom: 6 }}>
            Link gerado para o motorista:
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              readOnly
              value={displayShareUrl}
              style={{
                flex: 1, fontSize: 11, padding: '4px 8px',
                border: '1px solid #d1fae5', borderRadius: 4,
                background: 'white', color: '#374151',
              }}
            />
            <button
              onClick={handleCopy}
              title="Copiar link"
              style={{
                padding: '4px 8px', border: '1px solid #d1fae5',
                borderRadius: 4, background: 'white', cursor: 'pointer',
                display: 'flex', alignItems: 'center',
              }}
            >
              {copied ? <Check size={14} color="#16a34a" /> : <Copy size={14} color="#6b7280" />}
            </button>
            {displayWhatsappUrl && (
              <a
                href={displayWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '4px 10px', background: '#25d366', color: 'white',
                  borderRadius: 4, fontSize: 12, fontWeight: 600, textDecoration: 'none',
                }}
              >
                WhatsApp
              </a>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          marginTop: 8, padding: '6px 10px',
          background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6,
          fontSize: 12, color: '#dc2626',
        }}>
          {error}
        </div>
      )}
    </div>
  );
}
