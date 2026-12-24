import assert from "node:assert/strict";
import { test } from "node:test";

import {
  validateCreateRequestInput,
  type CreateRequestFieldErrors,
  type CreateRequestInput,
} from "../src/lib/validation/request";

function validInput(): CreateRequestInput {
  return {
    title: "Fix checkout flow",
    priority: 2,
    skill: "ui",
    effortPoints: 3,
  };
}

function expectValid(input: unknown): CreateRequestInput {
  const result = validateCreateRequestInput(input);

  if (!result.valid) {
    assert.fail(
      `Expected valid input, received errors: ${JSON.stringify(result.errors)}`,
    );
  }

  return result.data;
}

function expectInvalid(
  input: unknown,
  expectedErrors: CreateRequestFieldErrors,
): CreateRequestFieldErrors {
  const result = validateCreateRequestInput(input);

  if (result.valid) {
    assert.fail(
      `Expected validation errors, received valid data: ${JSON.stringify(result.data)}`,
    );
  }

  assert.deepEqual(result.errors, expectedErrors);
  return result.errors;
}

test("accepts valid input and trims the title", () => {
  const data = expectValid({
    title: "   Fix checkout flow   ",
    priority: 1,
    skill: "api",
    effortPoints: 5,
  });

  assert.deepEqual(data, {
    title: "Fix checkout flow",
    priority: 1,
    skill: "api",
    effortPoints: 5,
  });
});

test("enforces title length boundaries after trimming", () => {
  const lengthMessage = "Title must be between 3 and 120 characters.";

  for (const title of ["abc", "  abc  ", "a".repeat(120)]) {
    const data = expectValid({ ...validInput(), title });
    assert.equal(data.title, title.trim());
    assert.ok(data.title.length >= 3 && data.title.length <= 120);
  }

  for (const title of [
    "",
    "   ",
    "ab",
    "  ab  ",
    "a".repeat(121),
    `  ${"a".repeat(121)}  `,
  ]) {
    expectInvalid({ ...validInput(), title }, { title: lengthMessage });
  }
});

test("rejects invalid priority, skill, and effort values", () => {
  for (const priority of [0, 4, -1]) {
    expectInvalid(
      { ...validInput(), priority },
      { priority: "Priority must be 1, 2, or 3." },
    );
  }

  for (const skill of ["design", "API", ""]) {
    expectInvalid(
      { ...validInput(), skill },
      { skill: "Skill must be one of: api, ui, data, security." },
    );
  }

  for (const effortPoints of [0, 6, -2]) {
    expectInvalid(
      { ...validInput(), effortPoints },
      { effortPoints: "Effort points must be between 1 and 5." },
    );
  }
});

test("rejects missing fields and incorrect data types", () => {
  const base: Record<string, unknown> = { ...validInput() };

  for (const [field, message] of [
    ["title", "Title is required."],
    ["priority", "Priority is required."],
    ["skill", "Skill is required."],
    ["effortPoints", "Effort points is required."],
  ] as const) {
    const input = { ...base };
    delete input[field];
    expectInvalid(input, { [field]: message });
  }

  const wrongTypes: ReadonlyArray<readonly [string, unknown, string]> = [
    ["title", 42, "Title must be a string."],
    ["title", null, "Title must be a string."],
    ["priority", "1", "Priority must be a number."],
    ["priority", [], "Priority must be a number."],
    ["skill", 7, "Skill must be a string."],
    ["skill", null, "Skill must be a string."],
    ["effortPoints", "3", "Effort points must be a number."],
    ["effortPoints", {}, "Effort points must be a number."],
  ];

  for (const [field, value, message] of wrongTypes) {
    expectInvalid({ ...base, [field]: value }, { [field]: message });
  }

  for (const input of [undefined, null, [], "not an object", 42]) {
    expectInvalid(input, { body: "Request body must be a JSON object." });
  }
});

test("rejects fractional numeric values", () => {
  expectInvalid(
    { ...validInput(), priority: 1.5 },
    { priority: "Priority must be an integer." },
  );

  expectInvalid(
    { ...validInput(), effortPoints: 2.5 },
    { effortPoints: "Effort points must be an integer." },
  );

  expectInvalid(
    { ...validInput(), priority: 2.1, effortPoints: 4.75 },
    {
      priority: "Priority must be an integer.",
      effortPoints: "Effort points must be an integer.",
    },
  );
});

test("ignores client-supplied server-controlled fields", () => {
  const data = expectValid({
    title: "  Client supplied fields  ",
    priority: 3,
    skill: "data",
    effortPoints: 2,
    id: "CLIENT-SUPPLIED-ID",
    createdAt: "1999-01-01T00:00:00.000Z",
    assignedAgentId: "A1",
    unassignedReason: "no_capacity",
    extra: "ignored",
  });

  assert.deepEqual(data, {
    title: "Client supplied fields",
    priority: 3,
    skill: "data",
    effortPoints: 2,
  });
  assert.deepEqual(Object.keys(data).sort(), [
    "effortPoints",
    "priority",
    "skill",
    "title",
  ]);
});
