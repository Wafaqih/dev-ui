import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { type PlanTier } from '@/src/config/plans';
import {
  DEFAULT_THEME_SETTINGS,
  encodeThemePreference,
  isValidThemeFontId,
  isValidThemeMode,
  isValidThemeStyleId,
  parseThemePreference,
  resolvePreviewVisualTier,
  type ThemeFontId,
  type ThemeMode,
  type ThemeStyleId,
  type UserThemeSettings,
  type VisualTier,
} from '@/src/config/themes';
import { useAuth } from '@/src/features/auth/AuthContext';
import {
  getAccessibleThemes,
  getCatalogThemeById,
  getDefaultTheme,
  getDefaultThemeIdForTier,
  isThemeActivatable,
  resolveActiveTheme,
  resolveModeForTheme,
  syncThemeTokensStyleElement,
  THEME_CATALOG,
  type ThemeDefinition,
  type ThemeEntitlementContext,
  type ThemeEntitlementsState,
  type ThemeId,
  type ThemeResolutionResult,
  validateThemeDefinition,
} from '@/src/theme';
import {
  activateUserTheme,
  fetchMyThemeEntitlements,
  fetchThemeCatalog,
} from '@/src/services/themeService';

const GLOBAL_THEME_STORAGE_KEY = 'forbiz:theme';
const GLOBAL_STYLE_STORAGE_KEY = 'forbiz:theme-style';
const GLOBAL_FONT_STORAGE_KEY = 'forbiz:theme-font';
const GLOBAL_ACTIVE_THEME_STORAGE_KEY = 'forbiz:active-theme';
const PREVIEW_TIER_SESSION_KEY = 'forbiz:theme-preview';
const PREVIEW_THEME_SESSION_KEY = 'forbiz:theme-preview-id';
const userThemeStorageKey = (uid: string) => `forbiz:theme:user:${uid}`;
const userThemeSettingsStorageKey = (uid: string) =>
  `forbiz:theme-settings:user:${uid}`;
const userActiveThemeStorageKey = (uid: string) =>
  `forbiz:active-theme:user:${uid}`;

const VALID_PLAN_TIERS = new Set<PlanTier>(['starter', 'pic', 'creator', 'agency']);

function readStoredPreviewTier(): PlanTier | null {
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_TIER_SESSION_KEY);
    if (raw && VALID_PLAN_TIERS.has(raw as PlanTier)) {
      return raw as PlanTier;
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
  return null;
}

function writeStoredPreviewTier(tier: PlanTier | null): void {
  try {
    if (tier) {
      window.sessionStorage.setItem(PREVIEW_TIER_SESSION_KEY, tier);
    } else {
      window.sessionStorage.removeItem(PREVIEW_TIER_SESSION_KEY);
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
}

function readStoredPreviewThemeId(): string | null {
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_THEME_SESSION_KEY);
    if (raw && /^[a-z0-9-]+$/i.test(raw.trim())) {
      return raw.trim().toLowerCase();
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
  return null;
}

function writeStoredPreviewThemeId(themeId: string | null): void {
  try {
    if (themeId) {
      window.sessionStorage.setItem(PREVIEW_THEME_SESSION_KEY, themeId);
    } else {
      window.sessionStorage.removeItem(PREVIEW_THEME_SESSION_KEY);
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
}

function readStoredString(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStoredString(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function removeStoredString(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage restrictions
  }
}

function readStoredRequestedThemeId(uid?: string | null): string | null {
  if (uid) {
    const userVal = readStoredString(userActiveThemeStorageKey(uid));
    if (userVal && userVal.trim()) return userVal.trim().toLowerCase();
  }
  const globalVal = readStoredString(GLOBAL_ACTIVE_THEME_STORAGE_KEY);
  return globalVal && globalVal.trim() ? globalVal.trim().toLowerCase() : null;
}

function writeStoredRequestedThemeId(
  themeId: string | null,
  uid?: string | null,
): void {
  if (themeId) {
    writeStoredString(GLOBAL_ACTIVE_THEME_STORAGE_KEY, themeId);
    if (uid) {
      writeStoredString(userActiveThemeStorageKey(uid), themeId);
    }
  } else {
    removeStoredString(GLOBAL_ACTIVE_THEME_STORAGE_KEY);
    if (uid) {
      removeStoredString(userActiveThemeStorageKey(uid));
    }
  }
}

function readGlobalThemeSettings(): UserThemeSettings {
  const rawMode = readStoredString(GLOBAL_THEME_STORAGE_KEY);
  const rawStyle = readStoredString(GLOBAL_STYLE_STORAGE_KEY);
  const rawFont = readStoredString(GLOBAL_FONT_STORAGE_KEY);

  return {
    mode: isValidThemeMode(rawMode) ? rawMode : 'light',
    style: isValidThemeStyleId(rawStyle) ? rawStyle : 'default',
    font: isValidThemeFontId(rawFont) ? rawFont : 'default',
  };
}

function readUserThemeSettings(uid: string): UserThemeSettings | null {
  const rawEncoded = readStoredString(userThemeSettingsStorageKey(uid));
  if (rawEncoded) {
    return parseThemePreference(rawEncoded);
  }
  const legacyMode = readStoredString(userThemeStorageKey(uid));
  if (isValidThemeMode(legacyMode)) {
    return {
      mode: legacyMode,
      style: 'default',
      font: 'default',
    };
  }
  return null;
}

function writeGlobalThemeSettings(settings: UserThemeSettings): void {
  writeStoredString(GLOBAL_THEME_STORAGE_KEY, settings.mode);
  writeStoredString(GLOBAL_STYLE_STORAGE_KEY, settings.style);
  writeStoredString(GLOBAL_FONT_STORAGE_KEY, settings.font);
}

function writeUserThemeSettings(uid: string, settings: UserThemeSettings): void {
  writeStoredString(userThemeStorageKey(uid), settings.mode);
  writeStoredString(
    userThemeSettingsStorageKey(uid),
    encodeThemePreference(settings),
  );
}

export function applyThemeCssClasses(
  theme: ThemeMode,
  fontTheme: ThemeFontId = 'default',
  styleTheme: ThemeStyleId = 'default',
  tier?: VisualTier | null,
  isPreview?: boolean,
  activeDefinition?: ThemeDefinition | null,
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('theme-dark', theme === 'dark');
  root.classList.toggle('theme-light', theme === 'light');
  root.dataset.theme = theme;
  root.dataset.themeStyle = styleTheme;
  delete root.dataset.colorTheme;
  root.dataset.fontTheme = fontTheme;
  if (tier !== undefined) {
    if (tier) {
      root.dataset.tier = tier;
    } else {
      delete root.dataset.tier;
    }
  }
  if (activeDefinition !== undefined) {
    if (activeDefinition) {
      root.dataset.forbuzTheme = activeDefinition.id;
      root.dataset.themeVersion = String(activeDefinition.version);
      syncThemeTokensStyleElement(activeDefinition, theme);
    } else {
      delete root.dataset.forbuzTheme;
      delete root.dataset.themeVersion;
    }
  }
  if (isPreview !== undefined) {
    if (isPreview) {
      root.dataset.tierPreview = 'true';
    } else {
      delete root.dataset.tierPreview;
    }
  }
  root.style.colorScheme = theme;
}

export interface SetActiveThemeResult {
  ok: boolean;
  error?: string;
}

interface ThemeContextValue {
  theme: ThemeMode;
  styleTheme: ThemeStyleId;
  fontTheme: ThemeFontId;
  effectiveTier: PlanTier;
  visualTier: VisualTier | null;
  activeThemeId: ThemeId;
  activeTheme: ThemeDefinition;
  catalogThemes: readonly ThemeDefinition[];
  accessibleThemes: readonly ThemeDefinition[];
  ownedThemeIds: readonly string[];
  grantedThemeIds: readonly string[];
  themeResolution: ThemeResolutionResult;
  previewTier: PlanTier | null;
  previewTheme: ThemeDefinition | null;
  isPreviewMode: boolean;
  tierResolved: boolean;
  savingTheme: boolean;
  activatingTheme: boolean;
  loadingCatalog: boolean;
  setTheme: (nextTheme: ThemeMode) => Promise<void>;
  setStyleTheme: (nextStyle: ThemeStyleId) => Promise<void>;
  setFontTheme: (nextFont: ThemeFontId) => Promise<void>;
  setActiveTheme: (themeId: string | null) => Promise<SetActiveThemeResult>;
  applyThemeEntitlementsSnapshot: (snapshot: ThemeEntitlementsState) => void;
  refreshThemeEntitlements: () => Promise<void>;
  setPreviewTier: (tier: PlanTier | null) => void;
  setPreviewTheme: (themeId: string | null) => void;
  clearPreviewTier: () => void;
  updateAppearance: (patch: Partial<UserThemeSettings>) => Promise<void>;
  resetTheme: () => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { authStatus, profile, entitlement, entitlementLoaded, updateThemePreference } =
    useAuth();
  const [settings, setSettingsState] = useState<UserThemeSettings>(() => {
    if (typeof window === 'undefined') return { ...DEFAULT_THEME_SETTINGS };
    return readGlobalThemeSettings();
  });
  const [requestedThemeId, setRequestedThemeId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return readStoredRequestedThemeId();
  });
  const [catalogThemes, setCatalogThemes] = useState<ThemeDefinition[]>(() => [
    ...THEME_CATALOG,
  ]);
  const [ownedThemeIds, setOwnedThemeIds] = useState<string[]>([]);
  const [grantedThemeIds, setGrantedThemeIds] = useState<string[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [activatingTheme, setActivatingTheme] = useState(false);
  const [previewTierState, setPreviewTierState] = useState<PlanTier | null>(() => {
    if (typeof window === 'undefined') return null;
    return readStoredPreviewTier();
  });
  const [previewThemeIdState, setPreviewThemeIdState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return readStoredPreviewThemeId();
  });
  const [savingTheme, setSavingTheme] = useState(false);

  const effectiveTier: PlanTier = profile ? entitlement.effectiveTier : 'starter';
  const tierResolved =
    authStatus !== 'loading' && (!profile || entitlementLoaded);

  const entitlementContext = useMemo<ThemeEntitlementContext>(
    () => ({
      effectiveTier,
      ownedThemeIds,
      grantedThemeIds,
    }),
    [effectiveTier, grantedThemeIds, ownedThemeIds],
  );

  const accessibleThemes = useMemo(
    () => getAccessibleThemes(entitlementContext, catalogThemes),
    [catalogThemes, entitlementContext],
  );

  const themeResolution = useMemo(
    () =>
      resolveActiveTheme(
        requestedThemeId,
        entitlementContext,
        settings.mode,
        catalogThemes,
      ),
    [catalogThemes, entitlementContext, requestedThemeId, settings.mode],
  );

  const previewTier =
    previewTierState && previewTierState !== effectiveTier
      ? previewTierState
      : null;

  const previewTheme = useMemo(() => {
    if (previewTier || !previewThemeIdState) return null;
    const candidate = getCatalogThemeById(previewThemeIdState, catalogThemes);
    if (!candidate || !isThemeActivatable(candidate)) return null;
    if (candidate.id === themeResolution.theme.id) return null;
    return candidate;
  }, [catalogThemes, previewThemeIdState, previewTier, themeResolution.theme.id]);

  const isPreviewMode = Boolean(previewTier || previewTheme);

  const previewThemeDefinition = useMemo(() => {
    if (previewTheme) return previewTheme;
    if (previewTier) {
      const previewVisual = resolvePreviewVisualTier(previewTier);
      return getCatalogThemeById(previewVisual, catalogThemes) ?? getDefaultTheme();
    }
    return null;
  }, [catalogThemes, previewTheme, previewTier]);

  const displayedTheme = previewThemeDefinition ?? themeResolution.theme;
  const visualTier: VisualTier | null = displayedTheme.visualTier;
  const domVisualTier: VisualTier | null =
    displayedTheme.accessType === 'exclusive' ? null : visualTier;
  const effectiveMode = previewThemeDefinition
    ? resolveModeForTheme(previewThemeDefinition, settings.mode).mode
    : themeResolution.resolvedMode;

  const settingsRef = useRef<UserThemeSettings>(settings);
  settingsRef.current = settings;

  const syncedUidRef = useRef<string | null>(null);
  const lastServerEncodedRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    applyThemeCssClasses(
      effectiveMode,
      settings.font,
      settings.style,
      tierResolved ? domVisualTier : null,
      tierResolved && isPreviewMode,
      tierResolved ? displayedTheme : null,
    );
  }, [
    displayedTheme,
    domVisualTier,
    effectiveMode,
    isPreviewMode,
    settings.font,
    settings.style,
    tierResolved,
  ]);

  // Load public published catalog on boot
  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);
    void fetchThemeCatalog()
      .then((themes) => {
        if (!active || themes.length === 0) return;
        setCatalogThemes(themes.filter((t) => validateThemeDefinition(t).valid));
      })
      .catch(() => {
        // Fallback smoothly to bundled THEME_CATALOG
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const applyThemeEntitlementsSnapshot = useCallback(
    (serverEntitlements: ThemeEntitlementsState) => {
      setOwnedThemeIds(serverEntitlements.ownedThemeIds);
      setGrantedThemeIds(serverEntitlements.grantedThemeIds);
      if (serverEntitlements.catalog.length > 0) {
        setCatalogThemes(
          serverEntitlements.catalog.filter(
            (t) => validateThemeDefinition(t).valid,
          ),
        );
      }
      const nextRequested = serverEntitlements.requestedThemeId ?? null;
      setRequestedThemeId(nextRequested);
      if (profile?.uid) {
        writeStoredRequestedThemeId(nextRequested, profile.uid);
      }
    },
    [profile?.uid],
  );

  const refreshThemeEntitlements = useCallback(async () => {
    if (!profile?.uid) {
      setOwnedThemeIds([]);
      setGrantedThemeIds([]);
      return;
    }
    try {
      const serverEntitlements = await fetchMyThemeEntitlements();
      applyThemeEntitlementsSnapshot(serverEntitlements);
    } catch {
      // Keep current cached state when network is unavailable
    }
  }, [applyThemeEntitlementsSnapshot, profile?.uid]);

  useEffect(() => {
    const uid = profile?.uid ?? null;
    if (!uid) {
      syncedUidRef.current = null;
      lastServerEncodedRef.current = null;
      setOwnedThemeIds([]);
      setGrantedThemeIds([]);
      setRequestedThemeId(readStoredRequestedThemeId(null));
      return;
    }

    if (profile?.activeThemeId !== undefined) {
      const serverThemeId = profile.activeThemeId ?? null;
      setRequestedThemeId(serverThemeId);
      writeStoredRequestedThemeId(serverThemeId, uid);
    } else {
      const storedUserThemeId = readStoredRequestedThemeId(uid);
      setRequestedThemeId(storedUserThemeId);
    }

    const serverSettings: UserThemeSettings = {
      mode: profile?.themePreference === 'dark' ? 'dark' : 'light',
      style: isValidThemeStyleId(profile?.themeStyle)
        ? profile.themeStyle
        : 'default',
      font: isValidThemeFontId(profile?.themeFont)
        ? profile.themeFont
        : 'default',
    };
    const serverEncoded = encodeThemePreference(serverSettings);
    const localUserSettings = readUserThemeSettings(uid);

    if (syncedUidRef.current !== uid) {
      syncedUidRef.current = uid;
      lastServerEncodedRef.current = serverEncoded;

      const isServerCustomized =
        serverSettings.mode !== 'light' ||
        serverSettings.style !== 'default' ||
        serverSettings.font !== 'default';

      if (isServerCustomized) {
        setSettingsState(serverSettings);
        writeGlobalThemeSettings(serverSettings);
        writeUserThemeSettings(uid, serverSettings);
      } else if (localUserSettings) {
        const localEncoded = encodeThemePreference(localUserSettings);
        setSettingsState(localUserSettings);
        writeGlobalThemeSettings(localUserSettings);
        if (localEncoded !== serverEncoded) {
          lastServerEncodedRef.current = localEncoded;
          void updateThemePreference({
            themePreference: localUserSettings.mode,
            themeStyle: localUserSettings.style,
            themeFont: localUserSettings.font,
          }).catch(() => {});
        }
      } else {
        setSettingsState(serverSettings);
        writeGlobalThemeSettings(serverSettings);
        writeUserThemeSettings(uid, serverSettings);
      }
      return;
    }

    if (lastServerEncodedRef.current !== serverEncoded) {
      lastServerEncodedRef.current = serverEncoded;
      setSettingsState(serverSettings);
      writeGlobalThemeSettings(serverSettings);
      writeUserThemeSettings(uid, serverSettings);
    }
  }, [
    profile?.activeThemeId,
    profile?.themeFont,
    profile?.themePreference,
    profile?.themeStyle,
    profile?.uid,
    updateThemePreference,
  ]);

  // Sync authoritative server theme entitlements when signed in or tier updates
  useEffect(() => {
    if (!profile?.uid || !entitlementLoaded) return;
    void refreshThemeEntitlements();
  }, [effectiveTier, entitlementLoaded, profile?.uid, refreshThemeEntitlements]);

  const updateAppearance = useCallback(
    async (patch: Partial<UserThemeSettings>) => {
      const current = settingsRef.current;
      const next: UserThemeSettings = {
        mode:
          patch.mode && isValidThemeMode(patch.mode) ? patch.mode : current.mode,
        style:
          patch.style && isValidThemeStyleId(patch.style)
            ? patch.style
            : current.style,
        font:
          patch.font && isValidThemeFontId(patch.font)
            ? patch.font
            : current.font,
      };

      settingsRef.current = next;
      setSettingsState(next);
      applyThemeCssClasses(
        next.mode,
        next.font,
        next.style,
        tierResolved ? domVisualTier : undefined,
        tierResolved ? isPreviewMode : undefined,
        tierResolved ? displayedTheme : undefined,
      );
      writeGlobalThemeSettings(next);

      const uid = profile?.uid;
      if (uid) {
        writeUserThemeSettings(uid, next);
        lastServerEncodedRef.current = encodeThemePreference(next);
        setSavingTheme(true);
        try {
          await updateThemePreference({
            themePreference: next.mode,
            themeStyle: next.style,
            themeFont: next.font,
          });
        } catch {
          // Keep local preference active even if network save fails temporarily
        } finally {
          setSavingTheme(false);
        }
      }
    },
    [
      displayedTheme,
      domVisualTier,
      isPreviewMode,
      profile?.uid,
      tierResolved,
      updateThemePreference,
    ],
  );

  const setTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      await updateAppearance({ mode: nextTheme });
    },
    [updateAppearance],
  );

  const setStyleTheme = useCallback(
    async (nextStyle: ThemeStyleId) => {
      await updateAppearance({ style: nextStyle });
    },
    [updateAppearance],
  );

  const setFontTheme = useCallback(
    async (nextFont: ThemeFontId) => {
      await updateAppearance({ font: nextFont });
    },
    [updateAppearance],
  );

  const setPreviewTier = useCallback(
    (nextTier: PlanTier | null) => {
      const resolved = nextTier && nextTier !== effectiveTier ? nextTier : null;
      setPreviewThemeIdState(null);
      writeStoredPreviewThemeId(null);
      setPreviewTierState(resolved);
      writeStoredPreviewTier(resolved);
    },
    [effectiveTier],
  );

  const setPreviewTheme = useCallback(
    (themeId: string | null) => {
      if (!themeId) {
        setPreviewThemeIdState(null);
        writeStoredPreviewThemeId(null);
        return;
      }
      const candidate = getCatalogThemeById(themeId, catalogThemes);
      if (
        !candidate ||
        !isThemeActivatable(candidate) ||
        candidate.id === themeResolution.theme.id
      ) {
        setPreviewThemeIdState(null);
        writeStoredPreviewThemeId(null);
        return;
      }
      setPreviewTierState(null);
      writeStoredPreviewTier(null);
      setPreviewThemeIdState(candidate.id);
      writeStoredPreviewThemeId(candidate.id);
    },
    [catalogThemes, themeResolution.theme.id],
  );

  const clearPreviewTier = useCallback(() => {
    setPreviewTierState(null);
    writeStoredPreviewTier(null);
    setPreviewThemeIdState(null);
    writeStoredPreviewThemeId(null);
  }, []);

  const setActiveTheme = useCallback(
    async (themeId: string | null): Promise<SetActiveThemeResult> => {
      const uid = profile?.uid ?? null;
      const defaultId = getDefaultThemeIdForTier(effectiveTier);

      let nextStored: string | null = null;
      if (themeId) {
        const check = resolveActiveTheme(
          themeId,
          entitlementContext,
          settingsRef.current.mode,
          catalogThemes,
        );
        if (check.usedFallback) {
          return {
            ok: false,
            error:
              check.reason === 'fallback_not_published'
                ? 'Tema ini sedang disiapkan dan belum dapat diaktifkan.'
                : 'Anda belum memiliki akses untuk mengaktifkan tema ini.',
          };
        }
        nextStored = check.theme.id === defaultId ? null : check.theme.id;
      }

      if (!uid) {
        setRequestedThemeId(nextStored);
        writeStoredRequestedThemeId(nextStored, null);
        clearPreviewTier();
        return { ok: true };
      }

      setActivatingTheme(true);
      try {
        const result = await activateUserTheme(uid, nextStored);
        setOwnedThemeIds(result.entitlements.ownedThemeIds);
        setGrantedThemeIds(result.entitlements.grantedThemeIds);
        if (result.entitlements.catalog.length > 0) {
          setCatalogThemes(
            result.entitlements.catalog.filter(
              (t) => validateThemeDefinition(t).valid,
            ),
          );
        }
        const persisted = result.entitlements.requestedThemeId ?? null;
        setRequestedThemeId(persisted);
        writeStoredRequestedThemeId(persisted, uid);
        clearPreviewTier();
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Gagal mengaktifkan tema.';
        return { ok: false, error: message };
      } finally {
        setActivatingTheme(false);
      }
    },
    [
      catalogThemes,
      clearPreviewTier,
      effectiveTier,
      entitlementContext,
      profile?.uid,
    ],
  );

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      if (previewTierState !== null) {
        setPreviewTierState(null);
        writeStoredPreviewTier(null);
      }
      if (previewThemeIdState !== null) {
        setPreviewThemeIdState(null);
        writeStoredPreviewThemeId(null);
      }
      return;
    }
    if (previewTierState && previewTierState === effectiveTier) {
      setPreviewTierState(null);
      writeStoredPreviewTier(null);
    }
    if (previewThemeIdState && previewThemeIdState === themeResolution.theme.id) {
      setPreviewThemeIdState(null);
      writeStoredPreviewThemeId(null);
    }
  }, [
    authStatus,
    effectiveTier,
    previewThemeIdState,
    previewTierState,
    themeResolution.theme.id,
  ]);

  const resetTheme = useCallback(async () => {
    await setActiveTheme(null);
    await updateAppearance({ ...DEFAULT_THEME_SETTINGS });
  }, [setActiveTheme, updateAppearance]);

  const toggleTheme = useCallback(async () => {
    await updateAppearance({
      mode: settingsRef.current.mode === 'dark' ? 'light' : 'dark',
    });
  }, [updateAppearance]);

  return (
    <ThemeContext.Provider
      value={{
        theme: effectiveMode,
        styleTheme: settings.style,
        fontTheme: settings.font,
        effectiveTier,
        visualTier,
        activeThemeId: themeResolution.theme.id,
        activeTheme: themeResolution.theme,
        catalogThemes,
        accessibleThemes,
        ownedThemeIds,
        grantedThemeIds,
        themeResolution,
        previewTier,
        previewTheme,
        isPreviewMode,
        tierResolved,
        savingTheme,
        activatingTheme,
        loadingCatalog,
        setTheme,
        setStyleTheme,
        setFontTheme,
        setActiveTheme,
        applyThemeEntitlementsSnapshot,
        refreshThemeEntitlements,
        setPreviewTier,
        setPreviewTheme,
        clearPreviewTier,
        updateAppearance,
        resetTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme harus digunakan di dalam ThemeProvider.');
  }
  return ctx;
}
