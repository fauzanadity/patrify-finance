import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  CheckCircle2,
  Loader2,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { parseChatMessage } from '../lib/chatClient';
import { ChatMessage, ParsedTransactionDraft } from '../types/finance';
import { ACCENT_COLORS, createId, formatRupiah, formatTimeNow } from '../utils/format';
import { DynamicIcon } from '../utils/icons';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

const QUICK_PROMPTS = [
  'kopi susu 15rb',
  'parkir e-money 4rb',
  'langganan ai 85rb',
  'freelance masuk 500rb',
];

export function AIChatLogger() {
  const {
    state,
    appendChatMessages,
    allocateIncomeAcrossWallets,
    markTransactionDiversified,
    confirmChatDraft,
    cancelChatDraft,
    clearChat,
  } = useFinance();

  const [input, setInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ParsedTransactionDraft | null>(null);
  const [markingTxId, setMarkingTxId] = useState<string | null>(null);

  // Native Web Speech API (browser/Google voice typing & speech synthesis, no AI API)
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextBeforeDictationRef = useRef<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [state.chatMessages.length, isParsing]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    setVoiceNotice(null);

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    const SpeechCtor =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (!SpeechCtor) {
      setVoiceNotice(
        'Dikte suara otomatis belum didukung browser ini. Gunakan Chrome, Edge, Safari, atau tombol mikrofon di keyboard.'
      );
      inputRef.current?.focus();
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'id-ID';
      recognition.continuous = false;
      recognition.interimResults = true;

      baseTextBeforeDictationRef.current = input.trim();

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceNotice('Mendengarkan suara... Ucapkan misal "kopi 15 ribu".');
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0]?.transcript ?? '';
        }
        const prefix = baseTextBeforeDictationRef.current;
        const combined = prefix ? `${prefix} ${transcript.trim()}` : transcript.trim();
        setInput(combined);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceNotice('Izin mikrofon ditolak. Aktifkan izin mikrofon di browser.');
        } else if (event.error === 'no-speech') {
          setVoiceNotice('Suara tidak terdengar. Coba ucapkan lagi.');
        } else if (event.error !== 'aborted') {
          setVoiceNotice('Dikte suara terhenti. Kamu juga bisa pakai mikrofon keyboard.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        setVoiceNotice((prev) =>
          prev?.startsWith('Mendengarkan') ? null : prev
        );
        inputRef.current?.focus();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Gagal memulai mikrofon. Coba lagi atau gunakan mikrofon keyboard.');
    }
  };

  const toggleSpeakMessage = (msgId: string, spokenText: string) => {
    if (!speechSynthesisSupported) return;

    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = 'id-ID';
    utterance.rate = 1.02;
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const submitPrompt = async (raw: string) => {
    const text = raw.trim();
    if (!text || isParsing) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setVoiceNotice(null);

    const timestamp = formatTimeNow();
    const userMsg: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      text,
      timestamp,
      kind: 'text',
    };

    appendChatMessages([userMsg]);
    setInput('');
    setIsParsing(true);

    try {
      const outcome = await parseChatMessage(text, state.wallets, state.categories);
      const replyTime = formatTimeNow();

      if (outcome.type === 'expense') {
        const assistantMsg: ChatMessage = {
          id: createId('msg'),
          role: 'assistant',
          timestamp: replyTime,
          kind: 'confirmation',
          status: 'pending',
          draft: {
            title: outcome.note,
            amount: outcome.amount,
            type: 'expense',
            walletId: outcome.walletId,
            categoryId: outcome.categoryId,
            dateLabel: 'Hari ini',
          },
        };
        appendChatMessages([assistantMsg]);
        return;
      }

      if (outcome.type === 'income') {
        // Opsi A (Auto-Split): immediately split across active wallets & save with diversified: false
        const splitResult = await allocateIncomeAcrossWallets(outcome.amount, outcome.note);
        if (splitResult) {
          const splitMsg: ChatMessage = {
            id: createId('msg'),
            role: 'assistant',
            timestamp: replyTime,
            kind: 'diversification',
            transactionId: splitResult.transactionId,
            incomeSummary: {
              title: outcome.note,
              amount: outcome.amount,
              allocations: splitResult.allocations,
            },
          };
          appendChatMessages([splitMsg]);
          return;
        }
      }

      appendChatMessages([
        {
          id: createId('msg'),
          role: 'assistant',
          timestamp: replyTime,
          kind: 'text',
          text:
            outcome.type === 'unknown'
              ? outcome.message
              : 'Transaksi gagal diproses. Coba ketik ulang nominalnya.',
        },
      ]);
    } finally {
      setIsParsing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitPrompt(input);
  };

  const startEditing = (msg: ChatMessage) => {
    if (!msg.draft) return;
    setEditingMsgId(msg.id);
    setEditDraft({ ...msg.draft });
  };

  const saveEditedDraft = (msgId: string) => {
    if (!editDraft || editDraft.amount <= 0) return;
    void confirmChatDraft(msgId, editDraft);
    setEditingMsgId(null);
    setEditDraft(null);
  };

  const handleMarkDiversified = async (txId: string) => {
    setMarkingTxId(txId);
    try {
      await markTransactionDiversified(txId);
    } finally {
      setMarkingTxId(null);
    }
  };

  return (
    <>
      <div className="animate-page-enter flex flex-col max-w-2xl mx-auto w-full">
        {/* Header starts directly with H1 */}
        <header className="flex items-center justify-between gap-3 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-surface-container-high border border-white/10 flex items-center justify-center text-primary shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-[26px] leading-tight text-on-surface">
                Patrify AI Logger
              </h1>
              <p className="text-[13px] text-on-surface-variant">
                Ketik atau ucapkan pengeluaran dan pemasukan untuk dicatat otomatis
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={clearChat}
            aria-label="Bersihkan riwayat chat"
            className="patrify-press inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container-high border border-white/10 text-[13px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset chat
          </button>
        </header>

        {/* Clean Date Divider */}
        <div className="flex items-center gap-3 pb-4" aria-hidden="true">
          <span className="h-px flex-1 bg-white/10" />
          <span className="text-[13px] text-on-surface-variant">Hari ini</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        {/* Chat Stream with generous clearance for the viewport-fixed bottom dock */}
        <div className="flex-1 flex flex-col gap-4 pb-[210px] md:pb-[160px]">
          {state.chatMessages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex flex-col items-end gap-1">
                  <div className="max-w-[82%] rounded-[22px] rounded-tr-[6px] bg-surface-container-high border border-white/10 px-4 py-3 text-[14px] text-on-surface">
                    {msg.text}
                  </div>
                  <span className="text-[13px] text-on-surface-variant tabular-nums pr-1">
                    {msg.timestamp}
                  </span>
                </div>
              );
            }

            if (msg.kind === 'saved-notice') {
              const isSpeaking = speakingMsgId === msg.id;
              return (
                <div key={msg.id} className="flex flex-col items-start gap-1">
                  <div className="max-w-[88%] glass-surface rounded-[22px] rounded-tl-[6px] px-4 py-3.5 flex items-start gap-2.5 text-[14px] text-on-surface">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <p className="leading-relaxed tabular-nums flex-1">{msg.text}</p>
                    {speechSynthesisSupported && msg.text && (
                      <button
                        type="button"
                        onClick={() => toggleSpeakMessage(msg.id, msg.text ?? '')}
                        aria-label={isSpeaking ? 'Hentikan suara' : 'Bacakan pesan'}
                        className={`patrify-press w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                          isSpeaking
                            ? 'bg-primary-container text-primary'
                            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {isSpeaking ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                  <span className="text-[13px] text-on-surface-variant tabular-nums pl-1">
                    {msg.timestamp}
                  </span>
                </div>
              );
            }

            // Opsi A Auto-Split Income Diversification Card
            if (msg.kind === 'diversification' && msg.incomeSummary && msg.transactionId) {
              const liveTx = state.transactions.find((t) => t.id === msg.transactionId);
              const isDiversified = liveTx ? liveTx.diversified === true : false;
              const { title, amount, allocations } = msg.incomeSummary;
              const isSpeaking = speakingMsgId === msg.id;
              const spokenSummary = `Pemasukan ${title} sebesar ${formatRupiah(
                amount
              )} sudah dibagi ke ${allocations.length} dompet.`;

              return (
                <div key={msg.id} className="flex flex-col items-start gap-1">
                  <article className="w-full max-w-[94%] sm:max-w-[460px] glass-surface rounded-[24px] rounded-tl-[6px] p-4 sm:p-5 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-[16px] font-semibold text-on-surface truncate">
                          {title}
                        </h2>
                        <p className="text-[13px] text-on-surface-variant">
                          {isDiversified
                            ? 'Sudah dipindah ke rekening & Bibit'
                            : 'Auto-split tercatat, menunggu pemindahan dana'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <p className="font-display text-[22px] text-primary tabular-nums">
                          {formatRupiah(amount, { signed: true })}
                        </p>
                        {speechSynthesisSupported && (
                          <button
                            type="button"
                            onClick={() => toggleSpeakMessage(msg.id, spokenSummary)}
                            aria-label={isSpeaking ? 'Hentikan suara' : 'Bacakan rincian alokasi'}
                            className={`patrify-press w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${
                              isSpeaking
                                ? 'bg-primary-container text-primary'
                                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                            }`}
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Clean hairline split breakdown (zero nested card boxes) */}
                    <ul className="divide-y divide-white/10 border-t border-white/10">
                      {allocations.map((item) => (
                        <li
                          key={item.walletId}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: ACCENT_COLORS[item.color].hex }}
                            />
                            <span className="text-[14px] text-on-surface truncate">
                              {item.walletName}
                            </span>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <span className="text-[14px] font-semibold text-on-surface">
                              +{formatRupiah(item.amount)}
                            </span>
                            <span className="ml-2 text-[13px] text-on-surface-variant">
                              {item.percent}%
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-1 flex items-center justify-between gap-3">
                      {isDiversified ? (
                        <p className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary">
                          <Check className="w-4 h-4" />
                          Diversifikasi selesai
                        </p>
                      ) : (
                        <button
                          type="button"
                          disabled={markingTxId === msg.transactionId}
                          onClick={() => void handleMarkDiversified(msg.transactionId!)}
                          className="patrify-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          {markingTxId === msg.transactionId
                            ? 'Menyimpan...'
                            : 'Tandai sudah dipindah'}
                        </button>
                      )}
                    </div>
                  </article>
                  <span className="text-[13px] text-on-surface-variant tabular-nums pl-1">
                    {msg.timestamp}
                  </span>
                </div>
              );
            }

            if (msg.kind === 'confirmation' && msg.draft) {
              const draft = editingMsgId === msg.id && editDraft ? editDraft : msg.draft;
              const wallet = state.wallets.find((w) => w.id === draft.walletId);
              const category = state.categories.find((c) => c.id === draft.categoryId);
              const isEditing = editingMsgId === msg.id;
              const isPending = msg.status === 'pending';
              const isSpeaking = speakingMsgId === msg.id;
              const spokenSummary = `${draft.title}, nominal ${formatRupiah(draft.amount)}, ke akun ${
                wallet?.name ?? 'Operasional'
              }.`;

              return (
                <div key={msg.id} className="flex flex-col items-start gap-1">
                  <article className="w-full max-w-[92%] sm:max-w-[440px] glass-surface rounded-[24px] rounded-tl-[6px] p-4 sm:p-5 flex flex-col gap-4">
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-surface-container-high border border-white/10 flex items-center justify-center text-on-surface shrink-0">
                          <DynamicIcon name={category?.icon ?? 'wallet'} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-[16px] font-semibold text-on-surface truncate">
                            {draft.title}
                          </h2>
                          <p className="text-[13px] text-on-surface-variant">
                            {msg.status === 'saved'
                              ? 'Sudah disimpan'
                              : msg.status === 'cancelled'
                                ? 'Dibatalkan'
                                : 'Konfirmasi otomatis'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <p
                          className={`font-display text-[22px] tabular-nums ${
                            draft.type === 'income' ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          {formatRupiah(draft.type === 'income' ? draft.amount : -draft.amount, {
                            signed: true,
                          })}
                        </p>
                        {speechSynthesisSupported && (
                          <button
                            type="button"
                            onClick={() => toggleSpeakMessage(msg.id, spokenSummary)}
                            aria-label={isSpeaking ? 'Hentikan suara' : 'Bacakan konfirmasi'}
                            className={`patrify-press w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${
                              isSpeaking
                                ? 'bg-primary-container text-primary'
                                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                            }`}
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Editor or Clean Hairline Metadata */}
                    {isEditing && editDraft ? (
                      <div className="flex flex-col gap-3 pt-3 border-t border-white/10">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={editDraft.title}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, title: e.target.value })
                            }
                            aria-label="Judul transaksi"
                            className="rounded-[12px] bg-surface-container-low border border-white/10 px-3 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary/60"
                          />
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            step={1}
                            value={editDraft.amount}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                amount: Math.max(0, parseInt(e.target.value, 10) || 0),
                              })
                            }
                            aria-label="Nominal Rupiah"
                            className="rounded-[12px] bg-surface-container-low border border-white/10 px-3 py-2 text-[14px] text-on-surface tabular-nums focus:outline-none focus:border-primary/60"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <select
                            value={editDraft.walletId}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, walletId: e.target.value })
                            }
                            aria-label="Pilih dompet"
                            className="rounded-[12px] bg-surface-container-low border border-white/10 px-3 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary/60"
                          >
                            {state.wallets.map((w) => (
                              <option
                                key={w.id}
                                value={w.id}
                                className="bg-surface-container text-on-surface"
                              >
                                {w.name}
                              </option>
                            ))}
                          </select>

                          <select
                            value={editDraft.categoryId}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, categoryId: e.target.value })
                            }
                            aria-label="Pilih kategori"
                            className="rounded-[12px] bg-surface-container-low border border-white/10 px-3 py-2 text-[14px] text-on-surface focus:outline-none focus:border-primary/60"
                          >
                            {state.categories.map((c) => (
                              <option
                                key={c.id}
                                value={c.id}
                                className="bg-surface-container text-on-surface"
                              >
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => saveEditedDraft(msg.id)}
                            className="patrify-press px-4 py-2 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsgId(null);
                              setEditDraft(null);
                            }}
                            className="patrify-press px-4 py-2 rounded-full text-[14px] text-on-surface-variant hover:text-on-surface cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
                          <div>
                            <span className="block text-[13px] text-on-surface-variant">Dompet</span>
                            <span className="block text-[14px] font-semibold text-on-surface truncate">
                              {wallet?.name ?? 'Operasional'}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[13px] text-on-surface-variant">
                              Kategori & tanggal
                            </span>
                            <span className="block text-[14px] font-semibold text-on-surface truncate">
                              {category?.name ?? 'Umum'} · {draft.dateLabel}
                            </span>
                          </div>
                        </div>

                        {isPending && (
                          <div className="flex items-center gap-2.5 pt-1">
                            <button
                              type="button"
                              onClick={() => void confirmChatDraft(msg.id)}
                              className="patrify-press px-5 py-2 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditing(msg)}
                              className="patrify-press px-4 py-2 rounded-full bg-surface-container-high border border-white/10 text-[14px] font-medium text-on-surface hover:bg-surface-container-highest cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => cancelChatDraft(msg.id)}
                              className="patrify-press ml-auto px-3 py-2 rounded-full text-[13px] text-on-surface-variant hover:text-error cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </article>
                  <span className="text-[13px] text-on-surface-variant tabular-nums pl-1">
                    {msg.timestamp}
                  </span>
                </div>
              );
            }

            const isSpeaking = speakingMsgId === msg.id;
            return (
              <div key={msg.id} className="flex flex-col items-start gap-1">
                <div className="max-w-[85%] glass-surface rounded-[22px] rounded-tl-[6px] px-4 py-3 flex items-start gap-2.5 text-[14px] text-on-surface leading-relaxed">
                  <p className="flex-1">{msg.text}</p>
                  {speechSynthesisSupported && msg.text && (
                    <button
                      type="button"
                      onClick={() => toggleSpeakMessage(msg.id, msg.text ?? '')}
                      aria-label={isSpeaking ? 'Hentikan suara' : 'Bacakan pesan'}
                      className={`patrify-press w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                        isSpeaking
                          ? 'bg-primary-container text-primary'
                          : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
                <span className="text-[13px] text-on-surface-variant tabular-nums pl-1">
                  {msg.timestamp}
                </span>
              </div>
            );
          })}

          {isParsing && (
            <div className="flex items-start">
              <div className="glass-surface rounded-[22px] rounded-tl-[6px] px-4 py-3 inline-flex items-center gap-2.5 text-[14px] text-on-surface-variant">
                <Loader2 className="w-4 h-4 text-primary animate-spin" aria-hidden="true" />
                <span>Menganalisis transaksi...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* True Viewport-Fixed Bottom Chat Dock (stays pinned while scrolling up/down, no black slab) */}
      <div className="fixed left-0 right-0 bottom-[calc(80px+env(safe-area-inset-bottom))] md:bottom-5 z-30 pointer-events-none">
        <div className="max-w-2xl mx-auto px-5 flex flex-col gap-2 pointer-events-auto">
          {/* Voice status feedback (when dictating or showing browser hint) */}
          {voiceNotice && (
            <p
              role="status"
              className={`self-start px-3.5 py-1.5 rounded-full bg-surface-container/90 backdrop-blur-xl border border-white/10 text-[13px] ${
                isListening ? 'text-primary font-medium' : 'text-on-surface-variant'
              }`}
            >
              {voiceNotice}
            </p>
          )}

          {/* Quick Prompt Suggestions */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {QUICK_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={isParsing}
                onClick={() => void submitPrompt(sample)}
                className="patrify-press px-3 py-1.5 rounded-full bg-surface-container/85 backdrop-blur-xl border border-white/10 text-[13px] text-on-surface-variant hover:text-on-surface hover:border-primary/40 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Composer Input Bar with Native Browser/Google Voice Button */}
          <form
            onSubmit={handleSubmit}
            className={`glass-nav rounded-full p-1.5 flex items-center gap-2 shadow-2xl patrify-transition ${
              isListening ? 'border-primary/60' : ''
            }`}
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={isListening ? 'Hentikan dikte suara' : 'Dikte suara bawaan browser'}
              title={isListening ? 'Hentikan dikte suara' : 'Ketik dengan suara (Google/Browser)'}
              className={`patrify-press w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                isListening
                  ? 'bg-primary-container border border-primary/50 text-primary'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest/80'
              }`}
            >
              {isListening ? (
                <Square className="w-4 h-4 fill-current" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isParsing}
              placeholder={
                isListening
                  ? 'Mendengarkan suara...'
                  : 'Ketik atau ucapkan pengeluaran... (mis: kopi 15rb)'
              }
              aria-label="Ketik pengeluaran atau pemasukan"
              className="flex-1 bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none min-w-0 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={!input.trim() || isParsing}
              aria-label="Kirim catatan"
              className="patrify-press w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
            >
              {isParsing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowUp className="w-5 h-5" />
              )}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
