'use client';

import { useState, useEffect, useCallback } from 'react';
import { Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { safeFetchJson } from '@/lib/api-client';
import { useSaveShortcut } from '@/hooks/useSaveShortcut';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [formData, setFormData] = useState({
    site_title: 'MJC — Arquitetura & Planeamento Físico',
    site_description:
      'Portfólio e plataforma de arquitetura de Marcelo Júnior Cumbe. Maputo, Moçambique.',
    author_name: 'Marcelo Júnior Cumbe',
    author_profession: 'Arquiteto & Planeador Físico',
    author_location: 'Catembe, Rua da Igreja — Maputo, Moçambique',
    author_email: 'marcelojuniord07@gmail.com',
    author_whatsapp: '+258847130805',
    author_linkedin: 'https://www.linkedin.com/in/marcellojrc/',
    author_instagram: 'https://www.instagram.com/marcellojrc/',
    site_copyright: '© Marcelo Junior — {year}',
    hero_stat_1_val: '12',
    hero_stat_1_lbl: 'Projetos no Catálogo',
    hero_stat_2_val: 'BIM',
    hero_stat_2_lbl: 'Revit Avançado & Dynamo',
    hero_stat_3_val: 'GIS',
    hero_stat_3_lbl: 'Mapeamento Humanitário',
    hero_stat_4_val: '3D',
    hero_stat_4_lbl: 'Modelação & Execução',
  });

  function updateField<K extends keyof typeof formData>(key: K, value: string) {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  }

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await safeFetchJson<{
          success: boolean;
          settings?: Record<string, string>;
        }>('/api/admin/settings');
        if (data.success && data.settings) {
          setFormData((prev) => ({
            ...prev,
            ...data.settings,
          }));
        }
      } catch {
        setFeedback({ type: 'error', text: 'Não foi possível carregar as definições.' });
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  const saveSettings = useCallback(async () => {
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
        throw new Error(data.error || 'Erro ao gravar configurações.');
      }

      const okMsg =
        'Configurações globais gravadas com sucesso! As páginas públicas já refletem as alterações.';
      setIsDirty(false);
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao gravar.';
      setFeedback({ type: 'error', text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }, [formData, saving]);

  useSaveShortcut({
    onSave: saveSettings,
    enabled: !loading && !saving,
    isDirty,
  });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveSettings();
  }

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-xs text-[#f5f1ea]/50">
        <Loader2 className="w-6 h-6 animate-spin text-[#e8342a]" />
        <span>A carregar definições do site...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[#141416]/95 border border-[#f5f1ea]/15 sticky top-0 z-20 backdrop-blur-md shadow-xl">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
              CMS Editorial
            </span>
            {isDirty && (
              <span className="px-2 py-0.5 bg-amber-950/70 border border-amber-500/40 text-amber-200 text-[10px] font-mono uppercase tracking-wider">
                Alterações por guardar
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[#f5f1ea]">
            Definições Globais & Métricas
          </h1>
        </div>

        <button
          type="button"
          onClick={saveSettings}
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
        <div className="p-6 sm:p-8 border border-[#f5f1ea]/10 bg-[#141416] space-y-6">
          <h3 className="font-display text-base uppercase tracking-wider text-[#e8342a]">
            01. Identidade do Website & SEO
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Título Geral do Website *
              </label>
              <input
                type="text"
                required
                value={formData.site_title}
                onChange={(e) => updateField('site_title', e.target.value)}
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Nome do Autor / Titular *
              </label>
              <input
                type="text"
                required
                value={formData.author_name}
                onChange={(e) => updateField('author_name', e.target.value)}
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Descrição Geral para Motores de Busca (SEO Meta Description) *
              </label>
              <textarea
                required
                rows={2}
                value={formData.site_description}
                onChange={(e) => updateField('site_description', e.target.value)}
                className="w-full px-4 py-3 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a] resize-y"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Fórmula de Copyright no Rodapé *
              </label>
              <input
                type="text"
                required
                value={formData.site_copyright}
                onChange={(e) => updateField('site_copyright', e.target.value)}
                placeholder="Ex: © Marcelo Junior — {year}"
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Localização Física / Morada *
              </label>
              <input
                type="text"
                required
                value={formData.author_location}
                onChange={(e) => updateField('author_location', e.target.value)}
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 border border-[#f5f1ea]/10 bg-[#141416] space-y-6">
          <h3 className="font-display text-base uppercase tracking-wider text-[#e8342a]">
            02. Canais de Comunicação & Redes
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Email de Contacto Profissional *
              </label>
              <input
                type="email"
                required
                value={formData.author_email}
                onChange={(e) => updateField('author_email', e.target.value)}
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                WhatsApp / Contacto Telefónico *
              </label>
              <input
                type="text"
                required
                value={formData.author_whatsapp}
                onChange={(e) => updateField('author_whatsapp', e.target.value)}
                placeholder="+258847130805"
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Perfil LinkedIn (URL Completo)
              </label>
              <input
                type="url"
                value={formData.author_linkedin}
                onChange={(e) => updateField('author_linkedin', e.target.value)}
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Perfil Instagram (URL Completo)
              </label>
              <input
                type="url"
                value={formData.author_instagram}
                onChange={(e) => updateField('author_instagram', e.target.value)}
                className="w-full px-4 py-2.5 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-sm text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 border border-[#f5f1ea]/10 bg-[#141416] space-y-6">
          <div className="space-y-1">
            <h3 className="font-display text-base uppercase tracking-wider text-[#e8342a]">
              03. Métricas e Estatísticas do Resumo de CV (Início)
            </h3>
            <p className="text-xs text-[#f5f1ea]/50">
              Personalize os 4 indicadores principais exibidos na secção de resumo da página inicial.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                ['01', 'hero_stat_1_val', 'hero_stat_1_lbl'],
                ['02', 'hero_stat_2_val', 'hero_stat_2_lbl'],
                ['03', 'hero_stat_3_val', 'hero_stat_3_lbl'],
                ['04', 'hero_stat_4_val', 'hero_stat_4_lbl'],
              ] as const
            ).map(([num, valKey, lblKey]) => (
              <div key={num} className="p-4 border border-[#f5f1ea]/10 bg-[#0c0c0d] space-y-2">
                <span className="text-[10px] font-mono text-[#e8342a]">INDICADOR {num}</span>
                <input
                  type="text"
                  value={formData[valKey]}
                  onChange={(e) => updateField(valKey, e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#141416] border border-[#f5f1ea]/15 text-lg font-display text-[#f5f1ea]"
                />
                <input
                  type="text"
                  value={formData[lblKey]}
                  onChange={(e) => updateField(lblKey, e.target.value)}
                  className="w-full px-3 py-1 bg-[#141416] border border-[#f5f1ea]/10 text-xs text-[#f5f1ea]/70"
                />
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
