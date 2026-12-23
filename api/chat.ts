declare const process: {
  env: Record<string, string | undefined>;
};

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface WalletContext {
  id: string;
  name: string;
  allocationPercent: number;
}

interface CategoryContext {
  name: string;
}

interface ChatRequestBody {
  message?: string;
  wallets?: WalletContext[];
  categories?: CategoryContext[];
}

interface RawGroqJson {
  type?: string;
  amount?: unknown;
  walletId?: unknown;
  category?: unknown;
  note?: unknown;
  message?: unknown;
}

function extractPureJson(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ type: 'unknown', message: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      type: 'unknown',
      message: 'GROQ_API_KEY belum dikonfigurasi di server.',
    });
    return;
  }

  let body: ChatRequestBody = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body) as ChatRequestBody;
    } catch {
      res.status(400).json({ type: 'unknown', message: 'Body JSON tidak valid.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body as ChatRequestBody;
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    res.status(400).json({
      type: 'unknown',
      message: 'Ketik catatan transaksi terlebih dahulu.',
    });
    return;
  }

  const wallets = Array.isArray(body.wallets) ? body.wallets.slice(0, 16) : [];
  const categories = Array.isArray(body.categories) ? body.categories.slice(0, 20) : [];

  const walletCtx = wallets
    .map((w) => `${w.id}|${w.name}|${w.allocationPercent}%`)
    .join('; ');
  const catCtx = categories.map((c) => c.name).join(', ');

  // Token-efficient system prompt enforcing pure JSON output
  const systemPrompt = [
    'Kamu parser transaksi keuangan Rupiah (IDR). Balas HANYA JSON valid tanpa markdown/backtick.',
    `Dompet(id|nama|alokasi): ${walletCtx || 'w_ops|Operasional|100%'}.`,
    `Kategori: ${catCtx || 'Makan & minum, Transport & parkir, Lainnya'}.`,
    'Aturan:',
    '- Konversi singkatan IDR: rb/ribu/k=1000, jt/juta=1000000.',
    '- Pengeluaran: {"type":"expense","amount":number,"walletId":"id_dompet","category":"nama_kategori","note":"ringkas"}',
    '- Pemasukan (masuk/gaji/freelance/uang saku/kiriman/bonus/jual): {"type":"income","amount":number,"note":"ringkas"}',
    '- Jika nominal/maksud tidak jelas: {"type":"unknown","message":"penjelasan singkat bahasa Indonesia"}',
  ].join('\n');

  try {
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.1,
        max_tokens: 180,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
      }),
    });

    if (!groqRes.ok) {
      res.status(502).json({
        type: 'unknown',
        message: 'Layanan Groq sedang sibuk. Menggunakan parser lokal.',
      });
      return;
    }

    const data = (await groqRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(extractPureJson(content)) as RawGroqJson;

    if (parsed.type === 'expense' && typeof parsed.amount === 'number' && parsed.amount > 0) {
      const validWallet =
        wallets.find((w) => w.id === parsed.walletId)?.id ?? wallets[0]?.id ?? 'w_ops';
      const validCategory =
        categories.find(
          (c) => c.name.toLowerCase() === String(parsed.category ?? '').toLowerCase()
        )?.name ??
        categories[0]?.name ??
        'Umum';

      res.status(200).json({
        type: 'expense',
        amount: Math.round(parsed.amount),
        walletId: validWallet,
        category: validCategory,
        note: String(parsed.note || message).trim(),
      });
      return;
    }

    if (parsed.type === 'income' && typeof parsed.amount === 'number' && parsed.amount > 0) {
      res.status(200).json({
        type: 'income',
        amount: Math.round(parsed.amount),
        note: String(parsed.note || 'Pemasukan').trim(),
      });
      return;
    }

    res.status(200).json({
      type: 'unknown',
      message:
        typeof parsed.message === 'string' && parsed.message.trim()
          ? parsed.message.trim()
          : 'Nominal belum terbaca. Coba ketik seperti "kopi 15rb" atau "freelance masuk 500rb".',
    });
  } catch {
    res.status(502).json({
      type: 'unknown',
      message: 'Gagal memproses respons AI.',
    });
  }
}
