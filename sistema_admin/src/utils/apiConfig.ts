const buildApiBaseURL = (): string => {
  if (process.env.REACT_APP_API_BASE_URL) {
    const normalized = process.env.REACT_APP_API_BASE_URL.replace(/\/$/, '');
    return `${normalized}/api`;
  }

  return 'http://localhost:3001/api';
};

export const API_BASE_URL = buildApiBaseURL();

export const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('japhub_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};
