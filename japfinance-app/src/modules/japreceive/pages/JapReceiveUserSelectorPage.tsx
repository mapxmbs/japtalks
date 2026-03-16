import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ArrowLeft, Loader2 } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive';
import { JAPRECEIVE_PAGE_BG } from '../theme';

/**
 * Painel de seleção de cobrador: admin escolhe qual usuário (cobrador) ver.
 * Só é exibido para quem tem canAccessJapReceiveAdmin (ou é admin global).
 */
export function JapReceiveUserSelectorPage() {
  const navigate = useNavigate();
  const [cobradores, setCobradores] = useState<{ id: string; name: string; email: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    japreceiveApi
      .getCobradores()
      .then((list) => {
        if (!cancelled) {
          setCobradores(list);
          setError(null);
        }
      })
      .catch((e: any) => {
        if (!cancelled) {
          setError(e?.response?.data?.message || 'Erro ao carregar cobradores');
          setCobradores([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className={`flex flex-col min-h-screen ${JAPRECEIVE_PAGE_BG} p-8`}>
      <div className="mb-8 flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/japreceive')}
          className="flex items-center justify-center w-10 h-10 rounded-[12px] border-2 border-[#F0EFEE] hover:border-[#827F7F] hover:bg-[#F0EFEE] text-[#827F7F] hover:text-black transition-colors shrink-0"
          title="Voltar para Cobrança"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-[24px] font-semibold text-black">Área do usuário</h2>
          <p className="text-[#827F7F] mt-1">Selecione o cobrador para visualizar a tela dele</p>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-[#827F7F]" />
        </div>
      )}

      {error && (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-4 text-red-800 text-[14px]">
          {error}
        </div>
      )}

      {!loading && !error && cobradores.length === 0 && (
        <div className="rounded-[20px] border border-[#F0EFEE] bg-[#F0EFEE] p-8 text-center text-[#827F7F]">
          Nenhum cobrador encontrado com acesso ao módulo.
        </div>
      )}

      {!loading && !error && cobradores.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cobradores.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(`/japreceive/user/${c.id}`)}
              className="flex items-center gap-4 rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 text-left hover:border-[#827F7F] hover:shadow-lg hover:-translate-y-1 duration-200 transition-all"
            >
              <div className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-black truncate">{c.name}</p>
                <p className="text-[14px] text-[#827F7F] truncate">{c.email}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
