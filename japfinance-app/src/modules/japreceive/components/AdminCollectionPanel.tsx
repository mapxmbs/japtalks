import { Users, FileText, Target, BarChart3 } from 'lucide-react';

export function AdminCollectionPanel() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Painel de Cobrança (Admin)</h2>
        <p className="text-gray-600 mt-2">Visão dos colaboradores, regras, relatórios e régua de cobrança</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg text-center">
          <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileText className="w-10 h-10 text-white" />
          </div>
          <h3 className="font-semibold text-xl text-gray-900 mb-2">Relatórios</h3>
          <p className="text-gray-600 text-sm">Geração de relatórios por módulo e período. Em breve.</p>
        </div>
        <div className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg text-center">
          <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-10 h-10 text-white" />
          </div>
          <h3 className="font-semibold text-xl text-gray-900 mb-2">Gestão de Colaboradores</h3>
          <p className="text-gray-600 text-sm">EPT/EPU e acompanhamento por cobrador. Em breve.</p>
        </div>
        <div className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg text-center">
          <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-10 h-10 text-white" />
          </div>
          <h3 className="font-semibold text-xl text-gray-900 mb-2">Régua de Cobrança</h3>
          <p className="text-gray-600 text-sm">SPC/Régua e fluxo de cobrança. Em breve.</p>
        </div>
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <Target className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-blue-900">Painel completo em construção</h3>
            <p className="text-sm text-blue-800 mt-1">
              O painel administrativo de cobrança (relatórios, gestão por colaborador, régua de cobrança) será integrado em uma próxima etapa. Use as abas Dashboard, Colaboradores, Avisos, Regras, Usuários e Logs para as demais funções.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
