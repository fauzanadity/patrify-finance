import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CategoriesModal } from './components/CategoriesModal';
import { NavigationShell } from './components/NavigationShell';
import { PatrifyLogo } from './components/PatrifyLogo';
import { SettingsModal } from './components/SettingsModal';
import { TransactionModal } from './components/TransactionModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { AccountsBuffer } from './screens/AccountsBuffer';
import { AIChatLogger } from './screens/AIChatLogger';
import { BillPlanner } from './screens/BillPlanner';
import { HomeDashboard } from './screens/HomeDashboard';
import { LoginScreen } from './screens/LoginScreen';
import { TabId } from './types/finance';

function PatrifyAppShell() {
  const { loadingData, syncError } = useFinance();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);

  const handleNavigate = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <NavigationShell
      activeTab={activeTab}
      onSelectTab={handleNavigate}
      onOpenCategories={() => setCategoriesOpen(true)}
      onOpenSettings={() => setSettingsOpen(true)}
    >
      {syncError && (
        <div
          role="alert"
          className="mb-5 rounded-[18px] bg-error/10 border border-error/30 px-4 py-3 text-[13px] text-error"
        >
          {syncError}
        </div>
      )}

      {loadingData ? (
        <div className="min-h-[60dvh] flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-6 h-6 text-primary animate-spin" aria-hidden="true" />
          <p className="text-[14px] text-on-surface-variant">
            Menyinkronkan data keuangan dari Firestore...
          </p>
        </div>
      ) : (
        <div key={activeTab}>
          {activeTab === 'home' && (
            <HomeDashboard
              onNavigate={handleNavigate}
              onOpenAddTransaction={() => setTxModalOpen(true)}
            />
          )}
          {activeTab === 'accounts' && <AccountsBuffer />}
          {activeTab === 'ai' && <AIChatLogger />}
          {activeTab === 'bills' && <BillPlanner />}
        </div>
      )}

      <CategoriesModal
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
      />
    </NavigationShell>
  );
}

function AuthGate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="patrify-bg min-h-dvh w-full flex flex-col items-center justify-center gap-4 px-5">
        <PatrifyLogo className="w-12 h-12" />
        <p className="text-[14px] text-on-surface-variant">Memeriksa sesi akun...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <FinanceProvider>
      <PatrifyAppShell />
    </FinanceProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
