export { authorize, authorizeOrThrow, loadAuthorizationContext } from './resolver';
export { logPermissionAudit, logPermissionDecision } from './audit';
export { seedVehiclePermissionDefinitions } from './seedDefinitions';
export type { AuditEntry } from './audit';
export type { AuthorizationContext, AuthorizeResult } from './types';
