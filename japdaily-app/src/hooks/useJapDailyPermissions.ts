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

        const response = await axios.get(apiUrl.build('/module-permissions/check/japdaily'), {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15_000,
        });

        if (response.data.success) {
          setJapdaily({
            canAccess: response.data.data.canAccess === true,
            canAccessJapDailyExecutive: response.data.data.canAccessJapDailyExecutive === true,
            canAccessJapDailyTeam: response.data.data.canAccessJapDailyTeam === true,
            canAccessJapDailyMeetings: response.data.data.canAccessJapDailyMeetings === true,
            canAccessJapDailyOrganizer: response.data.data.canAccessJapDailyOrganizer === true,
          });
        } else if (isAdmin) {
          setJapdaily({
            canAccess: true,
            canAccessJapDailyExecutive: true,
            canAccessJapDailyTeam: true,
            canAccessJapDailyMeetings: true,
            canAccessJapDailyOrganizer: true,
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
          canAccessJapDailyOrganizer: isAdmin,
        });
      } finally {
        setIsLoading(false);
      }
    };

    run();
  }, []);

  return { japdaily, isLoading };
}
