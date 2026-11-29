import { Check, Loader2, UserCheck } from 'lucide-react';
import { DUMMY_ACCOUNTS } from '@/src/config/dummyAccounts';
import { useAuth } from '@/src/features/auth/AuthContext';

interface AuthFormCardProps {
  reason?: string | null;
  className?: string;
}

export function AuthFormCard({ reason, className = '' }: AuthFormCardProps) {
  const { profile, authBusy, switchDummyAccount, closeAuthPrompt } = useAuth();

  const handleSelectDummy = async (uid: string) => {
    await switchDummyAccount(uid);
    closeAuthPrompt();
  };

  return (
    <div className={`bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 ${className}`}>
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Pilih Akun Dummy
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {reason || 'Aplikasi berjalan tanpa autentikasi. Pilih akun dummy di bawah untuk mengakses seluruh fitur.'}
        </p>
      </div>

      <div className="space-y-2.5">
        {DUMMY_ACCOUNTS.map((acc) => {
          const isActive = profile?.uid === acc.uid;
          return (
            <button
              key={acc.uid}
              type="button"
              disabled={authBusy}
              onClick={() => void handleSelectDummy(acc.uid)}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                isActive
                  ? 'border-brand-500 bg-brand-50/50'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900">
                    {acc.name}
                  </span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {acc.roleLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{acc.email}</p>
                <p className="text-xs text-slate-600 mt-1">{acc.description}</p>
              </div>
              <span className="shrink-0 mt-0.5">
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                ) : isActive ? (
                  <Check className="w-4 h-4 text-brand-600" />
                ) : (
                  <UserCheck className="w-4 h-4 text-slate-400" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface AuthPageProps {
  subtitle?: string;
}

export function AuthPage({ subtitle }: AuthPageProps = {}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center flex flex-col items-center">
          <div className="flex items-center justify-center mb-2">
            <img
              src="/assets/logo/Forbiz-logo-new.png"
              alt="Forbiz"
              className="h-10 w-auto object-contain"
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            {subtitle ?? 'Solusi digital untuk menyederhanakan pengelolaan pekerjaan, koordinasi tim, pengumpulan data, dan pelaporan.'}
          </p>
        </div>

        <AuthFormCard />
      </div>
    </div>
  );
}
