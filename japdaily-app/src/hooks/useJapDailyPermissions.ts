import { useState, useEffect } from 'react';
import axios from 'axios';
import { apiUrl, getToken, getUser } from '@japhub/shared';

export interface JapdailyPermissions {
  canAccess: boolean;
  canAccessJapDailyExecutive?: boolean;
  canAccessJapDailyTeam?: boolean;
  canAccessJapDailyMeetings?: boolean;
  canAccessJapDailyOrganizer?: boolean;
}

const PERM_CACHE_KEY = 'japhub-japdaily-perms';
const PERM_CACHE_TTL = 120_000;

function getCachedPerms(): JapdailyPermissions | null {
  try {
    const raw = sessionStorage.getItem(PERM_CACHE_KEY);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts > PERM_CACHE_TTL) return null;
    return data as JapdailyPermissions;
  } catch {
    return null;
  }
}

function setCachedPerms(data: JapdailyPermissions) {
  try {
    sessionStorage.setItem(PERM_CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
  } catch {}
}

const ADMIN_PERMS: JapdailyPermissions = {
  canAccess: true,
  canAccessJapDailyExecutive: true,
  canAccessJapDailyTeam: true,
  canAccessJapDailyMeetings: true,
  canAccessJapDailyOrganizer: true,
};

let inflightFetch: Promise<JapdailyPermissions> | null = null;

function fetchPerms(): Promise<JapdailyPermissions> {
  if (inflightFetch) return inflightFetch;

  inflightFetch = (async () => {
    try {
      const token = getToken();
      const user = getUser();
      const isAdmin = user?.role === 'admin';
      if (!token) throw new Error('no-token');

      const response = await axios.get(apiUrl.build('/module-permissions/check/japdaily'), {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8_000,
      });

      if (response.data.success) {
        return {
          canAccess: response.data.data.canAccess === true,
          canAccessJapDailyExecutive: response.data.data.canAccessJapDailyExecutive === true,
          canAccessJapDailyTeam: response.data.data.canAccessJapDailyTeam === true,
          canAccessJapDailyMeetings: response.data.data.canAccessJapDailyMeetings === true,
          canAccessJapDailyOrganizer: response.data.data.canAccessJapDailyOrganizer === true,
        } as JapdailyPermissions;
      }
      return isAdmin ? ADMIN_PERMS : { canAccess: false } as JapdailyPermissions;
    } catch {
      const user = getUser();
      return (user?.role === 'admin')
        ? ADMIN_PERMS
        : { canAccess: false, canAccessJapDailyExecutive: false, canAccessJapDailyTeam: false, canAccessJapDailyMeetings: false, canAccessJapDailyOrganizer: false } as JapdailyPermissions;
    } finally {
      inflightFetch = null;
    }
  })();
  return inflightFetch;
}

export function useJapDailyPermissions(): { japdaily: JapdailyPermissions | null; isLoading: boolean } {
  const cached = getCachedPerms();
  const [japdaily, setJapdaily] = useState<JapdailyPermissions | null>(cached);
  const [isLoading, setIsLoading] = useState(!cached);

  useEffect(() => {
    if (cached) return;

    let cancelled = false;
    fetchPerms().then(perms => {
      if (cancelled) return;
      setCachedPerms(perms);
      setJapdaily(perms);
    }).finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { japdaily, isLoading };
}
