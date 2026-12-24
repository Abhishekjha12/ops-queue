"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  type LucideIcon,
} from "lucide-react";

export type ToastKind = "success" | "info" | "error";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

interface FeedbackToastsProps {
  toasts: readonly ToastItem[];
  onDismiss: (id: number) => void;
}

const TOAST_STYLES: Record<
  ToastKind,
  { icon: LucideIcon; iconClass: string; surfaceClass: string }
> = {
  success: {
    icon: CheckCircle2,
    iconClass: "text-red-200",
    surfaceClass: "border-crimson/35",
  },
  info: {
    icon: Info,
    iconClass: "text-zinc-300",
    surfaceClass: "border-white/10",
  },
  error: {
    icon: AlertTriangle,
    iconClass: "text-red-300",
    surfaceClass: "border-crimson/60",
  },
};

function ToastMessage({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const style = TOAST_STYLES[toast.kind];
  const Icon = style.icon;

  useEffect(() => {
    const timeout = setTimeout(
      () => onDismiss(toast.id),
      toast.kind === "error" ? 9000 : 5600,
    );
    return () => clearTimeout(timeout);
  }, [onDismiss, toast.id, toast.kind]);

  return (
    <motion.div
      layout
      role={toast.kind === "error" ? "alert" : "status"}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 18, scale: 0.97 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, x: 26, scale: 0.97 }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0.01 }
          : { type: "spring", stiffness: 360, damping: 32, mass: 0.8 }
      }
      className={`pointer-events-auto w-full rounded-xl border bg-[#151515]/95 p-3.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl ${style.surfaceClass}`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-[#202020]">
          <Icon aria-hidden="true" size={14} className={style.iconClass} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-50">{toast.title}</p>
          {toast.message ? (
            <p className="mt-1 text-xs leading-5 text-zinc-400">
              {toast.message}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss message"
          className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60"
        >
          <X aria-hidden="true" size={14} />
        </button>
      </div>
    </motion.div>
  );
}

export function FeedbackToasts({
  toasts,
  onDismiss,
}: FeedbackToastsProps) {
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[390px]">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastMessage
            key={toast.id}
            toast={toast}
            onDismiss={onDismiss}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
