import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Search, FileText, Calendar, Pin, X, CheckSquare, MoreHorizontal, Edit, Trash2, History, Layers, RefreshCw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';
import {
  ProjectTabCard,
  ProjectTabToolbar,
  projectTabPillClass,
} from '@/components/layout/ProjectTabToolbar';
import { notesService } from '@/services/notes.service';
import { useAuthGuard } from '@/hooks/useAuthGuard';

const STYLES = {
  section: clsx(DesignTokens.border.radiusLarge, 'border-0', DesignTokens.bg.primary, DesignTokens.card.padding, 'shadow-xl', DesignTokens.animation.transition),
  label: clsx(DesignTokens.typography.label, DesignTokens.text.secondary),
  body: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'leading-relaxed'),
  muted: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  small: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary),
  input: clsx(DesignTokens.form.control, DesignTokens.typography.bodySmall, DesignTokens.animation.transition),
};

type Relevancia = 'ALTA' | 'MEDIA' | 'BAIXA';

interface Note {
  id: string;
  titulo: string;
  conteudo: string;
  autor: { id: string; name: string; picture?: string | null };
  criadoEm: string;
  atualizadoEm: string;
  pinned: boolean;
  categoria?: string;
  taskId?: string;
  taskTitulo?: string;
  relevancia: Relevancia;
}


const CATEGORIAS = ['Todas', 'Reunião', 'Kickoff', 'Feedback', 'Decisão', 'Outros'];

interface NotasTabProps {
  projectId: string;
  onShowHistory?: () => void;
}

export function NotasTab({ projectId, onShowHistory }: NotasTabProps) {
  const { user } = useAuthGuard();
  const [searchParams] = useSearchParams();
  const autorFilter = searchParams.get('autor');
  
  const [search, setSearch] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todas');
  const [notes, setNotes] = useState<Note[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [showNewNote, setShowNewNote] = useState(false);
  const [newNote, setNewNote] = useState({ titulo: '', conteudo: '', categoria: '', relevancia: '' as Relevancia | '' });
  const [savingNote, setSavingNote] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [showEditNote, setShowEditNote] = useState(false);
  const [editNote, setEditNote] = useState<Note | null>(null);

  // Carregar notas da API
  useEffect(() => {
    if (!projectId) return;
    setLoadingNotes(true);
    notesService.listar(projectId)
      .then((res) => {
        const data = res.data.data ?? [];
        setNotes(data.map((n) => ({
          id: n.id,
          titulo: n.titulo,
          conteudo: n.conteudo,
          autor: { id: n.autor.id, name: n.autor.name ?? 'Usuário', picture: n.autor.picture },
          criadoEm: n.criadoEm,
          atualizadoEm: n.atualizadoEm,
          pinned: n.pinned,
          categoria: n.categoria ?? undefined,
          relevancia: n.relevancia as Relevancia,
        })));
      })
      .catch(() => toast.error('Erro ao carregar notas'))
      .finally(() => setLoadingNotes(false));
  }, [projectId]);

  const filteredNotes = notes.filter((n) => {
    const matchSearch = n.titulo.toLowerCase().includes(search.toLowerCase()) ||
      n.conteudo.toLowerCase().includes(search.toLowerCase());
    const matchCategoria = categoriaAtiva === 'Todas' || n.categoria === categoriaAtiva;
    const matchAutor = !autorFilter || n.autor.id === autorFilter;
    return matchSearch && matchCategoria && matchAutor;
  });

  const pinnedNotes = filteredNotes.filter((n) => n.pinned);
  const otherNotes = filteredNotes.filter((n) => !n.pinned);

  const handleCreateNote = async () => {
    if (!newNote.titulo.trim() || !newNote.relevancia) return;
    setSavingNote(true);
    try {
      const res = await notesService.criar(projectId, {
        titulo: newNote.titulo.trim(),
        conteudo: newNote.conteudo.trim(),
        categoria: newNote.categoria || null,
        relevancia: newNote.relevancia as Relevancia,
      });
      const n = res.data.data;
      setNotes([{
        id: n.id,
        titulo: n.titulo,
        conteudo: n.conteudo,
        autor: { id: n.autor.id, name: n.autor.name ?? user?.name ?? 'Você', picture: n.autor.picture },
        criadoEm: n.criadoEm,
        atualizadoEm: n.atualizadoEm,
        pinned: n.pinned,
        categoria: n.categoria ?? undefined,
        relevancia: n.relevancia as Relevancia,
      }, ...notes]);
      setNewNote({ titulo: '', conteudo: '', categoria: '', relevancia: '' });
      setShowNewNote(false);
      toast.success('Nota criada.');
    } catch {
      toast.error('Erro ao criar nota.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleTogglePin = async (noteId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const note = notes.find(n => n.id === noteId);
    if (!note) return;
    const newPinned = !note.pinned;
    // Optimistic update
    setNotes(notes.map(n => n.id === noteId ? { ...n, pinned: newPinned } : n));
    if (selectedNote?.id === noteId) setSelectedNote({ ...selectedNote, pinned: newPinned });
    if (editNote?.id === noteId) setEditNote({ ...editNote, pinned: newPinned });
    try {
      await notesService.atualizar(projectId, noteId, { pinned: newPinned });
    } catch {
      // Reverter
      setNotes(notes.map(n => n.id === noteId ? { ...n, pinned: !newPinned } : n));
      toast.error('Erro ao fixar nota.');
    }
  };

  const handleEditNote = (note: Note) => {
    setEditNote({ ...note });
    setShowEditNote(true);
    setSelectedNote(null);
  };

  const handleSaveEdit = async () => {
    if (!editNote || !editNote.titulo.trim()) return;
    setSavingNote(true);
    try {
      await notesService.atualizar(projectId, editNote.id, {
        titulo: editNote.titulo.trim(),
        conteudo: editNote.conteudo.trim(),
        categoria: editNote.categoria || null,
        relevancia: editNote.relevancia as Relevancia,
        pinned: editNote.pinned,
      });
      const updatedNote = { ...editNote, atualizadoEm: new Date().toISOString() };
      setNotes(notes.map(n => n.id === editNote.id ? updatedNote : n));
      if (selectedNote?.id === editNote.id) setSelectedNote(updatedNote);
      setShowEditNote(false);
      setEditNote(null);
      toast.success('Nota atualizada.');
    } catch {
      toast.error('Erro ao salvar nota.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta nota?')) return;
    try {
      await notesService.excluir(projectId, noteId);
      setNotes(notes.filter(n => n.id !== noteId));
      if (selectedNote?.id === noteId) setSelectedNote(null);
      if (editNote?.id === noteId) { setShowEditNote(false); setEditNote(null); }
      toast.success('Nota excluída.');
    } catch {
      toast.error('Erro ao excluir nota.');
    }
  };

  const pt = DesignTokens.projectTab;

  return (
    <div className={DesignTokens.spacing.section}>
      <ProjectTabCard>
        <ProjectTabToolbar
          topRow={
            <>
              <button
                type="button"
                onClick={() => setShowNewNote(true)}
                className={clsx(
                  pt.pill,
                  DesignTokens.bg.dark,
                  DesignTokens.text.white,
                  'shadow-md hover:opacity-95'
                )}
              >
                <Plus className="h-4 w-4 flex-shrink-0" />
                <span>Nova nota</span>
              </button>
              {CATEGORIAS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaAtiva(cat)}
                  className={projectTabPillClass(categoriaAtiva === cat)}
                >
                  {cat === 'Todas' ? (
                    <Layers
                      className={clsx(
                        'h-4 w-4 flex-shrink-0',
                        categoriaAtiva === cat ? 'text-white' : DesignTokens.text.secondary
                      )}
                    />
                  ) : (
                    <FileText
                      className={clsx(
                        'h-4 w-4 flex-shrink-0',
                        categoriaAtiva === cat ? 'text-white' : DesignTokens.text.secondary
                      )}
                    />
                  )}
                  <span className="truncate">{cat}</span>
                </button>
              ))}
            </>
          }
          searchPlaceholder="Buscar nota..."
          searchValue={search}
          onSearchChange={setSearch}
          searchAriaLabel="Buscar nota"
          trailing={
            onShowHistory ? (
              <button
                type="button"
                onClick={onShowHistory}
                className={pt.iconBtn}
                title="Ver histórico de alterações"
                aria-label="Ver histórico de alterações"
              >
                <History className="h-4 w-4" />
              </button>
            ) : undefined
          }
        />

        {/* Loading */}
      {loadingNotes && (
        <div className="flex items-center justify-center py-12 gap-2 text-zinc-400">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span className={STYLES.muted}>Carregando notas...</span>
        </div>
      )}

        {/* Notas fixadas */}
      {!loadingNotes && pinnedNotes.length > 0 && (
        <div className="mb-6">
          <h3 className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.secondary, 'mb-3 flex items-center', DesignTokens.spacing.gapSmall)}>
            <Pin className={clsx('h-4 w-4', DesignTokens.text.warning)} />
            Fixadas
          </h3>
          <div className={clsx('grid grid-cols-1 md:grid-cols-3', DesignTokens.spacing.gap)}>
            {pinnedNotes.map((note) => (
              <NoteCard 
                key={note.id} 
                note={note} 
                onTogglePin={handleTogglePin}
                onEdit={handleEditNote}
                onDelete={handleDeleteNote}
                onClick={() => setSelectedNote(note)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Outras notas */}
      {!loadingNotes && otherNotes.length > 0 && (
        <div>
          {pinnedNotes.length > 0 && (
            <h3 className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.secondary, 'mb-3')}>Outras notas</h3>
          )}
          <div className={clsx('grid grid-cols-1 md:grid-cols-3', DesignTokens.spacing.gap)}>
            {otherNotes.map((note) => (
              <NoteCard 
                key={note.id} 
                note={note}
                onTogglePin={handleTogglePin}
                onEdit={handleEditNote}
                onDelete={handleDeleteNote}
                onClick={() => setSelectedNote(note)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loadingNotes && filteredNotes.length === 0 && (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
          <p className={STYLES.muted}>Nenhuma nota encontrada.</p>
          <button
            onClick={() => setShowNewNote(true)}
            className={clsx(DesignTokens.button.secondary, DesignTokens.typography.bodySmall, 'font-medium', 'mt-4 inline-flex items-center gap-2')}
          >
            <Plus className="h-4 w-4" />
            Criar primeira nota
          </button>
        </div>
      )}
      </ProjectTabCard>

      {/* Modal Nova Nota */}
      {showNewNote && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
            <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'shadow-2xl w-full max-w-lg')}>
              <div className={clsx('flex items-center justify-between p-6 bg-zinc-50/80')}>
              <h2 className={clsx(DesignTokens.typography.modalTitle, DesignTokens.text.primary)}>Nova Nota</h2>
              <button
                onClick={() => setShowNewNote(false)}
                className={clsx('p-2', DesignTokens.border.radius, 'hover:bg-zinc-100', DesignTokens.text.tertiary, DesignTokens.animation.transition)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={clsx('p-6', DesignTokens.spacing.section)}>
              <div>
                <label className={STYLES.label}>Título *</label>
                <input
                  type="text"
                  value={newNote.titulo}
                  onChange={(e) => setNewNote({ ...newNote, titulo: e.target.value })}
                  className={clsx(STYLES.input, 'mt-1')}
                  placeholder="Título da nota"
                />
              </div>
              <div>
                <label className={STYLES.label}>Conteúdo</label>
                <textarea
                  value={newNote.conteudo}
                  onChange={(e) => setNewNote({ ...newNote, conteudo: e.target.value })}
                  className={clsx(STYLES.input, 'mt-1 resize-none')}
                  rows={5}
                  placeholder="Escreva sua nota..."
                />
              </div>
              <div>
                <label className={STYLES.label}>Categoria</label>
                <select
                  value={newNote.categoria}
                  onChange={(e) => setNewNote({ ...newNote, categoria: e.target.value })}
                  className={clsx(STYLES.input, 'mt-1')}
                >
                  <option value="">Selecione...</option>
                  {CATEGORIAS.filter(c => c !== 'Todas').map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STYLES.label}>Relevância *</label>
                <select
                  value={newNote.relevancia}
                  onChange={(e) => setNewNote({ ...newNote, relevancia: e.target.value as Relevancia | '' })}
                  className={clsx(STYLES.input, 'mt-1')}
                  required
                >
                  <option value="">Selecione...</option>
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Média</option>
                  <option value="BAIXA">Baixa</option>
                </select>
              </div>
            </div>
            <div className={clsx('flex items-center justify-end p-6 bg-zinc-50/60', DesignTokens.spacing.gapSmall)}>
              <button
                onClick={() => setShowNewNote(false)}
                className={clsx(DesignTokens.button.secondary, DesignTokens.typography.bodySmall, 'font-medium')}
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateNote}
                disabled={!newNote.titulo.trim() || !newNote.relevancia || savingNote}
                className={clsx('px-4 py-2 flex items-center gap-2', DesignTokens.border.radius, DesignTokens.bg.dark, DesignTokens.text.white, DesignTokens.typography.bodySmall, 'font-medium hover:bg-zinc-800', DesignTokens.animation.transition, 'disabled:opacity-50')}
              >
                {savingNote && <RefreshCw className="h-3 w-3 animate-spin" />}
                {savingNote ? 'Salvando...' : 'Criar nota'}
              </button>
            </div>
            </div>
          </div>
        </div>
        , document.body
      )}

      {/* Modal Editar Nota */}
      {showEditNote && editNote && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
              <div className="flex items-center justify-between p-6 bg-zinc-50/80">
              <h2 className="text-lg font-semibold text-zinc-900">Editar Nota</h2>
              <button
                onClick={() => {
                  setShowEditNote(false);
                  setEditNote(null);
                }}
                className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className={STYLES.label}>Título *</label>
                <input
                  type="text"
                  value={editNote.titulo}
                  onChange={(e) => setEditNote({ ...editNote, titulo: e.target.value })}
                  className={clsx(STYLES.input, 'mt-1')}
                  placeholder="Título da nota"
                />
              </div>
              <div>
                <label className={STYLES.label}>Conteúdo</label>
                <textarea
                  value={editNote.conteudo}
                  onChange={(e) => setEditNote({ ...editNote, conteudo: e.target.value })}
                  className={clsx(STYLES.input, 'mt-1 resize-none')}
                  rows={5}
                  placeholder="Escreva sua nota..."
                />
              </div>
              <div>
                <label className={STYLES.label}>Categoria</label>
                <select
                  value={editNote.categoria || ''}
                  onChange={(e) => setEditNote({ ...editNote, categoria: e.target.value || undefined })}
                  className={clsx(STYLES.input, 'mt-1')}
                >
                  <option value="">Selecione...</option>
                  {CATEGORIAS.filter(c => c !== 'Todas').map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STYLES.label}>Relevância *</label>
                <select
                  value={editNote.relevancia}
                  onChange={(e) => setEditNote({ ...editNote, relevancia: e.target.value as Relevancia })}
                  className={clsx(STYLES.input, 'mt-1')}
                  required
                >
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Média</option>
                  <option value="BAIXA">Baixa</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 p-6 bg-zinc-50/60">
              <button
                onClick={() => {
                  setShowEditNote(false);
                  setEditNote(null);
                }}
                className={clsx(DesignTokens.button.secondary, 'text-sm font-medium')}
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={!editNote.titulo.trim()}
                className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                Salvar alterações
              </button>
            </div>
            </div>
          </div>
        </div>
        , document.body
      )}

      {/* Modal Visualizar Nota */}
      {selectedNote && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 bg-gradient-to-r from-zinc-50/90 to-white">
              <div className="flex items-center gap-3 flex-wrap">
                {(() => {
                  const getRelevanciaLabel = (relevancia: Relevancia) => {
                    switch (relevancia) {
                      case 'ALTA':
                        return { text: 'Alta', color: 'bg-red-100 text-red-700 border-0 shadow-sm' };
                      case 'MEDIA':
                        return { text: 'Média', color: 'bg-yellow-100 text-yellow-700 border-0 shadow-sm' };
                      case 'BAIXA':
                        return { text: 'Baixa', color: 'bg-green-100 text-green-700 border-0 shadow-sm' };
                      default:
                        return { text: '', color: '' };
                    }
                  };
                  const relevanciaLabel = getRelevanciaLabel(selectedNote.relevancia);
                  return relevanciaLabel.text ? (
                    <span className={clsx('px-3 py-1 rounded-full text-sm font-semibold', relevanciaLabel.color)}>
                      Relevância: {relevanciaLabel.text}
                    </span>
                  ) : null;
                })()}
                {selectedNote.categoria && (
                  <span className="px-3 py-1 rounded-full bg-zinc-100 text-sm font-medium text-zinc-700">
                    {selectedNote.categoria}
                  </span>
                )}
                {selectedNote.taskId && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-sm font-medium text-blue-700">
                    <CheckSquare className="h-3.5 w-3.5" />
                    {selectedNote.taskTitulo}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => handleTogglePin(selectedNote.id, e)}
                  className={clsx(
                    'p-2 rounded-xl transition-colors',
                    selectedNote.pinned 
                      ? 'bg-amber-100 text-amber-600 hover:bg-amber-200' 
                      : 'hover:bg-zinc-100 text-zinc-500'
                  )}
                  title={selectedNote.pinned ? 'Desfixar' : 'Fixar'}
                >
                  <Pin className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setSelectedNote(null)}
                  className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <h2 className="text-xl font-semibold text-zinc-900 mb-4">{selectedNote.titulo}</h2>
              <div className="prose prose-zinc max-w-none">
                <p className="text-zinc-700 whitespace-pre-wrap leading-relaxed">{selectedNote.conteudo}</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-6 bg-zinc-50/80">
              <div className="flex items-center gap-3">
                <Avatar src={selectedNote.autor.picture} initials={selectedNote.autor.name.slice(0, 2).toUpperCase()} size="sm" />
                <div>
                  <p className="text-sm font-medium text-zinc-900">{selectedNote.autor.name}</p>
                  <p className="text-xs text-zinc-500">
                    {new Date(selectedNote.criadoEm).toLocaleDateString('pt-BR', { 
                      day: '2-digit', 
                      month: 'long', 
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedNote(null)}
                className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
              >
                Fechar
              </button>
            </div>
            </div>
          </div>
        </div>
        , document.body
      )}
    </div>
  );
}

interface NoteCardProps {
  note: Note;
  onTogglePin: (id: string, e?: React.MouseEvent) => void;
  onEdit: (note: Note) => void;
  onDelete: (id: string) => void;
  onClick: () => void;
}

function NoteCard({ note, onTogglePin, onEdit, onDelete, onClick }: NoteCardProps) {
  const [showMenu, setShowMenu] = useState(false);

  const getRelevanciaColor = (relevancia: Relevancia) => {
    switch (relevancia) {
      case 'ALTA':
        return 'bg-red-50/80 border-0 shadow-md';
      case 'MEDIA':
        return 'bg-yellow-50/80 border-0 shadow-md';
      case 'BAIXA':
        return 'bg-green-50/80 border-0 shadow-md';
      default:
        return 'bg-white border-0 shadow-md';
    }
  };

  const getRelevanciaLabel = (relevancia: Relevancia) => {
    switch (relevancia) {
      case 'ALTA':
        return { text: 'Alta', color: 'bg-red-100 text-red-700 border-0 shadow-sm' };
      case 'MEDIA':
        return { text: 'Média', color: 'bg-yellow-100 text-yellow-700 border-0 shadow-sm' };
      case 'BAIXA':
        return { text: 'Baixa', color: 'bg-green-100 text-green-700 border-0 shadow-sm' };
      default:
        return { text: '', color: '' };
    }
  };

  const relevanciaLabel = getRelevanciaLabel(note.relevancia);

  return (
    <div 
      onClick={onClick}
      className={clsx(
        DesignTokens.border.radiusLarge, 'border-0 p-5 shadow-lg hover:shadow-xl', DesignTokens.animation.transition, 'cursor-pointer group',
        'flex flex-col h-full min-h-[280px]',
        getRelevanciaColor(note.relevancia)
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {relevanciaLabel.text && (
            <span className={clsx('px-2 py-0.5 rounded-full text-xs font-semibold', relevanciaLabel.color)}>
              Relevância: {relevanciaLabel.text}
            </span>
          )}
          {note.categoria && (
            <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-xs font-medium text-zinc-700">
              {note.categoria}
            </span>
          )}
          {note.taskId && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-xs font-medium text-blue-700">
              <CheckSquare className="h-3 w-3" />
              Task
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(note.id, e);
            }}
            className={clsx(
              'p-1.5 rounded-lg transition-all duration-200',
              note.pinned 
                ? 'bg-amber-100 text-amber-500' 
                : 'hover:bg-zinc-100 text-zinc-400 opacity-0 group-hover:opacity-100'
            )}
            title={note.pinned ? 'Desfixar' : 'Fixar'}
          >
            <Pin className="h-4 w-4" />
          </button>
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 opacity-0 group-hover:opacity-100 transition-all duration-200"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 top-8 bg-white rounded-xl border-0 shadow-xl py-1 z-20 min-w-[140px]">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(note);
                      setShowMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors"
                  >
                    <Edit className="h-4 w-4" /> Editar
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(note.id);
                      setShowMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" /> Remover
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        <h3 className={clsx(DesignTokens.typography.body, 'font-semibold', DesignTokens.text.primary, 'mb-2 line-clamp-2')}>{note.titulo}</h3>
        <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'line-clamp-3 mb-4 flex-1')}>{note.conteudo}</p>
        {note.taskTitulo && (
          <p className="text-xs text-blue-600 mb-3 truncate">
            📋 {note.taskTitulo}
          </p>
        )}
      </div>
      <div className={clsx('flex items-center justify-between mt-auto pt-3', DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
        <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
          <Avatar src={note.autor.picture} initials={note.autor.name.slice(0, 2).toUpperCase()} size="sm" />
          <span className="font-medium">{note.autor.name}</span>
        </div>
        <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
          <Calendar className="h-3 w-3" />
          {new Date(note.criadoEm).toLocaleDateString('pt-BR')}
        </div>
      </div>
    </div>
  );
}
