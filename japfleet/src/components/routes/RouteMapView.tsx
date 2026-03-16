import React, { useEffect, useRef, useState } from 'react';
import Map, { Marker, Popup, Source, Layer } from 'react-map-gl/mapbox';
import type { MapRef } from 'react-map-gl/mapbox';
import type { LineLayerSpecification } from 'mapbox-gl';
import type { Route, RouteStop, RouteVehiclePosition } from '@/types/vehicle';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string;

const BRAZIL_CENTER = { longitude: -53.0, latitude: -15.0 };

const stopStatusColor = (status: RouteStop['status']): string => {
  if (status === 'completed') return '#16a34a';
  if (status === 'skipped') return '#dc2626';
  return '#6b7280';
};

const LEG_COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

interface RouteMapViewProps {
  route: Route;
  vehiclePosition?: RouteVehiclePosition | null;
  onStopClick?: (stop: RouteStop) => void;
  height?: string;
  geometry?: [number, number][];
  legGeometries?: [number, number][][];
  origin?: { lat: number; lng: number; address?: string };
}

export function RouteMapView({ route, vehiclePosition, onStopClick, height = '380px', geometry, legGeometries, origin }: RouteMapViewProps) {
  const mapRef = useRef<MapRef>(null);
  const fittedRef = useRef(false);
  const [selectedStop, setSelectedStop] = useState<RouteStop | null>(null);
  const [showOriginPopup, setShowOriginPopup] = useState(false);
  const [showVehiclePopup, setShowVehiclePopup] = useState(false);

  const stopsWithCoords = route.stops.filter(
    (s) => s.lat !== null && s.lat !== undefined && s.lng !== null && s.lng !== undefined
  );

  const fullGoogleMapsUrl = stopsWithCoords.length > 0
    ? `https://www.google.com/maps/dir/${stopsWithCoords.map(s => `${s.lat},${s.lng}`).join('/')}`
    : null;

  // Collect all positions for fitBounds (in [lng, lat] for Mapbox)
  const allPositions: [number, number][] = [];
  if (origin) {
    allPositions.push([origin.lng, origin.lat]);
  }
  for (const s of stopsWithCoords) {
    allPositions.push([s.lng as number, s.lat as number]);
  }
  if (vehiclePosition) {
    allPositions.push([vehiclePosition.lng, vehiclePosition.lat]);
  }

  const hasCoords = stopsWithCoords.length > 0;

  // FitBounds on first render
  useEffect(() => {
    if (allPositions.length > 0 && !fittedRef.current && mapRef.current) {
      fittedRef.current = true;
      if (allPositions.length === 1) {
        mapRef.current.flyTo({
          center: allPositions[0],
          zoom: 13,
          duration: 500,
        });
      } else {
        const lngs = allPositions.map((p) => p[0]);
        const lats = allPositions.map((p) => p[1]);
        mapRef.current.fitBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding: 40, duration: 500 }
        );
      }
    }
  }, [allPositions]);

  // Build GeoJSON for polylines
  const renderPolylines = () => {
    // Multi-leg routes with distinct colors
    if (legGeometries && legGeometries.length > 1) {
      return legGeometries.map((leg, i) => {
        if (leg.length <= 1) return null;
        const geojsonData: GeoJSON.Feature = {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: leg.map(([lat, lng]) => [lng, lat]), // Swap lat,lng to lng,lat
          },
        };
        const layerStyle: Omit<LineLayerSpecification, 'source'> = {
          id: `route-leg-layer-${i}`,
          type: 'line',
          paint: {
            'line-color': LEG_COLORS[i % LEG_COLORS.length],
            'line-width': 4,
            'line-opacity': 0.9,
          },
        };
        return (
          <Source key={`leg-${i}`} id={`route-leg-${i}`} type="geojson" data={geojsonData}>
            <Layer {...layerStyle} />
          </Source>
        );
      });
    }

    // Single geometry (solid line)
    if (hasCoords && allPositions.length > 1 && geometry && geometry.length > 1) {
      const geojsonData: GeoJSON.Feature = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: geometry.map(([lat, lng]) => [lng, lat]),
        },
      };
      const layerStyle: Omit<LineLayerSpecification, 'source'> = {
        id: 'route-single-layer',
        type: 'line',
        paint: {
          'line-color': '#3b82f6',
          'line-width': 4,
          'line-opacity': 0.85,
        },
      };
      return (
        <Source id="route-single" type="geojson" data={geojsonData}>
          <Layer {...layerStyle} />
        </Source>
      );
    }

    // Dashed fallback (straight lines between stops)
    if (hasCoords && stopsWithCoords.length > 1) {
      const coords = stopsWithCoords.map((s) => [s.lng as number, s.lat as number]);
      const geojsonData: GeoJSON.Feature = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      };
      const layerStyle: Omit<LineLayerSpecification, 'source'> = {
        id: 'route-fallback-layer',
        type: 'line',
        paint: {
          'line-color': '#3b82f6',
          'line-width': 3,
          'line-opacity': 0.8,
          'line-dasharray': [8, 6],
        },
      };
      return (
        <Source id="route-fallback" type="geojson" data={geojsonData}>
          <Layer {...layerStyle} />
        </Source>
      );
    }

    return null;
  };

  const initialCenter = hasCoords
    ? { longitude: stopsWithCoords[0].lng as number, latitude: stopsWithCoords[0].lat as number }
    : BRAZIL_CENTER;

  return (
    <div style={{ height, width: '100%', borderRadius: 8, overflow: 'hidden' }}>
      <Map
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        initialViewState={{
          longitude: initialCenter.longitude,
          latitude: initialCenter.latitude,
          zoom: hasCoords ? 12 : 5,
        }}
        style={{ height: '100%', width: '100%' }}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        scrollZoom={false}
        onClick={() => {
          setSelectedStop(null);
          setShowOriginPopup(false);
          setShowVehiclePopup(false);
        }}
      >
        {renderPolylines()}

        {/* Stop markers */}
        {stopsWithCoords.map((stop) => {
          const color = stopStatusColor(stop.status);
          return (
            <Marker
              key={stop.id}
              longitude={stop.lng as number}
              latitude={stop.lat as number}
              anchor="center"
            >
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedStop(stop);
                  if (onStopClick) onStopClick(stop);
                }}
                style={{
                  width: 28,
                  height: 28,
                  background: color,
                  border: '2px solid white',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
                  color: 'white',
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: 'sans-serif',
                  cursor: 'pointer',
                }}
              >
                {stop.sequence}
              </div>
            </Marker>
          );
        })}

        {/* Stop popup */}
        {selectedStop && selectedStop.lat != null && selectedStop.lng != null && (
          <Popup
            longitude={selectedStop.lng as number}
            latitude={selectedStop.lat as number}
            anchor="bottom"
            offset={16}
            closeButton={true}
            closeOnClick={false}
            onClose={() => setSelectedStop(null)}
          >
            <div style={{ minWidth: 160 }}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                {selectedStop.sequence}. {selectedStop.clientName}
              </div>
              <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>{selectedStop.address}</div>
              {selectedStop.wazeUrl && (
                <a
                  href={selectedStop.wazeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    padding: '4px 10px',
                    background: '#06c167',
                    color: 'white',
                    borderRadius: 4,
                    fontSize: 12,
                    textDecoration: 'none',
                    marginRight: 4,
                  }}
                >
                  Waze
                </a>
              )}
              {fullGoogleMapsUrl && (
                <a
                  href={fullGoogleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    padding: '4px 10px',
                    background: '#4285f4',
                    color: 'white',
                    borderRadius: 4,
                    fontSize: 12,
                    textDecoration: 'none',
                  }}
                >
                  Maps
                </a>
              )}
            </div>
          </Popup>
        )}

        {/* Origin marker */}
        {origin && (
          <Marker
            longitude={origin.lng}
            latitude={origin.lat}
            anchor="center"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setShowOriginPopup(true);
              }}
              style={{
                width: 28,
                height: 28,
                background: '#16a34a',
                border: '2px solid white',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
                color: 'white',
                fontSize: 10,
                fontWeight: 700,
                fontFamily: 'sans-serif',
                cursor: 'pointer',
              }}
            >
              P
            </div>
          </Marker>
        )}

        {/* Origin popup */}
        {origin && showOriginPopup && (
          <Popup
            longitude={origin.lng}
            latitude={origin.lat}
            anchor="bottom"
            offset={16}
            closeButton={true}
            closeOnClick={false}
            onClose={() => setShowOriginPopup(false)}
          >
            <div style={{ fontSize: 12 }}>
              <div style={{ fontWeight: 600 }}>Ponto de partida</div>
              {origin.address && (
                <div style={{ color: '#6b7280', marginTop: 2 }}>{origin.address}</div>
              )}
            </div>
          </Popup>
        )}

        {/* Vehicle position marker */}
        {vehiclePosition && (
          <Marker
            longitude={vehiclePosition.lng}
            latitude={vehiclePosition.lat}
            anchor="center"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setShowVehiclePopup(true);
              }}
              style={{
                width: 32,
                height: 32,
                background: '#1d4ed8',
                border: '2px solid white',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
                cursor: 'pointer',
              }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13" />
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
              </svg>
            </div>
          </Marker>
        )}

        {/* Vehicle popup */}
        {vehiclePosition && showVehiclePopup && (
          <Popup
            longitude={vehiclePosition.lng}
            latitude={vehiclePosition.lat}
            anchor="bottom"
            offset={18}
            closeButton={true}
            closeOnClick={false}
            onClose={() => setShowVehiclePopup(false)}
          >
            <div style={{ fontSize: 12 }}>
              <div style={{ fontWeight: 600 }}>Veículo em rota</div>
              <div style={{ color: '#6b7280' }}>
                {new Date(vehiclePosition.timestamp).toLocaleTimeString('pt-BR')}
              </div>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}
