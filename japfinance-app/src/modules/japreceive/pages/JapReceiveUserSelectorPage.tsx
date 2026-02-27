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
          className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-gray-200 hover:border-gray-400 hover:bg-gray-50 text-gray-600 hover:text-gray-900 transition-colors shrink-0"
          title="Voltar para Cobrança"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Área do usuário</h2>
          <p className="text-gray-600 mt-1">Selecione o cobrador para visualizar a tela dele</p>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-slate-500" />
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && cobradores.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center text-gray-600">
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
              className="flex items-center gap-4 rounded-xl border-2 border-gray-200 bg-white p-6 text-left hover:border-slate-400 hover:shadow-md transition-all"
            >
              <div className="w-12 h-12 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{c.name}</p>
                <p className="text-sm text-gray-500 truncate">{c.email}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
