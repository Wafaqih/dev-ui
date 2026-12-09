import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, X } from 'lucide-react';

export interface SuccessToastItem {
  id: number;
  message: string;
}

interface SuccessToastProps {
  toast: SuccessToastItem | null;
  onDismiss: () => void;
  durationMs?: number;
}

export function SuccessToast({
  toast,
  onDismiss,
  durationMs = 3000,
}: SuccessToastProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 sm:inset-x-auto sm:right-6 sm:bottom-6 z-50 flex justify-center sm:justify-end px-4 sm:px-0">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.98 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 6, scale: 0.985 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
            }
            className="fb-toast pointer-events-auto relative overflow-hidden flex items-center gap-3 w-full sm:w-auto sm:min-w-[280px] max-w-sm px-4 py-3"
          >
            <span
              className="fb-toast-icon w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Check className="w-4 h-4" strokeWidth={2.5} />
            </span>

            <span className="fb-toast-text text-sm font-medium leading-snug flex-1">
              {toast.message}
            </span>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi"
              className="fb-toast-dismiss inline-flex items-center justify-center min-w-9 min-h-9 sm:min-w-8 sm:min-h-8 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>

            {!prefersReducedMotion && (
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationMs / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left' }}
                className="fb-toast-progress absolute bottom-0 left-0 right-0 h-0.5"
                aria-hidden="true"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
