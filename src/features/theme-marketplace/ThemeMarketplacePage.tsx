import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Eye,
  Loader2,
  Palette,
  QrCode,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { SuccessToast, type SuccessToastItem } from '@/src/components/SuccessToast';
import { TierBadgeIcon } from '@/src/components/TierBadgeIcon';
import {
  formatIdrCurrency,
  PLAN_DEFINITIONS,
  type PaidPlanTier,
} from '@/src/config/plans';
import { useTheme } from '@/src/contexts/ThemeContext';
import { ThemePreviewModal } from '@/src/features/theme-marketplace/ThemePreviewModal';
import { ThemePurchaseModal } from '@/src/features/theme-marketplace/ThemePurchaseModal';
import {
  getDefaultThemeIdForTier,
  getThemeCatalogStatus,
  type ThemeDefinition,
  type ThemeEntitlementContext,
} from '@/src/theme';

type MarketplaceTab = 'catalog' | 'library';
type CatalogFilter = 'all' | 'tier' | 'exclusive';

export function ThemeMarketplacePage() {
  const {
    theme: colorMode,
    effectiveTier,
    activeThemeId,
    activeTheme,
    catalogThemes,
    accessibleThemes,
    ownedThemeIds,
    grantedThemeIds,
    previewTheme,
    activatingTheme,
    loadingCatalog,
    setActiveTheme,
    setPreviewTheme,
    clearPreviewTier,
  } = useTheme();

  const [tab, setTab] = useState<MarketplaceTab>('catalog');
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [previewTarget, setPreviewTarget] = useState<ThemeDefinition | null>(null);
  const [purchaseTarget, setPurchaseTarget] = useState<ThemeDefinition | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<SuccessToastItem | null>(null);
  const toastIdRef = useRef(0);

  const showToast = (message: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message });
  };

  const entitlementContext = useMemo<ThemeEntitlementContext>(
    () => ({
      effectiveTier,
      ownedThemeIds,
      grantedThemeIds,
    }),
    [effectiveTier, grantedThemeIds, ownedThemeIds],
  );

  const defaultTierThemeId = getDefaultThemeIdForTier(effectiveTier);
  const isCustomActive = activeThemeId !== defaultTierThemeId;

  const filteredCatalog = useMemo(() => {
    if (filter === 'tier') {
      return catalogThemes.filter((t) => t.accessType !== 'exclusive');
    }
    if (filter === 'exclusive') {
      return catalogThemes.filter((t) => t.accessType === 'exclusive');
    }
    return catalogThemes;
  }, [catalogThemes, filter]);

  const displayedThemes = tab === 'library' ? accessibleThemes : filteredCatalog;

  const handleActivate = async (target: ThemeDefinition) => {
    setErrorMessage(null);
    const nextId = target.id === defaultTierThemeId ? null : target.id;
    const result = await setActiveTheme(nextId);
    if (!result.ok) {
      setErrorMessage(result.error ?? 'Gagal mengaktifkan tema.');
      return;
    }
    setPreviewTarget(null);
    showToast(`Tema ${target.name} diaktifkan.`);
  };

  const handleResetToTierDefault = async () => {
    setErrorMessage(null);
    const result = await setActiveTheme(null);
    if (!result.ok) {
      setErrorMessage(result.error ?? 'Gagal kembali ke tema bawaan paket.');
      return;
    }
    showToast('Dikembalikan ke tema bawaan paket Anda.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Katalog Tema
            </h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Pilih suasana visual workspace atau pratinjau koleksi eksklusif Forbuz. Tema aktif saat ini:{' '}
            <span className="font-semibold text-slate-900">{activeTheme.name}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isCustomActive && (
            <button
              type="button"
              disabled={activatingTheme}
              onClick={() => void handleResetToTierDefault()}
              className="inline-flex items-center justify-center gap-1.5 px-4 min-h-10 text-xs sm:text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors cursor-pointer disabled:opacity-55"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kembali ke Bawaan</span>
            </button>
          )}
          <Link
            to="/account#tampilan"
            className="inline-flex items-center justify-center px-4 min-h-10 text-xs sm:text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors"
          >
            Pengaturan Mode &amp; Huruf
          </Link>
        </div>
      </div>

      {/* Tabs + Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div
          role="tablist"
          aria-label="Navigasi katalog tema"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'catalog'}
            onClick={() => setTab('catalog')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              tab === 'catalog'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Katalog Tema ({catalogThemes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'library'}
            onClick={() => setTab('library')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              tab === 'library'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tema Saya ({accessibleThemes.length})
          </button>
        </div>

        {tab === 'catalog' && (
          <div className="inline-flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'tier', label: 'Bawaan & Paket' },
                { id: 'exclusive', label: 'Eksklusif' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  filter === opt.id
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Inline Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Loading Indicator */}
      {loadingCatalog && displayedThemes.length === 0 ? (
        <div className="py-16 flex items-center justify-center gap-2.5 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
          <span>Memuat katalog tema...</span>
        </div>
      ) : displayedThemes.length === 0 ? (
        <div className="fb-finance-surface border border-slate-200/80 rounded-3xl p-8 text-center space-y-2">
          <Sparkles className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-base font-semibold text-slate-900">
            Belum ada tema di kategori ini
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Jelajahi tab Katalog Tema untuk melihat seluruh koleksi bawaan paket dan tema eksklusif.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedThemes.map((item) => {
            const modeForCard = item.supportedModes.includes(colorMode)
              ? colorMode
              : item.supportedModes[0] ?? 'light';
            const tokens =
              modeForCard === 'dark' ? item.tokens.dark : item.tokens.light;
            const status = getThemeCatalogStatus(
              item,
              entitlementContext,
              activeThemeId,
            );
            const requiredPlanName = item.requiredTier
              ? PLAN_DEFINITIONS[item.requiredTier as PaidPlanTier]?.name ??
                item.requiredTier
              : null;

            const isPurchasable =
              status === 'unowned' &&
              item.isInteractiveReady !== false &&
              typeof item.priceIdr === 'number' &&
              item.priceIdr >= 1000;
            const canLivePreview =
              (status === 'unowned' || status === 'tier_locked') &&
              item.status === 'published' &&
              item.isInteractiveReady !== false;
            const isLivePreviewing = previewTheme?.id === item.id;

            const statusText = (() => {
              if (isLivePreviewing) return 'Sedang Dicoba';
              if (status === 'active') return 'Aktif';
              if (status === 'owned') return 'Milik Anda';
              if (status === 'usable') {
                return item.id === defaultTierThemeId
                  ? 'Bawaan Paket'
                  : 'Tersedia';
              }
              if (status === 'tier_locked') {
                return `Paket ${requiredPlanName ?? 'Berbayar'}`;
              }
              if (status === 'coming_soon') return 'Segera Hadir';
              return isPurchasable && item.priceIdr
                ? formatIdrCurrency(item.priceIdr)
                : 'Belum Dimiliki';
            })();

            const isUsable = status === 'usable' || status === 'owned';

            return (
              <article
                key={item.id}
                className={`fb-finance-surface rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all ${
                  (status === 'active' && !previewTheme) || isLivePreviewing
                    ? 'border-brand-600 ring-2 ring-brand-500/20'
                    : 'border-slate-200/85 hover:border-slate-300'
                }`}
              >
                {/* Clickable Visual Preview */}
                <button
                  type="button"
                  onClick={() => setPreviewTarget(item)}
                  aria-label={`Pratinjau tema ${item.name}`}
                  className="group relative w-full text-left rounded-xl border p-3 overflow-hidden transition-transform hover:scale-[1.01] cursor-pointer focus:outline-none"
                  style={{
                    backgroundColor: tokens.colorBackground,
                    borderColor: tokens.colorBorder,
                    boxShadow: tokens.shadowCard,
                  }}
                >
                  <div className="flex gap-2.5">
                    {/* Mini Sidebar */}
                    <div
                      className="w-10 shrink-0 rounded-lg border p-1.5 flex flex-col gap-1.5"
                      style={{
                        backgroundColor: tokens.colorSurface,
                        borderColor: tokens.colorBorder,
                      }}
                    >
                      <div
                        className="h-2 rounded-sm"
                        style={{ backgroundColor: tokens.colorPrimary }}
                      />
                      <div
                        className="h-1.5 w-4/5 rounded-sm opacity-60"
                        style={{ backgroundColor: tokens.colorTextMuted }}
                      />
                      <div
                        className="h-1.5 w-3/5 rounded-sm opacity-45"
                        style={{ backgroundColor: tokens.colorBorderStrong }}
                      />
                    </div>

                    {/* Mini Viewport */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div
                        className="h-7 rounded-lg px-2.5 flex items-center justify-between"
                        style={{
                          backgroundColor: tokens.colorPrimary,
                          color: tokens.colorPrimaryForeground,
                        }}
                      >
                        <div className="h-1.5 w-14 rounded-sm bg-current opacity-80" />
                        <div
                          className="h-3 w-7 rounded-sm"
                          style={{ backgroundColor: tokens.colorAccent }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div
                          className="rounded-lg border p-2 space-y-1"
                          style={{
                            backgroundColor: tokens.colorSurface,
                            borderColor: tokens.colorBorder,
                          }}
                        >
                          <div
                            className="h-1.5 w-2/3 rounded-sm opacity-50"
                            style={{ backgroundColor: tokens.colorTextMuted }}
                          />
                          <div
                            className="h-2 w-1/2 rounded-sm opacity-85"
                            style={{ backgroundColor: tokens.colorText }}
                          />
                        </div>
                        <div
                          className="rounded-lg border p-2 flex items-center justify-between gap-1.5"
                          style={{
                            backgroundColor: tokens.colorSurface,
                            borderColor: tokens.colorBorder,
                          }}
                        >
                          <div
                            className="h-1.5 w-1/2 rounded-sm opacity-50"
                            style={{ backgroundColor: tokens.colorTextMuted }}
                          />
                          <div
                            className="h-3.5 w-6 rounded-sm shrink-0"
                            style={{ backgroundColor: tokens.colorPrimary }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </button>

                {/* Metadata & Single Action */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {item.accessType !== 'exclusive' && (
                          <TierBadgeIcon
                            tier={item.requiredTier ?? 'starter'}
                            className="w-4 h-4 shrink-0"
                          />
                        )}
                        <h2 className="text-base font-bold text-slate-900 truncate">
                          {item.name}
                        </h2>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          status === 'active'
                            ? 'text-brand-700'
                            : status === 'coming_soon'
                              ? 'text-slate-500'
                              : 'text-slate-600'
                        }`}
                      >
                        {statusText}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  {isLivePreviewing ? (
                    <button
                      type="button"
                      onClick={() => {
                        clearPreviewTier();
                        showToast('Pratinjau dihentikan, kembali ke tema aktif.');
                      }}
                      className="w-full min-h-10 px-4 rounded-xl border border-brand-200 bg-brand-50/70 text-brand-700 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-brand-50 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Hentikan Pratinjau</span>
                    </button>
                  ) : status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => setPreviewTarget(item)}
                      className="w-full min-h-10 px-4 rounded-xl border border-brand-200 bg-brand-50/70 text-brand-700 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-brand-50 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Sedang Digunakan</span>
                    </button>
                  ) : isUsable ? (
                    <button
                      type="button"
                      disabled={activatingTheme}
                      onClick={() => void handleActivate(item)}
                      className="w-full min-h-10 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {activatingTheme ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : null}
                      <span>Gunakan Tema</span>
                    </button>
                  ) : isPurchasable ? (
                    <button
                      type="button"
                      onClick={() => setPurchaseTarget(item)}
                      className="w-full min-h-10 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      <span className="tabular-nums">
                        Beli Tema · {formatIdrCurrency(item.priceIdr!)}
                      </span>
                    </button>
                  ) : canLivePreview ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewTheme(item.id);
                        showToast(`Pratinjau ${item.name} aktif di seluruh workspace.`);
                      }}
                      className="w-full min-h-10 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Coba Langsung</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreviewTarget(item)}
                      className="w-full min-h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Pratinjau</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ThemePreviewModal
        theme={previewTarget}
        initialMode={colorMode}
        entitlementContext={entitlementContext}
        activeThemeId={activeThemeId}
        activating={activatingTheme}
        onClose={() => setPreviewTarget(null)}
        onActivate={handleActivate}
        onPurchase={(item) => setPurchaseTarget(item)}
      />

      <ThemePurchaseModal
        theme={purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        onActivated={(item) => showToast(`Tema ${item.name} dibeli dan diaktifkan.`)}
      />

      <SuccessToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
