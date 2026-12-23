import { useState } from 'react';
import { ArrowDownToLine, Pencil, Plus, Target } from 'lucide-react';
import { AllocateIncomeModal } from '../components/AllocateIncomeModal';
import { WalletModal } from '../components/WalletModal';
import { useFinance } from '../context/FinanceContext';
import { WalletItem } from '../types/finance';
import { ACCENT_COLORS, formatRupiah } from '../utils/format';
import { DynamicIcon } from '../utils/icons';

export function AccountsBuffer() {
  const { state, totalVault, totalAllocationPercent } = useFinance();

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletItem | null>(null);
  const [allocateOpen, setAllocateOpen] = useState(false);

  const openCreate = () => {
    setEditingWallet(null);
    setWalletModalOpen(true);
  };

  const openEdit = (wallet: WalletItem) => {
    setEditingWallet(wallet);
    setWalletModalOpen(true);
  };

  return (
    <div className="animate-page-enter flex flex-col gap-6">
      {/* Header starts directly with H1 (zero eyebrow above) */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-tight tracking-[-0.02em] text-on-surface">
            Dompet & cadangan
          </h1>
          <p className="mt-1 text-[14px] text-on-surface-variant tabular-nums">
            Total vault{' '}
            <span className="font-semibold text-primary">{formatRupiah(totalVault)}</span>
            {' · '}Alokasi otomatis{' '}
            <span
              className={
                totalAllocationPercent === 100
                  ? 'text-on-surface font-medium'
                  : 'text-category-orange font-semibold'
              }
            >
              {totalAllocationPercent}%
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-end">
          <button
            type="button"
            onClick={() => setAllocateOpen(true)}
            className="patrify-press inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-surface-container-high border border-white/10 text-[14px] font-medium text-on-surface hover:bg-surface-container-highest cursor-pointer"
          >
            <ArrowDownToLine className="w-4 h-4 text-primary" />
            Bagi pemasukan
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="patrify-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah dompet
          </button>
        </div>
      </header>

      {/* Wallet Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.wallets.map((wallet) => {
          const accent = ACCENT_COLORS[wallet.color];
          const hasWishlist = wallet.wishlistTarget !== null && wallet.wishlistTarget > 0;
          const progressPct = hasWishlist
            ? Math.min(100, Math.round((wallet.balance / (wallet.wishlistTarget ?? 1)) * 100))
            : totalVault > 0
              ? Math.min(100, Math.round((wallet.balance / totalVault) * 100))
              : 0;

          return (
            <article
              key={wallet.id}
              className="glass-surface rounded-[28px] p-5 sm:p-6 flex flex-col gap-4 patrify-transition hover:bg-surface-container-high/70"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 border border-white/10"
                    style={{ backgroundColor: accent.softBg, color: accent.hex }}
                  >
                    <DynamicIcon name={wallet.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-semibold text-on-surface leading-snug">
                      {wallet.name}
                    </h2>
                    <p className="mt-0.5 text-[13px] text-on-surface-variant">
                      {wallet.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="text-[13px] font-semibold tabular-nums"
                    style={{ color: accent.hex }}
                  >
                    {wallet.allocationPercent}%
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(wallet)}
                    aria-label={`Edit ${wallet.name}`}
                    className="patrify-press w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-3 pt-1">
                <p className="font-display text-[26px] leading-tight text-on-surface tabular-nums">
                  {formatRupiah(wallet.balance)}
                </p>
                <span className="text-[13px] text-on-surface-variant tabular-nums text-right">
                  {hasWishlist ? (
                    <span className="inline-flex items-center gap-1">
                      <Target className="w-3.5 h-3.5" style={{ color: accent.hex }} />
                      {progressPct}% dari {formatRupiah(wallet.wishlistTarget ?? 0, { compact: true })}
                    </span>
                  ) : wallet.isActiveBalance ? (
                    'Saldo aktif'
                  ) : (
                    'Dana cadangan'
                  )}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-200"
                  style={{
                    width: `${Math.max(wallet.balance > 0 ? 5 : 0, progressPct)}%`,
                    backgroundColor: accent.hex,
                  }}
                />
              </div>
            </article>
          );
        })}
      </div>

      <WalletModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        editingWallet={editingWallet}
      />

      <AllocateIncomeModal
        open={allocateOpen}
        onClose={() => setAllocateOpen(false)}
      />
    </div>
  );
}
