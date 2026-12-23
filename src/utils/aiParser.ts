import { CategoryItem, ParsedTransactionDraft, WalletItem } from '../types/finance';

const INCOME_KEYWORDS = [
  'masuk',
  'terima',
  'gaji',
  'freelance',
  'uang saku',
  'kiriman',
  'bonus',
  'transfer masuk',
  'pemasukan',
  'honor',
  'jual',
  'pendapatan',
];

function extractAmount(input: string): number | null {
  const normalized = input.toLowerCase().replace(/rp\.?\s*/gi, '');

  // Match patterns like 1.5jt, 1,5 juta, 500rb, 18k, 85.000, 4000
  const unitMatch = normalized.match(/(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)\b/i);
  if (unitMatch) {
    const rawNum = unitMatch[1].replace(',', '.');
    const value = parseFloat(rawNum);
    const unit = unitMatch[2].toLowerCase();
    if (!Number.isNaN(value)) {
      if (unit === 'jt' || unit === 'juta') return Math.round(value * 1_000_000);
      return Math.round(value * 1_000);
    }
  }

  // Match plain rupiah numbers like 85.000 or 150000 or 4000
  const plainMatch = normalized.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d{3,9})\b/);
  if (plainMatch) {
    const digits = plainMatch[1].replace(/[.,]/g, '');
    const parsed = parseInt(digits, 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }

  return null;
}

function cleanTitle(input: string): string {
  const stripped = input
    .replace(/rp\.?\s*\d+(?:[.,]\d+)*\s*(?:jt|juta|rb|ribu|k)?/gi, '')
    .replace(/\b\d+(?:[.,]\d+)*\s*(?:jt|juta|rb|ribu|k)\b/gi, '')
    .replace(/\b\d{1,3}(?:[.,]\d{3})+\b/g, '')
    .replace(/\b\d{3,9}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped) return 'Transaksi cepat';
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

export function parseIndonesianChatInput(
  rawText: string,
  wallets: WalletItem[],
  categories: CategoryItem[]
): ParsedTransactionDraft | null {
  const amount = extractAmount(rawText);
  if (!amount || amount <= 0) return null;

  const lower = rawText.toLowerCase();
  const isIncome = INCOME_KEYWORDS.some((kw) => lower.includes(kw));

  // Detect matching wallet from wallet names or hints
  let matchedWallet = wallets.find((w) => {
    const wLower = w.name.toLowerCase();
    if (lower.includes(wLower)) return true;
    const tokens = wLower.split(/[\s/&:-]+/).filter((t) => t.length >= 3);
    return tokens.some((t) => lower.includes(t));
  });

  if (!matchedWallet && (lower.includes('e-money') || lower.includes('emoney') || lower.includes('parkir') || lower.includes('qris'))) {
    matchedWallet = wallets.find((w) => w.name.toLowerCase().includes('parkir') || w.name.toLowerCase().includes('e-money'));
  }
  if (!matchedWallet && (lower.includes('buffer') || lower.includes('cadangan'))) {
    matchedWallet = wallets.find((w) => w.name.toLowerCase().includes('buffer') || w.name.toLowerCase().includes('cadangan'));
  }
  if (!matchedWallet && (lower.includes('wishlist') || lower.includes('laptop') || lower.includes('sepatu') || lower.includes('tabungan'))) {
    matchedWallet = wallets.find((w) => w.wishlistTarget !== null || w.name.toLowerCase().includes('wishlist'));
  }

  const fallbackWallet = wallets.find((w) => w.isActiveBalance) ?? wallets[0];
  const selectedWalletId = matchedWallet?.id ?? fallbackWallet?.id ?? '';

  // Detect category by keywords or name
  let matchedCategory = categories.find((cat) => {
    if (lower.includes(cat.name.toLowerCase())) return true;
    return cat.keywords.some((kw) => kw.trim() && lower.includes(kw.trim().toLowerCase()));
  });

  if (!matchedCategory) {
    matchedCategory = categories[0];
  }

  return {
    title: cleanTitle(rawText),
    amount,
    type: isIncome ? 'income' : 'expense',
    walletId: selectedWalletId,
    categoryId: matchedCategory?.id ?? '',
    dateLabel: 'Hari ini',
    autoAllocateIncome: isIncome,
  };
}
