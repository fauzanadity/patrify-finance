import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { ACCENT_COLORS, formatRupiah } from '../utils/format';
import { ModalSheet } from './ModalSheet';

interface AllocateIncomeModalProps {
  open: boolean;
  onClose: () => void;
}

export function AllocateIncomeModal({ open, onClose }: AllocateIncomeModalProps) {
  const { state, totalAllocationPercent, allocateIncomeAcrossWallets } = useFinance();
  const [title, setTitle] = useState('Pemasukan freelance');
  const [amount, setAmount] = useState('500000');

  const parsedAmount = Math.max(0, parseInt(amount.replace(/\D/g, ''), 10) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0) return;
    allocateIncomeAcrossWallets(parsedAmount, title);
    setTitle('Pemasukan freelance');
    setAmount('500000');
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Alokasikan pemasukan otomatis"
      subtitle="Nominal dibagi ke setiap dompet sesuai persentase alokasi yang kamu atur."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="alloc-title" className="text-[13px] font-medium text-on-surface-variant">
            Sumber pemasukan
          </label>
          <input
            id="alloc-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Misal: Uang saku, proyek desain, beasiswa"
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="alloc-amount" className="text-[13px] font-medium text-on-surface-variant">
            Total nominal masuk (Rp)
          </label>
          <input
            id="alloc-amount"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[16px] font-semibold text-primary tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[13px] text-on-surface-variant">
            <span>Pratinjau pembagian</span>
            <span className="tabular-nums">Total alokasi {totalAllocationPercent}%</span>
          </div>

          <ul className="divide-y divide-white/10">
            {state.wallets.map((w) => {
              const share =
                totalAllocationPercent > 0
                  ? Math.round((parsedAmount * Math.max(0, w.allocationPercent)) / totalAllocationPercent)
                  : 0;
              return (
                <li key={w.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ACCENT_COLORS[w.color].hex }}
                    />
                    <span className="text-[14px] text-on-surface truncate">{w.name}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[14px] font-semibold text-on-surface tabular-nums">
                      +{formatRupiah(share)}
                    </span>
                    <span className="block text-[13px] text-on-surface-variant tabular-nums">
                      {w.allocationPercent}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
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
            disabled={parsedAmount <= 0}
            className="patrify-press px-5 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold disabled:opacity-40 cursor-pointer"
          >
            Bagikan sekarang
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
