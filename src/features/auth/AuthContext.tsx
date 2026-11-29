import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_DUMMY_UID,
  findDummyAccountByUid,
} from '@/src/config/dummyAccounts';
import { fromMillis, type Unsubscribe } from '@/src/types/timestamp';
import {
  createUserProfile,
  subscribeUserProfile,
  updateUserAccountType,
  updateUserProfileName,
} from '@/src/services/userService';
import {
  DEFAULT_STARTER_ENTITLEMENT,
  fetchMyEntitlement,
  type UserEntitlement,
} from '@/src/services/billingService';
import type { AccountType, AuthStatus, UserProfile } from '@/src/types/user';
import { ApiError } from '@/src/utils/apiClient';
import {
  getActiveDummyUid,
  setActiveDummyUid,
  subscribeDummySessionChange,
} from '@/src/utils/dummySession';
import { validateDisplayName } from '@/src/utils/validation';
import { AuthPromptModal } from '@/src/components/AuthPromptModal';
import { clearAllInMemoryVaultUnlockSessions } from '@/src/services/sensitiveFileService';

type PendingAuthCallback = (profile: UserProfile) => void | Promise<void>;

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authStatus: AuthStatus;
  isGuest: boolean;
  authBusy: boolean;
  authError: string | null;
  authPromptOpen: boolean;
  authPromptReason: string | null;
  entitlement: UserEntitlement;
  entitlementLoaded: boolean;
  refreshEntitlement: (existingForms?: number) => Promise<UserEntitlement | null>;
  applyEntitlementUpdate: (next: UserEntitlement) => void;
  clearAuthError: () => void;
  openAuthPrompt: (reason?: string, onAuthenticated?: PendingAuthCallback) => void;
  closeAuthPrompt: () => void;
  switchDummyAccount: (uid: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  registerWithGoogle: (displayName: string) => Promise<void>;
  completeProfileSetup: (displayName: string) => Promise<void>;
  updateProfileName: (newName: string) => Promise<void>;
  updateAccountType: (accountType: AccountType) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function buildFallbackDummyProfile(uid: string): UserProfile {
  const preset = findDummyAccountByUid(uid);
  const now = fromMillis(Date.now());
  return {
    uid: preset.uid,
    name: preset.name,
    email: preset.email,
    photoURL: preset.photoURL,
    accountType: preset.defaultAccountType,
    createdAt: now,
    updatedAt: now,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [activeDummyUid, setActiveDummyUidState] = useState<string>(() =>
    getActiveDummyUid(),
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [entitlement, setEntitlement] = useState<UserEntitlement>(
    DEFAULT_STARTER_ENTITLEMENT,
  );
  const [entitlementLoaded, setEntitlementLoaded] = useState(false);
  const [hasServerEntitlement, setHasServerEntitlement] = useState(false);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);

  const profileUnsubRef = useRef<Unsubscribe | null>(null);
  const profileRef = useRef<UserProfile | null>(null);
  const activeUidRef = useRef<string>(activeDummyUid);
  const lastSyncedRoleRef = useRef<string | null>(null);
  const pendingAuthCallbackRef = useRef<PendingAuthCallback | null>(null);
  const autoCreatingRef = useRef<string | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    activeUidRef.current = activeDummyUid;
  }, [activeDummyUid]);

  useEffect(() => {
    return subscribeDummySessionChange(() => {
      const nextUid = getActiveDummyUid();
      setActiveDummyUidState((prev) => (prev === nextUid ? prev : nextUid));
    });
  }, []);

  useEffect(() => {
    if (authStatus === 'authenticated' && profile) {
      const pending = pendingAuthCallbackRef.current;
      if (authPromptOpen) {
        setAuthPromptOpen(false);
        setAuthPromptReason(null);
      }
      if (pending) {
        pendingAuthCallbackRef.current = null;
        void Promise.resolve(pending(profile)).catch((err) => {
          console.error('Failed running post-auth action:', err);
        });
      }
    }
  }, [authPromptOpen, authStatus, profile]);

  const detachProfileListener = useCallback(() => {
    if (profileUnsubRef.current) {
      profileUnsubRef.current();
      profileUnsubRef.current = null;
    }
  }, []);

  const attachProfileListener = useCallback(
    (uid: string) => {
      detachProfileListener();
      const preset = findDummyAccountByUid(uid);

      profileUnsubRef.current = subscribeUserProfile(
        uid,
        (nextProfile) => {
          if (activeUidRef.current !== uid) return;
          if (nextProfile) {
            autoCreatingRef.current = null;
            setProfile(nextProfile);
            setAuthStatus('authenticated');
            setAuthError(null);
          } else if (autoCreatingRef.current !== uid) {
            autoCreatingRef.current = uid;
            void createUserProfile({
              uid: preset.uid,
              name: preset.name,
              email: preset.email,
              photoURL: preset.photoURL,
            })
              .then((created) => {
                if (activeUidRef.current !== uid) return;
                setProfile(created);
                setAuthStatus('authenticated');
                setAuthError(null);
              })
              .catch((err) => {
                console.warn('Auto-creating dummy profile fell back locally:', err);
                if (activeUidRef.current !== uid) return;
                setProfile(buildFallbackDummyProfile(uid));
                setAuthStatus('authenticated');
              })
              .finally(() => {
                if (autoCreatingRef.current === uid) {
                  autoCreatingRef.current = null;
                }
              });
          }
        },
        (error) => {
          if (activeUidRef.current !== uid) return;
          const isTransient =
            error instanceof ApiError &&
            (error.status === 0 ||
              error.status === 408 ||
              error.status === 502 ||
              error.status === 503);
          if (profileRef.current) {
            if (isTransient) {
              console.warn('Temporary issue refreshing dummy profile:', error);
            }
            return;
          }
          console.warn('Falling back to local dummy profile:', error);
          setProfile(buildFallbackDummyProfile(uid));
          setAuthStatus('authenticated');
        },
      );
    },
    [detachProfileListener],
  );

  useEffect(() => {
    lastSyncedRoleRef.current = null;
    setEntitlement(DEFAULT_STARTER_ENTITLEMENT);
    setEntitlementLoaded(false);
    setHasServerEntitlement(false);
    setAuthStatus('loading');
    attachProfileListener(activeDummyUid);

    return () => {
      detachProfileListener();
    };
  }, [activeDummyUid, attachProfileListener, detachProfileListener]);

  const applyEntitlementUpdate = useCallback((next: UserEntitlement) => {
    setEntitlement(next);
    setEntitlementLoaded(true);
    setHasServerEntitlement(true);
  }, []);

  const refreshEntitlement = useCallback(
    async (existingForms?: number): Promise<UserEntitlement | null> => {
      try {
        const next = await fetchMyEntitlement(existingForms);
        setEntitlement(next);
        setEntitlementLoaded(true);
        setHasServerEntitlement(true);
        return next;
      } catch (error) {
        console.error('Failed to refresh user entitlement:', error);
        setEntitlementLoaded(true);
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    if (authStatus !== 'authenticated' || !profile?.uid) {
      return;
    }

    let active = true;
    void fetchMyEntitlement()
      .then((next) => {
        if (!active) return;
        setEntitlement(next);
        setEntitlementLoaded(true);
        setHasServerEntitlement(true);
      })
      .catch((error) => {
        console.error('Failed loading initial entitlement:', error);
        if (active) {
          setEntitlementLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, [authStatus, profile?.uid]);

  useEffect(() => {
    if (!profile || !entitlementLoaded || !hasServerEntitlement) return;
    const currentAccountType: AccountType = profile.accountType ?? 'standard';
    const desiredAccountType: AccountType = entitlement.isActivePass
      ? entitlement.effectiveTier === 'pic'
        ? 'pic'
        : 'creator'
      : currentAccountType === 'creator' || currentAccountType === 'pic'
        ? 'standard'
        : currentAccountType;
    const syncKey = `${profile.uid}:${desiredAccountType}`;

    if (
      currentAccountType !== desiredAccountType &&
      lastSyncedRoleRef.current !== syncKey
    ) {
      lastSyncedRoleRef.current = syncKey;
      void updateUserAccountType(profile.uid, desiredAccountType).catch((err) => {
        console.error('Failed syncing accountType from entitlement:', err);
        lastSyncedRoleRef.current = null;
      });
    }
  }, [
    entitlement.effectiveTier,
    entitlement.isActivePass,
    entitlementLoaded,
    hasServerEntitlement,
    profile,
  ]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const openAuthPrompt = useCallback(
    (reason?: string, onAuthenticated?: PendingAuthCallback) => {
      const currentProfile =
        profileRef.current ?? buildFallbackDummyProfile(activeUidRef.current);
      if (onAuthenticated) {
        void Promise.resolve(onAuthenticated(currentProfile)).catch((err) => {
          console.error('Failed running action with dummy profile:', err);
        });
        return;
      }
      setAuthError(null);
      setAuthPromptReason(reason ?? null);
      setAuthPromptOpen(true);
    },
    [],
  );

  const closeAuthPrompt = useCallback(() => {
    pendingAuthCallbackRef.current = null;
    setAuthPromptOpen(false);
    setAuthPromptReason(null);
    setAuthError(null);
  }, []);

  const switchDummyAccount = useCallback(async (uid: string) => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      clearAllInMemoryVaultUnlockSessions();
      const preset = setActiveDummyUid(uid);
      setProfile(null);
      setActiveDummyUidState(preset.uid);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    await switchDummyAccount(activeUidRef.current || DEFAULT_DUMMY_UID);
  }, [switchDummyAccount]);

  const registerWithGoogle = useCallback(
    async (displayName: string) => {
      const validation = validateDisplayName(displayName);
      if (!validation.valid) {
        setAuthError(validation.error ?? 'Nama tampilan tidak valid.');
        return;
      }
      setAuthBusy(true);
      try {
        await updateUserProfileName(activeUidRef.current, validation.sanitized);
      } finally {
        setAuthBusy(false);
      }
    },
    [],
  );

  const completeProfileSetup = useCallback(
    async (displayName: string) => {
      await registerWithGoogle(displayName);
    },
    [registerWithGoogle],
  );

  const updateProfileName = useCallback(async (newName: string) => {
    await updateUserProfileName(activeUidRef.current, newName);
  }, []);

  const updateAccountType = useCallback(async (accountType: AccountType) => {
    await updateUserAccountType(activeUidRef.current, accountType);
  }, []);

  const logout = useCallback(async () => {
    await switchDummyAccount(DEFAULT_DUMMY_UID);
  }, [switchDummyAccount]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser: null,
        profile,
        authStatus,
        isGuest: false,
        authBusy,
        authError,
        authPromptOpen,
        authPromptReason,
        entitlement,
        entitlementLoaded,
        refreshEntitlement,
        applyEntitlementUpdate,
        clearAuthError,
        openAuthPrompt,
        closeAuthPrompt,
        switchDummyAccount,
        loginWithGoogle,
        registerWithGoogle,
        completeProfileSetup,
        updateProfileName,
        updateAccountType,
        logout,
      }}
    >
      {children}
      <AuthPromptModal />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
