import '@testing-library/jest-dom';

// Mock de import.meta.env para os serviços que usam Vite env vars
Object.defineProperty(globalThis, 'import', {
  value: {
    meta: {
      env: {
        VITE_API_BASE_URL: 'http://localhost:3001/api',
        MODE: 'test',
        DEV: false,
      },
    },
  },
  writable: true,
});
