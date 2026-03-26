import React, { useState } from 'react';
import { Search, Send, FileText } from 'lucide-react';
import { MOCK_NOTES } from '@/data/mockProject';

export const NotasTab: React.FC = () => {
  const [noteType, setNoteType] = useState('project_notes');
  const [visibility, setVisibility] = useState('all');
  const [search, setSearch] = useState('');

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className="text-xs font-medium text-japhub-gray-medium block mb-1">Tipo de nota</label>
            <select
              value={noteType}
              onChange={(e) => setNoteType(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-japhub-text"
            >
              <option value="project_notes">Notas do projeto</option>
              <option value="meeting">Reunião</option>
              <option value="decision">Decisão</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-japhub-gray-medium block mb-1">Visibilidade</label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-japhub-text"
            >
              <option value="all">Todas</option>
              <option value="team">Time</option>
              <option value="private">Privado</option>
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="text-xs font-medium text-japhub-gray-medium block mb-1">Buscar</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-medium" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nas notas..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Feed de notas */}
      <div className="space-y-4">
        {MOCK_NOTES.map((n) => (
          <div key={n.id} className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-japhub-gray-light flex items-center justify-center text-sm font-semibold text-japhub-gray-dark flex-shrink-0">
                {n.authorName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-japhub-text">{n.authorName}</p>
                <p className="text-xs text-japhub-gray-medium">{new Date(n.createdAt).toLocaleString('pt-BR')}</p>
                <p className="text-sm text-japhub-text mt-2 whitespace-pre-wrap">{n.content}</p>
                {n.attachments && n.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {n.attachments.map((a) => (
                      <a
                        key={a.id}
                        href={a.url}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-sm text-japhub-gray-dark hover:bg-gray-200"
                      >
                        <FileText className="w-4 h-4" />
                        {a.name}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Nova nota */}
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-japhub-text mb-3">Nova nota</h3>
        <p className="text-xs text-japhub-gray-medium mb-2">
          Digite uma nota, mencione @nome, @time ou @cliente ou cole uma imagem.
        </p>
        <textarea
          placeholder="Sem notas."
          className="w-full min-h-[120px] border border-gray-200 rounded-xl p-3 text-sm placeholder:text-gray-400"
          rows={4}
        />
        <div className="flex justify-between items-center mt-2">
          <div className="flex gap-1 text-japhub-gray-medium">
            <button type="button" className="p-1.5 rounded hover:bg-gray-100">B</button>
            <button type="button" className="p-1.5 rounded hover:bg-gray-100">I</button>
            <button type="button" className="p-1.5 rounded hover:bg-gray-100">@</button>
            <button type="button" className="p-1.5 rounded hover:bg-gray-100">📎</button>
          </div>
          <button type="button" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium">
            <Send className="w-4 h-4" />
            Enviar
          </button>
        </div>
        <p className="text-xs text-japhub-gray-medium mt-2">Política de Dados Sensíveis</p>
      </div>
    </div>
  );
};
