import type { PlanTier } from '@/src/config/plans';

export type VisualTier = 'starter' | 'plus' | 'pro' | 'business';

export function resolveVisualTier(tier: PlanTier): VisualTier | null {
  if (tier === 'starter') return 'starter';
  if (tier === 'pic') return 'plus';
  if (tier === 'creator') return 'pro';
  if (tier === 'agency') return 'business';
  return null;
}

export function resolvePreviewVisualTier(tier: PlanTier): VisualTier {
  if (tier === 'pic') return 'plus';
  if (tier === 'creator') return 'pro';
  if (tier === 'agency') return 'business';
  return 'starter';
}

export interface TierThemePreviewPreset {
  planTier: PlanTier;
  visualTier: VisualTier;
  name: string;
  headline: string;
  description: string;
  themeAvailable: boolean;
  lightPreview: {
    canvas: string;
    surface: string;
    muted: string;
    accent: string;
    accentText: string;
    border: string;
    textPrimary: string;
    textMuted: string;
    heroBg: string;
  };
  darkPreview: {
    canvas: string;
    surface: string;
    muted: string;
    accent: string;
    accentText: string;
    border: string;
    textPrimary: string;
    textMuted: string;
    heroBg: string;
  };
}

export const TIER_THEME_PREVIEWS: readonly TierThemePreviewPreset[] = [
  {
    planTier: 'starter',
    visualTier: 'starter',
    name: 'Starter',
    headline: 'Tenang & fokus',
    description: 'Kanvas abu-abu bersih dengan aksen netral agar mudah dipindai.',
    themeAvailable: true,
    lightPreview: {
      canvas: '#f8fafc',
      surface: '#ffffff',
      muted: '#f1f5f9',
      accent: '#475569',
      accentText: '#ffffff',
      border: '#e2e8f0',
      textPrimary: '#0f172a',
      textMuted: '#64748b',
      heroBg: '#334155',
    },
    darkPreview: {
      canvas: '#0b1120',
      surface: '#0f172a',
      muted: '#1e293b',
      accent: '#475569',
      accentText: '#ffffff',
      border: '#263348',
      textPrimary: '#f1f5f9',
      textMuted: '#94a3b8',
      heroBg: '#1e293b',
    },
  },
  {
    planTier: 'pic',
    visualTier: 'plus',
    name: 'Plus',
    headline: 'Segar & dinamis',
    description: 'Nuansa mint-emerald lembut dengan elevasi kartu halus dan shimmer aktif.',
    themeAvailable: true,
    lightPreview: {
      canvas: '#f5fbf8',
      surface: '#ffffff',
      muted: '#ecfdf5',
      accent: '#047857',
      accentText: '#ffffff',
      border: '#dcefe5',
      textPrimary: '#10251d',
      textMuted: '#586c62',
      heroBg: 'linear-gradient(135deg, #047857 0%, #065f46 100%)',
    },
    darkPreview: {
      canvas: '#07130f',
      surface: '#0b1b15',
      muted: '#143227',
      accent: '#047857',
      accentText: '#ffffff',
      border: '#1b3a2e',
      textPrimary: '#ecfdf5',
      textMuted: '#93b0a2',
      heroBg: 'linear-gradient(135deg, #065f46 0%, #064e3b 100%)',
    },
  },
  {
    planTier: 'creator',
    visualTier: 'pro',
    name: 'Pro',
    headline: 'Premium & profesional',
    description: 'Kanvas biru sejuk, hero gradien blue-indigo, permukaan berlapis, dan interaksi presisi.',
    themeAvailable: true,
    lightPreview: {
      canvas: '#f4f7ff',
      surface: '#ffffff',
      muted: '#eef4ff',
      accent: '#1d4ed8',
      accentText: '#ffffff',
      border: '#e1eaf8',
      textPrimary: '#111827',
      textMuted: '#5a6b82',
      heroBg: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 52%, #4338ca 100%)',
    },
    darkPreview: {
      canvas: '#060b18',
      surface: '#0b1426',
      muted: '#162747',
      accent: '#2563eb',
      accentText: '#ffffff',
      border: '#1d3158',
      textPrimary: '#f1f5ff',
      textMuted: '#94aad1',
      heroBg: 'linear-gradient(135deg, #1d4ed8 0%, #3730a3 100%)',
    },
  },
  {
    planTier: 'agency',
    visualTier: 'business',
    name: 'Business',
    headline: 'Tenang, tegas & berwibawa',
    description: 'Lapisan navy gelap berstruktur, aksen champagne selektif, dan ketegasan tipografi eksekutif.',
    themeAvailable: true,
    lightPreview: {
      canvas: '#f7f5f0',
      surface: '#ffffff',
      muted: '#f1ede4',
      accent: '#161c29',
      accentText: '#f4f1e8',
      border: '#e4dec9',
      textPrimary: '#111827',
      textMuted: '#5c626e',
      heroBg: 'linear-gradient(145deg, #191f2b 0%, #141925 58%, #10141d 100%)',
    },
    darkPreview: {
      canvas: '#10141d',
      surface: '#191f2b',
      muted: '#293346',
      accent: '#d6ae55',
      accentText: '#10141d',
      border: '#343d4d',
      textPrimary: '#f4f1e8',
      textMuted: '#95a0b2',
      heroBg: 'linear-gradient(145deg, #191f2b 0%, #141925 58%, #10141d 100%)',
    },
  },
] as const;

export type ThemeMode = 'light' | 'dark';

export type ThemeStyleId = 'default';

export type ThemeFontId =
  | 'default'
  | 'editorial'
  | 'humanist'
  | 'geometric'
  | 'classic';

export interface UserThemeSettings {
  mode: ThemeMode;
  style: ThemeStyleId;
  font: ThemeFontId;
}

export const DEFAULT_THEME_SETTINGS: UserThemeSettings = {
  mode: 'light',
  style: 'default',
  font: 'default',
};

export interface ThemeStylePreset {
  id: ThemeStyleId;
  name: string;
  tag: string;
  description: string;
  recommendedMode: ThemeMode;
  preview: {
    bgLight: string;
    bgDark: string;
    surfaceLight: string;
    surfaceDark: string;
    accent: string;
    secondaryAccent?: string;
    borderLight: string;
    borderDark: string;
    radiusPx: string;
    glow: string;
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

export const THEME_STYLE_PRESETS: readonly ThemeStylePreset[] = [
  {
    id: 'default',
    name: 'Default Forbuz',
    tag: 'Standar',
    description:
      'Tampilan SaaS bersih dan profesional dengan sudut membulat lembut serta bayangan halus.',
    recommendedMode: 'light',
    preview: {
      bgLight: '#f8fafc',
      bgDark: '#0b1120',
      surfaceLight: '#ffffff',
      surfaceDark: '#0f172a',
      accent: '#0063ff',
      borderLight: '#e2e8f0',
      borderDark: '#263348',
      radiusPx: '8px',
      glow: 'none',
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
const VALID_STYLES = new Set<ThemeStyleId>(
  THEME_STYLE_PRESETS.map((preset) => preset.id),
);
const VALID_FONTS = new Set<ThemeFontId>(
  THEME_FONT_PRESETS.map((preset) => preset.id),
);

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && VALID_MODES.has(value as ThemeMode);
}

export function isValidThemeStyleId(value: unknown): value is ThemeStyleId {
  return typeof value === 'string' && VALID_STYLES.has(value as ThemeStyleId);
}

export function isValidThemeFontId(value: unknown): value is ThemeFontId {
  return typeof value === 'string' && VALID_FONTS.has(value as ThemeFontId);
}

export function parseThemePreference(raw: unknown): UserThemeSettings {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === 'dark' || trimmed === 'light') {
      return { mode: trimmed, style: 'default', font: 'default' };
    }
    const parts = trimmed.split('|');
    const mode = isValidThemeMode(parts[0]) ? parts[0] : 'light';
    if (parts.length >= 4) {
      const font = isValidThemeFontId(parts[2]) ? parts[2] : 'default';
      const style = isValidThemeStyleId(parts[3]) ? parts[3] : 'default';
      return { mode, style, font };
    }
    const style = isValidThemeStyleId(parts[1]) ? parts[1] : 'default';
    const font = isValidThemeFontId(parts[2]) ? parts[2] : 'default';
    return { mode, style, font };
  }
  return { ...DEFAULT_THEME_SETTINGS };
}

export function encodeThemePreference(settings: UserThemeSettings): string {
  const mode: ThemeMode = isValidThemeMode(settings.mode) ? settings.mode : 'light';
  const style: ThemeStyleId = isValidThemeStyleId(settings.style)
    ? settings.style
    : 'default';
  const font: ThemeFontId = isValidThemeFontId(settings.font)
    ? settings.font
    : 'default';

  if (style === 'default' && font === 'default') {
    return mode;
  }
  return `${mode}|${style}|${font}`;
}

export function getThemeStylePreset(id: ThemeStyleId): ThemeStylePreset {
  return (
    THEME_STYLE_PRESETS.find((preset) => preset.id === id) ??
    THEME_STYLE_PRESETS[0]
  );
}

export function getThemeFontPreset(id: ThemeFontId): ThemeFontPreset {
  return (
    THEME_FONT_PRESETS.find((preset) => preset.id === id) ??
    THEME_FONT_PRESETS[0]
  );
}
