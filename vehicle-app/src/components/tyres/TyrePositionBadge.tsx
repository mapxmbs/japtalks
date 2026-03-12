import React from 'react';
import type { TyrePosition } from '@/types/vehicle';

const POSITION_LABELS: Record<TyrePosition, string> = {
  FRONT_LEFT: 'Diant. Esq',
  FRONT_RIGHT: 'Diant. Dir',
  REAR_LEFT: 'Tras. Esq',
  REAR_RIGHT: 'Tras. Dir',
  REAR_LEFT_OUTER: 'Tras. Esq Ext',
  REAR_LEFT_INNER: 'Tras. Esq Int',
  REAR_RIGHT_OUTER: 'Tras. Dir Ext',
  REAR_RIGHT_INNER: 'Tras. Dir Int',
  SPARE: 'Estepe',
  STOCK: 'Estoque',
};

const POSITION_SHORT: Record<TyrePosition, string> = {
  FRONT_LEFT: 'DE',
  FRONT_RIGHT: 'DD',
  REAR_LEFT: 'TE',
  REAR_RIGHT: 'TD',
  REAR_LEFT_OUTER: 'TEE',
  REAR_LEFT_INNER: 'TEI',
  REAR_RIGHT_OUTER: 'TDE',
  REAR_RIGHT_INNER: 'TDI',
  SPARE: 'EST',
  STOCK: 'STK',
};

interface TyrePositionBadgeProps {
  position: TyrePosition;
  short?: boolean;
}

export function TyrePositionBadge({ position, short = false }: TyrePositionBadgeProps) {
  const label = short ? POSITION_SHORT[position] : POSITION_LABELS[position];
  return (
    <span style={{
      display: 'inline-block',
      padding: short ? '1px 5px' : '2px 8px',
      background: '#f3f4f6',
      border: '1px solid #d1d5db',
      borderRadius: 4,
      fontSize: short ? 10 : 12,
      fontWeight: 600,
      color: '#374151',
      fontFamily: 'monospace',
    }}>
      {label}
    </span>
  );
}

/** Posições básicas (4 rodas + estepe) — sem rodagem dupla */
const BASIC_POSITIONS: TyrePosition[] = [
  'FRONT_LEFT', 'FRONT_RIGHT', 'REAR_LEFT', 'REAR_RIGHT', 'SPARE',
];

/** Posições para rodagem dupla (2 dianteiras + 4 traseiras + estepe) */
const DUAL_REAR_POSITIONS: TyrePosition[] = [
  'FRONT_LEFT', 'FRONT_RIGHT',
  'REAR_LEFT_OUTER', 'REAR_LEFT_INNER', 'REAR_RIGHT_INNER', 'REAR_RIGHT_OUTER',
  'SPARE',
];

/** Todas as posições instaláveis (sem STOCK) */
const ALL_INSTALLABLE_POSITIONS: TyrePosition[] = [
  'FRONT_LEFT', 'FRONT_RIGHT',
  'REAR_LEFT', 'REAR_RIGHT',
  'REAR_LEFT_OUTER', 'REAR_LEFT_INNER', 'REAR_RIGHT_INNER', 'REAR_RIGHT_OUTER',
  'SPARE',
];

/** Detecta se um veículo usa rodagem dupla com base nos pneus instalados */
function isDualRearVehicle(tyres: Array<{ vehicleId?: string | null; position?: TyrePosition | null }>, vehicleId: string | null | undefined): boolean {
  if (!vehicleId) return false;
  return tyres.some(
    (t) => t.vehicleId === vehicleId && (
      t.position === 'REAR_LEFT_OUTER' || t.position === 'REAR_LEFT_INNER' ||
      t.position === 'REAR_RIGHT_OUTER' || t.position === 'REAR_RIGHT_INNER'
    )
  );
}

export { POSITION_LABELS, POSITION_SHORT, BASIC_POSITIONS, DUAL_REAR_POSITIONS, ALL_INSTALLABLE_POSITIONS, isDualRearVehicle };
