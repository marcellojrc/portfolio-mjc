'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { Search, SlidersHorizontal } from 'lucide-react';

interface ProjectItem {
  id: string;
  slug: string;
  number: string;
  title: string;
  category: string;
  location: string;
  year: string;
  area: string | null;
  role?: string | null;
  coverImage: string;
  description: string;
  software: string | null;
  featured: boolean;
}

interface ProjectsCatalogProps {
  initialProjects: ProjectItem[];
}

const DEFAULT_CATEGORIES = [
  'Todos',
  'Habitacional',
  'Equipamento',
  'Urbano',
  'Reabilitação',
  'Interiores',
  'BIM & Técnico',
];

export function ProjectsCatalog({ initialProjects }: ProjectsCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => {
    const present = new Set(initialProjects.map((p) => p.category));
    return DEFAULT_CATEGORIES.filter(
      (cat) =>
        cat === 'Todos' ||
        Array.from(present).some((pCat) => pCat.toLowerCase().includes(cat.toLowerCase()))
    );
  }, [initialProjects]);

  const filteredProjects = useMemo(() => {
    return initialProjects.filter((project) => {
      const matchesCategory =
        selectedCategory === 'Todos' ||
        project.category.toLowerCase().includes(selectedCategory.toLowerCase());

      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        query === '' ||
        project.title.toLowerCase().includes(query) ||
        project.location.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query) ||
        (project.role && project.role.toLowerCase().includes(query)) ||
        (project.software && project.software.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [initialProjects, selectedCategory, searchQuery]);

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Barra de Filtros e Pesquisa */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-[#f5f1ea]/10 pb-8">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorias de projetos">
          {categories.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`relative px-4 py-2.5 min-h-[40px] text-xs font-display uppercase tracking-wider transition-colors border ${
                  isActive
                    ? 'border-[#e8342a] text-white'
                    : 'bg-[#121214] border-[#f5f1ea]/15 text-[#f5f1ea]/70 hover:border-[#f5f1ea]/40 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="catalog-active-category"
                    className="absolute inset-0 bg-[#e8342a] z-0"
                    transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                  />
                )}
                <span className="relative z-10">{category}</span>
              </button>
            );
          })}
        </div>

        <div className="relative lg:max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#f5f1ea]/40" />
          <input
            type="text"
            placeholder="Pesquisar título, local, papel ou software..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 min-h-[42px] text-xs bg-[#121214] border border-[#f5f1ea]/15 text-[#f5f1ea] placeholder:text-[#f5f1ea]/35 focus:outline-none focus:border-[#e8342a] transition-colors"
          />
        </div>
      </div>

      {/* Contador de Resultados */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-widest text-[#f5f1ea]/50">
        <span>
          A exibir <span className="text-[#e8342a] font-semibold">{filteredProjects.length}</span>{' '}
          de {initialProjects.length} projetos
        </span>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#e8342a]" />
          <span>Filtro: {selectedCategory}</span>
        </div>
      </div>

      {/* Grelha Animada de Projetos */}
      {filteredProjects.length > 0 ? (
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project) => (
              <motion.div
                layout
                key={project.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                <ProjectCard
                  slug={project.slug}
                  number={project.number}
                  title={project.title}
                  category={project.category}
                  location={project.location}
                  year={project.year}
                  area={project.area}
                  role={project.role}
                  coverImage={project.coverImage}
                  description={project.description}
                  featured={project.featured}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div className="text-center py-24 border border-dashed border-[#f5f1ea]/15 space-y-4">
          <p className="text-base text-[#f5f1ea]/60">
            Nenhum projeto encontrado para os critérios selecionados.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Todos');
              setSearchQuery('');
            }}
            className="px-4 py-2.5 text-xs font-display uppercase tracking-widest bg-[#e8342a] text-white hover:bg-white hover:text-black transition-colors"
          >
            Limpar Filtros
          </button>
        </div>
      )}
    </div>
  );
}
