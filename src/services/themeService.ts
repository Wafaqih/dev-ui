import type { PlanTier } from '@/src/config/plans';
import type { ThemeMode } from '@/src/config/themes';
import {
  validateThemeDefinition,
  type ThemeDefinition,
  type ThemeEntitlementsState,
  type ThemeId,
  type ThemePurchaseTransaction,
  type ThemeResolutionReason,
} from '@/src/theme';
import { hydrateTimestamps } from '@/src/types/timestamp';
import type { UserProfile } from '@/src/types/user';
import { ApiError, apiFetch, notifyTopic } from '@/src/utils/apiClient';

export interface ThemePreferenceSummary {
  requestedThemeId: string | null;
  activeThemeId: ThemeId;
  resolvedMode: ThemeMode;
  usedFallback: boolean;
  resolutionReason: ThemeResolutionReason;
  effectiveTier: PlanTier;
}

export interface ActivateThemeResponse {
  profile: UserProfile;
  entitlements: ThemeEntitlementsState;
}

export interface ThemePurchaseCheckoutResponse {
  transaction: ThemePurchaseTransaction;
  reusable: boolean;
}

export interface ThemePurchaseStatusResponse {
  transaction: ThemePurchaseTransaction;
  entitlements: ThemeEntitlementsState;
}

export async function fetchThemeCatalog(): Promise<ThemeDefinition[]> {
  const res = await apiFetch<{ themes: ThemeDefinition[] }>('/api/themes', {
    authMode: 'optional',
  });
  const list = Array.isArray(res.themes) ? res.themes : [];
  return list.filter((item) => validateThemeDefinition(item).valid);
}

export async function fetchThemeBySlug(
  slug: string,
): Promise<ThemeDefinition | null> {
  const clean = slug.trim().toLowerCase();
  if (!clean) return null;
  try {
    const res = await apiFetch<{ theme: ThemeDefinition }>(
      `/api/themes/${encodeURIComponent(clean)}`,
      { authMode: 'optional' },
    );
    if (res.theme && validateThemeDefinition(res.theme).valid) {
      return res.theme;
    }
    return null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function fetchMyThemeEntitlements(): Promise<ThemeEntitlementsState> {
  const res = await apiFetch<{ entitlements: ThemeEntitlementsState }>(
    '/api/themes/me/entitlements',
  );
  return res.entitlements;
}

export async function fetchMyThemePreference(): Promise<ThemePreferenceSummary> {
  return apiFetch<ThemePreferenceSummary>('/api/themes/me/preference');
}

export async function activateUserTheme(
  uid: string,
  themeId: string | null,
): Promise<ActivateThemeResponse> {
  const res = await apiFetch<ActivateThemeResponse>('/api/themes/me/preference', {
    method: 'PATCH',
    body: { themeId },
  });
  notifyTopic(`user:${uid}`);
  return {
    profile: hydrateTimestamps(res.profile),
    entitlements: res.entitlements,
  };
}

export async function createThemePurchaseCheckout(
  themeId: string,
  customerName?: string,
): Promise<ThemePurchaseCheckoutResponse> {
  return apiFetch<ThemePurchaseCheckoutResponse>('/api/themes/purchase/checkout', {
    method: 'POST',
    body: {
      themeId,
      ...(customerName ? { customerName } : {}),
    },
  });
}

export async function checkThemePurchaseStatus(
  idOrRef: string,
): Promise<ThemePurchaseStatusResponse> {
  return apiFetch<ThemePurchaseStatusResponse>(
    `/api/themes/purchase/${encodeURIComponent(idOrRef)}/status`,
  );
}

export async function fetchMyThemePurchases(): Promise<ThemePurchaseTransaction[]> {
  const res = await apiFetch<{ transactions: ThemePurchaseTransaction[] }>(
    '/api/themes/purchase/mine',
  );
  return Array.isArray(res.transactions) ? res.transactions : [];
}

