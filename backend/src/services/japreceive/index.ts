/**
 * Serviços do módulo JAPReceive (Cobrança).
 * Régua de cobrança, SISPRO/Solute, Resend, GoTo.
 * Ref.: docs/REGUA_COBRANCA.md
 */

export const japreceiveService = {
  version: '1.0.0',
};

export * from './reguaConstants';
export * from './sisproAdapter';
export * from './reguaEngineService';
export * from './marketingCloudDispatchService';
export * from './resendDispatchService';
export * from './emailTemplates';
export * from './gotoService';
export * from './gotoWebCallsService';
export * from './reguaJobs';
export * from './serasaTypes';
export * from './serasaSoapClient';
export * from './serasaService';
