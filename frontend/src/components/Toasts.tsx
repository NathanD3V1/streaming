import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TOAST_EVENT, type ToastDetail } from '../lib/toast';

const TOAST_DURATION_MS = 3200;

export default function Toasts() {
  const [toasts, setToasts] = useState<ToastDetail[]>([]);
  const timers = useRef(new Map<number, number>());

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      if (!detail?.message) return;
      setToasts((current) => [...current.slice(-2), detail]);
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== detail.id));
        timers.current.delete(detail.id);
      }, TOAST_DURATION_MS);
      timers.current.set(detail.id, timer);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    const pending = timers.current;
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      pending.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const dismiss = (id: number) => {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-8"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="toast-in pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full border border-amber-400/40 bg-zinc-900/95 py-2.5 pl-4 pr-2.5 text-sm font-semibold text-white shadow-2xl shadow-black/60 backdrop-blur"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span className="min-w-0 truncate">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Fechar aviso"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
