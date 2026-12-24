import {
  isPriority,
  isSkill,
  type Priority,
  type Request,
  type Skill,
} from "../../types";

export type StatusFilter = "all" | "unassigned" | "assigned";
export type PriorityFilter = "all" | Priority;
export type SkillFilter = "all" | Skill;

export interface WorkspaceFilters {
  status: StatusFilter;
  priority: PriorityFilter;
  skill: SkillFilter;
  query: string;
}

export const DEFAULT_FILTERS: WorkspaceFilters = {
  status: "all",
  priority: "all",
  skill: "all",
  query: "",
};

export const FILTER_STORAGE_KEY = "ops-queue.workspace.filters.v1";

export function hasActiveFilters(filters: WorkspaceFilters): boolean {
  return (
    filters.status !== "all" ||
    filters.priority !== "all" ||
    filters.skill !== "all" ||
    filters.query.trim().length > 0
  );
}

export function parseStoredFilters(value: unknown): WorkspaceFilters {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return DEFAULT_FILTERS;
  }

  const raw = value as Record<string, unknown>;
  const status =
    raw.status === "unassigned" ||
    raw.status === "assigned" ||
    raw.status === "all"
      ? raw.status
      : "all";
  const priority =
    raw.priority === "all"
      ? "all"
      : isPriority(raw.priority)
        ? raw.priority
        : "all";
  const skill =
    raw.skill === "all" ? "all" : isSkill(raw.skill) ? raw.skill : "all";
  const query = typeof raw.query === "string" ? raw.query.slice(0, 80) : "";

  return { status, priority, skill, query };
}

export function filterRequests(
  requests: readonly Request[],
  filters: WorkspaceFilters,
): Request[] {
  const query = filters.query.trim().toLowerCase();

  return requests.filter((request) => {
    if (
      filters.status === "unassigned" &&
      request.assignedAgentId !== null
    ) {
      return false;
    }
    if (filters.status === "assigned" && request.assignedAgentId === null) {
      return false;
    }
    if (
      filters.priority !== "all" &&
      request.priority !== filters.priority
    ) {
      return false;
    }
    if (filters.skill !== "all" && request.skill !== filters.skill) {
      return false;
    }

    if (query.length > 0) {
      const haystack = [
        request.id,
        request.title,
        request.skill,
        request.assignedAgentId ?? "",
        request.unassignedReason ?? "",
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });
}
