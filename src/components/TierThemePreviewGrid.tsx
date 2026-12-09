import { Check, Eye } from 'lucide-react';
import { TierBadgeIcon } from '@/src/components/TierBadgeIcon';
import type { PlanTier } from '@/src/config/plans';
import { TIER_THEME_PREVIEWS } from '@/src/config/themes';
import { useTheme } from '@/src/contexts/ThemeContext';

interface TierThemePreviewGridProps {
  onSelectTier?: (
    tier: PlanTier,
    isReturningToOwn: boolean,
    isDirectActivation?: boolean,
  ) => void;
  onError?: (message: string) => void;
  compact?: boolean;
}

export function TierThemePreviewGrid({
  onSelectTier,
  onError,
  compact = false,
}: TierThemePreviewGridProps) {
  const {
    theme,
    effectiveTier,
    activeThemeId,
    accessibleThemes,
    previewTier,
    isPreviewMode,
    activatingTheme,
    setActiveTheme,
    setPreviewTier,
    clearPreviewTier,
  } = useTheme();

  const accessibleThemeIds = new Set(accessibleThemes.map((item) => item.id));

  const handleSelect = async (planTier: PlanTier, visualThemeId: string) => {
    if (activatingTheme) return;
    const isAccessible = accessibleThemeIds.has(visualThemeId);
    const returningToOwn = planTier === effectiveTier;

    if (isAccessible) {
      const result = await setActiveTheme(returningToOwn ? null : visualThemeId);
      if (!result.ok) {
        if (result.error) onError?.(result.error);
        return;
      }
      onSelectTier?.(planTier, returningToOwn, true);
      return;
    }

    if (returningToOwn) {
      clearPreviewTier();
    } else {
      setPreviewTier(planTier);
    }
    onSelectTier?.(planTier, returningToOwn, false);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Pilih tema tampilan workspace"
      className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
    >
      {TIER_THEME_PREVIEWS.map((preset) => {
        const palette =
          theme === 'dark' ? preset.darkPreview : preset.lightPreview;
        const isOwnTier = preset.planTier === effectiveTier;
        const isAccessible = accessibleThemeIds.has(preset.visualTier);
        const isSelected = isPreviewMode
          ? previewTier === preset.planTier
          : activeThemeId === preset.visualTier;

        const statusLabel = isSelected
          ? isPreviewMode
            ? 'Sedang Dicoba'
            : 'Aktif'
          : isAccessible
            ? isOwnTier
              ? 'Bawaan Paket'
              : 'Tersedia'
            : !preset.themeAvailable
              ? 'Segera Hadir'
              : 'Pratinjau';

        return (
          <button
            key={preset.planTier}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={activatingTheme}
            onClick={() => void handleSelect(preset.planTier, preset.visualTier)}
            className={`group text-left rounded-2xl border transition-all cursor-pointer disabled:opacity-65 flex flex-col justify-between overflow-hidden ${
              compact ? 'p-3.5 gap-3' : 'p-4 gap-3.5'
            } ${
              isSelected
                ? 'border-brand-600 bg-brand-50/35 ring-2 ring-brand-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            {/* Miniature Workspace Preview */}
            <div
              aria-hidden="true"
              className="w-full rounded-xl border overflow-hidden p-2.5 flex gap-2"
              style={{
                backgroundColor: palette.canvas,
                borderColor: palette.border,
              }}
            >
              {/* Mini Sidebar */}
              <div
                className="w-9 shrink-0 rounded-lg border p-1.5 flex flex-col gap-1.5"
                style={{
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                }}
              >
                <div
                  className="h-2 rounded-sm"
                  style={{ backgroundColor: palette.accent }}
                />
                <div
                  className="h-1.5 w-4/5 rounded-sm opacity-75"
                  style={{ backgroundColor: palette.muted }}
                />
                <div
                  className="h-1.5 w-3/5 rounded-sm opacity-60"
                  style={{ backgroundColor: palette.border }}
                />
              </div>

              {/* Mini Main Viewport */}
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div
                  className="h-7 rounded-lg px-2 flex items-center justify-between"
                  style={{ background: palette.heroBg }}
                >
                  <div className="h-1.5 w-12 rounded-sm bg-white/80" />
                  <div
                    className="h-3.5 w-8 rounded-md"
                    style={{
                      backgroundColor:
                        preset.visualTier === 'business'
                          ? '#d6ae55'
                          : '#ffffff',
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div
                    className="rounded-lg border p-1.5 space-y-1"
                    style={{
                      backgroundColor: palette.surface,
                      borderColor: palette.border,
                    }}
                  >
                    <div
                      className="h-1.5 w-2/3 rounded-sm"
                      style={{ backgroundColor: palette.textMuted, opacity: 0.45 }}
                    />
                    <div
                      className="h-2 w-1/2 rounded-sm"
                      style={{ backgroundColor: palette.textPrimary, opacity: 0.8 }}
                    />
                  </div>
                  <div
                    className="rounded-lg border p-1.5 flex items-center justify-between gap-1"
                    style={{
                      backgroundColor: palette.surface,
                      borderColor: palette.border,
                    }}
                  >
                    <div
                      className="h-1.5 w-1/2 rounded-sm"
                      style={{ backgroundColor: palette.textMuted, opacity: 0.45 }}
                    />
                    <div
                      className="h-3 w-6 rounded-sm shrink-0"
                      style={{ backgroundColor: palette.accent }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Tier Meta */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <TierBadgeIcon
                    tier={preset.planTier}
                    className="w-4 h-4 shrink-0"
                  />
                  <span className="text-sm font-bold text-slate-900">
                    {preset.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    · {statusLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {preset.description}
                </p>
              </div>

              <span
                className={`w-6 h-6 rounded-full border inline-flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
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
            </div>
          </button>
        );
      })}
    </div>
  );
}
