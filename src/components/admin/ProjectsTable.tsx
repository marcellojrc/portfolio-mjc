'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Edit, Trash2, ExternalLink, Eye, EyeOff, Star, Loader2 } from 'lucide-react';
import { safeFetchJson } from '@/lib/api-client';

interface ProjectRecord {
  id: string;
  slug: string;
  number: string;
  title: string;
  category: string;
  location: string;
  year: string;
  coverImage: string;
  published: boolean;
  featured: boolean;
}

interface ProjectsTableProps {
  initialProjects: ProjectRecord[];
}

export function ProjectsTable({ initialProjects }: ProjectsTableProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleTogglePublished(id: string, current: boolean) {
    const next = !current;
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, published: next } : p)));
    try {
      await safeFetchJson(`/api/admin/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: next }),
      });
      toast.success(next ? 'Projeto publicado no site!' : 'Projeto movido para rascunho.');
      router.refresh();
    } catch {
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, published: current } : p)));
      toast.error('Erro ao alterar estado de publicação.');
    }
  }

  async function handleToggleFeatured(id: string, current: boolean) {
    const next = !current;
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, featured: next } : p)));
    try {
      await safeFetchJson(`/api/admin/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: next }),
      });
      toast.success(
        next ? 'Projeto destacado na página Início!' : 'Projeto removido dos destaques.'
      );
      router.refresh();
    } catch {
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, featured: current } : p)));
      toast.error('Erro ao alterar destaque.');
    }
  }

  async function handleDelete(id: string) {
    setLoadingId(id);
    try {
      await safeFetchJson(`/api/admin/projects/${id}`, {
        method: 'DELETE',
      });
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      toast.success('Projeto eliminado com sucesso.');
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao eliminar projeto.');
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Vista Mobile / Tablet Compacta em Cartões */}
      <div className="grid grid-cols-1 gap-4 lg:hidden">
        {projects.map((project) => (
          <div
            key={project.id}
            className="p-4 border border-[#f5f1ea]/10 bg-[#141416] space-y-4"
          >
            <div className="flex items-start gap-4">
              <div className="relative w-20 h-14 bg-black overflow-hidden border border-[#f5f1ea]/10 flex-shrink-0">
                <Image
                  src={project.coverImage}
                  alt={project.title}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-grow">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs text-[#e8342a]">#{project.number}</span>
                  <span className="px-1.5 py-0.5 border border-[#f5f1ea]/15 text-[9px] font-display uppercase tracking-wider text-[#f5f1ea]/75">
                    {project.category}
                  </span>
                </div>
                <Link
                  href={`/admin/projects/${project.id}/edit`}
                  className="font-display text-base text-[#f5f1ea] hover:text-[#e8342a] block truncate mt-0.5"
                >
                  {project.title}
                </Link>
                <span className="text-[11px] text-[#f5f1ea]/50">
                  {project.location} · {project.year}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#f5f1ea]/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTogglePublished(project.id, project.published)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-display uppercase tracking-wider ${
                    project.published
                      ? 'bg-green-950/50 text-green-300 border border-green-500/30'
                      : 'bg-amber-950/50 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {project.published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{project.published ? 'Publicado' : 'Rascunho'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleFeatured(project.id, project.featured)}
                  className={`p-1.5 border border-[#f5f1ea]/10 ${
                    project.featured ? 'text-amber-400' : 'text-[#f5f1ea]/30'
                  }`}
                  aria-label="Alternar destaque"
                >
                  <Star className="w-4 h-4 fill-current" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/projects/${project.id}/edit`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#e8342a] text-white text-[10px] font-display uppercase tracking-wider"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </Link>
                <Link
                  href={`/projects/${project.slug}`}
                  target="_blank"
                  className="p-1.5 border border-[#f5f1ea]/15 text-[#f5f1ea]/70"
                  aria-label="Ver no site"
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(project.id)}
                  className="p-1.5 border border-red-500/20 text-red-400"
                  aria-label="Eliminar projeto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {confirmDeleteId === project.id && (
              <div className="p-3 bg-red-950/60 border border-red-500/40 flex items-center justify-between gap-2 text-xs">
                <span className="text-red-200">Eliminar definitivamente?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={loadingId === project.id}
                    onClick={() => handleDelete(project.id)}
                    className="px-3 py-1 bg-red-600 text-white font-display text-[10px] uppercase"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-3 py-1 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display text-[10px] uppercase"
                  >
                    Não
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Vista Desktop / TV em Tabela Editorial */}
      <div className="hidden lg:block border border-[#f5f1ea]/10 bg-[#141416] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#f5f1ea]/10 bg-[#0c0c0d]/50 uppercase tracking-widest text-[#f5f1ea]/50 text-[10px]">
            <tr>
              <th className="p-4">N.º / Capa</th>
              <th className="p-4">Título do Projeto</th>
              <th className="p-4">Categoria</th>
              <th className="p-4">Localização & Ano</th>
              <th className="p-4 text-center">Estado</th>
              <th className="p-4 text-center">Destaque</th>
              <th className="p-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f5f1ea]/5">
            {projects.map((project) => (
              <tr key={project.id} className="hover:bg-[#f5f1ea]/5 transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <span className="font-display text-sm text-[#e8342a]">{project.number}</span>
                    <div className="relative w-12 h-8 bg-black overflow-hidden border border-[#f5f1ea]/10 flex-shrink-0">
                      <Image
                        src={project.coverImage}
                        alt={project.title}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </td>

                <td className="p-4 font-display text-sm text-[#f5f1ea]">
                  <Link
                    href={`/admin/projects/${project.id}/edit`}
                    className="line-clamp-1 hover:text-[#e8342a] transition-colors"
                  >
                    {project.title}
                  </Link>
                  <span className="text-[10px] font-mono text-[#f5f1ea]/40 font-normal">
                    /{project.slug}
                  </span>
                </td>

                <td className="p-4">
                  <span className="px-2 py-0.5 border border-[#f5f1ea]/15 text-[10px] font-display uppercase tracking-wider text-[#f5f1ea]/80">
                    {project.category}
                  </span>
                </td>

                <td className="p-4 text-[#f5f1ea]/70">
                  <div>{project.location}</div>
                  <span className="text-[10px] font-mono text-[#f5f1ea]/40">{project.year}</span>
                </td>

                <td className="p-4 text-center">
                  <button
                    type="button"
                    onClick={() => handleTogglePublished(project.id, project.published)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-display uppercase tracking-wider transition-colors ${
                      project.published
                        ? 'bg-green-950/50 text-green-300 border border-green-500/30 hover:bg-green-900/60'
                        : 'bg-amber-950/50 text-amber-300 border border-amber-500/30 hover:bg-amber-900/60'
                    }`}
                  >
                    {project.published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{project.published ? 'Publicado' : 'Rascunho'}</span>
                  </button>
                </td>

                <td className="p-4 text-center">
                  <button
                    type="button"
                    onClick={() => handleToggleFeatured(project.id, project.featured)}
                    className={`p-1.5 transition-colors ${
                      project.featured
                        ? 'text-amber-400 hover:text-amber-300'
                        : 'text-[#f5f1ea]/20 hover:text-amber-400'
                    }`}
                    title={project.featured ? 'Remover dos destaques da Home' : 'Destacar na Home'}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </td>

                <td className="p-4 text-right">
                  {confirmDeleteId === project.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={loadingId === project.id}
                        onClick={() => handleDelete(project.id)}
                        className="px-2.5 py-1 bg-red-600 text-white font-display text-[10px] uppercase hover:bg-red-500"
                      >
                        {loadingId === project.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          'Confirmar'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display text-[10px] uppercase"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/projects/${project.slug}`}
                        target="_blank"
                        className="p-1.5 text-[#f5f1ea]/60 hover:text-white hover:bg-[#f5f1ea]/10 transition-colors"
                        title="Ver no site público"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>

                      <Link
                        href={`/admin/projects/${project.id}/edit`}
                        className="p-1.5 text-[#f5f1ea]/60 hover:text-[#e8342a] hover:bg-[#f5f1ea]/10 transition-colors"
                        title="Editar projeto"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(project.id)}
                        className="p-1.5 text-[#f5f1ea]/60 hover:text-red-400 hover:bg-red-950/30 transition-colors"
                        title="Eliminar projeto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
