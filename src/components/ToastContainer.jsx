import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { usePantry } from '../context/PantryContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = usePantry();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto rounded-[8px] border px-4 py-3 bg-white flex items-center justify-between gap-3 ${
                isError
                  ? 'border-[#d92d20]/40 text-[#d92d20]'
                  : 'border-[#e0e0e0] text-[#080808]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {isError ? (
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#d92d20]" strokeWidth={1.75} />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
                )}
                <span className="text-xs sm:text-sm font-medium leading-snug break-words">
                  {toast.message}
                </span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-[4px] text-[#080808]/50 hover:text-[#080808] hover:bg-[#f3f3f3] shrink-0"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
