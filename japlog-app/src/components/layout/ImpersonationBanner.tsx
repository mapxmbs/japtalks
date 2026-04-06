import React, { useEffect } from 'react';
import { Eye, X, ShieldAlert } from 'lucide-react';
import { clearPermissionCache } from '../../hooks/useVehiclePermissions';

const IMPERSONATION_ORIGINAL_TOKEN_KEY = 'japhub_impersonation_original_token';
const IMPERSONATION_ORIGINAL_USER_KEY = 'japhub_impersonation_original_user';
const IMPERSONATION_TARGET_NAME_KEY = 'japhub_impersonation_target_name';

/** Verifica se está em modo impersonation */
export function isImpersonating(): boolean {
  return sessionStorage.getItem(IMPERSONATION_ORIGINAL_TOKEN_KEY) !== null;
}

/** Limpa dados de impersonação do sessionStorage sem restaurar token */
export function clearImpersonationData(): void {
  sessionStorage.removeItem(IMPERSONATION_ORIGINAL_TOKEN_KEY);
  sessionStorage.removeItem(IMPERSONATION_ORIGINAL_USER_KEY);
  sessionStorage.removeItem(IMPERSONATION_TARGET_NAME_KEY);
}

/** Verifica se o token atual no localStorage é de impersonação (tem flag no JWT payload) */
export function isCurrentTokenImpersonation(): boolean {
  try {
    const token = localStorage.getItem('japhub_token');
    if (!token) return false;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return Boolean(payload.isImpersonation);
  } catch {
    return false;
  }
}

/**
 * Verifica consistência da impersonação na inicialização do app.
 * Cenários corrigidos:
 * - sessionStorage tem impersonação mas token no localStorage não é de impersonação → limpa sessionStorage
 * - sessionStorage tem impersonação mas token expirou → restaura admin original
 */
export function validateImpersonationState(): void {
  if (!isImpersonating()) return;

  // Se o token atual NÃO é de impersonação, sessionStorage está órfão → limpar
  if (!isCurrentTokenImpersonation()) {
    clearImpersonationData();
    return;
  }

  // Se o token de impersonação expirou, restaurar admin
  try {
    const token = localStorage.getItem('japhub_token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        endImpersonation();
      }
    }
  } catch {
    // Token inválido → encerrar
    endImpersonation();
  }
}

/** Retorna o nome do usuário sendo impersonado */
export function getImpersonatedUserName(): string | null {
  return sessionStorage.getItem(IMPERSONATION_TARGET_NAME_KEY);
}

/** Inicia impersonation: salva token original e substitui pelo token do target */
export function startImpersonation(
  targetToken: string,
  targetUser: { id: string; name: string; email: string; role: string },
): void {
  const currentToken = localStorage.getItem('japhub_token');
  const currentUser = localStorage.getItem('japhub_user');

  if (currentToken) sessionStorage.setItem(IMPERSONATION_ORIGINAL_TOKEN_KEY, currentToken);
  if (currentUser) sessionStorage.setItem(IMPERSONATION_ORIGINAL_USER_KEY, currentUser);
  sessionStorage.setItem(IMPERSONATION_TARGET_NAME_KEY, targetUser.name || targetUser.email);

  localStorage.setItem('japhub_token', targetToken);
  localStorage.setItem('japhub_user', JSON.stringify(targetUser));

  clearPermissionCache();
  // Redirecionar para página inicial (como se o usuário tivesse acabado de entrar)
  window.location.href = '/japlog';
}

/** Encerra impersonation: restaura token original */
export function endImpersonation(): void {
  const originalToken = sessionStorage.getItem(IMPERSONATION_ORIGINAL_TOKEN_KEY);
  const originalUser = sessionStorage.getItem(IMPERSONATION_ORIGINAL_USER_KEY);

  if (originalToken) localStorage.setItem('japhub_token', originalToken);
  if (originalUser) localStorage.setItem('japhub_user', originalUser);

  sessionStorage.removeItem(IMPERSONATION_ORIGINAL_TOKEN_KEY);
  sessionStorage.removeItem(IMPERSONATION_ORIGINAL_USER_KEY);
  sessionStorage.removeItem(IMPERSONATION_TARGET_NAME_KEY);

  clearPermissionCache();
  window.location.reload();
}

export const ImpersonationBanner: React.FC = () => {
  const impersonating = isImpersonating();

  // Quando o user tenta navegar para fora (fechar aba, mudar URL), restaurar token original
  useEffect(() => {
    if (!impersonating) return;
    const handleBeforeUnload = () => {
      const originalToken = sessionStorage.getItem(IMPERSONATION_ORIGINAL_TOKEN_KEY);
      const originalUser = sessionStorage.getItem(IMPERSONATION_ORIGINAL_USER_KEY);
      if (originalToken) localStorage.setItem('japhub_token', originalToken);
      if (originalUser) localStorage.setItem('japhub_user', originalUser);
      clearImpersonationData();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [impersonating]);

  if (!impersonating) return null;

  const targetName = getImpersonatedUserName() ?? 'Usuário';

  return (
    <div className="bg-amber-500 text-amber-950 px-4 py-2 flex items-center justify-center gap-3 text-sm font-medium z-[100] relative shadow-card">
      <Eye className="h-4 w-4 shrink-0" />
      <span>
        Visualizando como: <strong>{targetName}</strong>
      </span>
      <span className="hidden sm:inline-flex items-center gap-1 text-xs opacity-80">
        <ShieldAlert className="h-3 w-3" />
        Somente leitura
      </span>
      <button
        onClick={endImpersonation}
        className="ml-2 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
      >
        <X className="h-3 w-3" />
        Encerrar
      </button>
    </div>
  );
};
