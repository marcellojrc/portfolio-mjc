'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Upload,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  Trash2,
  Star,
  ArrowUp,
  ArrowDown,
  Loader2,
  X,
  AlertCircle,
  RefreshCw,
  GripVertical,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  uploadAssetDirectly,
  uploadMultipleAssets,
  safeFetchJson,
} from '@/lib/api-client';
import { validateFileBeforeUpload, MAX_IMAGE_SIZE_LABEL } from '@/lib/image-validation';

export interface ProjectMediaItem {
  id?: string;
  url: string;
  type: 'IMAGE' | 'PLAN' | 'SECTION' | 'ELEVATION' | 'RENDER' | 'PHOTO';
  alt: string;
  caption?: string | null;
  order: number;
}

interface ProjectMediaManagerProps {
  media: ProjectMediaItem[];
  coverImage: string;
  projectId?: string;
  onCoverImageChange: (url: string) => void;
  onMediaChange: (media: ProjectMediaItem[]) => void;
}

interface PendingUploadItem {
  id: string;
  name: string;
  previewUrl: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

const MEDIA_TYPES = [
  { value: 'RENDER', label: 'Renderização 3D' },
  { value: 'PHOTO', label: 'Fotografia de Obra' },
  { value: 'PLAN', label: 'Planta Arquitetónica' },
  { value: 'SECTION', label: 'Corte Técnico' },
  { value: 'ELEVATION', label: 'Alçado / Fachada' },
  { value: 'IMAGE', label: 'Imagem Geral' },
];

function getItemSortId(item: ProjectMediaItem, index: number): string {
  return item.id ? `id:${item.id}` : `url:${item.url}:${index}`;
}

interface SortableMediaRowProps {
  sortId: string;
  item: ProjectMediaItem;
  index: number;
  total: number;
  isCover: boolean;
  uploading: boolean;
  isReplacingThis: boolean;
  isConfirmingDelete: boolean;
  onSetCover: () => void;
  onStartReplace: () => void;
  onUpdateField: (field: keyof ProjectMediaItem, value: unknown) => void;
  onMove: (direction: 'up' | 'down') => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}

function SortableMediaRow({
  sortId,
  item,
  index,
  total,
  isCover,
  uploading,
  isReplacingThis,
  isConfirmingDelete,
  onSetCover,
  onStartReplace,
  onUpdateField,
  onMove,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}: SortableMediaRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
    opacity: isDragging ? 0.85 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`p-4 border transition-colors bg-[#0c0c0d] grid grid-cols-1 md:grid-cols-12 gap-4 items-start ${
        isDragging
          ? 'border-[#e8342a] shadow-2xl ring-2 ring-[#e8342a]'
          : isCover
            ? 'border-[#e8342a] ring-1 ring-[#e8342a]/50'
            : 'border-[#f5f1ea]/10 hover:border-[#f5f1ea]/25'
      }`}
    >
      {/* Thumbnail e Pega de Arrastar */}
      <div className="md:col-span-3 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-[#f5f1ea]/50 pb-1">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="inline-flex items-center gap-1 text-[#f5f1ea]/60 hover:text-[#e8342a] cursor-grab active:cursor-grabbing touch-none py-0.5 px-1 -ml-1"
            title="Arraste para reordenar"
            aria-label={`Arrastar imagem ${index + 1} para reordenar`}
          >
            <GripVertical className="w-4 h-4" />
            <span>#{String(index + 1).padStart(2, '0')} · Arrastar</span>
          </button>
          {isCover && (
            <span className="text-[#e8342a] font-display uppercase tracking-wider">
              ★ Capa
            </span>
          )}
        </div>

        <div className="relative aspect-[16/10] bg-black overflow-hidden border border-[#f5f1ea]/10">
          <Image
            src={item.url}
            alt={item.alt || 'Mídia do projeto'}
            fill
            sizes="(max-width: 768px) 100vw, 220px"
            className="object-cover"
          />
          {isCover && (
            <div className="absolute top-2 left-2 bg-[#e8342a] text-white px-2 py-0.5 text-[9px] font-display uppercase tracking-widest flex items-center gap-1 shadow-md">
              <Star className="w-3 h-3 fill-current" />
              <span>Capa</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onSetCover}
            className={`w-full py-1.5 px-2 text-[11px] font-display uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
              isCover
                ? 'bg-[#e8342a] text-white'
                : 'border border-[#f5f1ea]/20 text-[#f5f1ea]/80 hover:border-[#e8342a] hover:text-[#e8342a]'
            }`}
          >
            <Star className={`w-3 h-3 ${isCover ? 'fill-current' : ''}`} />
            <span>{isCover ? 'Imagem de Capa' : 'Definir como Capa'}</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={onStartReplace}
            className="w-full py-1.5 px-2 text-[11px] font-display uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors border border-[#f5f1ea]/20 text-[#f5f1ea]/80 hover:border-white hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3 h-3 ${isReplacingThis && uploading ? 'animate-spin text-[#e8342a]' : ''}`}
            />
            <span>{isReplacingThis && uploading ? 'A substituir...' : 'Substituir'}</span>
          </button>
        </div>
      </div>

      {/* Campos de Edição */}
      <div className="md:col-span-8 space-y-3 md:pt-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/60">
              Tipologia Arquitetónica
            </label>
            <select
              value={item.type}
              onChange={(e) =>
                onUpdateField('type', e.target.value as ProjectMediaItem['type'])
              }
              className="w-full px-3 py-2 bg-[#141416] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
            >
              {MEDIA_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/60">
              Texto Alternativo (ALT)
            </label>
            <input
              type="text"
              value={item.alt}
              onChange={(e) => onUpdateField('alt', e.target.value)}
              placeholder="Ex: Perspetiva frontal da fachada poente"
              className="w-full px-3 py-2 bg-[#141416] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/60">
            Legenda Editorial (visível no Case Study)
          </label>
          <input
            type="text"
            value={item.caption || ''}
            onChange={(e) => onUpdateField('caption', e.target.value)}
            placeholder="Ex: Pormenor dos elementos vazados de ventilação natural."
            className="w-full px-3 py-2 bg-[#141416] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
          />
        </div>

        <div className="text-[10px] font-mono text-[#f5f1ea]/35 truncate">
          {item.url}
        </div>
      </div>

      {/* Setas Acessíveis & Eliminação */}
      <div className="md:col-span-1 flex md:flex-col items-center justify-between md:justify-start gap-2 pt-2 md:pt-5 border-t md:border-t-0 border-[#f5f1ea]/10">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => onMove('up')}
          title="Mover para cima"
          aria-label="Mover para cima"
          className="p-2 text-[#f5f1ea]/50 hover:text-white disabled:opacity-20 transition-colors"
        >
          <ArrowUp className="w-4 h-4" />
        </button>

        <button
          type="button"
          disabled={index === total - 1}
          onClick={() => onMove('down')}
          title="Mover para baixo"
          aria-label="Mover para baixo"
          className="p-2 text-[#f5f1ea]/50 hover:text-white disabled:opacity-20 transition-colors"
        >
          <ArrowDown className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onRequestDelete}
          title="Remover imagem da galeria"
          aria-label="Remover imagem da galeria"
          className="p-2 text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors md:mt-3"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {isConfirmingDelete && (
        <div className="md:col-span-12 p-3 bg-red-950/60 border border-red-500/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-red-200">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>Remover esta imagem da galeria do projeto?</span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onConfirmDelete}
              className="px-3 py-1.5 bg-red-600 text-white font-display text-[10px] uppercase tracking-wider hover:bg-red-500 transition-colors"
            >
              Sim, Remover
            </button>
            <button
              type="button"
              onClick={onCancelDelete}
              className="px-3 py-1.5 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display text-[10px] uppercase tracking-wider hover:bg-white hover:text-black transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProjectMediaManager({
  media,
  coverImage,
  projectId,
  onCoverImageChange,
  onMediaChange,
}: ProjectMediaManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedFiles, setLastFailedFiles] = useState<File[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [libraryMedia, setLibraryMedia] = useState<{ id: string; url: string; alt: string }[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [confirmDeleteIndex, setConfirmDeleteIndex] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    return () => {
      for (const p of pendingUploads) {
        URL.revokeObjectURL(p.previewUrl);
      }
    };
  }, [pendingUploads]);

  async function handleUploadFiles(rawFiles: File[]) {
    if (rawFiles.length === 0) return;

    setError(null);
    setLastFailedFiles([]);

    const validFiles: File[] = [];
    const invalidMessages: string[] = [];

    for (const file of rawFiles) {
      const check = validateFileBeforeUpload(file);
      if (check.valid) {
        validFiles.push(file);
      } else {
        invalidMessages.push(`${file.name}: ${check.error || 'Ficheiro inválido.'}`);
      }
    }

    if (invalidMessages.length > 0) {
      setError(invalidMessages[0]);
      toast.error(invalidMessages[0]);
    }

    if (validFiles.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      return;
    }

    const queueItems: PendingUploadItem[] = validFiles.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${f.name}`,
      name: f.name,
      previewUrl: URL.createObjectURL(f),
      progress: 5,
      status: 'uploading',
    }));

    setPendingUploads(queueItems);
    setUploading(true);

    try {
      const batchResults = await uploadMultipleAssets(validFiles, {
        projectId,
        concurrency: 3,
        onFileProgress: (idx, pct) => {
          setPendingUploads((prev) =>
            prev.map((item, i) => (i === idx ? { ...item, progress: pct } : item))
          );
        },
        onFileComplete: (idx, outcome) => {
          setPendingUploads((prev) =>
            prev.map((item, i) =>
              i === idx
                ? {
                    ...item,
                    progress: 100,
                    status: outcome.success ? 'done' : 'error',
                    error: outcome.error,
                  }
                : item
            )
          );
        },
      });

      const succeeded = batchResults.filter((r) => r.success && r.result);
      const failed = batchResults.filter((r) => !r.success);

      if (succeeded.length > 0) {
        const newMediaItems: ProjectMediaItem[] = succeeded.map((s, idx) => ({
          url: s.result!.url,
          type: 'RENDER',
          alt: s.file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
          caption: '',
          order: media.length + idx + 1,
        }));

        const updatedGallery = [...media, ...newMediaItems];
        onMediaChange(updatedGallery);

        if (!coverImage || coverImage.trim() === '') {
          onCoverImageChange(newMediaItems[0].url);
        }

        toast.success(
          succeeded.length === 1
            ? 'Imagem carregada com sucesso!'
            : `${succeeded.length} imagens carregadas com sucesso!`
        );
      }

      if (failed.length > 0) {
        const firstErr = failed[0].error || 'Falha ao enviar ficheiro.';
        setError(firstErr);
        setLastFailedFiles(failed.map((f) => f.file));
        toast.error(firstErr);
      }
    } finally {
      setUploading(false);
      setTimeout(() => {
        setPendingUploads((prev) => {
          for (const p of prev) URL.revokeObjectURL(p.previewUrl);
          return [];
        });
      }, 1200);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  }

  async function handleReplaceFile(file: File, indexToReplace: number) {
    if (indexToReplace < 0 || indexToReplace >= media.length) return;
    const oldItem = media[indexToReplace];

    setError(null);
    const clientValidation = validateFileBeforeUpload(file);
    if (!clientValidation.valid) {
      const msg = clientValidation.error || 'Ficheiro inválido.';
      setError(msg);
      toast.error(msg);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
      setReplacingIndex(null);
      return;
    }

    setUploading(true);
    try {
      const result = await uploadAssetDirectly(file, { projectId });

      const updated = [...media];
      updated[indexToReplace] = {
        ...oldItem,
        url: result.url,
      };
      onMediaChange(updated);

      if (coverImage === oldItem.url) {
        onCoverImageChange(result.url);
      }

      toast.success('Imagem substituída mantendo legenda e posição!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao substituir imagem.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      setReplacingIndex(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) handleUploadFiles(files);
  }

  function handleReplaceFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file && replacingIndex !== null) {
      handleReplaceFile(file, replacingIndex);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) handleUploadFiles(files);
  }

  async function openLibrary() {
    setIsLibraryOpen(true);
    if (libraryMedia.length === 0) {
      setLoadingLibrary(true);
      try {
        const data = await safeFetchJson<{
          success: boolean;
          media?: { id: string; url: string; alt: string }[];
          error?: string;
        }>('/api/admin/media');

        if (data.success && data.media) {
          setLibraryMedia(data.media);
        } else {
          setError(data.error || 'Não foi possível carregar a biblioteca de imagens.');
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar a biblioteca de imagens.';
        setError(msg);
      } finally {
        setLoadingLibrary(false);
      }
    }
  }

  function addFromLibrary(url: string, alt: string) {
    if (media.some((m) => m.url === url)) {
      toast.info('Esta imagem já faz parte da galeria deste projeto.');
      setIsLibraryOpen(false);
      return;
    }

    const newItem: ProjectMediaItem = {
      url,
      type: 'RENDER',
      alt: alt || 'Imagem do projeto',
      caption: '',
      order: media.length + 1,
    };

    const updated = [...media, newItem];
    onMediaChange(updated);

    if (!coverImage) {
      onCoverImageChange(url);
    }

    toast.success('Imagem adicionada a partir da biblioteca.');
    setIsLibraryOpen(false);
  }

  function updateItem(index: number, field: keyof ProjectMediaItem, value: unknown) {
    const updated = [...media];
    updated[index] = { ...updated[index], [field]: value };
    onMediaChange(updated);
  }

  function confirmRemoveItem(index: number) {
    const itemToRemove = media[index];
    const updated = media.filter((_, i) => i !== index);
    const reordered = updated.map((item, idx) => ({ ...item, order: idx + 1 }));
    onMediaChange(reordered);

    if (coverImage === itemToRemove.url) {
      const nextCover = reordered.length > 0 ? reordered[0].url : '';
      onCoverImageChange(nextCover);
    }

    setConfirmDeleteIndex(null);
    toast.success('Imagem removida da galeria.');
  }

  function moveItem(index: number, direction: 'up' | 'down') {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === media.length - 1)
    ) {
      return;
    }

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const reordered = arrayMove(media, index, targetIndex).map((item, idx) => ({
      ...item,
      order: idx + 1,
    }));
    onMediaChange(reordered);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const sortIds = media.map((m, idx) => getItemSortId(m, idx));
    const oldIndex = sortIds.indexOf(String(active.id));
    const newIndex = sortIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(media, oldIndex, newIndex).map((item, idx) => ({
      ...item,
      order: idx + 1,
    }));
    onMediaChange(reordered);
  }

  const sortIds = media.map((m, idx) => getItemSortId(m, idx));

  return (
    <div className="space-y-6">
      {/* 1. ZONA DE MULTI-UPLOAD & DRAG-AND-DROP */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`p-6 sm:p-8 border-2 border-dashed transition-all text-center space-y-4 ${
          isDragOver
            ? 'border-[#e8342a] bg-[#e8342a]/10'
            : 'border-[#f5f1ea]/20 bg-[#0c0c0d] hover:border-[#f5f1ea]/40'
        }`}
      >
        <div className="flex justify-center gap-3 text-[#e8342a]">
          <Upload className="w-8 h-8" />
        </div>

        <div className="space-y-1">
          <h4 className="font-display text-sm uppercase tracking-wider text-[#f5f1ea]">
            Carregamento Rápido (1 ou Várias Imagens em Simultâneo)
          </h4>
          <p className="text-xs text-[#f5f1ea]/60 max-w-lg mx-auto">
            Arraste vários renders, plantas e fotografias de uma só vez ou selecione do seu
            computador/telemóvel. Formatos: JPG, PNG, WebP ou AVIF (máx. {MAX_IMAGE_SIZE_LABEL}{' '}
            por imagem).
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleReplaceFileChange}
          className="hidden"
        />

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#e8342a] text-white font-display text-xs uppercase tracking-wider hover:bg-white hover:text-black transition-colors disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>Selecionar Imagens</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display text-xs uppercase tracking-wider hover:border-[#e8342a] hover:text-[#e8342a] transition-colors disabled:opacity-50"
          >
            <Camera className="w-4 h-4" />
            <span>Câmara</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={openLibrary}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display text-xs uppercase tracking-wider hover:border-white hover:text-white transition-colors disabled:opacity-50"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Biblioteca</span>
          </button>
        </div>

        {/* Fila Visual de Pré-visualização Instantânea durante Multi-Upload */}
        {pendingUploads.length > 0 && (
          <div className="pt-4 max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            {pendingUploads.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 p-2.5 border border-[#f5f1ea]/15 bg-[#141416]"
              >
                <div className="w-12 h-9 bg-black overflow-hidden flex-shrink-0 border border-[#f5f1ea]/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.previewUrl}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-grow space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="truncate text-[#f5f1ea]/85 font-medium">{p.name}</span>
                    <span className="font-mono text-[#e8342a] ml-2">
                      {p.status === 'done' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 inline" />
                      ) : p.status === 'error' ? (
                        'Erro'
                      ) : (
                        `${p.progress}%`
                      )}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-[#f5f1ea]/10 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        p.status === 'done'
                          ? 'bg-emerald-400'
                          : p.status === 'error'
                            ? 'bg-red-500'
                            : 'bg-[#e8342a]'
                      }`}
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-red-400 font-medium">
            <div className="flex items-center gap-1.5 text-center">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
            {lastFailedFiles.length > 0 && (
              <button
                type="button"
                onClick={() => handleUploadFiles(lastFailedFiles)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-950/80 border border-red-500/50 text-red-200 hover:text-white hover:bg-red-900 text-[11px] font-display uppercase tracking-wider transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Tentar Novamente ({lastFailedFiles.length})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. GALERIA REORDENÁVEL POR ARRASTAR (DRAG & DROP) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f5f1ea]/10 pb-3">
          <div className="space-y-0.5">
            <h4 className="font-display text-xs uppercase tracking-widest text-[#f5f1ea]/80">
              Galeria do Projeto ({media.length} {media.length === 1 ? 'mídia' : 'mídias'})
            </h4>
            <p className="text-[11px] text-[#f5f1ea]/50">
              Arraste pela pega para reordenar, escolha a imagem de capa e ajuste as legendas.
            </p>
          </div>

          {coverImage && (
            <span className="text-[10px] font-mono text-[#e8342a] uppercase tracking-wider border border-[#e8342a]/30 px-2 py-1 bg-[#e8342a]/5">
              Capa Ativa Definida
            </span>
          )}
        </div>

        {media.length === 0 ? (
          <div className="p-8 border border-[#f5f1ea]/10 bg-[#0c0c0d] text-center space-y-2">
            <ImageIcon className="w-8 h-8 text-[#f5f1ea]/30 mx-auto" />
            <p className="text-xs text-[#f5f1ea]/50">
              Ainda não existem imagens associadas a este projeto. Arraste ficheiros para a zona
              acima.
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={sortIds} strategy={verticalListSortingStrategy}>
              <div className="space-y-4">
                {media.map((item, index) => {
                  const sortId = sortIds[index];
                  const isCover = coverImage === item.url;

                  return (
                    <SortableMediaRow
                      key={sortId}
                      sortId={sortId}
                      item={item}
                      index={index}
                      total={media.length}
                      isCover={isCover}
                      uploading={uploading}
                      isReplacingThis={replacingIndex === index}
                      isConfirmingDelete={confirmDeleteIndex === index}
                      onSetCover={() => {
                        onCoverImageChange(item.url);
                        toast.success('Definida como imagem de capa.');
                      }}
                      onStartReplace={() => {
                        setReplacingIndex(index);
                        replaceInputRef.current?.click();
                      }}
                      onUpdateField={(field, val) => updateItem(index, field, val)}
                      onMove={(dir) => moveItem(index, dir)}
                      onRequestDelete={() => setConfirmDeleteIndex(index)}
                      onConfirmDelete={() => confirmRemoveItem(index)}
                      onCancelDelete={() => setConfirmDeleteIndex(null)}
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* MODAL DA BIBLIOTECA */}
      {isLibraryOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-4xl w-full max-h-[85vh] bg-[#141416] border border-[#f5f1ea]/15 flex flex-col justify-between overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-[#f5f1ea]/10 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg text-[#f5f1ea]">Biblioteca Geral de Imagens</h3>
                <p className="text-xs text-[#f5f1ea]/50">
                  Clique numa imagem para a adicionar à galeria deste projeto.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLibraryOpen(false)}
                className="p-2 text-[#f5f1ea]/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-grow">
              {loadingLibrary ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-xs text-[#f5f1ea]/60">
                  <Loader2 className="w-8 h-8 animate-spin text-[#e8342a]" />
                  <span>A carregar biblioteca...</span>
                </div>
              ) : libraryMedia.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {libraryMedia.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => addFromLibrary(m.url, m.alt)}
                      className="group relative aspect-[4/3] bg-black cursor-pointer border border-[#f5f1ea]/10 hover:border-[#e8342a] overflow-hidden transition-all text-left"
                    >
                      <Image
                        src={m.url}
                        alt={m.alt || 'Imagem da biblioteca'}
                        fill
                        sizes="200px"
                        className="object-cover group-hover:scale-105 transition-transform"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-center py-12 text-xs text-[#f5f1ea]/40">
                  Nenhuma imagem disponível na biblioteca.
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
