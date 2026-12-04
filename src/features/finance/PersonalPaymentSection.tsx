import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  PAYMENT_STATUS_META,
  PaymentActionCell,
  formatRupiah,
} from '@/src/features/finance/financePaymentShared';
import {
  createPersonalPayment,
  deletePersonalPayment,
  updatePersonalPayment,
  updatePersonalPaymentRecipients,
} from '@/src/services/personalPaymentService';
import type {
  PersonalPaymentMode,
  PersonalPaymentRecipient,
  PersonalPaymentRecipientType,
  PersonalPaymentRecord,
  RecapPaymentStatus,
} from '@/src/types/recap';
import type { TeamConnection } from '@/src/types/user';
import { formatIndonesianDate, formatIndonesianDateTime } from '@/src/utils/date';

export interface ConnectedPayeeOption {
  uid: string;
  name: string;
  relationType: 'member' | 'partner';
  teamName?: string;
}

export function buildConnectedPayeeOptions(
  currentUid: string,
  ownedConnections: TeamConnection[],
  joinedConnections: TeamConnection[],
): ConnectedPayeeOption[] {
  const map = new Map<string, ConnectedPayeeOption>();

  for (const conn of ownedConnections) {
    if (conn.status !== 'active' || conn.memberId === currentUid) continue;
    map.set(conn.memberId, {
      uid: conn.memberId,
      name: conn.memberName || 'Anggota',
      relationType: conn.relationType === 'partner' ? 'partner' : 'member',
      teamName: conn.teamName,
    });
  }

  for (const conn of joinedConnections) {
    if (conn.status !== 'active' || conn.inviterId === currentUid) continue;
    if (!map.has(conn.inviterId)) {
      map.set(conn.inviterId, {
        uid: conn.inviterId,
        name: conn.inviterName || 'Partner',
        relationType: 'partner',
        teamName: conn.teamName,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'id'),
  );
}

const RECIPIENT_ROLE_LABELS: Record<PersonalPaymentRecipientType, string> = {
  member: 'Anggota',
  partner: 'Partner',
  other: 'Manual',
};

function generateClientRowId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function formatGroupedDigits(rawDigits: string): string {
  const clean = rawDigits.replace(/\D/g, '');
  if (!clean) return '';
  return new Intl.NumberFormat('id-ID').format(Number(clean));
}

function SummaryCardIllustration() {
  return (
    <svg
      viewBox="0 0 120 92"
      className="w-24 h-20 mx-auto"
      fill="none"
      aria-hidden="true"
    >
      {/* Accent rays */}
      <path
        d="M84 12L89 5M96 20L104 16M98 32H106"
        stroke="#2563EB"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Card base */}
      <g transform="rotate(-8 52 46)">
        <rect
          x="14"
          y="22"
          width="74"
          height="50"
          rx="10"
          fill="#93C5FD"
        />
        <path
          d="M14 32C14 26.4772 18.4772 22 24 22H78C83.5228 22 88 26.4772 88 32V38H14V32Z"
          fill="#2563EB"
        />
        <rect x="24" y="47" width="32" height="5" rx="2.5" fill="#EFF6FF" />
        <rect x="24" y="57" width="20" height="5" rx="2.5" fill="#DBEAFE" />
      </g>
      {/* Emerald check badge */}
      <circle cx="82" cy="62" r="17" fill="#10B981" stroke="#EFF6FF" strokeWidth="3.5" />
      <path
        d="M75 62.5L79.8 67L89.5 57.5"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface DraftRecipient {
  id: string;
  recipientUid: string | null;
  recipientName: string;
  relationType: PersonalPaymentRecipientType;
  teamName?: string;
  amount: string;
}

interface CreatePersonalPaymentModalProps {
  contacts: ConnectedPayeeOption[];
  initialMode?: PersonalPaymentMode;
  onClose: () => void;
  onCreated: (payment: PersonalPaymentRecord) => void;
}

export function CreatePersonalPaymentModal({
  contacts,
  onClose,
  onCreated,
}: CreatePersonalPaymentModalProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [nominalDigits, setNominalDigits] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showManualInput, setShowManualInput] = useState(contacts.length === 0);
  const [manualName, setManualName] = useState('');
  const [draftRecipients, setDraftRecipients] = useState<DraftRecipient[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.teamName ?? '').toLowerCase().includes(q) ||
        RECIPIENT_ROLE_LABELS[c.relationType].toLowerCase().includes(q),
    );
  }, [contacts, searchQuery]);

  const selectedUidSet = useMemo(
    () =>
      new Set(
        draftRecipients
          .map((d) => d.recipientUid)
          .filter((uid): uid is string => Boolean(uid)),
      ),
    [draftRecipients],
  );

  const handleToggleContact = (contact: ConnectedPayeeOption) => {
    setErrorMsg(null);
    if (selectedUidSet.has(contact.uid)) {
      setDraftRecipients((prev) =>
        prev.filter((d) => d.recipientUid !== contact.uid),
      );
    } else {
      setDraftRecipients((prev) => [
        ...prev,
        {
          id: generateClientRowId(),
          recipientUid: contact.uid,
          recipientName: contact.name,
          relationType: contact.relationType,
          teamName: contact.teamName,
          amount: nominalDigits,
        },
      ]);
    }
  };

  const handleToggleAllFiltered = () => {
    setErrorMsg(null);
    const allSelected =
      filteredContacts.length > 0 &&
      filteredContacts.every((c) => selectedUidSet.has(c.uid));

    if (allSelected) {
      const fSet = new Set(filteredContacts.map((c) => c.uid));
      setDraftRecipients((prev) =>
        prev.filter((d) => !d.recipientUid || !fSet.has(d.recipientUid)),
      );
    } else {
      setDraftRecipients((prev) => {
        const existing = new Set(
          prev.map((d) => d.recipientUid).filter(Boolean),
        );
        const additions: DraftRecipient[] = filteredContacts
          .filter((c) => !existing.has(c.uid))
          .map((c) => ({
            id: generateClientRowId(),
            recipientUid: c.uid,
            recipientName: c.name,
            relationType: c.relationType,
            teamName: c.teamName,
            amount: nominalDigits,
          }));
        return [...prev, ...additions];
      });
    }
  };

  const handleAddManualRecipient = () => {
    const cleanName = manualName.trim().slice(0, 80);
    if (!cleanName) return;
    setErrorMsg(null);
    setDraftRecipients((prev) => [
      ...prev,
      {
        id: generateClientRowId(),
        recipientUid: null,
        recipientName: cleanName,
        relationType: 'other',
        amount: nominalDigits,
      },
    ]);
    setManualName('');
  };

  const handleChangeMainNominal = (rawValue: string) => {
    const clean = rawValue.replace(/\D/g, '').slice(0, 10);
    setNominalDigits(clean);
    setErrorMsg(null);
    setDraftRecipients((prev) =>
      prev.map((d) => ({ ...d, amount: clean })),
    );
  };

  const handleChangeRecipientAmount = (rowId: string, rawValue: string) => {
    const clean = rawValue.replace(/\D/g, '').slice(0, 10);
    setErrorMsg(null);
    setDraftRecipients((prev) => {
      const next = prev.map((d) => (d.id === rowId ? { ...d, amount: clean } : d));
      if (next.length === 1) {
        setNominalDigits(clean);
      }
      return next;
    });
  };

  const handleRemoveDraftRecipient = (rowId: string) => {
    setDraftRecipients((prev) => prev.filter((d) => d.id !== rowId));
  };

  const totalDraftAmount = draftRecipients.reduce(
    (sum, d) => sum + (Number(d.amount) || 0),
    0,
  );

  const hasSummaryPreview =
    Boolean(title.trim()) ||
    Boolean(note.trim()) ||
    Boolean(nominalDigits) ||
    draftRecipients.length > 0;

  const recipientTriggerLabel = useMemo(() => {
    if (draftRecipients.length === 0) return 'Pilih penerima';
    if (draftRecipients.length === 1) {
      const only = draftRecipients[0];
      return `${only.recipientName} (${RECIPIENT_ROLE_LABELS[only.relationType]})`;
    }
    return `${draftRecipients.length} penerima dipilih`;
  }, [draftRecipients]);

  const allFilteredSelected =
    filteredContacts.length > 0 &&
    filteredContacts.every((c) => selectedUidSet.has(c.uid));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('Judul pembayaran wajib diisi.');
      return;
    }
    if (draftRecipients.length === 0) {
      setErrorMsg('Pilih minimal satu penerima pembayaran.');
      setPickerOpen(true);
      return;
    }
    const invalidZero = draftRecipients.some((d) => (Number(d.amount) || 0) <= 0);
    if (invalidZero) {
      setErrorMsg('Isi nominal pembayaran lebih dari Rp 0 untuk setiap penerima.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const payloadRecipients: PersonalPaymentRecipient[] = draftRecipients.map(
        (d) => ({
          id: d.id,
          recipientUid: d.recipientUid,
          recipientName: d.recipientName,
          relationType: d.relationType,
          ...(d.teamName ? { teamName: d.teamName } : {}),
          amount: Math.min(1_000_000_000, Math.max(0, Number(d.amount) || 0)),
          status: 'unpaid',
        }),
      );

      const created = await createPersonalPayment({
        title: cleanTitle,
        category: 'other',
        note: note.trim(),
        paymentMode: payloadRecipients.length > 1 ? 'bulk' : 'single',
        recipients: payloadRecipients,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan pembayaran.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 backdrop-blur-[1px]">
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-payment-modal-title"
        className="relative z-10 bg-white rounded-2xl shadow-xl max-w-3xl w-full border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="create-payment-modal-title"
                className="text-lg sm:text-xl font-bold tracking-tight text-slate-900"
              >
                Buat Pembayaran
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Kirim pembayaran kepada anggota, partner, atau tim Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 flex flex-col overflow-hidden"
        >
          {/* Body: 2-column desktop, stacked mobile */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-stretch">
              {/* Left Column: 4 Core Fields */}
              <div className="md:col-span-7 space-y-4">
                {/* 1. Judul Pembayaran */}
                <div>
                  <label
                    htmlFor="create-payment-title"
                    className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Judul Pembayaran
                  </label>
                  <input
                    id="create-payment-title"
                    type="text"
                    required
                    maxLength={150}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Contoh: Bonus Agustus, Apresiasi Tim, dll..."
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-shadow"
                  />
                </div>

                {/* 2. Penerima (Unified single or multi-select) */}
                <div>
                  <label
                    htmlFor="create-payment-recipient-trigger"
                    className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Penerima
                  </label>
                  <button
                    id="create-payment-recipient-trigger"
                    type="button"
                    aria-expanded={pickerOpen}
                    onClick={() => setPickerOpen((prev) => !prev)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm bg-white border rounded-xl transition-colors cursor-pointer text-left ${
                      pickerOpen
                        ? 'border-brand-500 ring-2 ring-brand-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Users className="w-4 h-4 text-slate-400 shrink-0" />
                      <span
                        className={`truncate ${
                          draftRecipients.length > 0
                            ? 'text-slate-900 font-medium'
                            : 'text-slate-400'
                        }`}
                      >
                        {recipientTriggerLabel}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        pickerOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {pickerOpen && (
                    <div className="mt-2 bg-white border border-slate-200 rounded-xl shadow-md overflow-hidden">
                      {contacts.length > 0 && (
                        <>
                          <div className="p-2.5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/70">
                            <div className="relative flex-1">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari anggota atau partner..."
                                aria-label="Cari penerima"
                                className="w-full pl-8 pr-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                              />
                            </div>
                            {filteredContacts.length > 1 && (
                              <button
                                type="button"
                                onClick={handleToggleAllFiltered}
                                className="px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                {allFilteredSelected ? 'Batal pilih' : 'Pilih semua'}
                              </button>
                            )}
                          </div>

                          {filteredContacts.length === 0 ? (
                            <p className="text-xs text-slate-500 py-4 text-center">
                              Tidak ada penerima yang cocok.
                            </p>
                          ) : (
                            <div className="max-h-44 overflow-y-auto divide-y divide-slate-100">
                              {filteredContacts.map((contact) => {
                                const isSelected = selectedUidSet.has(contact.uid);
                                return (
                                  <button
                                    key={contact.uid}
                                    type="button"
                                    onClick={() => handleToggleContact(contact)}
                                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-brand-50/60'
                                        : 'bg-white hover:bg-slate-50'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <p className="text-xs sm:text-sm font-medium text-slate-900 truncate">
                                        {contact.name}
                                      </p>
                                      <p className="text-[11px] text-slate-500 truncate">
                                        {RECIPIENT_ROLE_LABELS[contact.relationType]}
                                        {contact.teamName
                                          ? ` · ${contact.teamName}`
                                          : ''}
                                      </p>
                                    </div>
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                        isSelected
                                          ? 'bg-brand-600 border-brand-600 text-white'
                                          : 'bg-white border-slate-300'
                                      }`}
                                      aria-hidden="true"
                                    >
                                      {isSelected && <Check className="w-3 h-3" />}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}

                      {/* Manual / external recipient fallback */}
                      <div className="p-2.5 border-t border-slate-100 bg-slate-50/70">
                        {!showManualInput ? (
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setShowManualInput(true)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand-600 py-1 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Tambah penerima manual</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPickerOpen(false)}
                              className="text-xs font-semibold text-brand-600 hover:text-brand-700 px-2 py-1 cursor-pointer"
                            >
                              Selesai
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={80}
                                value={manualName}
                                onChange={(e) => setManualName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddManualRecipient();
                                  }
                                }}
                                placeholder="Nama penerima di luar daftar..."
                                aria-label="Nama penerima manual"
                                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                              />
                              <button
                                type="button"
                                disabled={!manualName.trim()}
                                onClick={handleAddManualRecipient}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Tambah
                              </button>
                            </div>
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => setPickerOpen(false)}
                                className="text-xs font-semibold text-brand-600 hover:text-brand-700 px-1 py-0.5 cursor-pointer"
                              >
                                Selesai
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Nominal */}
                <div>
                  <label
                    htmlFor="create-payment-nominal"
                    className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Nominal
                  </label>
                  <div className="flex items-stretch border border-slate-200 rounded-xl bg-white overflow-hidden focus-within:ring-2 focus-within:ring-brand-500 focus-within:border-brand-500 transition-shadow">
                    <span className="px-3.5 py-2.5 text-sm font-medium text-slate-500 bg-slate-50 border-r border-slate-200 flex items-center select-none shrink-0">
                      Rp
                    </span>
                    <input
                      id="create-payment-nominal"
                      type="text"
                      inputMode="numeric"
                      value={formatGroupedDigits(nominalDigits)}
                      onChange={(e) => handleChangeMainNominal(e.target.value)}
                      placeholder={
                        draftRecipients.length > 1
                          ? 'Nominal per penerima'
                          : 'Masukkan nominal'
                      }
                      className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* 4. Catatan (opsional) */}
                <div>
                  <label
                    htmlFor="create-payment-note"
                    className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Catatan (opsional)
                  </label>
                  <textarea
                    id="create-payment-note"
                    rows={3}
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Tambahkan catatan jika diperlukan..."
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 resize-y min-h-[84px] transition-shadow"
                  />
                </div>
              </div>

              {/* Right Column: Live Ringkasan Card */}
              <div className="md:col-span-5 flex flex-col">
                <div className="flex-1 bg-brand-50/75 border border-brand-100 rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Ringkasan
                    </h3>
                    {draftRecipients.length > 0 && (
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {draftRecipients.length} penerima
                      </span>
                    )}
                  </div>

                  {!hasSummaryPreview ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-3.5">
                      <SummaryCardIllustration />
                      <p className="text-xs text-slate-500 max-w-[220px] leading-relaxed">
                        Isi detail pembayaran di sebelah kiri, lalu klik Simpan Pembayaran.
                      </p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        {title.trim() && (
                          <div>
                            <p className="text-xs text-slate-500">Pembayaran</p>
                            <p className="text-sm font-semibold text-slate-900 break-words mt-0.5">
                              {title.trim()}
                            </p>
                            {note.trim() && (
                              <p className="text-xs text-slate-500 mt-1 break-words">
                                {note.trim()}
                              </p>
                            )}
                          </div>
                        )}

                        {draftRecipients.length === 0 ? (
                          <div className="py-5 text-center border border-dashed border-brand-200/80 rounded-xl bg-white/60 px-3">
                            <p className="text-xs text-slate-500">
                              Pilih satu atau beberapa penerima di kolom kiri.
                            </p>
                          </div>
                        ) : (
                          <div className="bg-white border border-brand-100 rounded-xl divide-y divide-slate-100 max-h-56 overflow-y-auto">
                            {draftRecipients.map((row) => (
                              <div
                                key={row.id}
                                className="p-3 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-slate-900 truncate">
                                    {row.recipientName}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {RECIPIENT_ROLE_LABELS[row.relationType]}
                                    {row.teamName ? ` · ${row.teamName}` : ''}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {draftRecipients.length > 1 ? (
                                    <div className="relative w-24">
                                      <span className="text-[11px] text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none">
                                        Rp
                                      </span>
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        value={formatGroupedDigits(row.amount)}
                                        onChange={(e) =>
                                          handleChangeRecipientAmount(
                                            row.id,
                                            e.target.value,
                                          )
                                        }
                                        aria-label={`Nominal ${row.recipientName}`}
                                        className="w-full pl-7 pr-2 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500"
                                      />
                                    </div>
                                  ) : (
                                    <span className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                                      {formatRupiah(Number(row.amount) || 0)}
                                    </span>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveDraftRecipient(row.id)
                                    }
                                    aria-label={`Hapus ${row.recipientName}`}
                                    className="p-1 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-brand-200/70 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600">
                          Total Pembayaran
                        </span>
                        <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                          {formatRupiah(totalDraftAmount)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 sm:px-6 py-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 bg-white shrink-0">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-full shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Simpan Pembayaran</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddRecipientsModalProps {
  existingRecipients: PersonalPaymentRecipient[];
  contacts: ConnectedPayeeOption[];
  onClose: () => void;
  onAddRecipients: (added: PersonalPaymentRecipient[]) => Promise<void>;
}

function AddPersonalRecipientsModal({
  existingRecipients,
  contacts,
  onClose,
  onAddRecipients,
}: AddRecipientsModalProps) {
  const existingUids = useMemo(
    () =>
      new Set(
        existingRecipients
          .map((r) => r.recipientUid)
          .filter((uid): uid is string => Boolean(uid)),
      ),
    [existingRecipients],
  );

  const availableContacts = useMemo(
    () => contacts.filter((c) => !existingUids.has(c.uid)),
    [contacts, existingUids],
  );

  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [defaultAmount, setDefaultAmount] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleUid = (uid: string) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid],
    );
  };

  const handleSave = async () => {
    const cleanDefault = Math.min(
      1_000_000_000,
      Math.max(0, Number(defaultAmount) || 0),
    );
    const additions: PersonalPaymentRecipient[] = [];

    for (const uid of selectedUids) {
      const contact = availableContacts.find((c) => c.uid === uid);
      if (!contact) continue;
      additions.push({
        id: generateClientRowId(),
        recipientUid: contact.uid,
        recipientName: contact.name,
        relationType: contact.relationType,
        ...(contact.teamName ? { teamName: contact.teamName } : {}),
        amount: cleanDefault,
        status: 'unpaid',
      });
    }

    const cleanManual = manualName.trim().slice(0, 80);
    if (cleanManual) {
      additions.push({
        id: generateClientRowId(),
        recipientUid: null,
        recipientName: cleanManual,
        relationType: 'other',
        amount: Math.min(
          1_000_000_000,
          Math.max(0, Number(manualAmount || defaultAmount) || 0),
        ),
        status: 'unpaid',
      });
    }

    if (additions.length === 0) {
      setErrorMsg('Pilih kontak atau isi nama penerima manual.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onAddRecipients(additions);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menambahkan penerima.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />
      <div className="relative z-10 bg-white rounded-2xl shadow-xl max-w-lg w-full border border-slate-200 max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            Tambah Penerima Pembayaran
          </h3>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label
              htmlFor="add-recipient-default-amount"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Nominal Awal per Penerima (Rp)
            </label>
            <input
              id="add-recipient-default-amount"
              type="number"
              min={0}
              step={500}
              value={defaultAmount}
              onChange={(e) => setDefaultAmount(e.target.value)}
              placeholder="Contoh: 100000"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {availableContacts.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Anggota &amp; Partner Tersedia
              </span>
              <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {availableContacts.map((c) => {
                  const checked = selectedUids.includes(c.uid);
                  return (
                    <label
                      key={c.uid}
                      className="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleUid(c.uid)}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {c.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {RECIPIENT_ROLE_LABELS[c.relationType]}
                          {c.teamName ? ` · ${c.teamName}` : ''}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5 pt-1 border-t border-slate-100">
            <span className="block text-xs font-medium text-slate-700">
              Atau Penerima Manual (Opsional)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={80}
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Nama penerima"
                className="px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <input
                type="number"
                min={0}
                step={500}
                value={manualAmount}
                onChange={(e) => setManualAmount(e.target.value)}
                placeholder="Nominal (opsional)"
                className="px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Tambahkan</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface PersonalPaymentCardProps {
  payment: PersonalPaymentRecord;
  isTogglingCompletion: boolean;
  onOpen: (payment: PersonalPaymentRecord) => void;
  onToggleCompletion: (payment: PersonalPaymentRecord) => void;
}

export function PersonalPaymentCard({
  payment,
  isTogglingCompletion,
  onOpen,
  onToggleCompletion,
}: PersonalPaymentCardProps) {
  const recipients = payment.recipients ?? [];
  const totalAmount = recipients.reduce(
    (sum, r) => sum + (Number(r.amount) || 0),
    0,
  );
  const paidCount = recipients.filter((r) => r.status === 'paid').length;
  const isCompleted = Boolean(payment.isCompleted);

  const recipientSummary =
    recipients.length === 1
      ? `${recipients[0].recipientName} (${RECIPIENT_ROLE_LABELS[recipients[0].relationType]})`
      : `${recipients.length} penerima`;

  return (
    <div
      className={`rounded-xl border shadow-xs transition-all flex flex-col justify-between ${
        isCompleted
          ? 'bg-emerald-50/25 border-emerald-200/80 hover:border-emerald-300'
          : 'bg-white border-slate-200 hover:border-brand-300 hover:shadow-md'
      }`}
    >
      <button
        type="button"
        onClick={() => onOpen(payment)}
        className="w-full text-left p-5 pb-4 cursor-pointer flex-1 flex flex-col justify-between gap-3"
      >
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`font-semibold text-base line-clamp-1 ${
                isCompleted ? 'text-slate-700' : 'text-slate-900'
              }`}
            >
              {payment.title}
            </h3>
            {isCompleted && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0 whitespace-nowrap pt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Selesai
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {recipients.length > 1 ? 'Pembayaran Banyak Penerima' : 'Pembayaran Langsung'} ·{' '}
            {formatIndonesianDateTime(payment.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono tabular-nums text-xs text-slate-600 truncate">
          <span className="font-sans truncate">{recipientSummary}</span>
          <span aria-hidden="true">·</span>
          <span>
            {paidCount}/{recipients.length} dibayar
          </span>
          {totalAmount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-emerald-700">
                {formatRupiah(totalAmount)}
              </span>
            </>
          )}
        </div>
      </button>

      <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
        <button
          type="button"
          disabled={isTogglingCompletion}
          onClick={() => onToggleCompletion(payment)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
            isCompleted
              ? 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-200'
          }`}
        >
          {isTogglingCompletion ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : isCompleted ? (
            <RotateCcw className="w-3.5 h-3.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          <span>{isCompleted ? 'Batalkan Selesai' : 'Tandai Selesai'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpen(payment)}
          className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700 cursor-pointer whitespace-nowrap shrink-0 py-1"
        >
          <span>Kelola Pembayaran</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface PersonalPaymentDetailViewProps {
  payment: PersonalPaymentRecord;
  contacts: ConnectedPayeeOption[];
  isTogglingCompletion: boolean;
  onBack: () => void;
  onUpdated: (payment: PersonalPaymentRecord) => void;
  onDeleted: (paymentId: string) => void;
  onToggleCompletion: (payment: PersonalPaymentRecord) => void;
}

export function PersonalPaymentDetailView({
  payment,
  contacts,
  isTogglingCompletion,
  onBack,
  onUpdated,
  onDeleted,
  onToggleCompletion,
}: PersonalPaymentDetailViewProps) {
  const [amountEdits, setAmountEdits] = useState<Record<string, string>>({});
  const [savingRecipients, setSavingRecipients] = useState(false);
  const [bulkStatusModalOpen, setBulkStatusModalOpen] = useState(false);
  const [bulkNoteInput, setBulkNoteInput] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingMeta, setEditingMeta] = useState(false);
  const [titleInput, setTitleInput] = useState(payment.title);
  const [noteInput, setNoteInput] = useState(payment.note);
  const [savingMeta, setSavingMeta] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const recipients = payment.recipients ?? [];
  const hasUnsavedAmountChanges = Object.keys(amountEdits).length > 0;

  const resolvedRecipients = useMemo(
    () =>
      recipients.map((r) => ({
        ...r,
        amount:
          r.id in amountEdits
            ? Math.min(1_000_000_000, Math.max(0, Number(amountEdits[r.id]) || 0))
            : r.amount,
      })),
    [amountEdits, recipients],
  );

  const totalAmount = resolvedRecipients.reduce(
    (sum, r) => sum + (Number(r.amount) || 0),
    0,
  );
  const paidAmount = resolvedRecipients
    .filter((r) => r.status === 'paid')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const paidCount = resolvedRecipients.filter((r) => r.status === 'paid').length;

  const persistRecipients = async (nextList: PersonalPaymentRecipient[]) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSavingRecipients(true);
    try {
      const updated = await updatePersonalPaymentRecipients(payment.id, nextList);
      setAmountEdits({});
      onUpdated(updated);
      setSuccessMsg('Perubahan pembayaran disimpan.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan perubahan pembayaran.',
      );
    } finally {
      setSavingRecipients(false);
    }
  };

  const handleSaveAmounts = async () => {
    await persistRecipients(resolvedRecipients);
  };

  const handleUpdateSingleStatus = (
    recipientId: string,
    status: RecapPaymentStatus,
    rowNote?: string,
  ) => {
    const nextList = resolvedRecipients.map((r) =>
      r.id === recipientId
        ? {
            ...r,
            status,
            ...(rowNote ? { note: rowNote } : { note: '' }),
            updatedAtMs: Date.now(),
          }
        : r,
    );
    void persistRecipients(nextList);
  };

  const handleBulkStatusApply = (nextStatus: RecapPaymentStatus) => {
    const cleanNote = bulkNoteInput.trim();
    const nextList = resolvedRecipients.map((r) => ({
      ...r,
      status: nextStatus,
      ...(cleanNote ? { note: cleanNote } : {}),
      updatedAtMs: Date.now(),
    }));
    setBulkStatusModalOpen(false);
    void persistRecipients(nextList);
  };

  const handleRemoveRecipientRow = (recipientId: string) => {
    if (resolvedRecipients.length <= 1) return;
    const nextList = resolvedRecipients.filter((r) => r.id !== recipientId);
    void persistRecipients(nextList);
  };

  const handleAddMoreRecipients = async (added: PersonalPaymentRecipient[]) => {
    const nextList = [...resolvedRecipients, ...added];
    const updated = await updatePersonalPaymentRecipients(payment.id, nextList);
    setAmountEdits({});
    onUpdated(updated);
  };

  const handleSaveMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim() || savingMeta) return;
    setErrorMsg(null);
    setSavingMeta(true);
    try {
      const updated = await updatePersonalPayment(payment.id, {
        title: titleInput.trim(),
        category: payment.category,
        note: noteInput.trim(),
      });
      onUpdated(updated);
      setEditingMeta(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memperbarui info pembayaran.',
      );
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setErrorMsg(null);
    setDeleting(true);
    try {
      await deletePersonalPayment(payment.id);
      onDeleted(payment.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus pembayaran.',
      );
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke daftar pembayaran"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xl font-bold text-slate-900 truncate">
                {payment.title}
              </h1>
              {payment.isCompleted && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0 whitespace-nowrap">
                  <CheckCircle2 className="w-4 h-4" />
                  Selesai
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {resolvedRecipients.length} penerima ·{' '}
              {formatIndonesianDateTime(payment.createdAt)}
              {payment.isCompleted && payment.completedAt
                ? ` · Ditandai selesai ${formatIndonesianDate(payment.completedAt)}`
                : ''}
            </p>
            {payment.note && (
              <p className="text-xs text-slate-600 mt-0.5">{payment.note}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isTogglingCompletion}
            onClick={() => onToggleCompletion(payment)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
              payment.isCompleted
                ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-xs'
            }`}
          >
            {isTogglingCompletion ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : payment.isCompleted ? (
              <RotateCcw className="w-3.5 h-3.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>
              {payment.isCompleted ? 'Batalkan Selesai' : 'Tandai Selesai'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTitleInput(payment.title);
              setNoteInput(payment.note);
              setEditingMeta((prev) => !prev);
            }}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            Ubah Info
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
              <span className="text-xs text-red-700">Hapus?</span>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="px-2 py-0.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
              >
                {deleting ? '...' : 'Ya'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-0.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Hapus pembayaran"
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </button>
          )}
        </div>
      </div>

      {editingMeta && (
        <form
          onSubmit={handleSaveMeta}
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
        >
          <div>
            <label
              htmlFor="edit-personal-title"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Judul Pembayaran
            </label>
            <input
              id="edit-personal-title"
              type="text"
              required
              maxLength={150}
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label
              htmlFor="edit-personal-note"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Catatan (opsional)
            </label>
            <input
              id="edit-personal-note"
              type="text"
              maxLength={300}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Tambahkan catatan jika diperlukan..."
              className="w-full px-3.5 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={savingMeta}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl cursor-pointer"
            >
              {savingMeta && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Simpan Info</span>
            </button>
            <button
              type="button"
              onClick={() => setEditingMeta(false)}
              className="px-3.5 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Penerima</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {resolvedRecipients.length}{' '}
            <span className="text-xs font-sans font-normal text-slate-500">
              ({paidCount} sudah dibayar)
            </span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Nominal</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatRupiah(totalAmount)}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Sudah Dicairkan</p>
          <p className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {formatRupiah(paidAmount)}
          </p>
        </div>
      </div>

      {/* Recipients Table */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar Penerima Pembayaran
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik ikon pembayaran di sebelah kanan untuk melihat rekening penerima dan memperbarui status transfer.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedAmountChanges && (
              <button
                type="button"
                disabled={savingRecipients}
                onClick={() => void handleSaveAmounts()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {savingRecipients && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Simpan Nominal</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Penerima</span>
            </button>

            <button
              type="button"
              disabled={savingRecipients || resolvedRecipients.length === 0}
              onClick={() => {
                setBulkNoteInput('');
                setBulkStatusModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Ubah Status Sekaligus</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Penerima</th>
                <th className="py-3 px-4">Nominal (Rp)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {resolvedRecipients.map((row) => {
                const statusMeta = PAYMENT_STATUS_META[row.status];
                const rawEditVal =
                  row.id in amountEdits ? amountEdits[row.id] : String(row.amount);

                return (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">
                        {row.recipientName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {RECIPIENT_ROLE_LABELS[row.relationType]}
                        {row.teamName ? ` · ${row.teamName}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="relative w-36">
                        <span className="text-xs text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2">
                          Rp
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={rawEditVal}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '');
                            setAmountEdits((prev) => ({
                              ...prev,
                              [row.id]: val,
                            }));
                          }}
                          aria-label={`Nominal ${row.recipientName}`}
                          className="w-full pl-8 pr-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p
                        className={`text-xs font-semibold ${statusMeta.textClass}`}
                      >
                        {statusMeta.label}
                      </p>
                      {row.note && (
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[200px]">
                          {row.note}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <PaymentActionCell
                          userId={row.recipientUid}
                          rowLabel={row.recipientName}
                          subtotal={row.amount}
                          emptyInfoHint="Penerima manual tidak memiliki akun Forbuz terhubung."
                          statusEntry={{
                            status: row.status,
                            note: row.note,
                            updatedAtMs: row.updatedAtMs,
                          }}
                          onUpdateStatus={(status, rowNote) =>
                            handleUpdateSingleStatus(row.id, status, rowNote)
                          }
                        />
                        {resolvedRecipients.length > 1 && (
                          <button
                            type="button"
                            disabled={savingRecipients}
                            onClick={() => handleRemoveRecipientRow(row.id)}
                            aria-label={`Hapus ${row.recipientName}`}
                            title="Hapus penerima"
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {addModalOpen && (
        <AddPersonalRecipientsModal
          existingRecipients={resolvedRecipients}
          contacts={contacts}
          onClose={() => setAddModalOpen(false)}
          onAddRecipients={handleAddMoreRecipients}
        />
      )}

      {bulkStatusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 text-left">
          <div
            className="fixed inset-0"
            onClick={() => setBulkStatusModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-white rounded-xl shadow-xl max-w-sm w-full p-6 border border-slate-200 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Ubah Status Pembayaran Sekaligus
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Terapkan status baru untuk semua {resolvedRecipients.length}{' '}
                penerima pada pembayaran ini.
              </p>
            </div>

            <input
              type="text"
              maxLength={120}
              value={bulkNoteInput}
              onChange={(e) => setBulkNoteInput(e.target.value)}
              placeholder="Catatan bersama (opsional)"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-600"
            />

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleBulkStatusApply('paid')}
                className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Tandai Semua Sudah Dibayar</span>
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleBulkStatusApply('unpaid')}
                  className="px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Belum Dibayar
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkStatusApply('hold')}
                  className="px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Ditahan</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setBulkStatusModalOpen(false)}
                className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
