import React, { useState, useEffect } from 'react';
import { Save, Cake, Building2, Smile, User, Clock, CalendarDays, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { teamService } from '@/services/team.service';
import { Skeleton } from '@/components/ui/Skeleton';
import { Avatar } from '@/components/ui/Avatar';
import clsx from 'clsx';

interface PersonalInfo {
  apelido: string;
  dataAniversario: string;
  dataInicioEmpresa: string;
  statusMessage: string;
}

function calculateTimeAtCompany(startDate: string): string {
  if (!startDate) return '';
  const start = new Date(startDate);
  const now = new Date();
  const diffDays = Math.floor(Math.abs(now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 30) return `${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
  if (diffDays < 365) {
    const m = Math.floor(diffDays / 30);
    return `${m} ${m === 1 ? 'mês' : 'meses'}`;
  }
  const y = Math.floor(diffDays / 365);
  const rm = Math.floor((diffDays % 365) / 30);
  return rm === 0
    ? `${y} ${y === 1 ? 'ano' : 'anos'}`
    : `${y} ${y === 1 ? 'ano' : 'anos'} e ${rm} ${rm === 1 ? 'mês' : 'meses'}`;
}

function toDateInput(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function ConfigPerfilPage() {
  const { user } = useAuthGuard();
  const [loading, setLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [form, setForm] = useState<PersonalInfo>({
    apelido: '',
    dataAniversario: '',
    dataInicioEmpresa: '',
    statusMessage: '',
  });

  useEffect(() => {
    setLoadingProfile(true);
    teamService.getOwnProfile()
      .then((res) => {
        const data = (res.data as { data?: any })?.data;
        if (data) {
          setForm({
            apelido: data.apelido || '',
            dataAniversario: toDateInput(data.dataAniversario),
            dataInicioEmpresa: toDateInput(data.dataInicioEmpresa),
            statusMessage: data.statusMessage || '',
          });
        }
      })
      .catch(() => {
        // Se não há perfil ainda, manter o form vazio com nome como padrão
        setForm({
          apelido: user?.name?.split(' ')[0] || '',
          dataAniversario: '',
          dataInicioEmpresa: '',
          statusMessage: '',
        });
      })
      .finally(() => setLoadingProfile(false));
  }, [user]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await teamService.updateOwnProfile({
        apelido: form.apelido || undefined,
        dataAniversario: form.dataAniversario || undefined,
        dataInicioEmpresa: form.dataInicioEmpresa || undefined,
        statusMessage: form.statusMessage || undefined,
      });
      toast.success('Perfil atualizado com sucesso!');
    } catch {
      toast.error('Erro ao salvar perfil. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const tempoEmpresa = form.dataInicioEmpresa ? calculateTimeAtCompany(form.dataInicioEmpresa) : null;

  const initials = (user?.name || 'U')
    .split(' ')
    .map((n: string) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const formattedBirthday = form.dataAniversario
    ? new Date(form.dataAniversario + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })
    : null;

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        searchPlaceholder="Buscar campo do perfil..."
        searchValue=""
        onSearchChange={() => {}}
      />

      <div className={clsx(DesignTokens.card.base, 'overflow-hidden')}>
        {/* Header */}
        <div className="px-6 sm:px-8 pt-6 pb-4">
          <div className="flex items-center gap-4">
            <Avatar
              size="lg"
              className="!h-12 !w-12 !rounded-xl bg-zinc-100 text-zinc-600"
              src={(user as { picture?: string | null } | null | undefined)?.picture}
              initials={initials}
              alt={user?.name ?? ''}
            />
            <div className="min-w-0 flex-1">
              <h2 className={DesignTokens.typography.pageTitle}>{user?.name || 'Usuário'}</h2>
              <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5')}>
                {user?.email || '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Stats rápidos */}
        {(tempoEmpresa || formattedBirthday || form.statusMessage) && (
          <div className="px-6 sm:px-8 pt-5 pb-1">
            <div className={DesignTokens.projectOverview.statGrid}>
              {tempoEmpresa && (
                <div className={DesignTokens.projectOverview.statCard}>
                  <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-emerald-100 text-emerald-700')}>
                    <Clock className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className={DesignTokens.projectOverview.statValue}>{tempoEmpresa}</p>
                    <p className={DesignTokens.projectOverview.statLabel}>na empresa</p>
                  </div>
                </div>
              )}
              {formattedBirthday && (
                <div className={DesignTokens.projectOverview.statCard}>
                  <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-pink-100 text-pink-700')}>
                    <CalendarDays className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className={DesignTokens.projectOverview.statValue}>{formattedBirthday}</p>
                    <p className={DesignTokens.projectOverview.statLabel}>aniversário</p>
                  </div>
                </div>
              )}
              {form.statusMessage && (
                <div className={clsx(DesignTokens.projectOverview.statCard, 'col-span-2')}>
                  <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-amber-100 text-amber-700')}>
                    <Sparkles className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={clsx(DesignTokens.projectOverview.statValue, 'truncate')}>{form.statusMessage}</p>
                    <p className={DesignTokens.projectOverview.statLabel}>status atual</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Formulário */}
        <div className="px-6 sm:px-8 py-6">
          {loadingProfile ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
            </div>
          ) : (
            <div className={DesignTokens.spacing.sectionLarge}>
              {/* Identificação */}
              <section>
                <h3 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>Identificação</h3>
                <div className={DesignTokens.spacing.section}>
                  <div>
                    <label className={clsx('flex items-center mb-2', DesignTokens.spacing.gapSmall, DesignTokens.typography.label)}>
                      <User className="h-4 w-4 text-zinc-400" strokeWidth={2} />
                      Apelido
                    </label>
                    <input
                      type="text"
                      value={form.apelido}
                      onChange={(e) => setForm({ ...form, apelido: e.target.value })}
                      placeholder="Como você gostaria de ser chamado?"
                      className={DesignTokens.form.control}
                    />
                    <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-1.5')}>
                      Visível para todos os membros da equipe.
                    </p>
                  </div>
                </div>
              </section>

              {/* Datas */}
              <section>
                <h3 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>Datas importantes</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className={clsx('flex items-center mb-2', DesignTokens.spacing.gapSmall, DesignTokens.typography.label)}>
                      <Cake className="h-4 w-4 text-pink-500" strokeWidth={2} />
                      Data de Aniversário
                    </label>
                    <input
                      type="date"
                      value={form.dataAniversario}
                      onChange={(e) => setForm({ ...form, dataAniversario: e.target.value })}
                      className={DesignTokens.form.control}
                    />
                  </div>
                  <div>
                    <label className={clsx('flex items-center mb-2', DesignTokens.spacing.gapSmall, DesignTokens.typography.label)}>
                      <Building2 className="h-4 w-4 text-emerald-600" strokeWidth={2} />
                      Data de Início na Empresa
                    </label>
                    <input
                      type="date"
                      value={form.dataInicioEmpresa}
                      onChange={(e) => setForm({ ...form, dataInicioEmpresa: e.target.value })}
                      className={DesignTokens.form.control}
                    />
                  </div>
                </div>
              </section>

              {/* Status */}
              <section>
                <h3 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>Status e humor</h3>
                <div>
                  <label className={clsx('flex items-center mb-2', DesignTokens.spacing.gapSmall, DesignTokens.typography.label)}>
                    <Smile className="h-4 w-4 text-amber-500" strokeWidth={2} />
                    Status
                  </label>
                  <textarea
                    value={form.statusMessage}
                    onChange={(e) => setForm({ ...form, statusMessage: e.target.value })}
                    placeholder="Como você está se sentindo? Compartilhe seu status..."
                    rows={3}
                    className={clsx(DesignTokens.form.control, 'resize-none')}
                  />
                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-1.5')}>
                    Exibido ao lado do seu nome na equipe.
                  </p>
                </div>
              </section>

              {/* Ação */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={loading}
                  className={clsx(DesignTokens.button.primary, 'disabled:opacity-50 disabled:cursor-not-allowed')}
                >
                  <Save className="h-4 w-4" />
                  {loading ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
