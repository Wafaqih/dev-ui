import { PLAN_TIER_RANK, type PlanTier } from '@/src/config/plans';
import type { ThemeMode } from '@/src/config/themes';
import {
  getDefaultTheme,
  getThemeById,
  THEME_REGISTRY,
} from '@/src/theme/registry';
import { validateThemeDefinition } from '@/src/theme/schema';
import type {
  ThemeAccessDecision,
  ThemeCatalogStatus,
  ThemeDefinition,
  ThemeEntitlementContext,
  ThemeId,
  ThemeResolutionResult,
} from '@/src/theme/types';

export function getDefaultThemeIdForTier(effectiveTier: PlanTier): ThemeId {
  switch (effectiveTier) {
    case 'pic':
      return 'plus';
    case 'creator':
      return 'pro';
    case 'agency':
      return 'business';
    case 'starter':
    default:
      return 'starter';
  }
}

export function isThemeActivatable(theme: ThemeDefinition): boolean {
  return (
    theme.status === 'published' &&
    theme.isInteractiveReady !== false &&
    validateThemeDefinition(theme).valid
  );
}

export function canAccessTheme(
  theme: ThemeDefinition,
  ctx: ThemeEntitlementContext,
): ThemeAccessDecision {
  if (theme.status !== 'published') {
    return { allowed: false, reason: 'theme_not_published' };
  }

  if (ctx.grantedThemeIds?.includes(theme.id)) {
    return { allowed: true, reason: 'admin_granted' };
  }

  if (theme.accessType === 'default') {
    return { allowed: true, reason: 'default_theme' };
  }

  if (theme.accessType === 'tier') {
    if (ctx.ownedThemeIds?.includes(theme.id)) {
      return { allowed: true, reason: 'owned_exclusive' };
    }
    if (
      theme.requiredTier &&
      PLAN_TIER_RANK[ctx.effectiveTier] >= PLAN_TIER_RANK[theme.requiredTier]
    ) {
      return { allowed: true, reason: 'tier_entitled' };
    }
    return { allowed: false, reason: 'tier_required' };
  }

  if (ctx.ownedThemeIds?.includes(theme.id)) {
    return { allowed: true, reason: 'owned_exclusive' };
  }

  return { allowed: false, reason: 'ownership_required' };
}

export function getThemeCatalogStatus(
  theme: ThemeDefinition,
  ctx: ThemeEntitlementContext,
  activeThemeId: string,
): ThemeCatalogStatus {
  if (theme.status !== 'published' || theme.isInteractiveReady === false) {
    return 'coming_soon';
  }
  if (activeThemeId === theme.id) {
    return 'active';
  }
  const decision = canAccessTheme(theme, ctx);
  if (decision.allowed) {
    if (
      decision.reason === 'owned_exclusive' ||
      decision.reason === 'admin_granted'
    ) {
      return 'owned';
    }
    return 'usable';
  }
  if (decision.reason === 'tier_required') {
    return 'tier_locked';
  }
  return 'unowned';
}

export function getAccessibleThemes(
  ctx: ThemeEntitlementContext,
  registry: readonly ThemeDefinition[] = THEME_REGISTRY,
): ThemeDefinition[] {
  return registry.filter(
    (item) => isThemeActivatable(item) && canAccessTheme(item, ctx).allowed,
  );
}

export function resolveModeForTheme(
  theme: ThemeDefinition,
  preferredMode: ThemeMode,
): { mode: ThemeMode; adjusted: boolean } {
  if (theme.supportedModes.includes(preferredMode)) {
    return { mode: preferredMode, adjusted: false };
  }
  const fallbackMode: ThemeMode = theme.supportedModes[0] ?? 'light';
  return { mode: fallbackMode, adjusted: fallbackMode !== preferredMode };
}

export function resolveActiveTheme(
  requestedThemeId: string | null | undefined,
  ctx: ThemeEntitlementContext,
  preferredMode: ThemeMode,
  registry: readonly ThemeDefinition[] = THEME_REGISTRY,
): ThemeResolutionResult {
  const normalizedRequest =
    typeof requestedThemeId === 'string' && requestedThemeId.trim()
      ? requestedThemeId.trim().toLowerCase()
      : null;

  const targetId = normalizedRequest ?? getDefaultThemeIdForTier(ctx.effectiveTier);
  const candidate = getThemeById(targetId, registry);

  if (!candidate) {
    const safeDefault = getDefaultTheme();
    const { mode, adjusted } = resolveModeForTheme(safeDefault, preferredMode);
    return {
      theme: safeDefault,
      requestedThemeId: normalizedRequest,
      resolvedMode: mode,
      modeAdjusted: adjusted,
      usedFallback: true,
      reason: 'fallback_not_found',
    };
  }

  if (!validateThemeDefinition(candidate).valid) {
    const safeDefault = getDefaultTheme();
    const { mode, adjusted } = resolveModeForTheme(safeDefault, preferredMode);
    return {
      theme: safeDefault,
      requestedThemeId: normalizedRequest,
      resolvedMode: mode,
      modeAdjusted: adjusted,
      usedFallback: true,
      reason: 'fallback_schema_invalid',
    };
  }

  if (candidate.isInteractiveReady === false) {
    const safeDefault = getDefaultTheme();
    const { mode, adjusted } = resolveModeForTheme(safeDefault, preferredMode);
    return {
      theme: safeDefault,
      requestedThemeId: normalizedRequest,
      resolvedMode: mode,
      modeAdjusted: adjusted,
      usedFallback: true,
      reason: 'fallback_not_published',
    };
  }

  const access = canAccessTheme(candidate, ctx);
  if (!access.allowed) {
    const safeDefault = getDefaultTheme();
    const { mode, adjusted } = resolveModeForTheme(safeDefault, preferredMode);
    return {
      theme: safeDefault,
      requestedThemeId: normalizedRequest,
      resolvedMode: mode,
      modeAdjusted: adjusted,
      usedFallback: true,
      reason:
        access.reason === 'theme_not_published'
          ? 'fallback_not_published'
          : 'fallback_unauthorized',
    };
  }

  const { mode, adjusted } = resolveModeForTheme(candidate, preferredMode);
  return {
    theme: candidate,
    requestedThemeId: normalizedRequest,
    resolvedMode: mode,
    modeAdjusted: adjusted,
    usedFallback: false,
    reason: normalizedRequest ? 'active_valid' : 'default_for_tier',
  };
}
