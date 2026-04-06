import React from 'react';
import clsx from 'clsx';
import {
  ExternalLink,
  Linkedin,
  Lock,
  Mail,
  Phone,
  Shield,
  Smile,
  X,
} from 'lucide-react';
import { getScoreClassification } from '../constants';

export interface TeamMemberProfile {
  id: string;
  name: string;
  role: string;
  avatar: string;
  score: number;
  weekTrend: number;
  totalTasks: number;
  completed: number;
  inProgress: number;
  overdue: number;
  blocked: number;
  area: string;
  areaId: string;
  isManager: boolean;
  email: string;
  apelido: string;
  bio: string;
  phone: string;
  picture: string;
  statusMessage: string;
  coverImage: string;
  profileColor: string;
  linkedinUrl: string;
}

function ScoreBar({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' }) {
  const cls = getScoreClassification(score);
  return (
    <div className={clsx('w-full rounded-full overflow-hidden', size === 'sm' ? 'h-1.5' : 'h-2', 'bg-neutral-100')}>
      <div className={clsx('h-full rounded-full transition-all duration-700', cls.bar)} style={{ width: `${Math.max(Math.min(score, 100), 2)}%` }} />
    </div>
  );
}

function ProfileInfoRow({ icon, label, value, empty }: { icon: React.ReactNode; label: string; value: string; empty?: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <div className={clsx('shrink-0', empty ? 'text-zinc-300' : 'text-zinc-500')}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-zinc-400 uppercase tracking-wide leading-none mb-0.5">{label}</p>
        <p className={clsx('text-sm truncate', empty ? 'text-zinc-300 italic' : 'text-zinc-800')}>{value}</p>
      </div>
    </div>
  );
}

export function MemberDetailModal({ member, onClose, canViewPerformance }: { member: TeamMemberProfile; onClose: () => void; canViewPerformance: boolean }) {
  const cls = getScoreClassification(member.score);
  const displayName = member.apelido || member.name;
  const hasPhoto = !!member.picture;
  const coverColor = member.profileColor || '#6366f1';
  const hasCoverImage = !!member.coverImage;

  return (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[3vh] bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto pb-10" onClick={onClose}>
      <div className="relative w-full max-w-[420px] mx-4 rounded-2xl bg-white shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>

        {/* Cover / Banner (estilo LinkedIn) */}
        <div className="relative h-32 overflow-hidden" style={hasCoverImage ? undefined : { background: `linear-gradient(135deg, ${coverColor}, ${coverColor}dd, ${coverColor}99)` }}>
          {hasCoverImage && (
            <img src={member.coverImage} alt="" className="w-full h-full object-cover" />
          )}
          {!hasCoverImage && (
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M0 30 L30 0 L60 30 L30 60Z\' fill=\'rgba(255,255,255,0.12)\'/%3E%3C/svg%3E")', backgroundSize: '30px 30px' }} />
          )}
          <button onClick={onClose} className="absolute top-3 right-3 p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors z-10">
            <X className="h-4 w-4" />
          </button>
          {member.isManager && (
            <div className="absolute top-3 left-4 z-10">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-bold text-zinc-900 uppercase tracking-wider shadow-sm">
                <Shield className="h-3 w-3" /> Gerente
              </span>
            </div>
          )}
        </div>

        {/* Avatar (sobrepondo a capa) */}
        <div className="flex justify-start px-6 -mt-16 relative z-10">
          {hasPhoto ? (
            <img src={member.picture} alt={member.name} referrerPolicy="no-referrer"
              className="h-[120px] w-[120px] rounded-full object-cover border-4 border-white shadow-xl" />
          ) : (
            <div className="flex h-[120px] w-[120px] items-center justify-center rounded-full text-white text-4xl font-bold border-4 border-white shadow-xl"
              style={{ background: `linear-gradient(135deg, ${coverColor}, #8b5cf6)` }}>
              {member.avatar}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="px-6 pt-3 pb-6">

          {/* Nome + setor + badge */}
          <div className="mb-4">
            <h3 className="text-xl font-bold text-zinc-900 leading-tight">{displayName}</h3>
            {member.apelido && member.apelido !== member.name && (
              <p className="text-sm text-zinc-500">{member.name}</p>
            )}
            <p className="text-sm text-zinc-500 mt-0.5">{member.role || 'Colaborador'}</p>
            <p className="text-xs font-medium mt-1" style={{ color: coverColor }}>{member.area || 'Sem setor'}</p>
          </div>

          {/* Bio / Frase pessoal */}
          {(member.bio || member.statusMessage) && (
            <div className="mb-4 border-l-2 pl-3" style={{ borderColor: coverColor + '60' }}>
              <p className="text-[13px] text-zinc-600 italic leading-relaxed">
                {member.bio || member.statusMessage}
              </p>
            </div>
          )}

          {/* Info cards compactos */}
          <div className="rounded-xl bg-zinc-50 border border-zinc-100 divide-y divide-zinc-100 mb-5">
            <ProfileInfoRow icon={<Mail className="h-3.5 w-3.5" />} label="E-mail" value={member.email || 'Não informado'} empty={!member.email} />
            <ProfileInfoRow icon={<Phone className="h-3.5 w-3.5" />} label="Telefone" value={member.phone || 'Não informado'} empty={!member.phone} />
            <ProfileInfoRow icon={<Smile className="h-3.5 w-3.5" />} label="Apelido" value={member.apelido || 'Não informado'} empty={!member.apelido} />
            {member.linkedinUrl ? (
              <a href={member.linkedinUrl.startsWith('http') ? member.linkedinUrl : `https://${member.linkedinUrl}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-2.5 hover:bg-zinc-100 transition-colors group/link">
                <Linkedin className="h-3.5 w-3.5 text-[#0A66C2] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-zinc-400 uppercase tracking-wide leading-none mb-0.5">LinkedIn</p>
                  <p className="text-sm text-[#0A66C2] truncate group-hover/link:underline">Ver perfil</p>
                </div>
                <ExternalLink className="h-3 w-3 text-zinc-300 group-hover/link:text-[#0A66C2] transition-colors shrink-0" />
              </a>
            ) : (
              <ProfileInfoRow icon={<Linkedin className="h-3.5 w-3.5" />} label="LinkedIn" value="Não informado" empty />
            )}
          </div>

          {/* Divider de produtividade */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-zinc-200" />
            <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest">Produtividade</span>
            <div className="flex-1 h-px bg-zinc-200" />
          </div>

          {canViewPerformance ? (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-5">
                <div className="flex flex-col items-center">
                  <div className={clsx('w-16 h-16 rounded-full flex items-center justify-center border-[3px]', cls.tone === 'text-success-700' ? 'border-emerald-300 bg-emerald-50' : cls.tone === 'text-info-700' ? 'border-blue-300 bg-blue-50' : cls.tone === 'text-warning-700' ? 'border-amber-300 bg-amber-50' : 'border-red-300 bg-red-50')}>
                    <span className={clsx('text-2xl font-bold tabular-nums', cls.tone)}>{member.score}</span>
                  </div>
                  <span className={clsx('text-[10px] font-semibold mt-1.5', cls.tone)}>{cls.text}</span>
                </div>
                <div className="h-12 w-px bg-zinc-200" />
                <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs">
                  <span className="text-zinc-400">Total</span><span className="font-bold text-zinc-800 tabular-nums">{member.totalTasks}</span>
                  <span className="text-emerald-500">Feitas</span><span className="font-bold text-emerald-700 tabular-nums">{member.completed}</span>
                  <span className="text-blue-500">Andamento</span><span className="font-bold text-blue-700 tabular-nums">{member.inProgress}</span>
                  <span className="text-red-400">Vencidas</span><span className="font-bold text-red-600 tabular-nums">{member.overdue}</span>
                </div>
              </div>
              <ScoreBar score={member.score} size="sm" />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 py-6 flex flex-col items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center">
                <Lock className="h-5 w-5 text-zinc-400" />
              </div>
              <p className="text-xs font-medium text-zinc-400">Apenas gestores podem visualizar</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
