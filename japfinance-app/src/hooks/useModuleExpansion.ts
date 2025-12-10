import { useState, useEffect } from 'react';

interface UseModuleExpansionOptions {
  activeModule: string | null;
  allowMultiple?: boolean;
}

/**
 * Hook para gerenciar estado de expansão dos módulos na sidebar
 * Auto-expande o módulo ativo quando há múltiplos módulos
 */
export const useModuleExpansion = ({
  activeModule,
  allowMultiple = false,
}: UseModuleExpansionOptions) => {
  const [expandedModules, setExpandedModules] = useState<string[]>([]);

  // Auto-expandir módulo ativo quando mudar
  useEffect(() => {
    if (activeModule) {
      if (allowMultiple) {
        // Permitir múltiplos expandidos, mas garantir que o ativo está expandido
        setExpandedModules(prev => 
          prev.includes(activeModule) ? prev : [...prev, activeModule]
        );
      } else {
        // Apenas um expandido por vez - sempre o ativo
        setExpandedModules([activeModule]);
      }
    }
  }, [activeModule, allowMultiple]);

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => {
      if (allowMultiple) {
        // Toggle simples: adiciona se não está, remove se está
        return prev.includes(moduleId)
          ? prev.filter(id => id !== moduleId)
          : [...prev, moduleId];
      } else {
        // Apenas um expandido: se já está expandido, fecha; senão, expande e fecha os outros
        return prev.includes(moduleId) ? [] : [moduleId];
      }
    });
  };

  const isExpanded = (moduleId: string) => expandedModules.includes(moduleId);

  return {
    expandedModules,
    toggleModule,
    isExpanded,
  };
};


