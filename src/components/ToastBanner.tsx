import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

interface ToastBannerProps {
  toast: ToastState | null;
  onDismiss: () => void;
  durationMs?: number;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({
  toast,
  onDismiss,
  durationMs = 3000,
}) => {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss, durationMs]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div
      className="fixed inset-x-0 top-4 z-[100] flex justify-center px-4 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div
        className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border px-4 py-3.5 shadow-xl backdrop-blur-xl transition-all duration-200 ${
          isSuccess
            ? 'border-emerald-300 bg-emerald-50/95 text-emerald-950 shadow-emerald-500/20'
            : 'border-rose-300 bg-rose-50/95 text-rose-950 shadow-rose-500/20'
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
        ) : (
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
        )}
        <p className="flex-1 text-sm font-bold leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 transition hover:opacity-100"
          aria-label="Close notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
