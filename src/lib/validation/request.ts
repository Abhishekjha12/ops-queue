import {
  SKILLS,
  isPriority,
  isSkill,
  type Priority,
  type Skill,
} from "../../types";

export interface CreateRequestInput {
  title: string;
  priority: Priority;
  skill: Skill;
  effortPoints: number;
}

export type CreateRequestField =
  | "title"
  | "priority"
  | "skill"
  | "effortPoints"
  | "body";

export type CreateRequestFieldErrors = Partial<
  Record<CreateRequestField, string>
>;

export type CreateRequestValidationResult =
  | { valid: true; data: CreateRequestInput }
  | { valid: false; errors: CreateRequestFieldErrors };

const MIN_TITLE_LENGTH = 3;
const MAX_TITLE_LENGTH = 120;
const MIN_EFFORT_POINTS = 1;
const MAX_EFFORT_POINTS = 5;

export function validateCreateRequestInput(
  input: unknown,
): CreateRequestValidationResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return {
      valid: false,
      errors: { body: "Request body must be a JSON object." },
    };
  }

  const raw = input as Record<string, unknown>;
  const errors: CreateRequestFieldErrors = {};
  let title: string | undefined;
  let priority: Priority | undefined;
  let skill: Skill | undefined;
  let effortPoints: number | undefined;

  if (raw.title === undefined) {
    errors.title = "Title is required.";
  } else if (typeof raw.title !== "string") {
    errors.title = "Title must be a string.";
  } else {
    const trimmedTitle = raw.title.trim();
    if (
      trimmedTitle.length < MIN_TITLE_LENGTH ||
      trimmedTitle.length > MAX_TITLE_LENGTH
    ) {
      errors.title = `Title must be between ${MIN_TITLE_LENGTH} and ${MAX_TITLE_LENGTH} characters.`;
    } else {
      title = trimmedTitle;
    }
  }

  if (raw.priority === undefined) {
    errors.priority = "Priority is required.";
  } else if (typeof raw.priority !== "number") {
    errors.priority = "Priority must be a number.";
  } else if (!Number.isInteger(raw.priority)) {
    errors.priority = "Priority must be an integer.";
  } else if (!isPriority(raw.priority)) {
    errors.priority = "Priority must be 1, 2, or 3.";
  } else {
    priority = raw.priority;
  }

  if (raw.skill === undefined) {
    errors.skill = "Skill is required.";
  } else if (typeof raw.skill !== "string") {
    errors.skill = "Skill must be a string.";
  } else if (!isSkill(raw.skill)) {
    errors.skill = `Skill must be one of: ${SKILLS.join(", ")}.`;
  } else {
    skill = raw.skill;
  }

  if (raw.effortPoints === undefined) {
    errors.effortPoints = "Effort points is required.";
  } else if (typeof raw.effortPoints !== "number") {
    errors.effortPoints = "Effort points must be a number.";
  } else if (!Number.isInteger(raw.effortPoints)) {
    errors.effortPoints = "Effort points must be an integer.";
  } else if (
    raw.effortPoints < MIN_EFFORT_POINTS ||
    raw.effortPoints > MAX_EFFORT_POINTS
  ) {
    errors.effortPoints = `Effort points must be between ${MIN_EFFORT_POINTS} and ${MAX_EFFORT_POINTS}.`;
  } else {
    effortPoints = raw.effortPoints;
  }

  if (
    Object.keys(errors).length > 0 ||
    title === undefined ||
    priority === undefined ||
    skill === undefined ||
    effortPoints === undefined
  ) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: { title, priority, skill, effortPoints },
  };
}
