import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './styles/global.css';

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  state = { hasError: false, error: '' };

  static getDerivedStateFromError(err: Error) {
    return { hasError: true, error: err?.message || 'Erro desconhecido' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            fontFamily: 'Inter, system-ui, sans-serif',
            background: '#F0EFEE',
            padding: '24px',
          }}
        >
          <div
            style={{
              maxWidth: 420,
              textAlign: 'center',
              background: '#fff',
              borderRadius: 16,
              padding: '40px 32px',
              boxShadow: '0 2px 12px rgba(0,0,0,.08)',
              border: '1px solid #e5e7eb',
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 16 }}>⚠️</div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#202121', marginBottom: 8 }}>
              Erro ao carregar JapTalks
            </h2>
            <p style={{ fontSize: 13, color: '#71717a', marginBottom: 20 }}>{this.state.error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 28px',
                borderRadius: 10,
                background: '#202121',
                color: '#fff',
                fontWeight: 600,
                fontSize: 14,
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Recarregar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const basename = window.location.pathname.startsWith('/japtalks') ? '/japtalks' : '';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <BrowserRouter
        basename={basename}
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <App />
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#18181b',
              color: '#fafafa',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: '14px',
              fontWeight: 600,
              padding: '14px 24px',
              borderRadius: '14px',
              boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
              maxWidth: '420px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#FFFFFF' } },
            error: { duration: 5000, iconTheme: { primary: '#ef4444', secondary: '#FFFFFF' } },
          }}
        />
      </BrowserRouter>
    </RootErrorBoundary>
  </React.StrictMode>,
);
