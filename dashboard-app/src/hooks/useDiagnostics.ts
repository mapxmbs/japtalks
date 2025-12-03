import { useEffect, useRef } from 'react';

interface DiagnosticData {
  componentName: string;
  renderCount: number;
  lastRender: Date;
  apiCalls: number;
  errors: string[];
}

const diagnostics = new Map<string, DiagnosticData>();

export const useDiagnostics = (componentName: string) => {
  const renderCountRef = useRef(0);
  const apiCallsRef = useRef(0);
  const errorsRef = useRef<string[]>([]);

  useEffect(() => {
    renderCountRef.current++;
    
    const data: DiagnosticData = {
      componentName,
      renderCount: renderCountRef.current,
      lastRender: new Date(),
      apiCalls: apiCallsRef.current,
      errors: errorsRef.current
    };
    
    diagnostics.set(componentName, data);
    
    console.log(`🔍 [DIAGNOSTIC] ${componentName}`, {
      renderCount: renderCountRef.current,
      apiCalls: apiCallsRef.current,
      errors: errorsRef.current.length
    });
  });

  const logApiCall = (endpoint: string) => {
    apiCallsRef.current++;
    console.log(`🌐 [API] ${componentName} -> ${endpoint} (${apiCallsRef.current} total)`);
  };

  const logError = (error: string) => {
    errorsRef.current.push(error);
    console.error(`❌ [ERROR] ${componentName}: ${error}`);
  };

  const getDiagnostics = () => {
    return Array.from(diagnostics.values());
  };

  const clearDiagnostics = () => {
    diagnostics.clear();
    renderCountRef.current = 0;
    apiCallsRef.current = 0;
    errorsRef.current = [];
  };

  return {
    logApiCall,
    logError,
    getDiagnostics,
    clearDiagnostics
  };
};

// Função global para debug
(window as any).getJapHubDiagnostics = () => {
  console.table(Array.from(diagnostics.values()));
  return Array.from(diagnostics.values());
};
