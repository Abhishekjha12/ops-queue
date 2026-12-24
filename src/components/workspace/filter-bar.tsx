"use client";

import {
  ChevronDown,
  FolderCheck,
  Inbox,
  Layers,
  RotateCcw,
  Search,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/client/cn";
import {
  hasActiveFilters,
  type PriorityFilter,
  type SkillFilter,
  type StatusFilter,
  type WorkspaceFilters,
} from "@/lib/client/filters";
import { PRIORITY_META, SKILL_OPTIONS } from "@/lib/client/request-display";
import { PRIORITIES } from "@/types";

interface FilterBarProps {
  filters: WorkspaceFilters;
  onChange: (next: WorkspaceFilters) => void;
  onReset: () => void;
  disabled?: boolean;
}

const STATUS_OPTIONS: ReadonlyArray<{
  value: StatusFilter;
  label: string;
  icon: LucideIcon;
}> = [
  { value: "all", label: "All", icon: Layers },
  { value: "unassigned", label: "Incoming", icon: Inbox },
  { value: "assigned", label: "Assigned", icon: FolderCheck },
];

export function FilterBar({
  filters,
  onChange,
  onReset,
  disabled = false,
}: FilterBarProps) {
  const filtersActive = hasActiveFilters(filters);

  return (
    <div
      className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
      aria-label="Workspace filters"
    >
      <div
        role="group"
        aria-label="Filter by assignment status"
        className="inline-flex items-center gap-0.5 rounded-xl border border-white/[0.06] bg-[#202020]/80 p-1"
      >
        {STATUS_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isActive = filters.status === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() =>
                onChange({ ...filters, status: option.value as StatusFilter })
              }
              disabled={disabled}
              aria-pressed={isActive}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3",
                isActive
                  ? "bg-crimson text-white shadow-[0_8px_20px_-10px_rgba(220,38,38,0.9)]"
                  : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100",
              )}
            >
              <Icon aria-hidden="true" size={13} strokeWidth={1.9} />
              {option.label}
            </button>
          );
        })}
      </div>

      <div
        role="group"
        aria-label="Filter by priority"
        className="inline-flex items-center gap-1"
      >
        <button
          type="button"
          onClick={() =>
            onChange({ ...filters, priority: "all" as PriorityFilter })
          }
          disabled={disabled}
          aria-pressed={filters.priority === "all"}
          className={cn(
            "inline-flex min-h-9 items-center rounded-lg border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-50",
            filters.priority === "all"
              ? "border-crimson/55 bg-crimson/15 text-red-100"
              : "border-white/[0.07] bg-[#202020]/60 text-zinc-400 hover:border-white/[0.14] hover:text-zinc-200",
          )}
        >
          All
        </button>

        {PRIORITIES.map((priority) => {
          const meta = PRIORITY_META[priority];
          const isActive = filters.priority === priority;

          return (
            <button
              key={priority}
              type="button"
              onClick={() => onChange({ ...filters, priority })}
              disabled={disabled}
              aria-pressed={isActive}
              aria-label={`${meta.short} ${meta.label}`}
              title={meta.description}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-50",
                isActive
                  ? "border-crimson/55 bg-crimson/15 text-red-100"
                  : "border-white/[0.07] bg-[#202020]/60 text-zinc-400 hover:border-white/[0.14] hover:text-zinc-200",
              )}
            >
              <span
                aria-hidden="true"
                className={cn("h-1.5 w-1.5 rounded-full", meta.accentClass)}
              />
              {meta.short}
            </button>
          );
        })}
      </div>

      <div className="relative">
        <select
          aria-label="Filter by skill"
          value={filters.skill}
          onChange={(event) =>
            onChange({
              ...filters,
              skill: event.target.value as SkillFilter,
            })
          }
          disabled={disabled}
          className="h-10 min-w-[118px] cursor-pointer appearance-none rounded-xl border border-white/[0.07] bg-[#202020]/70 py-0 pl-3 pr-8 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.14] focus:border-crimson/50 focus:outline-none focus:ring-2 focus:ring-crimson/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="all">All skills</option>
          {SKILL_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          size={13}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
        />
      </div>

      <div className="relative w-full sm:w-48 lg:w-56">
        <Search
          aria-hidden="true"
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
        />
        <input
          type="text"
          inputMode="search"
          value={filters.query}
          onChange={(event) =>
            onChange({ ...filters, query: event.target.value.slice(0, 80) })
          }
          disabled={disabled}
          placeholder="Search ID, title, agent…"
          aria-label="Search requests"
          autoComplete="off"
          spellCheck={false}
          className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#202020]/70 pl-9 pr-3 text-xs text-zinc-200 placeholder:text-zinc-600 transition-colors hover:border-white/[0.14] focus:border-crimson/50 focus:outline-none focus:ring-2 focus:ring-crimson/20 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      {filtersActive ? (
        <button
          type="button"
          onClick={onReset}
          disabled={disabled}
          aria-label="Clear all filters"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-transparent px-2.5 text-xs font-medium text-zinc-400 transition-colors hover:border-white/[0.07] hover:bg-white/[0.04] hover:text-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw aria-hidden="true" size={13} strokeWidth={1.9} />
          Clear
        </button>
      ) : null}
    </div>
  );
}
