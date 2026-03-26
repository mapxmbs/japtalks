import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Save, Cake, Building2, Smile, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import clsx from 'clsx';

interface PersonalInfo {
  apelido: string;
  dataAniversario: string;
  dataInicioEmpresa: string;
  status: string;
}

export function ConfigPerfilPage() {
  const { user } = useAuthGuard();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<PersonalInfo>({
    apelido: '',
    dataAniversario: '',
    dataInicioEmpresa: '',
    status: '',
  });

  // Carregar dados do usuário (mock por enquanto)
  useEffect(() => {
    if (user?.id) {
      // Em produção, buscar do backend
      const mockData: Record<string, PersonalInfo> = {
        '1': {
          apelido: 'Admin',
          dataAniversario: '1985-03-15',
          dataInicioEmpresa: '2023-06-01',
          status: 'Focado em entregar resultados de qualidade!',
        },
      };
      const userData = mockData[user.id] || {
        apelido: user.name?.split(' ')[0] || '',
        dataAniversario: '',
        dataInicioEmpresa: '',
        status: '',
      };
      setForm(userData);
    }
  }, [user]);

  const handleSave = async () => {
    setLoading(true);
    try {
      // Em produção, salvar no backend
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success('Perfil atualizado com sucesso!');
    } catch (error) {
      toast.error('Erro ao salvar perfil');
    } finally {
      setLoading(false);
    }
  };

  const calculateTimeAtCompany = (startDate: string): string => {
    if (!startDate) return '';
    const start = new Date(startDate);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - start.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) {
      return `${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} ${months === 1 ? 'mês' : 'meses'}`;
    } else {
      const years = Math.floor(diffDays / 365);
      const remainingMonths = Math.floor((diffDays % 365) / 30);
      if (remainingMonths === 0) {
        return `${years} ${years === 1 ? 'ano' : 'anos'}`;
      }
      return `${years} ${years === 1 ? 'ano' : 'anos'} e ${remainingMonths} ${remainingMonths === 1 ? 'mês' : 'meses'}`;
    }
  };

  const tempoEmpresa = form.dataInicioEmpresa ? calculateTimeAtCompany(form.dataInicioEmpresa) : null;

  return (
    <div className={DesignTokens.spacing.section}>
      <div className={`${DesignTokens.card.base} ${DesignTokens.card.padding}`}>
        <div className={DesignTokens.spacing.section}>
          {/* Apelido */}
          <div>
            <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.secondary} mb-2 flex items-center ${DesignTokens.spacing.gapSmall}`}>
              <User className="w-4 h-4" />
              Apelido
            </label>
            <input
              type="text"
              value={form.apelido}
              onChange={(e) => setForm({ ...form, apelido: e.target.value })}
              placeholder="Como você gostaria de ser chamado?"
              className={`w-full ${DesignTokens.border.radius} ${DesignTokens.border.default} px-3 py-2 ${DesignTokens.typography.body} focus:outline-none focus:ring-2 focus:ring-zinc-400`}
            />
          </div>

          {/* Data de Aniversário */}
          <div>
            <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.secondary} mb-2 flex items-center ${DesignTokens.spacing.gapSmall}`}>
              <Cake className="w-4 h-4" />
              Data de Aniversário
            </label>
            <input
              type="date"
              value={form.dataAniversario}
              onChange={(e) => setForm({ ...form, dataAniversario: e.target.value })}
              className={`w-full ${DesignTokens.border.radius} ${DesignTokens.border.default} px-3 py-2 ${DesignTokens.typography.body} focus:outline-none focus:ring-2 focus:ring-zinc-400`}
            />
            {form.dataAniversario && (
              <p className={`${DesignTokens.typography.bodySmall} ${DesignTokens.text.tertiary} mt-1`}>
                Aniversário: {new Date(form.dataAniversario + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
              </p>
            )}
          </div>

          {/* Data de Início na Empresa */}
          <div>
            <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.secondary} mb-2 flex items-center ${DesignTokens.spacing.gapSmall}`}>
              <Building2 className="w-4 h-4" />
              Data de Início na Empresa
            </label>
            <input
              type="date"
              value={form.dataInicioEmpresa}
              onChange={(e) => setForm({ ...form, dataInicioEmpresa: e.target.value })}
              className={`w-full ${DesignTokens.border.radius} ${DesignTokens.border.default} px-3 py-2 ${DesignTokens.typography.body} focus:outline-none focus:ring-2 focus:ring-zinc-400`}
            />
            {tempoEmpresa && (
              <p className={`${DesignTokens.typography.bodySmall} ${DesignTokens.text.tertiary} mt-1`}>
                Tempo de empresa: <span className={`font-medium ${DesignTokens.text.secondary}`}>{tempoEmpresa}</span>
              </p>
            )}
          </div>

          {/* Status */}
          <div>
            <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.secondary} mb-2 flex items-center ${DesignTokens.spacing.gapSmall}`}>
              <Smile className="w-4 h-4" />
              Status
            </label>
            <textarea
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              placeholder="Como você está se sentindo? Compartilhe seu status..."
              rows={3}
              className={`w-full ${DesignTokens.border.radius} ${DesignTokens.border.default} px-3 py-2 ${DesignTokens.typography.body} resize-none focus:outline-none focus:ring-2 focus:ring-zinc-400`}
            />
          </div>

          {/* Botão Salvar */}
          <div className={`pt-4 ${DesignTokens.border.default} border-t`}>
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className={clsx(
                DesignTokens.button.primary,
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              <Save className="h-4 w-4" />
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
