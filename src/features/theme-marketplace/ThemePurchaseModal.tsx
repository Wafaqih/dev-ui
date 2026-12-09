import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Palette,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { formatIdrCurrency } from '@/src/config/plans';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useAuth } from '@/src/features/auth/AuthContext';
import {
  checkThemePurchaseStatus,
  createThemePurchaseCheckout,
} from '@/src/services/themeService';
import type {
  ThemeDefinition,
  ThemePurchaseTransaction,
} from '@/src/theme';
import { useModalFocusTrap } from '@/src/utils/useModalFocusTrap';

interface ThemePurchaseModalProps {
  theme: ThemeDefinition | null;
  onClose: () => void;
  onActivated?: (theme: ThemeDefinition) => void;
}

function formatRemainingCountdown(targetMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}j ${pad(minutes)}m ${pad(seconds)}d`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function ThemePurchaseModal({
  theme,
  onClose,
  onActivated,
}: ThemePurchaseModalProps) {
  const navigate = useNavigate();
  const { profile, authBusy, linkGoogleAccount } = useAuth();
  const {
    ownedThemeIds,
    applyThemeEntitlementsSnapshot,
    refreshThemeEntitlements,
    setActiveTheme,
    activatingTheme,
  } = useTheme();

  const panelRef = useRef<HTMLDivElement | null>(null);
  useModalFocusTrap(Boolean(theme), panelRef, onClose);

  const isAccountSecured = Boolean(profile?.hasPassword || profile?.hasGoogleLinked);

  const [step, setStep] = useState<'confirm' | 'qris' | 'paid'>('confirm');
  const [creatingTx, setCreatingTx] = useState(false);
  const [checkingTx, setCheckingTx] = useState(false);
  const [transaction, setTransaction] = useState<ThemePurchaseTransaction | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!theme) return;
    setStep('confirm');
    setCreatingTx(false);
    setCheckingTx(false);
    setTransaction(null);
    setQrDataUrl(null);
    setErrorMsg(null);
    setNowMs(Date.now());
  }, [theme]);

  useEffect(() => {
    let active = true;
    const rawQr = transaction?.qrString?.trim() || '';
    if (!rawQr) {
      setQrDataUrl(null);
      return;
    }

    if (/^https?:\/\//i.test(rawQr)) {
      setQrDataUrl(rawQr);
      return;
    }

    void QRCode.toDataURL(rawQr, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });

    return () => {
      active = false;
    };
  }, [transaction?.qrString]);

  const pollStatus = useCallback(
    async (silent = false) => {
      if (!transaction) return;
      if (!silent) setCheckingTx(true);
      try {
        const res = await checkThemePurchaseStatus(transaction.referenceId);
        setTransaction(res.transaction);
        applyThemeEntitlementsSnapshot(res.entitlements);

        if (res.transaction.status === 'paid') {
          setErrorMsg(null);
          setStep('paid');
        } else if (res.transaction.status === 'refunded') {
          setErrorMsg('Transaksi ini telah direfund.');
        } else if (res.transaction.status === 'cancelled') {
          setErrorMsg('Transaksi QRIS ini dibatalkan. Silakan buat transaksi baru.');
        } else if (
          res.transaction.status === 'expired' ||
          res.transaction.status === 'failed'
        ) {
          setErrorMsg('Transaksi QRIS kedaluwarsa atau gagal. Silakan buat ulang.');
        }
      } catch (err) {
        if (!silent) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Gagal memeriksa status pembayaran tema.',
          );
        }
      } finally {
        if (!silent) setCheckingTx(false);
      }
    },
    [applyThemeEntitlementsSnapshot, transaction],
  );

  const isQrisExpiredLocally = Boolean(
    transaction &&
      transaction.status === 'pending' &&
      transaction.expiresAtMs &&
      nowMs >= transaction.expiresAtMs,
  );

  useEffect(() => {
    if (!theme || step !== 'qris' || !transaction || transaction.status !== 'pending') {
      return;
    }
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, [step, theme, transaction]);

  useEffect(() => {
    if (
      !theme ||
      step !== 'qris' ||
      !transaction ||
      transaction.status !== 'pending' ||
      isQrisExpiredLocally
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      void pollStatus(true);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isQrisExpiredLocally, pollStatus, step, theme, transaction]);

  if (!theme) return null;

  const isAlreadyOwned = ownedThemeIds.includes(theme.id);
  const effectivePriceIdr = theme.priceIdr ?? 0;

  const handleStartCheckout = async () => {
    if (!isAccountSecured || creatingTx) return;
    setCreatingTx(true);
    setErrorMsg(null);
    try {
      const res = await createThemePurchaseCheckout(theme.id, profile?.name);
      setTransaction(res.transaction);
      if (res.transaction.status === 'paid') {
        await refreshThemeEntitlements();
        setStep('paid');
      } else {
        setStep('qris');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal membuat transaksi pembayaran tema.',
      );
    } finally {
      setCreatingTx(false);
    }
  };

  const handleActivateNow = async () => {
    setErrorMsg(null);
    const result = await setActiveTheme(theme.id);
    if (!result.ok) {
      setErrorMsg(result.error ?? 'Gagal mengaktifkan tema.');
      return;
    }
    onActivated?.(theme);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-purchase-modal-title"
      className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-[2px] fb-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full sm:max-w-lg max-h-[92vh] bg-white border border-slate-200 rounded-t-[24px] sm:rounded-[22px] shadow-2xl flex flex-col overflow-hidden fb-modal-panel focus:outline-none"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0 flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="theme-purchase-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 truncate"
              >
                Beli Tema {theme.name}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Pembelian satu kali · Lisensi permanen akun
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog pembelian tema"
            className="min-w-10 min-h-10 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {!profile && (
            <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 text-sm space-y-3">
              <p className="font-semibold">Masuk terlebih dahulu</p>
              <p className="text-xs leading-relaxed">
                Kepemilikan tema eksklusif tersimpan permanen di akun Forbuz Anda.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/login');
                }}
                className="inline-flex items-center justify-center px-4 min-h-10 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl cursor-pointer"
              >
                Masuk ke Akun
              </button>
            </div>
          )}

          {profile && !isAccountSecured && (
            <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50 text-amber-950 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="font-semibold text-sm">
                    Amankan akun sebelum melakukan pembelian
                  </p>
                  <p>
                    Tautkan Google atau atur password agar lisensi tema Anda dapat dipulihkan kapan saja.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void linkGoogleAccount()}
                  className="inline-flex items-center justify-center px-3.5 min-h-9 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  Tautkan Google
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/account');
                  }}
                  className="inline-flex items-center justify-center px-3.5 min-h-9 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer"
                >
                  Atur Password di Akun
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-xs sm:text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {profile && step === 'confirm' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">{theme.name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{theme.headline}</p>
                  </div>
                  <span className="text-lg font-bold font-mono tabular-nums text-slate-900 shrink-0">
                    {effectivePriceIdr > 0
                      ? formatIdrCurrency(effectivePriceIdr)
                      : 'Belum tersedia'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {theme.description}
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-slate-800">Ketentuan pembelian:</p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>Pembelian satu kali tanpa biaya berulang atau langganan tambahan.</li>
                  <li>Tema tetap aktif dan dapat digunakan kembali meski paket langganan berakhir.</li>
                  <li>Pembelian tema hanya mengubah tampilan visual dan tidak menambah kuota atau fitur paket.</li>
                </ul>
              </div>

              {isAlreadyOwned ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Tema ini sudah menjadi milik akun Anda.</span>
                  </div>
                  <button
                    type="button"
                    disabled={activatingTheme}
                    onClick={() => void handleActivateNow()}
                    className="w-full min-h-11 px-5 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {activatingTheme && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Aktifkan Sekarang</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!isAccountSecured || creatingTx || effectivePriceIdr < 1000}
                  onClick={() => void handleStartCheckout()}
                  className="w-full min-h-11 px-5 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-55 disabled:cursor-not-allowed rounded-xl shadow-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {creatingTx ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <QrCode className="w-4 h-4" />
                  )}
                  <span>
                    {creatingTx
                      ? 'Menyiapkan QRIS...'
                      : `Bayar QRIS · ${formatIdrCurrency(effectivePriceIdr)}`}
                  </span>
                </button>
              )}
            </div>
          )}

          {profile && step === 'qris' && transaction && (
            <div className="space-y-5 text-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Tema {transaction.themeName} · Sekali Bayar
                </p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                  {formatIdrCurrency(transaction.amount)}
                </p>
                <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-500 flex-wrap">
                  <span className="font-mono">{transaction.referenceId}</span>
                  {transaction.expiresAtMs && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                          isQrisExpiredLocally
                            ? 'text-red-600 font-semibold'
                            : 'text-slate-600'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        {isQrisExpiredLocally
                          ? 'Kedaluwarsa'
                          : `Batas ${formatRemainingCountdown(transaction.expiresAtMs, nowMs)}`}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {isQrisExpiredLocally ||
              transaction.status === 'expired' ||
              transaction.status === 'failed' ||
              transaction.status === 'cancelled' ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5 leading-relaxed">
                  <p className="font-semibold">Transaksi QRIS tidak lagi aktif.</p>
                  <p>Buat kode QRIS baru untuk melanjutkan pembelian tema ini.</p>
                </div>
              ) : qrDataUrl ? (
                <div className="inline-flex flex-col items-center p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
                  <img
                    src={qrDataUrl}
                    alt={`Kode QRIS untuk pembelian tema ${transaction.themeName}`}
                    className="w-52 h-52 object-contain"
                  />
                  <span className="mt-2.5 text-xs text-slate-500">
                    Pindai dengan QRIS e-wallet atau mobile banking
                  </span>
                </div>
              ) : transaction.payUrl ? (
                <a
                  href={transaction.payUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs"
                >
                  <span>Buka Halaman Pembayaran QRIS</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : null}

              <div className="flex flex-col gap-2.5">
                {isQrisExpiredLocally ||
                transaction.status === 'expired' ||
                transaction.status === 'failed' ||
                transaction.status === 'cancelled' ? (
                  <button
                    type="button"
                    disabled={creatingTx}
                    onClick={() => void handleStartCheckout()}
                    className="w-full min-h-11 px-5 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {creatingTx ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <QrCode className="w-4 h-4" />
                    )}
                    <span>Buat QRIS Baru</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={checkingTx}
                    onClick={() => void pollStatus(false)}
                    className="w-full min-h-11 px-5 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {checkingTx ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    <span>Saya Sudah Bayar · Cek Status</span>
                  </button>
                )}

                {!isQrisExpiredLocally &&
                  transaction.status === 'pending' &&
                  transaction.payUrl &&
                  qrDataUrl && (
                    <a
                      href={transaction.payUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 py-1.5"
                    >
                      <span>Buka halaman Paymenku</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
              </div>
            </div>
          )}

          {profile && step === 'paid' && (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-slate-900">
                  Pembelian Tema Berhasil
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  <strong>{theme.name}</strong> kini menjadi milik akun Anda dan siap digunakan kapan saja.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 min-h-11 px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
                >
                  Nanti Saja
                </button>
                <button
                  type="button"
                  disabled={activatingTheme}
                  onClick={() => void handleActivateNow()}
                  className="flex-1 min-h-11 px-5 py-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {activatingTheme && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Aktifkan Sekarang</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
