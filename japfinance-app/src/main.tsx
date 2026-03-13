import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './styles/global.css';

// Detecta o basename pelo pathname real do navegador (mais confiável que import.meta.env.BASE_URL via proxy)
// Suporta: acesso direto no Vite (localhost:5176/japfinance/), via proxy (localhost:5175/japfinance/)
const basename = window.location.pathname.startsWith('/japfinance') ? '/japfinance' : '';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter
    basename={basename}
    future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}
  >
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3500,
        style: {
          background: '#2D2A2A',
          color: '#F7F3EE',
          fontFamily: 'Inter, system-ui, sans-serif',
        },
        success: {
          iconTheme: {
            primary: '#059669',
            secondary: '#FFFFFF',
          },
        },
        error: {
          duration: 5000,
          iconTheme: {
            primary: '#DC2626',
            secondary: '#FFFFFF',
          },
        },
      }}
    />
  </BrowserRouter>,
);

