import {
  DEFAULT_DUMMY_UID,
  type DummyAccountPreset,
} from '@/src/config/dummyAccounts';
import {
  getActiveDummyAccount,
  setActiveDummyUid,
} from '@/src/utils/dummySession';

export function getCurrentDummyAccount(): DummyAccountPreset {
  return getActiveDummyAccount();
}

export function switchDummySession(uid: string): DummyAccountPreset {
  return setActiveDummyUid(uid);
}

export function resetDummySession(): DummyAccountPreset {
  return setActiveDummyUid(DEFAULT_DUMMY_UID);
}
