import { normalizeVeloeBalance } from '../veloeIntegration';
import { describe, expect, it } from '@jest/globals';

describe('normalizeVeloeBalance', () => {
  it('normaliza saldo no formato brasileiro para decimal', () => {
    expect(normalizeVeloeBalance('2.029,51')).toBe('2029.51');
  });

  it('mantém valores numéricos como string', () => {
    expect(normalizeVeloeBalance(100)).toBe('100');
  });
});
