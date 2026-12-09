import crypto from 'node:crypto';
import { and, asc, desc, eq, gt, isNotNull, isNull, or, sql } from 'drizzle-orm';
import {
  PLAN_DEFINITIONS,
  resolveEffectiveTier,
  type PaidPlanTier,
  type PlanTier,
} from '../config/plans.ts';
import { parseThemePreference, type ThemeMode, type VisualTier } from '../config/themes.ts';
import { THEME_CATALOG } from '../theme/catalog.ts';
import {
  canAccessTheme,
  getAccessibleThemes,
  resolveActiveTheme,
} from '../theme/resolver.ts';
import { validateThemeDefinition } from '../theme/schema.ts';
import type {
  ThemeCategory,
  ThemeCompatibilityScope,
  ThemeDefinition,
  ThemeEntitlementsState,
  ThemePurchaseTransaction,
  ThemePurchaseTransactionStatus,
  ThemeStatus,
} from '../theme/types.ts';
import { getOrCreateSubscription } from './billing.ts';
import { AppHttpError, isAppHttpError, isTransientDbError, logDbError, withDbRetry } from './errors.ts';
import { db } from './index.ts';
import { createNotificationDb } from './notifications.ts';
import {
  themeAuditLogs,
  themePurchaseTransactions,
  themes,
  userOwnedThemes,
  users,
} from './schema.ts';
import { serializeUser } from './usersAndTeams.ts';

let ensureThemeSchemaPromise: Promise<void> | null = null;
let catalogSynced = false;

function isSchemaPermissionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const obj = err as { code?: unknown; message?: unknown; cause?: unknown };
  const code = typeof obj.code === 'string' ? obj.code : '';
  const msg = typeof obj.message === 'string' ? obj.message.toLowerCase() : '';
  if (
    code === '42501' ||
    msg.includes('must be owner of table') ||
    msg.includes('permission denied')
  ) {
    return true;
  }
  if (obj.cause && obj.cause !== err) {
    return isSchemaPermissionError(obj.cause);
  }
  return false;
}

async function syncBuiltinThemeCatalogToDb(): Promise<void> {
  if (catalogSynced) return;
  const now = new Date();
  for (const theme of THEME_CATALOG) {
    const validation = validateThemeDefinition(theme);
    if (!validation.valid) {
      throw new Error(
        `Built-in catalog theme "${theme.id}" failed validation: ${validation.errors.join(', ')}`,
      );
    }

    await db
      .insert(themes)
      .values({
        id: theme.id,
        slug: theme.slug,
        name: theme.name,
        headline: theme.headline,
        description: theme.description,
        category: theme.category,
        accessType: theme.accessType,
        requiredTier: theme.requiredTier,
        priceIdr: theme.priceIdr,
        status: theme.status,
        version: theme.version,
        previewOrder: theme.previewOrder ?? 99,
        isInteractiveReady: theme.isInteractiveReady !== false,
        supportedModes: [...theme.supportedModes],
        compatibility: [...theme.compatibility],
        visualTier: theme.visualTier,
        tokens: theme.tokens,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: themes.id,
        set: {
          slug: theme.slug,
          name: theme.name,
          headline: theme.headline,
          description: theme.description,
          category: theme.category,
          accessType: theme.accessType,
          requiredTier: theme.requiredTier,
          priceIdr: theme.priceIdr,
          status: theme.status,
          version: theme.version,
          previewOrder: theme.previewOrder ?? 99,
          isInteractiveReady: theme.isInteractiveReady !== false,
          supportedModes: [...theme.supportedModes],
          compatibility: [...theme.compatibility],
          visualTier: theme.visualTier,
          tokens: theme.tokens,
          updatedAt: now,
        },
      });
  }
  catalogSynced = true;
}

export async function ensureThemeSchemaAndCatalogDb(): Promise<void> {
  if (!ensureThemeSchemaPromise) {
    ensureThemeSchemaPromise = (async () => {
      try {
        await db.execute(
          sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS active_theme_id text`,
        );

        await db.execute(sql`
          CREATE TABLE IF NOT EXISTS themes (
            id text PRIMARY KEY,
            slug text NOT NULL UNIQUE,
            name text NOT NULL,
            headline text NOT NULL DEFAULT '',
            description text NOT NULL DEFAULT '',
            category text NOT NULL,
            access_type text NOT NULL,
            required_tier text,
            price_idr integer,
            status text NOT NULL DEFAULT 'published',
            version integer NOT NULL DEFAULT 1,
            preview_order integer NOT NULL DEFAULT 99,
            is_interactive_ready boolean NOT NULL DEFAULT false,
            supported_modes jsonb NOT NULL,
            compatibility jsonb NOT NULL,
            visual_tier text NOT NULL DEFAULT 'starter',
            tokens jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
          )
        `);
        await db.execute(sql`
          CREATE INDEX IF NOT EXISTS themes_status_order_idx
          ON themes (status, preview_order)
        `);

        await db.execute(sql`
          CREATE TABLE IF NOT EXISTS user_owned_themes (
            id text PRIMARY KEY,
            uid text NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
            theme_id text NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
            ownership_source text NOT NULL DEFAULT 'purchase',
            transaction_id text,
            granted_by_uid text,
            acquired_at timestamptz NOT NULL DEFAULT now(),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
          )
        `);
        await db.execute(sql`
          CREATE UNIQUE INDEX IF NOT EXISTS user_owned_themes_uid_theme_unique
          ON user_owned_themes (uid, theme_id)
        `);
        await db.execute(sql`
          CREATE INDEX IF NOT EXISTS user_owned_themes_uid_idx
          ON user_owned_themes (uid)
        `);

        await db.execute(sql`
          CREATE TABLE IF NOT EXISTS theme_audit_logs (
            id text PRIMARY KEY,
            uid text NOT NULL,
            action text NOT NULL,
            theme_id text,
            previous_theme_id text,
            actor_uid text NOT NULL,
            reason text NOT NULL DEFAULT '',
            metadata jsonb,
            created_at timestamptz NOT NULL DEFAULT now()
          )
        `);
        await db.execute(sql`
          CREATE INDEX IF NOT EXISTS theme_audit_logs_uid_idx
          ON theme_audit_logs (uid, created_at)
        `);

        await db.execute(sql`
          CREATE TABLE IF NOT EXISTS theme_purchase_transactions (
            id text PRIMARY KEY,
            reference_id text NOT NULL UNIQUE,
            uid text NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
            theme_id text NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
            theme_name text NOT NULL,
            theme_slug text NOT NULL,
            theme_version integer NOT NULL DEFAULT 1,
            base_amount integer NOT NULL,
            amount integer NOT NULL,
            currency text NOT NULL DEFAULT 'IDR',
            channel_code text NOT NULL DEFAULT 'qris',
            trx_id text,
            status text NOT NULL DEFAULT 'pending',
            qr_string text,
            pay_url text,
            failure_reason text,
            expires_at timestamptz,
            paid_at timestamptz,
            entitlement_granted_at timestamptz,
            refunded_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
          )
        `);
        await db.execute(sql`
          CREATE INDEX IF NOT EXISTS theme_purchase_tx_uid_idx
          ON theme_purchase_transactions (uid, created_at)
        `);
        await db.execute(sql`
          CREATE INDEX IF NOT EXISTS theme_purchase_tx_uid_theme_idx
          ON theme_purchase_transactions (uid, theme_id)
        `);
        await db.execute(sql`
          CREATE INDEX IF NOT EXISTS theme_purchase_tx_trx_idx
          ON theme_purchase_transactions (trx_id)
        `);

        await syncBuiltinThemeCatalogToDb();
      } catch (err) {
        if (isTransientDbError(err)) {
          ensureThemeSchemaPromise = null;
          throw err;
        }
        if (isSchemaPermissionError(err)) {
          await syncBuiltinThemeCatalogToDb().catch(() => {});
          return;
        }
        ensureThemeSchemaPromise = null;
        throw err;
      }
    })();
  }

  return ensureThemeSchemaPromise;
}

function deserializeThemeRow(row: typeof themes.$inferSelect): ThemeDefinition | null {
  const candidate: ThemeDefinition = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    headline: row.headline,
    description: row.description,
    category: row.category as ThemeCategory,
    accessType: row.accessType as ThemeDefinition['accessType'],
    requiredTier: (row.requiredTier as PlanTier | null) ?? null,
    priceIdr: typeof row.priceIdr === 'number' ? row.priceIdr : null,
    status: row.status as ThemeStatus,
    version: row.version,
    previewOrder: row.previewOrder,
    isInteractiveReady: Boolean(row.isInteractiveReady),
    supportedModes: (Array.isArray(row.supportedModes)
      ? row.supportedModes
      : ['light', 'dark']) as readonly ThemeMode[],
    compatibility: (Array.isArray(row.compatibility)
      ? row.compatibility
      : ['dashboard']) as readonly ThemeCompatibilityScope[],
    visualTier: row.visualTier as VisualTier,
    tokens: row.tokens,
  };

  if (!validateThemeDefinition(candidate).valid) {
    return null;
  }
  return candidate;
}

export async function listPublishedThemesCatalogDb(): Promise<ThemeDefinition[]> {
  try {
    await ensureThemeSchemaAndCatalogDb();
    const rows = await withDbRetry(() =>
      db
        .select()
        .from(themes)
        .where(eq(themes.status, 'published'))
        .orderBy(asc(themes.previewOrder), asc(themes.name)),
    );

    const parsed = rows
      .map(deserializeThemeRow)
      .filter((item): item is ThemeDefinition => Boolean(item));

    if (parsed.length === 0) {
      return THEME_CATALOG.filter((item) => item.status === 'published');
    }
    return parsed;
  } catch (error) {
    if (isTransientDbError(error)) {
      return THEME_CATALOG.filter((item) => item.status === 'published');
    }
    logDbError('listPublishedThemesCatalogDb', error);
    throw new Error('Gagal memuat katalog tema.', { cause: error });
  }
}

export async function getPublishedThemeBySlugDb(
  rawSlug: string,
): Promise<ThemeDefinition | null> {
  const normalized = rawSlug.trim().toLowerCase();
  if (!normalized || !/^[a-z0-9-]+$/.test(normalized)) {
    throw new AppHttpError(400, 'Identifier tema tidak valid.');
  }

  try {
    await ensureThemeSchemaAndCatalogDb();
    const rows = await withDbRetry(() =>
      db.select().from(themes).where(eq(themes.slug, normalized)).limit(1),
    );
    const row = rows[0];
    if (!row || row.status !== 'published') {
      return null;
    }
    return deserializeThemeRow(row);
  } catch (error) {
    if (isAppHttpError(error)) throw error;
    if (isTransientDbError(error)) {
      const local = THEME_CATALOG.find(
        (t) => t.slug === normalized && t.status === 'published',
      );
      return local ?? null;
    }
    logDbError('getPublishedThemeBySlugDb', error);
    throw new Error('Gagal memuat detail tema.', { cause: error });
  }
}

async function getUserOwnedThemeIdsDb(uid: string): Promise<{
  ownedThemeIds: string[];
  grantedThemeIds: string[];
}> {
  const rows = await withDbRetry(() =>
    db.select().from(userOwnedThemes).where(eq(userOwnedThemes.uid, uid)),
  );

  const ownedSet = new Set<string>();
  const grantedSet = new Set<string>();
  for (const row of rows) {
    ownedSet.add(row.themeId);
    if (row.ownershipSource === 'admin_grant') {
      grantedSet.add(row.themeId);
    }
  }
  return {
    ownedThemeIds: Array.from(ownedSet),
    grantedThemeIds: Array.from(grantedSet),
  };
}

export async function getUserThemeEntitlementsDb(
  uid: string,
  email: string,
): Promise<ThemeEntitlementsState> {
  try {
    await ensureThemeSchemaAndCatalogDb();
    const [userRows, sub, ownership, catalog] = await Promise.all([
      db.select().from(users).where(eq(users.uid, uid)).limit(1),
      getOrCreateSubscription(uid, email),
      getUserOwnedThemeIdsDb(uid),
      listPublishedThemesCatalogDb(),
    ]);

    const userRow = userRows[0];
    const effectiveTier = resolveEffectiveTier(
      sub.planTier,
      sub.planExpiresAt ? sub.planExpiresAt.getTime() : null,
      Date.now(),
      sub.isPermanentAgency,
    ).effectiveTier;
    const preferredMode = userRow
      ? parseThemePreference(userRow.themePreference).mode
      : 'light';
    const ctx = {
      effectiveTier,
      ownedThemeIds: ownership.ownedThemeIds,
      grantedThemeIds: ownership.grantedThemeIds,
    };

    const resolution = resolveActiveTheme(
      userRow?.activeThemeId ?? null,
      ctx,
      preferredMode,
      catalog,
    );
    const accessible = getAccessibleThemes(ctx, catalog);

    return {
      effectiveTier,
      requestedThemeId: resolution.requestedThemeId,
      activeThemeId: resolution.theme.id,
      resolvedMode: resolution.resolvedMode,
      usedFallback: resolution.usedFallback,
      resolutionReason: resolution.reason,
      ownedThemeIds: ownership.ownedThemeIds,
      grantedThemeIds: ownership.grantedThemeIds,
      accessibleThemeIds: accessible.map((t) => t.id),
      catalog,
    };
  } catch (error) {
    if (isAppHttpError(error)) throw error;
    if (isTransientDbError(error)) {
      const catalog = [...THEME_CATALOG];
      const resolution = resolveActiveTheme(null, { effectiveTier: 'starter' }, 'light', catalog);
      return {
        effectiveTier: 'starter',
        requestedThemeId: null,
        activeThemeId: resolution.theme.id,
        resolvedMode: resolution.resolvedMode,
        usedFallback: false,
        resolutionReason: resolution.reason,
        ownedThemeIds: [],
        grantedThemeIds: [],
        accessibleThemeIds: ['starter'],
        catalog,
      };
    }
    logDbError('getUserThemeEntitlementsDb', error);
    throw new Error('Gagal memuat hak akses tema pengguna.', { cause: error });
  }
}

export async function activateUserThemeDb(
  uid: string,
  email: string,
  rawThemeId: unknown,
) {
  let targetThemeId: string | null = null;
  if (rawThemeId !== null && rawThemeId !== undefined) {
    if (typeof rawThemeId !== 'string') {
      throw new AppHttpError(400, 'Format themeId tidak valid.');
    }
    const cleaned = rawThemeId.trim().toLowerCase();
    if (cleaned.length > 0) {
      if (!/^[a-z0-9-]+$/.test(cleaned) || cleaned.length > 64) {
        throw new AppHttpError(400, 'Identifier tema tidak valid.');
      }
      targetThemeId = cleaned;
    }
  }

  try {
    await ensureThemeSchemaAndCatalogDb();
    const [userRows, sub, ownership, catalog] = await Promise.all([
      db.select().from(users).where(eq(users.uid, uid)).limit(1),
      getOrCreateSubscription(uid, email),
      getUserOwnedThemeIdsDb(uid),
      listPublishedThemesCatalogDb(),
    ]);

    const userRow = userRows[0];
    if (!userRow) {
      throw new AppHttpError(404, 'Profil pengguna tidak ditemukan.');
    }

    const effectiveTier = resolveEffectiveTier(
      sub.planTier,
      sub.planExpiresAt ? sub.planExpiresAt.getTime() : null,
      Date.now(),
      sub.isPermanentAgency,
    ).effectiveTier;
    const ctx = {
      effectiveTier,
      ownedThemeIds: ownership.ownedThemeIds,
      grantedThemeIds: ownership.grantedThemeIds,
    };

    if (targetThemeId !== null) {
      const candidate = catalog.find(
        (item) => item.id === targetThemeId || item.slug === targetThemeId,
      );
      if (!candidate || candidate.status !== 'published') {
        throw new AppHttpError(404, 'Tema tidak ditemukan atau belum dipublikasikan.');
      }
      if (candidate.isInteractiveReady === false) {
        throw new AppHttpError(
          400,
          `Tema ${candidate.name} sedang disiapkan dan belum dapat diaktifkan penuh.`,
          'THEME_COMING_SOON',
        );
      }
      if (!validateThemeDefinition(candidate).valid) {
        throw new AppHttpError(400, 'Konfigurasi tema tidak valid.');
      }

      const access = canAccessTheme(candidate, ctx);
      if (!access.allowed) {
        if (access.reason === 'tier_required' && candidate.requiredTier) {
          const requiredPlanName =
            PLAN_DEFINITIONS[candidate.requiredTier as PaidPlanTier]?.name ??
            candidate.requiredTier;
          throw new AppHttpError(
            403,
            `Tema ${candidate.name} tersedia mulai paket ${requiredPlanName}.`,
            'THEME_TIER_REQUIRED',
          );
        }
        throw new AppHttpError(
          403,
          `Anda belum memiliki akses untuk tema ${candidate.name}.`,
          'THEME_OWNERSHIP_REQUIRED',
        );
      }
      targetThemeId = candidate.id;
    }

    const now = new Date();
    const previousThemeId = userRow.activeThemeId ?? null;

    const updated = await db.transaction(async (tx) => {
      const rows = await tx
        .update(users)
        .set({
          activeThemeId: targetThemeId,
          updatedAt: now,
        })
        .where(eq(users.uid, uid))
        .returning();

      await tx.insert(themeAuditLogs).values({
        id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
        uid,
        action: targetThemeId ? 'activate_theme' : 'reset_to_tier_default',
        themeId: targetThemeId,
        previousThemeId,
        actorUid: uid,
        reason: targetThemeId ? 'user_selected' : 'tier_default_requested',
        metadata: { effectiveTier },
        createdAt: now,
      });

      return rows[0];
    });

    if (!updated) {
      throw new AppHttpError(404, 'Profil pengguna tidak ditemukan.');
    }

    const entitlements = await getUserThemeEntitlementsDb(uid, email);
    return {
      profile: serializeUser(updated),
      entitlements,
    };
  } catch (error) {
    if (isAppHttpError(error)) throw error;
    logDbError('activateUserThemeDb', error);
    throw new Error('Gagal mengaktifkan tema pilihan Anda.', { cause: error });
  }
}

export async function grantUserThemeOwnershipDb(input: {
  uid: string;
  themeId: string;
  ownershipSource: 'purchase' | 'admin_grant' | 'promo';
  actorUid: string;
  transactionId?: string | null;
  reason?: string;
}) {
  const cleanThemeId = input.themeId.trim().toLowerCase();
  if (!cleanThemeId || !/^[a-z0-9-]+$/.test(cleanThemeId)) {
    throw new AppHttpError(400, 'Identifier tema tidak valid.');
  }

  await ensureThemeSchemaAndCatalogDb();
  const themeRows = await db
    .select({ id: themes.id })
    .from(themes)
    .where(eq(themes.id, cleanThemeId))
    .limit(1);
  if (!themeRows[0]) {
    throw new AppHttpError(404, 'Tema tidak ditemukan di katalog.');
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .insert(userOwnedThemes)
      .values({
        id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
        uid: input.uid,
        themeId: cleanThemeId,
        ownershipSource: input.ownershipSource,
        transactionId: input.transactionId ?? null,
        grantedByUid:
          input.ownershipSource === 'admin_grant' ? input.actorUid : null,
        acquiredAt: now,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({
        target: [userOwnedThemes.uid, userOwnedThemes.themeId],
      });

    await tx.insert(themeAuditLogs).values({
      id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
      uid: input.uid,
      action:
        input.ownershipSource === 'admin_grant'
          ? 'grant_ownership'
          : 'record_ownership',
      themeId: cleanThemeId,
      previousThemeId: null,
      actorUid: input.actorUid,
      reason: input.reason ?? input.ownershipSource,
      metadata: {
        ownershipSource: input.ownershipSource,
        transactionId: input.transactionId ?? null,
      },
      createdAt: now,
    });
  });
}

// ============================================================================
// Phase 4 — One-Time Theme Purchase Persistence & Idempotent Fulfillment
// ============================================================================

const VALID_THEME_PURCHASE_STATUSES = new Set<ThemePurchaseTransactionStatus>([
  'pending',
  'paid',
  'failed',
  'expired',
  'refunded',
  'cancelled',
]);

function normalizeThemePurchaseStatus(
  raw: string | null | undefined,
): ThemePurchaseTransactionStatus {
  if (raw && VALID_THEME_PURCHASE_STATUSES.has(raw as ThemePurchaseTransactionStatus)) {
    return raw as ThemePurchaseTransactionStatus;
  }
  return 'pending';
}

export function serializeThemePurchaseTransaction(
  row: typeof themePurchaseTransactions.$inferSelect,
): ThemePurchaseTransaction {
  return {
    id: row.id,
    referenceId: row.referenceId,
    uid: row.uid,
    themeId: row.themeId,
    themeName: row.themeName,
    themeSlug: row.themeSlug,
    themeVersion: row.themeVersion,
    baseAmount: row.baseAmount,
    amount: row.amount,
    currency: row.currency,
    channelCode: row.channelCode,
    trxId: row.trxId ?? null,
    status: normalizeThemePurchaseStatus(row.status),
    qrString: row.qrString ?? null,
    payUrl: row.payUrl ?? null,
    failureReason: row.failureReason ?? null,
    expiresAtMs: row.expiresAt ? row.expiresAt.getTime() : null,
    paidAtMs: row.paidAt ? row.paidAt.getTime() : null,
    entitlementGrantedAtMs: row.entitlementGrantedAt
      ? row.entitlementGrantedAt.getTime()
      : null,
    refundedAtMs: row.refundedAt ? row.refundedAt.getTime() : null,
    createdAtMs: row.createdAt.getTime(),
    updatedAtMs: row.updatedAt.getTime(),
  };
}

export async function prepareThemePurchaseCheckoutDb(
  uid: string,
  rawThemeId: unknown,
): Promise<{
  theme: ThemeDefinition;
  baseAmount: number;
  amount: number;
  reusableTx: ThemePurchaseTransaction | null;
}> {
  if (typeof rawThemeId !== 'string') {
    throw new AppHttpError(400, 'Identifier tema wajib disertakan.', 'INVALID_THEME_ID');
  }
  const cleanId = rawThemeId.trim().toLowerCase();
  if (!cleanId || !/^[a-z0-9-]+$/.test(cleanId) || cleanId.length > 64) {
    throw new AppHttpError(400, 'Identifier tema tidak valid.', 'INVALID_THEME_ID');
  }

  await ensureThemeSchemaAndCatalogDb();

  const themeRows = await withDbRetry(() =>
    db
      .select()
      .from(themes)
      .where(or(eq(themes.id, cleanId), eq(themes.slug, cleanId)))
      .limit(1),
  );
  const row = themeRows[0];
  if (!row || row.status !== 'published') {
    throw new AppHttpError(404, 'Tema tidak ditemukan atau belum tersedia.', 'THEME_NOT_FOUND');
  }

  const parsed = deserializeThemeRow(row);
  if (!parsed) {
    throw new AppHttpError(400, 'Konfigurasi tema tidak valid.', 'THEME_INVALID');
  }

  if (parsed.accessType !== 'exclusive') {
    throw new AppHttpError(
      400,
      'Tema bawaan paket tidak dijual secara terpisah.',
      'THEME_NOT_PURCHASABLE',
    );
  }

  if (parsed.isInteractiveReady === false) {
    throw new AppHttpError(
      400,
      `Tema ${parsed.name} sedang disiapkan dan belum tersedia untuk pembelian.`,
      'THEME_COMING_SOON',
    );
  }

  if (
    typeof parsed.priceIdr !== 'number' ||
    !Number.isInteger(parsed.priceIdr) ||
    parsed.priceIdr < 1000
  ) {
    throw new AppHttpError(
      400,
      `Harga pembelian untuk tema ${parsed.name} belum ditetapkan.`,
      'THEME_PRICE_UNAVAILABLE',
    );
  }

  const ownedRows = await withDbRetry(() =>
    db
      .select({ id: userOwnedThemes.id })
      .from(userOwnedThemes)
      .where(and(eq(userOwnedThemes.uid, uid), eq(userOwnedThemes.themeId, parsed.id)))
      .limit(1),
  );
  if (ownedRows[0]) {
    throw new AppHttpError(
      409,
      `Anda sudah memiliki akses permanen ke tema ${parsed.name}.`,
      'THEME_ALREADY_OWNED',
    );
  }

  const now = new Date();
  const reusableRows = await withDbRetry(() =>
    db
      .select()
      .from(themePurchaseTransactions)
      .where(
        and(
          eq(themePurchaseTransactions.uid, uid),
          eq(themePurchaseTransactions.themeId, parsed.id),
          eq(themePurchaseTransactions.status, 'pending'),
          eq(themePurchaseTransactions.amount, parsed.priceIdr!),
          or(
            isNotNull(themePurchaseTransactions.qrString),
            isNotNull(themePurchaseTransactions.payUrl),
          ),
          or(
            isNull(themePurchaseTransactions.expiresAt),
            gt(themePurchaseTransactions.expiresAt, now),
          ),
        ),
      )
      .orderBy(desc(themePurchaseTransactions.createdAt))
      .limit(1),
  );

  return {
    theme: parsed,
    baseAmount: parsed.priceIdr,
    amount: parsed.priceIdr,
    reusableTx: reusableRows[0]
      ? serializeThemePurchaseTransaction(reusableRows[0])
      : null,
  };
}

export async function createPendingThemePurchaseTxDb(input: {
  referenceId: string;
  uid: string;
  theme: ThemeDefinition;
  baseAmount: number;
  amount: number;
  channelCode: string;
}): Promise<ThemePurchaseTransaction> {
  await ensureThemeSchemaAndCatalogDb();
  const now = new Date();
  const rows = await withDbRetry(() =>
    db
      .insert(themePurchaseTransactions)
      .values({
        id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
        referenceId: input.referenceId,
        uid: input.uid,
        themeId: input.theme.id,
        themeName: input.theme.name,
        themeSlug: input.theme.slug,
        themeVersion: input.theme.version,
        baseAmount: input.baseAmount,
        amount: input.amount,
        currency: 'IDR',
        channelCode: input.channelCode,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      })
      .returning(),
  );
  return serializeThemePurchaseTransaction(rows[0]);
}

export async function updateThemePurchaseGatewayDataDb(
  referenceId: string,
  data: {
    trxId: string;
    qrString: string | null;
    payUrl: string | null;
    expiresAt: Date | null;
  },
): Promise<ThemePurchaseTransaction | null> {
  await ensureThemeSchemaAndCatalogDb();
  const rows = await withDbRetry(() =>
    db
      .update(themePurchaseTransactions)
      .set({
        trxId: data.trxId,
        qrString: data.qrString,
        payUrl: data.payUrl,
        expiresAt: data.expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(themePurchaseTransactions.referenceId, referenceId))
      .returning(),
  );
  return rows[0] ? serializeThemePurchaseTransaction(rows[0]) : null;
}

export async function getThemePurchaseTxByRefOrTrxIdDb(
  idOrRef: string,
): Promise<ThemePurchaseTransaction | null> {
  const clean = idOrRef.trim();
  if (!clean) return null;
  await ensureThemeSchemaAndCatalogDb();
  const rows = await withDbRetry(() =>
    db
      .select()
      .from(themePurchaseTransactions)
      .where(
        or(
          eq(themePurchaseTransactions.referenceId, clean),
          eq(themePurchaseTransactions.trxId, clean),
          eq(themePurchaseTransactions.id, clean),
        ),
      )
      .limit(1),
  );
  return rows[0] ? serializeThemePurchaseTransaction(rows[0]) : null;
}

export async function listUserThemePurchaseTransactionsDb(
  uid: string,
  limit = 20,
): Promise<ThemePurchaseTransaction[]> {
  await ensureThemeSchemaAndCatalogDb();
  const rows = await withDbRetry(() =>
    db
      .select()
      .from(themePurchaseTransactions)
      .where(eq(themePurchaseTransactions.uid, uid))
      .orderBy(desc(themePurchaseTransactions.createdAt))
      .limit(Math.max(1, Math.min(50, limit))),
  );
  return rows.map(serializeThemePurchaseTransaction);
}

export async function updateThemePurchaseStatusDb(
  referenceId: string,
  status: 'failed' | 'expired',
  reason?: string,
): Promise<ThemePurchaseTransaction | null> {
  await ensureThemeSchemaAndCatalogDb();
  const now = new Date();
  const updated = await db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(themePurchaseTransactions)
      .where(eq(themePurchaseTransactions.referenceId, referenceId))
      .for('update');
    const row = rows[0];
    if (!row) return null;
    if (row.status === 'paid' || row.status === 'refunded' || row.status === status) {
      return row;
    }

    const updatedRows = await tx
      .update(themePurchaseTransactions)
      .set({
        status,
        failureReason: reason ?? row.failureReason,
        updatedAt: now,
      })
      .where(eq(themePurchaseTransactions.id, row.id))
      .returning();

    await tx.insert(themeAuditLogs).values({
      id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
      uid: row.uid,
      action: status === 'expired' ? 'purchase_expired' : 'purchase_failed',
      themeId: row.themeId,
      previousThemeId: null,
      actorUid: 'system-billing',
      reason: reason ?? status,
      metadata: { referenceId: row.referenceId, trxId: row.trxId },
      createdAt: now,
    });

    return updatedRows[0] ?? row;
  });

  return updated ? serializeThemePurchaseTransaction(updated) : null;
}

export async function applyPaidThemePurchaseIdempotentDb(
  referenceId: string,
  paidAt: Date = new Date(),
): Promise<{
  alreadyApplied: boolean;
  tx: ThemePurchaseTransaction;
} | null> {
  await ensureThemeSchemaAndCatalogDb();
  const now = new Date();

  const result = await db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(themePurchaseTransactions)
      .where(eq(themePurchaseTransactions.referenceId, referenceId))
      .for('update');
    const row = rows[0];
    if (!row) return null;

    if (row.status === 'refunded' || row.status === 'cancelled') {
      return {
        alreadyApplied: true,
        justUnlocked: false,
        txRow: row,
      };
    }

    if (row.status === 'paid' && row.entitlementGrantedAt !== null) {
      return {
        alreadyApplied: true,
        justUnlocked: false,
        txRow: row,
      };
    }

    const updatedRows = await tx
      .update(themePurchaseTransactions)
      .set({
        status: 'paid',
        paidAt: row.paidAt ?? paidAt,
        entitlementGrantedAt: row.entitlementGrantedAt ?? now,
        updatedAt: now,
      })
      .where(eq(themePurchaseTransactions.id, row.id))
      .returning();

    await tx
      .insert(userOwnedThemes)
      .values({
        id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
        uid: row.uid,
        themeId: row.themeId,
        ownershipSource: 'purchase',
        transactionId: row.referenceId,
        grantedByUid: null,
        acquiredAt: now,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({
        target: [userOwnedThemes.uid, userOwnedThemes.themeId],
      });

    await tx.insert(themeAuditLogs).values({
      id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
      uid: row.uid,
      action: 'purchase_unlock',
      themeId: row.themeId,
      previousThemeId: null,
      actorUid: row.uid,
      reason: 'paymenku_qris_paid',
      metadata: {
        referenceId: row.referenceId,
        trxId: row.trxId ?? null,
        amount: row.amount,
        currency: row.currency,
        themeVersion: row.themeVersion,
      },
      createdAt: now,
    });

    return {
      alreadyApplied: false,
      justUnlocked: true,
      txRow: updatedRows[0] ?? row,
    };
  });

  if (!result) return null;

  if (result.justUnlocked) {
    await createNotificationDb({
      userId: result.txRow.uid,
      category: 'billing',
      eventKey: `theme_paid:${result.txRow.referenceId}`,
      title: 'Tema eksklusif terbuka',
      message: `Pembelian tema ${result.txRow.themeName} berhasil dikonfirmasi dan kini tersimpan di koleksi Tema Saya.`,
      link: '/themes',
    });
  }

  return {
    alreadyApplied: result.alreadyApplied,
    tx: serializeThemePurchaseTransaction(result.txRow),
  };
}

export async function applyRefundedOrCancelledThemePurchaseDb(
  referenceId: string,
  targetStatus: 'refunded' | 'cancelled',
  reason?: string,
): Promise<{
  changed: boolean;
  tx: ThemePurchaseTransaction;
} | null> {
  await ensureThemeSchemaAndCatalogDb();
  const now = new Date();

  const result = await db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(themePurchaseTransactions)
      .where(eq(themePurchaseTransactions.referenceId, referenceId))
      .for('update');
    const row = rows[0];
    if (!row) return null;

    if (row.status === targetStatus) {
      return {
        changed: false,
        revokedActiveTheme: false,
        txRow: row,
      };
    }

    const updatedRows = await tx
      .update(themePurchaseTransactions)
      .set({
        status: targetStatus,
        failureReason: reason ?? row.failureReason,
        refundedAt:
          targetStatus === 'refunded' ? (row.refundedAt ?? now) : row.refundedAt,
        updatedAt: now,
      })
      .where(eq(themePurchaseTransactions.id, row.id))
      .returning();

    let revokedActiveTheme = false;
    if (targetStatus === 'refunded') {
      await tx
        .delete(userOwnedThemes)
        .where(
          and(
            eq(userOwnedThemes.uid, row.uid),
            eq(userOwnedThemes.themeId, row.themeId),
            eq(userOwnedThemes.ownershipSource, 'purchase'),
            eq(userOwnedThemes.transactionId, row.referenceId),
          ),
        );

      const userRows = await tx
        .select({ activeThemeId: users.activeThemeId })
        .from(users)
        .where(eq(users.uid, row.uid))
        .limit(1);

      if (userRows[0]?.activeThemeId === row.themeId) {
        const remainingOwned = await tx
          .select({ id: userOwnedThemes.id })
          .from(userOwnedThemes)
          .where(
            and(
              eq(userOwnedThemes.uid, row.uid),
              eq(userOwnedThemes.themeId, row.themeId),
            ),
          )
          .limit(1);

        if (!remainingOwned[0]) {
          revokedActiveTheme = true;
          await tx
            .update(users)
            .set({
              activeThemeId: null,
              updatedAt: now,
            })
            .where(eq(users.uid, row.uid));
        }
      }
    }

    await tx.insert(themeAuditLogs).values({
      id: crypto.randomUUID().replace(/-/g, '').slice(0, 24),
      uid: row.uid,
      action:
        targetStatus === 'refunded' ? 'purchase_refunded' : 'purchase_cancelled',
      themeId: row.themeId,
      previousThemeId: revokedActiveTheme ? row.themeId : null,
      actorUid: 'system-billing',
      reason: reason ?? targetStatus,
      metadata: {
        referenceId: row.referenceId,
        trxId: row.trxId ?? null,
        revokedActiveTheme,
      },
      createdAt: now,
    });

    return {
      changed: true,
      revokedActiveTheme,
      txRow: updatedRows[0] ?? row,
    };
  });

  if (!result) return null;

  if (result.changed && targetStatus === 'refunded') {
    await createNotificationDb({
      userId: result.txRow.uid,
      category: 'billing',
      eventKey: `theme_refunded:${result.txRow.referenceId}`,
      title: 'Pembelian tema direfund',
      message: result.revokedActiveTheme
        ? `Transaksi tema ${result.txRow.themeName} telah direfund. Tampilan akun Anda dikembalikan ke tema bawaan paket.`
        : `Transaksi tema ${result.txRow.themeName} telah direfund dan akses kepemilikan diperbarui.`,
      link: '/themes',
    });
  }

  return {
    changed: result.changed,
    tx: serializeThemePurchaseTransaction(result.txRow),
  };
}

