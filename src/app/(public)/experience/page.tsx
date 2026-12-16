import { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { ArrowUpRight, FileText } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { StaggerGrid, StaggerItem } from '@/components/motion/MotionPrimitives';
import { getWebPageSchema } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Trajetória Profissional & Docência',
  description:
    'Experiência profissional de Marcelo Júnior Cumbe em arquitetura, docência de software BIM (Revit) e coordenação de mapeamento humanitário digital.',
  alternates: {
    canonical: '/experience',
  },
  openGraph: {
    title: 'Trajetória Profissional & Docência | MJC Architecture',
    description:
      'Experiência profissional de Marcelo Júnior Cumbe em arquitetura, docência de software BIM (Revit) e coordenação de mapeamento humanitário digital.',
    url: '/experience',
  },
};

export const revalidate = 60;

export default async function ExperiencePage() {
  const [experiences, cvSetting] = await Promise.all([
    prisma.experience.findMany({
      orderBy: { order: 'asc' },
    }),
    prisma.siteSettings.findUnique({
      where: { key: 'author_cv_url' },
    }),
  ]);

  const cvUrl =
    cvSetting?.value ||
    'https://drive.google.com/file/d/1PLqDbRhrFCbv4OgxCZhGxB1yKRgxhRoX/view?usp=sharing';

  const experienceSchema = getWebPageSchema({
    path: '/experience',
    name: 'Trajetória Profissional & Docência | MJC Architecture',
    description:
      'Experiência profissional de Marcelo Júnior Cumbe em arquitetura, docência de software BIM (Revit) e coordenação de mapeamento humanitário digital.',
    breadcrumbs: [
      { name: 'Início', url: '/' },
      { name: 'Experiência', url: '/experience' },
    ],
  });

  return (
    <div className="arch-container py-12 sm:py-20 space-y-16">
      <JsonLd data={experienceSchema} />

      {/* Cabeçalho com Download Direto do CV */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#f5f1ea]/15 pb-8">
        <div className="space-y-4 max-w-3xl">
          <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            Curriculum Vitae · Carreira & Contribuições
          </span>
          <h1 className="font-display text-4xl sm:text-6xl text-[#f5f1ea] tracking-tight">
            TRAJETÓRIA PROFISSIONAL
          </h1>
          <p className="text-base text-[#f5f1ea]/70 leading-relaxed font-normal">
            Percurso de prática em ateliês de arquitetura, formação técnica para empresas públicas
            e liderança em iniciativas internacionais de dados geoespaciais abertos.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {cvUrl && (
            <a
              href={cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-[#e8342a] text-white font-display text-xs uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Baixar CV (PDF)</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
          <Link
            href="/about"
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] border border-[#f5f1ea]/20 text-xs font-display uppercase tracking-widest text-[#f5f1ea] hover:border-[#e8342a] hover:text-[#e8342a] transition-colors"
          >
            <span>Formação & Software</span>
          </Link>
        </div>
      </div>

      {/* Linha do Tempo Editorial Animada */}
      <StaggerGrid className="relative border-l border-[#f5f1ea]/15 ml-3 sm:ml-8 space-y-12 pl-6 sm:pl-10">
        {experiences.map((exp) => (
          <StaggerItem key={exp.id}>
            <div className="relative group space-y-3">
              <div className="absolute -left-[31px] sm:-left-[47px] top-1.5 w-3 h-3 bg-[#e8342a] border-2 border-[#0c0c0d] group-hover:scale-125 transition-transform" />

              <span className="text-xs font-mono uppercase text-[#e8342a] tracking-wider block">
                {exp.period}
              </span>

              <div>
                <h3 className="font-display text-2xl text-[#f5f1ea] group-hover:text-[#e8342a] transition-colors">
                  {exp.role}
                </h3>
                <p className="text-sm font-medium text-[#d98a4f]">{exp.organization}</p>
              </div>

              <p className="text-base text-[#f5f1ea]/72 leading-relaxed max-w-3xl font-normal">
                {exp.description}
              </p>
            </div>
          </StaggerItem>
        ))}
      </StaggerGrid>
    </div>
  );
}
