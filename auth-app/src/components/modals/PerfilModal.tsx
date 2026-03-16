import React from 'react'
import { Modal } from './Modal'
interface UserInfo {
  id?: string
  name?: string
  email?: string
  avatar?: string
  avatarUrl?: string
}

interface PerfilModalProps {
  isOpen: boolean
  onClose: () => void
  user: UserInfo | null
  /** Lista de últimos acessos/atividades para exibir */
  recentActivity?: Array<{ label: string; date?: string }>
}

export const PerfilModal: React.FC<PerfilModalProps> = ({
  isOpen,
  onClose,
  user,
  recentActivity = [],
}) => {
  const avatarUrl = user?.avatar ?? user?.avatarUrl
  const initial = user?.name?.charAt(0)?.toUpperCase() ?? '?'

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Perfil do usuário" size="md">
      <div className="space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-japhub-gray-light border border-gray-200 flex items-center justify-center overflow-hidden">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold text-japhub-gray-dark">{initial}</span>
            )}
          </div>
          <p className="mt-3 text-base font-semibold text-japhub-gray-dark">
            {user?.name ?? 'Usuário'}
          </p>
          <p className="text-sm text-japhub-gray-medium">
            {user?.email ?? '—'}
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-widest mb-2">
            Últimos acessos e atividades
          </h3>
          {recentActivity.length > 0 ? (
            <ul className="space-y-2">
              {recentActivity.map((item, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between py-2 px-3 rounded-xl bg-japhub-gray-light border border-gray-100 text-sm text-japhub-gray-dark"
                >
                  <span>{item.label}</span>
                  {item.date && (
                    <span className="text-xs text-japhub-gray-medium">{item.date}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-japhub-gray-medium py-3 px-4 rounded-xl bg-japhub-gray-light border border-gray-100">
              Nenhuma atividade recente registrada.
            </p>
          )}
        </div>
      </div>
    </Modal>
  )
}
