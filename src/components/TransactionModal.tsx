import React, { useEffect, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { ModalSheet } from './ModalSheet';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  defaultType?: 'expense' | 'income';
}

export function TransactionModal({
  open,
  onClose,
  defaultType = 'expense',
}: TransactionModalProps) {
  const { state, addTransaction } = useFinance();

  const [type, setType] = useState<'expense' | 'income'>(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [autoAllocate, setAutoAllocate] = useState(true);

  useEffect(() => {
    if (!open) return;
    setType(defaultType);
    setTitle('');
    setAmount('');
    setWalletId(state.wallets[0]?.id ?? '');
    setCategoryId(state.categories[0]?.id ?? '');
    setAutoAllocate(true);
  }, [open, defaultType, state.wallets, state.categories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Math.max(0, parseInt(amount.replace(/\D/g, ''), 10) || 0);
    if (!title.trim() || parsedAmount <= 0) return;

    addTransaction(
      {
        title: title.trim(),
        amount: parsedAmount,
        type,
        walletId: walletId || state.wallets[0]?.id || '',
        categoryId: categoryId || state.categories[0]?.id || '',
        dateISO: new Date().toISOString(),
      },
      type === 'income' && autoAllocate
    );
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Catat transaksi manual"
      subtitle="Saldo dompet dan ringkasan bulan ini akan diperbarui otomatis."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div
          className="grid grid-cols-2 p-1 rounded-full bg-surface-container-low border border-white/10"
          role="radiogroup"
          aria-label="Jenis transaksi"
        >
          <button
            type="button"
            role="radio"
            aria-checked={type === 'expense'}
            onClick={() => setType('expense')}
            className={`patrify-transition py-2 rounded-full text-[14px] font-medium cursor-pointer ${
              type === 'expense'
                ? 'bg-primary text-on-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={type === 'income'}
            onClick={() => setType('income')}
            className={`patrify-transition py-2 rounded-full text-[14px] font-medium cursor-pointer ${
              type === 'income'
                ? 'bg-primary text-on-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Pemasukan
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tx-title" className="text-[13px] font-medium text-on-surface-variant">
            Deskripsi transaksi
          </label>
          <input
            id="tx-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'expense' ? 'Misal: Kopi susu, Print makalah' : 'Misal: Proyek desain, Uang saku'}
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tx-amount" className="text-[13px] font-medium text-on-surface-variant">
            Nominal (Rp)
          </label>
          <input
            id="tx-amount"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="15000"
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[16px] font-semibold text-on-surface tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        {type === 'income' && (
          <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
            <div>
              <span className="block text-[14px] font-medium text-on-surface">
                Bagi otomatis ke semua dompet
              </span>
              <span className="block text-[13px] text-on-surface-variant">
                Gunakan persentase alokasi dompet saat ini
              </span>
            </div>
            <input
              type="checkbox"
              checked={autoAllocate}
              onChange={(e) => setAutoAllocate(e.target.checked)}
              className="w-5 h-5 rounded accent-[#d4ff5e] cursor-pointer"
            />
          </label>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {!(type === 'income' && autoAllocate) && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="tx-wallet" className="text-[13px] font-medium text-on-surface-variant">
                Dompet
              </label>
              <select
                id="tx-wallet"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
              >
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id} className="bg-surface-container text-on-surface">
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={`flex flex-col gap-1.5 ${type === 'income' && autoAllocate ? 'sm:col-span-2' : ''}`}>
            <label htmlFor="tx-cat" className="text-[13px] font-medium text-on-surface-variant">
              Kategori
            </label>
            <select
              id="tx-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
            >
              {state.categories.map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-surface-container text-on-surface">
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="patrify-press px-4 py-2.5 rounded-full text-[14px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="patrify-press px-5 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer"
          >
            Simpan transaksi
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
