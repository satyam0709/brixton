"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const AdminToastContext = createContext(null);

const NOOP_TOAST = {
  success: () => {},
  error: () => {},
  info: () => {},
  dismiss: () => {},
};

export function useAdminToast() {
  const ctx = useContext(AdminToastContext);
  return ctx || NOOP_TOAST;
}

export function AdminToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type, message, options = {}) => {
      const text = String(message || "").trim();
      if (!text) {
        return;
      }
      counterRef.current += 1;
      const id = `toast-${Date.now()}-${counterRef.current}`;
      const durationMs =
        typeof options.durationMs === "number"
          ? options.durationMs
          : type === "error"
            ? 6000
            : 4500;

      setToasts((prev) => [...prev.slice(-3), { id, type, message: text }]);

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({
      success: (message, options) => push("success", message, options),
      error: (message, options) => push("error", message, options),
      info: (message, options) => push("info", message, options),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <AdminToastContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        data-testid="admin-toast-region"
        className="pointer-events-none fixed right-4 top-20 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6"
      >
        {toasts.map((toast) => {
          const isError = toast.type === "error";
          const isInfo = toast.type === "info";
          return (
            <div
              key={toast.id}
              role={isError ? "alert" : "status"}
              data-testid={`admin-toast-${toast.type}`}
              className={`pointer-events-auto flex items-start gap-3 rounded-[10px] border px-4 py-3.5 shadow-[0_14px_34px_rgba(33,30,59,0.16)] backdrop-blur transition-all ${
                isError
                  ? "border-red-200 bg-red-50/95 text-red-900"
                  : isInfo
                    ? "border-border-subtle bg-brand-white/95 text-brand-navy"
                    : "border-emerald-200 bg-emerald-50/95 text-emerald-950"
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  isError
                    ? "bg-red-600 text-white"
                    : isInfo
                      ? "bg-brand-navy text-white"
                      : "bg-emerald-600 text-white"
                }`}
                aria-hidden="true"
              >
                {isError ? (
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-3.5 w-3.5">
                    <path d="M10 6v4.5M10 14h.01" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" className="h-3.5 w-3.5">
                    <path d="m5.5 10.5 3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>

              <p className="min-w-0 flex-1 text-sm font-medium leading-snug">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded p-0.5 opacity-60 transition-opacity hover:opacity-100"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                  <path d="M5 5l10 10M15 5 5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </AdminToastContext.Provider>
  );
}
