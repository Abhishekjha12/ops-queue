import type {
  Agent,
  Priority,
  Request,
  Skill,
  UnassignedReason,
} from "../../types";

export interface PriorityMeta {
  short: string;
  label: string;
  description: string;
  badgeClass: string;
  accentClass: string;
}

export const PRIORITY_META: Record<Priority, PriorityMeta> = {
  1: {
    short: "P1",
    label: "Urgent",
    description: "Processed ahead of all other requests by the assignment engine.",
    badgeClass: "border-crimson/50 bg-crimson/15 text-red-100",
    accentClass: "bg-crimson",
  },
  2: {
    short: "P2",
    label: "Elevated",
    description: "Routed before standard requests when capacity allows.",
    badgeClass: "border-red-400/30 bg-red-400/10 text-red-100",
    accentClass: "bg-red-400/80",
  },
  3: {
    short: "P3",
    label: "Standard",
    description: "Routed after urgent and elevated requests.",
    badgeClass: "border-white/10 bg-white/[0.04] text-zinc-300",
    accentClass: "bg-zinc-500",
  },
};

export const SKILL_OPTIONS: ReadonlyArray<{
  value: Skill;
  label: string;
  hint: string;
}> = [
  { value: "api", label: "API", hint: "Service & integrations" },
  { value: "ui", label: "UI", hint: "Interface & layout" },
  { value: "data", label: "Data", hint: "Pipelines & exports" },
  { value: "security", label: "Security", hint: "Reviews & access" },
];

export const SKILL_LABELS: Record<Skill, string> = {
  api: "API",
  ui: "UI",
  data: "Data",
  security: "Security",
};

export interface UnassignedReasonMeta {
  label: string;
  description: string;
}

export const UNASSIGNED_REASON_META: Record<
  UnassignedReason,
  UnassignedReasonMeta
> = {
  no_matching_skill: {
    label: "No matching skill",
    description:
      "No agent on the roster currently has the skill required by this request.",
  },
  no_capacity: {
    label: "No capacity",
    description:
      "Agents with the required skill do not have enough remaining capacity for this request.",
  },
};

export function compareRequests(a: Request, b: Request): number {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  if (a.createdAt !== b.createdAt) {
    return a.createdAt < b.createdAt ? -1 : 1;
  }
  if (a.id !== b.id) {
    return a.id < b.id ? -1 : 1;
  }
  return 0;
}

export function sortRequests(requests: readonly Request[]): Request[] {
  return [...requests].sort(compareRequests);
}

const fullDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

const compactDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatUtcDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return `${fullDateFormatter.format(date)} UTC`;
}

export function formatCompactUtc(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return `${compactDateFormatter.format(date)} UTC`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export interface AgentCapacity {
  used: number;
  remaining: number;
  total: number;
  percentUsed: number;
}

export function getAgentCapacity(
  agent: Agent,
  requests: readonly Request[],
): AgentCapacity {
  const used = requests.reduce(
    (total, request) =>
      request.assignedAgentId === agent.id
        ? total + request.effortPoints
        : total,
    0,
  );

  return {
    used,
    remaining: agent.capacityPoints - used,
    total: agent.capacityPoints,
    percentUsed:
      agent.capacityPoints > 0
        ? Math.min(100, Math.max(0, (used / agent.capacityPoints) * 100))
        : 0,
  };
}
