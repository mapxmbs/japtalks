import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import 'mapbox-gl/dist/mapbox-gl.css';
import './index.css';

const basename = window.location.pathname.startsWith('/japfleet') ? '/japfleet' : '';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter basename={basename}>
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
