import { SerasaService } from '../serasaService';
import { describe, expect, it, jest } from '@jest/globals';

describe('SerasaService', () => {
  it('delegates consultarSpc para client SOAP', async () => {
    const soapMock = {
      consultar: jest.fn<() => Promise<any>>().mockResolvedValue({
        restricao: false,
        data: '2026-01-01T10:00:00.000-03:00',
        protocolo: { numero: '123', digito: '1' },
        raw: {},
      }),
      buscaFoneticaPF: jest.fn(),
      buscaFoneticaPJ: jest.fn(),
      listarNaturezaInclusao: jest.fn(),
      listarMotivoExclusao: jest.fn(),
      listarTipoDevedor: jest.fn(),
      incluirSpc: jest.fn(),
      excluirSpc: jest.fn(),
    };
    const service = new SerasaService(soapMock as any);

    const result = await service.consultarSpc({
      codigoProduto: '305',
      tipoConsumidor: 'F',
      documentoConsumidor: '11111111111',
    });

    expect(soapMock.consultar).toHaveBeenCalledTimes(1);
    expect(result.protocolo?.numero).toBe('123');
  });

  it('cacheia listagens auxiliares', async () => {
    const soapMock = {
      consultar: jest.fn(),
      buscaFoneticaPF: jest.fn(),
      buscaFoneticaPJ: jest.fn(),
      listarNaturezaInclusao: jest.fn<() => Promise<any>>().mockResolvedValue([{ id: 10, nome: 'Natureza X' }]),
      listarMotivoExclusao: jest.fn<() => Promise<any>>().mockResolvedValue([{ id: 20, descricaoMotivo: 'Pagamento' }]),
      listarTipoDevedor: jest.fn<() => Promise<any>>().mockResolvedValue([{ value: '1', description: 'Consumidor Final' }]),
      incluirSpc: jest.fn(),
      excluirSpc: jest.fn(),
    };
    const service = new SerasaService(soapMock as any);

    const first = await service.listarNaturezasInclusao();
    const second = await service.listarNaturezasInclusao();

    expect(first).toEqual(second);
    expect(soapMock.listarNaturezaInclusao).toHaveBeenCalledTimes(1);
  });
});
