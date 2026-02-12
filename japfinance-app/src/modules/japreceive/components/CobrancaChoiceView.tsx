import { useNavigate } from 'react-router-dom';
import { User, Shield, Lock } from 'lucide-react';
import { useModulePermissionsForSidebar } from '../../../hooks/useModulePermissionsForSidebar';
import { getUser } from '@japhub/shared';

/**
 * Tela de Cobrança: dois cards (Administrador e Usuário).
 * Card desbloqueado conforme permissão (canAccessJapReceiveAdmin = Admin, canAccessJapReceive = Usuário).
 */
export function CobrancaChoiceView() {
  const navigate = useNavigate();
  const { japfinance } = useModulePermissionsForSidebar();
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const canAccessAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  const canAccessUser = (japfinance?.canAccessJapReceive ?? false) || isAdmin;

  return (
    <div className="p-8 flex flex-col items-center min-h-[60vh] justify-center">
      <div className="mb-10 text-center">
        <h2 className="text-3xl font-semibold text-gray-900">Cobrança</h2>
        <p className="text-gray-600 mt-2">Escolha o painel de acordo com sua permissão</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl w-full justify-items-center">
        <button
          type="button"
          onClick={() => canAccessAdmin && navigate('/japreceive/admin')}
          disabled={!canAccessAdmin}
          className={`rounded-2xl border-2 p-12 text-center transition-all flex flex-col items-center gap-6 w-full max-w-[340px] min-h-[280px] ${
            canAccessAdmin
              ? 'border-slate-800 bg-white hover:shadow-lg hover:border-slate-900 cursor-pointer'
              : 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-60'
          }`}
        >
          <div className={`w-28 h-28 rounded-2xl flex items-center justify-center ${canAccessAdmin ? 'bg-slate-900 text-white' : 'bg-gray-300 text-gray-500'}`}>
            <Shield className="w-14 h-14" />
          </div>
          <h3 className="text-2xl font-semibold text-gray-900">Administrador</h3>
          <p className="text-base text-gray-600">
            {canAccessAdmin ? 'Painel de administração e regras de cobrança' : 'Sem permissão de acesso'}
          </p>
          {!canAccessAdmin && <Lock className="w-5 h-5 text-gray-400" />}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!canAccessUser) return;
            if (canAccessAdmin) navigate('/japreceive/user');
            else navigate('/japreceive/user/me');
          }}
          disabled={!canAccessUser}
          className={`rounded-2xl border-2 p-12 text-center transition-all flex flex-col items-center gap-6 w-full max-w-[340px] min-h-[280px] ${
            canAccessUser
              ? 'border-slate-800 bg-white hover:shadow-lg hover:border-slate-900 cursor-pointer'
              : 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-60'
          }`}
        >
          <div className={`w-28 h-28 rounded-2xl flex items-center justify-center ${canAccessUser ? 'bg-slate-900 text-white' : 'bg-gray-300 text-gray-500'}`}>
            <User className="w-14 h-14" />
          </div>
          <h3 className="text-2xl font-semibold text-gray-900">Usuário</h3>
          <p className="text-base text-gray-600">
            {canAccessUser ? 'Área do cobrador: metas, fila e regras' : 'Sem permissão de acesso'}
          </p>
          {!canAccessUser && <Lock className="w-5 h-5 text-gray-400" />}
        </button>
      </div>
    </div>
  );
}
