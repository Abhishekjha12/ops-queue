"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  AlertTriangle,
  FolderCheck,
  FolderKanban,
  FolderOpen,
  Inbox,
  LoaderCircle,
  Play,
  RefreshCw,
  Search,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import type { AssignmentResult } from "@/lib/assignment/engine";
import {
  createRequest,
  fetchRequests,
  fetchWorkspace,
  getErrorMessage,
  triggerAssignment,
} from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import {
  getFiltersServerSnapshot,
  getFiltersSnapshot,
  setFiltersSnapshot,
  subscribeFilters,
} from "@/lib/client/filter-store";
import {
  DEFAULT_FILTERS,
  filterRequests,
  type WorkspaceFilters,
} from "@/lib/client/filters";
import { sortRequests } from "@/lib/client/request-display";
import type { CreateRequestInput } from "@/lib/validation/request";
import { useBodyScrollLock } from "@/lib/client/use-dialog";
import { useTransientIds } from "@/lib/client/use-transient-ids";
import type {
  Agent,
  Request as QueueRequest,
} from "@/types";
import { AgentDrawer } from "./agent-drawer";
import { AssignmentStatus } from "./assignment-status";
import { DropZone } from "./drop-zone";
import {
  FeedbackToasts,
  type ToastItem,
  type ToastKind,
} from "./feedback-toasts";
import { FilterBar } from "./filter-bar";
import { RequestForm } from "./request-form";
import {
  RequestSection,
  type EmptyStateAction,
} from "./request-section";

interface EmptyStateConfig {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: EmptyStateAction;
}

const MAX_TOASTS = 4;

export function Workspace() {
  const prefersReducedMotion = useReducedMotion();

  const [agents, setAgents] = useState<Agent[]>([]);
  const [requests, setRequests] = useState<QueueRequest[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [lastAssignment, setLastAssignment] =
    useState<AssignmentResult | null>(null);

  const filters = useSyncExternalStore(
    subscribeFilters,
    getFiltersSnapshot,
    getFiltersServerSnapshot,
  );
  const updateFilters = useCallback(
    (
      next:
        | WorkspaceFilters
        | ((previous: WorkspaceFilters) => WorkspaceFilters),
    ) => {
      setFiltersSnapshot(
        typeof next === "function"
          ? next(getFiltersSnapshot())
          : next,
      );
    },
    [],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [agentsOpen, setAgentsOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);

  const [newIds, markNew] = useTransientIds(5200);
  const [recentlyAssignedIds, markRecentlyAssigned] =
    useTransientIds(5200);

  useBodyScrollLock(createOpen || agentsOpen);

  const pushToast = useCallback(
    (kind: ToastKind, title: string, message?: string) => {
      toastIdRef.current += 1;
      const id = toastIdRef.current;

      setToasts((previous) => [
        ...previous.slice(-(MAX_TOASTS - 1)),
        { id, kind, title, message },
      ]);
    },
    [],
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const loadInitial = useCallback(async () => {
    setIsInitialLoading(true);
    setLoadError(null);

    try {
      const workspace = await fetchWorkspace();
      setAgents(workspace.agents);
      setRequests(workspace.requests);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadForMount() {
      try {
        const workspace = await fetchWorkspace();
        if (cancelled) {
          return;
        }
        setAgents(workspace.agents);
        setRequests(workspace.requests);
        setLoadError(null);
      } catch (error) {
        if (!cancelled) {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsInitialLoading(false);
        }
      }
    }

    void loadForMount();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    if (isRefreshing || isAssigning) {
      return;
    }

    setIsRefreshing(true);

    try {
      const workspace = await fetchWorkspace();
      setAgents(workspace.agents);
      setRequests(workspace.requests);
      setLoadError(null);
      setAssignmentError(null);
      setLastAssignment(null);
      pushToast(
        "info",
        "Workspace refreshed",
        `${workspace.requests.length} ${
          workspace.requests.length === 1 ? "request" : "requests"
        } loaded from the queue.`,
      );
    } catch (error) {
      pushToast("error", "Refresh failed", getErrorMessage(error));
    } finally {
      setIsRefreshing(false);
    }
  }, [isAssigning, isRefreshing, pushToast]);

  const reloadRequests = useCallback(async (): Promise<QueueRequest[]> => {
    return fetchRequests();
  }, []);

  const handleAssign = useCallback(async () => {
    if (
      isAssigning ||
      isRefreshing ||
      isInitialLoading ||
      Boolean(loadError)
    ) {
      return;
    }

    setIsAssigning(true);
    setAssignmentError(null);
    setLastAssignment(null);

    try {
      let result: AssignmentResult;

      try {
        result = await triggerAssignment();
      } catch (error) {
        const message = getErrorMessage(error);
        setAssignmentError(message);
        pushToast("error", "Assignment failed", message);
        return;
      }

      try {
        const nextRequests = await reloadRequests();
        const previousById = new Map(
          requests.map((request) => [request.id, request]),
        );
        const routedIds = nextRequests
          .filter((request) => {
            if (request.assignedAgentId === null) {
              return false;
            }

            const previous = previousById.get(request.id);
            return previous === undefined || previous.assignedAgentId === null;
          })
          .map((request) => request.id);

        setRequests(nextRequests);
        setLastAssignment(result);

        if (routedIds.length > 0) {
          markRecentlyAssigned(routedIds);
          updateFilters((previous) =>
            previous.status === "unassigned"
              ? { ...previous, status: "all" }
              : previous,
          );
        }

        const unassignedCount = result.unassignedIds.length;
        const remainingNote =
          unassignedCount > 0
            ? `${unassignedCount} ${
                unassignedCount === 1 ? "request remains" : "requests remain"
              } in Incoming with a recorded reason.`
            : "Incoming is clear.";

        if (result.assignedCount > 0) {
          pushToast(
            "success",
            `${result.assignedCount} ${
              result.assignedCount === 1 ? "request" : "requests"
            } routed`,
            remainingNote,
          );
        } else if (unassignedCount > 0) {
          pushToast(
            "info",
            "No new routes this run",
            `${unassignedCount} ${
              unassignedCount === 1 ? "request remains" : "requests remain"
            } in Incoming. Expand a card to see why.`,
          );
        } else {
          pushToast(
            "success",
            "Queue is clear",
            "Every request already has an assigned agent.",
          );
        }
      } catch (error) {
        // The assignment API call succeeded, but the follow-up refresh did
        // not. Surface the real outcome and point the user to Refresh.
        const message = getErrorMessage(error);
        setLastAssignment(result);
        setAssignmentError(
          `Routing finished, but the workspace could not reload the latest assignments. ${message} Use Refresh to sync again.`,
        );
        pushToast(
          "error",
          "Routing finished, refresh needed",
          "The workspace could not load the updated assignments. Use Refresh to try again.",
        );
      }
    } finally {
      setIsAssigning(false);
    }
  }, [
    isAssigning,
    isRefreshing,
    isInitialLoading,
    loadError,
    requests,
    markRecentlyAssigned,
    pushToast,
    reloadRequests,
    updateFilters,
  ]);

  const handleCreate = useCallback(
    async (input: CreateRequestInput) => {
      const created = await createRequest(input);
      const hiddenByFilters =
        filterRequests([created], filters).length === 0;

      setRequests((previous) => [...previous, created]);
      setLastAssignment(null);
      setAssignmentError(null);
      markNew([created.id]);

      if (hiddenByFilters) {
        updateFilters({ ...DEFAULT_FILTERS });
        pushToast(
          "success",
          "Request added to Incoming",
          `"${created.title}" is queued and awaiting routing. Filters were cleared so the new request is visible.`,
        );
      } else {
        pushToast(
          "success",
          "Request added to Incoming",
          `"${created.title}" is queued and awaiting routing.`,
        );
      }
    },
    [filters, markNew, pushToast, updateFilters],
  );

  const clearFilters = useCallback(() => {
    updateFilters({ ...DEFAULT_FILTERS });
  }, [updateFilters]);

  const dismissAssignmentError = useCallback(() => {
    setAssignmentError(null);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setAgentsOpen(false);
    setCreateOpen(true);
  }, []);

  const handleCloseCreate = useCallback(() => {
    setCreateOpen(false);
  }, []);

  const handleOpenAgents = useCallback(() => {
    setCreateOpen(false);
    setAgentsOpen(true);
  }, []);

  const handleCloseAgents = useCallback(() => {
    setAgentsOpen(false);
  }, []);

  const sortedRequests = useMemo(() => sortRequests(requests), [requests]);
  const agentsById = useMemo(
    () => new Map(agents.map((agent) => [agent.id, agent])),
    [agents],
  );
  const unassignedRequests = useMemo(
    () =>
      sortedRequests.filter((request) => request.assignedAgentId === null),
    [sortedRequests],
  );
  const assignedRequests = useMemo(
    () =>
      sortedRequests.filter((request) => request.assignedAgentId !== null),
    [sortedRequests],
  );
  const visibleIncoming = useMemo(
    () => filterRequests(unassignedRequests, filters),
    [unassignedRequests, filters],
  );
  const visibleAssigned = useMemo(
    () => filterRequests(assignedRequests, filters),
    [assignedRequests, filters],
  );

  const showIncoming = filters.status !== "assigned";
  const showAssigned = filters.status !== "unassigned";
  const bothVisible = showIncoming && showAssigned;

  const actionsDisabled =
    isInitialLoading ||
    isAssigning ||
    isRefreshing ||
    Boolean(loadError);

  const incomingEmpty: EmptyStateConfig =
    unassignedRequests.length === 0
      ? {
          icon: FolderOpen,
          title: "Incoming is clear",
          description:
            "Nothing is waiting for routing. Drop a new request into the queue to add work.",
          action: {
            label: "New request",
            onClick: handleOpenCreate,
            disabled: actionsDisabled,
          },
        }
      : {
          icon: Search,
          title: "No incoming requests match",
          description:
            "Adjust priority, skill, or search filters to see requests waiting in the queue.",
          action: {
            label: "Clear filters",
            onClick: clearFilters,
          },
        };

  const assignedEmpty: EmptyStateConfig =
    assignedRequests.length === 0
      ? {
          icon: FolderCheck,
          title: "Nothing routed yet",
          description:
            unassignedRequests.length > 0
              ? "Run assignment to route incoming work by skill, capacity, and priority."
              : "Routed requests collect here once the engine assigns them.",
          action:
            unassignedRequests.length > 0
              ? {
                  label: "Run assignment",
                  onClick: () => {
                    void handleAssign();
                  },
                  disabled: actionsDisabled,
                }
              : undefined,
        }
      : {
          icon: Search,
          title: "No assigned requests match",
          description:
            "Adjust priority, skill, or search filters to see routed requests.",
          action: {
            label: "Clear filters",
            onClick: clearFilters,
          },
        };

  const gridMotion = prefersReducedMotion
    ? {}
    : { layout: true as const };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh overflow-x-clip bg-[#090909] text-zinc-100">
        <div
          aria-hidden="true"
          className="workspace-backdrop pointer-events-none fixed inset-0 z-0"
        />

        <div className="relative z-10 flex min-h-dvh flex-col">
          <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090909]/85 backdrop-blur-xl">
            <div className="mx-auto flex h-16 w-full max-w-[1480px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-crimson text-white shadow-[0_12px_30px_-12px_rgba(220,38,38,0.95)]"
                >
                  <span className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/25" />
                  <FolderKanban
                    className="relative"
                    size={18}
                    strokeWidth={1.9}
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold tracking-tight text-white">
                    Ops Queue
                  </p>
                  <p className="hidden font-mono text-[9px] uppercase tracking-[0.22em] text-zinc-500 sm:block">
                    Request routing workspace
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void handleRefresh();
                  }}
                  disabled={isInitialLoading || isRefreshing || isAssigning}
                  aria-label="Refresh workspace"
                  title="Refresh workspace"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.07] bg-[#151515] text-zinc-300 transition-colors hover:border-white/[0.14] hover:bg-[#202020] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <RefreshCw
                    aria-hidden="true"
                    size={15}
                    strokeWidth={1.9}
                    className={isRefreshing ? "motion-safe:animate-spin" : undefined}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleOpenAgents}
                  disabled={isInitialLoading || Boolean(loadError)}
                  aria-label={`Open agent capacity panel (${agents.length} ${
                    agents.length === 1 ? "agent" : "agents"
                  })`}
                  aria-haspopup="dialog"
                  aria-expanded={agentsOpen}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.07] bg-[#151515] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.14] hover:bg-[#202020] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-45 sm:px-3"
                >
                  <UsersRound
                    aria-hidden="true"
                    size={15}
                    strokeWidth={1.9}
                  />
                  <span className="hidden sm:inline">Agents</span>
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#202020] px-1 font-mono text-[10px] font-medium text-zinc-300">
                    {agents.length}
                  </span>
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col px-4 pb-14 pt-5 sm:px-6 sm:pt-6 lg:px-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-red-300/90">
                  Workspace / Requests
                </p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                  Request routing desk
                </h1>
              </div>
              <p className="max-w-md text-xs leading-5 text-zinc-500 sm:text-right">
                Drop requests into the queue, shape the view with filters, and
                route work by skill and capacity.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              <DropZone
                onOpen={handleOpenCreate}
                disabled={actionsDisabled}
              />

              <div className="rounded-2xl border border-white/[0.07] bg-[#151515]/70 p-3 sm:p-4">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between xl:gap-4">
                  <FilterBar
                    filters={filters}
                    onChange={updateFilters}
                    onReset={clearFilters}
                    disabled={isInitialLoading || Boolean(loadError)}
                  />

                  <motion.button
                    type="button"
                    onClick={() => {
                      void handleAssign();
                    }}
                    disabled={
                      actionsDisabled || requests.length === 0
                    }
                    aria-busy={isAssigning}
                    whileTap={
                      prefersReducedMotion || actionsDisabled
                        ? undefined
                        : { scale: 0.97 }
                    }
                    className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-crimson px-4 text-sm font-semibold text-white shadow-[0_16px_36px_-18px_rgba(220,38,38,0.95)] transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#151515] disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto xl:min-w-[168px]"
                  >
                    {isAssigning ? (
                      <LoaderCircle
                        aria-hidden="true"
                        size={15}
                        className="motion-safe:animate-spin"
                      />
                    ) : (
                      <Play
                        aria-hidden="true"
                        size={14}
                        fill="currentColor"
                        strokeWidth={1.6}
                      />
                    )}
                    {isAssigning ? "Routing requests…" : "Run Assignment"}
                  </motion.button>
                </div>
              </div>

              <AssignmentStatus
                isAssigning={isAssigning}
                result={lastAssignment}
                error={assignmentError}
                onDismissError={dismissAssignmentError}
              />
            </div>

            <div className="mt-5 flex-1">
              {loadError ? (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.01 : 0.25,
                  }}
                  className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-crimson/30 bg-[#151515]/60 px-6 py-14 text-center sm:py-16"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-crimson/30 bg-crimson/10 text-red-200">
                    <AlertTriangle
                      aria-hidden="true"
                      size={20}
                      strokeWidth={1.7}
                    />
                  </span>
                  <p className="mt-4 text-sm font-semibold text-zinc-100">
                    Workspace could not be loaded
                  </p>
                  <p className="mt-1 max-w-md text-xs leading-5 text-zinc-400">
                    {loadError}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void loadInitial();
                    }}
                    className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-crimson/40 bg-crimson/10 px-4 text-xs font-semibold text-red-100 transition-colors hover:border-crimson/60 hover:bg-crimson/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60"
                  >
                    <RefreshCw aria-hidden="true" size={14} />
                    Try again
                  </button>
                </motion.div>
              ) : (
                <LayoutGroup>
                  <motion.div
                    {...gridMotion}
                    className={cn(
                      "grid items-start gap-5",
                      bothVisible ? "lg:grid-cols-2" : "grid-cols-1",
                    )}
                  >
                    {showIncoming ? (
                      <RequestSection
                        title="Incoming"
                        description="Waiting for routing / unassigned"
                        headerIcon={Inbox}
                        tone="incoming"
                        requests={visibleIncoming}
                        totalCount={unassignedRequests.length}
                        agentsById={agentsById}
                        newIds={newIds}
                        recentlyAssignedIds={recentlyAssignedIds}
                        loading={isInitialLoading}
                        emptyIcon={incomingEmpty.icon}
                        emptyTitle={incomingEmpty.title}
                        emptyDescription={incomingEmpty.description}
                        emptyAction={incomingEmpty.action}
                      />
                    ) : null}

                    {showAssigned ? (
                      <RequestSection
                        title="Assigned"
                        description="Routed by the assignment engine"
                        headerIcon={FolderCheck}
                        tone="assigned"
                        requests={visibleAssigned}
                        totalCount={assignedRequests.length}
                        agentsById={agentsById}
                        newIds={newIds}
                        recentlyAssignedIds={recentlyAssignedIds}
                        loading={isInitialLoading}
                        emptyIcon={assignedEmpty.icon}
                        emptyTitle={assignedEmpty.title}
                        emptyDescription={assignedEmpty.description}
                        emptyAction={assignedEmpty.action}
                      />
                    ) : null}
                  </motion.div>
                </LayoutGroup>
              )}
            </div>
          </main>

          <footer className="mx-auto w-full max-w-[1480px] px-4 pb-6 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-1.5 border-t border-white/[0.06] pt-4 text-[10px] leading-4 text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
              <p>
                Assignments are computed server-side by the deterministic
                routing engine.
              </p>
              <p className="font-mono uppercase tracking-[0.16em]">
                Sort: Priority / Created / ID
              </p>
            </div>
          </footer>
        </div>

        <RequestForm
          open={createOpen}
          onClose={handleCloseCreate}
          onCreate={handleCreate}
        />

        <AgentDrawer
          open={agentsOpen}
          agents={agents}
          requests={sortedRequests}
          onClose={handleCloseAgents}
        />

        <FeedbackToasts toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
