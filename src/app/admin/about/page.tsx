'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Save, Loader2, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { ImageUploader } from '@/components/admin/ImageUploader';
import { safeFetchJson } from '@/lib/api-client';
import { useSaveShortcut } from '@/hooks/useSaveShortcut';

export default function AdminAboutPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [formData, setFormData] = useState({
    author_name: 'Marcelo Júnior Cumbe',
    about_presentation_title: 'Arquiteto & Planeador Físico em formação contínua.',
    author_availability: 'Disponível para Projetos, Estágio & Consultoria BIM',
    hero_personal_intro:
      'Finalista de Arquitetura e Planeamento Físico na UEM (Maputo). Uno o rigor construtivo, a modelação paramétrica BIM (Revit & Dynamo) e o mapeamento territorial GIS a projetos com identidade e impacto social real.',
    about_bio_p1:
      'Estudante finalista de Arquitetura e Planeamento Físico na Universidade Eduardo Mondlane (UEM), com conclusão prevista para fevereiro de 2027. Desde a infância fascinado pelos processos de construção civil e pela dinâmica do território, encontrei na arquitetura o canal ideal para articular rigor técnico, criatividade espacial e responsabilidade social.',
    about_bio_p2:
      'Durante a minha trajetória académica e profissional, especializei-me na modelagem de informação da construção (BIM com Autodesk Revit e Dynamo) e na aplicação de Sistemas de Informação Geográfica (SIG com QGIS e OpenStreetMap), conectando o desenho do edifício às necessidades de infraestrutura e gestão urbana das cidades moçambicanas.',
    about_bio_p3:
      'Atuei como coordenador da comunidade YouthMappers Moçambique, liderando equipas em campanhas internacionais de dados abertos para mitigação de riscos de desastres e planeamento participativo em assentamentos informais.',
    about_portrait: '/images/about_portrait.jpg',
    hero_bg_image: '/images/hero_bg.jpg',
    about_work_base: 'Catembe, Maputo',
    about_focus: 'BIM · GIS · Arquitetura Sustentável',
    author_cv_url:
      'https://drive.google.com/file/d/1PLqDbRhrFCbv4OgxCZhGxB1yKRgxhRoX/view?usp=sharing',
    activity_1_img: '/images/activity_1.jpg',
    activity_1_caption: 'Docência de Revit (BIM) — CFM Beira 2025',
    activity_2_img: '/images/activity_2.jpg',
    activity_2_caption: 'Participação em Workshop GIZ 2024',
    activity_3_img: '/images/activity_3.jpg',
    activity_3_caption: 'Mapeamento Colaborativo YouthMappers 2025',
  });

  function updateField<K extends keyof typeof formData>(key: K, value: string) {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  }

  useEffect(() => {
    async function loadData() {
      try {
        const data = await safeFetchJson<{
          success: boolean;
          settings?: Record<string, string>;
        }>('/api/admin/settings');

        if (data.success && data.settings) {
          const s = data.settings;
          setFormData((prev) => ({
            ...prev,
            author_name: s.author_name || prev.author_name,
            about_presentation_title: s.about_presentation_title || prev.about_presentation_title,
            author_availability: s.author_availability || prev.author_availability,
            hero_personal_intro: s.hero_personal_intro || prev.hero_personal_intro,
            about_bio_p1: s.about_bio_p1 || prev.about_bio_p1,
            about_bio_p2: s.about_bio_p2 || prev.about_bio_p2,
            about_bio_p3: s.about_bio_p3 || prev.about_bio_p3,
            about_portrait: s.about_portrait || prev.about_portrait,
            hero_bg_image: s.hero_bg_image || prev.hero_bg_image,
            about_work_base: s.about_work_base || prev.about_work_base,
            about_focus: s.about_focus || prev.about_focus,
            author_cv_url: s.author_cv_url || prev.author_cv_url,
            activity_1_img: s.activity_1_img || prev.activity_1_img,
            activity_1_caption: s.activity_1_caption || prev.activity_1_caption,
            activity_2_img: s.activity_2_img || prev.activity_2_img,
            activity_2_caption: s.activity_2_caption || prev.activity_2_caption,
            activity_3_img: s.activity_3_img || prev.activity_3_img,
            activity_3_caption: s.activity_3_caption || prev.activity_3_caption,
          }));
        }
      } catch {
        setFeedback({ type: 'error', text: 'Não foi possível carregar os dados de perfil.' });
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const saveProfile = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    setFeedback(null);

    try {
      const data = await safeFetchJson<{ success: boolean; error?: string }>(
        '/api/admin/settings',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ settings: formData }),
        }
      );

      if (!data.success) {
        throw new Error(data.error || 'Erro ao guardar dados do perfil.');
      }

      const okMsg =
        'Perfil, apresentação do Início e fotografias atualizados! Já visíveis no site.';
      setIsDirty(false);
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao guardar.';
      setFeedback({ type: 'error', text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }, [formData, saving]);

  useSaveShortcut({
    onSave: saveProfile,
    enabled: !loading && !saving,
    isDirty,
  });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveProfile();
  }

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-xs text-[#f5f1ea]/50">
        <Loader2 className="w-6 h-6 animate-spin text-[#e8342a]" />
        <span>A carregar perfil...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Barra Superior Sticky */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[#141416]/95 border border-[#f5f1ea]/15 sticky top-0 z-20 backdrop-blur-md shadow-xl">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
              CMS Pessoal · Início & Sobre
            </span>
            {isDirty && (
              <span className="px-2 py-0.5 bg-amber-950/70 border border-amber-500/40 text-amber-200 text-[10px] font-mono uppercase tracking-wider">
                Alterações por guardar
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[#f5f1ea]">
            Perfil, CV & Fotografias Pessoais
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#f5f1ea]/20 text-xs font-display uppercase tracking-wider text-[#f5f1ea] hover:bg-white hover:text-black transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ver Início</span>
          </Link>

          <button
            type="button"
            onClick={saveProfile}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 bg-[#e8342a] text-white font-display text-xs uppercase tracking-wider hover:bg-white hover:text-black transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Guardar</span>
            <kbd className="hidden md:inline-block ml-1 px-1.5 py-0.5 text-[9px] font-mono bg-black/30 border border-white/20">
              Ctrl+S
            </kbd>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 border flex items-center gap-3 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
              : 'bg-red-950/40 border-red-500/50 text-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {/* 01. Identificação, Apresentação no Início & Retrato */}
        <div className="p-6 sm:p-8 border border-[#f5f1ea]/10 bg-[#141416] space-y-6">
          <h3 className="font-display text-base uppercase tracking-wider text-[#e8342a]">
            01. Apresentação Pessoal (Início & Sobre) + Retrato
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={formData.author_name}
                  onChange={(e) => updateField('author_name', e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                  Subtítulo / Posicionamento Profissional *
                </label>
                <input
                  type="text"
                  required
                  value={formData.about_presentation_title}
                  onChange={(e) => updateField('about_presentation_title', e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                  Badge de Disponibilidade (Topo da Homepage)
                </label>
                <input
                  type="text"
                  value={formData.author_availability}
                  onChange={(e) => updateField('author_availability', e.target.value)}
                  placeholder="Ex: Disponível para Projetos, Estágio & Consultoria BIM"
                  className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                  Resumo Pessoal do Início (1.ª Pessoa — Extensão do CV) *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.hero_personal_intro}
                  onChange={(e) => updateField('hero_personal_intro', e.target.value)}
                  className="w-full px-4 py-3 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a] resize-y"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                  Link do CV em PDF (Google Drive ou URL direto)
                </label>
                <input
                  type="url"
                  value={formData.author_cv_url}
                  onChange={(e) => updateField('author_cv_url', e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <ImageUploader
                label="Fotografia de Perfil / Retrato (Início & Sobre)"
                aspectClassName="aspect-[4/5]"
                value={formData.about_portrait}
                onChange={(url) => updateField('about_portrait', url)}
              />

              <ImageUploader
                label="Imagem de Ambiente do Hero (Fundo Subtil do Início)"
                value={formData.hero_bg_image}
                onChange={(url) => updateField('hero_bg_image', url)}
              />
            </div>
          </div>
        </div>

        {/* 02. Biografia Editorial Completa */}
        <div className="p-6 sm:p-8 border border-[#f5f1ea]/10 bg-[#141416] space-y-6">
          <h3 className="font-display text-base uppercase tracking-wider text-[#e8342a]">
            02. Biografia & História Pessoal (Página Sobre)
          </h3>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Parágrafo 1 — Introdução & Motivação *
              </label>
              <textarea
                required
                rows={3}
                value={formData.about_bio_p1}
                onChange={(e) => updateField('about_bio_p1', e.target.value)}
                className="w-full px-4 py-3 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a] resize-y"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Parágrafo 2 — Especialização Técnica & BIM / GIS
              </label>
              <textarea
                rows={3}
                value={formData.about_bio_p2}
                onChange={(e) => updateField('about_bio_p2', e.target.value)}
                className="w-full px-4 py-3 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a] resize-y"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Parágrafo 3 — Impacto Social & Liderança Comunitária
              </label>
              <textarea
                rows={3}
                value={formData.about_bio_p3}
                onChange={(e) => updateField('about_bio_p3', e.target.value)}
                className="w-full px-4 py-3 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a] resize-y"
              />
            </div>
          </div>
        </div>

        {/* 03. Fotografias Reais de Atividades, Ensino e Campo */}
        <div className="p-6 sm:p-8 border border-[#f5f1ea]/10 bg-[#141416] space-y-6">
          <div className="space-y-1">
            <h3 className="font-display text-base uppercase tracking-wider text-[#e8342a]">
              03. Registos Fotográficos em Campo, Docência & Comunidade
            </h3>
            <p className="text-xs text-[#f5f1ea]/55">
              Estas 3 fotografias aparecem tanto na página Início como na página Sobre para mostrar
              quem és em ação real.
            </p>
          </div>

          <div className="space-y-6">
            {(
              [
                {
                  imgKey: 'activity_1_img',
                  capKey: 'activity_1_caption',
                  title: 'Registo 01 (Ex.: Docência BIM / CFM Beira)',
                },
                {
                  imgKey: 'activity_2_img',
                  capKey: 'activity_2_caption',
                  title: 'Registo 02 (Ex.: Workshop GIZ / Formação)',
                },
                {
                  imgKey: 'activity_3_img',
                  capKey: 'activity_3_caption',
                  title: 'Registo 03 (Ex.: YouthMappers / Campo)',
                },
              ] as const
            ).map((act) => (
              <div
                key={act.imgKey}
                className="p-4 sm:p-5 border border-[#f5f1ea]/10 bg-[#0c0c0d]/60 space-y-4"
              >
                <ImageUploader
                  label={act.title}
                  value={formData[act.imgKey]}
                  onChange={(url) => updateField(act.imgKey, url)}
                />
                <div className="space-y-1">
                  <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/65">
                    Legenda do Registo
                  </label>
                  <input
                    type="text"
                    value={formData[act.capKey]}
                    onChange={(e) => updateField(act.capKey, e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 04. Dados Rápidos */}
        <div className="p-6 sm:p-8 border border-[#f5f1ea]/10 bg-[#141416] space-y-6">
          <h3 className="font-display text-base uppercase tracking-wider text-[#e8342a]">
            04. Dados Rápidos do Cartão de Identidade
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Base de Trabalho
              </label>
              <input
                type="text"
                value={formData.about_work_base}
                onChange={(e) => updateField('about_work_base', e.target.value)}
                placeholder="Ex: Catembe, Maputo"
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Foco Principal
              </label>
              <input
                type="text"
                value={formData.about_focus}
                onChange={(e) => updateField('about_focus', e.target.value)}
                placeholder="Ex: BIM · GIS · Arquitetura Sustentável"
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
