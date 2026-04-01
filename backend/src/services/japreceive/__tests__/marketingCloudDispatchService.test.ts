/**
 * Testes unitários do adapter Marketing Cloud (stub).
 */

import {
  MarketingCloudDispatchStub,
  getMarketingCloudDispatch,
  setMarketingCloudDispatch,
} from '../marketingCloudDispatchService';

describe('MarketingCloudDispatchStub', () => {
  const stub = new MarketingCloudDispatchStub();
  const payload = {
    tituloId: 't1',
    etapaCode: 'D+5',
    idempotencyKey: 't1|D+5|v1',
    canal: 'EMAIL' as const,
    destinatario: 'test@example.com',
  };

  it('sendEmail retorna success false quando não configurado', async () => {
    delete process.env['MARKETING_CLOUD_CLIENT_ID'];
    const r = await stub.sendEmail(payload);
    expect(r.success).toBe(false);
    expect(r.error).toBeDefined();
  });

  it('sendWhatsApp retorna success false quando não configurado', async () => {
    delete process.env['MARKETING_CLOUD_WHATSAPP_ENABLED'];
    const r = await stub.sendWhatsApp({ ...payload, canal: 'WHATSAPP', destinatario: '5511999999999' });
    expect(r.success).toBe(false);
    expect(r.error).toBeDefined();
  });
});

describe('getMarketingCloudDispatch', () => {
  afterEach(() => {
    setMarketingCloudDispatch(null as any);
  });

  it('retorna instância do stub quando webhook não configurado', () => {
    delete process.env['MARKETING_CLOUD_DISPATCH_WEBHOOK_URL'];
    delete process.env['MC_DISPATCH_WEBHOOK_URL'];
    setMarketingCloudDispatch(null as any);
    const svc = getMarketingCloudDispatch();
    expect(svc).toBeInstanceOf(MarketingCloudDispatchStub);
  });
});
