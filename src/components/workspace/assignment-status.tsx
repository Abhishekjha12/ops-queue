"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  LoaderCircle,
  X,
} from "lucide-react";

import type { AssignmentResult } from "@/lib/assignment/engine";
import { UNASSIGNED_REASON_META } from "@/lib/client/request-display";

interface AssignmentStatusProps {
  isAssigning: boolean;
  result: AssignmentResult | null;
  error: string | null;
  onDismissError: () => void;
}

export function AssignmentStatus({
  isAssigning,
  result,
  error,
  onDismissError,
}: AssignmentStatusProps) {
  const prefersReducedMotion = useReducedMotion();
  const motionDuration = prefersReducedMotion ? 0.01 : 0.22;

  const resultTitle = result
    ? result.assignedCount > 0
      ? `Routing complete — ${result.assignedCount} ${
          result.assignedCount === 1 ? "request" : "requests"
        } routed.`
      : "Routing complete — no new requests could be routed."
    : null;

  return (
    <AnimatePresence initial={false} mode="wait">
      {isAssigning ? (
        <motion.div
          key="assignment-processing"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
          transition={{ duration: motionDuration }}
          className="relative overflow-hidden rounded-xl border border-crimson/30 bg-crimson/[0.08] px-3.5 py-3 sm:px-4"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-crimson/30 bg-[#202020] text-red-200">
              <LoaderCircle
                aria-hidden="true"
                size={14}
                className="motion-safe:animate-spin"
              />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-red-50">
                Routing incoming requests…
              </p>
              <p className="mt-0.5 text-[11px] leading-5 text-red-100/65">
                Evaluating priority, skill, and capacity against live agent
                load.
              </p>
            </div>
          </div>

          {prefersReducedMotion ? null : (
            <motion.span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-crimson"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                duration: 1.55,
                ease: "easeInOut",
                repeat: Infinity,
                repeatType: "reverse",
              }}
            />
          )}
        </motion.div>
      ) : error ? (
        <motion.div
          key="assignment-error"
          role="alert"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
          transition={{ duration: motionDuration }}
          className="rounded-xl border border-crimson/50 bg-crimson/[0.1] px-3.5 py-3 sm:px-4"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-crimson/40 bg-[#202020] text-red-200">
              <AlertTriangle aria-hidden="true" size={14} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-red-50">
                Assignment needs attention
              </p>
              <p className="mt-0.5 text-[11px] leading-5 text-red-100/70">
                {error}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss assignment error"
              className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-red-200/70 transition-colors hover:bg-white/[0.06] hover:text-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60"
            >
              <X aria-hidden="true" size={14} />
            </button>
          </div>
        </motion.div>
      ) : result && resultTitle ? (
        <motion.div
          key="assignment-result"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
          transition={{ duration: motionDuration }}
          className="rounded-xl border border-white/[0.08] bg-[#151515] px-3.5 py-3 sm:px-4"
        >
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border bg-[#202020] ${
                result.assignedCount > 0
                  ? "border-crimson/30 text-red-200"
                  : "border-white/[0.08] text-zinc-400"
              }`}
            >
              {result.assignedCount > 0 ? (
                <CheckCircle2 aria-hidden="true" size={14} />
              ) : (
                <Info aria-hidden="true" size={14} />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-zinc-100">
                {resultTitle}
              </p>

              {result.unassignedIds.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] leading-5 text-zinc-400">
                  <span>
                    {result.unassignedIds.length} still in Incoming:
                  </span>
                  {result.unassignedIds.map((requestId) => {
                    const reason = result.unassignedReasons[requestId];
                    const reasonLabel = reason
                      ? UNASSIGNED_REASON_META[reason].label
                      : "Unassigned";

                    return (
                      <span
                        key={requestId}
                        className="inline-flex items-center gap-1 rounded-md border border-crimson/25 bg-crimson/10 px-1.5 py-0.5 font-mono text-[10px] text-red-100"
                      >
                        {requestId}
                        <span aria-hidden="true" className="text-red-200/50">
                          /
                        </span>
                        <span className="font-sans text-[10px] font-medium text-red-100/85">
                          {reasonLabel}
                        </span>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-1 text-[11px] leading-5 text-zinc-400">
                  No requests remain in Incoming. New work will appear there
                  as it is dropped into the queue.
                </p>
              )}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
