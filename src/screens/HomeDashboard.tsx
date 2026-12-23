import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Check,
  Clock,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { TabId } from '../types/finance';
import {
  ACCENT_COLORS,
  BILL_CYCLE_META,
  formatRupiah,
  formatShortDate,
  toMonthlyEquivalent,
} from '../utils/format';
import { DynamicIcon } from '../utils/icons';

type HomeSegment = 'cashflow' | 'bills' | 'footprint';

interface HomeDashboardProps {
  onNavigate: (tab: TabId) => void;
  onOpenAddTransaction: () => void;
}

export function HomeDashboard({
  onNavigate,
  onOpenAddTransaction,
}: HomeDashboardProps) {
  const {
    state,
    activeBalance,
    totalVault,
    totalIncome,
    totalExpenses,
    pendingDiversifications,
    deleteTransaction,
    markTransactionDiversified,
    toggleBillStatus,
  } = useFinance();

  const [segment, setSegment] = useState<HomeSegment>('cashflow');
  const [markingId, setMarkingId] = useState<string | null>(null);

  const netCashflow = totalIncome - totalExpenses;
  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0;

  // Build smooth weekly trend series anchored to real net cashflow
  const chartData = useMemo(() => {
    const base = Math.max(250000, netCashflow);
    return [
      { label: 'Mgg 1', nilai: Math.round(base * 0.48) },
      { label: 'Mgg 2', nilai: Math.round(base * 0.62) },
      { label: 'Mgg 3', nilai: Math.round(base * 0.58) },
      { label: 'Mgg 4', nilai: Math.round(base * 0.76) },
      { label: 'Mgg 5', nilai: Math.round(base * 0.72) },
      { label: 'Mgg 6', nilai: Math.round(base * 0.92) },
      { label: 'Kini', nilai: Math.max(0, netCashflow) },
    ];
  }, [netCashflow]);

  const totalAllocationSum = useMemo(
    () => state.wallets.reduce((sum, w) => sum + Math.max(0, w.allocationPercent), 0) || 100,
    [state.wallets]
  );

  const monthlyBillsTotal = useMemo(
    () => state.bills.reduce((sum, b) => sum + toMonthlyEquivalent(b.amount, b.cycle), 0),
    [state.bills]
  );

  const spendingByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return state.categories
      .map((cat) => ({
        category: cat,
        spent: map.get(cat.id) ?? 0,
      }))
      .sort((a, b) => b.spent - a.spent);
  }, [state.transactions, state.categories]);

  const bufferWallet = state.wallets.find(
    (w) => w.name.toLowerCase().includes('buffer') || w.name.toLowerCase().includes('cadangan')
  );
  const bufferStatusText =
    bufferWallet && bufferWallet.balance >= 200000
      ? 'Buffer aman'
      : 'Perlu isi dana cadangan';

  return (
    <div className="animate-page-enter flex flex-col gap-6">
      {/* Subtle Diversification Reminder Banner (only when income with diversified: false exists) */}
      {pendingDiversifications.length > 0 && (
        <section
          aria-label="Pengingat diversifikasi pemasukan"
          className="rounded-[24px] bg-surface-container/80 backdrop-blur-xl border border-primary/25 px-5 py-4 flex flex-col gap-3"
        >
          {pendingDiversifications.map((item, idx) => (
            <div
              key={item.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                idx > 0 ? 'pt-3 border-t border-white/10' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-on-surface tabular-nums">
                  {item.title} ({formatRupiah(item.amount)}) belum dipindah ke rekening/Bibit
                </p>
                {item.allocations && item.allocations.length > 0 && (
                  <p className="mt-0.5 text-[13px] text-on-surface-variant tabular-nums">
                    {item.allocations
                      .map((a) => `${a.walletName} ${formatRupiah(a.amount, { compact: true })}`)
                      .join(' · ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={markingId === item.id}
                onClick={async () => {
                  setMarkingId(item.id);
                  try {
                    await markTransactionDiversified(item.id);
                  } finally {
                    setMarkingId(null);
                  }
                }}
                className="patrify-press inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold self-start sm:self-center shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {markingId === item.id ? 'Menyimpan...' : 'Tandai sudah dipindah'}
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Primary Active Balance Section (starts directly with H1, no eyebrow above) */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[14px] font-medium text-on-surface-variant">
            Total saldo aktif
          </h1>
          <p className="font-display text-[36px] sm:text-[42px] leading-[1.08] tracking-[-0.02em] text-on-surface tabular-nums">
            {formatRupiah(activeBalance)}
          </p>
          <p className="text-[13px] text-on-surface-variant tabular-nums">
            <span className="text-primary font-medium">{bufferStatusText}</span>
            {' · '}Total vault {formatRupiah(totalVault)}
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-end">
          <button
            type="button"
            onClick={onOpenAddTransaction}
            className="patrify-press inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat transaksi
          </button>
        </div>
      </section>

      {/* Connected Segmented Control (replaces scattered pill buttons) */}
      <div
        role="tablist"
        aria-label="Tampilan ringkasan beranda"
        className="grid grid-cols-3 p-1 rounded-full bg-surface-container/80 border border-white/10 max-w-md"
      >
        {(
          [
            { id: 'cashflow', label: 'In & out' },
            { id: 'bills', label: 'Bill planner' },
            { id: 'footprint', label: 'Footprint' },
          ] as { id: HomeSegment; label: string }[]
        ).map((tab) => {
          const active = segment === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSegment(tab.id)}
              className={`patrify-transition py-2 px-3 rounded-full text-[13px] font-medium cursor-pointer truncate ${
                active
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Content Bento Grid */}
      {segment === 'cashflow' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Monthly Trend Card with Recharts (zero nested cards!) */}
          <article className="lg:col-span-7 glass-surface rounded-[28px] p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[16px] font-semibold text-on-surface">
                  Ringkasan bulan ini
                </h2>
                <p className="mt-1 font-display text-[32px] leading-tight tracking-[-0.02em] text-on-surface tabular-nums">
                  {formatRupiah(netCashflow, { signed: true })}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[14px] font-semibold text-primary tabular-nums">
                  {savingsRate >= 0 ? `+${savingsRate}%` : `${savingsRate}%`}
                </p>
                <p className="text-[13px] text-on-surface-variant">Rasio simpan</p>
              </div>
            </div>

            {/* Recharts Smooth Lime Area Chart */}
            <div className="h-[180px] w-full -mx-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 14, left: 14, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="patrifyLimeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d4ff5e" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#d4ff5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#9eb0a5', fontSize: 13 }}
                    dy={6}
                  />
                  <YAxis hide domain={['dataMin - 40000', 'dataMax + 40000']} />
                  <Tooltip
                    cursor={{ stroke: 'rgba(212,255,94,0.28)', strokeWidth: 1 }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const val = Number(payload[0].value ?? 0);
                      return (
                        <div className="rounded-[14px] bg-surface-container-high/95 border border-white/15 px-3 py-2 shadow-xl">
                          <p className="text-[13px] text-on-surface-variant">{label}</p>
                          <p className="text-[14px] font-semibold text-primary tabular-nums">
                            {formatRupiah(val)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="nilai"
                    stroke="#d4ff5e"
                    strokeWidth={2.5}
                    fill="url(#patrifyLimeGrad)"
                    activeDot={{
                      r: 5,
                      fill: '#d4ff5e',
                      stroke: '#050d09',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Clean Hairline Split Metrics (replaces nested sub-cards) */}
            <div className="grid grid-cols-2 border-t border-white/10 pt-4 divide-x divide-white/10">
              <div className="pr-4">
                <div className="flex items-center gap-2 text-[13px] text-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-category-orange shrink-0" />
                  <span>Total pengeluaran</span>
                </div>
                <p className="mt-1 font-display text-[22px] text-on-surface tabular-nums">
                  {formatRupiah(totalExpenses)}
                </p>
              </div>
              <div className="pl-4">
                <div className="flex items-center gap-2 text-[13px] text-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  <span>Pemasukan bersih</span>
                </div>
                <p className="mt-1 font-display text-[22px] text-on-surface tabular-nums">
                  {formatRupiah(totalIncome)}
                </p>
              </div>
            </div>
          </article>

          {/* Right Column: Spending Footprint + Quick AI Shortcut */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <article className="glass-surface rounded-[28px] p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[16px] font-semibold text-on-surface">
                  Spending footprint
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('accounts')}
                  className="patrify-transition text-[13px] font-semibold text-primary hover:underline tabular-nums cursor-pointer"
                >
                  {state.wallets.length} dompet
                </button>
              </div>

              {/* Continuous Multi-Segment Allocation Bar */}
              <div className="w-full h-2.5 rounded-full bg-surface-container-low overflow-hidden flex gap-0.5">
                {state.wallets.map((w) => {
                  const widthPct = Math.max(
                    4,
                    (Math.max(0, w.allocationPercent) / totalAllocationSum) * 100
                  );
                  return (
                    <div
                      key={w.id}
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: ACCENT_COLORS[w.color].hex,
                      }}
                      className="h-full first:rounded-l-full last:rounded-r-full transition-[width] duration-200"
                      title={`${w.name}: ${w.allocationPercent}%`}
                    />
                  );
                })}
              </div>

              {/* Clean 2-column legend */}
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5 pt-1">
                {state.wallets.map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: ACCENT_COLORS[w.color].hex }}
                      />
                      <span className="text-[13px] text-on-surface-variant truncate">
                        {w.name}
                      </span>
                    </div>
                    <span className="text-[13px] font-semibold text-on-surface tabular-nums shrink-0">
                      {w.allocationPercent}%
                    </span>
                  </li>
                ))}
              </ul>
            </article>

            {/* Compact AI Logger Prompt Card */}
            <article className="glass-surface rounded-[28px] p-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold text-on-surface">
                  Catat cepat lewat chat
                </h2>
                <p className="mt-0.5 text-[13px] text-on-surface-variant">
                  Ketik "parkir e-money 4rb" atau "kopi 15rb" di AI Logger.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                aria-label="Buka Patrify AI Logger"
                className="patrify-press w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
              </button>
            </article>
          </div>

          {/* Recent Transactions (Full width, hairline list) */}
          <section className="lg:col-span-12 glass-surface rounded-[28px] p-5 sm:p-6 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-semibold text-on-surface">
                Transaksi terbaru
              </h2>
              <span className="text-[13px] text-on-surface-variant tabular-nums">
                {state.transactions.length} catatan tersimpan
              </span>
            </div>

            {state.transactions.length === 0 ? (
              <p className="py-6 text-center text-[14px] text-on-surface-variant">
                Belum ada transaksi. Catat transaksi pertama kamu hari ini.
              </p>
            ) : (
              <ul className="divide-y divide-white/10">
                {state.transactions.slice(0, 8).map((tx) => {
                  const cat = state.categories.find((c) => c.id === tx.categoryId);
                  const wallet = state.wallets.find((w) => w.id === tx.walletId);
                  const accent = ACCENT_COLORS[cat?.color ?? 'lime'];
                  const isIncome = tx.type === 'income';
                  return (
                    <li
                      key={tx.id}
                      className="py-3.5 flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-white/10"
                          style={{
                            backgroundColor: isIncome
                              ? 'rgba(212, 255, 94, 0.14)'
                              : accent.softBg,
                            color: isIncome ? '#d4ff5e' : accent.hex,
                          }}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : cat ? (
                            <DynamicIcon name={cat.icon} className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-on-surface truncate">
                            {tx.title}
                          </p>
                          <p className="text-[13px] text-on-surface-variant truncate tabular-nums">
                            {wallet?.name ?? 'Dompet'} · {formatShortDate(tx.dateISO)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <p
                          className={`text-[14px] font-semibold tabular-nums ${
                            isIncome ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          {formatRupiah(isIncome ? tx.amount : -tx.amount, { signed: true })}
                        </p>
                        <button
                          type="button"
                          onClick={() => deleteTransaction(tx.id)}
                          aria-label={`Hapus transaksi ${tx.title}`}
                          className="patrify-press w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error/10 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Inline Bill Planner Preview Tab */}
      {segment === 'bills' && (
        <section className="animate-page-enter glass-surface rounded-[28px] p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-on-surface">
                Tagihan & anggaran rutin
              </h2>
              <p className="text-[13px] text-on-surface-variant tabular-nums">
                Estimasi {formatRupiah(monthlyBillsTotal)}/bln dari {state.bills.length} pos aktif
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bills')}
              className="patrify-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high text-[13px] font-semibold text-primary cursor-pointer"
            >
              <CalendarClock className="w-4 h-4" />
              Kelola semua
            </button>
          </div>

          <ul className="divide-y divide-white/10">
            {state.bills.map((bill) => {
              const wallet = state.wallets.find((w) => w.id === bill.walletId);
              const isPaid = bill.status === 'Paid';
              return (
                <li key={bill.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-surface-container-high border border-white/10 flex items-center justify-center text-on-surface shrink-0">
                      <DynamicIcon name={bill.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-on-surface truncate">
                        {bill.name}
                      </p>
                      <p className="text-[13px] text-on-surface-variant truncate tabular-nums">
                        {wallet?.name} · {bill.dueLabel} ·{' '}
                        {formatRupiah(bill.amount)}
                        {BILL_CYCLE_META[bill.cycle].shortUnit}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBillStatus(bill.id)}
                    className={`patrify-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold border cursor-pointer shrink-0 ${
                      isPaid
                        ? 'bg-primary-container border-primary/35 text-primary'
                        : 'bg-surface-container-high border-white/10 text-category-orange'
                    }`}
                  >
                    {isPaid ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                    {bill.status}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Inline Spending Footprint Breakdown Tab */}
      {segment === 'footprint' && (
        <section className="animate-page-enter glass-surface rounded-[28px] p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-on-surface">
                Pengeluaran per kategori
              </h2>
              <p className="text-[13px] text-on-surface-variant tabular-nums">
                Total tercatat {formatRupiah(totalExpenses)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="patrify-transition text-[13px] font-semibold text-primary hover:underline cursor-pointer"
            >
              Atur dompet
            </button>
          </div>

          <ul className="flex flex-col gap-4">
            {spendingByCategory.map(({ category, spent }) => {
              const accent = ACCENT_COLORS[category.color];
              const pct =
                category.monthlyBudget && category.monthlyBudget > 0
                  ? Math.min(100, Math.round((spent / category.monthlyBudget) * 100))
                  : totalExpenses > 0
                    ? Math.round((spent / totalExpenses) * 100)
                    : 0;
              return (
                <li key={category.id} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: accent.hex }}
                      />
                      <span className="text-[14px] font-medium text-on-surface truncate">
                        {category.name}
                      </span>
                    </div>
                    <span className="text-[14px] font-semibold text-on-surface tabular-nums shrink-0">
                      {formatRupiah(spent)}
                      {category.monthlyBudget ? (
                        <span className="text-[13px] font-normal text-on-surface-variant">
                          {' '}
                          / {formatRupiah(category.monthlyBudget, { compact: true })}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-200"
                      style={{
                        width: `${Math.max(spent > 0 ? 4 : 0, pct)}%`,
                        backgroundColor: accent.hex,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
