import { useCallback, useState, useRef } from 'react';
import { Upload, X, File, Loader2 } from 'lucide-react';
import { Button } from './Button';
import toast from 'react-hot-toast';
import { filesApi } from '../../services/japFinanceApi';

export interface UploadedFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
}

interface FileUploadProps {
  onFilesUploaded: (files: UploadedFile[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  acceptedTypes?: string[];
  label?: string;
  className?: string;
}

export const FileUpload = ({
  onFilesUploaded,
  maxFiles = 5,
  maxSizeMB = 10,
  acceptedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  label = 'Anexar arquivos',
  className = '',
}: FileUploadProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputId = `file-upload-${Math.random().toString(36).substr(2, 9)}`;

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const isFileTypeAccepted = (fileType: string, acceptedTypes: string[]): boolean => {
    if (acceptedTypes.length === 0) return true;
    
    return acceptedTypes.some((acceptedType) => {
      // Se for exatamente igual, aceita
      if (acceptedType === fileType) return true;
      
      // Se o tipo aceito termina com /*, verifica se o prefixo corresponde
      if (acceptedType.endsWith('/*')) {
        const prefix = acceptedType.slice(0, -2);
        return fileType.startsWith(prefix + '/');
      }
      
      return false;
    });
  };

  const validateFile = (file: File): string | null => {
    if (file.size > maxSizeMB * 1024 * 1024) {
      return `Arquivo excede o tamanho máximo de ${maxSizeMB}MB`;
    }

    if (acceptedTypes.length > 0 && !isFileTypeAccepted(file.type, acceptedTypes)) {
      return `Tipo de arquivo não permitido: ${file.type}`;
    }

    return null;
  };

  const handleFiles = useCallback(
    async (newFiles: FileList | File[]) => {
      const fileArray = Array.from(newFiles);

      if (uploadedFiles.length + files.length + fileArray.length > maxFiles) {
        toast.error(`Máximo de ${maxFiles} arquivos permitidos (${uploadedFiles.length} já enviados)`);
        return;
      }

      const validFiles: File[] = [];
      const errors: string[] = [];

      fileArray.forEach((file) => {
        const error = validateFile(file);
        if (error) {
          errors.push(`${file.name}: ${error}`);
        } else {
          validFiles.push(file);
        }
      });

      if (errors.length > 0) {
        errors.forEach((error) => toast.error(error));
      }

      if (validFiles.length > 0) {
        // Adicionar arquivos ao estado primeiro para mostrar na UI
        setFiles((prev) => [...prev, ...validFiles]);
        
        // Fazer upload automático
        setUploading(true);
        try {
          const uploadPromises = validFiles.map(async (file) => {
            try {
              const result = await filesApi.upload(file);
              return result;
            } catch (error: any) {
              const errorMessage = error?.response?.data?.message || error?.message || 'Erro desconhecido';
              throw new Error(`Erro ao fazer upload de ${file.name}: ${errorMessage}`);
            }
          });

          const uploaded = await Promise.all(uploadPromises);
          setUploadedFiles((prev) => [...prev, ...uploaded]);
          // Notificar apenas os novos arquivos enviados - o componente pai fará o merge
          onFilesUploaded(uploaded);
          // Remover apenas os arquivos que foram enviados com sucesso
          setFiles((prev) => prev.filter((file) => !validFiles.includes(file)));
          toast.success(`${uploaded.length} arquivo(s) enviado(s) com sucesso`);
        } catch (error: any) {
          console.error('Erro ao fazer upload:', error);
          toast.error(error.message || 'Erro ao fazer upload dos arquivos');
          // Remover arquivos que falharam do estado
          setFiles((prev) => prev.filter((file) => !validFiles.includes(file)));
        } finally {
          setUploading(false);
        }
      }
    },
    [files.length, maxFiles, maxSizeMB, acceptedTypes, uploadedFiles, onFilesUploaded]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFiles(e.target.files);
      }
      // Resetar o input para permitir selecionar o mesmo arquivo novamente
      if (e.target) {
        e.target.value = '';
      }
    },
    [handleFiles]
  );

  const handleButtonClick = useCallback((e: React.MouseEvent) => {
    // Não prevenir o comportamento padrão - apenas disparar o click no input
    const totalFiles = uploadedFiles.length + files.length;
    if (fileInputRef.current && !uploading && totalFiles < maxFiles) {
      // Garantir que o input não esteja desabilitado
      fileInputRef.current.disabled = false;
      // Usar setTimeout para garantir que o click seja processado após o evento atual
      setTimeout(() => {
        if (fileInputRef.current) {
          fileInputRef.current.click();
        }
      }, 0);
    }
  }, [uploading, files.length, uploadedFiles.length, maxFiles]);

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeUploadedFile = async (fileId: string) => {
    try {
      await filesApi.deleteFile(fileId);
    } catch (error) {
      console.error('Erro ao deletar arquivo do servidor:', error);
    }
    setUploadedFiles((prev) => {
      const updated = prev.filter((f) => f.id !== fileId);
      onFilesUploaded(updated);
      return updated;
    });
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <label className="block text-sm font-medium text-japhub-black">{label}</label>

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={(e) => {
          // Permitir clicar na área para abrir seletor (mas não no label, botão ou input)
          const target = e.target as HTMLElement;
          const isButton = target.closest('button') !== null;
          const isLabel = target.tagName === 'LABEL' || target.closest('label') !== null;
          const isInput = target.tagName === 'INPUT';
          // Não fazer nada se clicar no label, botão ou input
          if (isButton || isLabel || isInput) {
            return;
          }
          const totalFiles = uploadedFiles.length + files.length;
          if (fileInputRef.current && !uploading && totalFiles < maxFiles) {
            fileInputRef.current.click();
          }
        }}
        className={`
          relative rounded-2xl border-2 border-dashed transition-colors cursor-pointer
          ${dragActive ? 'border-info-400 bg-info-50' : 'border-neutral-300 bg-white'}
          ${uploading ? 'opacity-50 pointer-events-none' : ''}
        `}
      >
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <Upload className={`h-12 w-12 mb-4 ${dragActive ? 'text-info-600' : 'text-japhub-gray-medium'}`} />
          <p className="text-sm font-medium text-japhub-black mb-1">
            Arraste arquivos aqui ou clique para selecionar
          </p>
          <p className="text-xs text-japhub-gray-medium mb-4">
            Máximo {maxFiles} arquivos, {maxSizeMB}MB cada
            {uploadedFiles.length > 0 && ` (${uploadedFiles.length} enviado${uploadedFiles.length > 1 ? 's' : ''})`}
          </p>
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            multiple
            accept={acceptedTypes.join(',')}
            onChange={handleFileInput}
            className="hidden"
            disabled={uploading || (uploadedFiles.length + files.length) >= maxFiles}
          />
          <label
            htmlFor={inputId}
            className={`
              inline-flex items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold transition duration-150
              ${uploading || (uploadedFiles.length + files.length) >= maxFiles 
                ? 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 pointer-events-none' 
                : 'cursor-pointer border-neutral-300 text-japhub-gray-dark hover:border-info-300 hover:text-info-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-info-400 focus-visible:ring-offset-2'
              }
            `}
          >
            Selecionar arquivos
          </label>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-japhub-black">
              {uploading ? 'Enviando arquivos...' : `${files.length} arquivo(s) selecionado(s)`}
            </p>
            {uploading && (
              <Loader2 className="h-4 w-4 animate-spin text-info-600" />
            )}
          </div>

          <div className="space-y-2">
            {files.map((file, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white p-3"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 text-info-600 animate-spin shrink-0" />
                  ) : (
                    <File className="h-5 w-5 text-japhub-gray-medium shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-japhub-black truncate">{file.name}</p>
                    <p className="text-xs text-japhub-gray-medium">
                      {uploading ? 'Enviando...' : formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(index)}
                  className="ml-2 p-1 rounded-lg hover:bg-neutral-100 transition-colors"
                  disabled={uploading}
                >
                  <X className="h-4 w-4 text-japhub-gray-medium" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-japhub-black">Arquivos enviados:</p>
          <div className="space-y-2">
            {uploadedFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between rounded-xl border border-success-200 bg-success-50 p-3"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <File className="h-5 w-5 text-success-600 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-japhub-black truncate">{file.originalName}</p>
                    <p className="text-xs text-japhub-gray-medium">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => removeUploadedFile(file.id)}
                  className="ml-2 p-1 rounded-lg hover:bg-success-100 transition-colors"
                >
                  <X className="h-4 w-4 text-success-600" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

