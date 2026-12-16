'use client';

import { useEffect } from 'react';

interface UseSaveShortcutOptions {
  onSave: () => void;
  enabled?: boolean;
  isDirty?: boolean;
}

/**
 * Ativa o atalho universal Ctrl+S / Cmd+S nos formulários do CMS
 * e protege contra fecho acidental do separador quando existem alterações por guardar.
 */
export function useSaveShortcut({
  onSave,
  enabled = true,
  isDirty = false,
}: UseSaveShortcutOptions) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onSave]);

  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
}
