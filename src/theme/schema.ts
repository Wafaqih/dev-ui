import type { ThemeMode } from '@/src/config/themes';
import type {
  ThemeDefinition,
  ThemeSchemaValidationResult,
  ThemeSemanticTokens,
} from '@/src/theme/types';

const REQUIRED_TOKEN_KEYS: ReadonlyArray<keyof ThemeSemanticTokens> = [
  'colorPrimary',
  'colorPrimaryHover',
  'colorPrimaryForeground',
  'colorSecondary',
  'colorAccent',
  'colorBackground',
  'colorSurface',
  'colorSurfaceSubtle',
  'colorSurfaceElevated',
  'colorText',
  'colorTextSecondary',
  'colorTextMuted',
  'colorBorder',
  'colorBorderStrong',
  'colorSuccess',
  'colorWarning',
  'colorDanger',
  'colorInfo',
  'colorFocus',
  'fontSans',
  'fontDisplay',
  'fontMono',
  'radiusXs',
  'radiusSm',
  'radiusMd',
  'radiusLg',
  'radiusXl',
  'shadowCard',
  'shadowElevated',
  'shadowPopover',
  'borderWidth',
  'surfaceOpacity',
  'backdropBlur',
  'cardStyle',
  'motionFast',
  'motionNormal',
  'motionSlow',
  'easingStandard',
  'easingEmphasized',
];

const UNSAFE_CSS_PATTERN =
  /javascript:|expression\s*\(|@import|<script|url\s*\(|behavior\s*:/i;

const VALID_CARD_STYLES = new Set<ThemeSemanticTokens['cardStyle']>([
  'flat',
  'layered',
  'elevated',
  'executive',
]);

const VALID_MODES = new Set<ThemeMode>(['light', 'dark']);
const VALID_VISUAL_TIERS = new Set(['starter', 'plus', 'pro', 'business']);

export function isSafeCssValue(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 240) return false;
  if (UNSAFE_CSS_PATTERN.test(trimmed)) return false;
  if (/[;{}]/.test(trimmed)) return false;
  return true;
}

export function validateThemeTokens(
  tokens: unknown,
  label: string,
  errors: string[],
): tokens is ThemeSemanticTokens {
  if (!tokens || typeof tokens !== 'object') {
    errors.push(`${label}: tokens harus berupa objek.`);
    return false;
  }

  const record = tokens as Record<string, unknown>;
  let valid = true;

  for (const key of REQUIRED_TOKEN_KEYS) {
    const val = record[key];
    if (key === 'cardStyle') {
      if (
        typeof val !== 'string' ||
        !VALID_CARD_STYLES.has(val as ThemeSemanticTokens['cardStyle'])
      ) {
        errors.push(`${label}.${key}: cardStyle tidak valid.`);
        valid = false;
      }
      continue;
    }

    if (!isSafeCssValue(val)) {
      errors.push(`${label}.${key}: nilai token tidak valid atau tidak aman.`);
      valid = false;
    }
  }

  return valid;
}

export function validateThemeDefinition(
  candidate: unknown,
): ThemeSchemaValidationResult {
  const errors: string[] = [];
  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, errors: ['Definisi tema harus berupa objek.'] };
  }

  const theme = candidate as Partial<ThemeDefinition>;

  if (typeof theme.id !== 'string' || !/^[a-z0-9-]+$/.test(theme.id)) {
    errors.push('id tema wajib huruf kecil alfanumerik/hyphen.');
  }
  if (typeof theme.slug !== 'string' || !/^[a-z0-9-]+$/.test(theme.slug)) {
    errors.push('slug tema wajib huruf kecil alfanumerik/hyphen.');
  }
  if (typeof theme.name !== 'string' || !theme.name.trim()) {
    errors.push('name tema wajib diisi.');
  }
  if (typeof theme.version !== 'number' || !Number.isInteger(theme.version) || theme.version < 1) {
    errors.push('version tema minimal 1 (integer).');
  }
  if (
    theme.accessType !== 'default' &&
    theme.accessType !== 'tier' &&
    theme.accessType !== 'exclusive'
  ) {
    errors.push('accessType tema tidak valid.');
  }
  if (theme.accessType === 'tier' && !theme.requiredTier) {
    errors.push('requiredTier wajib diisi untuk tema tier.');
  }
  if (
    theme.status !== 'draft' &&
    theme.status !== 'published' &&
    theme.status !== 'disabled'
  ) {
    errors.push('status tema tidak valid.');
  }
  if (!VALID_VISUAL_TIERS.has(String(theme.visualTier))) {
    errors.push('visualTier adapter tidak valid.');
  }
  if (
    !Array.isArray(theme.supportedModes) ||
    theme.supportedModes.length === 0 ||
    theme.supportedModes.some((mode) => !VALID_MODES.has(mode))
  ) {
    errors.push('supportedModes wajib memiliki minimal satu mode valid.');
  }

  if (!theme.tokens || typeof theme.tokens !== 'object') {
    errors.push('tokens tema wajib tersedia.');
  } else {
    validateThemeTokens(theme.tokens.light, `${theme.id ?? 'theme'}.tokens.light`, errors);
    validateThemeTokens(theme.tokens.dark, `${theme.id ?? 'theme'}.tokens.dark`, errors);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
