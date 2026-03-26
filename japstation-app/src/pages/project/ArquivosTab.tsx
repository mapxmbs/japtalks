import React from 'react';
import { Upload, Download } from 'lucide-react';
import { MOCK_ATTACHMENTS } from '@/data/mockProject';

export const ArquivosTab: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-text text-sm font-medium hover:bg-gray-50"
        >
          <Upload className="w-4 h-4" />
          Upload
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-text text-sm font-medium hover:bg-gray-50"
        >
          <Download className="w-4 h-4" />
          Baixar tudo
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left py-3 px-4 font-semibold text-japhub-text">Nome</th>
              <th className="text-left py-3 px-4 font-semibold text-japhub-text">Marco</th>
              <th className="text-left py-3 px-4 font-semibold text-japhub-text">Tarefa</th>
              <th className="text-left py-3 px-4 font-semibold text-japhub-text">Adicionado</th>
              <th className="text-left py-3 px-4 font-semibold text-japhub-text">Enviado por</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_ATTACHMENTS.map((a) => (
              <tr key={a.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-3 px-4 font-medium text-japhub-text">{a.name}</td>
                <td className="py-3 px-4 text-japhub-gray-medium">{a.milestoneName ?? '—'}</td>
                <td className="py-3 px-4 text-japhub-gray-medium">{a.taskName ?? '—'}</td>
                <td className="py-3 px-4 text-japhub-gray-medium">{a.addedAt}</td>
                <td className="py-3 px-4 text-japhub-gray-medium">{a.uploadedByName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
