import { useState } from 'react';
import { Check, Copy, Loader2, QrCode, RefreshCw } from 'lucide-react';
import {
  formatIdrCurrency,
  isPremiumComponentType,
  isValidPaygItemId,
  PAYG_ITEMS,
  PLAN_DEFINITIONS,
  PREMIUM_COMPONENT_LABELS,
  type PlanTier,
} from '@/src/config/plans';
import type {
  BillingTransaction,
  UserEntitlement,
} from '@/src/services/billingService';

interface AccountBillingTabProps {
  entitlement: UserEntitlement;
  onResumeTransaction: (tx: BillingTransaction) => void;
  onRefreshEntitlement: () => Promise<UserEntitlement | null>;
}

function getPlanName(rawTier: string): string {
  if (rawTier === 'pic' || rawTier === 'creator' || rawTier === 'agency' || rawTier === 'starter') {
    return PLAN_DEFINITIONS[rawTier as PlanTier].name;
  }
  return rawTier;
}

function getTransactionTitle(tx: BillingTransaction): string {
  if (tx.itemKind === 'payg' && isValidPaygItemId(tx.paygItemId)) {
    return PAYG_ITEMS[tx.paygItemId].name;
  }
  return `${getPlanName(tx.planTier)} · ${tx.durationDays} hari`;
}

function formatDateTimeShort(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

function getStatusMeta(status: string, expiresAtMs: number | null, nowMs: number): {
  label: string;
  className: string;
  isResumablePending: boolean;
} {
  if (status === 'paid') {
    return {
      label: 'Lunas',
      className: 'text-emerald-700 font-semibold',
      isResumablePending: false,
    };
  }
  if (status === 'pending') {
    if (expiresAtMs !== null && expiresAtMs <= nowMs) {
      return {
        label: 'Kedaluwarsa',
        className: 'text-slate-500 font-medium',
        isResumablePending: false,
      };
    }
    return {
      label: 'Menunggu Bayar',
      className: 'text-amber-700 font-semibold',
      isResumablePending: true,
    };
  }
  if (status === 'expired') {
    return {
      label: 'Kedaluwarsa',
      className: 'text-slate-500 font-medium',
      isResumablePending: false,
    };
  }
  return {
    label: 'Gagal',
    className: 'text-red-700 font-medium',
    isResumablePending: false,
  };
}

export function AccountBillingTab({
  entitlement,
  onResumeTransaction,
  onRefreshEntitlement,
}: AccountBillingTabProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const nowMs = Date.now();
  const planDef = PLAN_DEFINITIONS[entitlement.effectiveTier];
  const limits = entitlement.limits;
  const addons = entitlement.addons;

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshEntitlement();
    } finally {
      setRefreshing(false);
    }
  };

  const handleCopyReferralCode = async () => {
    if (!entitlement.referralCode) return;
    try {
      await navigator.clipboard.writeText(entitlement.referralCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const isStarterMonthlyForms = entitlement.effectiveTier === 'starter';
  const usedFormsCount = isStarterMonthlyForms
    ? (entitlement.formsCreatedThisMonth ?? 0)
    : entitlement.formsCreatedTotal;

  const capacityItems: Array<{ label: string; value: string }> = [
    {
      label: isStarterMonthlyForms ? 'Formulir Bulan Ini' : 'Formulir Dibuat',
      value:
        limits.maxFormsTotal === null
          ? `${entitlement.formsCreatedTotal} (Unlimited)`
          : isStarterMonthlyForms
            ? `${usedFormsCount} / ${limits.maxFormsTotal} (reset tiap bulan)`
            : `${usedFormsCount} / ${limits.maxFormsTotal}`,
    },
    {
      label: 'Respons per Formulir',
      value: `Maks. ${limits.maxResponsesPerForm.toLocaleString('id-ID')}`,
    },
    {
      label: 'Daftar Item',
      value:
        limits.maxTakeItemLists === null
          ? `Unlimited (${limits.maxItemsPerTakeList.toLocaleString('id-ID')} item/daftar)`
          : `${limits.maxTakeItemLists} daftar (${limits.maxItemsPerTakeList} item)`,
    },
    {
      label: 'Sheet Batch / Grup',
      value:
        limits.maxBatchesPerGroup > 0
          ? `Maks. ${limits.maxBatchesPerGroup} sheet`
          : 'Tidak tersedia',
    },
    {
      label: 'Ukuran Upload File',
      value: `Maks. ${limits.maxUploadSizeMB} MB`,
    },
    {
      label: 'Tim & Partner',
      value:
        limits.maxMembers === null
          ? 'Unlimited Anggota & Partner'
          : `${limits.maxMembers} Anggota · ${
              limits.maxPartners === 0 ? 'Tanpa Partner' : `${limits.maxPartners} Partner`
            }`,
    },
    {
      label: 'Rekapitulasi',
      value:
        limits.maxRecaps === 0
          ? limits.allowCustomPdfWatermark
            ? 'Custom Watermark PDF'
            : 'Tidak tersedia'
          : `${
              limits.maxRecaps === null
                ? `Unlimited (${limits.maxFormsPerRecap} form/rekap)`
                : `${limits.maxRecaps} rekap (${limits.maxFormsPerRecap} form/rekap)`
            }${limits.allowCustomPdfWatermark ? ' · Custom Watermark' : ''}`,
    },
    {
      label: 'Brankas & Halaman Baru',
      value: `${limits.allowSensitiveVault ? 'Brankas Aktif' : 'Brankas Nonaktif'} · ${
        limits.maxPageBreaksPerForm === null
          ? 'Halaman Unlimited'
          : limits.maxPageBreaksPerForm === 0
            ? '1 hal/form'
            : `${limits.maxPageBreaksPerForm + 1} hal/form`
      }`,
    },
  ];

  const activeAddonNotes: string[] = [];
  if ((addons?.extraFormsQuota ?? 0) > 0) {
    activeAddonNotes.push(`+${addons?.extraFormsQuota} slot formulir permanen`);
  }
  if ((addons?.extraRecapsQuota ?? 0) > 0) {
    activeAddonNotes.push(`+${addons?.extraRecapsQuota} slot rekap permanen`);
  }
  if ((addons?.extraTakeItemListsQuota ?? 0) > 0) {
    activeAddonNotes.push(`+${addons?.extraTakeItemListsQuota} daftar item permanen`);
  }
  if ((addons?.extraMembersQuota ?? 0) > 0) {
    activeAddonNotes.push(`+${addons?.extraMembersQuota} slot anggota permanen`);
  }
  if ((addons?.extraPartnersQuota ?? 0) > 0) {
    activeAddonNotes.push(`+${addons?.extraPartnersQuota} slot partner permanen`);
  }
  if (addons?.vaultAddonExpiresAtMs && addons.vaultAddonExpiresAtMs > nowMs) {
    activeAddonNotes.push(
      `Brankas s.d. ${formatDateTimeShort(addons.vaultAddonExpiresAtMs)}`,
    );
  }
  if (addons?.multipageAddonExpiresAtMs && addons.multipageAddonExpiresAtMs > nowMs) {
    activeAddonNotes.push(
      `Halaman Baru s.d. ${formatDateTimeShort(addons.multipageAddonExpiresAtMs)}`,
    );
  }
  if (addons?.cleanPdfAddonExpiresAtMs && addons.cleanPdfAddonExpiresAtMs > nowMs) {
    activeAddonNotes.push(
      `PDF Tanpa Watermark s.d. ${formatDateTimeShort(addons.cleanPdfAddonExpiresAtMs)}`,
    );
  }
  if (addons?.componentAddonsExpiresAt) {
    for (const [compKey, expMs] of Object.entries(addons.componentAddonsExpiresAt)) {
      if (
        compKey !== 'page_break' &&
        isPremiumComponentType(compKey) &&
        typeof expMs === 'number' &&
        expMs > nowMs
      ) {
        activeAddonNotes.push(
          `${PREMIUM_COMPONENT_LABELS[compKey]} s.d. ${formatDateTimeShort(expMs)}`,
        );
      }
    }
  }

  return (
    <div
      id="account-panel-tagihan"
      role="tabpanel"
      aria-labelledby="account-tab-tagihan"
      className="space-y-5"
    >
      {/* Capacity Summary */}
      <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Kapasitas Paket {planDef.name}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              {planDef.tagline}
            </p>
          </div>
          {entitlement.isActivePass && !entitlement.isPermanent && entitlement.planExpiresAtMs && (
            <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
              Berlaku s.d. {formatDateTimeShort(entitlement.planExpiresAtMs)}
            </span>
          )}
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 pt-4 border-t border-slate-200/70">
          {capacityItems.map((item) => (
            <div key={item.label} className="space-y-1">
              <dt className="text-xs text-slate-500">{item.label}</dt>
              <dd className="text-sm font-semibold text-slate-900 tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        {activeAddonNotes.length > 0 && (
          <p className="pt-3 border-t border-slate-200/70 text-xs text-slate-600">
            <strong className="font-semibold text-slate-800">Ketengan aktif:</strong>{' '}
            {activeAddonNotes.join(' · ')}
          </p>
        )}
      </section>

      {/* Referral & Credit Balance */}
      {!entitlement.isPermanent && (
        <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Referral & Kredit Saldo
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                {entitlement.canShareReferral && entitlement.referralCode
                  ? 'Bagikan kode referral Anda ke siapa saja. Teman mendapat diskon 10% pada Paket pertama, dan Anda mendapat kredit 15% setelah pembayaran QRIS mereka lunas. Kredit dapat dipakai memotong atau membeli penuh Paket dan Ketengan.'
                  : 'Amankan akun terlebih dahulu (buat password atau kaitkan akun Google di tab Keamanan) untuk mengaktifkan kode referral gratis Anda.'}
              </p>
            </div>

            {entitlement.canShareReferral && entitlement.referralCode && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3.5 py-2 text-sm font-bold font-mono tracking-wider text-slate-900 bg-slate-100 border border-slate-200 rounded-xl">
                  {entitlement.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyReferralCode()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCode ? 'Tersalin' : 'Salin Kode'}</span>
                </button>
              </div>
            )}
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 pt-4 border-t border-slate-200/70">
            <div className="space-y-1">
              <dt className="text-xs text-slate-500">Saldo Kredit Tersedia</dt>
              <dd className="text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatIdrCurrency(entitlement.availableCreditIdr ?? 0)}
                {(entitlement.reservedCreditIdr ?? 0) > 0 && (
                  <span className="block text-xs font-normal text-amber-700">
                    ({formatIdrCurrency(entitlement.reservedCreditIdr ?? 0)} tertahan di tagihan pending)
                  </span>
                )}
                {(entitlement.creditBalanceIdr ?? 0) > 0 && entitlement.creditExpiresAtMs && (
                  <span className="block text-xs font-normal font-sans text-slate-500 mt-0.5">
                    Berlaku s.d.{' '}
                    {new Intl.DateTimeFormat('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    }).format(new Date(entitlement.creditExpiresAtMs))}
                  </span>
                )}
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs text-slate-500">Referral Berhasil</dt>
              <dd className="text-sm font-semibold tabular-nums text-slate-900">
                {entitlement.referralStats?.invitedPaidCount ?? 0} transaksi lunas
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs text-slate-500">Total Kredit Didapat</dt>
              <dd className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                {formatIdrCurrency(entitlement.referralStats?.totalEarnedIdr ?? 0)}
              </dd>
            </div>
          </dl>

          {(entitlement.creditLedger?.length ?? 0) > 0 && (
            <div className="pt-4 border-t border-slate-200/70 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Riwayat Mutasi Kredit
              </h3>
              <ul className="divide-y divide-slate-200/60">
                {entitlement.creditLedger!.slice(0, 8).map((entry) => {
                  const isPositive = entry.amountIdr > 0;
                  return (
                    <li
                      key={entry.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 truncate">
                          {entry.description ||
                            (entry.entryType === 'referral_reward'
                              ? 'Reward referral'
                              : entry.entryType === 'checkout_spend'
                                ? 'Pemakaian kredit'
                                : entry.entryType === 'expired'
                                  ? 'Kredit kedaluwarsa'
                                  : 'Penyesuaian kredit')}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                          {formatDateTimeShort(entry.createdAtMs)}
                          {entry.referenceId ? ` · ${entry.referenceId}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`font-bold font-mono tabular-nums ${
                            isPositive
                              ? 'text-emerald-700'
                              : entry.entryType === 'expired'
                                ? 'text-slate-500'
                                : 'text-slate-900'
                          }`}
                        >
                          {isPositive ? '+' : ''}
                          {formatIdrCurrency(entry.amountIdr)}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-500">
                          Saldo {formatIdrCurrency(entry.balanceAfterIdr)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Transaction History */}
      <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Riwayat Transaksi
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Catatan pembayaran QRIS untuk paket dan item Ketengan.
            </p>
          </div>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-10 sm:min-h-9 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {refreshing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Perbarui</span>
          </button>
        </div>

        {entitlement.transactions.length === 0 ? (
          <div className="pt-4 border-t border-slate-200/70 py-6 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700">
              Belum ada transaksi pembayaran
            </p>
            <p className="text-xs text-slate-500">
              Riwayat transaksi QRIS Anda akan muncul di sini setelah memulai pembayaran Paket atau Ketengan.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto border-t border-slate-200/70">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Tanggal</th>
                    <th className="py-3 px-4">Item / Paket</th>
                    <th className="py-3 px-4">Referensi</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 pl-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 text-sm">
                  {entitlement.transactions.map((tx) => {
                    const meta = getStatusMeta(tx.status, tx.expiresAtMs, nowMs);
                    const canResume =
                      meta.isResumablePending &&
                      (Boolean(tx.qrString) || Boolean(tx.payUrl));
                    return (
                      <tr key={tx.referenceId} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {formatDateTimeShort(tx.paidAtMs ?? tx.createdAtMs)}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {getTransactionTitle(tx)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                          {tx.referenceId}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatIdrCurrency(tx.amount)}
                          {(tx.creditUsedIdr ?? 0) > 0 && (
                            <span className="block text-[11px] font-normal text-emerald-700">
                              Kredit {formatIdrCurrency(tx.creditUsedIdr ?? 0)}
                            </span>
                          )}
                        </td>
                        <td className={`py-3.5 px-4 text-xs whitespace-nowrap ${meta.className}`}>
                          {tx.channelCode === 'credit' && tx.status === 'paid'
                            ? 'Lunas (Kredit)'
                            : meta.label}
                        </td>
                        <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                          {canResume ? (
                            <button
                              type="button"
                              onClick={() => onResumeTransaction(tx)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Lanjutkan QRIS</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile List */}
            <div className="md:hidden divide-y divide-slate-200/70 border-t border-slate-200/70">
              {entitlement.transactions.map((tx) => {
                const meta = getStatusMeta(tx.status, tx.expiresAtMs, nowMs);
                const canResume =
                  meta.isResumablePending &&
                  (Boolean(tx.qrString) || Boolean(tx.payUrl));
                return (
                  <div key={tx.referenceId} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {getTransactionTitle(tx)}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                          {formatDateTimeShort(tx.paidAtMs ?? tx.createdAtMs)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                          {formatIdrCurrency(tx.amount)}
                        </p>
                        {(tx.creditUsedIdr ?? 0) > 0 && (
                          <p className="text-[11px] font-mono tabular-nums text-emerald-700">
                            Kredit {formatIdrCurrency(tx.creditUsedIdr ?? 0)}
                          </p>
                        )}
                        <p className={`text-xs mt-0.5 ${meta.className}`}>
                          {tx.channelCode === 'credit' && tx.status === 'paid'
                            ? 'Lunas (Kredit)'
                            : meta.label}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono truncate">{tx.referenceId}</span>
                      {canResume && (
                        <button
                          type="button"
                          onClick={() => onResumeTransaction(tx)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors cursor-pointer shrink-0"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Lanjutkan QRIS</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
