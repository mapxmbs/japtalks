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

function PositionSlot({ position, tyre, onClick, x, y, width = 20, height = 38 }: PositionSlotProps) {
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
        rx={4}
        fill={color}
        stroke={hasData ? 'white' : '#d1d5db'}
        strokeWidth={hasData ? 2 : 1}
        style={{ filter: hasData ? 'drop-shadow(0 1px 3px rgba(0,0,0,0.2))' : 'none' }}
      />
      {/* Tread pattern lines */}
      {[...Array(4)].map((_, i) => (
        <line
          key={i}
          x1={x - width / 2 + 3}
          y1={y - height / 2 + 7 + i * 8}
          x2={x + width / 2 - 3}
          y2={y - height / 2 + 7 + i * 8}
          stroke={hasData ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.06)'}
          strokeWidth={1}
        />
      ))}
    </g>
  );
}

interface TyreDiagramProps {
  tyres: Tyre[];
  onPositionClick?: (position: TyrePosition, tyre?: Tyre) => void;
}

export function TyreDiagram({ tyres, onPositionClick }: TyreDiagramProps) {
  const tyreByPosition = new Map(tyres.filter((t) => t.position).map((t) => [t.position!, t]));

  const hasDualRear = tyres.some(
    (t) =>
      t.position === 'REAR_LEFT_OUTER' ||
      t.position === 'REAR_LEFT_INNER' ||
      t.position === 'REAR_RIGHT_OUTER' ||
      t.position === 'REAR_RIGHT_INNER'
  );

  // Layout constants
  const W = 180;
  const centerX = W / 2;
  const bodyLeft = 55;
  const bodyRight = 125;
  const bodyW = bodyRight - bodyLeft;

  // Y positions
  const cabineTop = 28;
  const cabineH = 65;
  const cabineBottom = cabineTop + cabineH;
  const cargoTop = cabineBottom;
  const cargoH = 95;
  const cargoBottom = cargoTop + cargoH;

  const frontAxleY = 52;
  const rearAxleY = 165;
  const spareY = cargoBottom + 30;

  // X positions for wheels
  const wheelLeftX = 30;
  const wheelRightX = 150;

  // Dual rear offsets
  const dualOuterLeftX = 18;
  const dualInnerLeftX = 42;
  const dualInnerRightX = 138;
  const dualOuterRightX = 162;

  const totalH = spareY + 30;

  const rearPositions: { pos: TyrePosition; x: number; y: number }[] = hasDualRear
    ? [
        { pos: 'REAR_LEFT_OUTER', x: dualOuterLeftX, y: rearAxleY },
        { pos: 'REAR_LEFT_INNER', x: dualInnerLeftX, y: rearAxleY },
        { pos: 'REAR_RIGHT_INNER', x: dualInnerRightX, y: rearAxleY },
        { pos: 'REAR_RIGHT_OUTER', x: dualOuterRightX, y: rearAxleY },
      ]
    : [
        { pos: 'REAR_LEFT', x: wheelLeftX, y: rearAxleY },
        { pos: 'REAR_RIGHT', x: wheelRightX, y: rearAxleY },
      ];

  const allPositions: { pos: TyrePosition; x: number; y: number }[] = [
    { pos: 'FRONT_LEFT', x: wheelLeftX, y: frontAxleY },
    { pos: 'FRONT_RIGHT', x: wheelRightX, y: frontAxleY },
    ...rearPositions,
    { pos: 'SPARE', x: centerX, y: spareY },
  ];

  // Axle endpoints
  const axleLeftEnd = hasDualRear ? dualOuterLeftX : wheelLeftX;
  const axleRightEnd = hasDualRear ? dualOuterRightX : wheelRightX;

  return (
    <div style={{ display: 'inline-block' }}>
      <svg width={W} height={totalH} viewBox={`0 0 ${W} ${totalH}`} style={{ display: 'block' }}>
        {/* ─── Front arrow indicator ─── */}
        <polygon points={`${centerX},10 ${centerX - 6},20 ${centerX + 6},20`} fill="#9ca3af" />

        {/* ─── Cabine (top-down view) ─── */}
        <rect
          x={bodyLeft}
          y={cabineTop}
          width={bodyW}
          height={cabineH}
          rx={16}
          fill="#e8eaed"
          stroke="#c4c7cc"
          strokeWidth={1.5}
        />
        {/* Windshield */}
        <rect
          x={bodyLeft + 6}
          y={cabineTop + 6}
          width={bodyW - 12}
          height={28}
          rx={8}
          fill="#cbd5e1"
          stroke="#94a3b8"
          strokeWidth={0.8}
        />
        {/* Dashboard line */}
        <line
          x1={bodyLeft + 10}
          y1={cabineTop + 42}
          x2={bodyRight - 10}
          y2={cabineTop + 42}
          stroke="#c4c7cc"
          strokeWidth={1}
        />

        {/* ─── Cargo body / chassis ─── */}
        <rect
          x={bodyLeft}
          y={cargoTop}
          width={bodyW}
          height={cargoH}
          rx={4}
          fill="#f1f3f5"
          stroke="#c4c7cc"
          strokeWidth={1.5}
        />
        {/* Cargo texture lines */}
        <line x1={bodyLeft + 8} y1={cargoTop + 20} x2={bodyRight - 8} y2={cargoTop + 20} stroke="#e2e5e9" strokeWidth={0.8} />
        <line x1={bodyLeft + 8} y1={cargoTop + 45} x2={bodyRight - 8} y2={cargoTop + 45} stroke="#e2e5e9" strokeWidth={0.8} />
        <line x1={bodyLeft + 8} y1={cargoTop + 70} x2={bodyRight - 8} y2={cargoTop + 70} stroke="#e2e5e9" strokeWidth={0.8} />

        {/* ─── Axles ─── */}
        {/* Front axle */}
        <line
          x1={wheelLeftX}
          y1={frontAxleY}
          x2={wheelRightX}
          y2={frontAxleY}
          stroke="#b0b5bd"
          strokeWidth={3}
          strokeLinecap="round"
        />
        {/* Rear axle */}
        <line
          x1={axleLeftEnd}
          y1={rearAxleY}
          x2={axleRightEnd}
          y2={rearAxleY}
          stroke="#b0b5bd"
          strokeWidth={3}
          strokeLinecap="round"
        />

        {/* ─── Spare dashed circle ─── */}
        <circle
          cx={centerX}
          cy={spareY}
          r={16}
          fill="none"
          stroke="#d1d5db"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <text
          x={centerX}
          y={spareY + 26}
          textAnchor="middle"
          fontSize="8"
          fill="#9ca3af"
          fontFamily="system-ui, sans-serif"
        >
          Estepe
        </text>

        {/* ─── Tyre slots ─── */}
        {allPositions.map(({ pos, x, y }) => (
          <PositionSlot
            key={pos}
            position={pos}
            tyre={tyreByPosition.get(pos)}
            onClick={onPositionClick}
            x={x}
            y={y}
            width={pos === 'SPARE' ? 18 : 20}
            height={pos === 'SPARE' ? 32 : 38}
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
