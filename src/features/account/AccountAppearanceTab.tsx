import {
  Check,
  CheckCircle2,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Type,
} from 'lucide-react';
import {
  getThemeColorPreset,
  getThemeFontPreset,
  THEME_COLOR_PRESETS,
  THEME_FONT_PRESETS,
} from '@/src/config/themes';
import { useTheme } from '@/src/contexts/ThemeContext';

interface AccountAppearanceTabProps {
  onThemeSaved?: (message: string) => void;
}

export function AccountAppearanceTab({
  onThemeSaved,
}: AccountAppearanceTabProps) {
  const {
    theme,
    colorTheme,
    fontTheme,
    savingTheme,
    setTheme,
    setColorTheme,
    setFontTheme,
    resetTheme,
  } = useTheme();

  const activeColor = getThemeColorPreset(colorTheme);
  const activeFont = getThemeFontPreset(fontTheme);
  const isDefault =
    theme === 'light' && colorTheme === 'default' && fontTheme === 'default';

  const handleReset = async () => {
    await resetTheme();
    onThemeSaved?.('Tampilan dikembalikan ke tema default Forbuz.');
  };

  return (
    <div
      id="account-panel-tampilan"
      role="tabpanel"
      aria-labelledby="account-tab-tampilan"
      className="space-y-6 fb-panel-enter"
    >
      {/* Live Preview Banner */}
      <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pratinjau Tema Aktif
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {activeColor.name} · {activeFont.name} · Mode{' '}
              {theme === 'dark' ? 'Gelap' : 'Terang'}
              {savingTheme ? ' · Menyimpan...' : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={isDefault || savingTheme}
            onClick={() => void handleReset()}
            className="inline-flex items-center justify-center gap-1.5 px-4 min-h-11 sm:min-h-9 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ke Default
          </button>
        </div>

        {/* Realistic Preview Canvas */}
        <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-medium text-brand-700">
                  Ringkasan Kampanye · Pratinjau Langsung
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Peluncuran Produk Musiman
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Tampilan judul, isi teks, angka metrik, dan tombol aksi mengikuti tema pilihan Anda.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-200 rounded-xl">
                  <Sparkles className="w-3.5 h-3.5" />
                  Aktif
                </span>
                <span className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-brand-600 rounded-xl shadow-xs">
                  Simpan Perubahan
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200/70">
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
                <p className="text-xs text-slate-500">Respons Masuk</p>
                <p className="mt-1 text-lg font-bold text-slate-900 font-mono tabular-nums">
                  148 / 200
                </p>
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
                <p className="text-xs text-slate-500">Dana Terkelola</p>
                <p className="mt-1 text-lg font-bold text-brand-600 font-mono tabular-nums">
                  Rp 12.450.000
                </p>
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
                <p className="text-xs text-slate-500">Status Review</p>
                <p className="mt-1 text-sm font-semibold text-emerald-600 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Disetujui</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mode Layar */}
      <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Mode Layar</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Pilih mode terang untuk suasana cerah atau mode gelap yang nyaman saat malam hari.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Pilih mode layar"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <button
            type="button"
            role="radio"
            aria-checked={theme === 'light'}
            onClick={() => void setTheme('light')}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
              theme === 'light'
                ? 'border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">Mode Terang</p>
                <p className="text-xs text-slate-500">
                  Permukaan bersih dengan kontras cerah untuk bekerja di siang hari.
                </p>
              </div>
            </div>
            {theme === 'light' && (
              <span className="w-5 h-5 rounded-full bg-brand-600 text-white inline-flex items-center justify-center shrink-0">
                <Check className="w-3 h-3" />
              </span>
            )}
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={theme === 'dark'}
            onClick={() => void setTheme('dark')}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
              theme === 'dark'
                ? 'border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
                <Moon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">Mode Gelap</p>
                <p className="text-xs text-slate-500">
                  Mengurangi silau layar dan menjaga fokus di ruangan redup.
                </p>
              </div>
            </div>
            {theme === 'dark' && (
              <span className="w-5 h-5 rounded-full bg-brand-600 text-white inline-flex items-center justify-center shrink-0">
                <Check className="w-3 h-3" />
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Tema Warna */}
      <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Tema Warna
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pilih palet warna yang paling sesuai dengan karakter kerja atau suasana tim Anda.
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Pilih tema warna"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          {THEME_COLOR_PRESETS.map((preset) => {
            const isSelected = colorTheme === preset.id;
            const canvasColor =
              theme === 'dark'
                ? preset.swatches.canvasDark
                : preset.swatches.canvasLight;

            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => void setColorTheme(preset.id)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    aria-hidden="true"
                    className="w-12 h-12 rounded-xl border border-black/10 overflow-hidden shrink-0 flex flex-col shadow-xs"
                    style={{ backgroundColor: canvasColor }}
                  >
                    <div
                      className="h-5 w-full"
                      style={{ backgroundColor: preset.swatches.primary }}
                    />
                    <div className="flex-1 flex items-center gap-1 px-1.5">
                      <span
                        className="w-4 h-2.5 rounded-sm"
                        style={{ backgroundColor: preset.swatches.accent }}
                      />
                      <span
                        className="w-4 h-2.5 rounded-sm border border-black/10"
                        style={{ backgroundColor: preset.swatches.soft }}
                      />
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-brand-600 text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900">
                      {preset.name}
                    </span>
                    <span className="text-xs text-slate-500">· {preset.tag}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Gaya Huruf (Font) */}
      <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
            <Type className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Gaya Huruf (Font)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Setiap pasangan font dikurasi agar judul berkarakter sekaligus nyaman dibaca di tabel dan formulir.
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Pilih gaya huruf"
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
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
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-base font-bold text-slate-900"
                      style={{ fontFamily: preset.displayFont }}
                    >
                      {preset.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      · {preset.tag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{preset.pairLabel}</p>
                  <p
                    className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1 border-t border-slate-100"
                    style={{ fontFamily: preset.bodyFont }}
                  >
                    {preset.sampleHeading} — {preset.sampleBody}
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border inline-flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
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
  );
}
