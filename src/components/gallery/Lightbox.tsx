'use client';

import { useEffect, useCallback } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface GalleryMediaItem {
  url: string;
  alt: string;
  caption?: string | null;
  type?: string;
}

interface LightboxProps {
  media: GalleryMediaItem[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export function Lightbox({
  media,
  currentIndex,
  isOpen,
  onClose,
  onNavigate,
}: LightboxProps) {
  const currentItem = media[currentIndex];

  const handleNext = useCallback(() => {
    if (media.length === 0) return;
    onNavigate((currentIndex + 1) % media.length);
  }, [currentIndex, media.length, onNavigate]);

  const handlePrev = useCallback(() => {
    if (media.length === 0) return;
    onNavigate((currentIndex - 1 + media.length) % media.length);
  }, [currentIndex, media.length, onNavigate]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, handleNext, handlePrev]);

  return (
    <AnimatePresence>
      {isOpen && currentItem && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0c0c0d]/96 backdrop-blur-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Visualizador de imagem em tela cheia"
        >
          {/* Botão Fechar (>= 48x48px para toque fácil) */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 p-3 min-w-[48px] min-h-[48px] flex items-center justify-center text-[#f5f1ea]/80 hover:text-white bg-[#141416]/80 hover:bg-[#e8342a] border border-[#f5f1ea]/15 transition-colors"
            aria-label="Fechar visualizador"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Controles de Navegação */}
          {media.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-3 sm:left-8 z-20 p-3 min-w-[48px] min-h-[48px] flex items-center justify-center text-[#f5f1ea]/80 hover:text-white bg-[#141416]/80 hover:bg-[#e8342a] border border-[#f5f1ea]/15 transition-colors"
                aria-label="Imagem anterior"
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute right-3 sm:right-8 z-20 p-3 min-w-[48px] min-h-[48px] flex items-center justify-center text-[#f5f1ea]/80 hover:text-white bg-[#141416]/80 hover:bg-[#e8342a] border border-[#f5f1ea]/15 transition-colors"
                aria-label="Próxima imagem"
              >
                <ChevronRight className="w-7 h-7" />
              </button>
            </>
          )}

          {/* Imagem Central com Transição Suave */}
          <div className="relative max-w-6xl w-full h-[78vh] mx-4 sm:mx-20 flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentItem.url + currentIndex}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.2 }}
                className="relative w-full h-full"
              >
                <Image
                  src={currentItem.url}
                  alt={currentItem.alt || 'Imagem do projeto'}
                  fill
                  sizes="100vw"
                  className="object-contain"
                  priority
                />
              </motion.div>
            </AnimatePresence>

            <div className="mt-4 px-2 flex flex-col sm:flex-row items-center justify-between gap-2 w-full max-w-3xl text-center sm:text-left">
              <p className="text-xs sm:text-sm text-[#f5f1ea]/85 font-normal">
                {currentItem.caption || currentItem.alt}
              </p>
              <span className="text-xs font-mono text-[#f5f1ea]/50 whitespace-nowrap">
                {currentIndex + 1} / {media.length}
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
