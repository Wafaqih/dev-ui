export type ThemeMode = 'light' | 'dark';

export type ThemeColorId =
  | 'default'
  | 'feminine'
  | 'lavender'
  | 'sage'
  | 'warm'
  | 'indigo'
  | 'ocean';

export type ThemeFontId =
  | 'default'
  | 'editorial'
  | 'humanist'
  | 'geometric'
  | 'classic';

export interface UserThemeSettings {
  mode: ThemeMode;
  color: ThemeColorId;
  font: ThemeFontId;
}

export const DEFAULT_THEME_SETTINGS: UserThemeSettings = {
  mode: 'light',
  color: 'default',
  font: 'default',
};

export interface ThemeColorPreset {
  id: ThemeColorId;
  name: string;
  tag: string;
  description: string;
  swatches: {
    primary: string;
    soft: string;
    accent: string;
    canvasLight: string;
    canvasDark: string;
  };
}

export interface ThemeFontPreset {
  id: ThemeFontId;
  name: string;
  tag: string;
  description: string;
  displayFont: string;
  bodyFont: string;
  pairLabel: string;
  sampleHeading: string;
  sampleBody: string;
}

export const THEME_COLOR_PRESETS: readonly ThemeColorPreset[] = [
  {
    id: 'default',
    name: 'Biru Forbuz',
    tag: 'Default',
    description: 'Identitas biru profesional yang bersih, tenang, dan fokus.',
    swatches: {
      primary: '#0063ff',
      soft: '#eff6ff',
      accent: '#019ffd',
      canvasLight: '#f8fafc',
      canvasDark: '#0b1120',
    },
  },
  {
    id: 'feminine',
    name: 'Rose Feminis',
    tag: 'Feminis',
    description: 'Nuansa blush & rose lembut yang anggun, hangat, dan tetap rapi.',
    swatches: {
      primary: '#c81e64',
      soft: '#fdf2f8',
      accent: '#ec4899',
      canvasLight: '#fdf7fa',
      canvasDark: '#170e17',
    },
  },
  {
    id: 'lavender',
    name: 'Lavender Soft',
    tag: 'Kreatif',
    description: 'Aksen ungu lavender yang halus dan modern untuk kerja kreatif.',
    swatches: {
      primary: '#6d28d9',
      soft: '#f5f3ff',
      accent: '#8b5cf6',
      canvasLight: '#f9f8fe',
      canvasDark: '#120f1e',
    },
  },
  {
    id: 'sage',
    name: 'Sage Alami',
    tag: 'Tenang',
    description: 'Hijau botani yang segar, seimbang, dan nyaman di mata.',
    swatches: {
      primary: '#047857',
      soft: '#ecfdf5',
      accent: '#10b981',
      canvasLight: '#f5faf7',
      canvasDark: '#0a1612',
    },
  },
  {
    id: 'warm',
    name: 'Terracotta Hangat',
    tag: 'Hangat',
    description: 'Sentuhan amber & terracotta yang ramah dan bernuansa editorial.',
    swatches: {
      primary: '#c2410c',
      soft: '#fff7ed',
      accent: '#f97316',
      canvasLight: '#fbf8f4',
      canvasDark: '#17110d',
    },
  },
  {
    id: 'indigo',
    name: 'Royal Indigo',
    tag: 'Fokus',
    description: 'Indigo tegas dengan kontras tajam untuk alur kerja intensif.',
    swatches: {
      primary: '#4338ca',
      soft: '#eef2ff',
      accent: '#6366f1',
      canvasLight: '#f7f8fc',
      canvasDark: '#0c0f1e',
    },
  },
  {
    id: 'ocean',
    name: 'Teal Ocean',
    tag: 'Segar',
    description: 'Paduan biru-hijau laut yang jernih, ringan, dan dinamis.',
    swatches: {
      primary: '#0f766e',
      soft: '#f0fdfa',
      accent: '#14b8a6',
      canvasLight: '#f4fbfa',
      canvasDark: '#091617',
    },
  },
] as const;

export const THEME_FONT_PRESETS: readonly ThemeFontPreset[] = [
  {
    id: 'default',
    name: 'Modern SaaS',
    tag: 'Default',
    description: 'Tipografi standar Forbuz yang seimbang dan mudah dipindai.',
    displayFont: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    bodyFont: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    pairLabel: 'Plus Jakarta Sans + DM Sans',
    sampleHeading: 'Ringkasan Kampanye',
    sampleBody: 'Kelola formulir, tim, dan keuangan dengan lebih tenang.',
  },
  {
    id: 'editorial',
    name: 'Editorial Anggun',
    tag: 'Elegan',
    description: 'Judul serif klasik yang feminin dipadukan isi sans-serif yang bersih.',
    displayFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    pairLabel: 'Playfair Display + Plus Jakarta Sans',
    sampleHeading: 'Ringkasan Kampanye',
    sampleBody: 'Kelola formulir, tim, dan keuangan dengan lebih tenang.',
  },
  {
    id: 'humanist',
    name: 'Humanis Hangat',
    tag: 'Ramah',
    description: 'Bentuk huruf membulat yang lembut, bersahabat, dan ringan dibaca.',
    displayFont: '"Outfit", ui-sans-serif, system-ui, sans-serif',
    bodyFont: '"Nunito", ui-sans-serif, system-ui, sans-serif',
    pairLabel: 'Outfit + Nunito',
    sampleHeading: 'Ringkasan Kampanye',
    sampleBody: 'Kelola formulir, tim, dan keuangan dengan lebih tenang.',
  },
  {
    id: 'geometric',
    name: 'Geometris Tegas',
    tag: 'Kontemporer',
    description: 'Karakter modern yang berenergi dengan keterbacaan presisi.',
    displayFont: '"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif',
    bodyFont: '"Manrope", ui-sans-serif, system-ui, sans-serif',
    pairLabel: 'Bricolage Grotesque + Manrope',
    sampleHeading: 'Ringkasan Kampanye',
    sampleBody: 'Kelola formulir, tim, dan keuangan dengan lebih tenang.',
  },
  {
    id: 'classic',
    name: 'Klasik Serif',
    tag: 'Editorial',
    description: 'Nuansa sastra dan dokumen formal yang nyaman untuk membaca data.',
    displayFont: '"Fraunces", Georgia, serif',
    bodyFont: '"Source Serif 4", Georgia, serif',
    pairLabel: 'Fraunces + Source Serif 4',
    sampleHeading: 'Ringkasan Kampanye',
    sampleBody: 'Kelola formulir, tim, dan keuangan dengan lebih tenang.',
  },
] as const;

const VALID_MODES = new Set<ThemeMode>(['light', 'dark']);
const VALID_COLORS = new Set<ThemeColorId>(
  THEME_COLOR_PRESETS.map((preset) => preset.id),
);
const VALID_FONTS = new Set<ThemeFontId>(
  THEME_FONT_PRESETS.map((preset) => preset.id),
);

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && VALID_MODES.has(value as ThemeMode);
}

export function isValidThemeColorId(value: unknown): value is ThemeColorId {
  return typeof value === 'string' && VALID_COLORS.has(value as ThemeColorId);
}

export function isValidThemeFontId(value: unknown): value is ThemeFontId {
  return typeof value === 'string' && VALID_FONTS.has(value as ThemeFontId);
}

export function parseThemePreference(raw: unknown): UserThemeSettings {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === 'dark' || trimmed === 'light') {
      return { mode: trimmed, color: 'default', font: 'default' };
    }
    const parts = trimmed.split('|');
    const mode = isValidThemeMode(parts[0]) ? parts[0] : 'light';
    const color = isValidThemeColorId(parts[1]) ? parts[1] : 'default';
    const font = isValidThemeFontId(parts[2]) ? parts[2] : 'default';
    return { mode, color, font };
  }
  return { ...DEFAULT_THEME_SETTINGS };
}

export function encodeThemePreference(settings: UserThemeSettings): string {
  const mode: ThemeMode = isValidThemeMode(settings.mode) ? settings.mode : 'light';
  const color: ThemeColorId = isValidThemeColorId(settings.color)
    ? settings.color
    : 'default';
  const font: ThemeFontId = isValidThemeFontId(settings.font)
    ? settings.font
    : 'default';

  if (color === 'default' && font === 'default') {
    return mode;
  }
  return `${mode}|${color}|${font}`;
}

export function getThemeColorPreset(id: ThemeColorId): ThemeColorPreset {
  return (
    THEME_COLOR_PRESETS.find((preset) => preset.id === id) ??
    THEME_COLOR_PRESETS[0]
  );
}

export function getThemeFontPreset(id: ThemeFontId): ThemeFontPreset {
  return (
    THEME_FONT_PRESETS.find((preset) => preset.id === id) ??
    THEME_FONT_PRESETS[0]
  );
}
