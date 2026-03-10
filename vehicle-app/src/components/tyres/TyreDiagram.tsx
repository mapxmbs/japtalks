import React from 'react';
import type { Tyre, TyrePosition, TyreStatus } from '@/types/vehicle';

const STATUS_COLOR: Record<TyreStatus, string> = {
  ACTIVE: '#16a34a',
  WORN: '#d97706',
  RETIRED: '#6b7280',
  STOCK: '#9ca3af',
};

const STATUS_LABEL: Record<TyreStatus, string> = {
  ACTIVE: 'Ativo',
  WORN: 'Desgastado',
  RETIRED: 'Aposentado',
  STOCK: 'Estoque',
};

interface PositionSlotProps {
  position: TyrePosition;
  tyre?: Tyre;
  onClick?: (position: TyrePosition, tyre?: Tyre) => void;
  x: number;
  y: number;
  width?: number;
  height?: number;
}

function PositionSlot({ position, tyre, onClick, x, y, width = 28, height = 44 }: PositionSlotProps) {
  const color = tyre ? STATUS_COLOR[tyre.status] : '#e5e7eb';
  const hasData = !!tyre;

  return (
    <g
      style={{ cursor: 'pointer' }}
      onClick={() => onClick?.(position, tyre)}
      role="button"
      aria-label={`Posição ${position}${tyre ? ` — ${tyre.brand} ${tyre.model}` : ' — vazia'}`}
    >
      <rect
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        rx={5}
        fill={color}
        stroke={hasData ? 'white' : '#d1d5db'}
        strokeWidth={hasData ? 2 : 1}
        style={{ filter: hasData ? 'drop-shadow(0 1px 3px rgba(0,0,0,0.2))' : 'none' }}
      />
      {hasData && (
        <text
          x={x}
          y={y + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="white"
          fontSize={7}
          fontWeight="bold"
          fontFamily="system-ui, sans-serif"
        >
          {tyre.brand.slice(0, 4).toUpperCase()}
        </text>
      )}
    </g>
  );
}

interface TyreDiagramProps {
  tyres: Tyre[];
  onPositionClick?: (position: TyrePosition, tyre?: Tyre) => void;
}

// Only renders 4-wheel positions (FRONT_LEFT, FRONT_RIGHT, REAR_LEFT, REAR_RIGHT, SPARE)
const POSITIONS: { pos: TyrePosition; x: number; y: number }[] = [
  { pos: 'FRONT_LEFT', x: 30, y: 40 },
  { pos: 'FRONT_RIGHT', x: 90, y: 40 },
  { pos: 'REAR_LEFT', x: 30, y: 110 },
  { pos: 'REAR_RIGHT', x: 90, y: 110 },
  { pos: 'SPARE', x: 60, y: 160 },
];

export function TyreDiagram({ tyres, onPositionClick }: TyreDiagramProps) {
  const tyreByPosition = new Map(tyres.filter((t) => t.position).map((t) => [t.position!, t]));

  return (
    <div style={{ display: 'inline-block' }}>
      <svg width="120" height="195" viewBox="0 0 120 195" style={{ display: 'block' }}>
        {/* Vehicle body */}
        <rect x={38} y={22} width={44} height={130} rx={10} fill="#f3f4f6" stroke="#d1d5db" strokeWidth={1.5} />
        <rect x={42} y={28} width={36} height={40} rx={4} fill="#e5e7eb" /> {/* front windshield */}
        <rect x={42} y={80} width={36} height={40} rx={4} fill="#e5e7eb" /> {/* rear windshield */}
        {/* Arrow indicating front */}
        <polygon points="60,10 55,18 65,18" fill="#9ca3af" />
        <text x="60" y="8" textAnchor="middle" fontSize="7" fill="#9ca3af" fontFamily="system-ui">F</text>

        {/* Spare label */}
        <text x="60" y="172" textAnchor="middle" fontSize="7" fill="#6b7280" fontFamily="system-ui">Estepe</text>

        {/* Tyre slots */}
        {POSITIONS.map(({ pos, x, y }) => (
          <PositionSlot
            key={pos}
            position={pos}
            tyre={tyreByPosition.get(pos)}
            onClick={onPositionClick}
            x={x}
            y={y}
          />
        ))}
      </svg>

      {/* Legend */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 6 }}>
        {(Object.entries(STATUS_COLOR) as [TyreStatus, string][])
          .filter(([s]) => s !== 'STOCK' && s !== 'RETIRED')
          .map(([status, color]) => (
            <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
              <span style={{ fontSize: 10, color: '#6b7280' }}>{STATUS_LABEL[status]}</span>
            </div>
          ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: '#e5e7eb', border: '1px solid #d1d5db' }} />
          <span style={{ fontSize: 10, color: '#6b7280' }}>Vazio</span>
        </div>
      </div>
    </div>
  );
}
