export type TabId = 'home' | 'accounts' | 'ai' | 'bills';

export type AccentColorKey =
  | 'lime'
  | 'blue'
  | 'orange'
  | 'emerald'
  | 'violet'
  | 'rose';

export type IconKey =
  | 'wallet'
  | 'credit-card'
  | 'shield'
  | 'laptop'
  | 'smartphone'
  | 'car'
  | 'piggy-bank'
  | 'coffee'
  | 'sparkles'
  | 'briefcase'
  | 'gift'
  | 'heart'
  | 'graduation-cap'
  | 'shopping-bag'
  | 'wifi'
  | 'home';

export type BillCycle =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'bimonthly'
  | 'quarterly';

export type BillStatus = 'Reserved' | 'Paid';

export interface WalletItem {
  id: string;
  name: string;
  description: string;
  icon: IconKey;
  color: AccentColorKey;
  balance: number;
  allocationPercent: number;
  isActiveBalance: boolean;
  wishlistTarget: number | null;
}

export interface CategoryItem {
  id: string;
  name: string;
  icon: IconKey;
  color: AccentColorKey;
  monthlyBudget: number | null;
  keywords: string[];
}

export interface BillItem {
  id: string;
  name: string;
  amount: number;
  cycle: BillCycle;
  dueLabel: string;
  walletId: string;
  categoryId: string;
  status: BillStatus;
  icon: IconKey;
}

export interface IncomeSplitEntry {
  walletId: string;
  walletName: string;
  color: AccentColorKey;
  percent: number;
  amount: number;
}

export interface TransactionItem {
  id: string;
  title: string;
  amount: number;
  type: 'expense' | 'income';
  walletId: string;
  categoryId: string;
  dateISO: string;
  note?: string;
  diversified?: boolean;
  allocations?: IncomeSplitEntry[];
}

export interface ParsedTransactionDraft {
  title: string;
  amount: number;
  type: 'expense' | 'income';
  walletId: string;
  categoryId: string;
  dateLabel: string;
  autoAllocateIncome?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  timestamp: string;
  kind: 'text' | 'confirmation' | 'saved-notice' | 'diversification';
  status?: 'pending' | 'saved' | 'cancelled';
  draft?: ParsedTransactionDraft;
  transactionId?: string;
  incomeSummary?: {
    title: string;
    amount: number;
    allocations: IncomeSplitEntry[];
  };
}

export interface UserPreferences {
  userName: string;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string;
  reminderCheckExpenses: boolean;
  reminderCheckDiversification: boolean;
  initialized?: boolean;
  updatedAt?: string;
}

export interface FinanceState {
  userName: string;
  preferences: UserPreferences;
  wallets: WalletItem[];
  categories: CategoryItem[];
  bills: BillItem[];
  transactions: TransactionItem[];
  chatMessages: ChatMessage[];
}
