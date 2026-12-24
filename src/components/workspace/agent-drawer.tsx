"use client";

import { useId, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileText, UsersRound, X } from "lucide-react";

import { cn } from "@/lib/client/cn";
import {
  SKILL_LABELS,
  getAgentCapacity,
  getInitials,
} from "@/lib/client/request-display";
import { useDialogFocusTrap } from "@/lib/client/use-dialog";
import type { Agent, Request } from "@/types";

interface AgentDrawerProps {
  open: boolean;
  agents: readonly Agent[];
  requests: readonly Request[];
  onClose: () => void;
}

export function AgentDrawer({
  open,
  agents,
  requests,
  onClose,
}: AgentDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const headingId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useDialogFocusTrap(open, panelRef, onClose, {
    initialFocusRef: closeButtonRef,
  });

  const totalCapacity = agents.reduce(
    (total, agent) => total + agent.capacityPoints,
    0,
  );

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="agent-drawer-layer"
          className="fixed inset-0 z-[60]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReducedMotion ? 0.01 : 0.2,
            ease: "easeOut",
          }}
        >
          <div
            aria-hidden="true"
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            tabIndex={-1}
            initial={
              prefersReducedMotion
                ? { opacity: 1, x: 0 }
                : { opacity: 0.6, x: "100%" }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, x: 0 }
                : { opacity: 0.7, x: "100%" }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: "spring", stiffness: 320, damping: 36, mass: 0.9 }
            }
            className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col border-l border-white/[0.08] bg-[#151515] shadow-[-24px_0_80px_-20px_rgba(0,0,0,0.9)] outline-none"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-4 py-4 sm:px-5 sm:py-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-crimson/30 bg-crimson/10 text-red-200">
                  <UsersRound
                    aria-hidden="true"
                    size={18}
                    strokeWidth={1.8}
                  />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-red-300">
                    Capacity monitor
                  </p>
                  <h2
                    id={headingId}
                    className="mt-1 text-base font-semibold tracking-tight text-white sm:text-lg"
                  >
                    Agent roster
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-zinc-400">
                    {agents.length} {agents.length === 1 ? "agent" : "agents"}
                    <span aria-hidden="true" className="mx-1.5 text-zinc-600">
                      /
                    </span>
                    {totalCapacity} capacity pts total
                  </p>
                </div>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close agent capacity panel"
                className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60"
              >
                <X aria-hidden="true" size={16} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              <p className="mb-4 text-xs leading-5 text-zinc-400">
                Live load is derived from requests currently assigned to each
                agent. Capacities update as soon as a routing run completes.
              </p>

              {agents.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.09] bg-[#111111]/40 px-6 py-10 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.07] bg-[#202020] text-zinc-400">
                    <UsersRound
                      aria-hidden="true"
                      size={20}
                      strokeWidth={1.7}
                    />
                  </span>
                  <p className="mt-3 text-sm font-medium text-zinc-200">
                    No agents on roster
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
                    Agents need to be available before incoming requests can be
                    routed.
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {agents.map((agent, index) => {
                    const assignedRequests = requests.filter(
                      (request) => request.assignedAgentId === agent.id,
                    );
                    const capacity = getAgentCapacity(agent, requests);
                    const remaining = Math.max(0, capacity.remaining);
                    const atCapacity = remaining === 0;
                    const percent = Math.round(capacity.percentUsed);
                    const entryDelay =
                      prefersReducedMotion ? 0 : 0.05 + index * 0.05;

                    return (
                      <motion.li
                        key={agent.id}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: 12 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : {
                                type: "spring",
                                stiffness: 340,
                                damping: 30,
                                mass: 0.8,
                                delay: entryDelay,
                              }
                        }
                        className="rounded-xl border border-white/[0.07] bg-[#202020] p-4"
                      >
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-crimson/25 bg-crimson/10 text-xs font-semibold text-red-100">
                            {getInitials(agent.name)}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-zinc-50">
                                  {agent.name}
                                </p>
                                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                                  {agent.id}
                                </p>
                              </div>
                              <span
                                className={cn(
                                  "inline-flex shrink-0 items-center rounded-md border px-2 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.1em]",
                                  atCapacity
                                    ? "border-crimson/40 bg-crimson/15 text-red-100"
                                    : "border-white/[0.07] bg-[#151515] text-zinc-300",
                                )}
                              >
                                {atCapacity
                                  ? "At capacity"
                                  : `${remaining} ${
                                      remaining === 1 ? "pt" : "pts"
                                    } left`}
                              </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {agent.skills.map((agentSkill) => (
                                <span
                                  key={agentSkill}
                                  className="rounded-md border border-white/[0.06] bg-[#151515] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-400"
                                >
                                  {SKILL_LABELS[agentSkill]}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5">
                          <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                            <span>Capacity used</span>
                            <span className="text-zinc-400">
                              {capacity.used} / {capacity.total} pts
                            </span>
                          </div>
                          <div
                            role="progressbar"
                            aria-label={`${agent.name} capacity used`}
                            aria-valuemin={0}
                            aria-valuemax={capacity.total}
                            aria-valuenow={capacity.used}
                            aria-valuetext={`${capacity.used} of ${capacity.total} capacity points used`}
                            className="h-2 overflow-hidden rounded-full bg-white/[0.06]"
                          >
                            <motion.div
                              className="h-full rounded-full bg-crimson"
                              initial={
                                prefersReducedMotion
                                  ? { width: `${capacity.percentUsed}%` }
                                  : { width: 0 }
                              }
                              animate={{ width: `${capacity.percentUsed}%` }}
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0.01 }
                                  : {
                                      duration: 0.55,
                                      delay: entryDelay,
                                      ease: [0.22, 1, 0.36, 1],
                                    }
                              }
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-zinc-500">
                            <span>
                              {atCapacity
                                ? "No remaining capacity"
                                : `${remaining} ${
                                    remaining === 1 ? "pt" : "pts"
                                  } remaining`}
                            </span>
                            <span>{percent}% used</span>
                          </div>
                        </div>

                        <div className="mt-3.5 border-t border-white/[0.06] pt-3">
                          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-500">
                            Active assignments
                          </p>
                          {assignedRequests.length > 0 ? (
                            <ul className="mt-2 space-y-1.5">
                              {assignedRequests.map((request) => (
                                <li
                                  key={request.id}
                                  className="flex items-start gap-2 text-[11px] leading-4"
                                >
                                  <FileText
                                    aria-hidden="true"
                                    size={11}
                                    className="mt-0.5 shrink-0 text-red-300/80"
                                  />
                                  <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                                    {request.id}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-zinc-300">
                                    {request.title}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1.5 text-[11px] text-zinc-500">
                              No active requests assigned.
                            </p>
                          )}
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border-t border-white/[0.07] bg-[#111111]/50 px-4 py-3.5 text-[11px] leading-5 text-zinc-500 sm:px-5">
              Routing is handled by the deterministic backend engine. Incoming
              requests are matched by priority, required skill, and available
              capacity.
            </div>
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
