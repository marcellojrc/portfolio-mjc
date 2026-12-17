import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/db';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import {
  getPersonSchema,
  getProjectListSchema,
  getWebSiteSchema,
  getWebPageSchema,
} from '@/lib/seo';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Wrench,
} from 'lucide-react';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const rawSettings = await prisma.siteSettings.findMany({
    where: {
      key: {
        in: [
          'site_title',
          'site_description',
          'author_name',
          'hero_personal_intro',
          'about_portrait',
        ],
      },
    },
  });

  const s = Object.fromEntries(rawSettings.map((item) => [item.key, item.value]));
  const authorName = s.author_name || 'Marcelo Júnior Cumbe';
  const title = s.site_title || `${authorName} — Portfólio & CV de Arquitetura`;
  const description = (
    s.hero_personal_intro ||
    s.site_description ||
    'Portfólio e CV de arquitetura, planeamento físico, modelação BIM e cartografia GIS em Maputo, Moçambique.'
  ).slice(0, 160);
  const portrait = s.about_portrait || '/images/about_portrait.jpg';

  return {
    title,
    description,
    alternates: {
      canonical: '/',
    },
    openGraph: {
      title,
      description,
      url: '/',
      images: [
        {
          url: portrait,
          alt: `${authorName} — Portfólio de Arquitetura`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [portrait],
    },
  };
}

export default async function HomePage() {
  const [
    featuredProjects,
    allProjectsCount,
    experiences,
    educations,
    skills,
    rawSettings,
  ] = await Promise.all([
    prisma.project.findMany({
      where: { published: true, featured: true },
      orderBy: { order: 'asc' },
      take: 6,
    }),
    prisma.project.count({ where: { published: true } }),
    prisma.experience.findMany({
      orderBy: { order: 'asc' },
      take: 3,
    }),
    prisma.education.findMany({
      orderBy: { order: 'asc' },
      take: 2,
    }),
    prisma.skill.findMany({
      orderBy: { order: 'asc' },
      take: 10,
    }),
    prisma.siteSettings.findMany(),
  ]);

  const settings = Object.fromEntries(rawSettings.map((s) => [s.key, s.value]));

  const authorName = settings.author_name || 'Marcelo Júnior Cumbe';
  const presentationTitle =
    settings.about_presentation_title ||
    'Arquiteto & Planeador Físico em formação contínua.';
  const availability =
    settings.author_availability ||
    'Disponível para Projetos, Estágio & Consultoria BIM';
  const personalIntro =
    settings.hero_personal_intro ||
    settings.about_bio_p1 ||
    'Finalista de Arquitetura e Planeamento Físico na Universidade Eduardo Mondlane (UEM), em Maputo. Uno o rigor construtivo, a modelação paramétrica BIM (Revit & Dynamo) e o mapeamento territorial GIS a projetos pensados para as pessoas e para a realidade das nossas cidades.';
  const portrait = settings.about_portrait || '/images/about_portrait.jpg';
  const heroBg = settings.hero_bg_image || '/images/hero_bg.jpg';
  const workBase = settings.about_work_base || 'Catembe, Maputo · Moçambique';
  const focus = settings.about_focus || 'BIM · GIS · Arquitetura Sustentável';
  const cvUrl =
    settings.author_cv_url ||
    'https://drive.google.com/file/d/1PLqDbRhrFCbv4OgxCZhGxB1yKRgxhRoX/view?usp=sharing';
  const authorEmail = settings.author_email || 'marcelojuniord07@gmail.com';
  const authorLinkedin =
    settings.author_linkedin || 'https://www.linkedin.com/in/marcellojrc/';

  const activities = [
    {
      img: settings.activity_1_img || '/images/activity_1.jpg',
      caption:
        settings.activity_1_caption || 'Docência de Revit (BIM) — CFM Beira 2025',
    },
    {
      img: settings.activity_2_img || '/images/activity_2.jpg',
      caption: settings.activity_2_caption || 'Participação em Workshop GIZ 2024',
    },
    {
      img: settings.activity_3_img || '/images/activity_3.jpg',
      caption:
        settings.activity_3_caption ||
        'Mapeamento Colaborativo YouthMappers 2025',
    },
  ];

  const primaryEducation = educations[0];

  const homepageSchema = [
    getPersonSchema({
      name: authorName,
      image: portrait,
      jobTitle: presentationTitle,
      description: personalIntro,
      email: authorEmail,
      locality: workBase,
      knowsAbout: skills.map((s) => s.name),
      sameAs: [
        authorLinkedin,
        settings.author_instagram || 'https://www.instagram.com/marcellojrc/',
        'https://github.com/marcellojrc',
      ],
    }),
    getWebSiteSchema({
      name: settings.site_title || 'MJC Architecture',
      description: settings.site_description || personalIntro,
    }),
    getWebPageSchema({
      path: '/',
      name: `${authorName} — Portfólio & CV de Arquitetura, BIM e Planeamento Físico`,
      description: personalIntro,
    }),
    getProjectListSchema(featuredProjects, 'Obras em Destaque — MJC Architecture'),
  ];

  return (
    <div className="space-y-20 sm:space-y-32 pb-24">
      <JsonLd data={homepageSchema} />

      {/* 1. HERO PESSOAL & IDENTIDADE DE AUTOR (QUEM SOU + EXTENSÃO DO CV) */}
      <section className="relative overflow-hidden border-b border-[#f5f1ea]/12 bg-[#0c0c0d] pt-8 pb-16 sm:pt-14 sm:pb-24">
        {/* Atmosfera Arquitetónica Subtil de Fundo */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <Image
            src={heroBg}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-15 brightness-75"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0c0c0d]/85 via-[#0c0c0d]/92 to-[#0c0c0d]" />
        </div>

        <div className="arch-container relative z-10 space-y-10">
          {/* Barra Superior de Identidade & Disponibilidade */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f5f1ea]/12 pb-5">
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-[#141416]/90 border border-[#f5f1ea]/15">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#f5f1ea]/85 font-medium">
                {availability}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#d98a4f]">
              <MapPin className="w-3.5 h-3.5 text-[#e8342a] flex-shrink-0" />
              <span>{workBase}</span>
            </div>
          </div>

          {/* Grelha Principal: Narrativa Pessoal (7 cols) + Retrato & Ficha Rápida (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Coluna Esquerda — Voz Pessoal & Ações */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <span className="text-[11px] font-display uppercase tracking-[0.22em] text-[#e8342a] block">
                  Portfólio & Curriculum Vitae Vivo
                </span>
                <h1 className="font-display text-4xl sm:text-6xl xl:text-7xl tracking-tight leading-[0.94] text-[#f5f1ea]">
                  {authorName.toUpperCase()}
                </h1>
                <p className="font-display text-lg sm:text-2xl text-[#d98a4f] normal-case tracking-normal leading-snug pt-1">
                  {presentationTitle}
                </p>
              </div>

              <p className="text-base sm:text-lg text-[#f5f1ea]/80 leading-relaxed max-w-2xl font-normal">
                {personalIntro}
              </p>

              {/* Destaques Rápidos de Identidade */}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-3 py-1 bg-[#141416] border border-[#f5f1ea]/12 text-[11px] font-mono text-[#f5f1ea]/80">
                  {primaryEducation?.institution || 'Universidade Eduardo Mondlane (UEM)'}
                </span>
                <span className="px-3 py-1 bg-[#141416] border border-[#f5f1ea]/12 text-[11px] font-mono text-[#f5f1ea]/80">
                  {focus}
                </span>
              </div>

              {/* Botões Principais (Obras + CV PDF + Contacto) */}
              <div className="flex flex-wrap items-center gap-3.5 pt-3">
                <Link
                  href="/projects"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] bg-[#e8342a] text-white font-display text-xs uppercase tracking-widest hover:bg-white hover:text-[#0c0c0d] transition-all"
                >
                  <span>Ver Projetos ({allProjectsCount})</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>

                {cvUrl && (
                  <a
                    href={cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] bg-[#f5f1ea] text-[#0c0c0d] font-display text-xs uppercase tracking-widest hover:bg-[#d98a4f] hover:text-white transition-all"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Baixar CV Completo</span>
                  </a>
                )}

                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] border border-[#f5f1ea]/25 text-[#f5f1ea] font-display text-xs uppercase tracking-widest hover:border-[#e8342a] hover:text-[#e8342a] transition-all"
                >
                  <span>Falar Comigo</span>
                </Link>
              </div>
            </div>

            {/* Coluna Direita — Retrato Editorial & Ficha Pessoal */}
            <div className="lg:col-span-5 max-w-md lg:max-w-none mx-auto w-full space-y-4">
              <div className="relative aspect-[4/5] overflow-hidden border border-[#f5f1ea]/20 bg-[#141416] group shadow-2xl">
                <Image
                  src={portrait}
                  alt={`${authorName} — Retrato Profissional`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 40vw"
                  className="object-cover object-center contrast-105 group-hover:scale-[1.03] transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c0d]/85 via-transparent to-transparent" />

                <div className="absolute bottom-0 inset-x-0 p-5 flex items-end justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#e8342a] block">
                      Perfil do Autor
                    </span>
                    <p className="font-display text-base text-[#f5f1ea]">{authorName}</p>
                  </div>
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0c0c0d]/90 backdrop-blur-md border border-[#f5f1ea]/20 text-[10px] font-display uppercase tracking-wider text-[#f5f1ea] hover:border-[#e8342a] hover:text-[#e8342a] transition-colors"
                  >
                    <span>Minha História</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SNAPSHOT EXECUTIVO DO CV (FORMAÇÃO + EXPERIÊNCIA + SOFTWARE + MÉTRICAS) */}
      <RevealSection className="arch-container space-y-10">
        {/* Indicadores Chave */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 border-b border-[#f5f1ea]/12 pb-10">
          <div className="space-y-1">
            <span className="font-display text-3xl sm:text-5xl text-[#e8342a]">
              {settings.hero_stat_1_val || String(allProjectsCount)}
            </span>
            <p className="text-xs uppercase tracking-widest text-[#f5f1ea]/65">
              {settings.hero_stat_1_lbl || 'Projetos no Catálogo'}
            </p>
          </div>
          <div className="space-y-1">
            <span className="font-display text-3xl sm:text-5xl text-[#f5f1ea]">
              {settings.hero_stat_2_val || 'BIM'}
            </span>
            <p className="text-xs uppercase tracking-widest text-[#f5f1ea]/65">
              {settings.hero_stat_2_lbl || 'Revit Avançado & Dynamo'}
            </p>
          </div>
          <div className="space-y-1">
            <span className="font-display text-3xl sm:text-5xl text-[#e8342a]">
              {settings.hero_stat_3_val || 'GIS'}
            </span>
            <p className="text-xs uppercase tracking-widest text-[#f5f1ea]/65">
              {settings.hero_stat_3_lbl || 'Mapeamento Humanitário'}
            </p>
          </div>
          <div className="space-y-1">
            <span className="font-display text-3xl sm:text-5xl text-[#f5f1ea]">
              {settings.hero_stat_4_val || '3D'}
            </span>
            <p className="text-xs uppercase tracking-widest text-[#f5f1ea]/65">
              {settings.hero_stat_4_lbl || 'Modelação & Execução'}
            </p>
          </div>
        </div>

        {/* 3 Colunas Vivas do CV */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
                01 — Síntese Curricular
              </span>
              <h2 className="font-display text-2xl sm:text-4xl text-[#f5f1ea]">
                QUEM SOU & PERCURSO TÉCNICO
              </h2>
            </div>
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-xs font-display uppercase tracking-widest text-[#f5f1ea]/75 hover:text-[#e8342a] transition-colors"
            >
              <span>Ver Perfil & CV Detalhado</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            {/* Pilar 1: Formação */}
            <div className="lg:col-span-4 p-6 sm:p-7 border border-[#f5f1ea]/12 bg-[#121214] flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
                    Formação Académica
                  </span>
                  <GraduationCap className="w-5 h-5 text-[#e8342a]" />
                </div>

                <div className="space-y-4">
                  {educations.map((edu) => (
                    <div
                      key={edu.id}
                      className="space-y-1 border-l-2 border-[#e8342a]/60 pl-3.5"
                    >
                      <span className="text-[11px] font-mono text-[#d98a4f] uppercase">
                        {edu.period}
                      </span>
                      <h3 className="font-display text-base text-[#f5f1ea] leading-snug">
                        {edu.degree}
                      </h3>
                      <p className="text-xs text-[#f5f1ea]/70">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/about#formacao"
                className="inline-flex items-center gap-1.5 text-[11px] font-display uppercase tracking-wider text-[#f5f1ea]/70 hover:text-[#e8342a] transition-colors pt-3 border-t border-[#f5f1ea]/10"
              >
                <span>Ver Qualificações</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Pilar 2: Experiência & Docência */}
            <div className="lg:col-span-4 p-6 sm:p-7 border border-[#f5f1ea]/12 bg-[#121214] flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
                    Experiência & Docência
                  </span>
                  <Briefcase className="w-5 h-5 text-[#e8342a]" />
                </div>

                <div className="space-y-4">
                  {experiences.map((exp) => (
                    <div
                      key={exp.id}
                      className="space-y-1 border-l-2 border-[#f5f1ea]/20 pl-3.5"
                    >
                      <span className="text-[11px] font-mono text-[#e8342a] uppercase">
                        {exp.period}
                      </span>
                      <h3 className="font-display text-sm sm:text-base text-[#f5f1ea] leading-snug">
                        {exp.role}
                      </h3>
                      <p className="text-xs text-[#f5f1ea]/65">{exp.organization}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/experience"
                className="inline-flex items-center gap-1.5 text-[11px] font-display uppercase tracking-wider text-[#f5f1ea]/70 hover:text-[#e8342a] transition-colors pt-3 border-t border-[#f5f1ea]/10"
              >
                <span>Ver Trajetória Completa</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Pilar 3: Software & Ferramentas */}
            <div className="lg:col-span-4 p-6 sm:p-7 border border-[#f5f1ea]/12 bg-[#121214] flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
                    Arsenal Técnico & BIM/GIS
                  </span>
                  <Wrench className="w-5 h-5 text-[#e8342a]" />
                </div>

                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0c0c0d] border border-[#f5f1ea]/12 text-xs text-[#f5f1ea]/90 hover:border-[#e8342a]/60 transition-colors"
                    >
                      <span className="font-medium">{skill.name}</span>
                      <span className="text-[10px] font-mono text-[#e8342a]">
                        · {skill.level}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <Link
                href="/about#ferramentas"
                className="inline-flex items-center gap-1.5 text-[11px] font-display uppercase tracking-wider text-[#f5f1ea]/70 hover:text-[#e8342a] transition-colors pt-3 border-t border-[#f5f1ea]/10"
              >
                <span>Ver Caixa de Ferramentas</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* 3. OBRAS EM DESTAQUE (O QUE JÁ FIZ) */}
      <RevealSection className="arch-container space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-[#f5f1ea]/10 pb-6">
          <div className="space-y-2">
            <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
              02 — Prova Prática & Autoria
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-[#f5f1ea]">
              OBRAS & PROJETOS EM DESTAQUE
            </h2>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-xs font-display uppercase tracking-widest text-[#f5f1ea] hover:text-[#e8342a] transition-colors"
          >
            <span>Ver Todos os {allProjectsCount} Projetos</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featuredProjects.map((project) => (
            <StaggerItem key={project.id} className="h-full">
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
            </StaggerItem>
          ))}
        </StaggerGrid>
      </RevealSection>

      {/* 4. EM CAMPO, DOCÊNCIA & COMUNIDADE (A ALMA PESSOAL DO SOBRE NO INÍCIO) */}
      <RevealSection className="bg-[#141416] border-y border-[#f5f1ea]/10 py-16 sm:py-24">
        <div className="arch-container space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
                03 — Para Além do Estúdio
              </span>
              <h2 className="font-display text-3xl sm:text-5xl text-[#f5f1ea] leading-[1.02]">
                PRÁTICA EM CAMPO, DOCÊNCIA BIM & IMPACTO SOCIAL.
              </h2>
            </div>
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm sm:text-base text-[#f5f1ea]/75 leading-relaxed">
                {settings.about_bio_p3 ||
                  'Da formação corporativa em Autodesk Revit para equipas técnicas (CFM-Beira) à coordenação de campanhas de mapeamento aberto na YouthMappers Moçambique e workshops GIZ.'}
              </p>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-xs font-display uppercase tracking-widest text-[#e8342a] hover:text-white transition-colors"
              >
                <span>Conhecer a Minha História Completa</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {activities.map((act, index) => (
              <StaggerItem key={act.caption + index}>
                <div className="relative aspect-[4/3] overflow-hidden border border-[#f5f1ea]/12 bg-[#0c0c0d] group">
                  <Image
                    src={act.img}
                    alt={act.caption}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/95 via-black/75 to-transparent">
                    <p className="text-xs text-[#f5f1ea] font-medium">{act.caption}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </RevealSection>

      {/* 5. DOMÍNIOS DE PRÁTICA INTEGRADA */}
      <RevealSection className="arch-container space-y-10">
        <div className="space-y-2 border-b border-[#f5f1ea]/10 pb-6">
          <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            04 — Competências Aplicadas
          </span>
          <h2 className="font-display text-3xl sm:text-5xl text-[#f5f1ea]">
            DISCIPLINAS QUE ARTICULO
          </h2>
        </div>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StaggerItem>
            <div className="h-full p-7 border border-[#f5f1ea]/10 bg-[#121214] hover:border-[#e8342a]/50 transition-colors space-y-4">
              <Building2 className="w-8 h-8 text-[#e8342a]" />
              <h3 className="font-display text-xl text-[#f5f1ea]">Projeto Arquitetónico</h3>
              <p className="text-sm text-[#f5f1ea]/65 leading-relaxed">
                Habitação unifamiliar e multifamiliar, equipamentos de ensino e saúde, interiores e
                reabilitação bioclimática.
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="h-full p-7 border border-[#f5f1ea]/10 bg-[#121214] hover:border-[#e8342a]/50 transition-colors space-y-4">
              <Compass className="w-8 h-8 text-[#e8342a]" />
              <h3 className="font-display text-xl text-[#f5f1ea]">Planeamento Urbano</h3>
              <p className="text-sm text-[#f5f1ea]/65 leading-relaxed">
                Masterplans territoriais, requalificação de tecidos informais, mobilidade suave e
                desenho de espaço público.
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="h-full p-7 border border-[#f5f1ea]/10 bg-[#121214] hover:border-[#e8342a]/50 transition-colors space-y-4">
              <Layers className="w-8 h-8 text-[#e8342a]" />
              <h3 className="font-display text-xl text-[#f5f1ea]">Modelação BIM</h3>
              <p className="text-sm text-[#f5f1ea]/65 leading-relaxed">
                Coordenação em Revit, rotinas paramétricas em Dynamo, mapas de quantidades e
                documentação rigorosa de execução.
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="h-full p-7 border border-[#f5f1ea]/10 bg-[#121214] hover:border-[#e8342a]/50 transition-colors space-y-4">
              <MapPin className="w-8 h-8 text-[#e8342a]" />
              <h3 className="font-display text-xl text-[#f5f1ea]">Cartografia & GIS</h3>
              <p className="text-sm text-[#f5f1ea]/65 leading-relaxed">
                Análise espacial com QGIS, dados abertos OpenStreetMap e levantamentos de campo
                para resiliência urbana.
              </p>
            </div>
          </StaggerItem>
        </StaggerGrid>
      </RevealSection>

      {/* 6. CONVITE PESSOAL & CONTACTO DIRETO */}
      <RevealSection className="arch-container">
        <div className="relative border border-[#f5f1ea]/15 bg-gradient-to-br from-[#141416] via-[#121214] to-[#0c0c0d] p-8 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
              Contacto Direto com {authorName.split(' ')[0]}
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-[#f5f1ea] leading-tight">
              VAMOS CONVERSAR SOBRE UM PROJETO OU OPORTUNIDADE?
            </h2>
            <p className="text-sm sm:text-base text-[#f5f1ea]/70 leading-relaxed">
              Disponível para integrar equipas de arquitetura, consultoria e formação BIM,
              planeamento territorial e projetos de execução em Moçambique ou remotamente.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-[#f5f1ea]/65">
              <a
                href={`mailto:${authorEmail}`}
                className="inline-flex items-center gap-1.5 hover:text-[#e8342a] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#e8342a]" />
                <span>{authorEmail}</span>
              </a>
              <span>·</span>
              <a
                href={authorLinkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#e8342a] transition-colors"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 w-full lg:w-auto">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center px-7 py-4 min-h-[48px] bg-[#e8342a] text-white font-display text-xs uppercase tracking-widest hover:bg-white hover:text-black transition-all duration-200 shadow-xl"
            >
              Enviar Mensagem
            </Link>
            {cvUrl && (
              <a
                href={cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 min-h-[48px] border border-[#f5f1ea]/25 text-[#f5f1ea] font-display text-xs uppercase tracking-widest hover:bg-[#f5f1ea] hover:text-[#0c0c0d] transition-all"
              >
                <FileText className="w-4 h-4" />
                <span>CV (PDF)</span>
              </a>
            )}
          </div>
        </div>
      </RevealSection>
    </div>
  );
}
