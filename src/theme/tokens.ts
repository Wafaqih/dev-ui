import type { ThemeMode } from '@/src/config/themes';
import { isSafeCssValue, validateThemeDefinition } from '@/src/theme/schema';
import type { ThemeDefinition, ThemeSemanticTokens } from '@/src/theme/types';

export const THEME_TOKENS_STYLE_ID = 'fb-theme-tokens';

export function toSemanticCssVariables(
  tokens: ThemeSemanticTokens,
): Record<string, string> {
  return {
    '--theme-color-primary': tokens.colorPrimary,
    '--theme-color-primary-hover': tokens.colorPrimaryHover,
    '--theme-color-primary-foreground': tokens.colorPrimaryForeground,
    '--theme-color-secondary': tokens.colorSecondary,
    '--theme-color-accent': tokens.colorAccent,
    '--theme-color-background': tokens.colorBackground,
    '--theme-color-surface': tokens.colorSurface,
    '--theme-color-surface-subtle': tokens.colorSurfaceSubtle,
    '--theme-color-surface-elevated': tokens.colorSurfaceElevated,
    '--theme-color-text': tokens.colorText,
    '--theme-color-text-secondary': tokens.colorTextSecondary,
    '--theme-color-text-muted': tokens.colorTextMuted,
    '--theme-color-border': tokens.colorBorder,
    '--theme-color-border-strong': tokens.colorBorderStrong,
    '--theme-color-success': tokens.colorSuccess,
    '--theme-color-warning': tokens.colorWarning,
    '--theme-color-danger': tokens.colorDanger,
    '--theme-color-info': tokens.colorInfo,
    '--theme-color-focus': tokens.colorFocus,
    '--theme-font-sans': tokens.fontSans,
    '--theme-font-display': tokens.fontDisplay,
    '--theme-font-mono': tokens.fontMono,
    '--theme-radius-xs': tokens.radiusXs,
    '--theme-radius-sm': tokens.radiusSm,
    '--theme-radius-md': tokens.radiusMd,
    '--theme-radius-lg': tokens.radiusLg,
    '--theme-radius-xl': tokens.radiusXl,
    '--theme-shadow-card': tokens.shadowCard,
    '--theme-shadow-elevated': tokens.shadowElevated,
    '--theme-shadow-popover': tokens.shadowPopover,
    '--theme-border-width': tokens.borderWidth,
    '--theme-surface-opacity': tokens.surfaceOpacity,
    '--theme-backdrop-blur': tokens.backdropBlur,
    '--theme-card-style': tokens.cardStyle,
    '--theme-motion-fast': tokens.motionFast,
    '--theme-motion-normal': tokens.motionNormal,
    '--theme-motion-slow': tokens.motionSlow,
    '--theme-easing-standard': tokens.easingStandard,
    '--theme-easing-emphasized': tokens.easingEmphasized,
  };
}

export function buildThemeTokenStyleText(
  theme: ThemeDefinition,
  mode: ThemeMode,
): string {
  const validation = validateThemeDefinition(theme);
  if (!validation.valid) {
    return '';
  }

  const resolvedMode = theme.supportedModes.includes(mode)
    ? mode
    : theme.supportedModes[0] ?? 'light';
  const modeTokens =
    resolvedMode === 'dark' ? theme.tokens.dark : theme.tokens.light;
  const vars = toSemanticCssVariables(modeTokens);

  const safeDeclarations = Object.entries(vars)
    .filter(([, value]) => isSafeCssValue(value))
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');

  if (!safeDeclarations) return '';

  return [
    `html[data-forbuz-theme="${theme.id}"][data-tier-scope="internal"] {`,
    safeDeclarations,
    '}',
  ].join('\n');
}

export function syncThemeTokensStyleElement(
  theme: ThemeDefinition,
  mode: ThemeMode,
): void {
  if (typeof document === 'undefined') return;
  const head = document.head ?? document.documentElement;
  if (!head) return;

  const cssText = buildThemeTokenStyleText(theme, mode);
  let styleEl = document.getElementById(
    THEME_TOKENS_STYLE_ID,
  ) as HTMLStyleElement | null;

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = THEME_TOKENS_STYLE_ID;
    head.appendChild(styleEl);
  }

  if (styleEl.textContent !== cssText) {
    styleEl.textContent = cssText;
  }
}
