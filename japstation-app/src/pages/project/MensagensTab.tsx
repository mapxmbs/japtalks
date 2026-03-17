import React, { useState } from 'react';
import { Search, AtSign, Send } from 'lucide-react';

export const MensagensTab: React.FC = () => {
  const [message, setMessage] = useState('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Canais e menções */}
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-medium" />
          <input
            type="text"
            placeholder="Pesquisar canais de projeto e tarefa"
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm"
          />
        </div>
        <div className="mb-6">
          <p className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider mb-2">Projeto</p>
          <p className="text-sm font-medium text-japhub-text">Canal do projeto</p>
        </div>
        <div>
          <p className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider mb-2 flex items-center gap-1">
            <AtSign className="w-3.5 h-3.5" />
            Menções não lidas
          </p>
          <p className="text-sm text-japhub-gray-medium">Nenhuma menção não lida. Você está em dia!</p>
        </div>
        <div className="mt-6 pt-4 border-t border-gray-200">
          <p className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider mb-2">Atividade recente</p>
          <p className="text-sm text-japhub-gray-medium">Nenhuma atividade de mensagem recente.</p>
        </div>
      </div>

      {/* Área de mensagem */}
      <div className="lg:col-span-2 bg-white rounded-2xl shadow-md border border-gray-200 p-6 flex flex-col">
        <p className="text-sm text-japhub-gray-medium mb-4">
          Canal: <span className="font-medium text-japhub-text">Projeto</span>
        </p>
        <div className="flex-1 min-h-[200px] rounded-xl border border-dashed border-gray-200 flex items-center justify-center mb-6 text-japhub-gray-medium text-sm">
          Thread de mensagens (em construção)
        </div>
        <div className="border-t border-gray-200 pt-4">
          <p className="text-xs text-japhub-gray-medium mb-2">
            Use @nome para mencionar. Shift+Enter para nova linha.
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Mensagem no projeto..."
            className="w-full min-h-[100px] border border-gray-200 rounded-xl p-3 text-sm placeholder:text-gray-400 resize-y"
            rows={3}
          />
          <div className="flex justify-between items-center mt-2">
            <div className="flex gap-2 text-japhub-gray-medium">
              <button type="button" className="p-1.5 rounded hover:bg-gray-100" title="Negrito">B</button>
              <button type="button" className="p-1.5 rounded hover:bg-gray-100" title="Itálico">I</button>
              <button type="button" className="p-1.5 rounded hover:bg-gray-100" title="Menção">@</button>
              <button type="button" className="p-1.5 rounded hover:bg-gray-100" title="Anexar">📎</button>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium"
            >
              <Send className="w-4 h-4" />
              Enviar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
