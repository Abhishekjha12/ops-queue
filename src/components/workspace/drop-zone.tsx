"use client";

import { motion, useReducedMotion } from "motion/react";
import { FolderPlus, Plus } from "lucide-react";

interface DropZoneProps {
  onOpen: () => void;
  disabled?: boolean;
}

export function DropZone({ onOpen, disabled = false }: DropZoneProps) {
  const prefersReducedMotion = useReducedMotion();
  const interactionDisabled = disabled || Boolean(prefersReducedMotion);

  return (
    <section aria-label="Create a request">
      <motion.button
        type="button"
        onClick={onOpen}
        disabled={disabled}
        whileHover={interactionDisabled ? undefined : { y: -2 }}
        whileTap={interactionDisabled ? undefined : { scale: 0.996 }}
        transition={{ type: "spring", stiffness: 380, damping: 30, mass: 0.7 }}
        className="group relative flex w-full flex-col gap-4 overflow-hidden rounded-2xl border border-dashed border-white/[0.14] bg-[#151515] p-4 text-left transition-colors hover:border-crimson/55 hover:bg-[#161414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090909] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-white/[0.14] disabled:hover:bg-[#151515] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-24 h-60 w-60 rounded-full bg-crimson/15 blur-3xl transition-colors duration-500 group-hover:bg-crimson/25 group-disabled:bg-transparent"
        />

        <span className="relative flex min-w-0 items-center gap-3.5 sm:gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-crimson/35 bg-crimson/10 text-red-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <FolderPlus aria-hidden="true" size={21} strokeWidth={1.8} />
          </span>

          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-red-300">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-crimson shadow-[0_0_10px_rgba(220,38,38,0.9)]"
                />
                New request drop
              </span>
              <span className="rounded-full border border-white/[0.06] bg-[#202020] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-500">
                Request intake
              </span>
            </span>
            <span className="mt-1.5 block text-base font-semibold tracking-tight text-white sm:text-lg">
              Drop a request into the routing queue
            </span>
            <span className="mt-1 block max-w-2xl text-xs leading-5 text-zinc-400 sm:text-sm">
              Open the request form to add a title, priority, skill, and effort.
              New work lands in Incoming, unassigned and ready for the engine.
            </span>
          </span>
        </span>

        <span className="relative inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-stretch rounded-xl border border-crimson/40 bg-crimson px-4 text-sm font-semibold text-white shadow-[0_14px_32px_-16px_rgba(220,38,38,0.9)] transition-colors group-hover:bg-red-500 sm:self-center">
          <Plus aria-hidden="true" size={16} strokeWidth={2.2} />
          Open request form
        </span>
      </motion.button>
    </section>
  );
}
