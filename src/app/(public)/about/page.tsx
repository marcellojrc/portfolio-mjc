import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { ArrowUpRight, Wrench, FileText } from 'lucide-react';
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  getPersonSchema,
  getWebPageSchema,
} from '@/lib/seo';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const rawSettings = await prisma.siteSettings.findMany({
    where: {
      key: { in: ['author_name', 'about_bio_p1', 'about_portrait'] },
    },
  });
  const s = Object.fromEntries(rawSettings.map((item) => [item.key, item.value]));
  const authorName = s.author_name || 'Marcelo Júnior Cumbe';
  const description = (
    s.about_bio_p1 ||
    'Perfil profissional, formação académica, filosofia arquitetónica e ferramentas de Marcelo Júnior Cumbe.'
  ).slice(0, 160);
  const portrait = s.about_portrait || '/images/about_portrait.jpg';

  return {
    title: `Sobre ${authorName}`,
    description,
    alternates: {
      canonical: '/about',
    },
    openGraph: {
      title: `Sobre ${authorName} | MJC Architecture`,
      description,
      url: '/about',
      images: [{ url: portrait, alt: authorName }],
    },
  };
}

export default async function AboutPage() {
  const [skills, educations, rawSettings] = await Promise.all([
    prisma.skill.findMany({ orderBy: { order: 'asc' } }),
    prisma.education.findMany({ orderBy: { order: 'asc' } }),
    prisma.siteSettings.findMany(),
  ]);

  const settings = Object.fromEntries(rawSettings.map((s) => [s.key, s.value]));

  const authorName = settings.author_name || 'MARCELO JÚNIOR CUMBE';
  const presentationTitle =
    settings.about_presentation_title ||
    'Arquiteto & Planeador Físico em formação contínua.';
  const bioP1 =
    settings.about_bio_p1 ||
    'Estudante finalista de Arquitetura e Planeamento Físico na Universidade Eduardo Mondlane (UEM), com conclusão prevista para fevereiro de 2027. Desde a infância fascinado pelos processos de construção civil e pela dinâmica do território, encontrei na arquitetura o canal ideal para articular rigor técnico, criatividade espacial e responsabilidade social.';
  const bioP2 =
    settings.about_bio_p2 ||
    'Durante a minha trajetória académica e profissional, especializei-me na modelagem de informação da construção (BIM com Autodesk Revit e Dynamo) e na aplicação de Sistemas de Informação Geográfica (SIG com QGIS e OpenStreetMap), conectando o desenho do edifício às necessidades de infraestrutura e gestão urbana das cidades moçambicanas.';
  const bioP3 =
    settings.about_bio_p3 ||
    'Atuei como coordenador da comunidade YouthMappers Moçambique, liderando equipas em campanhas internacionais de dados abertos para mitigação de riscos de desastres e planeamento participativo em assentamentos informais.';

  const portrait = settings.about_portrait || '/images/about_portrait.jpg';
  const workBase = settings.about_work_base || 'Catembe, Maputo';
  const focus = settings.about_focus || 'BIM · GIS · Arquitetura Sustentável';
  const cvUrl =
    settings.author_cv_url ||
    'https://drive.google.com/file/d/1PLqDbRhrFCbv4OgxCZhGxB1yKRgxhRoX/view?usp=sharing';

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

  const aboutSchema = [
    getPersonSchema({
      name: authorName,
      image: portrait,
      jobTitle: presentationTitle,
      description: bioP1,
      locality: workBase,
      knowsAbout: skills.map((s) => s.name),
    }),
    getWebPageSchema({
      path: '/about',
      name: `Sobre ${authorName} | MJC Architecture`,
      description:
        bioP1 ||
        'Perfil profissional, formação académica e filosofia de Marcelo Júnior Cumbe.',
      type: 'AboutPage',
      breadcrumbs: [
        { name: 'Início', url: '/' },
        { name: 'Sobre', url: '/about' },
      ],
    }),
  ];

  return (
    <div className="arch-container py-12 sm:py-20 space-y-20 sm:space-y-32">
      <JsonLd data={aboutSchema} />

      {/* 1. CABEÇALHO & APRESENTAÇÃO */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-7 space-y-6">
          <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            Perfil & Filosofia
          </span>
          <h1 className="font-display text-4xl sm:text-6xl text-[#f5f1ea] leading-[0.95]">
            {authorName.toUpperCase()}
          </h1>
          <p className="text-xl sm:text-2xl text-[#d98a4f] font-display normal-case tracking-normal">
            {presentationTitle}
          </p>

          <div className="space-y-4 text-base sm:text-lg text-[#f5f1ea]/78 leading-relaxed font-normal">
            <p>{bioP1}</p>
            {bioP2 && <p>{bioP2}</p>}
            {bioP3 && <p>{bioP3}</p>}
          </div>

          <div className="pt-4 flex flex-wrap gap-4">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center px-6 py-3.5 min-h-[46px] bg-[#e8342a] text-white font-display text-xs uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
            >
              Falar Comigo
            </Link>
            {cvUrl && (
              <a
                href={cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] border border-[#f5f1ea]/20 text-xs font-display uppercase tracking-widest text-[#f5f1ea] hover:bg-white hover:text-black transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>Download CV Completo</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Retrato e Dados Rápidos */}
        <div className="lg:col-span-5 space-y-6 max-w-md lg:max-w-none mx-auto w-full">
          <div className="relative aspect-[4/5] overflow-hidden border border-[#f5f1ea]/15 bg-[#141416]">
            <Image
              src={portrait}
              alt={`${authorName} — Retrato Profissional`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover object-center hover:scale-[1.03] transition-transform duration-700"
            />
          </div>

          <div className="p-6 border border-[#f5f1ea]/10 bg-[#121214] space-y-3">
            <div className="flex items-center justify-between gap-4 text-xs text-[#f5f1ea]/70">
              <span className="font-display uppercase text-[#e8342a]">Base de Trabalho</span>
              <span className="text-right">{workBase}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs text-[#f5f1ea]/70">
              <span className="font-display uppercase text-[#e8342a]">Foco Profissional</span>
              <span className="text-right">{focus}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. REGISTOS FOTOGRÁFICOS DE ATIVIDADE (EDITÁVEIS NO CMS) */}
      <RevealSection className="space-y-8">
        <div className="border-b border-[#f5f1ea]/10 pb-4">
          <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            Prática em Campo & Ensino
          </span>
          <h2 className="font-display text-2xl sm:text-4xl text-[#f5f1ea]">
            ATIVIDADES, FORMAÇÃO & COMUNIDADE
          </h2>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activities.map((act, index) => (
            <StaggerItem key={act.caption + index}>
              <div className="relative aspect-[4/3] overflow-hidden border border-[#f5f1ea]/10 group bg-[#121214]">
                <Image
                  src={act.img}
                  alt={act.caption}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-x-0 bottom-0 p-3.5 bg-black/85">
                  <p className="text-xs text-[#f5f1ea]">{act.caption}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </RevealSection>

      {/* 3. CAIXA DE FERRAMENTAS TÉCNICAS */}
      <RevealSection id="ferramentas" className="space-y-8 scroll-mt-24">
        <div className="border-b border-[#f5f1ea]/10 pb-4">
          <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            Domínio Tecnológico
          </span>
          <h2 className="font-display text-2xl sm:text-4xl text-[#f5f1ea]">
            SOFTWARE & FERRAMENTAS DE PROJETO
          </h2>
        </div>

        <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {skills.map((skill) => (
            <StaggerItem key={skill.id}>
              <div className="h-full p-5 border border-[#f5f1ea]/10 bg-[#121214] space-y-2 hover:border-[#e8342a]/50 transition-colors">
                <Wrench className="w-4 h-4 text-[#e8342a]" />
                <h4 className="font-display text-base text-[#f5f1ea]">{skill.name}</h4>
                <p className="text-xs font-mono text-[#f5f1ea]/55">{skill.level}</p>
                <span className="text-[10px] uppercase tracking-wider text-[#e8342a] block">
                  {skill.category}
                </span>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </RevealSection>

      {/* 4. PERCURSO EDUCACIONAL (EDITÁVEL PELO CMS) */}
      <RevealSection id="formacao" className="space-y-8 scroll-mt-24">
        <div className="border-b border-[#f5f1ea]/10 pb-4">
          <span className="text-[11px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            Qualificações & Formação
          </span>
          <h2 className="font-display text-2xl sm:text-4xl text-[#f5f1ea]">
            PERCURSO ACADÉMICO
          </h2>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {educations.map((edu) => (
            <StaggerItem key={edu.id}>
              <div className="h-full p-8 border border-[#f5f1ea]/10 bg-[#121214] space-y-3">
                <span className="text-xs font-mono text-[#e8342a] uppercase">
                  {edu.period}
                </span>
                <h3 className="font-display text-xl text-[#f5f1ea]">{edu.degree}</h3>
                <p className="text-sm font-medium text-[#f5f1ea]/80">{edu.institution}</p>
                <p className="text-sm text-[#f5f1ea]/65 leading-relaxed">{edu.description}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </RevealSection>
    </div>
  );
}
