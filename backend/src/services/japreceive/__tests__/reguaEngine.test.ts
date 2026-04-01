/**
 * Testes unitários do motor da régua (funções puras).
 */

import {
  calcularDiasRelativos,
  decidirCanalAutomatico,
  buildIdempotencyKey,
  dataPrevistaParaEtapa,
} from '../reguaEngineService';

describe('reguaEngineService', () => {
  describe('calcularDiasRelativos', () => {
    it('retorna 0 quando vencimento é hoje', () => {
      const hoje = new Date();
      hoje.setHours(12, 0, 0, 0);
      expect(calcularDiasRelativos(hoje)).toBe(0);
    });

    it('retorna positivo quando vencimento passou', () => {
      const passado = new Date();
      passado.setDate(passado.getDate() - 5);
      passado.setHours(0, 0, 0, 0);
      expect(calcularDiasRelativos(passado)).toBe(5);
    });

    it('retorna negativo quando vencimento é futuro', () => {
      const futuro = new Date();
      futuro.setDate(futuro.getDate() + 7);
      futuro.setHours(0, 0, 0, 0);
      expect(calcularDiasRelativos(futuro)).toBe(-7);
    });
  });

  describe('decidirCanalAutomatico', () => {
    it('valor > 20k com consentimento WhatsApp retorna WHATSAPP', () => {
      expect(
        decidirCanalAutomatico(25000, {
          whatsapp: '11999999999',
          consent_whatsapp: true,
          email: null,
          consent_email: false,
        })
      ).toBe('WHATSAPP');
    });

    it('valor > 20k sem consentimento WhatsApp faz fallback para EMAIL se consentido', () => {
      expect(
        decidirCanalAutomatico(25000, {
          email: 'a@b.com',
          consent_email: true,
          whatsapp: null,
          consent_whatsapp: false,
        })
      ).toBe('EMAIL');
    });

    it('valor > 20k sem contato retorna TAREFA_MANUAL', () => {
      expect(decidirCanalAutomatico(25000, null)).toBe('TAREFA_MANUAL');
      expect(
        decidirCanalAutomatico(25000, {
          email: 'a@b.com',
          consent_email: false,
          whatsapp: null,
          consent_whatsapp: false,
        })
      ).toBe('TAREFA_MANUAL');
    });

    it('valor <= 20k com consentimento email retorna EMAIL', () => {
      expect(
        decidirCanalAutomatico(15000, {
          email: 'a@b.com',
          consent_email: true,
          whatsapp: null,
          consent_whatsapp: false,
        })
      ).toBe('EMAIL');
    });

    it('valor <= 20k com consentimento WhatsApp retorna WHATSAPP', () => {
      expect(
        decidirCanalAutomatico(15000, {
          whatsapp: '11999999999',
          consent_whatsapp: true,
          email: null,
          consent_email: false,
        })
      ).toBe('WHATSAPP');
    });
  });

  describe('buildIdempotencyKey', () => {
    it('monta chave com tituloId, etapaCode e versao', () => {
      expect(buildIdempotencyKey('tit-1', 'D+5', 'v1')).toBe('tit-1|D+5|v1');
    });
  });

  describe('dataPrevistaParaEtapa', () => {
    it('soma diaOffset ao vencimento e fixa 09:00', () => {
      const venc = new Date('2025-03-01T00:00:00');
      const r = dataPrevistaParaEtapa(venc, 5);
      expect(r.getDate()).toBe(6);
      expect(r.getMonth()).toBe(2);
      expect(r.getFullYear()).toBe(2025);
      expect(r.getHours()).toBe(9);
      expect(r.getMinutes()).toBe(0);
    });
  });
});
