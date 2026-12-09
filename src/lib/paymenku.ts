import crypto from 'node:crypto';
import type { Request } from 'express';

export function cleanPaymenkuEnv(value: string | undefined): string {
  if (!value) return '';
  return value.trim().replace(/^['"]|['"]$/g, '').trim();
}

export function getPaymenkuApiKey(): string {
  return cleanPaymenkuEnv(process.env.PAYMENKU_API_KEY);
}

export function getPaymenkuBaseUrl(): string {
  return (
    cleanPaymenkuEnv(process.env.PAYMENKU_API_BASE) || 'https://paymenku.com/api/v1'
  ).replace(/\/+$/, '');
}

export function getPaymenkuQrisChannels(): string[] {
  const configured = cleanPaymenkuEnv(process.env.PAYMENKU_QRIS_CHANNEL);
  if (configured) return [configured];
  return ['qris3', 'qris'];
}

export function unwrapPaymenkuData(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== 'object') return {};
  const record = payload as Record<string, unknown>;
  if (record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
    return record.data as Record<string, unknown>;
  }
  return record;
}

export async function readPaymenkuJson(response: globalThis.Response): Promise<{
  okJson: boolean;
  data: Record<string, unknown>;
  rawText: string;
}> {
  const rawText = await response.text().catch(() => '');
  if (!rawText.trim()) {
    return { okJson: false, data: {}, rawText: '' };
  }
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { okJson: true, data: parsed as Record<string, unknown>, rawText };
    }
    return { okJson: true, data: { data: parsed }, rawText };
  } catch {
    return { okJson: false, data: {}, rawText };
  }
}

export function extractPaymenkuErrorMessage(
  payload: Record<string, unknown>,
  fallback: string,
): string {
  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message.trim();
  }
  if (typeof payload.error === 'string' && payload.error.trim()) {
    return payload.error.trim();
  }
  if (payload.errors && typeof payload.errors === 'object') {
    const firstVal = Object.values(payload.errors as Record<string, unknown>)[0];
    if (Array.isArray(firstVal) && typeof firstVal[0] === 'string' && firstVal[0].trim()) {
      return firstVal[0].trim();
    }
    if (typeof firstVal === 'string' && firstVal.trim()) {
      return firstVal.trim();
    }
  }
  return fallback;
}

export type PaymenkuNormalizedStatus =
  | 'pending'
  | 'paid'
  | 'expired'
  | 'failed'
  | 'refunded'
  | 'cancelled';

export function normalizePaymenkuStatusDetailed(
  rawStatus: unknown,
): PaymenkuNormalizedStatus {
  const s = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : '';
  if (s === 'paid' || s === 'success' || s === 'settled' || s === 'completed') {
    return 'paid';
  }
  if (s === 'refunded' || s === 'refund' || s === 'chargeback' || s === 'reversed') {
    return 'refunded';
  }
  if (s === 'cancelled' || s === 'canceled') {
    return 'cancelled';
  }
  if (s === 'expired') {
    return 'expired';
  }
  if (s === 'failed') {
    return 'failed';
  }
  return 'pending';
}

export function normalizePaymenkuStatus(
  rawStatus: unknown,
): 'pending' | 'paid' | 'expired' | 'failed' {
  const detailed = normalizePaymenkuStatusDetailed(rawStatus);
  if (detailed === 'cancelled' || detailed === 'refunded') {
    return 'failed';
  }
  return detailed;
}

export function parseOptionalDate(raw: unknown): Date | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function extractPaymenkuCreateFields(candidate: Record<string, unknown>): {
  trxId: string;
  qrString: string | null;
  payUrl: string | null;
} {
  const trxId = String(
    candidate.trx_id ??
      candidate.id ??
      candidate.transaction_id ??
      candidate.reference ??
      '',
  ).trim();

  const qrStringCandidates = [
    candidate.qr_string,
    candidate.qr_code,
    candidate.qr_content,
    candidate.qris_string,
    candidate.qr,
  ];
  let qrString: string | null = null;
  for (const val of qrStringCandidates) {
    if (typeof val === 'string' && val.trim()) {
      qrString = val.trim();
      break;
    }
  }
  if (!qrString) {
    qrString = sanitizeHttpUrl(
      candidate.qr_url ?? candidate.qr_image ?? candidate.qris_url,
    );
  }

  const payUrl = sanitizeHttpUrl(
    candidate.pay_url ??
      candidate.checkout_url ??
      candidate.payment_url ??
      candidate.redirect_url ??
      candidate.url,
  );

  return { trxId, qrString, payUrl };
}

export async function discoverPaymenkuQrisChannels(
  baseUrl: string,
  apiKey: string,
): Promise<string[]> {
  try {
    const response = await fetch(`${baseUrl}/payment-channels`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    });
    if (!response.ok) return [];
    const { okJson, data } = await readPaymenkuJson(response);
    if (!okJson) return [];

    const rawList = Array.isArray(data.data)
      ? data.data
      : Array.isArray(data.channels)
        ? data.channels
        : [];
    const discovered: string[] = [];

    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const row = item as Record<string, unknown>;
      const code = String(row.code ?? row.channel_code ?? '').trim();
      const name = String(row.name ?? row.channel_name ?? '').toLowerCase();
      const group = String(row.group ?? row.type ?? row.category ?? '').toLowerCase();
      const active =
        row.active === undefined && row.is_active === undefined && row.status === undefined
          ? true
          : row.active === true ||
            row.is_active === true ||
            String(row.status ?? '').toLowerCase() === 'active';

      if (
        code &&
        active &&
        (code.toLowerCase().includes('qris') ||
          name.includes('qris') ||
          group.includes('qris'))
      ) {
        discovered.push(code);
      }
    }

    return discovered;
  } catch {
    return [];
  }
}

export interface PaymenkuStatusCheckResult {
  status: 'pending' | 'paid' | 'expired' | 'failed';
  detailedStatus: PaymenkuNormalizedStatus;
  amount: number | null;
  paidAt: Date | null;
}

export async function fetchPaymenkuTransactionStatus(
  trxId: string,
  apiKey: string,
): Promise<PaymenkuStatusCheckResult | null> {
  const baseUrl = getPaymenkuBaseUrl();
  const statusUrls = [
    `${baseUrl}/check-status/${encodeURIComponent(trxId)}`,
    `${baseUrl}/transaction/${encodeURIComponent(trxId)}`,
  ];

  for (const url of statusUrls) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json',
        },
      });
      if (!response.ok) continue;
      const { okJson, data: raw } = await readPaymenkuJson(response);
      if (!okJson || raw.success === false || raw.status === 'error') continue;
      const data = unwrapPaymenkuData(raw);
      const amountRaw = Number(data.amount ?? data.total_amount);
      const rawStatusValue =
        data.status ?? data.transaction_status ?? data.trx_status ?? data.payment_status;
      return {
        status: normalizePaymenkuStatus(rawStatusValue),
        detailedStatus: normalizePaymenkuStatusDetailed(rawStatusValue),
        amount: Number.isFinite(amountRaw) && amountRaw > 0 ? Math.round(amountRaw) : null,
        paidAt: parseOptionalDate(data.paid_at ?? data.settled_at ?? data.updated_at),
      };
    } catch (error) {
      console.error('Failed querying Paymenku transaction status:', error);
    }
  }
  return null;
}

export async function createPaymenkuQrisTransaction(params: {
  apiKey: string;
  amount: number;
  referenceId: string;
  customerName: string;
  customerEmail: string;
  returnUrl: string;
}): Promise<{
  ok: boolean;
  usedChannel: string;
  trxId?: string;
  qrString?: string | null;
  payUrl?: string | null;
  expiresAt?: Date;
  errorMessage?: string;
}> {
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
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        channel_code: channelCode,
        amount: params.amount,
        reference_id: params.referenceId,
        customer_name: params.customerName.slice(0, 80),
        customer_email: params.customerEmail,
        return_url: params.returnUrl,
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

    if (!discoveredAdded && idx === channelsToTry.length - 1 && !authRejected) {
      discoveredAdded = true;
      const discovered = await discoverPaymenkuQrisChannels(baseUrl, params.apiKey);
      for (const code of discovered) {
        if (!triedChannels.has(code)) {
          channelsToTry.push(code);
        }
      }
    }
  }

  if (!createdData) {
    return {
      ok: false,
      usedChannel,
      errorMessage: lastErrorMessage,
    };
  }

  const { trxId, qrString, payUrl } = extractPaymenkuCreateFields(createdData);
  const expiresAt =
    parseOptionalDate(createdData.expired_at ?? createdData.expires_at) ??
    new Date(Date.now() + 24 * 60 * 60 * 1000);

  return {
    ok: true,
    usedChannel,
    trxId,
    qrString,
    payUrl,
    expiresAt,
  };
}

function timingSafeHexEqual(receivedHex: string, expectedHex: string): boolean {
  const a = Buffer.from(receivedHex.toLowerCase(), 'utf8');
  const b = Buffer.from(expectedHex.toLowerCase(), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyWebhookSecretIfConfigured(
  req: Request & { rawBody?: Buffer },
): boolean {
  const secret = cleanPaymenkuEnv(process.env.PAYMENKU_WEBHOOK_SECRET);
  if (!secret) return true;

  const tokenHeader =
    req.header('x-callback-token') ||
    req.header('x-webhook-secret') ||
    req.header('x-paymenku-token') ||
    '';

  if (tokenHeader) {
    const a = Buffer.from(tokenHeader.trim());
    const b = Buffer.from(secret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  const sigHeader =
    req.header('x-paymenku-signature') ||
    req.header('x-webhook-signature') ||
    req.header('x-signature') ||
    '';
  const timestampHeader =
    req.header('x-paymenku-timestamp') ||
    req.header('x-webhook-timestamp') ||
    req.header('x-timestamp') ||
    '';

  if (sigHeader && req.rawBody) {
    const cleanSig = sigHeader.replace(/^sha256=/i, '').trim().toLowerCase();
    const rawText = req.rawBody.toString('utf8');

    if (timestampHeader) {
      const expectedWithTimestamp = crypto
        .createHmac('sha256', secret)
        .update(`${timestampHeader.trim()}.${rawText}`)
        .digest('hex');
      if (timingSafeHexEqual(cleanSig, expectedWithTimestamp)) {
        return true;
      }
    }

    const expectedRaw = crypto
      .createHmac('sha256', secret)
      .update(req.rawBody)
      .digest('hex');
    if (timingSafeHexEqual(cleanSig, expectedRaw)) {
      return true;
    }
  }

  return false;
}
