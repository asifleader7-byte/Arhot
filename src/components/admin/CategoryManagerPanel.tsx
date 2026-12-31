import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { CategoryItem } from '../../types';
import { NEON_PALETTE } from '../../lib/defaults';
import { slugify } from '../../lib/validation';

interface CategoryManagerPanelProps {
  categories: CategoryItem[];
  onSave: (
    input: Omit<CategoryItem, 'ownerId' | 'createdAt' | 'updatedAt'>,
    isExisting: boolean
  ) => Promise<void>;
  onDelete: (categoryId: string) => Promise<void>;
}

export function CategoryManagerPanel({
  categories,
  onSave,
  onDelete,
}: CategoryManagerPanelProps) {
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<string>(NEON_PALETTE[2].hex);
  const [order, setOrder] = useState(categories.length + 1);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openNew = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setColor(NEON_PALETTE[categories.length % NEON_PALETTE.length].hex);
    setOrder(categories.length + 1);
    setFeedback(null);
    setFormOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setColor(cat.color);
    setOrder(cat.order);
    setFeedback(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFeedback({ type: 'err', text: 'Category name is required.' });
      return;
    }
    const slug = slugify(name);
    const id = editing ? editing.id : `cat-${slug}-${Math.random().toString(36).slice(2, 6)}`;
    setBusy(true);
    setFeedback(null);
    try {
      await onSave(
        {
          id,
          name: name.trim(),
          slug,
          description: description.trim(),
          color,
          order: Math.max(0, Math.round(order)),
        },
        Boolean(editing)
      );
      setFormOpen(false);
      setFeedback({ type: 'ok', text: editing ? 'Category updated.' : 'Category created.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save category.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Category Management</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Organize your library and assign accent colours from the six-colour neon palette.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="h-11 px-5 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Category
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border ${
            feedback.type === 'ok'
              ? 'bg-[#00F5FF]/12 border-[#00F5FF]/40 text-cyan-100'
              : 'bg-[#E11D48]/14 border-[#E11D48]/40 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {formOpen && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-5 six-neon-border">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white">
              {editing ? `Edit ${editing.name}` : 'Create Category'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">Category Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Music Videos"
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">Display Order</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value) || 0)}
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs text-zinc-300">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short category description"
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label className="text-xs text-zinc-300 block">Neon Accent Colour</label>
              <div className="flex flex-wrap gap-2.5">
                {NEON_PALETTE.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => setColor(swatch.hex)}
                    className={`h-10 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-2 border cursor-pointer transition-all ${
                      color.toUpperCase() === swatch.hex
                        ? 'bg-white/14 text-white border-white'
                        : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    {swatch.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={busy}
              className="h-11 px-6 rounded-xl neon-btn text-sm cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Category'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-11 px-5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-sm text-zinc-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border"
            style={{ borderColor: `${cat.color}44` }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-white">{cat.name}</h3>
                <span className="font-mono tabular-nums text-xs text-zinc-500">#{cat.order}</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {cat.description || 'No description'}
              </p>
              <div className="text-xs font-mono" style={{ color: cat.color }}>
                {cat.slug}
              </div>
            </div>

            <div className="flex items-center justify-end gap-1 pt-3 border-t border-white/8">
              <button
                type="button"
                onClick={() => openEdit(cat)}
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
                title="Edit category"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              {confirmDeleteId === cat.id ? (
                <button
                  type="button"
                  onClick={() => {
                    void onDelete(cat.id);
                    setConfirmDeleteId(null);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[#E11D48] text-white text-xs font-medium cursor-pointer"
                >
                  Confirm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(cat.id)}
                  className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-zinc-400 hover:text-[#E11D48] hover:bg-white/10 cursor-pointer"
                  title="Delete category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
