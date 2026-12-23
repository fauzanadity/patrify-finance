import { useMemo, useState } from 'react';
import { Check, Clock, Pencil, Plus } from 'lucide-react';
import { BillModal } from '../components/BillModal';
import { useFinance } from '../context/FinanceContext';
import { BillItem } from '../types/finance';
import {
  BILL_CYCLE_META,
  formatRupiah,
  toMonthlyEquivalent,
} from '../utils/format';
import { DynamicIcon } from '../utils/icons';

type BillFilter = 'all' | 'Reserved' | 'Paid';

export function BillPlanner() {
  const { state, toggleBillStatus } = useFinance();

  const [filter, setFilter] = useState<BillFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<BillItem | null>(null);

  const totalMonthly = useMemo(
    () => state.bills.reduce((sum, b) => sum + toMonthlyEquivalent(b.amount, b.cycle), 0),
    [state.bills]
  );

  const reservedBills = useMemo(
    () => state.bills.filter((b) => b.status === 'Reserved'),
    [state.bills]
  );

  const paidBills = useMemo(
    () => state.bills.filter((b) => b.status === 'Paid'),
    [state.bills]
  );

  const filteredBills = useMemo(() => {
    if (filter === 'all') return state.bills;
    return state.bills.filter((b) => b.status === filter);
  }, [state.bills, filter]);

  const openCreate = () => {
    setEditingBill(null);
    setModalOpen(true);
  };

  const openEdit = (bill: BillItem) => {
    setEditingBill(bill);
    setModalOpen(true);
  };

  return (
    <div className="animate-page-enter flex flex-col gap-6">
      {/* Header starts directly with H1 (zero eyebrow above) */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-tight tracking-[-0.02em] text-on-surface">
            Bill Planner
          </h1>
          <p className="mt-1 text-[14px] text-on-surface-variant tabular-nums">
            Estimasi total per bulan{' '}
            <span className="font-semibold text-on-surface">
              {formatRupiah(totalMonthly)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="patrify-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold self-start sm:self-end cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah tagihan
        </button>
      </header>

      {/* Summary Strip + Connected Segmented Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <section
          aria-label="Ringkasan status tagihan"
          className="grid grid-cols-2 gap-3 sm:w-[340px]"
        >
          <div className="glass-surface rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="text-[14px] text-on-surface-variant">Reserved</span>
            <span className="font-display text-[24px] text-category-orange tabular-nums">
              {reservedBills.length}
            </span>
          </div>
          <div className="glass-surface rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="text-[14px] text-on-surface-variant">Paid</span>
            <span className="font-display text-[24px] text-primary tabular-nums">
              {paidBills.length}
            </span>
          </div>
        </section>

        <div
          role="tablist"
          aria-label="Filter status tagihan"
          className="grid grid-cols-3 p-1 rounded-full bg-surface-container/80 border border-white/10 sm:w-[290px]"
        >
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'Reserved', label: 'Reserved' },
              { id: 'Paid', label: 'Paid' },
            ] as { id: BillFilter; label: string }[]
          ).map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.id)}
                className={`patrify-transition py-2 px-3 rounded-full text-[13px] font-medium cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bills List */}
      {filteredBills.length === 0 ? (
        <div className="glass-surface rounded-[28px] p-8 text-center">
          <p className="text-[14px] text-on-surface-variant">
            Tidak ada tagihan di filter ini. Tambah jadwal tagihan rutin baru kapan saja.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBills.map((bill) => {
            const wallet = state.wallets.find((w) => w.id === bill.walletId);
            const category = state.categories.find((c) => c.id === bill.categoryId);
            const cycleMeta = BILL_CYCLE_META[bill.cycle];
            const monthlyEq = toMonthlyEquivalent(bill.amount, bill.cycle);
            const isPaid = bill.status === 'Paid';

            return (
              <article
                key={bill.id}
                className="glass-surface rounded-[28px] p-5 sm:p-6 flex flex-col gap-4 patrify-transition hover:bg-surface-container-high/70"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-surface-container-high border border-white/10 flex items-center justify-center text-on-surface shrink-0">
                      <DynamicIcon name={bill.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[16px] font-semibold text-on-surface leading-snug">
                        {bill.name}
                      </h2>
                      <p className="mt-0.5 text-[13px] text-on-surface-variant">
                        {bill.dueLabel} · {cycleMeta.label}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Status Toggle + Edit Button */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleBillStatus(bill.id)}
                      aria-label={`Ubah status ${bill.name} menjadi ${isPaid ? 'Reserved' : 'Paid'}`}
                      className={`patrify-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold border cursor-pointer ${
                        isPaid
                          ? 'bg-primary-container border-primary/35 text-primary'
                          : 'bg-surface-container-high border-white/10 text-category-orange'
                      }`}
                    >
                      {isPaid ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {bill.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(bill)}
                      aria-label={`Edit ${bill.name}`}
                      className="patrify-press w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-end justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="min-w-0">
                    <p className="text-[13px] text-on-surface-variant truncate">
                      {wallet?.name ?? 'Dompet'}
                      {category ? ` · ${category.name}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[16px] font-semibold text-on-surface tabular-nums">
                      {formatRupiah(bill.amount)}
                      <span className="text-[13px] font-normal text-on-surface-variant">
                        {cycleMeta.shortUnit}
                      </span>
                    </p>
                    {bill.cycle !== 'monthly' && (
                      <p className="text-[13px] text-on-surface-variant tabular-nums">
                        Setara {formatRupiah(monthlyEq)}/bln
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <BillModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingBill={editingBill}
      />
    </div>
  );
}
