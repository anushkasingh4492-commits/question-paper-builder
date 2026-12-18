"use client";

import { createContext, useContext, useState, useEffect } from "react";

type ToastAction = {
  label: string;
  onClick: () => void;
};

type Toast = {
  id: string;
  message: string;
  action?: ToastAction;
  duration?: number;
  persistent?: boolean;
};

const ToastContext = createContext<{
  toasts: Toast[];
  show: (message: string, options?: { action?: ToastAction; duration?: number; persistent?: boolean }) => string;
  remove: (id: string) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("paper-tree-toasts");
    if (stored) {
      setToasts(JSON.parse(stored));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("paper-tree-toasts", JSON.stringify(toasts));
  }, [toasts]);

  const show = (message: string, options?: {
    action?: ToastAction;
    duration?: number;
    persistent?: boolean;
  }) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const toast: Toast = { id, message, ...options, persistent: options?.persistent ?? false };
    setToasts((prev) => [...prev, toast]);
    return id;
  };

  const remove = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const value = {
    toasts,
    show,
    remove,
  };

  return (
    <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

function ToastItem({
  id,
  message,
  action,
}: {
  id: string;
  message: string;
  action?: ToastAction;
}) {
  const { toasts, remove } = useToast();

  const currentToast = toasts.find((t) => t.id === id);

  if (!currentToast) return null;

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none"
    >
      <div
        id={id}
        className="pt-toast rounded-lg border px-5 py-3 text-sm font-medium shadow-[var(--shadow-card)] flex items-center gap-3 transition-all duration-300"
        style={{
          animation:
            "slide-in-from-right-0.3s ease forwards, slide-out-to-right-0.3s ease 0.3s forwards",
        }}
      >
        <span className="truncate">{currentToast.message}</span>
        {currentToast.action && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                currentToast.action!.onClick();
                remove(currentToast.id);
              }}
              className="text-[var(--color-brand)] font-medium px-2 py-1 rounded bg-[var(--color-paper-100)] hover:bg-[var(--color-brand)] text-white hover:text-white"
            >
              {currentToast.action!.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ToastPage({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}