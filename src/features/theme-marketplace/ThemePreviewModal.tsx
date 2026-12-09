import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Eye,
  Loader2,
  Lock,
  Moon,
  QrCode,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { formatIdrCurrency, PLAN_DEFINITIONS, type PaidPlanTier } from '@/src/config/plans';
import type { ThemeMode } from '@/src/config/themes';
import { useTheme } from '@/src/contexts/ThemeContext';
import {
  getThemeCatalogStatus,
  toSemanticCssVariables,
  type ThemeCompatibilityScope,
  type ThemeDefinition,
  type ThemeEntitlementContext,
} from '@/src/theme';
import { useModalFocusTrap } from '@/src/utils/useModalFocusTrap';

interface ThemePreviewModalProps {
  theme: ThemeDefinition | null;
  initialMode: ThemeMode;
  entitlementContext: ThemeEntitlementContext;
  activeThemeId: string;
  activating?: boolean;
  onClose: () => void;
  onActivate: (theme: ThemeDefinition) => Promise<void>;
  onPurchase?: (theme: ThemeDefinition) => void;
}

const SCOPE_LABELS: Record<ThemeCompatibilityScope, string> = {
  dashboard: 'Dashboard',
  forms: 'Formulir',
  'live-sheet': 'Live Sheet',
  'take-item': 'Ambil Item',
  recap: 'Rekapitulasi',
  finance: 'Keuangan',
  account: 'Akun',
  modals: 'Modal & Dialog',
};

export function ThemePreviewModal({
  theme,
  initialMode,
  entitlementContext,
  activeThemeId,
  activating = false,
  onClose,
  onActivate,
  onPurchase,
}: ThemePreviewModalProps) {
  const { previewTheme, setPreviewTheme, clearPreviewTier } = useTheme();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [previewMode, setPreviewMode] = useState<ThemeMode>(initialMode);

  useEffect(() => {
    if (!theme) return;
    if (theme.supportedModes.includes(initialMode)) {
      setPreviewMode(initialMode);
    } else {
      setPreviewMode(theme.supportedModes[0] ?? 'light');
    }
  }, [initialMode, theme]);

  useModalFocusTrap(Boolean(theme), panelRef, onClose);

  if (!theme) return null;

  const status = getThemeCatalogStatus(theme, entitlementContext, activeThemeId);
  const tokens = previewMode === 'dark' ? theme.tokens.dark : theme.tokens.light;
  const scopedCssVars = toSemanticCssVariables(tokens);
  const supportsLight = theme.supportedModes.includes('light');
  const supportsDark = theme.supportedModes.includes('dark');
  const isPurchasable =
    status === 'unowned' &&
    theme.isInteractiveReady !== false &&
    typeof theme.priceIdr === 'number' &&
    theme.priceIdr >= 1000;
  const canLivePreview =
    (status === 'unowned' || status === 'tier_locked') &&
    theme.status === 'published' &&
    theme.isInteractiveReady !== false;
  const isLivePreviewing = previewTheme?.id === theme.id;

  const requiredPlanName = theme.requiredTier
    ? PLAN_DEFINITIONS[theme.requiredTier as PaidPlanTier]?.name ?? theme.requiredTier
    : null;

  const accessSummary = (() => {
    if (isLivePreviewing) {
      return 'Pratinjau langsung sedang aktif di seluruh workspace Anda.';
    }
    switch (status) {
      case 'active':
        return 'Tema ini sedang aktif di workspace Anda.';
      case 'owned':
        return 'Tema eksklusif ini sudah menjadi milik akun Anda.';
      case 'usable':
        return requiredPlanName
          ? `Termasuk dalam paket ${requiredPlanName} Anda.`
          : 'Tersedia gratis untuk seluruh akun Forbuz.';
      case 'tier_locked':
        return `Tersedia mulai paket ${requiredPlanName ?? 'berbayar'}. Anda dapat mencobanya langsung sementara.`;
      case 'coming_soon':
        return 'Edisi eksklusif ini sedang dipersiapkan dan akan tersedia pada pembaruan mendatang.';
      case 'unowned':
      default:
        return isPurchasable && theme.priceIdr
          ? `Pembelian satu kali ${formatIdrCurrency(theme.priceIdr)} · Tidak menambah fitur atau kuota.`
          : 'Tema eksklusif ini siap dicoba langsung di seluruh workspace (belum dimiliki akun Anda).';
    }
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-[2px] fb-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-preview-modal-title"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full sm:max-w-4xl max-h-[92vh] bg-white border border-slate-200 rounded-t-[24px] sm:rounded-[22px] shadow-2xl flex flex-col overflow-hidden fb-modal-panel focus:outline-none"
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="theme-preview-modal-title"
                className="text-lg font-bold text-slate-900 leading-snug"
              >
                {theme.name}
              </h2>
              <span className="text-xs font-medium text-slate-500">
                · {theme.headline}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              {theme.description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau tema"
            className="min-w-10 min-h-10 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Stage */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-600">{accessSummary}</p>

            <div
              role="group"
              aria-label="Mode warna pratinjau"
              className="inline-flex items-center gap-1 p-1 rounded-xl border border-slate-200 bg-slate-100"
            >
              <button
                type="button"
                disabled={!supportsLight}
                onClick={() => setPreviewMode('light')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 ${
                  previewMode === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Terang</span>
              </button>
              <button
                type="button"
                disabled={!supportsDark}
                onClick={() => setPreviewMode('dark')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 ${
                  previewMode === 'dark'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-brand-600" />
                <span>Gelap</span>
              </button>
            </div>
          </div>

          {/* Isolated Workspace Preview Stage */}
          <div
            style={{
              ...scopedCssVars,
              backgroundColor: tokens.colorBackground,
              color: tokens.colorText,
              borderColor: tokens.colorBorder,
              fontFamily: tokens.fontSans,
              borderRadius: tokens.radiusLg,
              boxShadow: tokens.shadowElevated,
            }}
            className="border overflow-hidden transition-colors duration-200"
          >
            <div className="grid grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)]">
              {/* Mini Sidebar */}
              <aside
                style={{
                  backgroundColor: tokens.colorSurface,
                  borderColor: tokens.colorBorder,
                }}
                className="hidden md:flex flex-col justify-between p-4 border-r gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span
                      style={{
                        backgroundColor: tokens.colorPrimary,
                        color: tokens.colorPrimaryForeground,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="w-7 h-7 inline-flex items-center justify-center text-xs font-bold shrink-0"
                    >
                      F
                    </span>
                    <span
                      style={{
                        fontFamily: tokens.fontDisplay,
                        color: tokens.colorText,
                      }}
                      className="text-sm font-bold tracking-tight"
                    >
                      Forbuz
                    </span>
                  </div>

                  <nav className="space-y-1.5 text-xs font-medium">
                    <div
                      style={{
                        backgroundColor: tokens.colorPrimary,
                        color: tokens.colorPrimaryForeground,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="px-3 py-2 font-semibold"
                    >
                      Dashboard
                    </div>
                    <div
                      style={{
                        color: tokens.colorTextSecondary,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="px-3 py-2"
                    >
                      Formulir Saya
                    </div>
                    <div
                      style={{
                        color: tokens.colorTextSecondary,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="px-3 py-2"
                    >
                      Rekapitulasi
                    </div>
                    <div
                      style={{
                        color: tokens.colorTextSecondary,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="px-3 py-2"
                    >
                      Keuangan
                    </div>
                  </nav>
                </div>

                <div
                  style={{
                    backgroundColor: tokens.colorSurfaceSubtle,
                    borderColor: tokens.colorBorder,
                    borderRadius: tokens.radiusMd,
                  }}
                  className="p-3 border space-y-1"
                >
                  <p
                    style={{ color: tokens.colorTextMuted }}
                    className="text-[11px]"
                  >
                    Tema Pratinjau
                  </p>
                  <p
                    style={{ color: tokens.colorText }}
                    className="text-xs font-semibold truncate"
                  >
                    {theme.name}
                  </p>
                </div>
              </aside>

              {/* Mini Workspace Content */}
              <div className="p-4 sm:p-5 space-y-4">
                {/* Top Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3
                      style={{
                        fontFamily: tokens.fontDisplay,
                        color: tokens.colorText,
                      }}
                      className="text-base sm:text-lg font-bold tracking-tight"
                    >
                      Ringkasan Kampanye
                    </h3>
                    <p
                      style={{ color: tokens.colorTextMuted }}
                      className="text-xs mt-0.5"
                    >
                      Simulasi tampilan komponen utama pada tema {theme.name}.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      style={{
                        backgroundColor: tokens.colorSecondary,
                        color: tokens.colorTextSecondary,
                        borderColor: tokens.colorBorder,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="px-3 py-1.5 text-xs font-semibold border"
                    >
                      Ekspor PDF
                    </span>
                    <span
                      style={{
                        backgroundColor: tokens.colorPrimary,
                        color: tokens.colorPrimaryForeground,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="px-3 py-1.5 text-xs font-semibold"
                    >
                      Buat Formulir
                    </span>
                  </div>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    style={{
                      backgroundColor: tokens.colorSurface,
                      borderColor: tokens.colorBorder,
                      borderRadius: tokens.radiusMd,
                      boxShadow: tokens.shadowCard,
                    }}
                    className="p-3.5 border space-y-1"
                  >
                    <p style={{ color: tokens.colorTextMuted }} className="text-xs">
                      Dana Terkelola
                    </p>
                    <p
                      style={{
                        fontFamily: tokens.fontMono,
                        color: tokens.colorText,
                      }}
                      className="text-base font-bold tabular-nums"
                    >
                      Rp 18.750.000
                    </p>
                  </div>

                  <div
                    style={{
                      backgroundColor: tokens.colorSurface,
                      borderColor: tokens.colorBorder,
                      borderRadius: tokens.radiusMd,
                      boxShadow: tokens.shadowCard,
                    }}
                    className="p-3.5 border space-y-1"
                  >
                    <p style={{ color: tokens.colorTextMuted }} className="text-xs">
                      Respons Masuk
                    </p>
                    <p
                      style={{
                        fontFamily: tokens.fontMono,
                        color: tokens.colorPrimary,
                      }}
                      className="text-base font-bold tabular-nums"
                    >
                      245 / 300
                    </p>
                  </div>

                  <div
                    style={{
                      backgroundColor: tokens.colorSurface,
                      borderColor: tokens.colorBorder,
                      borderRadius: tokens.radiusMd,
                      boxShadow: tokens.shadowCard,
                    }}
                    className="p-3.5 border space-y-1"
                  >
                    <p style={{ color: tokens.colorTextMuted }} className="text-xs">
                      Status Verifikasi
                    </p>
                    <p
                      style={{ color: tokens.colorSuccess }}
                      className="text-sm font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Terverifikasi</span>
                    </p>
                  </div>
                </div>

                {/* Sample Input + Table Preview */}
                <div
                  style={{
                    backgroundColor: tokens.colorSurface,
                    borderColor: tokens.colorBorder,
                    borderRadius: tokens.radiusMd,
                    boxShadow: tokens.shadowCard,
                  }}
                  className="p-3.5 border space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      style={{
                        backgroundColor: tokens.colorSurfaceSubtle,
                        borderColor: tokens.colorBorderStrong,
                        color: tokens.colorTextMuted,
                        borderRadius: tokens.radiusSm,
                      }}
                      className="flex-1 min-w-[180px] px-3 py-1.5 border text-xs inline-flex items-center gap-2"
                    >
                      <Search className="w-3.5 h-3.5 shrink-0" />
                      <span>Cari peserta atau kode batch...</span>
                    </div>
                    <span
                      style={{
                        backgroundColor: tokens.colorSecondary,
                        color: tokens.colorAccent,
                        borderRadius: tokens.radiusXs,
                      }}
                      className="px-2.5 py-1 text-xs font-semibold"
                    >
                      2 Aktif
                    </span>
                  </div>

                  <div
                    style={{ borderColor: tokens.colorBorder }}
                    className="divide-y text-xs"
                  >
                    <div className="py-2 flex items-center justify-between gap-3">
                      <span style={{ color: tokens.colorText }} className="font-medium">
                        Kampanye Peluncuran Q4
                      </span>
                      <span
                        style={{
                          fontFamily: tokens.fontMono,
                          color: tokens.colorTextSecondary,
                        }}
                        className="tabular-nums"
                      >
                        Rp 450.000
                      </span>
                    </div>
                    <div
                      style={{ borderColor: tokens.colorBorder }}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <span style={{ color: tokens.colorText }} className="font-medium">
                        Pendaftaran Mitra Regional
                      </span>
                      <span
                        style={{
                          fontFamily: tokens.fontMono,
                          color: tokens.colorTextSecondary,
                        }}
                        className="tabular-nums"
                      >
                        Rp 275.000
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Compatibility List */}
          <div className="text-xs text-slate-500 leading-relaxed">
            <span className="font-semibold text-slate-700">Cakupan modul: </span>
            {theme.compatibility.map((scope) => SCOPE_LABELS[scope] ?? scope).join(' · ')}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center px-4 min-h-10 sm:min-h-9 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            Tutup
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {canLivePreview && (
              <button
                type="button"
                onClick={() => {
                  if (isLivePreviewing) {
                    clearPreviewTier();
                  } else {
                    setPreviewTheme(theme.id);
                    onClose();
                  }
                }}
                className={`inline-flex items-center justify-center gap-2 px-4 min-h-10 sm:min-h-9 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                  isLivePreviewing
                    ? 'text-slate-700 bg-white hover:bg-slate-100 border border-slate-200'
                    : isPurchasable || status === 'tier_locked'
                      ? 'text-brand-700 bg-brand-50 hover:bg-brand-100/80 border border-brand-200'
                      : 'text-white bg-brand-600 hover:bg-brand-700 shadow-xs'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>
                  {isLivePreviewing ? 'Hentikan Pratinjau' : 'Coba Langsung'}
                </span>
              </button>
            )}

            {status === 'active' ? (
              <span className="inline-flex items-center gap-1.5 px-4 min-h-10 sm:min-h-9 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl">
                <Check className="w-4 h-4" />
                <span>Sedang Digunakan</span>
              </span>
            ) : status === 'usable' || status === 'owned' ? (
              <button
                type="button"
                disabled={activating}
                onClick={() => void onActivate(theme)}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-10 sm:min-h-9 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                {activating && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{activating ? 'Mengaktifkan...' : 'Gunakan Tema Ini'}</span>
              </button>
            ) : status === 'tier_locked' ? (
              <Link
                to="/account#langganan"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-10 sm:min-h-9 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span>Upgrade ke {requiredPlanName}</span>
              </Link>
            ) : isPurchasable && onPurchase ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPurchase(theme);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-10 sm:min-h-9 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span className="tabular-nums">
                  Beli Tema · {formatIdrCurrency(theme.priceIdr!)}
                </span>
              </button>
            ) : status === 'coming_soon' ? (
              <span className="inline-flex items-center gap-1.5 px-4 min-h-10 sm:min-h-9 text-sm font-semibold text-slate-600 bg-slate-100 border border-slate-200 rounded-xl">
                <Sparkles className="w-4 h-4 text-slate-500" />
                <span>Segera Hadir</span>
              </span>
            ) : !canLivePreview ? (
              <span className="inline-flex items-center gap-1.5 px-4 min-h-10 sm:min-h-9 text-sm font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl">
                <Lock className="w-4 h-4 text-slate-500" />
                <span>Belum Dimiliki</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
