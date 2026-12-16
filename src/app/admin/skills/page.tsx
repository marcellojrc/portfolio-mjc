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
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Wrench,
  Plus,
  Save,
  ArrowUp,
  ArrowDown,
  Loader2,
  X,
  GripVertical,
} from 'lucide-react';
import { toast } from 'sonner';
import { safeFetchJson } from '@/lib/api-client';

interface SkillItem {
  id: string;
  name: string;
  level: string;
  category: string;
  order: number;
}

const CATEGORIES = [
  'Modelagem & Desenho',
  'Renderização',
  'BIM & GIS',
  'Planeamento & SIG',
  'Documentação Técnica',
  'Outras Ferramentas',
];

const LEVELS = ['Avançado', 'Intermédio', 'Básico', 'Ferramenta'];

function SortableSkillCard({
  skill,
  idx,
  total,
  confirmDeleteId,
  onMove,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  skill: SkillItem;
  idx: number;
  total: number;
  confirmDeleteId: string | null;
  onMove: (index: number, direction: 'up' | 'down') => void;
  onEdit: (s: SkillItem) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCancelDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: skill.id,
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
      className={`p-5 border bg-[#141416] transition-colors flex flex-col justify-between space-y-4 ${
        isDragging ? 'border-[#e8342a] ring-1 ring-[#e8342a]' : 'border-[#f5f1ea]/10 hover:border-[#f5f1ea]/30'
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="text-[#f5f1ea]/40 hover:text-[#e8342a] cursor-grab active:cursor-grabbing touch-none"
              title="Arraste para reordenar"
              aria-label={`Arrastar ${skill.name}`}
            >
              <GripVertical className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono uppercase text-[#e8342a] tracking-wider">
              {skill.category}
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 bg-[#f5f1ea]/5 text-[#f5f1ea]/70 border border-[#f5f1ea]/10">
            {skill.level}
          </span>
        </div>
        <h4 className="font-display text-lg text-[#f5f1ea]">{skill.name}</h4>
      </div>

      {confirmDeleteId === skill.id ? (
        <div className="pt-3 border-t border-red-500/30 flex items-center justify-between text-[10px]">
          <span className="text-red-300">Eliminar?</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onConfirmDelete(skill.id)}
              className="px-2 py-1 bg-red-600 text-white font-display uppercase"
            >
              Sim
            </button>
            <button
              type="button"
              onClick={onCancelDelete}
              className="px-2 py-1 border border-[#f5f1ea]/20 text-[#f5f1ea] font-display uppercase"
            >
              Não
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between pt-3 border-t border-[#f5f1ea]/10">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onMove(idx, 'up')}
              title="Mover para trás"
              className="p-1 text-[#f5f1ea]/50 hover:text-white disabled:opacity-20"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === total - 1}
              onClick={() => onMove(idx, 'down')}
              title="Mover para a frente"
              className="p-1 text-[#f5f1ea]/50 hover:text-white disabled:opacity-20"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onEdit(skill)}
              className="text-[11px] font-display uppercase tracking-wider text-[#f5f1ea]/75 hover:text-white"
            >
              Editar
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(skill.id)}
              className="text-[11px] font-display uppercase tracking-wider text-red-400 hover:text-red-300"
            >
              Eliminar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminSkillsPage() {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    level: 'Avançado',
    category: 'Modelagem & Desenho',
    order: 0,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  async function loadSkills(silent = false) {
    if (!silent) setLoading(true);
    try {
      const data = await safeFetchJson<{
        success: boolean;
        skills?: SkillItem[];
      }>('/api/admin/skills');
      if (data.success && data.skills) {
        setSkills(data.skills);
      }
    } catch {
      toast.error('Não foi possível carregar as competências.');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadSkills();
  }, []);

  function startCreate() {
    setFormData({
      name: '',
      level: 'Avançado',
      category: 'Modelagem & Desenho',
      order: skills.length + 1,
    });
    setEditingId(null);
    setIsCreating(true);
  }

  function startEdit(s: SkillItem) {
    setFormData({
      name: s.name,
      level: s.level,
      category: s.category,
      order: s.order,
    });
    setEditingId(s.id);
    setIsCreating(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const isEdit = !!editingId;
    const url = isEdit ? `/api/admin/skills/${editingId}` : '/api/admin/skills';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const data = await safeFetchJson<{ success: boolean; error?: string }>(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!data.success) throw new Error(data.error || 'Erro ao gravar competência.');

      toast.success(isEdit ? 'Competência atualizada!' : 'Nova competência adicionada!');
      setIsCreating(false);
      setEditingId(null);
      await loadSkills(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gravar.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const previous = skills;
    setSkills((prev) => prev.filter((item) => item.id !== id));
    setConfirmDeleteId(null);

    try {
      await safeFetchJson(`/api/admin/skills/${id}`, { method: 'DELETE' });
      toast.success('Competência eliminada.');
    } catch (err: unknown) {
      setSkills(previous);
      toast.error(err instanceof Error ? err.message : 'Erro ao eliminar.');
    }
  }

  async function persistNewOrder(reordered: SkillItem[]) {
    const previous = skills;
    const normalized = reordered.map((item, i) => ({ ...item, order: i + 1 }));
    setSkills(normalized);

    try {
      await safeFetchJson('/api/admin/skills', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: normalized.map((i) => i.id) }),
      });
      toast.success('Ordem das competências atualizada!');
    } catch {
      setSkills(previous);
      toast.error('Erro ao guardar nova ordem.');
    }
  }

  function handleMove(index: number, direction: 'up' | 'down') {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === skills.length - 1)) {
      return;
    }
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    persistNewOrder(arrayMove(skills, index, targetIdx));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = skills.findIndex((s) => s.id === active.id);
    const newIndex = skills.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    persistNewOrder(arrayMove(skills, oldIndex, newIndex));
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f5f1ea]/10 pb-6">
        <div>
          <span className="text-[10px] font-display uppercase tracking-[0.2em] text-[#e8342a]">
            CMS Editorial · CV
          </span>
          <h1 className="font-display text-3xl text-[#f5f1ea]">Software & Competências</h1>
          <p className="text-xs text-[#f5f1ea]/60">
            Arraste os cartões para definir a prioridade exibida no Início e na página Sobre.
          </p>
        </div>

        <button
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#e8342a] text-white font-display text-xs uppercase tracking-wider hover:bg-white hover:text-black transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Competência</span>
        </button>
      </div>

      {(isCreating || editingId) && (
        <form
          onSubmit={handleSave}
          className="p-6 border border-[#e8342a]/40 bg-[#141416] space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#f5f1ea]/10 pb-3">
            <h3 className="font-display text-sm uppercase tracking-wider text-[#e8342a]">
              {editingId ? 'Editar Competência' : 'Adicionar Nova Competência'}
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
                Nome do Software / Competência *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Autodesk Revit"
                className="w-full px-3 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Nível de Domínio *
              </label>
              <select
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                className="w-full px-3 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-display uppercase tracking-widest text-[#f5f1ea]/70">
                Categoria Técnica *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 bg-[#0c0c0d] border border-[#f5f1ea]/15 text-xs text-[#f5f1ea] focus:outline-none focus:border-[#e8342a]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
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
          <span>A carregar competências...</span>
        </div>
      ) : skills.length === 0 ? (
        <div className="p-12 text-center border border-[#f5f1ea]/10 bg-[#141416] space-y-2">
          <Wrench className="w-8 h-8 text-[#f5f1ea]/30 mx-auto" />
          <p className="text-sm text-[#f5f1ea]/60">Nenhuma competência registada.</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={skills.map((s) => s.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {skills.map((s, idx) => (
                <SortableSkillCard
                  key={s.id}
                  skill={s}
                  idx={idx}
                  total={skills.length}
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
