import React, { useRef, useEffect, useCallback, useState } from 'react';
import clsx from 'clsx';
import { STORAGE_KEYS, DesignTokens } from '@japhub/shared';
import { RefreshCw, ExternalLink } from 'lucide-react';

const JAPHUB_AUTH_MESSAGE = 'japhub_auth';
const JAPHUB_READY_MESSAGE = 'japhub_dashboard_ready';
const DASHBOARD_PATH = '/dashboard-app/';
const LOAD_TIMEOUT_MS = 12000;

export const AppsJapformAdmin: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [dashboardReady, setDashboardReady] = useState<boolean | null>(null);
  const dashboardOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const sendAuthToIframe = useCallback(() => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const user = localStorage.getItem(STORAGE_KEYS.USER) || localStorage.getItem('user');
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (!token || !user || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: JAPHUB_AUTH_MESSAGE, token, user, refreshToken: refreshToken || undefined },
      dashboardOrigin
    );
  }, [dashboardOrigin]);

  const retry = useCallback(() => {
    setDashboardReady(null);
    if (iframeRef.current) iframeRef.current.src = DASHBOARD_PATH + '?t=' + Date.now();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (dashboardReady === null) setDashboardReady(false);
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [dashboardReady]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== dashboardOrigin) return;
      if (e.data?.type === JAPHUB_READY_MESSAGE) {
        setDashboardReady(true);
        sendAuthToIframe();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [dashboardOrigin, sendAuthToIframe]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-japhub-gray-light" style={{ top: 0, left: 0, right: 0, bottom: 0 }}>
      <iframe
        ref={iframeRef}
        src={DASHBOARD_PATH}
        title="JAPForm Admin"
        className="flex-1 w-full border-0 min-h-0"
        sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
        onLoad={() => sendAuthToIframe()}
      />
      {dashboardReady === false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-japhub-gray-light p-8" style={{ zIndex: 10 }}>
          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingLarge, 'max-w-md w-full text-center')}>
            <p className={clsx(DesignTokens.typography.label, '!text-japhub-black mb-2')}>Painel JAPForm Admin não carregou</p>
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-6')}>
              Na pasta <strong>JAPHub</strong>, execute: <code className={clsx(DesignTokens.border.radius, 'block mt-2 bg-japhub-gray-light p-3 text-left text-sm')}>npm run dev:with-dashboard</code>
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <button type="button" onClick={retry} className={clsx(DesignTokens.japhub.button.primary)}>
                <RefreshCw className="w-4 h-4" /> Tentar novamente
              </button>
              <a href={DASHBOARD_PATH} target="_blank" rel="noopener noreferrer" className={clsx(DesignTokens.japhub.button.secondary)}>
                <ExternalLink className="w-4 h-4" /> Abrir em nova aba
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
