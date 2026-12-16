'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Edit3, LayoutDashboard, Plus, ChevronDown, ChevronUp } from 'lucide-react';

interface AdminFloatingBarProps {
  userName: string;
}

export function AdminFloatingBar({ userName }: AdminFloatingBarProps) {
  const pathname = usePathname();
  const [minimized, setMinimized] = useState(false);
  const [resolvedProjectId, setResolvedProjectId] = useState<string | null>(null);

  const projectSlugMatch = pathname?.match(/^\/projects\/([^/]+)$/);
  const currentProjectSlug = projectSlugMatch ? projectSlugMatch[1] : null;

  useEffect(() => {
    let active = true;
    if (!currentProjectSlug) {
      setResolvedProjectId(null);
      return;
    }

    fetch(`/api/admin/projects/by-slug/${encodeURIComponent(currentProjectSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.project?.id) {
          setResolvedProjectId(data.project.id);
        }
      })
      .catch(() => {
        // fallback silencioso
      });

    return () => {
      active = false;
    };
  }, [currentProjectSlug]);

  let primaryAction = {
    label: 'Editar Perfil & Início',
    href: '/admin/about',
    icon: Edit3,
  };

  if (pathname === '/about') {
    primaryAction = {
      label: 'Editar Sobre & Fotos',
      href: '/admin/about',
      icon: Edit3,
    };
  } else if (pathname === '/experience') {
    primaryAction = {
      label: 'Editar Experiências',
      href: '/admin/experience',
      icon: Edit3,
    };
  } else if (pathname === '/projects') {
    primaryAction = {
      label: 'Novo Projeto',
      href: '/admin/projects/new',
      icon: Plus,
    };
  } else if (currentProjectSlug) {
    primaryAction = {
      label: 'Editar Este Projeto',
      href: resolvedProjectId
        ? `/admin/projects/${resolvedProjectId}/edit`
        : '/admin/projects',
      icon: Edit3,
    };
  } else if (pathname === '/contact') {
    primaryAction = {
      label: 'Editar Contactos',
      href: '/admin/settings',
      icon: Edit3,
    };
  }

  const ActionIcon = primaryAction.icon;

  if (minimized) {
    return (
      <div
        data-testid="admin-floating-bar"
        className="fixed bottom-4 right-4 z-[90] flex items-center"
      >
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#141416]/95 backdrop-blur-md border border-[#e8342a]/60 text-[#f5f1ea] shadow-2xl text-[11px] font-display uppercase tracking-wider hover:bg-[#e8342a] hover:text-white transition-colors"
          aria-label="Expandir barra de modo editor"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Editor</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="admin-floating-bar"
      className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:right-6 z-[90] flex items-center justify-between sm:justify-start gap-2 sm:gap-3 px-3.5 py-2.5 bg-[#141416]/95 backdrop-blur-xl border border-[#f5f1ea]/20 shadow-2xl"
    >
      <div className="hidden md:flex items-center gap-2 pr-2 border-r border-[#f5f1ea]/15">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#f5f1ea]/70">
          Modo Editor · {userName.split(' ')[0]}
        </span>
      </div>

      <Link
        href={primaryAction.href}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#e8342a] text-white font-display text-[11px] uppercase tracking-wider hover:bg-white hover:text-[#0c0c0d] transition-colors"
      >
        <ActionIcon className="w-3.5 h-3.5" />
        <span>{primaryAction.label}</span>
      </Link>

      <Link
        href="/admin/dashboard"
        className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#f5f1ea]/20 text-[#f5f1ea]/85 font-display text-[11px] uppercase tracking-wider hover:border-[#f5f1ea] hover:text-white transition-colors"
      >
        <LayoutDashboard className="w-3.5 h-3.5" />
        <span className="hidden xs:inline sm:inline">Painel</span>
      </Link>

      <button
        type="button"
        onClick={() => setMinimized(true)}
        className="p-1.5 text-[#f5f1ea]/50 hover:text-white transition-colors"
        title="Minimizar barra de edição"
        aria-label="Minimizar barra de edição"
      >
        <ChevronDown className="w-4 h-4" />
      </button>
    </div>
  );
}
