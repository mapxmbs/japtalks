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
        <h2 className="text-[30px] font-semibold text-black">Cobrança</h2>
        <p className="text-[#827F7F] mt-2">Escolha o painel de acordo com sua permissão</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl w-full justify-items-center">
        <button
          type="button"
          onClick={() => canAccessAdmin && navigate('/japreceive/admin')}
          disabled={!canAccessAdmin}
          className={`rounded-[20px] border-2 p-12 text-center transition-all flex flex-col items-center gap-6 w-full max-w-[340px] min-h-[280px] ${
            canAccessAdmin
              ? 'border-black bg-white hover:shadow-lg hover:-translate-y-1 duration-200 hover:border-black cursor-pointer'
              : 'border-[#F0EFEE] bg-[#F0EFEE] cursor-not-allowed opacity-60'
          }`}
        >
          <div className={`w-28 h-28 rounded-[20px] flex items-center justify-center ${canAccessAdmin ? 'bg-black text-white' : 'bg-[#F0EFEE] text-[#827F7F]'}`}>
            <Shield className="w-14 h-14" />
          </div>
          <h3 className="text-[24px] font-semibold text-black">Administrador</h3>
          <p className="text-[16px] text-[#827F7F]">
            {canAccessAdmin ? 'Painel de administração e regras de cobrança' : 'Sem permissão de acesso'}
          </p>
          {!canAccessAdmin && <Lock className="w-5 h-5 text-[#827F7F]" />}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!canAccessUser) return;
            if (canAccessAdmin) navigate('/japreceive/user');
            else navigate('/japreceive/user/me');
          }}
          disabled={!canAccessUser}
          className={`rounded-[20px] border-2 p-12 text-center transition-all flex flex-col items-center gap-6 w-full max-w-[340px] min-h-[280px] ${
            canAccessUser
              ? 'border-black bg-white hover:shadow-lg hover:-translate-y-1 duration-200 hover:border-black cursor-pointer'
              : 'border-[#F0EFEE] bg-[#F0EFEE] cursor-not-allowed opacity-60'
          }`}
        >
          <div className={`w-28 h-28 rounded-[20px] flex items-center justify-center ${canAccessUser ? 'bg-black text-white' : 'bg-[#F0EFEE] text-[#827F7F]'}`}>
            <User className="w-14 h-14" />
          </div>
          <h3 className="text-[24px] font-semibold text-black">Usuário</h3>
          <p className="text-[16px] text-[#827F7F]">
            {canAccessUser ? 'Área do cobrador: metas, fila e regras' : 'Sem permissão de acesso'}
          </p>
          {!canAccessUser && <Lock className="w-5 h-5 text-[#827F7F]" />}
        </button>
      </div>
    </div>
  );
}
