import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './styles/advanced-table.css';
import App from './App';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

const basename = (() => {
  const envBase = (process.env.REACT_APP_BASE_PATH || process.env.PUBLIC_URL || '').replace(/\/$/, '');
  if (envBase) return envBase;
  if (window.location.pathname.startsWith('/admin')) return '/admin';
  return '';
})();
root.render(
  <React.StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
