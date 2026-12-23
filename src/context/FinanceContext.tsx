import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_PREFERENCES, INITIAL_FINANCE_STATE } from '../data/seed';
import { db } from '../lib/firebase';
import {
  BillItem,
  CategoryItem,
  ChatMessage,
  FinanceState,
  IncomeSplitEntry,
  ParsedTransactionDraft,
  TransactionItem,
  UserPreferences,
  WalletItem,
} from '../types/finance';
import { createId, formatRupiah, formatTimeNow } from '../utils/format';
import { sendLocalNotification } from '../utils/notifications';
import { useAuth } from './AuthContext';

export interface AutoSplitResult {
  transactionId: string;
  allocations: IncomeSplitEntry[];
}

interface FinanceContextValue {
  state: FinanceState;
  loadingData: boolean;
  syncError: string | null;
  activeBalance: number;
  totalVault: number;
  totalIncome: number;
  totalExpenses: number;
  totalAllocationPercent: number;
  pendingDiversifications: TransactionItem[];
  // Wallets CRUD
  addWallet: (wallet: Omit<WalletItem, 'id'>) => Promise<void>;
  updateWallet: (id: string, patch: Partial<Omit<WalletItem, 'id'>>) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  allocateIncomeAcrossWallets: (
    amount: number,
    title: string,
    categoryId?: string
  ) => Promise<AutoSplitResult | null>;
  // Categories CRUD
  addCategory: (cat: Omit<CategoryItem, 'id'>) => Promise<void>;
  updateCategory: (id: string, patch: Partial<Omit<CategoryItem, 'id'>>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  // Bills CRUD
  addBill: (bill: Omit<BillItem, 'id'>) => Promise<void>;
  updateBill: (id: string, patch: Partial<Omit<BillItem, 'id'>>) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;
  toggleBillStatus: (id: string) => Promise<void>;
  // Transactions CRUD
  addTransaction: (tx: Omit<TransactionItem, 'id'>, autoAllocate?: boolean) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  markTransactionDiversified: (id: string) => Promise<void>;
  // Preferences / Daily Reminder
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  // Chat
  appendChatMessages: (messages: ChatMessage[]) => void;
  confirmChatDraft: (messageId: string, overrideDraft?: ParsedTransactionDraft) => Promise<void>;
  cancelChatDraft: (messageId: string) => void;
  clearChat: () => void;
  // Utility
  resetDemoData: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) result[k] = v;
  }
  return result;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [bills, setBills] = useState<BillItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(
    INITIAL_FINANCE_STATE.chatMessages
  );

  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Seed Firestore on first login if user collections are empty, then attach real-time listeners
  useEffect(() => {
    if (!uid || !db) {
      setLoadingData(false);
      return;
    }

    const firestore = db;
    let active = true;
    const unsubscribers: Array<() => void> = [];

    const seedIfFirstLogin = async () => {
      try {
        const prefRef = doc(firestore, 'users', uid, 'settings', 'preferences');
        const walletsCol = collection(firestore, 'users', uid, 'wallets');
        const [prefSnap, walletCheck] = await Promise.all([
          getDoc(prefRef),
          getDocs(query(walletsCol, limit(1))),
        ]);

        if (!prefSnap.exists() && walletCheck.empty) {
          const batch = writeBatch(firestore);
          const firstName =
            user?.displayName?.trim().split(/\s+/)[0] || DEFAULT_PREFERENCES.userName;

          for (const w of INITIAL_FINANCE_STATE.wallets) {
            batch.set(doc(firestore, 'users', uid, 'wallets', w.id), stripUndefined({ ...w }));
          }
          for (const c of INITIAL_FINANCE_STATE.categories) {
            batch.set(doc(firestore, 'users', uid, 'categories', c.id), stripUndefined({ ...c }));
          }
          for (const b of INITIAL_FINANCE_STATE.bills) {
            batch.set(doc(firestore, 'users', uid, 'bills', b.id), stripUndefined({ ...b }));
          }
          for (const t of INITIAL_FINANCE_STATE.transactions) {
            batch.set(
              doc(firestore, 'users', uid, 'transactions', t.id),
              stripUndefined({ ...t })
            );
          }

          const initialPrefs: UserPreferences = {
            ...DEFAULT_PREFERENCES,
            userName: firstName,
            initialized: true,
            updatedAt: new Date().toISOString(),
          };
          batch.set(prefRef, stripUndefined({ ...initialPrefs }));

          await batch.commit();
        }
      } catch (err) {
        if (active) {
          setSyncError(
            err instanceof Error
              ? `Gagal inisialisasi Firestore: ${err.message}`
              : 'Gagal menyinkronkan data awal ke Firestore.'
          );
        }
      }
    };

    const startSync = async () => {
      setLoadingData(true);
      setSyncError(null);

      await seedIfFirstLogin();
      if (!active) return;

      const loadedFlags = {
        wallets: false,
        categories: false,
        bills: false,
        transactions: false,
        preferences: false,
      };

      const checkReady = (key: keyof typeof loadedFlags) => {
        loadedFlags[key] = true;
        if (
          loadedFlags.wallets &&
          loadedFlags.categories &&
          loadedFlags.bills &&
          loadedFlags.transactions &&
          loadedFlags.preferences
        ) {
          setLoadingData(false);
        }
      };

      const onSnapError = (err: Error) => {
        setSyncError(`Sinkronisasi Firestore terganggu: ${err.message}`);
        setLoadingData(false);
      };

      unsubscribers.push(
        onSnapshot(
          collection(firestore, 'users', uid, 'wallets'),
          (snap) => {
            const list = snap.docs.map((d) => ({
              ...(d.data() as Omit<WalletItem, 'id'>),
              id: d.id,
            }));
            setWallets(list);
            checkReady('wallets');
          },
          onSnapError
        )
      );

      unsubscribers.push(
        onSnapshot(
          collection(firestore, 'users', uid, 'categories'),
          (snap) => {
            const list = snap.docs.map((d) => ({
              ...(d.data() as Omit<CategoryItem, 'id'>),
              id: d.id,
            }));
            setCategories(list);
            checkReady('categories');
          },
          onSnapError
        )
      );

      unsubscribers.push(
        onSnapshot(
          collection(firestore, 'users', uid, 'bills'),
          (snap) => {
            const list = snap.docs.map((d) => ({
              ...(d.data() as Omit<BillItem, 'id'>),
              id: d.id,
            }));
            setBills(list);
            checkReady('bills');
          },
          onSnapError
        )
      );

      unsubscribers.push(
        onSnapshot(
          query(
            collection(firestore, 'users', uid, 'transactions'),
            orderBy('dateISO', 'desc')
          ),
          (snap) => {
            const list = snap.docs.map((d) => ({
              ...(d.data() as Omit<TransactionItem, 'id'>),
              id: d.id,
            }));
            setTransactions(list);
            checkReady('transactions');
          },
          onSnapError
        )
      );

      unsubscribers.push(
        onSnapshot(
          doc(firestore, 'users', uid, 'settings', 'preferences'),
          (snap) => {
            if (snap.exists()) {
              setPreferences({
                ...DEFAULT_PREFERENCES,
                ...(snap.data() as Partial<UserPreferences>),
              });
            } else {
              const firstName =
                user?.displayName?.trim().split(/\s+/)[0] || DEFAULT_PREFERENCES.userName;
              setPreferences({ ...DEFAULT_PREFERENCES, userName: firstName });
            }
            checkReady('preferences');
          },
          onSnapError
        )
      );
    };

    void startSync();

    return () => {
      active = false;
      unsubscribers.forEach((u) => u());
    };
  }, [uid, user?.displayName]);

  const pendingDiversifications = useMemo(
    () => transactions.filter((t) => t.type === 'income' && t.diversified === false),
    [transactions]
  );

  // Daily reminder clock check (iOS PWA & desktop Notification API)
  useEffect(() => {
    if (!preferences.dailyReminderEnabled || !preferences.dailyReminderTime) return;

    const checkReminder = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      if (currentHHMM !== preferences.dailyReminderTime) return;

      const todayKey = `patrify_reminder_sent_${now.toISOString().slice(0, 10)}_${preferences.dailyReminderTime}`;
      if (sessionStorage.getItem(todayKey)) return;
      sessionStorage.setItem(todayKey, '1');

      const pendingCount = pendingDiversifications.length;
      const pendingSum = pendingDiversifications.reduce((sum, t) => sum + t.amount, 0);

      const parts: string[] = [];
      if (preferences.reminderCheckExpenses) {
        parts.push('cek catatan pengeluaran harianmu');
      }
      if (preferences.reminderCheckDiversification && pendingCount > 0) {
        parts.push(
          `ada ${pendingCount} pemasukan (${formatRupiah(pendingSum)}) yang belum ditandai dipindah ke rekening/Bibit`
        );
      }

      if (parts.length === 0) return;

      const body =
        parts.length === 1
          ? `Waktunya ${parts[0]}.`
          : `Waktunya ${parts[0]}, dan ${parts[1]}.`;

      void sendLocalNotification('Pengingat Harian Patrify Finance', body);
    };

    checkReminder();
    const timer = window.setInterval(checkReminder, 30_000);
    return () => window.clearInterval(timer);
  }, [
    preferences.dailyReminderEnabled,
    preferences.dailyReminderTime,
    preferences.reminderCheckExpenses,
    preferences.reminderCheckDiversification,
    pendingDiversifications,
  ]);

  const state: FinanceState = useMemo(
    () => ({
      userName: preferences.userName || user?.displayName?.split(/\s+/)[0] || 'Fauzan',
      preferences,
      wallets,
      categories,
      bills,
      transactions,
      chatMessages,
    }),
    [preferences, user?.displayName, wallets, categories, bills, transactions, chatMessages]
  );

  const activeBalance = useMemo(
    () => wallets.filter((w) => w.isActiveBalance).reduce((sum, w) => sum + w.balance, 0),
    [wallets]
  );

  const totalVault = useMemo(
    () => wallets.reduce((sum, w) => sum + w.balance, 0),
    [wallets]
  );

  const totalIncome = useMemo(
    () => transactions.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const totalExpenses = useMemo(
    () => transactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const totalAllocationPercent = useMemo(
    () => wallets.reduce((sum, w) => sum + Math.max(0, w.allocationPercent), 0),
    [wallets]
  );

  // Wallets CRUD
  const addWallet = async (wallet: Omit<WalletItem, 'id'>) => {
    if (!uid || !db) return;
    const id = createId('w');
    await setDoc(doc(db, 'users', uid, 'wallets', id), stripUndefined({ ...wallet, id }));
  };

  const updateWallet = async (id: string, patch: Partial<Omit<WalletItem, 'id'>>) => {
    if (!uid || !db) return;
    await updateDoc(doc(db, 'users', uid, 'wallets', id), stripUndefined(patch));
  };

  const deleteWallet = async (id: string) => {
    if (!uid || !db || wallets.length <= 1) return;
    const remaining = wallets.filter((w) => w.id !== id);
    const fallbackId = remaining[0].id;
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'wallets', id));
    for (const b of bills) {
      if (b.walletId === id) {
        batch.update(doc(db, 'users', uid, 'bills', b.id), { walletId: fallbackId });
      }
    }
    await batch.commit();
  };

  const allocateIncomeAcrossWallets = async (
    amount: number,
    title: string,
    categoryId?: string
  ): Promise<AutoSplitResult | null> => {
    if (!uid || !db || amount <= 0 || wallets.length === 0) return null;
    const firestore = db;
    const activeSplitWallets = wallets.filter((w) => w.allocationPercent > 0);
    const targetWallets = activeSplitWallets.length > 0 ? activeSplitWallets : [wallets[0]];
    const totalPct = targetWallets.reduce((sum, w) => sum + Math.max(0, w.allocationPercent), 0);

    const allocations: IncomeSplitEntry[] = [];
    let distributed = 0;

    targetWallets.forEach((w, idx) => {
      const isLast = idx === targetWallets.length - 1;
      const pct = totalPct > 0 ? w.allocationPercent : 100;
      const share = isLast
        ? Math.max(0, amount - distributed)
        : Math.round((amount * Math.max(0, pct)) / (totalPct || 100));
      distributed += share;

      allocations.push({
        walletId: w.id,
        walletName: w.name,
        color: w.color,
        percent: totalPct > 0 ? Math.round((pct / totalPct) * 100) : 100,
        amount: share,
      });
    });

    const batch = writeBatch(firestore);
    for (const entry of allocations) {
      const wallet = wallets.find((w) => w.id === entry.walletId);
      if (wallet && entry.amount > 0) {
        batch.update(doc(firestore, 'users', uid, 'wallets', wallet.id), {
          balance: wallet.balance + entry.amount,
        });
      }
    }

    const txId = createId('tx');
    const tx: TransactionItem = {
      id: txId,
      title: title.trim() || 'Pemasukan teralokasi',
      amount,
      type: 'income',
      walletId: targetWallets[0].id,
      categoryId: categoryId || categories[0]?.id || '',
      dateISO: new Date().toISOString(),
      note: `Dialokasikan otomatis ke ${allocations.length} dompet`,
      diversified: false,
      allocations,
    };

    batch.set(doc(firestore, 'users', uid, 'transactions', txId), stripUndefined({ ...tx }));
    await batch.commit();

    return { transactionId: txId, allocations };
  };

  // Categories CRUD
  const addCategory = async (cat: Omit<CategoryItem, 'id'>) => {
    if (!uid || !db) return;
    const id = createId('cat');
    await setDoc(doc(db, 'users', uid, 'categories', id), stripUndefined({ ...cat, id }));
  };

  const updateCategory = async (id: string, patch: Partial<Omit<CategoryItem, 'id'>>) => {
    if (!uid || !db) return;
    await updateDoc(doc(db, 'users', uid, 'categories', id), stripUndefined(patch));
  };

  const deleteCategory = async (id: string) => {
    if (!uid || !db || categories.length <= 1) return;
    const remaining = categories.filter((c) => c.id !== id);
    const fallbackId = remaining[0].id;
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'categories', id));
    for (const b of bills) {
      if (b.categoryId === id) {
        batch.update(doc(db, 'users', uid, 'bills', b.id), { categoryId: fallbackId });
      }
    }
    await batch.commit();
  };

  // Bills CRUD
  const addBill = async (bill: Omit<BillItem, 'id'>) => {
    if (!uid || !db) return;
    const id = createId('bill');
    await setDoc(doc(db, 'users', uid, 'bills', id), stripUndefined({ ...bill, id }));
  };

  const updateBill = async (id: string, patch: Partial<Omit<BillItem, 'id'>>) => {
    if (!uid || !db) return;
    await updateDoc(doc(db, 'users', uid, 'bills', id), stripUndefined(patch));
  };

  const deleteBill = async (id: string) => {
    if (!uid || !db) return;
    await deleteDoc(doc(db, 'users', uid, 'bills', id));
  };

  const toggleBillStatus = async (id: string) => {
    if (!uid || !db) return;
    const target = bills.find((b) => b.id === id);
    if (!target) return;
    const nextStatus = target.status === 'Paid' ? 'Reserved' : 'Paid';
    await updateDoc(doc(db, 'users', uid, 'bills', id), { status: nextStatus });
  };

  // Transactions CRUD
  const addTransaction = async (tx: Omit<TransactionItem, 'id'>, autoAllocate = false) => {
    if (!uid || !db) return;
    if (tx.type === 'income' && autoAllocate) {
      await allocateIncomeAcrossWallets(tx.amount, tx.title, tx.categoryId);
      return;
    }

    const wallet = wallets.find((w) => w.id === tx.walletId);
    const batch = writeBatch(db);
    if (wallet) {
      const delta = tx.type === 'income' ? tx.amount : -tx.amount;
      batch.update(doc(db, 'users', uid, 'wallets', wallet.id), {
        balance: Math.max(0, wallet.balance + delta),
      });
    }

    const txId = createId('tx');
    batch.set(
      doc(db, 'users', uid, 'transactions', txId),
      stripUndefined({ ...tx, id: txId })
    );
    await batch.commit();
  };

  const deleteTransaction = async (id: string) => {
    if (!uid || !db) return;
    const firestore = db;
    const target = transactions.find((t) => t.id === id);
    if (!target) return;

    const batch = writeBatch(firestore);
    if (target.type === 'income' && target.allocations && target.allocations.length > 0) {
      for (const entry of target.allocations) {
        const wallet = wallets.find((w) => w.id === entry.walletId);
        if (wallet) {
          batch.update(doc(firestore, 'users', uid, 'wallets', wallet.id), {
            balance: Math.max(0, wallet.balance - entry.amount),
          });
        }
      }
    } else {
      const wallet = wallets.find((w) => w.id === target.walletId);
      if (wallet) {
        const reverseDelta = target.type === 'income' ? -target.amount : target.amount;
        batch.update(doc(firestore, 'users', uid, 'wallets', wallet.id), {
          balance: Math.max(0, wallet.balance + reverseDelta),
        });
      }
    }
    batch.delete(doc(firestore, 'users', uid, 'transactions', id));
    await batch.commit();
  };

  const markTransactionDiversified = async (id: string) => {
    if (!uid || !db) return;
    await updateDoc(doc(db, 'users', uid, 'transactions', id), {
      diversified: true,
    });
  };

  // User Preferences / Daily Reminder
  const updatePreferences = async (patch: Partial<UserPreferences>) => {
    if (!uid || !db) return;
    const next: UserPreferences = {
      ...preferences,
      ...patch,
      initialized: true,
      updatedAt: new Date().toISOString(),
    };
    setPreferences(next);
    await setDoc(
      doc(db, 'users', uid, 'settings', 'preferences'),
      stripUndefined({ ...next }),
      { merge: true }
    );
  };

  // Chat
  const appendChatMessages = (messages: ChatMessage[]) => {
    setChatMessages((prev) => [...prev, ...messages]);
  };

  const confirmChatDraft = async (
    messageId: string,
    overrideDraft?: ParsedTransactionDraft
  ) => {
    if (!uid || !db || wallets.length === 0) return;
    const targetMsg = chatMessages.find((m) => m.id === messageId);
    const draft = overrideDraft ?? targetMsg?.draft;
    if (!draft || targetMsg?.status === 'saved') return;

    const wallet = wallets.find((w) => w.id === draft.walletId) ?? wallets[0];

    await addTransaction({
      title: draft.title,
      amount: draft.amount,
      type: draft.type,
      walletId: wallet.id,
      categoryId: draft.categoryId || categories[0]?.id || '',
      dateISO: new Date().toISOString(),
      note: 'Dicatat lewat AI Logger',
    });

    const signed = formatRupiah(draft.type === 'income' ? draft.amount : -draft.amount, {
      signed: true,
    });
    const noticeText = `Tersimpan ${signed} ke ${wallet.name}.`;

    setChatMessages((prev) => [
      ...prev.map((m) => (m.id === messageId ? { ...m, status: 'saved' as const, draft } : m)),
      {
        id: createId('msg'),
        role: 'assistant',
        kind: 'saved-notice',
        text: noticeText,
        timestamp: formatTimeNow(),
      },
    ]);
  };

  const cancelChatDraft = (messageId: string) => {
    setChatMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, status: 'cancelled' } : m))
    );
  };

  const clearChat = () => {
    setChatMessages([
      {
        id: createId('msg'),
        role: 'assistant',
        kind: 'text',
        text: 'Riwayat chat dibersihkan. Ketik transaksi seperti "kopi 15rb" atau "freelance masuk 500rb" untuk mulai mencatat.',
        timestamp: formatTimeNow(),
      },
    ]);
  };

  const resetDemoData = async () => {
    if (!uid || !db) return;
    const batch = writeBatch(db);

    for (const w of wallets) batch.delete(doc(db, 'users', uid, 'wallets', w.id));
    for (const c of categories) batch.delete(doc(db, 'users', uid, 'categories', c.id));
    for (const b of bills) batch.delete(doc(db, 'users', uid, 'bills', b.id));
    for (const t of transactions) batch.delete(doc(db, 'users', uid, 'transactions', t.id));

    for (const w of INITIAL_FINANCE_STATE.wallets) {
      batch.set(doc(db, 'users', uid, 'wallets', w.id), stripUndefined({ ...w }));
    }
    for (const c of INITIAL_FINANCE_STATE.categories) {
      batch.set(doc(db, 'users', uid, 'categories', c.id), stripUndefined({ ...c }));
    }
    for (const b of INITIAL_FINANCE_STATE.bills) {
      batch.set(doc(db, 'users', uid, 'bills', b.id), stripUndefined({ ...b }));
    }
    for (const t of INITIAL_FINANCE_STATE.transactions) {
      batch.set(doc(db, 'users', uid, 'transactions', t.id), stripUndefined({ ...t }));
    }

    await batch.commit();
    setChatMessages(INITIAL_FINANCE_STATE.chatMessages);
  };

  return (
    <FinanceContext.Provider
      value={{
        state,
        loadingData,
        syncError,
        activeBalance,
        totalVault,
        totalIncome,
        totalExpenses,
        totalAllocationPercent,
        pendingDiversifications,
        addWallet,
        updateWallet,
        deleteWallet,
        allocateIncomeAcrossWallets,
        addCategory,
        updateCategory,
        deleteCategory,
        addBill,
        updateBill,
        deleteBill,
        toggleBillStatus,
        addTransaction,
        deleteTransaction,
        markTransactionDiversified,
        updatePreferences,
        appendChatMessages,
        confirmChatDraft,
        cancelChatDraft,
        clearChat,
        resetDemoData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
