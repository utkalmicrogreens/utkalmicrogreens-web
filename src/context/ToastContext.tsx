import React, { createContext, useCallback, useContext, useState } from 'react';
import { Check, X } from '../components/icons/FarmIcons';

interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastItem {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  showToast: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);

  const showToast = useCallback((message: string, options?: ToastOptions) => {
    const id = Date.now();
    setToast({
      id,
      message,
      actionLabel: options?.actionLabel,
      onAction: options?.onAction,
    });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2800);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 z-50 md:max-w-md pointer-events-auto ug-fade-up"
        >
          <div className="bg-forest text-white border border-forest-dark rounded-xl shadow-[0_12px_32px_rgba(26,31,28,0.28)] px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-5 h-5 rounded-full bg-white/15 inline-flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 text-forest-soft" aria-hidden="true" />
              </span>
              <span className="font-medium leading-snug">{toast.message}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    setToast(null);
                  }}
                  className="px-2.5 py-1 rounded-md bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {toast.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="grid size-10 -my-2 -mr-2 place-items-center text-forest-soft/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
