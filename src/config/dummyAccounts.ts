import type { AccountType } from '../types/user.ts';

export interface DummyAccountPreset {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  defaultAccountType: AccountType;
  roleLabel: string;
  description: string;
}

export const DEFAULT_DUMMY_UID = 'dummy-creator-01';

export const DUMMY_ACCOUNTS: DummyAccountPreset[] = [
  {
    uid: 'dummy-creator-01',
    name: 'Kreator Demo',
    email: 'kreator@forbiz.demo',
    photoURL: '',
    defaultAccountType: 'creator',
    roleLabel: 'Kreator (Agensi Penuh)',
    description:
      'Akses penuh tanpa batas: buat formulir, batch sheet, kelola tim, rekap & payment.',
  },
  {
    uid: 'dummy-partner-01',
    name: 'Partner Demo',
    email: 'partner@forbiz.demo',
    photoURL: '',
    defaultAccountType: 'creator',
    roleLabel: 'Partner / Tim',
    description:
      'Cocok untuk uji coba menerima undangan partner dan melihat rekap bagikan.',
  },
  {
    uid: 'dummy-member-01',
    name: 'Anggota Demo',
    email: 'anggota@forbiz.demo',
    photoURL: '',
    defaultAccountType: 'standard',
    roleLabel: 'Anggota / Responden',
    description:
      'Cocok untuk uji coba mengisi formulir, mengambil item, dan menerima undangan anggota.',
  },
];

export function findDummyAccountByUid(uid: string | null | undefined): DummyAccountPreset {
  if (uid) {
    const found = DUMMY_ACCOUNTS.find((account) => account.uid === uid);
    if (found) return found;
  }
  return DUMMY_ACCOUNTS[0];
}
