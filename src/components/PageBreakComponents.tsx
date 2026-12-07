import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Layers,
  Lock,
  SeparatorHorizontal,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { LinkifiedText } from '@/src/components/LinkifiedText';
import type {
  ApprovementRole,
  FormQuestion,
  PageBreakMode,
  PageBreakSettings,
  StageGateCondition,
} from '@/src/types/form';

interface PageBreakEditorProps {
  question: FormQuestion;
  disabled: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (updated: FormQuestion) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

const DEFAULT_PAGE_BREAK_SETTINGS: PageBreakSettings = {
  mode: 'pagination',
  nextButtonLabel: 'Berikutnya',
};

const GATE_OPTIONS: Array<{ value: StageGateCondition; label: string; helper: string }> = [
  {
    value: 'approved',
    label: 'Tahap sebelumnya disetujui',
    helper: 'Peserta baru bisa mengisi tahap ini setelah kiriman tahap sebelumnya berstatus Disetujui.',
  },
  {
    value: 'submitted',
    label: 'Tahap sebelumnya dikirim',
    helper: 'Peserta dapat langsung melanjutkan setelah mengirim tahap sebelumnya tanpa menunggu approval.',
  },
  {
    value: 'none',
    label: 'Tanpa syarat',
    helper: 'Tahap ini dapat dibuka kapan saja sesuai jadwal yang ditentukan.',
  },
];

const APPROVEMENT_ROLES: Array<{ role: ApprovementRole; label: string }> = [
  { role: 'owner', label: 'Owner' },
  { role: 'partner', label: 'Partner' },
  { role: 'client', label: 'Client' },
];

function isoToLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function localInputValueToIso(val: string): string | null {
  if (!val.trim()) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function generateLocalStageId(): string {
  return `stg_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-6)}`;
}

export function PageBreakEditor({
  question,
  disabled,
  canMoveUp,
  canMoveDown,
  onChange,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: PageBreakEditorProps) {
  const settings: PageBreakSettings = {
    ...DEFAULT_PAGE_BREAK_SETTINGS,
    ...(question.pageBreakSettings ?? {}),
  };

  const isStageMode = settings.mode === 'stage';
  const gateCondition: StageGateCondition = settings.gateCondition ?? 'approved';
  const approvementEnabled = Boolean(settings.approvementEnabled);
  const approvementRoles: ApprovementRole[] =
    settings.approvementRoles && settings.approvementRoles.length > 0
      ? settings.approvementRoles
      : ['owner'];

  const updateSettings = (patch: Partial<PageBreakSettings>, nextTitle?: string) => {
    const merged: PageBreakSettings = {
      ...settings,
      ...patch,
    };
    onChange({
      ...question,
      required: false,
      ...(nextTitle !== undefined ? { title: nextTitle } : {}),
      pageBreakSettings: merged,
    });
  };

  const handleModeChange = (nextMode: PageBreakMode) => {
    if (nextMode === settings.mode) return;
    if (nextMode === 'stage') {
      const currentTitle = question.title.trim();
      const nextTitle =
        !currentTitle || currentTitle === 'Halaman Baru' ? 'Tahap Baru' : question.title;
      updateSettings(
        {
          mode: 'stage',
          stageId: settings.stageId || generateLocalStageId(),
          gateCondition: settings.gateCondition ?? 'approved',
          approvementEnabled: settings.approvementEnabled ?? true,
          approvementRoles:
            settings.approvementRoles && settings.approvementRoles.length > 0
              ? settings.approvementRoles
              : ['owner'],
          openAt: settings.openAt ?? null,
          closeAt: settings.closeAt ?? null,
          nextButtonLabel:
            !settings.nextButtonLabel || settings.nextButtonLabel === 'Berikutnya'
              ? 'Kirim Tahap'
              : settings.nextButtonLabel,
        },
        nextTitle,
      );
    } else {
      const currentTitle = question.title.trim();
      const nextTitle =
        !currentTitle || currentTitle === 'Tahap Baru' ? 'Halaman Baru' : question.title;
      updateSettings(
        {
          mode: 'pagination',
          nextButtonLabel:
            !settings.nextButtonLabel || settings.nextButtonLabel === 'Kirim Tahap'
              ? 'Berikutnya'
              : settings.nextButtonLabel,
        },
        nextTitle,
      );
    }
  };

  const handleToggleRole = (role: ApprovementRole) => {
    const exists = approvementRoles.includes(role);
    const next = exists
      ? approvementRoles.filter((r) => r !== role)
      : [...approvementRoles, role];
    updateSettings({
      approvementRoles: next.length > 0 ? next : ['owner'],
    });
  };

  return (
    <div
      className={`fb-finance-surface rounded-3xl p-5 sm:p-6 transition-colors border ${
        isStageMode
          ? 'border-brand-300 dark:border-brand-700/70'
          : 'border-slate-200/80 dark:border-slate-800'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {!disabled && (
          <div className="flex flex-col items-center shrink-0 pt-1">
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={onMoveUp}
              title="Pindah ke atas"
              aria-label="Pindah ke atas"
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={onMoveDown}
              title="Pindah ke bawah"
              aria-label="Pindah ke bawah"
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-4">
          {/* Header & Mode Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {isStageMode ? (
                <Layers className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
              ) : (
                <SeparatorHorizontal className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
              )}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Page Break
              </span>
              <span aria-hidden="true">·</span>
              <span className={isStageMode ? 'text-brand-600 dark:text-brand-400 font-medium' : ''}>
                {isStageMode ? 'Tahap Berjenjang' : 'Pemisah Halaman Biasa'}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Mode Page Break"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl self-start sm:self-auto"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isStageMode}
                disabled={disabled}
                onClick={() => handleModeChange('pagination')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  !isStageMode
                    ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Halaman Biasa
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isStageMode}
                disabled={disabled}
                onClick={() => handleModeChange('stage')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  isStageMode
                    ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Tahap Berjenjang
              </button>
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isStageMode ? 'Judul Tahap Berikutnya' : 'Judul Halaman Berikutnya (opsional)'}
              </label>
              <input
                type="text"
                disabled={disabled}
                maxLength={150}
                value={question.title}
                onChange={(e) =>
                  onChange({
                    ...question,
                    required: false,
                    title: e.target.value,
                  })
                }
                placeholder={
                  isStageMode
                    ? 'Contoh: Tahap 2 — Laporan Pekerjaan'
                    : 'Contoh: Halaman 2 — Detail Tambahan'
                }
                className="w-full text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 bg-transparent border-b border-slate-200 dark:border-slate-700 pb-1.5 focus:outline-none focus:border-brand-600 disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isStageMode ? 'Instruksi Tahap (opsional)' : 'Keterangan Halaman (opsional)'}
              </label>
              <textarea
                rows={2}
                disabled={disabled}
                maxLength={500}
                value={question.description}
                onChange={(e) =>
                  onChange({
                    ...question,
                    required: false,
                    description: e.target.value,
                  })
                }
                placeholder={
                  isStageMode
                    ? 'Jelaskan apa yang perlu dikerjakan responden pada tahap ini'
                    : 'Petunjuk singkat di bagian atas halaman baru'
                }
                className="w-full px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-brand-600 disabled:opacity-70"
              />
            </div>
          </div>

          {/* Mode-specific settings */}
          {!isStageMode ? (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="max-w-xs">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Label Tombol Sebelumnya → Berikutnya
                </label>
                <input
                  type="text"
                  disabled={disabled}
                  maxLength={60}
                  value={settings.nextButtonLabel ?? 'Berikutnya'}
                  onChange={(e) => updateSettings({ nextButtonLabel: e.target.value })}
                  placeholder="Berikutnya"
                  className="w-full px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-brand-600 disabled:opacity-70"
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Komponen di bawah batas ini ditampilkan pada halaman berikutnya dalam satu sesi pengisian.
              </p>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
              {/* Gate Condition */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Syarat Membuka Tahap Ini
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {GATE_OPTIONS.map((opt) => {
                    const active = gateCondition === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => updateSettings({ gateCondition: opt.value })}
                        className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-brand-50 dark:bg-brand-950/30 border-brand-300 dark:border-brand-700 text-brand-800 dark:text-brand-200 font-semibold'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {GATE_OPTIONS.find((o) => o.value === gateCondition)?.helper}
                </p>
              </div>

              {/* Stage Schedule */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jadwal Buka Tahap (opsional)
                  </label>
                  <input
                    type="datetime-local"
                    disabled={disabled}
                    value={isoToLocalInputValue(settings.openAt)}
                    onChange={(e) =>
                      updateSettings({ openAt: localInputValueToIso(e.target.value) })
                    }
                    className="w-full px-3 py-1.5 text-xs sm:text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-brand-600 disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jadwal Tutup Tahap (opsional)
                  </label>
                  <input
                    type="datetime-local"
                    disabled={disabled}
                    value={isoToLocalInputValue(settings.closeAt)}
                    onChange={(e) =>
                      updateSettings({ closeAt: localInputValueToIso(e.target.value) })
                    }
                    className="w-full px-3 py-1.5 text-xs sm:text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-brand-600 disabled:opacity-70"
                  />
                </div>
              </div>

              {/* Stage Approvement & Button Label */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pt-1">
                <div className="space-y-2.5 flex-1">
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={approvementEnabled}
                      onChange={(e) =>
                        updateSettings({ approvementEnabled: e.target.checked })
                      }
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                    />
                    <ShieldCheck className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                    <span>Aktifkan Approvement pada Tahap Ini</span>
                  </label>

                  {approvementEnabled && (
                    <div className="flex flex-wrap items-center gap-2 pl-6">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Peninjau:
                      </span>
                      {APPROVEMENT_ROLES.map(({ role, label }) => {
                        const checked = approvementRoles.includes(role);
                        return (
                          <button
                            key={role}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleToggleRole(role)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                              checked
                                ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="w-full sm:w-52 shrink-0">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Label Tombol Kirim Tahap
                  </label>
                  <input
                    type="text"
                    disabled={disabled}
                    maxLength={60}
                    value={settings.nextButtonLabel ?? 'Kirim Tahap'}
                    onChange={(e) => updateSettings({ nextButtonLabel: e.target.value })}
                    placeholder="Kirim Tahap"
                    className="w-full px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-brand-600 disabled:opacity-70"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Pertanyaan di bawah pemisah ini menjadi tahap baru dalam perjalanan responden yang sama.
              </p>
            </div>
          )}
        </div>
      </div>

      {!disabled && (
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 sm:pl-7 flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={onDuplicate}
            title="Gandakan Page Break"
            aria-label="Gandakan Page Break"
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Hapus Page Break"
            aria-label="Hapus Page Break"
            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared Page / Stage Stepper Header & Banner (Preview & Fill)               */
/* -------------------------------------------------------------------------- */

export interface PageStepMeta {
  pageIndex: number;
  title: string;
  description?: string;
  mode: PageBreakMode;
  gateCondition?: StageGateCondition;
  locked?: boolean;
  completed?: boolean;
  statusTone?: 'success' | 'warning' | 'danger' | 'neutral';
  statusLabel?: string;
}

interface PageStepNavigatorProps {
  pages: PageStepMeta[];
  currentPageIndex: number;
  allowStepClick?: boolean;
  onSelectPage?: (index: number) => void;
}

export function PageStepNavigator({
  pages,
  currentPageIndex,
  allowStepClick = false,
  onSelectPage,
}: PageStepNavigatorProps) {
  if (pages.length <= 1) return null;

  const hasStages = pages.some((p) => p.mode === 'stage');
  const activePage = pages[currentPageIndex] ?? pages[0];
  const progressPercent = Math.round(((currentPageIndex + 1) / pages.length) * 100);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
          {hasStages
            ? `Tahap ${currentPageIndex + 1} dari ${pages.length}`
            : `Halaman ${currentPageIndex + 1} dari ${pages.length}`}
        </span>
        <div className="flex items-center gap-2">
          {activePage.statusLabel && (
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                activePage.statusTone === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : activePage.statusTone === 'warning'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                    : activePage.statusTone === 'danger'
                      ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {activePage.statusLabel}
            </span>
          )}
          <span className="font-mono tabular-nums">{progressPercent}%</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-600 transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Step selector strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {pages.map((page, idx) => {
          const isCurrent = idx === currentPageIndex;
          const isClickable = allowStepClick && !page.locked && Boolean(onSelectPage);
          const stepTitle =
            page.title.trim() ||
            (hasStages ? `Tahap ${idx + 1}` : `Halaman ${idx + 1}`);

          return (
            <button
              key={`${page.pageIndex}-${stepTitle}`}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onSelectPage?.(idx)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                isCurrent
                  ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                  : page.locked
                    ? 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    : page.statusTone === 'success'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 hover:border-emerald-300 cursor-pointer'
                      : page.statusTone === 'warning'
                        ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 hover:border-amber-300 cursor-pointer'
                        : page.statusTone === 'danger'
                          ? 'bg-red-50/70 dark:bg-red-950/20 border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 hover:border-red-300 cursor-pointer'
                          : isClickable
                            ? 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 cursor-pointer'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 cursor-default'
              }`}
            >
              {page.locked ? (
                <Lock className="w-3 h-3 shrink-0" />
              ) : page.statusTone === 'success' || page.completed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : page.statusTone === 'warning' ? (
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : page.statusTone === 'danger' ? (
                <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
              ) : null}
              <span className="font-mono tabular-nums">{idx + 1}.</span>
              <span className="max-w-[160px] truncate">{stepTitle}</span>
            </button>
          );
        })}
      </div>

      {/* Current Page/Stage Banner if title or description exists */}
      {(activePage.title.trim() || activePage.description?.trim()) &&
        (hasStages || currentPageIndex > 0) && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
            {activePage.title.trim() && (
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                {activePage.title}
              </h2>
            )}
            {activePage.description?.trim() && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed">
                <LinkifiedText text={activePage.description} />
              </p>
            )}
          </div>
        )}
    </div>
  );
}
