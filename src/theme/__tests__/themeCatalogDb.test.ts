import test from 'node:test';
import assert from 'node:assert/strict';

process.env.USE_DUMMY_DB = 'true';

import { and, eq } from 'drizzle-orm';
import { db } from '@/src/db/index';
import {
  themeAuditLogs,
  themes,
  userOwnedThemes,
  userSubscriptions,
} from '@/src/db/schema';
import {
  activateUserThemeDb,
  applyPaidThemePurchaseIdempotentDb,
  applyRefundedOrCancelledThemePurchaseDb,
  createPendingThemePurchaseTxDb,
  ensureThemeSchemaAndCatalogDb,
  getPublishedThemeBySlugDb,
  getUserThemeEntitlementsDb,
  grantUserThemeOwnershipDb,
  listPublishedThemesCatalogDb,
  listUserThemePurchaseTransactionsDb,
  prepareThemePurchaseCheckoutDb,
  updateThemePurchaseGatewayDataDb,
  updateThemePurchaseStatusDb,
} from '@/src/db/themes';
import { createUserProfileDb, getUserByUid } from '@/src/db/usersAndTeams';
import {
  normalizePaymenkuStatus,
  normalizePaymenkuStatusDetailed,
} from '@/src/lib/paymenku';
import { PLUS_THEME } from '@/src/theme';

test('Phase 3 DB catalog, tier entitlements, exclusive ownership grant, and server activation flow', async () => {
  await ensureThemeSchemaAndCatalogDb();

  const catalog = await listPublishedThemesCatalogDb();
  assert.equal(catalog.length, 9);
  assert.equal(catalog[0]?.id, 'starter');

  const proDetail = await getPublishedThemeBySlugDb('pro');
  assert.equal(proDetail?.id, 'pro');

  const testUid = 'phase3_test_user_01';
  const testEmail = 'phase3.user@example.com';

  const profile = await createUserProfileDb({
    uid: testUid,
    name: 'Tester Tema',
    email: testEmail,
    photoURL: '',
  });
  assert.ok(profile);
  assert.equal(profile.activeThemeId, null);

  // Starter account defaults to starter and cannot activate Pro or coming-soon themes
  const starterEnt = await getUserThemeEntitlementsDb(testUid, testEmail);
  assert.equal(starterEnt.effectiveTier, 'starter');
  assert.equal(starterEnt.activeThemeId, 'starter');
  assert.deepEqual(starterEnt.accessibleThemeIds, ['starter']);

  await assert.rejects(
    () => activateUserThemeDb(testUid, testEmail, 'pro'),
    (err: { status?: number; code?: string }) =>
      err.status === 403 && err.code === 'THEME_TIER_REQUIRED',
  );

  await assert.rejects(
    () => activateUserThemeDb(testUid, testEmail, 'clean-futuristic'),
    (err: { status?: number; code?: string }) =>
      err.status === 400 && err.code === 'THEME_COMING_SOON',
  );

  await assert.rejects(
    () => activateUserThemeDb(testUid, testEmail, 'feminine'),
    (err: { status?: number; code?: string }) =>
      err.status === 403 && err.code === 'THEME_OWNERSHIP_REQUIRED',
  );

  await assert.rejects(
    () => activateUserThemeDb(testUid, testEmail, 'paper'),
    (err: { status?: number; code?: string }) =>
      err.status === 403 && err.code === 'THEME_OWNERSHIP_REQUIRED',
  );

  // Grant Feminine ownership to Starter user -> activates without upgrading tier
  await grantUserThemeOwnershipDb({
    uid: testUid,
    themeId: 'feminine',
    ownershipSource: 'admin_grant',
    actorUid: 'system-test',
    reason: 'feminine_launch_test',
  });

  const activatedFeminine = await activateUserThemeDb(testUid, testEmail, 'feminine');
  assert.equal(activatedFeminine.profile.activeThemeId, 'feminine');
  assert.equal(activatedFeminine.entitlements.activeThemeId, 'feminine');
  assert.equal(activatedFeminine.entitlements.effectiveTier, 'starter');
  assert.ok(activatedFeminine.entitlements.ownedThemeIds.includes('feminine'));

  // Grant Paper ownership to Starter user -> activates without upgrading tier
  await grantUserThemeOwnershipDb({
    uid: testUid,
    themeId: 'paper',
    ownershipSource: 'admin_grant',
    actorUid: 'system-test',
    reason: 'paper_launch_test',
  });

  const activatedPaper = await activateUserThemeDb(testUid, testEmail, 'paper');
  assert.equal(activatedPaper.profile.activeThemeId, 'paper');
  assert.equal(activatedPaper.entitlements.activeThemeId, 'paper');
  assert.equal(activatedPaper.entitlements.effectiveTier, 'starter');
  assert.ok(activatedPaper.entitlements.ownedThemeIds.includes('paper'));

  // Simulate an interactive-ready exclusive theme owned by a Starter user
  await db.insert(themes).values({
    id: 'paper-edition',
    slug: 'paper-edition',
    name: 'Paper Edition',
    headline: 'Edisi siap pakai',
    description: 'Tema eksklusif siap pakai untuk pengujian kepemilikan.',
    category: 'editorial',
    accessType: 'exclusive',
    requiredTier: null,
    priceIdr: null,
    status: 'published',
    version: 1,
    previewOrder: 20,
    isInteractiveReady: true,
    supportedModes: ['light', 'dark'],
    compatibility: ['dashboard', 'forms'],
    visualTier: 'starter',
    tokens: PLUS_THEME.tokens,
  });

  // Unowned exclusive theme must be blocked
  await assert.rejects(
    () => activateUserThemeDb(testUid, testEmail, 'paper-edition'),
    (err: { status?: number; code?: string }) =>
      err.status === 403 && err.code === 'THEME_OWNERSHIP_REQUIRED',
  );

  // Grant ownership -> Starter user can now activate it!
  await grantUserThemeOwnershipDb({
    uid: testUid,
    themeId: 'paper-edition',
    ownershipSource: 'purchase',
    actorUid: 'system-test',
    transactionId: 'tx-test-001',
    reason: 'unit_test',
  });

  const activated = await activateUserThemeDb(testUid, testEmail, 'paper-edition');
  assert.equal(activated.profile.activeThemeId, 'paper-edition');
  assert.equal(activated.entitlements.activeThemeId, 'paper-edition');
  assert.ok(activated.entitlements.ownedThemeIds.includes('paper-edition'));

  const fetchedUser = await getUserByUid(testUid);
  assert.equal(fetchedUser?.activeThemeId, 'paper-edition');

  // Resetting to null restores tier default resolution
  await db
    .update(userSubscriptions)
    .set({
      planTier: 'pic',
      planExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    })
    .where(eq(userSubscriptions.uid, testUid));

  const resetResult = await activateUserThemeDb(testUid, testEmail, null);
  assert.equal(resetResult.profile.activeThemeId, null);
  assert.equal(resetResult.entitlements.effectiveTier, 'pic');
  assert.equal(resetResult.entitlements.activeThemeId, 'plus');
});

test('Phase 4 one-time theme purchase checkout, idempotent unlock, tier isolation, expiry retention, and refund rollback', async () => {
  await ensureThemeSchemaAndCatalogDb();

  const buyerUid = 'phase4_buyer_01';
  const buyerEmail = 'phase4.buyer@example.com';

  await createUserProfileDb({
    uid: buyerUid,
    name: 'Pembeli Tema',
    email: buyerEmail,
    photoURL: '',
  });

  // 1. Server price & purchasability guards
  await assert.rejects(
    () => prepareThemePurchaseCheckoutDb(buyerUid, 'plus'),
    (err: { status?: number; code?: string }) =>
      err.status === 400 && err.code === 'THEME_NOT_PURCHASABLE',
  );

  await assert.rejects(
    () => prepareThemePurchaseCheckoutDb(buyerUid, 'clean-futuristic'),
    (err: { status?: number; code?: string }) =>
      err.status === 400 && err.code === 'THEME_COMING_SOON',
  );

  await assert.rejects(
    () => prepareThemePurchaseCheckoutDb(buyerUid, 'paper'),
    (err: { status?: number; code?: string }) =>
      err.status === 400 && err.code === 'THEME_PRICE_UNAVAILABLE',
  );

  await assert.rejects(
    () => prepareThemePurchaseCheckoutDb(buyerUid, 'feminine'),
    (err: { status?: number; code?: string }) =>
      err.status === 400 && err.code === 'THEME_PRICE_UNAVAILABLE',
  );

  await assert.rejects(
    () => prepareThemePurchaseCheckoutDb(buyerUid, 'paper-edition'),
    (err: { status?: number; code?: string }) =>
      err.status === 400 && err.code === 'THEME_PRICE_UNAVAILABLE',
  );

  // Insert an interactive-ready priced exclusive theme for purchase flow testing
  await db.insert(themes).values({
    id: 'clean-atelier',
    slug: 'clean-atelier',
    name: 'Clean Atelier',
    headline: 'Minimalis editorial siap beli',
    description: 'Tema eksklusif berbayar satu kali untuk verifikasi checkout Phase 4.',
    category: 'editorial',
    accessType: 'exclusive',
    requiredTier: null,
    priceIdr: 29000,
    status: 'published',
    version: 2,
    previewOrder: 21,
    isInteractiveReady: true,
    supportedModes: ['light', 'dark'],
    compatibility: ['dashboard', 'forms'],
    visualTier: 'starter',
    tokens: PLUS_THEME.tokens,
  });

  // 2. Prepare checkout derives price strictly from DB & creates pending tx
  const prepared = await prepareThemePurchaseCheckoutDb(buyerUid, 'clean-atelier');
  assert.equal(prepared.amount, 29000);
  assert.equal(prepared.baseAmount, 29000);
  assert.equal(prepared.reusableTx, null);

  const refId = 'FBZ-THM-CLEANATELIER-TEST-001';
  await createPendingThemePurchaseTxDb({
    referenceId: refId,
    uid: buyerUid,
    theme: prepared.theme,
    baseAmount: prepared.baseAmount,
    amount: prepared.amount,
    channelCode: 'qris3',
  });
  const pendingWithGateway = await updateThemePurchaseGatewayDataDb(refId, {
    trxId: 'TRX-THM-9001',
    qrString: '00020101021226680016ID.CO.QRIS.WWW',
    payUrl: 'https://paymenku.com/pay/TRX-THM-9001',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  assert.ok(pendingWithGateway);
  assert.equal(pendingWithGateway.status, 'pending');

  // Calling prepare again before payment reuses existing valid pending transaction
  const preparedReuse = await prepareThemePurchaseCheckoutDb(buyerUid, 'clean-atelier');
  assert.equal(preparedReuse.reusableTx?.referenceId, refId);
  assert.equal(preparedReuse.reusableTx?.trxId, 'TRX-THM-9001');

  // 3. Idempotent payment unlock (simulate double webhook/status poll)
  const firstUnlock = await applyPaidThemePurchaseIdempotentDb(refId, new Date());
  assert.ok(firstUnlock);
  assert.equal(firstUnlock.alreadyApplied, false);
  assert.equal(firstUnlock.tx.status, 'paid');
  assert.ok(firstUnlock.tx.entitlementGrantedAtMs !== null);

  const secondUnlock = await applyPaidThemePurchaseIdempotentDb(refId, new Date());
  assert.ok(secondUnlock);
  assert.equal(secondUnlock.alreadyApplied, true);

  const ownedRows = await db
    .select()
    .from(userOwnedThemes)
    .where(
      and(
        eq(userOwnedThemes.uid, buyerUid),
        eq(userOwnedThemes.themeId, 'clean-atelier'),
      ),
    );
  assert.equal(ownedRows.length, 1);
  assert.equal(ownedRows[0].ownershipSource, 'purchase');
  assert.equal(ownedRows[0].transactionId, refId);

  const unlockLogs = await db
    .select()
    .from(themeAuditLogs)
    .where(
      and(
        eq(themeAuditLogs.uid, buyerUid),
        eq(themeAuditLogs.action, 'purchase_unlock'),
      ),
    );
  assert.equal(unlockLogs.length, 1);

  // 4. Verify Starter subscription tier & expiry were NEVER altered by theme purchase
  const entAfterPurchase = await getUserThemeEntitlementsDb(buyerUid, buyerEmail);
  assert.equal(entAfterPurchase.effectiveTier, 'starter');
  assert.ok(entAfterPurchase.ownedThemeIds.includes('clean-atelier'));
  assert.ok(entAfterPurchase.accessibleThemeIds.includes('clean-atelier'));

  const subRows = await db
    .select()
    .from(userSubscriptions)
    .where(eq(userSubscriptions.uid, buyerUid));
  assert.equal(subRows[0]?.planTier, 'starter');
  assert.equal(subRows[0]?.planExpiresAt ?? null, null);

  // Duplicate checkout attempt after ownership is unlocked must return 409 THEME_ALREADY_OWNED
  await assert.rejects(
    () => prepareThemePurchaseCheckoutDb(buyerUid, 'clean-atelier'),
    (err: { status?: number; code?: string }) =>
      err.status === 409 && err.code === 'THEME_ALREADY_OWNED',
  );

  // 5. Activate purchased theme & verify it persists after Pass upgrade -> expiry downgrade
  await activateUserThemeDb(buyerUid, buyerEmail, 'clean-atelier');
  await db
    .update(userSubscriptions)
    .set({
      planTier: 'pic',
      planExpiresAt: new Date(Date.now() - 60_000), // Expired Pass
    })
    .where(eq(userSubscriptions.uid, buyerUid));

  const entAfterPassExpiry = await getUserThemeEntitlementsDb(buyerUid, buyerEmail);
  assert.equal(entAfterPassExpiry.effectiveTier, 'starter');
  assert.equal(entAfterPassExpiry.activeThemeId, 'clean-atelier');

  // 6. Refund handling revokes purchase ownership + falls back active theme safely
  const refundRes = await applyRefundedOrCancelledThemePurchaseDb(
    refId,
    'refunded',
    'chargeback_test',
  );
  assert.ok(refundRes);
  assert.equal(refundRes.changed, true);
  assert.equal(refundRes.tx.status, 'refunded');

  // Re-applying paid unlock on refunded tx must NOT grant ownership
  const replayOnRefunded = await applyPaidThemePurchaseIdempotentDb(refId, new Date());
  assert.ok(replayOnRefunded);
  assert.equal(replayOnRefunded.alreadyApplied, true);
  assert.equal(replayOnRefunded.tx.status, 'refunded');

  const entAfterRefund = await getUserThemeEntitlementsDb(buyerUid, buyerEmail);
  assert.equal(entAfterRefund.activeThemeId, 'starter');
  assert.equal(entAfterRefund.ownedThemeIds.includes('clean-atelier'), false);

  // 7. Expired / failed tx status + user history list + gateway status normalization
  const expiredRefId = 'FBZ-THM-CLEANATELIER-TEST-002';
  await createPendingThemePurchaseTxDb({
    referenceId: expiredRefId,
    uid: buyerUid,
    theme: prepared.theme,
    baseAmount: 29000,
    amount: 29000,
    channelCode: 'qris3',
  });
  const expiredTx = await updateThemePurchaseStatusDb(
    expiredRefId,
    'expired',
    'timeout_test',
  );
  assert.equal(expiredTx?.status, 'expired');

  const history = await listUserThemePurchaseTransactionsDb(buyerUid, 10);
  assert.equal(history.length, 2);

  assert.equal(normalizePaymenkuStatusDetailed('settled'), 'paid');
  assert.equal(normalizePaymenkuStatusDetailed('refunded'), 'refunded');
  assert.equal(normalizePaymenkuStatusDetailed('cancelled'), 'cancelled');
  assert.equal(normalizePaymenkuStatus('refunded'), 'failed');
  assert.equal(normalizePaymenkuStatus('expired'), 'expired');
});

