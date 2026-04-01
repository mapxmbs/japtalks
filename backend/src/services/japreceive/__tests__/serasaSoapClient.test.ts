import { SerasaSoapClient } from '../serasaSoapClient';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

describe('SerasaSoapClient', () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    process.env['SERASA_SPC_USERNAME'] = 'user-test';
    process.env['SERASA_SPC_PASSWORD'] = 'pass-test';
    process.env['SERASA_SPC_INCLUSAO_URL'] = 'https://serasa.example/inclusao';
    process.env['SERASA_SPC_CONSULTA_URL'] = 'https://serasa.example/consulta';
  });

  afterEach(() => {
    process.env = { ...prevEnv };
    jest.clearAllMocks();
  });

  it('monta envelope com Basic Auth e header SOAP vazio ao incluirSpc', async () => {
    const post = jest
      .fn<(url: string, data: string, config?: { headers?: Record<string, string> }) => Promise<{ data: string }>>()
      .mockResolvedValue({
      data: '<Envelope><Body><incluirSpcResponse><sucesso>OK</sucesso></incluirSpcResponse></Body></Envelope>',
    });
    const client = new SerasaSoapClient({ post } as any);

    const result = await client.incluirSpc({
      tipoPessoa: 'J',
      numeroContrato: 'C-1',
      dataVencimento: new Date().toISOString(),
      dadosPessoaJuridica: { cnpj: { numero: '11111111000199' }, razaoSocial: 'ACME' },
      valorDebito: 100,
    });

    expect(result.sucesso).toBe('OK');
    expect(post).toHaveBeenCalledTimes(1);
    const envelope = String(post.mock.calls[0]?.[1] ?? '');
    const headers = post.mock.calls[0]?.[2]?.headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Basic ' + Buffer.from('user-test:pass-test').toString('base64'));
    expect(envelope).toContain('<soapenv:Header/>');
    expect(envelope).toContain('<web:incluirSpc>');
    expect(envelope).not.toContain('<wsse:Security');
  });

  it('consultar usa <web:filtro> como elemento raiz (nao <web:consultar>)', async () => {
    const post = jest
      .fn<(url: string, data: string, config?: { headers?: Record<string, string> }) => Promise<{ data: string }>>()
      .mockResolvedValue({
        data:
          '<Envelope><Body><ns2:resultado restricao="false" data="2026-03-26T10:00:00-03:00"><protocolo numero="123" digito="4"/><operador codigo="99" nome="OP"/></ns2:resultado></Body></Envelope>',
      });
    const client = new SerasaSoapClient({ post } as any);

    await client.consultar({
      codigoProduto: '305',
      tipoConsumidor: 'F',
      documentoConsumidor: '88888888888',
    });

    const envelope = String(post.mock.calls[0]?.[1] ?? '');
    expect(envelope).toContain('<web:filtro>');
    expect(envelope).toContain('</web:filtro>');
    expect(envelope).not.toContain('<web:consultar>');
    expect(envelope).toContain('<codigo-produto>305</codigo-produto>');
  });

  it('parseia lista de naturezas', async () => {
    const post = jest
      .fn<(url: string, data: string, config?: { headers?: Record<string, string> }) => Promise<{ data: string }>>()
      .mockResolvedValue({
      data:
        '<Envelope><Body><listarNaturezaInclusaoResponse><naturezaInclusao><id>1</id><nome>N1</nome></naturezaInclusao><naturezaInclusao><id>2</id><nome>N2</nome></naturezaInclusao></listarNaturezaInclusaoResponse></Body></Envelope>',
    });
    const client = new SerasaSoapClient({ post } as any);

    const list = await client.listarNaturezaInclusao();

    expect(list).toHaveLength(2);
    expect(list[0]).toEqual({ id: 1, nome: 'N1' });
    expect(list[1]).toEqual({ id: 2, nome: 'N2' });
  });

  it('parseia consultarResponse com resultado aninhado', async () => {
    const post = jest
      .fn<(url: string, data: string, config?: { headers?: Record<string, string> }) => Promise<{ data: string }>>()
      .mockResolvedValue({
        data:
          '<Envelope><Body><consultarResponse><resultado restricao="true" data="2026-03-26T10:00:00-03:00"><protocolo numero="123" digito="4"/><operador codigo="99" nome="OPERADOR TESTE"/></resultado></consultarResponse></Body></Envelope>',
      });
    const client = new SerasaSoapClient({ post } as any);

    const result = await client.consultar({
      codigoProduto: '305',
      tipoConsumidor: 'F',
      documentoConsumidor: '88888888888',
    });

    expect(result.restricao).toBe(true);
    expect(result.protocolo?.numero).toBe('123');
    expect(result.protocolo?.digito).toBe('4');
    expect(result.operador?.codigo).toBe('99');
  });
});
