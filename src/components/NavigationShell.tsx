import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Download,
  Home,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { TabId } from '../types/finance';
import { PatrifyLogo } from './PatrifyLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface NavigationShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenCategories: () => void;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: TabId; label: string; Icon: typeof Home; highlight?: boolean }[] = [
  { id: 'home', label: 'Beranda', Icon: Home },
  { id: 'accounts', label: 'Dompet', Icon: Wallet },
  { id: 'ai', label: 'AI Logger', Icon: Sparkles, highlight: true },
  { id: 'bills', label: 'Bill Planner', Icon: CalendarDays },
];

export function NavigationShell({
  activeTab,
  onSelectTab,
  onOpenCategories,
  onOpenSettings,
  children,
}: NavigationShellProps) {
  const [scrolled, setScrolled] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallEvent(null);
    }
  };

  const isChatView = activeTab === 'ai';

  return (
    <div className="patrify-bg min-h-dvh w-full flex flex-col">
      {/* Desktop Single-Line Header & Mobile Compact Top Bar */}
      <header
        className={`sticky top-0 z-30 safe-top patrify-transition ${
          scrolled
            ? 'bg-[#08150f]/75 backdrop-blur-xl border-b border-white/10'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          {/* Bespoke Patrify Finance Logo + Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <PatrifyLogo className="w-9 h-9 shrink-0" />
            <span className="font-display text-[22px] leading-none tracking-[-0.02em] text-on-surface">
              Patrify Finance
            </span>
          </button>

          {/* Desktop Single-Line Navigation Links */}
          <nav aria-label="Navigasi utama desktop" className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map(({ id, label, Icon, highlight }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`patrify-press inline-flex items-center gap-2 px-4 py-2 rounded-full text-[14px] font-medium cursor-pointer ${
                    active
                      ? 'bg-surface-container-highest text-primary font-semibold'
                      : highlight
                        ? 'text-primary/90 hover:text-primary hover:bg-surface-container-high/70'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Optional PWA Install, Categories CRUD & Settings */}
          <div className="flex items-center gap-2 shrink-0">
            {installEvent && (
              <button
                type="button"
                onClick={handleInstall}
                aria-label="Pasang aplikasi Patrify Finance"
                className="patrify-press inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-primary-container border border-primary/35 text-[13px] font-semibold text-primary cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Pasang</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCategories}
              aria-label="Kelola kategori pengeluaran"
              className="patrify-press inline-flex items-center gap-2 h-10 px-3 sm:px-3.5 rounded-full bg-surface-container-high/80 border border-white/10 text-[13px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Kategori</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Pengaturan pengingat harian dan akun Google"
              className="patrify-press w-10 h-10 rounded-full bg-surface-container-high/80 border border-white/10 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest flex items-center justify-center cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        className={`flex-1 w-full max-w-5xl mx-auto px-5 pt-4 md:pt-6 ${
          isChatView ? 'pb-0' : 'pb-32 md:pb-12'
        }`}
      >
        {children}
      </main>

      {/* Mobile Floating Glass Pill Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama"
        className="md:hidden fixed safe-bottom-nav left-1/2 -translate-x-1/2 w-[calc(100%-40px)] max-w-[356px] z-40 rounded-full glass-nav px-3 py-2 shadow-2xl"
      >
        <ul className="grid grid-cols-4 items-center gap-1">
          {NAV_ITEMS.map(({ id, label, Icon, highlight }) => {
            const active = activeTab === id;
            if (highlight) {
              return (
                <li key={id} className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => onSelectTab(id)}
                    aria-current={active ? 'page' : undefined}
                    aria-label={label}
                    className={`patrify-press inline-flex items-center justify-center w-14 h-11 rounded-full bg-primary text-on-primary shadow-lg cursor-pointer ${
                      active ? 'ring-2 ring-white/40' : ''
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                </li>
              );
            }
            return (
              <li key={id} className="flex justify-center">
                <button
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  className={`patrify-press inline-flex items-center justify-center w-12 h-11 rounded-full cursor-pointer ${
                    active
                      ? 'bg-surface-container-highest text-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
