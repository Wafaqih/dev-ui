import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_THEME_SETTINGS,
  encodeThemePreference,
  isValidThemeColorId,
  isValidThemeFontId,
  isValidThemeMode,
  parseThemePreference,
  type ThemeColorId,
  type ThemeFontId,
  type ThemeMode,
  type UserThemeSettings,
} from '@/src/config/themes';
import { useAuth } from '@/src/features/auth/AuthContext';

const GLOBAL_THEME_STORAGE_KEY = 'forbiz:theme';
const GLOBAL_COLOR_STORAGE_KEY = 'forbiz:theme-color';
const GLOBAL_FONT_STORAGE_KEY = 'forbiz:theme-font';
const userThemeStorageKey = (uid: string) => `forbiz:theme:user:${uid}`;
const userThemeSettingsStorageKey = (uid: string) =>
  `forbiz:theme-settings:user:${uid}`;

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

function readGlobalThemeSettings(): UserThemeSettings {
  const rawMode = readStoredString(GLOBAL_THEME_STORAGE_KEY);
  const rawColor = readStoredString(GLOBAL_COLOR_STORAGE_KEY);
  const rawFont = readStoredString(GLOBAL_FONT_STORAGE_KEY);

  return {
    mode: isValidThemeMode(rawMode) ? rawMode : 'light',
    color: isValidThemeColorId(rawColor) ? rawColor : 'default',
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
      color: 'default',
      font: 'default',
    };
  }
  return null;
}

function writeGlobalThemeSettings(settings: UserThemeSettings): void {
  writeStoredString(GLOBAL_THEME_STORAGE_KEY, settings.mode);
  writeStoredString(GLOBAL_COLOR_STORAGE_KEY, settings.color);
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
  colorTheme: ThemeColorId = 'default',
  fontTheme: ThemeFontId = 'default',
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('theme-dark', theme === 'dark');
  root.classList.toggle('theme-light', theme === 'light');
  root.dataset.theme = theme;
  root.dataset.colorTheme = colorTheme;
  root.dataset.fontTheme = fontTheme;
  root.style.colorScheme = theme;
}

interface ThemeContextValue {
  theme: ThemeMode;
  colorTheme: ThemeColorId;
  fontTheme: ThemeFontId;
  savingTheme: boolean;
  setTheme: (nextTheme: ThemeMode) => Promise<void>;
  setColorTheme: (nextColor: ThemeColorId) => Promise<void>;
  setFontTheme: (nextFont: ThemeFontId) => Promise<void>;
  updateAppearance: (patch: Partial<UserThemeSettings>) => Promise<void>;
  resetTheme: () => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile, updateThemePreference } = useAuth();
  const [settings, setSettingsState] = useState<UserThemeSettings>(() => {
    if (typeof window === 'undefined') return { ...DEFAULT_THEME_SETTINGS };
    return readGlobalThemeSettings();
  });
  const [savingTheme, setSavingTheme] = useState(false);

  const settingsRef = useRef<UserThemeSettings>(settings);
  settingsRef.current = settings;

  const syncedUidRef = useRef<string | null>(null);
  const lastServerEncodedRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    applyThemeCssClasses(settings.mode, settings.color, settings.font);
  }, [settings]);

  useEffect(() => {
    const uid = profile?.uid ?? null;
    if (!uid) {
      syncedUidRef.current = null;
      lastServerEncodedRef.current = null;
      return;
    }

    const serverSettings: UserThemeSettings = {
      mode: profile?.themePreference === 'dark' ? 'dark' : 'light',
      color: isValidThemeColorId(profile?.themeColor)
        ? profile.themeColor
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
        serverSettings.color !== 'default' ||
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
            themeColor: localUserSettings.color,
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
    profile?.themeColor,
    profile?.themeFont,
    profile?.themePreference,
    profile?.uid,
    updateThemePreference,
  ]);

  const updateAppearance = useCallback(
    async (patch: Partial<UserThemeSettings>) => {
      const current = settingsRef.current;
      const next: UserThemeSettings = {
        mode:
          patch.mode && isValidThemeMode(patch.mode) ? patch.mode : current.mode,
        color:
          patch.color && isValidThemeColorId(patch.color)
            ? patch.color
            : current.color,
        font:
          patch.font && isValidThemeFontId(patch.font)
            ? patch.font
            : current.font,
      };

      settingsRef.current = next;
      setSettingsState(next);
      applyThemeCssClasses(next.mode, next.color, next.font);
      writeGlobalThemeSettings(next);

      const uid = profile?.uid;
      if (uid) {
        writeUserThemeSettings(uid, next);
        lastServerEncodedRef.current = encodeThemePreference(next);
        setSavingTheme(true);
        try {
          await updateThemePreference({
            themePreference: next.mode,
            themeColor: next.color,
            themeFont: next.font,
          });
        } catch {
          // Keep local preference active even if network save fails temporarily
        } finally {
          setSavingTheme(false);
        }
      }
    },
    [profile?.uid, updateThemePreference],
  );

  const setTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      await updateAppearance({ mode: nextTheme });
    },
    [updateAppearance],
  );

  const setColorTheme = useCallback(
    async (nextColor: ThemeColorId) => {
      await updateAppearance({ color: nextColor });
    },
    [updateAppearance],
  );

  const setFontTheme = useCallback(
    async (nextFont: ThemeFontId) => {
      await updateAppearance({ font: nextFont });
    },
    [updateAppearance],
  );

  const resetTheme = useCallback(async () => {
    await updateAppearance({ ...DEFAULT_THEME_SETTINGS });
  }, [updateAppearance]);

  const toggleTheme = useCallback(async () => {
    await updateAppearance({
      mode: settingsRef.current.mode === 'dark' ? 'light' : 'dark',
    });
  }, [updateAppearance]);

  return (
    <ThemeContext.Provider
      value={{
        theme: settings.mode,
        colorTheme: settings.color,
        fontTheme: settings.font,
        savingTheme,
        setTheme,
        setColorTheme,
        setFontTheme,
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
