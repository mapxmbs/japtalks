import React, { useState, lazy, Suspense } from 'react';
import { Building2, DollarSign, Layers } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

const Departments = lazy(() => import('./Departments').then(m => ({ default: m.Departments })));
const CostCenters = lazy(() => import('./CostCenters').then(m => ({ default: m.CostCenters })));
const ExpenseUnits = lazy(() => import('./ExpenseUnits').then(m => ({ default: m.ExpenseUnits })));

type ActiveTab = 'departments' | 'cost-centers' | 'expense-units';

const TABS: { id: ActiveTab; label: string; icon: any }[] = [
  { id: 'departments', label: 'Departamentos', icon: Building2 as any },
  { id: 'cost-centers', label: 'Centros de Custo', icon: DollarSign as any },
  { id: 'expense-units', label: 'Unidades de Despesa', icon: Layers as any },
];

export const FinancialControl: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('departments');

  const tabPills = (
    <>
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              DesignTokens.projectTab.pill,
              isActive
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <Icon className={clsx('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-zinc-600')} strokeWidth={2} />
            <span className={clsx('truncate', isActive ? 'text-white' : 'text-zinc-900')}>{tab.label}</span>
          </button>
        );
      })}
      <div className="w-px h-6 bg-zinc-300/70 flex-shrink-0" />
    </>
  );

  return (
    <div className="w-full min-w-0">
      <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-800" /></div>}>
        {activeTab === 'departments' && <Departments leadingSlot={tabPills} />}
        {activeTab === 'cost-centers' && <CostCenters leadingSlot={tabPills} />}
        {activeTab === 'expense-units' && <ExpenseUnits leadingSlot={tabPills} />}
      </Suspense>
    </div>
  );
};
