"use client";

import { useId, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import {
  AlertTriangle,
  ChevronDown,
  Clock,
  CornerDownRight,
  FileText,
  Gauge,
  Layers,
} from "lucide-react";

import type { Agent, Request } from "@/types";
import {
  PRIORITY_META,
  SKILL_LABELS,
  UNASSIGNED_REASON_META,
  formatCompactUtc,
  formatUtcDateTime,
  getInitials,
} from "@/lib/client/request-display";

interface RequestCardProps {
  request: Request;
  agent?: Agent;
  staggerIndex?: number;
  isNew?: boolean;
  isRecentlyAssigned?: boolean;
}

export function RequestCard({
  request,
  agent,
  staggerIndex = 0,
  isNew = false,
  isRecentlyAssigned = false,
}: RequestCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const prefersReducedMotion = useReducedMotion();
  const priorityMeta = PRIORITY_META[request.priority];
  const reasonMeta = request.unassignedReason
    ? UNASSIGNED_REASON_META[request.unassignedReason]
    : null;

  const entryDelay =
    prefersReducedMotion || isRecentlyAssigned
      ? 0
      : Math.min(staggerIndex, 8) * 0.04;

  const cardTransition: Transition = prefersReducedMotion
    ? { duration: 0.01 }
    : {
        type: "spring",
        stiffness: 340,
        damping: 31,
        mass: 0.82,
        delay: entryDelay,
        layout: { type: "spring", stiffness: 310, damping: 32, mass: 0.85 },
      };

  const detailTransition: Transition = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] };

  return (
    <motion.article
      layout
      layoutId={`request-card-${request.id}`}
      initial={
        isRecentlyAssigned
          ? false
          : prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, y: 16, scale: 0.985 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={cardTransition}
      className={`relative overflow-hidden rounded-xl border bg-[#151515] transition-colors ${
        isNew
          ? "border-crimson/60 shadow-[0_0_0_1px_rgba(220,38,38,0.28),0_18px_44px_-28px_rgba(220,38,38,0.9)]"
          : isRecentlyAssigned
            ? "border-crimson/45 shadow-[0_0_0_1px_rgba(220,38,38,0.16)]"
            : "border-white/[0.07] hover:border-white/[0.14]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute bottom-3 left-0 top-3 w-[2.5px] rounded-r-full ${priorityMeta.accentClass}`}
      />

      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        aria-controls={detailsId}
        className="group block w-full cursor-pointer p-4 pl-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-crimson/60"
      >
        <span className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-[#202020] text-zinc-400 transition group-hover:border-crimson/30 group-hover:text-red-200">
            <FileText aria-hidden="true" size={16} strokeWidth={1.8} />
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500">
                {request.id}
              </span>
              {isNew ? (
                <span className="rounded-full border border-crimson/40 bg-crimson/15 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-red-200">
                  New
                </span>
              ) : null}
              {isRecentlyAssigned && !isNew ? (
                <span className="rounded-full border border-crimson/35 bg-crimson/10 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-red-200">
                  Routed
                </span>
              ) : null}
            </span>
            <span className="mt-1.5 block text-[15px] font-medium leading-snug text-zinc-100 transition group-hover:text-white">
              {request.title}
            </span>
          </span>

          <span className="flex shrink-0 flex-col items-end gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${priorityMeta.badgeClass}`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${priorityMeta.accentClass}`}
              />
              {priorityMeta.short}
              <span className="hidden font-sans text-[10px] font-medium normal-case tracking-normal opacity-80 sm:inline">
                {priorityMeta.label}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              size={16}
              className={`transition-transform duration-200 ${
                expanded
                  ? "rotate-180 text-red-200"
                  : "text-zinc-500 group-hover:text-zinc-300"
              }`}
            />
          </span>
        </span>

        <span className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-400">
            <Layers aria-hidden="true" size={11} />
            {SKILL_LABELS[request.skill]}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-1 text-[10px] text-zinc-400">
            <Gauge aria-hidden="true" size={11} />
            {request.effortPoints} {request.effortPoints === 1 ? "pt" : "pts"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-1 text-[10px] text-zinc-400">
            <Clock aria-hidden="true" size={11} />
            {formatCompactUtc(request.createdAt)}
          </span>

          {request.assignedAgentId ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-crimson/25 bg-crimson/10 px-2 py-1 text-[10px] font-medium text-red-100">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-crimson text-[8px] font-semibold text-white">
                {agent ? getInitials(agent.name) : "?"}
              </span>
              {agent ? agent.name : request.assignedAgentId}
              <span className="font-mono text-[9px] text-red-200/70">
                {request.assignedAgentId}
              </span>
            </span>
          ) : reasonMeta ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-crimson/40 bg-crimson/10 px-2 py-1 text-[10px] font-medium text-red-200">
              <AlertTriangle aria-hidden="true" size={11} />
              {reasonMeta.label}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-1 text-[10px] text-zinc-500">
              <Clock aria-hidden="true" size={11} />
              Awaiting routing
            </span>
          )}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            id={detailsId}
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={detailTransition}
            className="overflow-hidden"
          >
            <div className="border-t border-white/[0.06] bg-[#111111]/70 px-4 py-4 pl-5">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    Priority
                  </dt>
                  <dd className="mt-1 text-xs text-zinc-200">
                    {priorityMeta.short} · {priorityMeta.label}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    Skill
                  </dt>
                  <dd className="mt-1 text-xs text-zinc-200">
                    {SKILL_LABELS[request.skill]}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    Effort
                  </dt>
                  <dd className="mt-1 text-xs text-zinc-200">
                    {request.effortPoints}{" "}
                    {request.effortPoints === 1 ? "point" : "points"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    Request ID
                  </dt>
                  <dd className="mt-1 font-mono text-[11px] text-zinc-200">
                    {request.id}
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-2">
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    Created
                  </dt>
                  <dd className="mt-1 text-xs text-zinc-200">
                    {formatUtcDateTime(request.createdAt)}
                  </dd>
                  <dd className="mt-0.5 font-mono text-[10px] text-zinc-500">
                    {request.createdAt}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    Assigned agent
                  </dt>
                  <dd className="mt-1 text-xs text-zinc-200">
                    {request.assignedAgentId
                      ? agent
                        ? `${agent.name} (${agent.id})`
                        : request.assignedAgentId
                      : "None"}
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    Unassigned reason
                  </dt>
                  <dd className="mt-1 text-xs text-zinc-200">
                    {reasonMeta ? reasonMeta.label : "None"}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-lg border border-white/[0.06] bg-[#151515] p-3">
                {request.assignedAgentId ? (
                  <div className="flex items-start gap-2.5">
                    <CornerDownRight
                      aria-hidden="true"
                      size={14}
                      className="mt-0.5 shrink-0 text-red-200"
                    />
                    <div>
                      <p className="text-xs font-medium text-zinc-100">
                        {agent
                          ? `Routed to ${agent.name}`
                          : `Routed to ${request.assignedAgentId}`}
                      </p>
                      <p className="mt-1 text-[11px] leading-5 text-zinc-400">
                        {agent
                          ? `${agent.id} covers ${agent.skills
                              .map((skill) => SKILL_LABELS[skill])
                              .join(", ")} with ${agent.capacityPoints} total capacity points.`
                          : "This request has an existing assignment."}{" "}
                        Existing assignments are never overwritten by another
                        assignment run.
                      </p>
                    </div>
                  </div>
                ) : reasonMeta ? (
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      aria-hidden="true"
                      size={14}
                      className="mt-0.5 shrink-0 text-red-300"
                    />
                    <div>
                      <p className="text-xs font-medium text-red-100">
                        {reasonMeta.label}
                      </p>
                      <p className="mt-1 text-[11px] leading-5 text-zinc-400">
                        {reasonMeta.description} The request remains in the
                        incoming queue and will be considered again on the next
                        assignment run.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5">
                    <Clock
                      aria-hidden="true"
                      size={14}
                      className="mt-0.5 shrink-0 text-zinc-400"
                    />
                    <div>
                      <p className="text-xs font-medium text-zinc-100">
                        Queued for assignment
                      </p>
                      <p className="mt-1 text-[11px] leading-5 text-zinc-400">
                        No assignment decision has been recorded yet. Run
                        assignment to evaluate this request against current
                        agent skill and capacity.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}
