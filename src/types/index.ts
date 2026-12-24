export const SKILLS = ["api", "ui", "data", "security"] as const;

export type Skill = (typeof SKILLS)[number];

export const PRIORITIES = [1, 2, 3] as const;

export type Priority = (typeof PRIORITIES)[number];

export const UNASSIGNED_REASONS = [
  "no_matching_skill",
  "no_capacity",
] as const;

export type UnassignedReason = (typeof UNASSIGNED_REASONS)[number];

export interface Agent {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
}

export interface Request {
  id: string;
  title: string;
  priority: Priority;
  createdAt: string;
  skill: Skill;
  effortPoints: number;
  assignedAgentId: string | null;
  unassignedReason: UnassignedReason | null;
}

export type NewRequest = Pick<
  Request,
  "id" | "title" | "priority" | "createdAt" | "skill" | "effortPoints"
>;

export function isSkill(value: unknown): value is Skill {
  return (
    typeof value === "string" &&
    (SKILLS as readonly string[]).includes(value)
  );
}

export function isPriority(value: unknown): value is Priority {
  return (
    typeof value === "number" &&
    (PRIORITIES as readonly number[]).includes(value)
  );
}

export function isUnassignedReason(value: unknown): value is UnassignedReason {
  return (
    typeof value === "string" &&
    (UNASSIGNED_REASONS as readonly string[]).includes(value)
  );
}
