/**
 * Erros da Gestão de Assinaturas com códigos para tratamento estável nas rotas
 * (evita comparação frágil por mensagem de string).
 */
export const SUBSCRIPTION_ERROR_CODES = {
  NOT_FOUND: 'SUBSCRIPTION_NOT_FOUND',
  CARD_NOT_FOUND: 'CARD_NOT_FOUND',
  NOT_ACTIVE: 'SUBSCRIPTION_NOT_ACTIVE',
  ALREADY_RENEWED: 'ALREADY_RENEWED_THIS_MONTH',
  RENEWAL_NOT_FOUND: 'RENEWAL_NOT_FOUND',
} as const;

export class SubscriptionError extends Error {
  constructor(
    message: string,
    public readonly code: keyof typeof SUBSCRIPTION_ERROR_CODES
  ) {
    super(message);
    this.name = 'SubscriptionError';
    Object.setPrototypeOf(this, SubscriptionError.prototype);
  }
}
