import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { BillCycle, BillItem, BillStatus, IconKey } from '../types/finance';
import { BILL_CYCLE_META, formatRupiah, toMonthlyEquivalent } from '../utils/format';
import { DynamicIcon, ICON_KEYS } from '../utils/icons';
import { ModalSheet } from './ModalSheet';

interface BillModalProps {
  open: boolean;
  onClose: () => void;
  editingBill: BillItem | null;
}

const CYCLES: BillCycle[] = ['daily', 'weekly', 'monthly', 'bimonthly', 'quarterly'];

export function BillModal({ open, onClose, editingBill }: BillModalProps) {
  const { state, addBill, updateBill, deleteBill } = useFinance();

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('50000');
  const [cycle, setCycle] = useState<BillCycle>('monthly');
  const [dueLabel, setDueLabel] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<BillStatus>('Reserved');
  const [icon, setIcon] = useState<IconKey>('sparkles');

  useEffect(() => {
    if (!open) return;
    if (editingBill) {
      setName(editingBill.name);
      setAmount(String(editingBill.amount));
      setCycle(editingBill.cycle);
      setDueLabel(editingBill.dueLabel);
      setWalletId(editingBill.walletId);
      setCategoryId(editingBill.categoryId);
      setStatus(editingBill.status);
      setIcon(editingBill.icon);
    } else {
      setName('');
      setAmount('50000');
      setCycle('monthly');
      setDueLabel('Jatuh tempo tanggal 1');
      setWalletId(state.wallets[0]?.id ?? '');
      setCategoryId(state.categories[0]?.id ?? '');
      setStatus('Reserved');
      setIcon('sparkles');
    }
  }, [open, editingBill, state.wallets, state.categories]);

  const parsedAmount = Math.max(0, parseInt(amount.replace(/\D/g, ''), 10) || 0);
  const monthlyPreview = toMonthlyEquivalent(parsedAmount, cycle);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || parsedAmount <= 0) return;

    const payload: Omit<BillItem, 'id'> = {
      name: trimmed,
      amount: parsedAmount,
      cycle,
      dueLabel: dueLabel.trim() || `Siklus ${BILL_CYCLE_META[cycle].label.toLowerCase()}`,
      walletId: walletId || state.wallets[0]?.id || '',
      categoryId: categoryId || state.categories[0]?.id || '',
      status,
      icon,
    };

    if (editingBill) {
      updateBill(editingBill.id, payload);
    } else {
      addBill(payload);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingBill) return;
    deleteBill(editingBill.id);
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingBill ? 'Edit tagihan rutin' : 'Tambah tagihan rutin'}
      subtitle="Mendukung siklus harian, mingguan, bulanan, 2 bulanan, hingga 3 bulanan."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bill-name" className="text-[13px] font-medium text-on-surface-variant">
            Nama tagihan atau anggaran rutin
          </label>
          <input
            id="bill-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Misal: Langganan AI, Potong rambut, Servis motor"
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bill-amount" className="text-[13px] font-medium text-on-surface-variant">
              Nominal per siklus (Rp)
            </label>
            <input
              id="bill-amount"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bill-cycle" className="text-[13px] font-medium text-on-surface-variant">
              Siklus tagihan
            </label>
            <select
              id="bill-cycle"
              value={cycle}
              onChange={(e) => setCycle(e.target.value as BillCycle)}
              className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
            >
              {CYCLES.map((c) => (
                <option key={c} value={c} className="bg-surface-container text-on-surface">
                  {BILL_CYCLE_META[c].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-[13px] text-on-surface-variant tabular-nums">
          Setara anggaran bulanan:{' '}
          <span className="text-primary font-semibold">{formatRupiah(monthlyPreview)}/bln</span>
        </p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="bill-due" className="text-[13px] font-medium text-on-surface-variant">
            Jadwal atau jatuh tempo
          </label>
          <input
            id="bill-due"
            type="text"
            value={dueLabel}
            onChange={(e) => setDueLabel(e.target.value)}
            placeholder="Misal: Jatuh tempo 28 Des, Tiap Senin, Tiap 2 bulan"
            className="w-full rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2.5 text-[14px] text-on-surface focus:outline-none focus:border-primary/60 patrify-transition"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bill-wallet" className="text-[13px] font-medium text-on-surface-variant">
              Sumber dompet
            </label>
            <select
              id="bill-wallet"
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

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bill-category" className="text-[13px] font-medium text-on-surface-variant">
              Kategori pengeluaran
            </label>
            <select
              id="bill-category"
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

        {/* Status segmented selector */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-on-surface-variant">Status periode ini</span>
          <div
            className="grid grid-cols-2 p-1 rounded-full bg-surface-container-low border border-white/10"
            role="radiogroup"
            aria-label="Status tagihan"
          >
            {(['Reserved', 'Paid'] as BillStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                role="radio"
                aria-checked={status === st}
                onClick={() => setStatus(st)}
                className={`patrify-transition py-2 rounded-full text-[14px] font-medium cursor-pointer ${
                  status === st
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {st === 'Reserved' ? 'Reserved (Disiapkan)' : 'Paid (Lunas)'}
              </button>
            ))}
          </div>
        </div>

        {/* Icon picker */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-on-surface-variant">Ikon tagihan</span>
          <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="Pilih ikon tagihan">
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

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
          {editingBill ? (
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
              {editingBill ? 'Simpan tagihan' : 'Tambah tagihan'}
            </button>
          </div>
        </div>
      </form>
    </ModalSheet>
  );
}
