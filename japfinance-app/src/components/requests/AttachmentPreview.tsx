import { useState, useMemo, useEffect, useRef } from 'react';
import { 
  FileText, 
  Download, 
  Eye, 
  Image as ImageIcon, 
  File, 
  X, 
  ChevronLeft, 
  ChevronRight,
  ZoomIn,
  FileSpreadsheet,
  FileCode
} from 'lucide-react';
import { Button } from '../ui/Button';
import { OverlayModal } from '../ui/OverlayModal';
import { filesApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';

interface Attachment {
  id: string;
  originalName?: string;
  filename?: string;
  mimeType?: string;
  size?: number;
  createdAt?: string;
}

interface AttachmentPreviewProps {
  attachments: Attachment[];
  loading?: boolean;
}

type FileCategory = 'image' | 'pdf' | 'document' | 'spreadsheet' | 'other';

const getFileCategory = (mimeType?: string): FileCategory => {
  if (!mimeType) return 'other';
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel') || mimeType.includes('sheet')) return 'spreadsheet';
  if (mimeType.includes('document') || mimeType.includes('word') || mimeType.includes('text')) return 'document';
  return 'other';
};

const getFileIcon = (category: FileCategory, mimeType?: string) => {
  switch (category) {
    case 'image':
      return ImageIcon;
    case 'pdf':
      return FileText;
    case 'spreadsheet':
      return FileSpreadsheet;
    case 'document':
      return FileText;
    default:
      return File;
  }
};

const getCategoryLabel = (category: FileCategory): string => {
  switch (category) {
    case 'image':
      return 'Imagens';
    case 'pdf':
      return 'PDFs';
    case 'spreadsheet':
      return 'Planilhas';
    case 'document':
      return 'Documentos';
    default:
      return 'Outros arquivos';
  }
};

const formatFileSize = (bytes?: number): string => {
  if (!bytes) return 'Tamanho desconhecido';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const AttachmentPreview = ({ attachments, loading = false }: AttachmentPreviewProps) => {
  const [previewFile, setPreviewFile] = useState<Attachment | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [imageThumbnails, setImageThumbnails] = useState<Record<string, string>>({});
  const thumbnailUrlsRef = useRef<Set<string>>(new Set());

  // Agrupar anexos por categoria
  const groupedAttachments = useMemo(() => {
    const groups: Record<FileCategory, Attachment[]> = {
      image: [],
      pdf: [],
      document: [],
      spreadsheet: [],
      other: [],
    };

    attachments.forEach((file) => {
      const category = getFileCategory(file.mimeType);
      groups[category].push(file);
    });

    // Remover categorias vazias
    return Object.entries(groups).filter(([_, files]) => files.length > 0) as [FileCategory, Attachment[]][];
  }, [attachments]);

  // Obter todos os arquivos para navegação no preview
  const allPreviewableFiles = useMemo(() => {
    return attachments.filter(
      (file) => file.mimeType?.startsWith('image/') || file.mimeType === 'application/pdf'
    );
  }, [attachments]);

  const handlePreview = async (file: Attachment) => {
    if (!file.mimeType?.startsWith('image/') && file.mimeType !== 'application/pdf') {
      handleDownload(file.id, file.originalName || file.filename || 'arquivo');
      return;
    }

    try {
      setLoadingPreview(true);
      const index = allPreviewableFiles.findIndex((f) => f.id === file.id);
      setPreviewIndex(index >= 0 ? index : 0);
      setPreviewFile(file);

      const blob = await filesApi.downloadFile(file.id);
      const url = window.URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (error) {
      console.error('Erro ao carregar preview:', error);
      toast.error('Erro ao carregar preview do arquivo');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownload = async (fileId: string, filename: string) => {
    if (downloadingFileId === fileId) return;
    try {
      setDownloadingFileId(fileId);
      const blob = await filesApi.downloadFile(fileId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Arquivo baixado com sucesso');
    } catch (error) {
      toast.error('Erro ao baixar arquivo');
    } finally {
      setDownloadingFileId(null);
    }
  };

  const closePreview = () => {
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
    }
    setPreviewFile(null);
    setPreviewUrl(null);
    setPreviewIndex(0);
  };

  // Limpar URLs de thumbnails ao desmontar
  useEffect(() => {
    return () => {
      thumbnailUrlsRef.current.forEach((url) => {
        window.URL.revokeObjectURL(url);
      });
      thumbnailUrlsRef.current.clear();
    };
  }, []);

  const navigatePreview = async (direction: 'prev' | 'next') => {
    if (allPreviewableFiles.length <= 1) return;

    const newIndex = direction === 'next' 
      ? (previewIndex + 1) % allPreviewableFiles.length
      : (previewIndex - 1 + allPreviewableFiles.length) % allPreviewableFiles.length;

    const newFile = allPreviewableFiles[newIndex];
    setPreviewIndex(newIndex);

    try {
      setLoadingPreview(true);
      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl);
      }

      const blob = await filesApi.downloadFile(newFile.id);
      const url = window.URL.createObjectURL(blob);
      setPreviewUrl(url);
      setPreviewFile(newFile);
    } catch (error) {
      console.error('Erro ao navegar preview:', error);
      toast.error('Erro ao carregar arquivo');
    } finally {
      setLoadingPreview(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-japhub-gray-light bg-japhub-gray-light p-8 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-info-600 border-t-transparent"></div>
        <p className="mt-3 text-sm text-japhub-gray-medium">Carregando anexos...</p>
      </div>
    );
  }

  if (attachments.length === 0) {
    return (
      <div className="rounded-xl border border-japhub-gray-light bg-japhub-gray-light p-8 text-center">
        <FileText className="h-12 w-12 text-japhub-gray-medium mx-auto mb-3" />
        <p className="text-sm font-medium text-japhub-gray-medium">Nenhum anexo encontrado</p>
        <p className="mt-1 text-sm text-japhub-gray-medium">Esta solicitação não possui arquivos anexados</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Resumo */}
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-semibold text-japhub-text">
              {attachments.length} arquivo{attachments.length > 1 ? 's' : ''} anexado{attachments.length > 1 ? 's' : ''}
            </h4>
            <p className="mt-1 text-sm text-japhub-gray-medium">
              Organizados por tipo de arquivo
            </p>
          </div>
        </div>

        {/* Grupos de arquivos */}
        <div className="space-y-6">
          {groupedAttachments.map(([category, files]) => {
            const Icon = getFileIcon(category);
            const categoryLabel = getCategoryLabel(category);

            return (
              <div key={category} className="space-y-3">
                <div className="flex items-center gap-2 border-b border-japhub-gray-light pb-2">
                  <Icon className="h-4 w-4 text-japhub-gray-medium" />
                  <h5 className="text-sm font-semibold text-japhub-text">{categoryLabel}</h5>
                  <span className="ml-auto text-sm text-japhub-gray-medium">
                    {files.length} arquivo{files.length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {files.map((file) => {
                    const canPreview = file.mimeType?.startsWith('image/') || file.mimeType === 'application/pdf';
                    const isImage = file.mimeType?.startsWith('image/');
                    const isDownloading = downloadingFileId === file.id;

                    return (
                      <div
                        key={file.id}
                        className="group relative overflow-hidden rounded-xl border border-japhub-gray-light bg-white transition-all hover:border-info-300 hover:shadow-md"
                      >
                        {/* Thumbnail para imagens */}
                        {isImage && (
                          <div className="relative aspect-video w-full overflow-hidden bg-japhub-gray-light">
                            <button
                              onClick={() => handlePreview(file)}
                              disabled={loadingPreview}
                              className="absolute inset-0 flex items-center justify-center bg-japhub-black/0 transition-all hover:bg-japhub-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                              onMouseEnter={async () => {
                                // Carregar thumbnail sob demanda
                                if (!imageThumbnails[file.id] && !loadingPreview) {
                                  try {
                                    const blob = await filesApi.downloadFile(file.id);
                                    const url = window.URL.createObjectURL(blob);
                                    thumbnailUrlsRef.current.add(url);
                                    setImageThumbnails((prev) => ({ ...prev, [file.id]: url }));
                                  } catch (error) {
                                    console.error('Erro ao carregar thumbnail:', error);
                                  }
                                }
                              }}
                            >
                              <div className="relative h-full w-full">
                                {imageThumbnails[file.id] ? (
                                  <img
                                    src={imageThumbnails[file.id]}
                                    alt={file.originalName || file.filename}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-japhub-gray-light">
                                    <ImageIcon className="h-8 w-8 text-japhub-gray-medium" />
                                  </div>
                                )}
                                <div className="absolute inset-0 flex items-center justify-center bg-japhub-black/0 opacity-0 transition-opacity group-hover:opacity-100">
                                  <div className="rounded-full bg-white/90 p-2 shadow-lg">
                                    <ZoomIn className="h-5 w-5 text-japhub-text" />
                                  </div>
                                </div>
                              </div>
                            </button>
                          </div>
                        )}

                        {/* Conteúdo do card */}
                        <div className="p-4">
                          <div className="flex items-start gap-3">
                            {!isImage && (
                              <div className="flex-shrink-0 rounded-lg bg-info-50 p-2.5">
                                <Icon className="h-5 w-5 text-info-600" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-japhub-text truncate" title={file.originalName || file.filename}>
                                {file.originalName || file.filename}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-japhub-gray-medium">
                                <span>{formatFileSize(file.size)}</span>
                                {file.createdAt && (
                                  <>
                                    <span>•</span>
                                    <span>{new Date(file.createdAt).toLocaleDateString('pt-BR')}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Ações */}
                          <div className="mt-3 flex items-center gap-2">
                            {canPreview && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePreview(file)}
                                disabled={loadingPreview}
                                isLoading={loadingPreview && previewFile?.id === file.id}
                                className="flex-1"
                              >
                                <Eye className="h-4 w-4 mr-1.5" />
                                Visualizar
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownload(file.id, file.originalName || file.filename || 'arquivo')}
                              disabled={isDownloading}
                              isLoading={isDownloading}
                              className={canPreview ? 'flex-shrink-0 px-3' : 'flex-1'}
                              title="Baixar arquivo"
                            >
                              <Download className="h-4 w-4" />
                              {!canPreview && <span className="ml-1.5">Baixar</span>}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal de Preview */}
      {previewFile && previewUrl && (
        <OverlayModal
          isOpen={!!previewFile}
          onClose={closePreview}
          title={previewFile.originalName || previewFile.filename || 'Preview'}
          size="xl"
        >
          <div className="relative flex h-[calc(100vh-200px)] items-center justify-center bg-japhub-gray-dark">
            {/* Navegação entre arquivos */}
            {allPreviewableFiles.length > 1 && (
              <>
                <button
                  onClick={() => navigatePreview('prev')}
                  className="absolute left-4 z-10 rounded-full bg-white/90 p-2 shadow-lg transition-all hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                  title="Arquivo anterior"
                >
                  <ChevronLeft className="h-6 w-6 text-japhub-text" />
                </button>
                <button
                  onClick={() => navigatePreview('next')}
                  className="absolute right-4 z-10 rounded-full bg-white/90 p-2 shadow-lg transition-all hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                  title="Próximo arquivo"
                >
                  <ChevronRight className="h-6 w-6 text-japhub-text" />
                </button>
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-japhub-text shadow-lg">
                  {previewIndex + 1} / {allPreviewableFiles.length}
                </div>
              </>
            )}

            {/* Conteúdo do preview */}
            {loadingPreview ? (
              <div className="flex items-center justify-center">
                <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-white border-t-transparent"></div>
              </div>
            ) : (
              <div className="relative h-full w-full overflow-auto p-8">
                {previewFile.mimeType?.startsWith('image/') ? (
                  <img
                    src={previewUrl}
                    alt={previewFile.originalName || previewFile.filename}
                    className="mx-auto max-h-full max-w-full object-contain"
                  />
                ) : previewFile.mimeType === 'application/pdf' ? (
                  <iframe
                    src={previewUrl}
                    className="h-full w-full rounded-lg border-0"
                    title={previewFile.originalName || previewFile.filename}
                  />
                ) : null}
              </div>
            )}

            {/* Botão de download no preview */}
            <div className="absolute bottom-4 right-4 z-10">
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleDownload(previewFile.id, previewFile.originalName || previewFile.filename || 'arquivo')}
                disabled={downloadingFileId === previewFile.id}
                isLoading={downloadingFileId === previewFile.id}
              >
                <Download className="h-4 w-4 mr-2" />
                Baixar
              </Button>
            </div>
          </div>
        </OverlayModal>
      )}
    </>
  );
};

