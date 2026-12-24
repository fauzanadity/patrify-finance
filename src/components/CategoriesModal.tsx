import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { AccentColorKey, CategoryItem, IconKey } from '../types/finance';
import { ACCENT_COLORS, formatRupiah } from '../utils/format';
import { DynamicIcon, ICON_KEYS } from '../utils/icons';
import { ModalSheet } from './ModalSheet';

interface CategoriesModalProps {
  open: boolean;
  onClose: () => void;
}

const COLOR_KEYS = Object.keys(ACCENT_COLORS) as AccentColorKey[];

export function CategoriesModal({ open, onClose }: CategoriesModalProps) {
  const { state, addCategory, updateCategory, deleteCategory } = useFinance();

  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconKey>('coffee');
  const [color, setColor] = useState<AccentColorKey>('orange');
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [keywordsText, setKeywordsText] = useState('');

  const openCreateForm = () => {
    setEditing(null);
    setName('');
    setIcon('shopping-bag');
    setColor('lime');
    setMonthlyBudget('');
    setKeywordsText('');
    setShowForm(true);
  };

  const openEditForm = (cat: CategoryItem) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setMonthlyBudget(cat.monthlyBudget ? String(cat.monthlyBudget) : '');
    setKeywordsText(cat.keywords.join(', '));
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const parsedBudget = monthlyBudget.trim()
      ? Math.max(0, parseInt(monthlyBudget.replace(/\D/g, ''), 10) || 0)
      : null;

    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    const payload: Omit<CategoryItem, 'id'> = {
      name: trimmed,
      icon,
      color,
      monthlyBudget: parsedBudget && parsedBudget > 0 ? parsedBudget : null,
      keywords,
    };

    if (editing) {
      updateCategory(editing.id, payload);
    } else {
      addCategory(payload);
    }

    setShowForm(false);
    setEditing(null);
  };

  return (
    <ModalSheet
      open={open}
      onClose={() => {
        setShowForm(false);
        onClose();
      }}
      title="Kategori pengeluaran"
      subtitle="Kelola kategori kustom beserta kata kunci untuk deteksi otomatis AI Logger."
      maxWidthClass="max-w-xl"
    >
      {showForm ? (
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cat-name" className="text-[13px] font-medium text-on-surface-variant">
              Nama kategori
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: Kesehatan, Laundry, Hobi"
              className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-budget" className="text-[13px] font-medium text-on-surface-variant">
                Batas bulanan opsional (Rp)
              </label>
              <input
                id="cat-budget"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                placeholder="Misal: 250000"
                className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-keywords" className="text-[13px] font-medium text-on-surface-variant">
                Kata kunci AI (pisah koma)
              </label>
              <input
                id="cat-keywords"
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="laundry, cuci, setrika"
                className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-medium text-on-surface-variant">Warna kategori</span>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Pilih warna kategori">
              {COLOR_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={color === key}
                  aria-label={ACCENT_COLORS[key].label}
                  onClick={() => setColor(key)}
                  className={`patrify-press w-8 h-8 rounded-full cursor-pointer border ${
                    color === key ? 'border-white scale-105' : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: ACCENT_COLORS[key].hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-medium text-on-surface-variant">Ikon kategori</span>
            <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="Pilih ikon kategori">
              {ICON_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={icon === key}
                  aria-label={key}
                  onClick={() => setIcon(key)}
                  className={`patrify-press h-9 rounded-[12px] flex items-center justify-center cursor-pointer border ${
                    icon === key
                      ? 'bg-primary-container border-primary/50 text-primary'
                      : 'bg-surface-container-low border-white/10 text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <DynamicIcon name={key} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="patrify-press px-4 py-2.5 rounded-full text-[14px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              Kembali
            </button>
            <button
              type="submit"
              className="patrify-press px-5 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer"
            >
              {editing ? 'Simpan kategori' : 'Tambah kategori'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14px] text-on-surface-variant tabular-nums">
              {state.categories.length} kategori aktif tersinkron di Firestore
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="patrify-press inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Kategori baru
            </button>
          </div>

          <ul className="divide-y divide-white/10 border-t border-white/10">
            {state.categories.map((cat) => {
              const accent = ACCENT_COLORS[cat.color];
              return (
                <li key={cat.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-white/10"
                      style={{ backgroundColor: accent.softBg, color: accent.hex }}
                    >
                      <DynamicIcon name={cat.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-on-surface truncate">
                        {cat.name}
                      </p>
                      <p className="text-[13px] text-on-surface-variant truncate tabular-nums">
                        {cat.monthlyBudget ? `Batas ${formatRupiah(cat.monthlyBudget)}/bln` : 'Tanpa batas bulanan'}
                        {cat.keywords.length > 0 ? ` · ${cat.keywords.slice(0, 3).join(', ')}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="patrify-press w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {state.categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => void deleteCategory(cat.id)}
                        aria-label={`Hapus ${cat.name}`}
                        className="patrify-press w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error/10 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </ModalSheet>
  );
}
