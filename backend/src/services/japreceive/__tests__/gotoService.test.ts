/**
 * Testes unitários do adapter GoTo (stub e adapter com fallback).
 */

import {
  GoToServiceStub,
  GoToConnectAdapter,
  setGoToService,
  getGoToService,
  resetGoToLineMapCache,
} from '../gotoService';

describe('GoToServiceStub', () => {
  const stub = new GoToServiceStub();

  it('initiateCall retorna success false quando não configurado', async () => {
    const r = await stub.initiateCall({
      userId: 'u1',
      tituloId: 't1',
      telefoneDestino: '11999999999',
    });
    expect(r.success).toBe(false);
    expect(r.error).toBeDefined();
  });

  it('sendMessage retorna success false', async () => {
    const r = await stub.sendMessage({
      userId: 'u1',
      tituloId: 't1',
      canal: 'WHATSAPP',
      destinatario: '11999999999',
    });
    expect(r.success).toBe(false);
    expect(r.error).toBeDefined();
  });
});

describe('GoToConnectAdapter', () => {
  const payloadCall = {
    userId: 'u1',
    tituloId: 't1',
    telefoneDestino: '11999999999',
  };
  const payloadMsg = {
    userId: 'u1',
    tituloId: 't1',
    canal: 'WHATSAPP' as const,
    destinatario: '11999999999',
  };

  beforeAll(() => {
    process.env['GOTO_CLIENT_ID'] = 'test-client';
  });

  afterAll(() => {
    delete process.env['GOTO_CLIENT_ID'];
    delete process.env['GOTO_CLICK_TO_CALL_WEBHOOK_URL'];
    delete process.env['GOTO_LINE_BY_USER_JSON'];
    delete process.env['GOTO_LINE_MAP_FILE'];
    resetGoToLineMapCache();
    setGoToService(new GoToServiceStub());
  });

  it('initiateCall sem webhook retorna success true com dialNumber e callId (fallback tel:)', async () => {
    delete process.env['GOTO_CLICK_TO_CALL_WEBHOOK_URL'];
    delete process.env['GOTO_WEBHOOK_CALL_URL'];
    const adapter = new GoToConnectAdapter();
    const r = await adapter.initiateCall(payloadCall);
    expect(r.success).toBe(true);
    expect(r.dialNumber).toMatch(/^\+55/);
    expect(r.callId).toBeDefined();
    expect(typeof r.callId).toBe('string');
  });

  it('initiateCall normaliza número para E.164', async () => {
    const adapter = new GoToConnectAdapter();
    const r = await adapter.initiateCall({ ...payloadCall, telefoneDestino: '11987654321' });
    expect(r.success).toBe(true);
    expect(r.dialNumber).toBe('+5511987654321');
  });

  it('sendMessage sem webhook retorna success false', async () => {
    const adapter = new GoToConnectAdapter();
    const r = await adapter.sendMessage(payloadMsg);
    expect(r.success).toBe(false);
    expect(r.error).toBeDefined();
  });
});

describe('getGoToService', () => {
  it('retorna stub quando nenhuma config GoTo está definida', () => {
    const prevClient = process.env['GOTO_CLIENT_ID'];
    const prevWebhook = process.env['GOTO_CLICK_TO_CALL_WEBHOOK_URL'];
    delete process.env['GOTO_CLIENT_ID'];
    delete process.env['GOTO_CLICK_TO_CALL_WEBHOOK_URL'];
    delete process.env['GOTO_WEBHOOK_CALL_URL'];
    setGoToService(null as any);
    const svc = getGoToService();
    expect(svc).toBeInstanceOf(GoToServiceStub);
    if (prevClient != null) process.env['GOTO_CLIENT_ID'] = prevClient;
    if (prevWebhook != null) process.env['GOTO_CLICK_TO_CALL_WEBHOOK_URL'] = prevWebhook;
  });
});
