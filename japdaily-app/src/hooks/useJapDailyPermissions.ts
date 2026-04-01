import { useState, useEffect } from 'react';
import axios from 'axios';
import { getToken, getUser } from '@japhub/shared';
import { viteApiOriginForAxios } from '../utils/viteApiOriginForAxios';

export interface JapdailyPermissions {
  canAccess: boolean;
  canAccessJapDailyExecutive?: boolean;
  canAccessJapDailyTeam?: boolean;
  canAccessJapDailyMeetings?: boolean;
  canAccessJapDailyBoard?: boolean;
}

export function useJapDailyPermissions(): { japdaily: JapdailyPermissions | null; isLoading: boolean } {
  const [japdaily, setJapdaily] = useState<JapdailyPermissions | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      try {
        setIsLoading(true);
        const token = getToken();
        const user = getUser();
        const isAdmin = user?.role === 'admin';

        if (!token) {
          throw new Error('Token não encontrado');
        }

        const baseURL = viteApiOriginForAxios();
        const response = await axios.get(`/api/module-permissions/check/japdaily`, {
          ...(baseURL && { baseURL }),
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.success) {
          setJapdaily({
            canAccess: response.data.data.canAccess === true,
            canAccessJapDailyExecutive: response.data.data.canAccessJapDailyExecutive === true,
            canAccessJapDailyTeam: response.data.data.canAccessJapDailyTeam === true,
            canAccessJapDailyMeetings: response.data.data.canAccessJapDailyMeetings === true,
            canAccessJapDailyBoard: response.data.data.canAccessJapDailyBoard === true,
          });
        } else if (isAdmin) {
          setJapdaily({
            canAccess: true,
            canAccessJapDailyExecutive: true,
            canAccessJapDailyTeam: true,
            canAccessJapDailyMeetings: true,
            canAccessJapDailyBoard: true,
          });
        }
      } catch {
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        setJapdaily({
          canAccess: isAdmin,
          canAccessJapDailyExecutive: isAdmin,
          canAccessJapDailyTeam: isAdmin,
          canAccessJapDailyMeetings: isAdmin,
          canAccessJapDailyBoard: isAdmin,
        });
      } finally {
        setIsLoading(false);
      }
    };

    run();
  }, []);

  return { japdaily, isLoading };
}
