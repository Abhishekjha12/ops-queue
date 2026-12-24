"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/client/cn";
import type { Agent, Request } from "@/types";
import { RequestCard } from "./request-card";

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

interface RequestSectionProps {
  title: string;
  description: string;
  headerIcon: LucideIcon;
  tone: "incoming" | "assigned";
  requests: readonly Request[];
  totalCount: number;
  agentsById: ReadonlyMap<string, Agent>;
  newIds: ReadonlySet<string>;
  recentlyAssignedIds: ReadonlySet<string>;
  loading?: boolean;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: EmptyStateAction;
}

function RequestSkeletonCard() {
  return (
    <div className="motion-safe:animate-pulse rounded-xl border border-white/[0.06] bg-[#151515] p-4 pl-5">
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 shrink-0 rounded-lg border border-white/[0.05] bg-[#202020]" />
        <div className="min-w-0 flex-1">
          <div className="h-2.5 w-14 rounded bg-white/[0.08]" />
          <div className="mt-2.5 h-3.5 w-3/4 rounded bg-white/[0.09]" />
          <div className="mt-3.5 flex gap-1.5">
            <div className="h-5 w-16 rounded-md bg-white/[0.06]" />
            <div className="h-5 w-14 rounded-md bg-white/[0.06]" />
            <div className="h-5 w-24 rounded-md bg-white/[0.06]" />
          </div>
        </div>
        <div className="h-6 w-12 shrink-0 rounded-md bg-white/[0.06]" />
      </div>
    </div>
  );
}

export function RequestSection({
  title,
  description,
  headerIcon: HeaderIcon,
  tone,
  requests,
  totalCount,
  agentsById,
  newIds,
  recentlyAssignedIds,
  loading = false,
  emptyIcon: EmptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
}: RequestSectionProps) {
  const headingId = useId();
  const prefersReducedMotion = useReducedMotion();
  const isNarrowed = requests.length !== totalCount;
  const countLabel = loading
    ? "Loading"
    : isNarrowed
      ? `${requests.length} shown of ${totalCount}`
      : `${requests.length} ${requests.length === 1 ? "request" : "requests"}`;

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading || undefined}
      className="flex min-w-0 flex-col"
    >
      <div
        className={cn(
          "mb-3 flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 sm:px-4",
          tone === "assigned"
            ? "border-crimson/15 bg-[#151515]"
            : "border-white/[0.07] bg-[#151515]",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
              tone === "assigned"
                ? "border-crimson/30 bg-crimson/10 text-red-200"
                : "border-white/[0.07] bg-[#202020] text-zinc-300",
            )}
          >
            <HeaderIcon aria-hidden="true" size={16} strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <h2
              id={headingId}
              className="text-sm font-semibold tracking-tight text-zinc-50"
            >
              {title}
            </h2>
            <p className="truncate text-[11px] text-zinc-500">{description}</p>
          </div>
        </div>

        <span
          aria-label={countLabel}
          className="inline-flex min-h-7 min-w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-[#202020] px-2.5 font-mono text-[11px] font-medium text-zinc-300"
        >
          {loading ? "…" : requests.length}
        </span>
      </div>

      {loading ? (
        <>
          <div className="flex flex-col gap-3" aria-hidden="true">
            <RequestSkeletonCard />
            <RequestSkeletonCard />
            <RequestSkeletonCard />
          </div>
          <p className="sr-only">Loading {title.toLowerCase()}…</p>
        </>
      ) : requests.length === 0 ? (
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 10 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
          }
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.09] bg-[#151515]/45 px-6 py-10 text-center sm:py-12"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.07] bg-[#202020] text-zinc-400">
            <EmptyIcon aria-hidden="true" size={20} strokeWidth={1.7} />
          </span>
          <p className="mt-3 text-sm font-medium text-zinc-200">
            {emptyTitle}
          </p>
          <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
            {emptyDescription}
          </p>
          {emptyAction ? (
            <button
              type="button"
              onClick={emptyAction.onClick}
              disabled={emptyAction.disabled}
              className="mt-4 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-crimson/35 bg-crimson/10 px-3 text-xs font-medium text-red-100 transition-colors hover:border-crimson/55 hover:bg-crimson/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {emptyAction.label}
            </button>
          ) : null}
        </motion.div>
      ) : (
        <div className="flex flex-col gap-3">
          {requests.map((request, index) => (
            <RequestCard
              key={request.id}
              request={request}
              agent={
                request.assignedAgentId
                  ? agentsById.get(request.assignedAgentId)
                  : undefined
              }
              staggerIndex={index}
              isNew={newIds.has(request.id)}
              isRecentlyAssigned={recentlyAssignedIds.has(request.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
