import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { DashboardCard } from './DashboardCard';

interface ProjetoAtrasadoCardProps {
  nome: string;
  diasAtraso: number;
  to?: string;
}

export function ProjetoAtrasadoCard({ nome, diasAtraso, to }: ProjetoAtrasadoCardProps) {
  const content = (
    <>
      <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Projeto atrasado</p>
      <p className="text-2xl font-bold text-zinc-900 mt-1 tabular-nums">1</p>
      <p className="text-xs text-zinc-700 mt-1 truncate">Projeto: {nome}</p>
      <span className="inline-flex items-center gap-1 mt-2 px-2 py-1 rounded-lg text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
        <AlertTriangle className="w-3.5 h-3.5" />
        Atraso: {diasAtraso} dias
      </span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full">
        <DashboardCard borderLeft="amber" className="h-full flex flex-col bg-amber-200/95 backdrop-blur-sm">
          {content}
        </DashboardCard>
      </Link>
    );
  }

  return (
    <DashboardCard borderLeft="amber" className="h-full flex flex-col bg-amber-200/95 backdrop-blur-sm">
      {content}
    </DashboardCard>
  );
}
