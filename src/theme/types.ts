import type { PlanTier } from '@/src/config/plans';
import type { ThemeMode, VisualTier } from '@/src/config/themes';

export type ThemeId = 'starter' | 'plus' | 'pro' | 'business' | (string & {});

export type ThemeAccessType = 'default' | 'tier' | 'exclusive';

export type ThemeStatus = 'draft' | 'published' | 'disabled';

export type ThemeCategory =
  | 'minimal'
  | 'dynamic'
  | 'professional'
  | 'executive'
  | 'editorial'
  | 'expressive'
  | 'productivity';

export type ThemeCompatibilityScope =
  | 'dashboard'
  | 'forms'
  | 'live-sheet'
  | 'take-item'
  | 'recap'
  | 'finance'
  | 'account'
  | 'modals';

export interface ThemeSemanticTokens {
  // Color
  colorPrimary: string;
  colorPrimaryHover: string;
  colorPrimaryForeground: string;
  colorSecondary: string;
  colorAccent: string;
  colorBackground: string;
  colorSurface: string;
  colorSurfaceSubtle: string;
  colorSurfaceElevated: string;
  colorText: string;
  colorTextSecondary: string;
  colorTextMuted: string;
  colorBorder: string;
  colorBorderStrong: string;
  colorSuccess: string;
  colorWarning: string;
  colorDanger: string;
  colorInfo: string;
  colorFocus: string;

  // Typography
  fontSans: string;
  fontDisplay: string;
  fontMono: string;

  // Shape & spacing
  radiusXs: string;
  radiusSm: string;
  radiusMd: string;
  radiusLg: string;
  radiusXl: string;

  // Surface & depth
  shadowCard: string;
  shadowElevated: string;
  shadowPopover: string;
  borderWidth: string;
  surfaceOpacity: string;
  backdropBlur: string;
  cardStyle: 'flat' | 'layered' | 'elevated' | 'executive';

  // Motion
  motionFast: string;
  motionNormal: string;
  motionSlow: string;
  easingStandard: string;
  easingEmphasized: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  slug: string;
  name: string;
  headline: string;
  description: string;
  category: ThemeCategory;
  accessType: ThemeAccessType;
  requiredTier: PlanTier | null;
  priceIdr: number | null;
  status: ThemeStatus;
  version: number;
  previewOrder?: number;
  isInteractiveReady?: boolean;
  supportedModes: readonly ThemeMode[];
  compatibility: readonly ThemeCompatibilityScope[];
  /** Maps onto existing visual engine adapter during phased CSS migration. */
  visualTier: VisualTier;
  tokens: {
    light: ThemeSemanticTokens;
    dark: ThemeSemanticTokens;
  };
}

export type ThemeCatalogStatus =
  | 'active'
  | 'usable'
  | 'tier_locked'
  | 'owned'
  | 'unowned'
  | 'coming_soon';

export interface ThemeEntitlementContext {
  effectiveTier: PlanTier;
  ownedThemeIds?: readonly string[];
  grantedThemeIds?: readonly string[];
}

export type ThemeAccessReason =
  | 'default_theme'
  | 'tier_entitled'
  | 'owned_exclusive'
  | 'admin_granted'
  | 'theme_not_published'
  | 'tier_required'
  | 'ownership_required';

export interface ThemeAccessDecision {
  allowed: boolean;
  reason: ThemeAccessReason;
}

export type ThemeResolutionReason =
  | 'active_valid'
  | 'default_for_tier'
  | 'fallback_not_found'
  | 'fallback_not_published'
  | 'fallback_unauthorized'
  | 'fallback_schema_invalid';

export interface ThemeResolutionResult {
  theme: ThemeDefinition;
  requestedThemeId: string | null;
  resolvedMode: ThemeMode;
  modeAdjusted: boolean;
  usedFallback: boolean;
  reason: ThemeResolutionReason;
}

export interface ThemeSchemaValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ThemeEntitlementsState {
  effectiveTier: PlanTier;
  requestedThemeId: string | null;
  activeThemeId: ThemeId;
  resolvedMode: ThemeMode;
  usedFallback: boolean;
  resolutionReason: ThemeResolutionReason;
  ownedThemeIds: string[];
  grantedThemeIds: string[];
  accessibleThemeIds: string[];
  catalog: ThemeDefinition[];
}

export type ThemePurchaseTransactionStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refunded'
  | 'cancelled';

export interface ThemePurchaseTransaction {
  id: string;
  referenceId: string;
  uid: string;
  themeId: string;
  themeName: string;
  themeSlug: string;
  themeVersion: number;
  baseAmount: number;
  amount: number;
  currency: string;
  channelCode: string;
  trxId: string | null;
  status: ThemePurchaseTransactionStatus;
  qrString: string | null;
  payUrl: string | null;
  failureReason: string | null;
  expiresAtMs: number | null;
  paidAtMs: number | null;
  entitlementGrantedAtMs: number | null;
  refundedAtMs: number | null;
  createdAtMs: number;
  updatedAtMs: number;
}

