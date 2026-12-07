import { useState } from 'react';
import { Loader2, QrCode, RefreshCw } from 'lucide-react';
import {
  formatIdrCurrency,
  PLAN_DEFINITIONS,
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
  const nowMs = Date.now();
  const planDef = PLAN_DEFINITIONS[entitlement.effectiveTier];
  const limits = entitlement.limits;

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshEntitlement();
    } finally {
      setRefreshing(false);
    }
  };

  const capacityItems: Array<{ label: string; value: string }> = [
    {
      label: 'Formulir Dibuat',
      value:
        limits.maxFormsTotal === null
          ? `${entitlement.formsCreatedTotal} (Unlimited)`
          : `${entitlement.formsCreatedTotal} / ${limits.maxFormsTotal}`,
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
          ? 'Tidak tersedia'
          : limits.maxRecaps === null
            ? `Unlimited (${limits.maxFormsPerRecap} form/rekap)`
            : `${limits.maxRecaps} rekap (${limits.maxFormsPerRecap} form/rekap)`,
    },
    {
      label: 'Share Live Sheet & PDF',
      value: `${limits.allowLiveSheetShare ? 'Share Aktif' : 'Share Nonaktif'} · ${
        limits.pdfWatermark ? 'PDF Watermark' : 'PDF Bersih'
      }`,
    },
  ];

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
      </section>

      {/* Transaction History */}
      <section className="fb-finance-surface border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Riwayat Transaksi
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Catatan pembayaran QRIS untuk aktivasi dan perpanjangan Pass.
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
              Riwayat transaksi QRIS Anda akan muncul di sini setelah memulai pembayaran Pass.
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
                    <th className="py-3 px-4">Paket</th>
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
                          {getPlanName(tx.planTier)} · {tx.durationDays} hari
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                          {tx.referenceId}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatIdrCurrency(tx.amount)}
                        </td>
                        <td className={`py-3.5 px-4 text-xs whitespace-nowrap ${meta.className}`}>
                          {meta.label}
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
                          {getPlanName(tx.planTier)} · {tx.durationDays} hari
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                          {formatDateTimeShort(tx.paidAtMs ?? tx.createdAtMs)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                          {formatIdrCurrency(tx.amount)}
                        </p>
                        <p className={`text-xs mt-0.5 ${meta.className}`}>
                          {meta.label}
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
