import { Loader2 } from 'lucide-react';
import { PatrifyLogo } from '../components/PatrifyLogo';
import { useAuth } from '../context/AuthContext';

export function LoginScreen() {
  const { signInWithGoogle, signingIn, authError, isConfigured } = useAuth();

  return (
    <div className="patrify-bg min-h-dvh w-full flex flex-col justify-between px-5 py-8 sm:py-12">
      {/* Clean borderless brand header */}
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <PatrifyLogo className="w-9 h-9 shrink-0" />
          <span className="font-display text-[22px] leading-none tracking-[-0.02em] text-on-surface">
            Patrify Finance
          </span>
        </div>
      </header>

      {/* Centered monumental opening composition (zero eyebrows, zero decorative chips) */}
      <main className="flex-1 flex items-center justify-center py-10">
        <section className="animate-page-enter w-full max-w-xl flex flex-col items-center text-center gap-6">
          <PatrifyLogo className="w-16 h-16" />

          <h1 className="font-display text-[36px] sm:text-[52px] leading-[1.04] tracking-[-0.03em] text-on-surface max-w-[16ch]">
            Kendalikan arus kas harian lebih tenang
          </h1>

          <p className="text-[15px] sm:text-[16px] leading-relaxed text-on-surface-variant max-w-[46ch]">
            Catat pengeluaran cepat, bagi pemasukan ke dompet otomatis, dan simpan rencana tagihan secara aman di akun Google kamu.
          </p>

          <div className="pt-2 flex flex-col items-center gap-4 w-full max-w-sm">
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn || !isConfigured}
              className="patrify-press w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-full bg-primary text-on-primary text-[15px] font-semibold shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {signingIn ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#0b1a00"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.21 14.69 3.3 12.17 3.3 7.21 3.3 3.2 7.31 3.2 12.28s4.01 8.98 8.97 8.98c5.18 0 8.62-3.64 8.62-8.77 0-.59-.07-1.04-.14-1.39z"
                  />
                </svg>
              )}
              <span>{signingIn ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
            </button>

            {authError && (
              <p role="alert" className="text-[13px] text-error leading-relaxed">
                {authError}
              </p>
            )}

            {!isConfigured && (
              <div className="w-full pt-4 border-t border-white/10 text-left flex flex-col gap-1.5">
                <p className="text-[14px] font-semibold text-on-surface">
                  Konfigurasi Firebase diperlukan
                </p>
                <p className="text-[13px] text-on-surface-variant leading-relaxed">
                  Salin <span className="font-semibold text-primary">.env.example</span> menjadi{' '}
                  <span className="font-semibold text-primary">.env</span>, isi keenam variabel{' '}
                  <span className="font-semibold text-on-surface">VITE_FIREBASE_*</span> dari Firebase Console, lalu jalankan ulang server Vite.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Subtle footer line */}
      <footer className="max-w-5xl mx-auto w-full text-center">
        <p className="text-[13px] text-on-surface-variant">
          Data keuangan disimpan privat per akun di Firestore dan tersinkron lintas perangkat.
        </p>
      </footer>
    </div>
  );
}
