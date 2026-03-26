import React, { createContext, useContext, useState, useCallback } from 'react';
import type { MockCustomField, MockActivityLogEntry } from '@/data/mockConfiguracoes';
import { MOCK_CUSTOM_FIELDS, MOCK_ACTIVITY_LOG } from '@/data/mockConfiguracoes';

/** Valores dos campos por projeto: projectId -> fieldId -> value (string ou boolean para checkbox) */
export type ProjectFieldValues = Record<string, Record<string, string | number | boolean>>;

interface ConfigContextValue {
  customFields: MockCustomField[];
  setCustomFields: React.Dispatch<React.SetStateAction<MockCustomField[]>>;
  addCustomField: (field: MockCustomField) => void;
  removeCustomField: (id: string) => void;
  projectFieldValues: ProjectFieldValues;
  setProjectFieldValue: (projectId: string, fieldId: string, value: string | number | boolean) => void;
  activityLog: MockActivityLogEntry[];
  addActivityLog: (entry: Omit<MockActivityLogEntry, 'id' | 'timestamp'>) => void;
}

const ConfigContext = createContext<ConfigContextValue | null>(null);

export function ConfigProvider({ children }: { children: React.ReactNode }) {
  const [customFields, setCustomFields] = useState<MockCustomField[]>(() => [...MOCK_CUSTOM_FIELDS]);
  const [projectFieldValues, setProjectFieldValues] = useState<ProjectFieldValues>(() => ({}));
  const [activityLog, setActivityLog] = useState<MockActivityLogEntry[]>(() => [...MOCK_ACTIVITY_LOG]);

  const addCustomField = useCallback((field: MockCustomField) => {
    setCustomFields((prev) => [...prev, field]);
  }, []);

  const removeCustomField = useCallback((id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const setProjectFieldValue = useCallback((projectId: string, fieldId: string, value: string | number | boolean) => {
    setProjectFieldValues((prev) => ({
      ...prev,
      [projectId]: {
        ...(prev[projectId] ?? {}),
        [fieldId]: value,
      },
    }));
  }, []);

  const addActivityLog = useCallback((entry: Omit<MockActivityLogEntry, 'id' | 'timestamp'>) => {
    const newEntry: MockActivityLogEntry = {
      ...entry,
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setActivityLog((prev) => [newEntry, ...prev]);
  }, []);

  const value: ConfigContextValue = {
    customFields,
    setCustomFields,
    addCustomField,
    removeCustomField,
    projectFieldValues,
    setProjectFieldValue,
    activityLog,
    addActivityLog,
  };

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used within ConfigProvider');
  return ctx;
}

/** Retorna os campos que se aplicam ao projeto (scope todos OU projectId em projectIds) */
export function getFieldsForProject(fields: MockCustomField[], projectId: string): MockCustomField[] {
  return fields.filter((f) => {
    if (f.scope === 'todos') return true;
    return f.projectIds.includes(projectId);
  });
}
