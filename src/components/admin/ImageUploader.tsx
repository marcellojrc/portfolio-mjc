'use client';

import { useState, useRef, useId, useEffect } from 'react';
import Image from 'next/image';
import {
  Upload,
  Image as ImageIcon,
  Check,
  X,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { uploadAssetDirectly, safeFetchJson } from '@/lib/api-client';
import { validateFileBeforeUpload, MAX_IMAGE_SIZE_LABEL } from '@/lib/image-validation';

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  helperText?: string;
  aspectClassName?: string;
}

interface MediaOption {
  id: string;
  url: string;
  alt: string;
}

export function ImageUploader({
  value,
  onChange,
  label = 'Imagem de Capa',
  helperText,
  aspectClassName = 'aspect-[16/10]',
}: ImageUploaderProps) {
  const uniqueId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploadProgressPercentage, setUploadProgressPercentage] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedFile, setLastFailedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [libraryMedia, setLibraryMedia] = useState<MediaOption[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  async function processFile(file: File) {
    setError(null);
    setLastFailedFile(null);

    const clientValidation = validateFileBeforeUpload(file);
    if (!clientValidation.valid) {
      const msg = clientValidation.error || 'Ficheiro inválido.';
      setError(msg);
      toast.error(msg);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Pré-visualização instantânea em 0ms enquanto o upload decorre em segundo plano
    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });

    setUploading(true);
    setUploadProgressPercentage(5);

    try {
      const result = await uploadAssetDirectly(file, {
        onProgress: (pct) => {
          setUploadProgressPercentage(pct);
        },
      });

      if (result.url) {
        onChange(result.url);
        toast.success(`${label} carregada com sucesso!`);
      } else {
        throw new Error('Falha no upload do ficheiro.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao enviar o ficheiro.';
      setError(msg);
      setLastFailedFile(file);
      toast.error(msg);
    } finally {
      setUploading(false);
      setUploadProgressPercentage(null);
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }

  async function openLibrary() {
    setIsLibraryOpen(true);
    if (libraryMedia.length === 0) {
      setLoadingLibrary(true);
      try {
        const data = await safeFetchJson<{
          success: boolean;
          media?: MediaOption[];
          error?: string;
        }>('/api/admin/media');

        if (data.success && data.media) {
          setLibraryMedia(data.media);
        } else {
          setError(data.error || 'Não foi possível carregar a biblioteca de mídia.');
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar a biblioteca de mídia.';
        setError(msg);
      } finally {
        setLoadingLibrary(false);
      }
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={uniqueId}
          className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/75"
        >
          {label}
        </label>
        <button
          type="button"
          onClick={() => setShowManualInput(!showManualInput)}
          className="text-[10px] uppercase tracking-wider text-[#e8342a] hover:underline"
        >
          {showManualInput ? 'Ocultar URL' : 'URL manual'}
        </button>
      </div>

      {/* Cartão de Visualização + Drag & Drop */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`grid grid-cols-1 sm:grid-cols-12 gap-5 p-4 sm:p-5 border transition-all bg-[#0c0c0d] ${
          isDragOver
            ? 'border-[#e8342a] bg-[#e8342a]/10 ring-1 ring-[#e8342a]'
            : 'border-[#f5f1ea]/15 hover:border-[#f5f1ea]/30'
        }`}
      >
        {/* Pré-visualização Instantânea ou Imagem Atual */}
        <div
          className={`sm:col-span-5 relative ${aspectClassName} bg-black overflow-hidden border border-[#f5f1ea]/10 flex items-center justify-center`}
        >
          {localPreviewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={localPreviewUrl}
              alt="Pré-visualização instantânea"
              className="w-full h-full object-cover opacity-80"
            />
          ) : value ? (
            <Image
              src={value}
              alt={`Pré-visualização — ${label}`}
              fill
              sizes="(max-width: 640px) 100vw, 300px"
              className="object-cover"
            />
          ) : (
            <div className="text-center p-4 text-[#f5f1ea]/40 space-y-1">
              <ImageIcon className="w-7 h-7 mx-auto opacity-40" />
              <span className="text-[11px] block">Arraste uma foto para aqui</span>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 p-4 text-xs text-[#f5f1ea]">
              <Loader2 className="w-6 h-6 animate-spin text-[#e8342a]" />
              <span className="font-mono text-[11px]">
                {uploadProgressPercentage !== null
                  ? `${uploadProgressPercentage}%`
                  : 'A enviar...'}
              </span>
              {uploadProgressPercentage !== null && (
                <div className="w-full max-w-[140px] h-1 bg-[#f5f1ea]/20 overflow-hidden">
                  <div
                    className="h-full bg-[#e8342a] transition-all duration-150"
                    style={{ width: `${uploadProgressPercentage}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Ações */}
        <div className="sm:col-span-7 flex flex-col justify-center space-y-3">
          <p className="text-xs text-[#f5f1ea]/60 leading-relaxed">
            {helperText ||
              `Arraste e largue aqui ou escolha do dispositivo (JPG, PNG, WebP, AVIF · máx. ${MAX_IMAGE_SIZE_LABEL}).`}
          </p>

          <div className="flex flex-wrap gap-2.5">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              id={uniqueId}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#e8342a] text-white font-display text-[11px] uppercase tracking-wider hover:bg-white hover:text-black transition-colors disabled:opacity-50"
            >
              {value ? <RefreshCw className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
              <span>
                {uploading
                  ? 'A carregar...'
                  : value
                    ? 'Trocar Foto'
                    : 'Carregar Foto'}
              </span>
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={openLibrary}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display text-[11px] uppercase tracking-wider hover:border-[#e8342a] hover:text-[#e8342a] transition-colors disabled:opacity-50"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Biblioteca</span>
            </button>
          </div>

          {error && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-red-400 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {error}
              </span>
              {lastFailedFile && (
                <button
                  type="button"
                  onClick={() => processFile(lastFailedFile)}
                  className="px-2.5 py-1 bg-red-950/80 border border-red-500/40 text-[10px] font-display uppercase tracking-wider text-red-200 hover:bg-red-900 hover:text-white"
                >
                  Tentar Novamente
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showManualInput && (
        <div className="space-y-1">
          <input
            type="text"
            value={value}
            onChange={(e) => {
              const val = e.target.value;
              if (val.toLowerCase().endsWith('.svg') || val.includes('.svg?')) {
                setError(
                  'Ficheiros SVG não são permitidos no CMS. Formatos aceites: JPG, PNG, WebP ou AVIF.'
                );
              } else {
                setError(null);
              }
              onChange(val);
            }}
            placeholder="/images/about_portrait.jpg"
            className="w-full px-3.5 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] font-mono focus:outline-none focus:border-[#e8342a]"
          />
        </div>
      )}

      {/* Modal da Biblioteca de Mídia */}
      {isLibraryOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-5xl w-full max-h-[85vh] bg-[#141416] border border-[#f5f1ea]/15 flex flex-col justify-between overflow-hidden shadow-2xl">
            <div className="p-5 sm:p-6 border-b border-[#f5f1ea]/10 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg text-[#f5f1ea]">
                  Biblioteca de Imagens do Portfólio
                </h3>
                <p className="text-xs text-[#f5f1ea]/50">
                  Clique numa imagem para selecionar para {label.toLowerCase()}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLibraryOpen(false)}
                className="p-2 text-[#f5f1ea]/70 hover:text-white transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto flex-grow">
              {loadingLibrary ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-xs text-[#f5f1ea]/60">
                  <Loader2 className="w-8 h-8 animate-spin text-[#e8342a]" />
                  <span>A carregar imagens existentes...</span>
                </div>
              ) : libraryMedia.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {libraryMedia.map((m) => {
                    const isSelected = value === m.url;
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => {
                          onChange(m.url);
                          setIsLibraryOpen(false);
                          toast.success('Imagem selecionada da biblioteca.');
                        }}
                        className={`group relative aspect-[4/3] bg-black cursor-pointer border overflow-hidden transition-all text-left ${
                          isSelected
                            ? 'border-[#e8342a] ring-2 ring-[#e8342a]'
                            : 'border-[#f5f1ea]/10 hover:border-[#f5f1ea]/40'
                        }`}
                      >
                        <Image
                          src={m.url}
                          alt={m.alt || 'Imagem do projeto'}
                          fill
                          sizes="(max-width: 768px) 50vw, 20vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {isSelected && (
                          <div className="absolute top-2 right-2 p-1 bg-[#e8342a] text-white rounded-full">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-center py-12 text-xs text-[#f5f1ea]/40">
                  Nenhuma imagem encontrada na biblioteca.
                </p>
              )}
            </div>

            <div className="p-4 border-t border-[#f5f1ea]/10 flex justify-end">
              <button
                type="button"
                onClick={() => setIsLibraryOpen(false)}
                className="px-5 py-2 border border-[#f5f1ea]/20 text-xs font-display uppercase tracking-wider text-[#f5f1ea] hover:bg-white hover:text-black transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
