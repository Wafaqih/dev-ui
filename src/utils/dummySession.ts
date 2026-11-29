import {
  DEFAULT_DUMMY_UID,
  findDummyAccountByUid,
  type DummyAccountPreset,
} from '@/src/config/dummyAccounts';

const STORAGE_KEY = 'forbiz_dummy_uid';
const listeners = new Set<() => void>();

let cachedUid: string | null = null;

function readInitialUid(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_DUMMY_UID;
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return findDummyAccountByUid(stored).uid;
  } catch {
    return DEFAULT_DUMMY_UID;
  }
}

export function getActiveDummyUid(): string {
  if (!cachedUid) {
    cachedUid = readInitialUid();
  }
  return cachedUid;
}

export function getActiveDummyAccount(): DummyAccountPreset {
  return findDummyAccountByUid(getActiveDummyUid());
}

export function getDummyAuthToken(uid = getActiveDummyUid()): string {
  return `dummy:${uid}`;
}

export function setActiveDummyUid(uid: string): DummyAccountPreset {
  const preset = findDummyAccountByUid(uid);
  cachedUid = preset.uid;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, preset.uid);
    } catch {
      // Ignore storage errors
    }
  }
  for (const listener of Array.from(listeners)) {
    listener();
  }
  return preset;
}

export function subscribeDummySessionChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
