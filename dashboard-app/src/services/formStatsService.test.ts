import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock do sharedApiClient antes de importar o serviço
vi.mock('./sharedApiClient', () => ({
  sharedApiClient: {
    get: vi.fn(),
  },
}));

import { formStatsService, FormStats } from './formStatsService';
import { sharedApiClient } from './sharedApiClient';

const mockGet = vi.mocked(sharedApiClient.get);

const EMPTY: FormStats = {
  total: 0, pending: 0, approved: 0, rejected: 0,
  unread: 0, todaySubmissions: 0, requiresApproval: false,
};

const MOCK_STATS: FormStats = {
  total: 10, pending: 2, approved: 7, rejected: 1,
  unread: 3, todaySubmissions: 1, requiresApproval: true,
};

describe('FormStatsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Limpar todo o cache entre testes para garantir isolamento
    formStatsService.clearAllCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── getFormStats ──────────────────────────────────────────────────────
  describe('getFormStats', () => {
    it('retorna os stats do formulário quando a API responde com sucesso', async () => {
      mockGet.mockResolvedValueOnce(MOCK_STATS);

      const result = await formStatsService.getFormStats('form-1');

      expect(mockGet).toHaveBeenCalledWith('/forms/form-1/stats');
      expect(result).toEqual(MOCK_STATS);
    });

    it('retorna EMPTY_STATS quando a API falha', async () => {
      mockGet.mockRejectedValueOnce(new Error('Network error'));

      const result = await formStatsService.getFormStats('form-1');

      expect(result).toEqual(EMPTY);
    });

    it('retorna EMPTY_STATS quando a API retorna null/undefined', async () => {
      mockGet.mockResolvedValueOnce(null);

      const result = await formStatsService.getFormStats('form-1');

      expect(result).toEqual(EMPTY);
    });
  });

  // ── getMultipleFormStats ──────────────────────────────────────────────
  describe('getMultipleFormStats', () => {
    it('retorna objeto vazio quando a lista de ids é vazia', async () => {
      const result = await formStatsService.getMultipleFormStats([]);

      expect(mockGet).not.toHaveBeenCalled();
      expect(result).toEqual({});
    });

    it('busca stats em lote e retorna mapeamento por id', async () => {
      const batchData = { 'form-1': MOCK_STATS, 'form-2': EMPTY };
      mockGet.mockResolvedValueOnce(batchData);

      const result = await formStatsService.getMultipleFormStats(['form-1', 'form-2']);

      expect(mockGet).toHaveBeenCalledWith(
        expect.stringContaining('/forms/stats/batch')
      );
      expect(result).toEqual(batchData);
    });

    it('usa cache na segunda chamada com os mesmos ids', async () => {
      const batchData = { 'form-1': MOCK_STATS };
      mockGet.mockResolvedValueOnce(batchData);

      // Primeira chamada — vai à API
      await formStatsService.getMultipleFormStats(['form-1']);
      // Segunda chamada — deve usar cache
      const second = await formStatsService.getMultipleFormStats(['form-1']);

      expect(mockGet).toHaveBeenCalledTimes(1);
      expect(second).toEqual(batchData);
    });

    it('retorna stats vazias por id quando a API falha', async () => {
      mockGet.mockRejectedValueOnce(new Error('Server error'));

      const result = await formStatsService.getMultipleFormStats(['form-1', 'form-2']);

      expect(result['form-1']).toEqual(EMPTY);
      expect(result['form-2']).toEqual(EMPTY);
    });

    it('ordena os ids antes de montar a query (cache key consistente)', async () => {
      const batchData = { 'form-1': MOCK_STATS, 'form-2': EMPTY };
      mockGet.mockResolvedValueOnce(batchData);

      // Chamada com ids fora de ordem
      await formStatsService.getMultipleFormStats(['form-2', 'form-1']);

      const callArg = mockGet.mock.calls[0][0] as string;
      // formIds devem estar em ordem alfabética na URL
      const idx1 = callArg.indexOf('form-1');
      const idx2 = callArg.indexOf('form-2');
      expect(idx1).toBeLessThan(idx2);
    });
  });

  // ── invalidateCache ───────────────────────────────────────────────────
  describe('invalidateCache', () => {
    it('força nova requisição após invalidação', async () => {
      mockGet
        .mockResolvedValueOnce({ 'form-1': MOCK_STATS })
        .mockResolvedValueOnce({ 'form-1': EMPTY });

      await formStatsService.getMultipleFormStats(['form-1']);
      formStatsService.invalidateCache(['form-1']);
      const second = await formStatsService.getMultipleFormStats(['form-1']);

      expect(mockGet).toHaveBeenCalledTimes(2);
      expect(second['form-1']).toEqual(EMPTY);
    });
  });
});
