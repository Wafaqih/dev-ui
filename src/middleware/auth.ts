import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };
import {
  DEFAULT_DUMMY_UID,
  findDummyAccountByUid,
  type DummyAccountPreset,
} from '../config/dummyAccounts.ts';
import { ensureDummyUserDb } from '../db/usersAndTeams.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

const ensuredDummyUids = new Set<string>();

function extractDummyPresetFromRequest(req: Request): DummyAccountPreset {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.startsWith('dummy:')) {
      const uid = token.slice('dummy:'.length).trim();
      return findDummyAccountByUid(uid);
    }
  }

  const headerUid = req.header('x-dummy-user-id');
  if (headerUid) {
    return findDummyAccountByUid(headerUid.trim());
  }

  return findDummyAccountByUid(DEFAULT_DUMMY_UID);
}

function toDecodedDummyToken(
  preset: DummyAccountPreset,
  resolvedName?: string,
): DecodedIdToken {
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    uid: preset.uid,
    sub: preset.uid,
    aud: firebaseConfig.projectId || 'forbiz-dummy',
    iss: `https://securetoken.google.com/${firebaseConfig.projectId || 'forbiz-dummy'}`,
    auth_time: nowSec,
    iat: nowSec,
    exp: nowSec + 86400,
    email: preset.email,
    email_verified: true,
    name: resolvedName || preset.name,
    picture: preset.photoURL,
    firebase: {
      identities: { email: [preset.email] },
      sign_in_provider: 'custom',
    },
  };
}

export async function resolveRequestDummyUser(
  req: Request,
): Promise<DecodedIdToken> {
  const preset = extractDummyPresetFromRequest(req);
  let resolvedName = preset.name;

  if (!ensuredDummyUids.has(preset.uid)) {
    try {
      const profile = await ensureDummyUserDb(preset);
      if (profile?.name) {
        resolvedName = profile.name;
      }
      ensuredDummyUids.add(preset.uid);
    } catch (error) {
      console.warn('Could not auto-ensure dummy user in DB:', error);
    }
  }

  return toDecodedDummyToken(preset, resolvedName);
}

export async function resolveOptionalDummyUser(
  req: Request,
): Promise<{ uid: string; email: string } | null> {
  const decoded = await resolveRequestDummyUser(req);
  return {
    uid: decoded.uid,
    email: decoded.email ?? '',
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    req.user = await resolveRequestDummyUser(req);
    next();
  } catch (error) {
    console.error('Error resolving dummy session:', error);
    res.status(500).json({
      error: 'Gagal menyiapkan sesi akun dummy.',
    });
  }
};
