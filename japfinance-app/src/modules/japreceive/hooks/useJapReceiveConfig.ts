import { useState, useEffect } from 'react';
import { japreceiveApi } from '../../../services/japreceive';
import type { JapReceiveConfigData } from '../../../services/japreceive';

/**
 * Hook que carrega a configuração do módulo JAPReceive (features, integrações).
 * Use para decidir quais seções exibir e se integrações externas estão ativas.
 */
export function useJapReceiveConfig() {
  const [config, setConfig] = useState<JapReceiveConfigData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    japreceiveApi
      .getConfig(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setConfig(res.success && res.data ? res.data : null);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err : new Error(String(err)));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => { controller.abort(); };
  }, []);

  return { config, loading, error };
}
