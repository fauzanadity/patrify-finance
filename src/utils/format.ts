import { AccentColorKey, BillCycle } from '../types/finance';

export function formatRupiah(amount: number, options?: { signed?: boolean; compact?: boolean }): string {
  const abs = Math.abs(Math.round(amount));
  const sign = options?.signed ? (amount < 0 ? '-' : '+') : amount < 0 ? '-' : '';

  if (options?.compact) {
    if (abs >= 1_000_000) {
      const jt = abs / 1_000_000;
      const formatted = Number.isInteger(jt) ? jt.toString() : jt.toFixed(1).replace('.', ',');
      return `${sign}Rp ${formatted}jt`;
    }
    if (abs >= 1_000) {
      const rb = Math.round(abs / 1_000);
      return `${sign}Rp ${rb}rb`;
    }
  }

  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${formatted}`;
}

export function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const now = new Date();
  if (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  ) {
    return 'Hari ini';
  }
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

export const BILL_CYCLE_META: Record<
  BillCycle,
  { label: string; shortUnit: string; monthlyMultiplier: number }
> = {
  daily: { label: 'Harian', shortUnit: '/hr', monthlyMultiplier: 30 },
  weekly: { label: 'Mingguan', shortUnit: '/mgg', monthlyMultiplier: 4 },
  monthly: { label: 'Bulanan', shortUnit: '/bln', monthlyMultiplier: 1 },
  bimonthly: { label: '2 bulanan', shortUnit: '/2 bln', monthlyMultiplier: 0.5 },
  quarterly: { label: '3 bulanan', shortUnit: '/3 bln', monthlyMultiplier: 1 / 3 },
};

export function toMonthlyEquivalent(amount: number, cycle: BillCycle): number {
  return Math.round(amount * BILL_CYCLE_META[cycle].monthlyMultiplier);
}

export const ACCENT_COLORS: Record<
  AccentColorKey,
  { label: string; hex: string; softBg: string; textClass: string }
> = {
  lime: {
    label: 'Lime',
    hex: '#d4ff5e',
    softBg: 'rgba(212, 255, 94, 0.14)',
    textClass: 'text-primary',
  },
  blue: {
    label: 'Biru',
    hex: '#4dc3ff',
    softBg: 'rgba(77, 195, 255, 0.14)',
    textClass: 'text-category-blue',
  },
  orange: {
    label: 'Oranye',
    hex: '#ff944d',
    softBg: 'rgba(255, 148, 77, 0.14)',
    textClass: 'text-category-orange',
  },
  emerald: {
    label: 'Emerald',
    hex: '#4ade80',
    softBg: 'rgba(74, 222, 128, 0.14)',
    textClass: 'text-success',
  },
  violet: {
    label: 'Ungu',
    hex: '#a78bfa',
    softBg: 'rgba(167, 139, 250, 0.14)',
    textClass: 'text-category-violet',
  },
  rose: {
    label: 'Merah muda',
    hex: '#fb7185',
    softBg: 'rgba(251, 113, 133, 0.14)',
    textClass: 'text-category-rose',
  },
};

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
