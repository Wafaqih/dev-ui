import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Eye,
  Moon,
  Palette,
  RotateCcw,
  Settings2,
  Sparkles,
  Sun,
  Type,
  X,
} from 'lucide-react';
import { TierThemePreviewGrid } from '@/src/components/TierThemePreviewGrid';
import { THEME_FONT_PRESETS } from '@/src/config/themes';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useAuth } from '@/src/features/auth/AuthContext';
import { useModalFocusTrap } from '@/src/utils/useModalFocusTrap';

interface ThemeCustomizerModalProps {
  open: boolean;
  onClose: () => void;
}

export function ThemeCustomizerModal({
  open,
  onClose,
}: ThemeCustomizerModalProps) {
  const { profile } = useAuth();
  const {
    theme,
    styleTheme,
    fontTheme,
    activeTheme,
    activeThemeId,
    catalogThemes,
    accessibleThemes,
    previewTheme,
    isPreviewMode,
    savingTheme,
    activatingTheme,
    setTheme,
    setFontTheme,
    setActiveTheme,
    setPreviewTheme,
    clearPreviewTier,
    resetTheme,
  } = useTheme();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const supportsLightMode = activeTheme.supportedModes.includes('light');
  const supportsDarkMode = activeTheme.supportedModes.includes('dark');
  const accessibleThemeIds = new Set(accessibleThemes.map((item) => item.id));
  const readyExclusiveThemes = catalogThemes.filter(
    (item) =>
      item.accessType === 'exclusive' &&
      item.status === 'published' &&
      item.isInteractiveReady !== false,
  );

  useModalFocusTrap(open, panelRef, onClose);

  if (!open) return null;

  const isDefault =
    theme === 'light' &&
    styleTheme === 'default' &&
    fontTheme === 'default';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/45 backdrop-blur-[2px] fb-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-customizer-title"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full sm:max-w-3xl max-h-[90vh] sm:max-h-[86vh] bg-white border border-slate-200 rounded-t-[24px] sm:rounded-[20px] shadow-2xl flex flex-col overflow-hidden fb-modal-panel focus:outline-none"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="theme-customizer-title"
                className="text-base sm:text-lg font-bold text-slate-900 leading-snug"
              >
                Tampilan &amp; Tema
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Coba tema paket, atur mode layar, dan pilih jenis huruf.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan tema"
            className="min-w-10 min-h-10 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Tampilan Paket (Pratinjau) */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-600 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Tampilan Paket
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih salah satu untuk mencoba pratinjau langsung di seluruh aplikasi.
                </p>
              </div>
            </div>
            <TierThemePreviewGrid compact />
          </section>

          {readyExclusiveThemes.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Tema Eksklusif
                </h3>
                <span className="text-xs text-slate-500">
                  {readyExclusiveThemes.length} tema siap dicoba
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {readyExclusiveThemes.map((item) => {
                  const previewTokens =
                    theme === 'dark' ? item.tokens.dark : item.tokens.light;
                  const isAccessible = accessibleThemeIds.has(item.id);
                  const isPreviewSelected = previewTheme?.id === item.id;
                  const isSelected = isPreviewMode
                    ? isPreviewSelected
                    : activeThemeId === item.id;
                  const subtitle = isSelected
                    ? isPreviewSelected
                      ? 'Sedang dicoba langsung'
                      : 'Sedang aktif'
                    : isAccessible
                      ? item.headline
                      : 'Klik untuk pratinjau langsung';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={activatingTheme}
                      onClick={() => {
                        if (isAccessible) {
                          void setActiveTheme(item.id);
                        } else if (isPreviewSelected) {
                          clearPreviewTier();
                        } else {
                          setPreviewTheme(item.id);
                        }
                      }}
                      className={`group text-left p-3 rounded-2xl border transition-all cursor-pointer disabled:opacity-60 flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-9 h-9 rounded-xl border shrink-0 flex items-center justify-center"
                          style={{
                            backgroundColor: previewTokens.colorBackground,
                            borderColor: previewTokens.colorBorder,
                          }}
                        >
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: previewTokens.colorPrimary }}
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {subtitle}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-brand-600 border-brand-600 text-white'
                            : 'border-slate-300 bg-white text-slate-500 group-hover:border-slate-400'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Mode Layar */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Mode Layar
              </h3>
              <span className="text-xs text-slate-500">
                {profile
                  ? savingTheme
                    ? 'Menyimpan...'
                    : 'Tersinkron ke akun'
                  : 'Tersimpan di browser'}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Pilih mode layar"
              className="grid grid-cols-2 gap-2.5 p-1 bg-slate-100 border border-slate-200 rounded-xl"
            >
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                disabled={!supportsLightMode}
                onClick={() => void setTheme('light')}
                className={`min-h-11 px-3 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Terang</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'dark'}
                disabled={!supportsDarkMode}
                onClick={() => void setTheme('dark')}
                className={`min-h-11 px-3 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                  theme === 'dark'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="w-4 h-4 text-brand-600 shrink-0" />
                <span>Gelap</span>
              </button>
            </div>
          </section>

          {/* Gaya Huruf (Font) */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-slate-500 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Gaya Huruf (Font)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih pasangan huruf untuk judul dan teks isi di seluruh aplikasi.
                </p>
              </div>
            </div>

            <div
              role="radiogroup"
              aria-label="Pilih gaya huruf"
              className="grid grid-cols-1 gap-2.5"
            >
              {THEME_FONT_PRESETS.map((preset) => {
                const isSelected = fontTheme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => void setFontTheme(preset.id)}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="text-base font-bold text-slate-900"
                          style={{ fontFamily: preset.displayFont }}
                        >
                          {preset.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          · {preset.tag} · {preset.pairLabel}
                        </span>
                      </div>
                      <p
                        className="text-xs text-slate-600 leading-relaxed"
                        style={{ fontFamily: preset.bodyFont }}
                      >
                        {preset.sampleHeading} — {preset.sampleBody}
                      </p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-brand-600 border-brand-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isDefault && !isPreviewMode}
              onClick={() => void resetTheme()}
              className="inline-flex items-center justify-center gap-1.5 px-3 min-h-10 sm:min-h-9 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>
            <Link
              to="/themes"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 px-3 min-h-10 sm:min-h-9 text-xs font-semibold text-brand-700 hover:bg-brand-50 rounded-xl transition-colors whitespace-nowrap"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Katalog Tema</span>
            </Link>
            {profile && (
              <Link
                to="/account#tampilan"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 px-3 min-h-10 sm:min-h-9 text-xs font-semibold text-slate-700 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-colors whitespace-nowrap"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Pengaturan Lanjut</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center px-5 min-h-10 sm:min-h-9 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
