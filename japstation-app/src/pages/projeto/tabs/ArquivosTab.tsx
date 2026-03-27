import React, { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Upload, FolderPlus, FileText, FileImage, FileCode, FileArchive, Folder, MoreHorizontal, Download, Trash2, Grid, List, ChevronRight, Edit, X, Save, History } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';
import {
  ProjectTabCard,
  ProjectTabToolbar,
  projectTabPillClass,
} from '@/components/layout/ProjectTabToolbar';

const STYLES = {
  section: clsx(DesignTokens.border.radiusLarge, 'border-0', DesignTokens.bg.primary, DesignTokens.card.padding, 'shadow-xl', DesignTokens.animation.transition),
  label: clsx(DesignTokens.typography.label, DesignTokens.text.secondary),
  body: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'leading-relaxed'),
  muted: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  small: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary),
};

type FileType = 'documento' | 'imagem' | 'codigo' | 'arquivo' | 'pasta';

interface FileItem {
  id: string;
  nome: string;
  tipo: FileType;
  tamanho?: string;
  autor: { id: string; name: string };
  criadoEm: string;
  pasta?: string;
}

const MOCK_FILES: FileItem[] = [
  { id: '1', nome: 'Documentação', tipo: 'pasta', autor: { id: 'u1', name: 'Maria Silva' }, criadoEm: '2026-03-01T10:00:00Z' },
  { id: '2', nome: 'Design', tipo: 'pasta', autor: { id: 'u3', name: 'Ana Costa' }, criadoEm: '2026-03-02T11:00:00Z' },
  { id: '3', nome: 'requisitos-funcionais.pdf', tipo: 'documento', tamanho: '2.4 MB', autor: { id: 'u1', name: 'Maria Silva' }, criadoEm: '2026-03-05T14:00:00Z', pasta: 'Documentação' },
  { id: '4', nome: 'arquitetura-sistema.pdf', tipo: 'documento', tamanho: '1.8 MB', autor: { id: 'u2', name: 'João Santos' }, criadoEm: '2026-03-06T09:00:00Z', pasta: 'Documentação' },
  { id: '5', nome: 'wireframe-login.png', tipo: 'imagem', tamanho: '456 KB', autor: { id: 'u3', name: 'Ana Costa' }, criadoEm: '2026-03-07T16:00:00Z', pasta: 'Design' },
  { id: '6', nome: 'prototipo-dashboard.fig', tipo: 'arquivo', tamanho: '12.3 MB', autor: { id: 'u3', name: 'Ana Costa' }, criadoEm: '2026-03-08T10:00:00Z', pasta: 'Design' },
  { id: '7', nome: 'config-ambiente.md', tipo: 'codigo', tamanho: '4 KB', autor: { id: 'u2', name: 'João Santos' }, criadoEm: '2026-03-03T08:00:00Z' },
  { id: '8', nome: 'backup-db-20260310.zip', tipo: 'arquivo', tamanho: '45.2 MB', autor: { id: 'u1', name: 'Maria Silva' }, criadoEm: '2026-03-10T12:00:00Z' },
];

const FILE_ICONS: Record<FileType, React.ElementType> = {
  pasta: Folder,
  documento: FileText,
  imagem: FileImage,
  codigo: FileCode,
  arquivo: FileArchive,
};

const FILE_COLORS: Record<FileType, string> = {
  pasta: 'text-amber-500 bg-amber-50',
  documento: 'text-blue-500 bg-blue-50',
  imagem: 'text-emerald-500 bg-emerald-50',
  codigo: 'text-violet-500 bg-violet-50',
  arquivo: 'text-zinc-500 bg-zinc-100',
};

interface ArquivosTabProps {
  projectId: string;
  onShowHistory?: () => void;
}

type ViewMode = 'grid' | 'lista';

export function ArquivosTab({ projectId, onShowHistory }: ArquivosTabProps) {
  const [searchParams] = useSearchParams();
  const autorFilter = searchParams.get('autor');
  
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('grid');
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [files, setFiles] = useState<FileItem[]>(MOCK_FILES);
  const [draggedItem, setDraggedItem] = useState<FileItem | null>(null);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null); // ID da pasta sobre a qual está arrastando
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingFile, setEditingFile] = useState<string | null>(null);
  const [editFileName, setEditFileName] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Aplicar filtro de autor quando vier da URL
  useEffect(() => {
    if (autorFilter) {
      // O filtro será aplicado no filteredFiles
    }
  }, [autorFilter]);

  const filteredFiles = files.filter((f) => {
    const matchSearch = f.nome.toLowerCase().includes(search.toLowerCase());
    const matchFolder = currentFolder === null
      ? !f.pasta || f.tipo === 'pasta'
      : f.pasta === currentFolder;
    const matchAutor = !autorFilter || f.autor.id === autorFilter;
    return matchSearch && matchFolder && matchAutor;
  });

  const handleDragStart = (e: React.DragEvent, file: FileItem) => {
    setDraggedItem(file);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, folderId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (folderId) {
      setDragOverFolder(folderId);
    }
  };

  const handleDragLeave = () => {
    setDragOverFolder(null);
  };

  const handleDrop = (e: React.DragEvent, targetFolderId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (draggedItem && targetFolderId && draggedItem.id !== targetFolderId) {
      // Encontrar a pasta de destino pelo ID
      const targetFolder = files.find(f => f.id === targetFolderId && f.tipo === 'pasta');
      
      if (targetFolder) {
        // Prevenir loops: verificar se a pasta de destino é uma subpasta da pasta que está sendo arrastada
        const isSubfolder = (parentFolderName: string, checkFolderId: string): boolean => {
          const checkFolder = files.find(f => f.id === checkFolderId && f.tipo === 'pasta');
          if (!checkFolder) return false;
          
          // Se está diretamente dentro da pasta pai
          if (checkFolder.pasta === parentFolderName) return true;
          
          // Verificar recursivamente se está dentro de alguma subpasta
          if (checkFolder.pasta) {
            const parent = files.find(f => f.nome === checkFolder.pasta && f.tipo === 'pasta');
            return parent ? isSubfolder(parentFolderName, parent.id) : false;
          }
          
          return false;
        };
        
        // Se estiver arrastando uma pasta, verificar se não está tentando colocar dentro de si mesma ou subpasta
        if (draggedItem.tipo === 'pasta') {
          // Não pode mover para dentro de si mesma
          if (targetFolderId === draggedItem.id) {
            alert('Não é possível mover uma pasta para dentro de si mesma.');
            setDraggedItem(null);
            setDragOverFolder(null);
            return;
          }
          
          // Não pode mover para dentro de uma subpasta
          if (isSubfolder(draggedItem.nome, targetFolderId)) {
            alert('Não é possível mover uma pasta para dentro de suas subpastas.');
            setDraggedItem(null);
            setDragOverFolder(null);
            return;
          }
        }
        
        // Mover arquivo/pasta para dentro de outra pasta
        setFiles(files.map(f => 
          f.id === draggedItem.id 
            ? { ...f, pasta: targetFolder.nome }
            : f
        ));
      }
    }
    
    setDraggedItem(null);
    setDragOverFolder(null);
  };

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    const newFolder: FileItem = {
      id: `folder-${Date.now()}`,
      nome: newFolderName.trim(),
      tipo: 'pasta',
      autor: { id: 'u1', name: 'Você' },
      criadoEm: new Date().toISOString(),
      pasta: currentFolder || undefined,
    };
    setFiles([...files, newFolder]);
    setNewFolderName('');
    setShowNewFolderModal(false);
  };

  const handleDelete = (fileId: string) => {
    if (confirm('Tem certeza que deseja excluir este item?')) {
      setFiles(files.filter(f => f.id !== fileId));
    }
  };

  const handleEdit = (file: FileItem) => {
    setEditingFile(file.id);
    setEditFileName(file.nome);
  };

  const handleSaveEdit = () => {
    if (!editingFile || !editFileName.trim()) return;
    setFiles(files.map(f => 
      f.id === editingFile 
        ? { ...f, nome: editFileName.trim() }
        : f
    ));
    setEditingFile(null);
    setEditFileName('');
  };

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement> | React.DragEvent) => {
    const fileList = 'dataTransfer' in e ? e.dataTransfer.files : e.target.files;
    if (!fileList || fileList.length === 0) return;

    Array.from(fileList).forEach((file) => {
      const fileType: FileType = file.type.startsWith('image/') ? 'imagem' :
        file.type === 'application/pdf' ? 'documento' :
        file.name.endsWith('.md') || file.name.endsWith('.js') || file.name.endsWith('.ts') ? 'codigo' :
        'arquivo';
      
      const newFile: FileItem = {
        id: `file-${Date.now()}-${Math.random()}`,
        nome: file.name,
        tipo: fileType,
        tamanho: `${(file.size / 1024).toFixed(1)} KB`,
        autor: { id: 'u1', name: 'Você' },
        criadoEm: new Date().toISOString(),
        pasta: currentFolder || undefined,
      };
      setFiles(prev => [...prev, newFile]);
    });
  }, [currentFolder]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDropZone = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFileUpload(e);
  }, [handleFileUpload]);

  const pt = DesignTokens.projectTab;

  return (
    <div className={clsx(DesignTokens.spacing.section)}>
      {/* Breadcrumb */}
      {currentFolder && (
        <div className={clsx('flex items-center gap-1', DesignTokens.typography.bodySmall, 'mb-2')}>
          <button
            onClick={() => setCurrentFolder(null)}
            className={clsx(DesignTokens.text.secondary, 'hover:text-zinc-900 font-medium', DesignTokens.animation.transition)}
          >
            Arquivos
          </button>
          <ChevronRight className="h-4 w-4 text-zinc-400" />
          <span className={clsx(DesignTokens.text.primary, 'font-semibold')}>{currentFolder}</span>
        </div>
      )}

      <ProjectTabCard>
        <ProjectTabToolbar
          topRow={
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={clsx(
                  pt.pill,
                  DesignTokens.bg.dark,
                  DesignTokens.text.white,
                  'shadow-md hover:opacity-95'
                )}
              >
                <Upload className="h-4 w-4 flex-shrink-0" />
                <span>Enviar arquivos</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNewFolderModal(true)}
                className={projectTabPillClass(false)}
              >
                <FolderPlus
                  className={clsx('h-4 w-4 flex-shrink-0', DesignTokens.text.secondary)}
                />
                <span>Nova pasta</span>
              </button>
            </>
          }
          searchPlaceholder="Buscar arquivo..."
          searchValue={search}
          onSearchChange={setSearch}
          searchAriaLabel="Buscar arquivo"
          trailing={
            <>
              <div className={pt.viewSegment} role="group" aria-label="Visualização">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  className={clsx(
                    pt.viewSegmentBtn,
                    view === 'grid' ? pt.viewSegmentBtnActive : pt.viewSegmentBtnIdle
                  )}
                  title="Grade"
                  aria-pressed={view === 'grid'}
                >
                  <Grid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setView('lista')}
                  className={clsx(
                    pt.viewSegmentBtn,
                    view === 'lista' ? pt.viewSegmentBtnActive : pt.viewSegmentBtnIdle
                  )}
                  title="Lista"
                  aria-pressed={view === 'lista'}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
              {onShowHistory ? (
                <button
                  type="button"
                  onClick={onShowHistory}
                  className={pt.iconBtn}
                  title="Ver histórico de alterações"
                  aria-label="Ver histórico de alterações"
                >
                  <History className="h-4 w-4" />
                </button>
              ) : null}
            </>
          }
        />

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileUpload}
        />

        {/* Área de drop */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDropZone}
        onClick={() => fileInputRef.current?.click()}
        className={clsx(
          DesignTokens.border.radiusLarge, DesignTokens.border.strong, 'border-dashed p-8 text-center', DesignTokens.animation.transition, 'cursor-pointer mb-6',
          dragActive
            ? 'border-zinc-500 bg-zinc-200 border-solid'
            : 'border-zinc-300 bg-zinc-50/50 hover:border-zinc-400 hover:bg-zinc-100'
        )}
      >
        <Upload className={clsx('h-10 w-10', DesignTokens.text.muted, 'mx-auto mb-3')} />
        <p className={STYLES.body}>Arraste arquivos aqui ou clique para fazer upload</p>
        <p className={STYLES.small}>Suporta PDF, imagens, documentos e arquivos compactados</p>
      </div>

      {/* Grid ou Lista de arquivos */}
      {filteredFiles.length === 0 ? (
        <div className="text-center py-12">
          <Folder className={clsx('h-12 w-12', DesignTokens.text.muted, 'mx-auto mb-3')} />
          <p className={STYLES.muted}>Nenhum arquivo encontrado.</p>
        </div>
      ) : view === 'grid' ? (
        <div className={clsx('grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5', DesignTokens.spacing.gap)}>
          {filteredFiles.map((file) => (
            <FileCard
              key={file.id}
              file={file}
              onClick={() => file.tipo === 'pasta' && setCurrentFolder(file.nome)}
              onDragStart={(e) => handleDragStart(e, file)}
              onDragOver={(e) => file.tipo === 'pasta' && handleDragOver(e, file.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => file.tipo === 'pasta' && handleDrop(e, file.id)}
              isDraggedOver={dragOverFolder === file.id && file.tipo === 'pasta'}
              onDelete={() => handleDelete(file.id)}
              onEdit={() => handleEdit(file)}
              isEditing={editingFile === file.id}
              editName={editFileName}
              onEditNameChange={setEditFileName}
              onSaveEdit={handleSaveEdit}
              onCancelEdit={() => {
                setEditingFile(null);
                setEditFileName('');
              }}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200">
                <th className="text-left py-3 px-4 font-semibold text-zinc-700">Nome</th>
                <th className="text-left py-3 px-4 font-semibold text-zinc-700">Tamanho</th>
                <th className="text-left py-3 px-4 font-semibold text-zinc-700">Autor</th>
                <th className="text-left py-3 px-4 font-semibold text-zinc-700">Data</th>
                <th className="w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filteredFiles.map((file) => {
                const Icon = FILE_ICONS[file.tipo];
                const colorClass = FILE_COLORS[file.tipo];
                return (
                  <tr
                    key={file.id}
                    className="border-b border-zinc-100 hover:bg-zinc-50 transition-all duration-200 cursor-pointer group"
                    onClick={() => file.tipo === 'pasta' && setCurrentFolder(file.nome)}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className={clsx('p-2 rounded-lg', colorClass)}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="font-semibold text-zinc-900">{file.nome}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600 font-medium">{file.tamanho ?? '—'}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Avatar initials={file.autor.name.slice(0, 2).toUpperCase()} size="sm" />
                        <span className="text-zinc-700 font-medium">{file.autor.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600 font-medium">
                      {new Date(file.criadoEm).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="relative">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            // TODO: Implementar menu de ações
                          }}
                          className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 opacity-0 group-hover:opacity-100 transition-all duration-200"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      </ProjectTabCard>

      {/* Modal Nova Pasta */}
      {showNewFolderModal && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
            <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'shadow-2xl w-full max-w-md')}>
              <div className={clsx('flex items-center justify-between p-6 bg-zinc-50/80')}>
              <h2 className={clsx(DesignTokens.typography.modalTitle, DesignTokens.text.primary)}>Nova Pasta</h2>
              <button
                onClick={() => {
                  setShowNewFolderModal(false);
                  setNewFolderName('');
                }}
                className={clsx('p-2', DesignTokens.border.radius, 'hover:bg-zinc-100', DesignTokens.text.tertiary, DesignTokens.animation.transition)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={clsx('p-6', DesignTokens.spacing.section)}>
              <div>
                <label className={STYLES.label}>Nome da pasta *</label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFolder();
                    if (e.key === 'Escape') {
                      setShowNewFolderModal(false);
                      setNewFolderName('');
                    }
                  }}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400 transition-all mt-1"
                  placeholder="Nome da pasta"
                  autoFocus
                />
              </div>
            </div>
            <div className={clsx('flex items-center justify-end p-6 bg-zinc-50/60', DesignTokens.spacing.gapSmall)}>
              <button
                onClick={() => {
                  setShowNewFolderModal(false);
                  setNewFolderName('');
                }}
                className={clsx(DesignTokens.button.secondary, DesignTokens.typography.bodySmall, 'font-medium')}
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim()}
                className={clsx('px-4 py-2', DesignTokens.border.radius, DesignTokens.bg.dark, DesignTokens.text.white, DesignTokens.typography.bodySmall, 'font-medium hover:bg-zinc-800', DesignTokens.animation.transition, 'disabled:opacity-50')}
              >
                Criar pasta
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

interface FileCardProps {
  file: FileItem;
  onClick: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: () => void;
  onDrop?: (e: React.DragEvent) => void;
  isDraggedOver?: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
  isEditing?: boolean;
  editName?: string;
  onEditNameChange?: (name: string) => void;
  onSaveEdit?: () => void;
  onCancelEdit?: () => void;
}

function FileCard({ 
  file, 
  onClick, 
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  isDraggedOver,
  onDelete,
  onEdit,
  isEditing,
  editName,
  onEditNameChange,
  onSaveEdit,
  onCancelEdit,
}: FileCardProps) {
  const Icon = FILE_ICONS[file.tipo];
  const colorClass = FILE_COLORS[file.tipo];
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div
      draggable={true}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={clsx(
        DesignTokens.border.radiusLarge, DesignTokens.border.strong, 'p-4 shadow-lg hover:shadow-xl', DesignTokens.animation.transition, 'cursor-pointer group',
        isDraggedOver
          ? 'border-blue-400 bg-blue-50 scale-105'
          : clsx('border-0', DesignTokens.bg.primary, 'shadow-sm'),
        file.tipo === 'pasta' && 'cursor-pointer'
      )}
      onClick={file.tipo === 'pasta' ? onClick : undefined}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={clsx('p-3 rounded-xl', colorClass)}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 opacity-0 group-hover:opacity-100 transition-all duration-200"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-8 bg-white rounded-xl border border-zinc-200 shadow-xl py-1 z-20 min-w-[140px]">
                {file.tipo !== 'pasta' && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenu(false);
                      // TODO: Implementar download
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors"
                  >
                    <Download className="h-4 w-4" /> Baixar
                  </button>
                )}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                    onEdit?.();
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors"
                >
                  <Edit className="h-4 w-4" /> Renomear
                </button>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                    onDelete?.();
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                >
                  <Trash2 className="h-4 w-4" /> Excluir
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {isEditing ? (
        <div className="space-y-2">
          <input
            type="text"
            value={editName || file.nome}
            onChange={(e) => onEditNameChange?.(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSaveEdit?.();
              if (e.key === 'Escape') onCancelEdit?.();
            }}
            className="w-full px-2 py-1 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-400"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
          <div className="flex gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSaveEdit?.();
              }}
              className="flex-1 px-2 py-1 text-xs bg-zinc-900 text-white rounded hover:bg-zinc-800"
            >
              <Save className="h-3 w-3 inline mr-1" />
              Salvar
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCancelEdit?.();
              }}
              className="flex-1 px-2 py-1 text-xs border border-zinc-300 rounded hover:bg-zinc-50"
            >
              <X className="h-3 w-3 inline mr-1" />
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className={clsx('font-semibold', DesignTokens.text.primary, DesignTokens.typography.bodySmall, 'truncate mb-1')}>{file.nome}</p>
          <div className={clsx('flex items-center justify-between', DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
            <span className="font-medium">{file.tamanho ?? 'Pasta'}</span>
            <span>{new Date(file.criadoEm).toLocaleDateString('pt-BR')}</span>
          </div>
        </>
      )}
    </div>
  );
}
