import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { AccentColorKey, IconKey, WalletItem } from '../types/finance';
import { ACCENT_COLORS } from '../utils/format';
import { DynamicIcon, ICON_KEYS } from '../utils/icons';
import { ModalSheet } from './ModalSheet';

interface WalletModalProps {
  open: boolean;
  onClose: () => void;
  editingWallet: WalletItem | null;
}

const COLOR_KEYS = Object.keys(ACCENT_COLORS) as AccentColorKey[];

export function WalletModal({ open, onClose, editingWallet }: WalletModalProps) {
  const { state, addWallet, updateWallet, deleteWallet } = useFinance();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [balance, setBalance] = useState('0');
  const [allocationPercent, setAllocationPercent] = useState('10');
  const [icon, setIcon] = useState<IconKey>('wallet');
  const [color, setColor] = useState<AccentColorKey>('lime');
  const [isActiveBalance, setIsActiveBalance] = useState(true);
  const [hasWishlist, setHasWishlist] = useState(false);
  const [wishlistTarget, setWishlistTarget] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingWallet) {
      setName(editingWallet.name);
      setDescription(editingWallet.description);
      setBalance(String(editingWallet.balance));
      setAllocationPercent(String(editingWallet.allocationPercent));
      setIcon(editingWallet.icon);
      setColor(editingWallet.color);
      setIsActiveBalance(editingWallet.isActiveBalance);
      setHasWishlist(editingWallet.wishlistTarget !== null);
      setWishlistTarget(editingWallet.wishlistTarget ? String(editingWallet.wishlistTarget) : '');
    } else {
      setName('');
      setDescription('');
      setBalance('0');
      setAllocationPercent('10');
      setIcon('wallet');
      setColor('lime');
      setIsActiveBalance(true);
      setHasWishlist(false);
      setWishlistTarget('');
    }
  }, [open, editingWallet]);

  const otherAllocations = state.wallets
    .filter((w) => w.id !== editingWallet?.id)
    .reduce((sum, w) => sum + w.allocationPercent, 0);
  const currentPct = Math.max(0, Math.min(100, Number(allocationPercent) || 0));
  const projectedTotalPct = otherAllocations + currentPct;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const parsedBalance = Math.max(0, parseInt(balance.replace(/\D/g, ''), 10) || 0);
    const parsedTarget =
      hasWishlist && wishlistTarget.trim()
        ? Math.max(1, parseInt(wishlistTarget.replace(/\D/g, ''), 10) || 0)
        : null;

    const payload: Omit<WalletItem, 'id'> = {
      name: trimmed,
      description: description.trim() || 'Dompet kustom',
      balance: parsedBalance,
      allocationPercent: currentPct,
      icon,
      color,
      isActiveBalance,
      wishlistTarget: parsedTarget,
    };

    if (editingWallet) {
      updateWallet(editingWallet.id, payload);
    } else {
      addWallet(payload);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingWallet || state.wallets.length <= 1) return;
    deleteWallet(editingWallet.id);
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingWallet ? 'Edit dompet' : 'Tambah dompet baru'}
      subtitle="Atur alokasi pemasukan otomatis, warna, ikon, dan target wishlist."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="wallet-name" className="text-[13px] font-medium text-on-surface-variant">
            Nama dompet
          </label>
          <input
            id="wallet-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Misal: Tabungan liburan atau Operasional"
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="wallet-desc" className="text-[13px] font-medium text-on-surface-variant">
            Catatan singkat
          </label>
          <input
            id="wallet-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Misal: Kebutuhan harian & tagihan rutin"
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wallet-balance" className="text-[13px] font-medium text-on-surface-variant">
              Saldo saat ini (Rp)
            </label>
            <input
              id="wallet-balance"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="wallet-alloc" className="text-[13px] font-medium text-on-surface-variant">
                Alokasi otomatis (%)
              </label>
              <span
                className={`text-[13px] tabular-nums ${
                  projectedTotalPct === 100
                    ? 'text-primary'
                    : projectedTotalPct > 100
                      ? 'text-category-orange'
                      : 'text-on-surface-variant'
                }`}
              >
                Total {projectedTotalPct}%
              </span>
            </div>
            <input
              id="wallet-alloc"
              type="number"
              min={0}
              max={100}
              value={allocationPercent}
              onChange={(e) => setAllocationPercent(e.target.value)}
              className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
            />
          </div>
        </div>

        {/* Active balance & Wishlist switches */}
        <div className="flex flex-col gap-3 pt-2 border-t border-white/10">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="block text-[14px] font-medium text-on-surface">
                Hitung ke saldo aktif
              </span>
              <span className="block text-[13px] text-on-surface-variant">
                Tampilkan dalam total saldo harian di beranda
              </span>
            </div>
            <input
              type="checkbox"
              checked={isActiveBalance}
              onChange={(e) => setIsActiveBalance(e.target.checked)}
              className="w-5 h-5 rounded accent-[#d4ff5e] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="block text-[14px] font-medium text-on-surface">
                Aktifkan target wishlist
              </span>
              <span className="block text-[13px] text-on-surface-variant">
                Lacak progres tabungan menuju nominal target
              </span>
            </div>
            <input
              type="checkbox"
              checked={hasWishlist}
              onChange={(e) => setHasWishlist(e.target.checked)}
              className="w-5 h-5 rounded accent-[#d4ff5e] cursor-pointer"
            />
          </label>

          {hasWishlist && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="wallet-target" className="text-[13px] font-medium text-on-surface-variant">
                Target wishlist (Rp)
              </label>
              <input
                id="wallet-target"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={wishlistTarget}
                onChange={(e) => setWishlistTarget(e.target.value)}
                placeholder="Misal: 1500000"
                className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
              />
            </div>
          )}
        </div>

        {/* Color swatch selector */}
        <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
          <span className="text-[13px] font-medium text-on-surface-variant">Warna aksen</span>
          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Pilih warna dompet">
            {COLOR_KEYS.map((key) => {
              const selected = color === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={ACCENT_COLORS[key].label}
                  onClick={() => setColor(key)}
                  className={`patrify-press w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border ${
                    selected ? 'border-white scale-105' : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: ACCENT_COLORS[key].hex }}
                />
              );
            })}
          </div>
        </div>

        {/* Icon picker */}
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-on-surface-variant">Ikon dompet</span>
          <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="Pilih ikon dompet">
            {ICON_KEYS.map((key) => {
              const selected = icon === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={key}
                  onClick={() => setIcon(key)}
                  className={`patrify-press h-10 rounded-[12px] flex items-center justify-center cursor-pointer border ${
                    selected
                      ? 'bg-primary-container border-primary/50 text-primary'
                      : 'bg-surface-container-low border-white/10 text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <DynamicIcon name={key} className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
          {editingWallet && state.wallets.length > 1 ? (
            <button
              type="button"
              onClick={handleDelete}
              className="patrify-press inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-[14px] font-medium text-error hover:bg-error/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Hapus
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="patrify-press px-4 py-2.5 rounded-full text-[14px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="patrify-press px-5 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold hover:opacity-95 cursor-pointer"
            >
              {editingWallet ? 'Simpan perubahan' : 'Tambah dompet'}
            </button>
          </div>
        </div>
      </form>
    </ModalSheet>
  );
}
