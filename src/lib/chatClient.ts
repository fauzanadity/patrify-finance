import { CategoryItem, WalletItem } from '../types/finance';
import { parseIndonesianChatInput } from '../utils/aiParser';

export type ChatParseOutcome =
  | {
      type: 'expense';
      amount: number;
      walletId: string;
      categoryId: string;
      note: string;
      source: 'groq' | 'local';
    }
  | {
      type: 'income';
      amount: number;
      note: string;
      source: 'groq' | 'local';
    }
  | {
      type: 'unknown';
      message: string;
      source: 'groq' | 'local';
    };

function runLocalFallback(
  message: string,
  wallets: WalletItem[],
  categories: CategoryItem[]
): ChatParseOutcome {
  const local = parseIndonesianChatInput(message, wallets, categories);
  if (!local) {
    return {
      type: 'unknown',
      message:
        'Nominal belum terbaca. Coba sertakan angka seperti "makan siang 22rb", "kuota 50.000", atau "masuk freelance 500rb".',
      source: 'local',
    };
  }

  if (local.type === 'income') {
    return {
      type: 'income',
      amount: local.amount,
      note: local.title,
      source: 'local',
    };
  }

  return {
    type: 'expense',
    amount: local.amount,
    walletId: local.walletId,
    categoryId: local.categoryId,
    note: local.title,
    source: 'local',
  };
}

export async function parseChatMessage(
  message: string,
  wallets: WalletItem[],
  categories: CategoryItem[]
): Promise<ChatParseOutcome> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return runLocalFallback(message, wallets, categories);
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message,
        wallets: wallets.map((w) => ({
          id: w.id,
          name: w.name,
          allocationPercent: w.allocationPercent,
        })),
        categories: categories.map((c) => ({ name: c.name })),
      }),
    });

    if (!res.ok) {
      return runLocalFallback(message, wallets, categories);
    }

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return runLocalFallback(message, wallets, categories);
    }

    const payload = (await res.json()) as
      | {
          type: 'expense';
          amount: number;
          walletId: string;
          category: string;
          note: string;
        }
      | { type: 'income'; amount: number; note: string }
      | { type: 'unknown'; message: string };

    if (payload.type === 'expense' && typeof payload.amount === 'number' && payload.amount > 0) {
      const matchedWallet =
        wallets.find((w) => w.id === payload.walletId)?.id ?? wallets[0]?.id ?? '';
      const matchedCategory =
        categories.find(
          (c) => c.name.toLowerCase() === String(payload.category ?? '').toLowerCase()
        )?.id ??
        categories[0]?.id ??
        '';

      return {
        type: 'expense',
        amount: Math.round(payload.amount),
        walletId: matchedWallet,
        categoryId: matchedCategory,
        note: String(payload.note || message).trim(),
        source: 'groq',
      };
    }

    if (payload.type === 'income' && typeof payload.amount === 'number' && payload.amount > 0) {
      return {
        type: 'income',
        amount: Math.round(payload.amount),
        note: String(payload.note || 'Pemasukan').trim(),
        source: 'groq',
      };
    }

    return {
      type: 'unknown',
      message:
        payload.type === 'unknown' && payload.message
          ? payload.message
          : 'Nominal belum terbaca. Coba ketik seperti "kopi 15rb" atau "freelance masuk 500rb".',
      source: 'groq',
    };
  } catch {
    return runLocalFallback(message, wallets, categories);
  } finally {
    window.clearTimeout(timeout);
  }
}
