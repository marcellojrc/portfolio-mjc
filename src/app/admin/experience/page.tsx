'use client';

import { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Briefcase,
  Plus,
  Save,
  Trash2,
  ArrowUp,
  ArrowDown,
  Loader2,
  X,
  GripVertical,
} from 'lucide-react';
import { toast } from 'sonner';
import { safeFetchJson } from '@/lib/api-client';

interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  description: string;
  order: number;
}

function SortableExperienceCard({
  exp,
  idx,
  total,
  confirmDeleteId,
  onMove,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  exp: ExperienceItem;
  idx: number;
  total: number;
  confirmDeleteId: string | null;
  onMove: (index: number, direction: 'up' | 'down') => void;
  onEdit: (exp: ExperienceItem) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCancelDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: exp.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
    opacity: isDragging ? 0.85 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`p-5 sm:p-6 border bg-[#141416] transition-colors space-y-4 ${
        isDragging ? 'border-[#e8342a] ring-1 ring-[#e8342a]' : 'border-[#f5f1ea]/10 hover:border-[#f5f1ea]/30'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3 max-w-2xl">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="mt-1 p-1 text-[#f5f1ea]/40 hover:text-[#e8342a] cursor-grab active:cursor-grabbing touch-none"
            title="Arraste para reordenar"
            aria-label="Arrastar experiência"
          >
            <GripVertical className="w-4 h-4" />
          </button>

          <div className="space-y-1.5">
            <span className="text-xs font-mono text-[#e8342a] uppercase tracking-wider block">
              {exp.period}
            </span>
            <h3 className="font-display text-xl text-[#f5f1ea]">{exp.role}</h3>
            <p className="text-xs font-medium text-[#f5f1ea]/80">{exp.organization}</p>
            <p className="text-xs text-[#f5f1ea]/60 leading-relaxed">{exp.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-center">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => onMove(idx, 'up')}
            title="Mover para cima"
            className="p-2 border border-[#f5f1ea]/10 text-[#f5f1ea]/60 hover:text-white disabled:opacity-20"
          >
            <ArrowUp className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={idx === total - 1}
            onClick={() => onMove(idx, 'down')}
            title="Mover para baixo"
            className="p-2 border border-[#f5f1ea]/10 text-[#f5f1ea]/60 hover:text-white disabled:opacity-20"
          >
            <ArrowDown className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onEdit(exp)}
            className="px-3 py-2 border border-[#f5f1ea]/20 text-xs font-display uppercase tracking-wider text-[#f5f1ea] hover:bg-white hover:text-black transition-colors"
          >
            Editar
          </button>

          <button
            type="button"
            onClick={() => onRequestDelete(exp.id)}
            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-950/30 border border-red-500/20"
            title="Eliminar"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {confirmDeleteId === exp.id && (
        <div className="p-3 bg-red-950/60 border border-red-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-red-200">Eliminar &ldquo;{exp.role}&rdquo;?</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onConfirmDelete(exp.id)}
              className="px-3 py-1.5 bg-red-600 text-white font-display text-[10px] uppercase tracking-wider hover:bg-red-500"
            >
              Sim, Eliminar
            </button>
            <button
              type="button"
              onClick={onCancelDelete}
              className="px-3 py-1.5 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display text-[10px] uppercase tracking-wider"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminExperiencePage() {
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    period: '',
    role: '',
    organization: '',
    description: '',
    order: 0,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  async function loadExperiences(silent = false) {
    if (!silent) setLoading(true);
    try {
      const data = await safeFetchJson<{
        success: boolean;
        experiences?: ExperienceItem[];
      }>('/api/admin/experience');
      if (data.success && data.experiences) {
        setExperiences(data.experiences);
      }
    } catch {
      toast.error('Não foi possível carregar as experiências.');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadExperiences();
  }, []);

  function startCreate() {
    setFormData({
      period: '2026 — Presente',
      role: '',
      organization: '',
      description: '',
      order: experiences.length + 1,
    });
    setEditingId(null);
    setIsCreating(true);
  }

  function startEdit(exp: ExperienceItem) {
    setFormData({
      period: exp.period,
      role: exp.role,
      organization: exp.organization,
      description: exp.description,
      order: exp.order,
    });
    setEditingId(exp.id);
    setIsCreating(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const isEdit = !!editingId;
    const url = isEdit ? `/api/admin/experience/${editingId}` : '/api/admin/experience';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const data = await safeFetchJson<{ success: boolean; error?: string }>(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!data.success) throw new Error(data.error || 'Erro ao gravar experiência.');

      toast.success(
        isEdit ? 'Experiência atualizada!' : 'Nova experiência adicionada!'
      );
      setIsCreating(false);
      setEditingId(null);
      await loadExperiences(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gravar.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const previous = experiences;
    setExperiences((prev) => prev.filter((item) => item.id !== id));
    setConfirmDeleteId(null);

    try {
      await safeFetchJson(`/api/admin/experience/${id}`, { method: 'DELETE' });
      toast.success('Experiência eliminada.');
    } catch (err: unknown) {
      setExperiences(previous);
      toast.error(err instanceof Error ? err.message : 'Erro ao eliminar.');
    }
  }

  async function persistNewOrder(reordered: ExperienceItem[]) {
    const previous = experiences;
    const normalized = reordered.map((item, i) => ({ ...item, order: i + 1 }));
    setExperiences(normalized);

    try {
      await safeFetchJson('/api/admin/experience', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: normalized.map((i) => i.id) }),
      });
      toast.success('Ordem atualizada!');
    } catch {
      setExperiences(previous);
      toast.error('Erro ao guardar nova ordem.');
    }
  }

  function handleMove(index: number, direction: 'up' | 'down') {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === experiences.length - 1)
    ) {
      return;
    }
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    persistNewOrder(arrayMove(experiences, index, targetIdx));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = experiences.findIndex((e) => e.id === active.id);
    const newIndex = experiences.findIndex((e) => e.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    persistNewOrder(arrayMove(experiences, oldIndex, newIndex));
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f5f1ea]/10 pb-6">
        <div>
          <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            CMS Editorial · CV
          </span>
          <h1 className="font-display text-3xl text-[#f5f1ea]">Experiência Profissional</h1>
          <p className="text-xs text-[#f5f1ea]/60">
            Arraste para reordenar instantaneamente as suas experiências e docência.
          </p>
        </div>

        <button
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#e8342a] text-white font-display text-xs uppercase tracking-wider hover:bg-white hover:text-black transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Experiência</span>
        </button>
      </div>

      {(isCreating || editingId) && (
        <form
          onSubmit={handleSave}
          className="p-6 border border-[#e8342a]/40 bg-[#141416] space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#f5f1ea]/10 pb-3">
            <h3 className="font-display text-sm uppercase tracking-wider text-[#e8342a]">
              {editingId ? 'Editar Experiência' : 'Adicionar Nova Experiência'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setEditingId(null);
              }}
              className="text-[#f5f1ea]/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Período *
              </label>
              <input
                type="text"
                required
                value={formData.period}
                onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                placeholder="Ex: Abr — Ago 2026"
                className="w-full px-3 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Cargo / Função *
              </label>
              <input
                type="text"
                required
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                placeholder="Ex: Estágio de Arquitetura"
                className="w-full px-3 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Organização / Empresa *
              </label>
              <input
                type="text"
                required
                value={formData.organization}
                onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                placeholder="Ex: LDM Arquitectos, Lda."
                className="w-full px-3 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/70">
              Descrição Detalhada das Atividades *
            </label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a] resize-y"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setEditingId(null);
              }}
              className="px-4 py-2 border border-[#f5f1ea]/20 text-xs font-display uppercase tracking-wider text-[#f5f1ea] hover:bg-white hover:text-black"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#e8342a] text-white font-display text-xs uppercase tracking-wider hover:bg-white hover:text-black disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Guardar</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-xs text-[#f5f1ea]/50">
          <Loader2 className="w-6 h-6 animate-spin text-[#e8342a]" />
          <span>A carregar experiências...</span>
        </div>
      ) : experiences.length === 0 ? (
        <div className="p-12 text-center border border-[#f5f1ea]/10 bg-[#141416] space-y-2">
          <Briefcase className="w-8 h-8 text-[#f5f1ea]/30 mx-auto" />
          <p className="text-sm text-[#f5f1ea]/60">Nenhuma experiência registada.</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
            items={experiences.map((e) => e.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-4">
              {experiences.map((exp, idx) => (
                <SortableExperienceCard
                  key={exp.id}
                  exp={exp}
                  idx={idx}
                  total={experiences.length}
                  confirmDeleteId={confirmDeleteId}
                  onMove={handleMove}
                  onEdit={startEdit}
                  onRequestDelete={setConfirmDeleteId}
                  onConfirmDelete={handleDelete}
                  onCancelDelete={() => setConfirmDeleteId(null)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
