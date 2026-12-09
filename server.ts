import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import express, { type Request, type Response } from 'express';
import {
  computeCreditUsageIdr,
  computeReferralDiscountIdr,
  getPlanDurationPrice,
  isValidPassDurationDays,
  isValidPaygItemId,
  PAYG_ITEMS,
  PLAN_DEFINITIONS,
  PLAN_TIER_RANK,
  REFERRAL_RECEIVER_DISCOUNT_PERCENT,
  resolveEffectiveTier,
  type PaidPlanTier,
  type PassDurationDays,
  type PaygItemId,
} from './src/config/plans.ts';
import {
  applyPaidTransactionIdempotent,
  checkAndIncrementFormQuota,
  createAndApplyZeroAmountCreditTransaction,
  createPendingTransaction,
  findReusablePendingTransaction,
  getBillingAccountExtras,
  getOrCreateSubscription,
  getTransactionByReferenceId,
  getTransactionByTrxId,
  isPermanentAgencyEmail,
  listUserTransactions,
  resolveEffectiveLimits,
  resolveMonthlyFormsUsed,
  syncFormsFloorAndGetSubscription,
  updatePdfWatermarkConfigDb,
  updateTransactionGatewayData,
  updateTransactionStatus,
  validateReferralCodeForCheckout,
  type BillingAccountExtras,
  type BillingTransactionRecord,
  type SubscriptionRecord,
} from './src/db/billing.ts';
import {
  getMaintenanceStateDb,
  isMaintenanceAdminEmail,
} from './src/db/maintenance.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  requireAuth,
  resolveAuthenticatedUser,
  type AuthRequest,
} from './src/middleware/auth.ts';
import { createAppRoutes } from './src/routes/appRoutes.ts';
import { isAppHttpError, isSafeId, isTransientDbError } from './src/db/errors.ts';
import {
  assertAccountSecuredDb,
  backfillLegacyUsersOnBootDb,
} from './src/db/usersAndTeams.ts';
import {
  applyPaidThemePurchaseIdempotentDb,
  applyRefundedOrCancelledThemePurchaseDb,
  createPendingThemePurchaseTxDb,
  ensureThemeSchemaAndCatalogDb,
  getThemePurchaseTxByRefOrTrxIdDb,
  getUserThemeEntitlementsDb,
  listUserThemePurchaseTransactionsDb,
  prepareThemePurchaseCheckoutDb,
  updateThemePurchaseGatewayDataDb,
  updateThemePurchaseStatusDb,
} from './src/db/themes.ts';
import {
  cleanPaymenkuEnv,
  createPaymenkuQrisTransaction,
  discoverPaymenkuQrisChannels,
  extractPaymenkuCreateFields,
  extractPaymenkuErrorMessage,
  fetchPaymenkuTransactionStatus,
  getPaymenkuApiKey,
  getPaymenkuBaseUrl,
  getPaymenkuQrisChannels,
  parseOptionalDate,
  readPaymenkuJson,
  unwrapPaymenkuData,
  verifyWebhookSecretIfConfigured,
} from './src/lib/paymenku.ts';
import { broadcastTopics } from './src/realtime/sseHub.ts';
import {
  ensureFormQuotaColumnsDb,
  getUploadQuestionForFormUploadDb,
} from './src/db/formsAndSubmissions.ts';
import { ensurePasswordResetSchemaDb } from './src/db/passwordReset.ts';
import {
  deleteEncryptedSensitiveObject,
  storeEncryptedPaymentProofFile,
  storeEncryptedSensitiveFile,
  validateSensitiveUploadAgainstSettings,
} from './src/lib/sensitiveVault.ts';
import {
  createPaymentProofRecordDb,
  preparePaymentProofUploadDb,
} from './src/db/paymentProofs.ts';
import {
  checkStorageAndNotifyIfNeeded,
  getCloudinaryCredentials,
  isStorageAlertRecipientEmail,
} from './src/lib/storageMonitor.ts';
import {
  injectOgMetadataIntoHtml,
  resolveSharePageMetadata,
  type SharePreviewType,
} from './src/lib/ogMetadata.ts';

const cleanEnv = cleanPaymenkuEnv;

const THEME_CHECKOUT_RATE_WINDOW_MS = 60_000;
const THEME_CHECKOUT_RATE_MAX = 8;
const themeCheckoutRateLog = new Map<string, number[]>();

function checkThemeCheckoutRateLimit(uid: string): boolean {
  const now = Date.now();
  const prev = themeCheckoutRateLog.get(uid) ?? [];
  const recent = prev.filter((ts) => now - ts < THEME_CHECKOUT_RATE_WINDOW_MS);
  if (recent.length >= THEME_CHECKOUT_RATE_MAX) {
    themeCheckoutRateLog.set(uid, recent);
    return false;
  }
  recent.push(now);
  themeCheckoutRateLog.set(uid, recent);
  return true;
}



function serializeTransaction(tx: BillingTransactionRecord) {
  return {
    referenceId: tx.referenceId,
    trxId: tx.trxId,
    itemKind: tx.itemKind === 'payg' ? 'payg' : 'pass',
    paygItemId: tx.paygItemId ?? null,
    planTier: tx.planTier,
    durationDays: tx.durationDays,
    baseAmount: tx.baseAmount ?? tx.amount,
    amount: tx.amount,
    referralCodeUsed: tx.referralCodeUsed ?? null,
    referralDiscountIdr: tx.referralDiscountIdr ?? 0,
    creditUsedIdr: tx.creditUsedIdr ?? 0,
    channelCode: tx.channelCode,
    status: tx.status,
    qrString: tx.qrString,
    payUrl: tx.payUrl,
    expiresAtMs: tx.expiresAt ? tx.expiresAt.getTime() : null,
    paidAtMs: tx.paidAt ? tx.paidAt.getTime() : null,
    createdAtMs: tx.createdAt.getTime(),
  };
}

function serializeEntitlement(
  sub: SubscriptionRecord,
  extras: BillingAccountExtras,
  transactions: BillingTransactionRecord[] = [],
) {
  const nowMs = Date.now();
  const expiresMs = sub.planExpiresAt ? sub.planExpiresAt.getTime() : null;
  const permanent = Boolean(
    sub.isPermanentAgency || isPermanentAgencyEmail(sub.email),
  );
  const { effectiveTier, isActivePass, isExpired, isPermanent } =
    resolveEffectiveTier(sub.planTier, expiresMs, nowMs, permanent);
  return {
    planTier: permanent ? 'agency' : sub.planTier,
    effectiveTier,
    isActivePass,
    isExpired,
    isPermanent,
    isStorageAlertAdmin: isStorageAlertRecipientEmail(sub.email),
    planExpiresAtMs: permanent ? null : expiresMs,
    formsCreatedTotal: sub.formsCreatedTotal,
    formsCreatedThisMonth: resolveMonthlyFormsUsed(sub, nowMs),
    formsQuotaPeriod: effectiveTier === 'starter' ? 'monthly' : 'total',
    limits: resolveEffectiveLimits(effectiveTier, sub, nowMs),
    isFirstTimeBuyer: extras.isFirstTimeBuyer,
    canUseReferralDiscount: extras.canUseReferralDiscount,
    canShareReferral: extras.canShareReferral,
    referralCode: extras.referralCode,
    creditBalanceIdr: extras.creditBalanceIdr,
    creditExpiresAtMs: extras.creditExpiresAtMs,
    reservedCreditIdr: extras.reservedCreditIdr,
    availableCreditIdr: extras.availableCreditIdr,
    referralStats: extras.referralStats,
    creditLedger: extras.creditLedger,
    addons: {
      extraFormsQuota: sub.extraFormsQuota,
      extraRecapsQuota: sub.extraRecapsQuota,
      extraTakeItemListsQuota: sub.extraTakeItemListsQuota,
      extraMembersQuota: sub.extraMembersQuota,
      extraPartnersQuota: sub.extraPartnersQuota,
      vaultAddonExpiresAtMs: sub.vaultAddonExpiresAt
        ? sub.vaultAddonExpiresAt.getTime()
        : null,
      multipageAddonExpiresAtMs: sub.multipageAddonExpiresAt
        ? sub.multipageAddonExpiresAt.getTime()
        : null,
      cleanPdfAddonExpiresAtMs: sub.cleanPdfAddonExpiresAt
        ? sub.cleanPdfAddonExpiresAt.getTime()
        : null,
      customPdfLogoAddonExpiresAtMs: sub.customPdfLogoAddonExpiresAt
        ? sub.customPdfLogoAddonExpiresAt.getTime()
        : null,
      componentAddonsExpiresAt: sub.componentAddonsExpiresAt ?? {},
    },
    pdfWatermarkConfig: sub.pdfWatermarkConfig,
    transactions: transactions.map(serializeTransaction),
  };
}



function sanitizeFileSegment(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'file';
}

function isRawResourceType(fileName: string, contentType: string): boolean {
  const mime = contentType.toLowerCase();
  const lowerName = fileName.toLowerCase();
  if (mime.startsWith('image/') || mime.startsWith('video/')) {
    return false;
  }
  if (mime === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return false;
  }
  if (/\.(png|jpe?g|webp|gif|bmp|svg|avif|mp4|webm|mov)$/.test(lowerName)) {
    return false;
  }
  return true;
}

async function renderPublicSharePage(
  req: Request,
  res: Response,
  type: SharePreviewType,
  id: string,
  transformDevHtml?: (url: string, html: string) => Promise<string>,
) {
  const indexPath =
    process.env.NODE_ENV === 'production'
      ? path.resolve(process.cwd(), 'dist', 'index.html')
      : path.resolve(process.cwd(), 'index.html');

  try {
    const meta = await resolveSharePageMetadata(req, type, id);
    const rawHtml = fs.readFileSync(indexPath, 'utf-8');
    let html = injectOgMetadataIntoHtml(rawHtml, meta);
    if (transformDevHtml) {
      html = await transformDevHtml(req.originalUrl, html);
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    console.error('Error rendering public share page:', err);
    res.sendFile(indexPath);
  }
}

async function startServer(): Promise<void> {
  try {
    const migratedCount = await backfillLegacyUsersOnBootDb();
    if (migratedCount > 0) {
      console.log(`Auto-backfilled ${migratedCount} legacy user record(s) with generated usernames.`);
    }
  } catch (error) {
    console.warn('Deferred legacy user backfill on startup:', error instanceof Error ? error.message : error);
  }

  try {
    await ensureThemeSchemaAndCatalogDb();
  } catch (error) {
    console.warn('Deferred theme catalog initialization on startup:', error instanceof Error ? error.message : error);
  }

  const app = express();
  app.set('trust proxy', 1);
  const port = Number(process.env.PORT || 3000);
  let viteServer: { transformIndexHtml: (url: string, html: string) => Promise<string> } | null = null;
  const transformDevHtml = async (url: string, html: string) =>
    viteServer ? viteServer.transformIndexHtml(url, html) : html;

  app.get('/take/:listId', (req, res) => {
    void renderPublicSharePage(req, res, 'take', req.params.listId, transformDevHtml);
  });
  app.get('/f/:formId', (req, res) => {
    void renderPublicSharePage(req, res, 'form', req.params.formId, transformDevHtml);
  });
  app.get('/share/:shareToken', (req, res) => {
    void renderPublicSharePage(req, res, 'share', req.params.shareToken, transformDevHtml);
  });
  app.get('/invite/:inviteToken', (req, res) => {
    void renderPublicSharePage(req, res, 'invite', req.params.inviteToken, transformDevHtml);
  });
  app.get('/u/:username', (req, res) => {
    void renderPublicSharePage(req, res, 'profile', req.params.username, transformDevHtml);
  });
  app.get('/forms/:formId/preview', (req, res) => {
    void renderPublicSharePage(req, res, 'preview', req.params.formId, transformDevHtml);
  });
  app.get('/forms/:formId/sheet', (req, res) => {
    void renderPublicSharePage(req, res, 'sheet', req.params.formId, transformDevHtml);
  });

  app.post(
    '/api/sensitive-files/upload',
    async (req: Request, res: Response, next) => {
      try {
        const maintenance = await getMaintenanceStateDb();
        if (maintenance.phase !== 'locked') {
          next();
          return;
        }
        const { user } = await resolveAuthenticatedUser(req).catch(() => ({
          user: null,
        }));
        if (user && isMaintenanceAdminEmail(user.email)) {
          next();
          return;
        }
        res.status(503).json({
          error:
            maintenance.message ||
            'Sistem sedang dalam pemeliharaan. Semua aktivitas ditahan sementara.',
          code: 'MAINTENANCE_LOCKED',
        });
      } catch {
        next();
      }
    },
    requireAuth,
    express.raw({ type: 'application/octet-stream', limit: '26mb' }),
    async (req: AuthRequest, res: Response) => {
      try {
        const formId = String(req.headers['x-form-id'] ?? '').trim();
        const submissionId = String(req.headers['x-submission-id'] ?? '').trim();
        const questionId = String(req.headers['x-question-id'] ?? '').trim();
        if (!isSafeId(formId) || !isSafeId(submissionId) || !isSafeId(questionId)) {
          res.status(400).json({ error: 'Parameter unggahan sensitif content tidak valid.' });
          return;
        }

        const rawNameHeader = String(req.headers['x-file-name'] ?? 'file-sensitif');
        let fileName = 'file-sensitif';
        try {
          fileName = decodeURIComponent(rawNameHeader).trim().slice(0, 200) || 'file-sensitif';
        } catch {
          fileName = rawNameHeader.trim().slice(0, 200) || 'file-sensitif';
        }

        const contentType =
          String(req.headers['x-file-content-type'] ?? 'application/octet-stream')
            .trim()
            .slice(0, 120) || 'application/octet-stream';

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'Isi file tidak boleh kosong.' });
          return;
        }

        const { uploadSettings } = await getUploadQuestionForFormUploadDb(
          formId,
          questionId,
          req.user!.uid,
        );
        const validation = validateSensitiveUploadAgainstSettings(
          fileName,
          contentType,
          req.body.length,
          uploadSettings,
        );
        if (!validation.valid) {
          res.status(400).json({ error: validation.error || 'Sensitif content tidak valid.' });
          return;
        }

        const stored = await storeEncryptedSensitiveFile({
          formId,
          submissionId,
          questionId,
          plaintext: req.body,
        });

        res.json({
          fileName,
          fileSize: req.body.length,
          contentType,
          storagePath: stored.storagePath,
          downloadURL: '',
          isSensitive: true,
          storageProvider: stored.storageProvider,
        });
      } catch (error) {
        if (isAppHttpError(error)) {
          res.status(error.status).json({ error: error.message, code: error.code });
          return;
        }
        if (isTransientDbError(error)) {
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in POST /api/sensitive-files/upload:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal mengunggah dan mengenkripsi sensitif content.',
        });
      }
    },
  );

  const decodeUriHeader = (raw: unknown, fallback = '', maxLen = 200): string => {
    const str = String(raw ?? '').trim();
    if (!str) return fallback;
    try {
      return decodeURIComponent(str).trim().slice(0, maxLen) || fallback;
    } catch {
      return str.slice(0, maxLen) || fallback;
    }
  };

  app.post(
    '/api/payment-proofs/upload',
    async (req: Request, res: Response, next) => {
      try {
        const maintenance = await getMaintenanceStateDb();
        if (maintenance.phase !== 'locked') {
          next();
          return;
        }
        const { user } = await resolveAuthenticatedUser(req).catch(() => ({
          user: null,
        }));
        if (user && isMaintenanceAdminEmail(user.email)) {
          next();
          return;
        }
        res.status(503).json({
          error:
            maintenance.message ||
            'Sistem sedang dalam pemeliharaan. Semua aktivitas ditahan sementara.',
          code: 'MAINTENANCE_LOCKED',
        });
      } catch {
        next();
      }
    },
    requireAuth,
    express.raw({ type: 'application/octet-stream', limit: '26mb' }),
    async (req: AuthRequest, res: Response) => {
      let storedPath: string | null = null;
      try {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'File bukti pembayaran tidak boleh kosong.' });
          return;
        }

        const sourceType = decodeUriHeader(req.headers['x-source-type'], '', 40);
        const sourceId = decodeUriHeader(req.headers['x-source-id'], '', 260);
        const scope = decodeUriHeader(req.headers['x-scope'], 'general', 20);
        const rowKey = decodeUriHeader(req.headers['x-row-key'], '', 160);
        const groupBy = decodeUriHeader(req.headers['x-group-by'], '', 80);
        const rowLabel = decodeUriHeader(req.headers['x-row-label'], '', 160);
        const targetUid = decodeUriHeader(req.headers['x-target-uid'], '', 128);
        const caption = decodeUriHeader(req.headers['x-caption'], '', 200);
        const fileName = decodeUriHeader(
          req.headers['x-file-name'],
          'bukti-pembayaran',
          200,
        );
        const contentType = decodeUriHeader(
          req.headers['x-file-content-type'],
          'application/octet-stream',
          120,
        );
        const sharedRaw = String(req.headers['x-shared-with-recipient'] ?? 'true')
          .trim()
          .toLowerCase();
        const sharedWithRecipient = sharedRaw !== 'false' && sharedRaw !== '0';

        const prepared = await preparePaymentProofUploadDb({
          actorUid: req.user!.uid,
          actorEmail: String(req.user!.email ?? ''),
          actorName: String(req.user!.name ?? ''),
          sourceType,
          sourceId,
          scope,
          rowKey: rowKey || undefined,
          groupBy: groupBy || undefined,
          rowLabel: rowLabel || undefined,
          targetUid: targetUid || undefined,
          fileName,
          contentType,
          buffer: req.body,
        });

        const stored = await storeEncryptedPaymentProofFile({
          ownerId: req.user!.uid,
          sourceType: prepared.sourceType,
          sourceId: prepared.sourceId,
          proofId: prepared.proofId,
          plaintext: req.body,
        });
        storedPath = stored.storagePath;

        const proof = await createPaymentProofRecordDb({
          proofId: prepared.proofId,
          ownerId: req.user!.uid,
          ownerName: prepared.ownerName,
          sourceType: prepared.sourceType,
          sourceId: prepared.sourceId,
          scope: prepared.scope,
          rowKey: prepared.rowKey,
          groupBy: prepared.groupBy,
          rowLabel: prepared.rowLabel,
          targetUid: prepared.targetUid,
          sharedWithRecipient,
          caption,
          fileName,
          contentType: prepared.verifiedContentType,
          fileSize: req.body.length,
          storagePath: stored.storagePath,
          storageProvider: stored.storageProvider,
        });

        res.json({ proof });
      } catch (error) {
        if (storedPath) {
          await deleteEncryptedSensitiveObject(storedPath).catch(() => {});
        }
        if (isAppHttpError(error)) {
          res.status(error.status).json({ error: error.message, code: error.code });
          return;
        }
        if (isTransientDbError(error)) {
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in POST /api/payment-proofs/upload:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal mengunggah bukti pembayaran.',
        });
      }
    },
  );

  app.use(
    express.json({
      limit: '5mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  app.use('/api', async (req: Request, res: Response, next) => {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      next();
      return;
    }

    const apiPath = req.path;
    if (
      apiPath === '/realtime/stream' ||
      apiPath === '/billing/webhook' ||
      apiPath === '/admin/maintenance' ||
      apiPath === '/auth/logout'
    ) {
      next();
      return;
    }

    try {
      const maintenance = await getMaintenanceStateDb();
      if (maintenance.phase !== 'locked') {
        next();
        return;
      }

      if (apiPath === '/auth/google' && typeof req.body?.idToken === 'string') {
        const decodedGoogle = await adminAuth
          .verifyIdToken(req.body.idToken.trim())
          .catch(() => null);
        if (
          decodedGoogle?.email_verified === true &&
          isMaintenanceAdminEmail(decodedGoogle.email)
        ) {
          next();
          return;
        }
      }

      const { user } = await resolveAuthenticatedUser(req).catch(() => ({
        user: null,
      }));
      if (user && isMaintenanceAdminEmail(user.email)) {
        next();
        return;
      }

      res.status(503).json({
        error:
          maintenance.message ||
          'Sistem sedang dalam pemeliharaan. Semua aktivitas ditahan sementara.',
        code: 'MAINTENANCE_LOCKED',
      });
    } catch {
      next();
    }
  });

  app.use('/api', createAppRoutes());

  app.get('/api/billing/me', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? `${uid}@forbuz.local`;
      const existingFormsRaw = Number(req.query.existingForms);
      const existingForms =
        Number.isFinite(existingFormsRaw) && existingFormsRaw >= 0
          ? existingFormsRaw
          : undefined;

      const [sub, transactions] = await Promise.all([
        syncFormsFloorAndGetSubscription(uid, email, existingForms),
        listUserTransactions(uid, 20),
      ]);
      const extras = await getBillingAccountExtras(sub);

      res.json(serializeEntitlement(sub, extras, transactions));
    } catch (error) {
      if (isTransientDbError(error)) {
        console.warn(
          'Transient DB error in GET /api/billing/me:',
          error instanceof Error ? error.message : error,
        );
        res.status(503).json({
          error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
          code: 'DB_UNAVAILABLE',
        });
        return;
      }
      console.error('Error in GET /api/billing/me:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Gagal memuat status paket langganan.',
      });
    }
  });

  app.put(
    '/api/billing/pdf-watermark',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? `${uid}@forbuz.local`;
        const updatedSub = await updatePdfWatermarkConfigDb(
          uid,
          email,
          req.body,
        );
        const [extras, transactions] = await Promise.all([
          getBillingAccountExtras(updatedSub),
          listUserTransactions(uid, 20),
        ]);
        res.json(serializeEntitlement(updatedSub, extras, transactions));
      } catch (error) {
        if (isAppHttpError(error)) {
          res.status(error.status).json({ error: error.message, code: error.code });
          return;
        }
        if (isTransientDbError(error)) {
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in PUT /api/billing/pdf-watermark:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal menyimpan pengaturan watermark PDF.',
        });
      }
    },
  );

  app.post(
    '/api/billing/forms/check-and-increment',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? `${uid}@forbuz.local`;
        const existingFormsRaw = Number(req.body?.existingForms);
        const existingForms =
          Number.isFinite(existingFormsRaw) && existingFormsRaw >= 0
            ? existingFormsRaw
            : undefined;

        const result = await checkAndIncrementFormQuota(uid, email, existingForms);
        if (!result.allowed && isPermanentAgencyEmail(email)) {
          res.json({
            allowed: true,
            effectiveTier: 'agency',
            formsCreatedTotal: result.formsCreatedTotal + 1,
            formsCreatedThisMonth: result.formsCreatedThisMonth + 1,
            maxFormsTotal: null,
          });
          return;
        }
        if (!result.allowed) {
          res.status(403).json({
            error: result.message || 'Kuota pembuatan formulir telah tercapai.',
            ...result,
          });
          return;
        }

        res.json(result);
      } catch (error) {
        if (isTransientDbError(error)) {
          console.warn(
            'Transient DB error in POST /api/billing/forms/check-and-increment:',
            error instanceof Error ? error.message : error,
          );
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in POST /api/billing/forms/check-and-increment:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal memeriksa kuota pembuatan formulir.',
        });
      }
    },
  );

  app.get(
    '/api/billing/referral/validate',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? `${uid}@forbuz.local`;
        const rawCode = typeof req.query.code === 'string' ? req.query.code : '';
        const validation = await validateReferralCodeForCheckout(uid, email, rawCode);
        res.json({
          valid: validation.valid,
          code: validation.code ?? null,
          discountPercent: REFERRAL_RECEIVER_DISCOUNT_PERCENT,
          reason: validation.reason ?? null,
        });
      } catch (error) {
        if (isTransientDbError(error)) {
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal memvalidasi kode referral.',
        });
      }
    },
  );

  app.post(
    '/api/billing/checkout',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      const uid = req.user!.uid;
      const email = req.user!.email ?? `${uid}@forbuz.local`;
      const rawItemKind = req.body?.itemKind === 'payg' ? 'payg' : 'pass';
      const rawPaygItemId = req.body?.paygItemId;
      const rawTier = req.body?.planTier;
      const rawDuration = req.body?.durationDays;
      const rawReferralCode =
        typeof req.body?.referralCode === 'string' ? req.body.referralCode.trim() : '';
      const useCredit = Boolean(req.body?.useCredit);

      let paygItemId: PaygItemId | null = null;
      let planTier: PaidPlanTier | 'payg' = 'pic';
      let durationDays: number = 30;

      if (rawItemKind === 'payg') {
        if (!isValidPaygItemId(rawPaygItemId)) {
          res.status(400).json({ error: 'Pilihan item Ketengan tidak valid.' });
          return;
        }
        if (rawReferralCode) {
          res.status(400).json({
            error: 'Kode referral tidak berlaku untuk pembelian Ketengan.',
          });
          return;
        }
        paygItemId = rawPaygItemId;
        planTier = 'payg';
        durationDays = PAYG_ITEMS[paygItemId].durationDays ?? 0;
      } else {
        if (rawTier !== 'pic' && rawTier !== 'creator' && rawTier !== 'agency') {
          res.status(400).json({ error: 'Pilihan paket tidak valid.' });
          return;
        }
        let parsedDurationDays: PassDurationDays = 30;
        if (rawDuration !== undefined && rawDuration !== null) {
          const parsedDuration = Number(rawDuration);
          if (!isValidPassDurationDays(parsedDuration)) {
            res.status(400).json({ error: 'Pilihan durasi paket tidak valid (30, 90, atau 180 hari).' });
            return;
          }
          parsedDurationDays = parsedDuration;
        }
        planTier = rawTier;
        durationDays = parsedDurationDays;
      }

      const referenceId =
        rawItemKind === 'payg' && paygItemId
          ? `FBZ-PAYG-${paygItemId.toUpperCase()}-${Date.now()}-${crypto
              .randomBytes(3)
              .toString('hex')
              .toUpperCase()}`
          : `FBZ-${String(planTier).toUpperCase()}-${durationDays}D-${Date.now()}-${crypto
              .randomBytes(3)
              .toString('hex')
              .toUpperCase()}`;

      try {
        await assertAccountSecuredDb(uid);
        const sub = await getOrCreateSubscription(uid, email);
        if (sub.isPermanentAgency || isPermanentAgencyEmail(sub.email)) {
          res.status(400).json({
            error:
              'Akun ini sudah berstatus Business permanen dan tidak perlu berlangganan.',
          });
          return;
        }

        const extras = await getBillingAccountExtras(sub);

        if (rawItemKind === 'pass') {
          const currentResolved = resolveEffectiveTier(
            sub.planTier,
            sub.planExpiresAt ? sub.planExpiresAt.getTime() : null,
            Date.now(),
            sub.isPermanentAgency,
          );
          if (
            currentResolved.isActivePass &&
            PLAN_TIER_RANK[currentResolved.effectiveTier] >
              PLAN_TIER_RANK[planTier as PaidPlanTier]
          ) {
            const activeUntil = sub.planExpiresAt
              ? new Intl.DateTimeFormat('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }).format(sub.planExpiresAt)
              : 'akhir masa aktif';
            res.status(400).json({
              error: `Anda masih memiliki ${PLAN_DEFINITIONS[currentResolved.effectiveTier].name} aktif hingga ${activeUntil}. Paket yang lebih rendah dapat dipilih setelah masa aktif saat ini berakhir.`,
            });
            return;
          }
        }

        const baseAmount =
          rawItemKind === 'payg' && paygItemId
            ? PAYG_ITEMS[paygItemId].priceIdr
            : getPlanDurationPrice(
                planTier as PaidPlanTier,
                durationDays as PassDurationDays,
                extras.isFirstTimeBuyer,
              );

        let referralCodeUsed: string | null = null;
        let referrerUid: string | null = null;
        let referralDiscountIdr = 0;

        if (rawItemKind === 'pass' && rawReferralCode) {
          const refValidation = await validateReferralCodeForCheckout(
            uid,
            email,
            rawReferralCode,
          );
          if (!refValidation.valid || !refValidation.code || !refValidation.referrerUid) {
            res.status(400).json({
              error: refValidation.reason || 'Kode referral tidak valid.',
            });
            return;
          }
          referralCodeUsed = refValidation.code;
          referrerUid = refValidation.referrerUid;
          referralDiscountIdr = computeReferralDiscountIdr(baseAmount);
        }

        const subtotalAfterReferral = Math.max(0, baseAmount - referralDiscountIdr);
        const creditUsedIdr = useCredit
          ? computeCreditUsageIdr(subtotalAfterReferral, extras.availableCreditIdr)
          : 0;
        const amount = Math.max(0, subtotalAfterReferral - creditUsedIdr);

        if (amount === 0) {
          if (!useCredit || creditUsedIdr <= 0 || creditUsedIdr < subtotalAfterReferral) {
            res.status(400).json({
              error: 'Saldo kredit tidak mencukupi untuk pembayaran penuh.',
            });
            return;
          }
          const paidCreditTx = await createAndApplyZeroAmountCreditTransaction({
            referenceId,
            uid,
            itemKind: rawItemKind,
            paygItemId,
            planTier,
            durationDays,
            baseAmount,
            referralCodeUsed,
            referrerUid,
            referralDiscountIdr,
            creditUsedIdr,
          });
          res.json(serializeTransaction(paidCreditTx));
          return;
        }

        const apiKey = getPaymenkuApiKey();
        if (!apiKey) {
          res.status(503).json({
            error:
              'Pembayaran QRIS Paymenku belum dikonfigurasi. Atur PAYMENKU_API_KEY pada Secrets environment.',
          });
          return;
        }

        const reusable = await findReusablePendingTransaction({
          uid,
          itemKind: rawItemKind,
          planTier,
          durationDays,
          paygItemId,
          expectedAmount: amount,
          referralCodeUsed,
          creditUsedIdr,
        });
        if (reusable) {
          if (reusable.trxId) {
            const remote = await fetchPaymenkuTransactionStatus(reusable.trxId, apiKey);
            if (
              remote?.status === 'paid' &&
              (remote.amount === null || remote.amount === reusable.amount)
            ) {
              await applyPaidTransactionIdempotent(
                reusable.referenceId,
                remote.paidAt ?? new Date(),
              );
              const paidTx =
                (await getTransactionByReferenceId(reusable.referenceId)) ?? reusable;
              res.json(serializeTransaction(paidTx));
              return;
            }
            if (remote?.status === 'expired' || remote?.status === 'failed') {
              await updateTransactionStatus(reusable.referenceId, remote.status);
            } else {
              res.json(serializeTransaction(reusable));
              return;
            }
          } else {
            res.json(serializeTransaction(reusable));
            return;
          }
        }

        const appUrl =
          cleanEnv(process.env.APP_URL) ||
          `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
        const cleanReturnUrl = `${appUrl.replace(/\/+$/, '')}/account`;
        const customerName =
          (typeof req.body?.customerName === 'string' && req.body.customerName.trim()) ||
          (typeof req.user?.name === 'string' && req.user.name.trim()) ||
          email.split('@')[0] ||
          'Pengguna Forbuz';

        const baseUrl = getPaymenkuBaseUrl();
        const channelsToTry = [...getPaymenkuQrisChannels()];
        const triedChannels = new Set<string>();
        let lastErrorMessage = 'Gagal membuat transaksi QRIS di Paymenku.';
        let createdData: Record<string, unknown> | null = null;
        let usedChannel = channelsToTry[0] || 'qris3';
        let authRejected = false;
        let discoveredAdded = false;

        for (let idx = 0; idx < channelsToTry.length; idx += 1) {
          const channelCode = channelsToTry[idx];
          if (!channelCode || triedChannels.has(channelCode)) continue;
          triedChannels.add(channelCode);

          const gatewayRes = await fetch(`${baseUrl}/transaction/create`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              channel_code: channelCode,
              amount,
              reference_id: referenceId,
              customer_name: customerName.slice(0, 80),
              customer_email: email,
              return_url: cleanReturnUrl,
            }),
          });

          const { okJson, data: gatewayJson } = await readPaymenkuJson(gatewayRes);

          const explicitFailure =
            !okJson || gatewayJson.success === false || gatewayJson.status === 'error';

          if (gatewayRes.ok && !explicitFailure) {
            const candidate = unwrapPaymenkuData(gatewayJson);
            const extracted = extractPaymenkuCreateFields(candidate);
            if (extracted.trxId && (extracted.qrString || extracted.payUrl)) {
              createdData = candidate;
              usedChannel = channelCode;
              break;
            }
          }

          lastErrorMessage = okJson
            ? extractPaymenkuErrorMessage(
                gatewayJson,
                `Gagal membuat transaksi QRIS di Paymenku (HTTP ${gatewayRes.status}).`,
              )
            : `Paymenku mengembalikan respons non-JSON (HTTP ${gatewayRes.status}).`;

          console.warn('Paymenku checkout attempt rejected:', {
            channelCode,
            httpStatus: gatewayRes.status,
            message: lastErrorMessage,
          });

          if (gatewayRes.status === 401) {
            authRejected = true;
            break;
          }

          // If preset channels fail (and auth wasn't rejected), auto-discover active QRIS channels once
          if (!discoveredAdded && idx === channelsToTry.length - 1 && !authRejected) {
            discoveredAdded = true;
            const discovered = await discoverPaymenkuQrisChannels(baseUrl, apiKey);
            for (const code of discovered) {
              if (!triedChannels.has(code)) {
                channelsToTry.push(code);
              }
            }
          }
        }

        await createPendingTransaction({
          referenceId,
          uid,
          itemKind: rawItemKind,
          paygItemId,
          planTier,
          durationDays,
          baseAmount,
          amount,
          referralCodeUsed,
          referrerUid,
          referralDiscountIdr,
          creditUsedIdr,
          channelCode: usedChannel,
        });

        if (!createdData) {
          await updateTransactionStatus(referenceId, 'failed');
          res.status(502).json({ error: lastErrorMessage });
          return;
        }

        const { trxId, qrString, payUrl } = extractPaymenkuCreateFields(createdData);
        const expiresAt =
          parseOptionalDate(createdData.expired_at ?? createdData.expires_at) ??
          new Date(Date.now() + 24 * 60 * 60 * 1000);

        const updated = await updateTransactionGatewayData(referenceId, {
          trxId,
          qrString,
          payUrl,
          expiresAt,
        });

        if (!updated) {
          res.status(500).json({ error: 'Gagal menyimpan detail transaksi QRIS.' });
          return;
        }

        res.json(serializeTransaction(updated));
      } catch (error) {
        if (isAppHttpError(error)) {
          res.status(error.status).json({ error: error.message, code: error.code });
          return;
        }
        if (isTransientDbError(error)) {
          console.warn(
            'Transient DB error in POST /api/billing/checkout:',
            error instanceof Error ? error.message : error,
          );
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in POST /api/billing/checkout:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal memproses checkout QRIS.',
        });
      }
    },
  );

  app.get(
    '/api/billing/status/:id',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? `${uid}@forbuz.local`;
        const id = String(req.params.id || '').trim();
        if (!id) {
          res.status(400).json({ error: 'ID transaksi tidak valid.' });
          return;
        }

        let tx =
          (await getTransactionByReferenceId(id)) ?? (await getTransactionByTrxId(id));

        if (!tx) {
          res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
          return;
        }
        if (tx.uid !== uid) {
          res.status(403).json({ error: 'Akses transaksi ditolak.' });
          return;
        }

        const apiKey = getPaymenkuApiKey();
        if (tx.status === 'pending' && tx.trxId && apiKey) {
          const remote = await fetchPaymenkuTransactionStatus(tx.trxId, apiKey);
          if (remote) {
            if (
              remote.status === 'paid' &&
              (remote.amount === null || remote.amount === tx.amount)
            ) {
              await applyPaidTransactionIdempotent(
                tx.referenceId,
                remote.paidAt ?? new Date(),
              );
            } else if (remote.status === 'expired' || remote.status === 'failed') {
              await updateTransactionStatus(tx.referenceId, remote.status);
            }
            tx = (await getTransactionByReferenceId(tx.referenceId)) ?? tx;
          }
        }

        if (
          tx.status === 'pending' &&
          tx.expiresAt &&
          tx.expiresAt.getTime() <= Date.now()
        ) {
          await updateTransactionStatus(tx.referenceId, 'expired');
          tx = (await getTransactionByReferenceId(tx.referenceId)) ?? {
            ...tx,
            status: 'expired',
          };
        }

        const [sub, transactions] = await Promise.all([
          getOrCreateSubscription(uid, email),
          listUserTransactions(uid, 20),
        ]);
        const extras = await getBillingAccountExtras(sub);

        res.json({
          transaction: serializeTransaction(tx),
          entitlement: serializeEntitlement(sub, extras, transactions),
        });
      } catch (error) {
        if (isTransientDbError(error)) {
          console.warn(
            'Transient DB error in GET /api/billing/status/:id:',
            error instanceof Error ? error.message : error,
          );
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in GET /api/billing/status/:id:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal memeriksa status pembayaran.',
        });
      }
    },
  );

  const handlePaymenkuWebhook = async (
    req: Request & { rawBody?: Buffer },
    res: Response,
  ) => {
    try {
      if (!verifyWebhookSecretIfConfigured(req)) {
        res.status(401).json({ error: 'Invalid webhook signature' });
        return;
      }

      const rawBody = (req.body ?? {}) as Record<string, unknown>;
      const eventName =
        typeof rawBody.event === 'string' ? rawBody.event.trim().toLowerCase() : '';
      const payload = unwrapPaymenkuData(rawBody);
      const referenceId =
        typeof payload.reference_id === 'string'
          ? payload.reference_id.trim()
          : '';
      const trxId =
        typeof payload.trx_id === 'string'
          ? payload.trx_id.trim()
          : typeof payload.id === 'string'
            ? payload.id.trim()
            : '';

      if (!referenceId && !trxId) {
        if (eventName.includes('test') || eventName === 'ping') {
          res.status(200).json({ ok: true, test: true });
          return;
        }
        res.status(400).json({ error: 'Missing reference_id or trx_id' });
        return;
      }

      const tx =
        !referenceId.startsWith('FBZ-THM-')
          ? (referenceId ? await getTransactionByReferenceId(referenceId) : null) ??
            (trxId ? await getTransactionByTrxId(trxId) : null)
          : null;

      if (!tx) {
        const themeTx =
          (referenceId ? await getThemePurchaseTxByRefOrTrxIdDb(referenceId) : null) ??
          (trxId ? await getThemePurchaseTxByRefOrTrxIdDb(trxId) : null);

        if (!themeTx) {
          res.status(200).json({ ok: true, ignored: true });
          return;
        }

        const apiKey = getPaymenkuApiKey();
        const verifyTrxId = themeTx.trxId || trxId;
        if (!apiKey || !verifyTrxId) {
          res.status(200).json({ ok: true, skipped: true });
          return;
        }

        const remote = await fetchPaymenkuTransactionStatus(verifyTrxId, apiKey);
        if (!remote) {
          res.status(502).json({ error: 'Failed to verify with Paymenku' });
          return;
        }

        if (
          remote.detailedStatus === 'paid' &&
          (remote.amount === null || remote.amount === themeTx.amount)
        ) {
          const applied = await applyPaidThemePurchaseIdempotentDb(
            themeTx.referenceId,
            remote.paidAt ?? new Date(),
          );
          if (applied && !applied.alreadyApplied) {
            broadcastTopics(`user:${themeTx.uid}`);
          }
        } else if (
          remote.detailedStatus === 'refunded' ||
          remote.detailedStatus === 'cancelled'
        ) {
          const updated = await applyRefundedOrCancelledThemePurchaseDb(
            themeTx.referenceId,
            remote.detailedStatus,
          );
          if (updated?.changed) {
            broadcastTopics(`user:${themeTx.uid}`);
          }
        } else if (
          themeTx.status === 'pending' &&
          (remote.status === 'expired' || remote.status === 'failed')
        ) {
          await updateThemePurchaseStatusDb(themeTx.referenceId, remote.status);
        }

        res.status(200).json({ ok: true });
        return;
      }

      const apiKey = getPaymenkuApiKey();
      const verifyTrxId = tx.trxId || trxId;
      if (!apiKey || !verifyTrxId) {
        res.status(200).json({ ok: true, skipped: true });
        return;
      }

      const remote = await fetchPaymenkuTransactionStatus(verifyTrxId, apiKey);
      if (!remote) {
        res.status(502).json({ error: 'Failed to verify with Paymenku' });
        return;
      }

      if (
        remote.status === 'paid' &&
        (remote.amount === null || remote.amount === tx.amount)
      ) {
        await applyPaidTransactionIdempotent(
          tx.referenceId,
          remote.paidAt ?? new Date(),
        );
      } else if (
        tx.status === 'pending' &&
        (remote.status === 'expired' || remote.status === 'failed')
      ) {
        await updateTransactionStatus(tx.referenceId, remote.status);
      }

      res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Error in Paymenku webhook handler:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  };

  app.post('/api/billing/webhook', handlePaymenkuWebhook);
  app.post('/webhook/paymenku', handlePaymenkuWebhook);

  // ==========================================================================
  // One-Time Theme Purchase Checkout, Status Verification & History (Phase 4)
  // ==========================================================================
  app.post(
    '/api/themes/purchase/checkout',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? `${uid}@forbuz.local`;

        if (!checkThemeCheckoutRateLimit(uid)) {
          res.status(429).json({
            error:
              'Terlalu banyak permintaan checkout tema. Tunggu sebentar sebelum mencoba lagi.',
            code: 'RATE_LIMITED',
          });
          return;
        }

        await assertAccountSecuredDb(uid);

        const prepared = await prepareThemePurchaseCheckoutDb(uid, req.body?.themeId);
        const apiKey = getPaymenkuApiKey();
        if (!apiKey) {
          res.status(503).json({
            error:
              'Pembayaran QRIS Paymenku belum dikonfigurasi. Atur PAYMENKU_API_KEY pada Secrets environment.',
          });
          return;
        }

        if (prepared.reusableTx) {
          const reusable = prepared.reusableTx;
          if (reusable.trxId) {
            const remote = await fetchPaymenkuTransactionStatus(reusable.trxId, apiKey);
            if (
              remote?.detailedStatus === 'paid' &&
              (remote.amount === null || remote.amount === reusable.amount)
            ) {
              const applied = await applyPaidThemePurchaseIdempotentDb(
                reusable.referenceId,
                remote.paidAt ?? new Date(),
              );
              if (applied && !applied.alreadyApplied) {
                broadcastTopics(`user:${uid}`);
              }
              res.json({
                transaction: applied?.tx ?? reusable,
                reusable: true,
              });
              return;
            }
            if (
              remote?.detailedStatus === 'refunded' ||
              remote?.detailedStatus === 'cancelled'
            ) {
              await applyRefundedOrCancelledThemePurchaseDb(
                reusable.referenceId,
                remote.detailedStatus,
              );
            } else if (remote?.status === 'expired' || remote?.status === 'failed') {
              await updateThemePurchaseStatusDb(reusable.referenceId, remote.status);
            } else {
              res.json({
                transaction: reusable,
                reusable: true,
              });
              return;
            }
          } else {
            res.json({
              transaction: reusable,
              reusable: true,
            });
            return;
          }
        }

        const slugTag = prepared.theme.slug
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 12);
        const referenceId = `FBZ-THM-${slugTag}-${Date.now()}-${crypto
          .randomBytes(3)
          .toString('hex')
          .toUpperCase()}`;

        const appUrl =
          cleanEnv(process.env.APP_URL) ||
          `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
        const cleanReturnUrl = `${appUrl.replace(/\/+$/, '')}/themes`;
        const customerName =
          (typeof req.body?.customerName === 'string' && req.body.customerName.trim()) ||
          (typeof req.user?.name === 'string' && req.user.name.trim()) ||
          email.split('@')[0] ||
          'Pengguna Forbuz';

        const created = await createPaymenkuQrisTransaction({
          apiKey,
          amount: prepared.amount,
          referenceId,
          customerName,
          customerEmail: email,
          returnUrl: cleanReturnUrl,
        });

        await createPendingThemePurchaseTxDb({
          referenceId,
          uid,
          theme: prepared.theme,
          baseAmount: prepared.baseAmount,
          amount: prepared.amount,
          channelCode: created.usedChannel,
        });

        if (!created.ok || !created.trxId) {
          await updateThemePurchaseStatusDb(
            referenceId,
            'failed',
            created.errorMessage || 'gateway_create_failed',
          );
          res.status(502).json({
            error: created.errorMessage || 'Gagal membuat transaksi QRIS tema.',
          });
          return;
        }

        const updated = await updateThemePurchaseGatewayDataDb(referenceId, {
          trxId: created.trxId,
          qrString: created.qrString ?? null,
          payUrl: created.payUrl ?? null,
          expiresAt: created.expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        if (!updated) {
          res.status(500).json({ error: 'Gagal menyimpan detail transaksi QRIS tema.' });
          return;
        }

        res.json({
          transaction: updated,
          reusable: false,
        });
      } catch (error) {
        if (isAppHttpError(error)) {
          res.status(error.status).json({ error: error.message, code: error.code });
          return;
        }
        if (isTransientDbError(error)) {
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in POST /api/themes/purchase/checkout:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal memproses checkout pembelian tema.',
        });
      }
    },
  );

  app.get(
    '/api/themes/purchase/mine',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const transactions = await listUserThemePurchaseTransactionsDb(req.user!.uid, 20);
        res.json({ transactions });
      } catch (error) {
        if (isAppHttpError(error)) {
          res.status(error.status).json({ error: error.message, code: error.code });
          return;
        }
        if (isTransientDbError(error)) {
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in GET /api/themes/purchase/mine:', error);
        res.status(500).json({ error: 'Gagal memuat riwayat pembelian tema.' });
      }
    },
  );

  app.get(
    '/api/themes/purchase/:id/status',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? `${uid}@forbuz.local`;
        const id = String(req.params.id || '').trim();
        if (!id) {
          res.status(400).json({ error: 'ID transaksi tidak valid.' });
          return;
        }

        let tx = await getThemePurchaseTxByRefOrTrxIdDb(id);
        if (!tx) {
          res.status(404).json({ error: 'Transaksi pembelian tema tidak ditemukan.' });
          return;
        }
        if (tx.uid !== uid) {
          res.status(403).json({ error: 'Akses transaksi ditolak.' });
          return;
        }

        const apiKey = getPaymenkuApiKey();
        if (tx.status === 'pending' && tx.trxId && apiKey) {
          const remote = await fetchPaymenkuTransactionStatus(tx.trxId, apiKey);
          if (remote) {
            if (
              remote.detailedStatus === 'paid' &&
              (remote.amount === null || remote.amount === tx.amount)
            ) {
              const applied = await applyPaidThemePurchaseIdempotentDb(
                tx.referenceId,
                remote.paidAt ?? new Date(),
              );
              if (applied && !applied.alreadyApplied) {
                broadcastTopics(`user:${uid}`);
              }
            } else if (
              remote.detailedStatus === 'refunded' ||
              remote.detailedStatus === 'cancelled'
            ) {
              const updated = await applyRefundedOrCancelledThemePurchaseDb(
                tx.referenceId,
                remote.detailedStatus,
              );
              if (updated?.changed) {
                broadcastTopics(`user:${uid}`);
              }
            } else if (remote.status === 'expired' || remote.status === 'failed') {
              await updateThemePurchaseStatusDb(tx.referenceId, remote.status);
            }
            tx = (await getThemePurchaseTxByRefOrTrxIdDb(tx.referenceId)) ?? tx;
          }
        }

        if (
          tx.status === 'pending' &&
          tx.expiresAtMs &&
          tx.expiresAtMs <= Date.now()
        ) {
          tx =
            (await updateThemePurchaseStatusDb(
              tx.referenceId,
              'expired',
              'qris_expired',
            )) ?? { ...tx, status: 'expired' };
        }

        const entitlements = await getUserThemeEntitlementsDb(uid, email);
        res.json({
          transaction: tx,
          entitlements,
        });
      } catch (error) {
        if (isAppHttpError(error)) {
          res.status(error.status).json({ error: error.message, code: error.code });
          return;
        }
        if (isTransientDbError(error)) {
          res.status(503).json({
            error: 'Koneksi database sedang disiapkan. Silakan coba sesaat lagi.',
            code: 'DB_UNAVAILABLE',
          });
          return;
        }
        console.error('Error in GET /api/themes/purchase/:id/status:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Gagal memeriksa status pembayaran tema.',
        });
      }
    },
  );


  app.get('/api/cloudinary/status', async (_req: Request, res: Response) => {
    const creds = getCloudinaryCredentials();
    if (!creds) {
      res.json({
        configured: false,
        mode: 'unconfigured',
        connected: false,
      });
      return;
    }

    if (creds.apiKey && creds.apiSecret) {
      try {
        const basicAuth = Buffer.from(`${creds.apiKey}:${creds.apiSecret}`).toString('base64');
        const pingRes = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/ping`,
          {
            headers: { Authorization: `Basic ${basicAuth}` },
          },
        );
        const pingData = (await pingRes.json().catch(() => ({}))) as {
          status?: string;
          error?: { message?: string };
        };
        res.json({
          configured: true,
          mode: 'signed',
          cloudName: creds.cloudName,
          connected: pingRes.ok && pingData.status === 'ok',
          httpStatus: pingRes.status,
          message: pingRes.ok ? 'ok' : pingData.error?.message || 'Autentikasi Cloudinary gagal',
        });
      } catch {
        res.json({
          configured: true,
          mode: 'signed',
          connected: false,
          message: 'Tidak dapat menghubungi API Cloudinary',
        });
      }
      return;
    }

    res.json({
      configured: true,
      mode: 'unsigned',
      connected: true,
    });
  });

  app.post('/api/cloudinary/sign', requireAuth, async (req: AuthRequest, res: Response) => {

    const creds = getCloudinaryCredentials();
    if (!creds) {
      res.status(503).json({
        error:
          'Penyimpanan Cloudinary belum dikonfigurasi. Atur CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET pada environment.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      formId?: unknown;
      submissionId?: unknown;
      questionId?: unknown;
      fileName?: unknown;
      contentType?: unknown;
      fileSize?: unknown;
    };

    if (!isSafeId(body.formId) || !isSafeId(body.submissionId) || !isSafeId(body.questionId)) {
      res.status(400).json({ error: 'Parameter formulir tidak valid.' });
      return;
    }

    const fileName = typeof body.fileName === 'string' ? body.fileName : 'file';
    const contentType =
      typeof body.contentType === 'string' ? body.contentType : 'application/octet-stream';
    const fileSize = typeof body.fileSize === 'number' ? body.fileSize : 0;

    if (fileSize <= 0 || fileSize > 25 * 1024 * 1024) {
      res.status(400).json({ error: 'Ukuran file tidak valid atau melebihi batas 25 MB.' });
      return;
    }

    const folder = `forbiz/forms/${body.formId}/${body.submissionId}`;
    const safeFull = sanitizeFileSegment(fileName);
    const isRaw = isRawResourceType(fileName, contentType);
    const baseWithoutExt = safeFull.replace(/\.[^.]+$/, '') || 'file';
    const publicIdSegment = isRaw ? safeFull : baseWithoutExt;
    const publicId = `${body.questionId}_${publicIdSegment}`.slice(0, 140);

    if (creds.apiKey && creds.apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`;
      const signature = crypto
        .createHash('sha1')
        .update(`${paramsToSign}${creds.apiSecret}`)
        .digest('hex');

      void checkStorageAndNotifyIfNeeded();

      res.json({
        mode: 'signed',
        cloudName: creds.cloudName,
        apiKey: creds.apiKey,
        timestamp,
        signature,
        folder,
        publicId,
        resourceType: 'auto',
      });
      return;
    }

    void checkStorageAndNotifyIfNeeded();

    res.json({
      mode: 'unsigned',
      cloudName: creds.cloudName,
      uploadPreset: creds.uploadPreset,
      folder,
      publicId,
      resourceType: 'auto',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
    setTimeout(() => {
      void backfillLegacyUsersOnBootDb().catch(() => {});
      void ensureFormQuotaColumnsDb().catch(() => {});
      void ensurePasswordResetSchemaDb().catch(() => {});
      void checkStorageAndNotifyIfNeeded();
    }, 15_000);
    setInterval(() => {
      void checkStorageAndNotifyIfNeeded();
    }, 30 * 60 * 1000);
  });
}

void startServer();
