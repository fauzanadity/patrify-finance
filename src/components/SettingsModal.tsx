import { useState } from 'react';
import { Bell, Check, LogOut, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah } from '../utils/format';
import { isIosDevice, isStandalonePwa, sendLocalNotification } from '../utils/notifications';
import { ModalSheet } from './ModalSheet';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { user, logout } = useAuth();
  const { state, pendingDiversifications, updatePreferences, resetDemoData } = useFinance();
  const prefs = state.preferences;

  const [savedFeedback, setSavedFeedback] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [testNotifStatus, setTestNotifStatus] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const iosNeedsHomeScreen = isIosDevice() && !isStandalonePwa();

  const handlePrefChange = async (patch: Partial<typeof prefs>) => {
    await updatePreferences(patch);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  };

  const handleTestNotification = async () => {
    setTestNotifStatus(null);
    const body =
      pendingDiversifications.length > 0
        ? `Ada ${pendingDiversifications.length} pemasukan (${formatRupiah(
            pendingDiversifications.reduce((s, t) => s + t.amount, 0)
          )}) yang belum ditandai dipindah.`
        : 'Pengingat harian Patrify Finance aktif. Waktunya cek pengeluaran hari ini.';

    const sent = await sendLocalNotification(
      'Pengingat Harian Patrify Finance',
      body,
      'patrify-test-notif'
    );
    setTestNotifStatus(
      sent
        ? 'Notifikasi uji terkirim.'
        : 'Notifikasi belum diizinkan atau belum didukung di browser ini.'
    );
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onClose();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={() => {
        setConfirmReset(false);
        setTestNotifStatus(null);
        onClose();
      }}
      title="Pengaturan"
      subtitle="Atur pengingat harian iOS/Android/Windows dan kelola akun Google kamu."
    >
      <div className="flex flex-col gap-6">
        {/* Section 1: Daily Reminder */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[16px] font-semibold text-on-surface">
              Pengingat harian
            </h3>
            {savedFeedback && (
              <span className="inline-flex items-center gap-1 text-[13px] text-primary font-medium">
                <Check className="w-3.5 h-3.5" />
                Tersimpan
              </span>
            )}
          </div>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="block text-[14px] font-medium text-on-surface">
                Aktifkan pengingat harian
              </span>
              <span className="block text-[13px] text-on-surface-variant">
                Pengingat rutin untuk meninjau arus kas sebelum hari berakhir
              </span>
            </div>
            <input
              type="checkbox"
              checked={prefs.dailyReminderEnabled}
              onChange={(e) =>
                void handlePrefChange({ dailyReminderEnabled: e.target.checked })
              }
              className="w-5 h-5 rounded accent-[#d4ff5e] cursor-pointer shrink-0"
            />
          </label>

          {prefs.dailyReminderEnabled && (
            <div className="flex flex-col gap-3.5 pt-2">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="daily-reminder-time"
                  className="text-[14px] font-medium text-on-surface"
                >
                  Jam pengingat
                </label>
                <input
                  id="daily-reminder-time"
                  type="time"
                  value={prefs.dailyReminderTime}
                  onChange={(e) =>
                    void handlePrefChange({ dailyReminderTime: e.target.value })
                  }
                  className="rounded-[14px] bg-surface-container-low border border-white/10 px-3.5 py-2 text-[14px] font-semibold text-primary tabular-nums focus:outline-none focus:border-primary/60 patrify-transition"
                />
              </div>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[14px] text-on-surface-variant">
                  Cek catatan pengeluaran harian
                </span>
                <input
                  type="checkbox"
                  checked={prefs.reminderCheckExpenses}
                  onChange={(e) =>
                    void handlePrefChange({ reminderCheckExpenses: e.target.checked })
                  }
                  className="w-4 h-4 rounded accent-[#d4ff5e] cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[14px] text-on-surface-variant tabular-nums">
                  Cek status diversifikasi pemasukan
                  {pendingDiversifications.length > 0
                    ? ` (${pendingDiversifications.length} menunggu)`
                    : ''}
                </span>
                <input
                  type="checkbox"
                  checked={prefs.reminderCheckDiversification}
                  onChange={(e) =>
                    void handlePrefChange({
                      reminderCheckDiversification: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded accent-[#d4ff5e] cursor-pointer shrink-0"
                />
              </label>

              {iosNeedsHomeScreen && (
                <p className="text-[13px] text-on-surface-variant leading-relaxed">
                  Di Safari iOS, ketuk tombol Bagikan lalu pilih Tambahkan ke Layar Utama (Add to Home Screen) agar notifikasi PWA aktif.
                </p>
              )}

              {notifPermission !== 'unsupported' && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-[13px] text-on-surface-variant">
                    {notifPermission === 'granted'
                      ? testNotifStatus ?? 'Notifikasi perangkat sudah aktif.'
                      : notifPermission === 'denied'
                        ? 'Izin notifikasi browser sedang diblokir.'
                        : 'Izinkan notifikasi agar pengingat tampil di perangkat.'}
                  </span>
                  {notifPermission === 'granted' ? (
                    <button
                      type="button"
                      onClick={() => void handleTestNotification()}
                      className="patrify-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-high border border-white/10 text-[13px] font-medium text-primary cursor-pointer shrink-0"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      Tes notifikasi
                    </button>
                  ) : notifPermission !== 'denied' ? (
                    <button
                      type="button"
                      onClick={() => void requestNotificationPermission()}
                      className="patrify-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-high border border-white/10 text-[13px] font-medium text-primary cursor-pointer shrink-0"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      Izinkan
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Section 2: Google Account Status & Logout */}
        <section className="flex flex-col gap-4 pt-5 border-t border-white/10">
          <h3 className="text-[16px] font-semibold text-on-surface">Akun Google</h3>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Akun Google'}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full border border-white/15 object-cover shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary-container border border-primary/35 flex items-center justify-center text-[15px] font-semibold text-primary shrink-0">
                  {(user?.displayName ?? user?.email ?? 'P').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-on-surface truncate">
                  {user?.displayName || 'Pengguna Patrify'}
                </p>
                <p className="text-[13px] text-on-surface-variant truncate">
                  {user?.email || 'Tersinkron ke Firestore'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="patrify-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high border border-white/10 text-[13px] font-semibold text-error hover:bg-error/10 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {loggingOut ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </section>

        {/* Section 3: Reset Demo Data in Firestore */}
        <section className="flex items-center justify-between gap-3 pt-5 border-t border-white/10">
          <div className="min-w-0">
            <p className="text-[14px] font-medium text-on-surface">Reset data awal</p>
            <p className="text-[13px] text-on-surface-variant">
              Isi ulang data contoh di Firestore (Saldo Rp 500.000, AI, Kuota, Parkir).
            </p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="patrify-press px-3 py-1.5 rounded-full text-[13px] text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  void resetDemoData();
                  setConfirmReset(false);
                  onClose();
                }}
                className="patrify-press px-3.5 py-1.5 rounded-full bg-error text-white text-[13px] font-semibold cursor-pointer"
              >
                Ya, reset
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="patrify-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high text-[13px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </section>
      </div>
    </ModalSheet>
  );
}
