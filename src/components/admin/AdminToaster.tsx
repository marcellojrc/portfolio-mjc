'use client';

import { Toaster } from 'sonner';

export function AdminToaster() {
  return (
    <Toaster
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: '#141416',
          border: '1px solid rgba(245, 241, 234, 0.16)',
          color: '#f5f1ea',
          borderRadius: '0px',
          fontFamily: 'var(--font-archivo), sans-serif',
          fontSize: '13px',
        },
      }}
    />
  );
}
