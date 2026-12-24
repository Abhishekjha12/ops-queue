import assert from "node:assert/strict";
import { test } from "node:test";

import { assignRequests } from "../src/lib/assignment";
import type { Agent, Request } from "../src/types";
import {
  applyEngineChanges,
  makeAgent,
  makeRequest,
} from "./helpers/fixtures";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const nested of Object.values(value)) {
      deepFreeze(nested);
    }
    Object.freeze(value);
  }

  return value;
}

test("priority ordering assigns the highest priority request first", () => {
  const agents = [makeAgent({ id: "A1", capacityPoints: 3 })];
  const requests = [
    makeRequest({
      id: "R-LOW",
      priority: 3,
      createdAt: "2026-01-01T00:00:00.000Z",
      effortPoints: 2,
    }),
    makeRequest({
      id: "R-HIGH",
      priority: 1,
      createdAt: "2026-01-01T00:05:00.000Z",
      effortPoints: 3,
    }),
  ];

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 1);
  assert.deepEqual(result.unassignedIds, ["R-LOW"]);
  assert.deepEqual(result.unassignedReasons, { "R-LOW": "no_capacity" });
  assert.equal(
    result.changedRequests.find((request) => request.id === "R-HIGH")
      ?.assignedAgentId,
    "A1",
  );
  assert.equal(result.remainingCapacityByAgent.A1, 0);
});

test("equal priorities are ordered by createdAt ascending", () => {
  const agents = [makeAgent({ id: "A1", capacityPoints: 2 })];
  const requests = [
    makeRequest({
      id: "R-A-LATE",
      priority: 2,
      createdAt: "2026-01-01T00:10:00.000Z",
      effortPoints: 2,
    }),
    makeRequest({
      id: "R-Z-EARLY",
      priority: 2,
      createdAt: "2026-01-01T00:05:00.000Z",
      effortPoints: 2,
    }),
  ];

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 1);
  assert.equal(
    result.changedRequests.find((request) => request.id === "R-Z-EARLY")
      ?.assignedAgentId,
    "A1",
  );
  assert.deepEqual(result.unassignedIds, ["R-A-LATE"]);
  assert.deepEqual(result.unassignedReasons, { "R-A-LATE": "no_capacity" });
});

test("equal priority and createdAt are tie-broken by lowest request ID", () => {
  const agents = [makeAgent({ id: "A1", capacityPoints: 2 })];
  const createdAt = "2026-01-01T00:00:00.000Z";
  const requests = [
    makeRequest({
      id: "R-B",
      priority: 2,
      createdAt,
      effortPoints: 2,
    }),
    makeRequest({
      id: "R-A",
      priority: 2,
      createdAt,
      effortPoints: 2,
    }),
  ];

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 1);
  assert.equal(
    result.changedRequests.find((request) => request.id === "R-A")
      ?.assignedAgentId,
    "A1",
  );
  assert.deepEqual(result.unassignedIds, ["R-B"]);
  assert.deepEqual(result.unassignedReasons, { "R-B": "no_capacity" });
});

test("a skill mismatch produces no_matching_skill", () => {
  const agents = [makeAgent({ id: "A1", skills: ["api"], capacityPoints: 4 })];
  const requests = [
    makeRequest({
      id: "R-SKILL",
      skill: "security",
      effortPoints: 1,
    }),
  ];

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 0);
  assert.deepEqual(result.unassignedIds, ["R-SKILL"]);
  assert.deepEqual(result.unassignedReasons, {
    "R-SKILL": "no_matching_skill",
  });
  assert.deepEqual(result.remainingCapacityByAgent, { A1: 4 });
  assert.equal(result.changedRequests.length, 1);
  assert.equal(result.changedRequests[0]?.assignedAgentId, null);
  assert.equal(
    result.changedRequests[0]?.unassignedReason,
    "no_matching_skill",
  );
});

test("insufficient capacity produces no_capacity", () => {
  const agents = [makeAgent({ id: "A1", skills: ["api"], capacityPoints: 2 })];
  const requests = [
    makeRequest({
      id: "R-CAPACITY",
      skill: "api",
      effortPoints: 3,
    }),
  ];

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 0);
  assert.deepEqual(result.unassignedIds, ["R-CAPACITY"]);
  assert.deepEqual(result.unassignedReasons, {
    "R-CAPACITY": "no_capacity",
  });
  assert.deepEqual(result.remainingCapacityByAgent, { A1: 2 });
  assert.equal(result.changedRequests[0]?.assignedAgentId, null);
  assert.equal(result.changedRequests[0]?.unassignedReason, "no_capacity");
});

test("agent selection maximizes remaining capacity after assignment", () => {
  const agents = [
    makeAgent({ id: "A1", skills: ["api"], capacityPoints: 5 }),
    makeAgent({ id: "A2", skills: ["api"], capacityPoints: 3 }),
  ];
  const requests = [
    // Existing work leaves A1 with 1 point and A2 with 3 points. Both can
    // take the new 1-point request, but A2 ends with more capacity remaining.
    makeRequest({
      id: "R-EXISTING",
      priority: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      effortPoints: 4,
      assignedAgentId: "A1",
    }),
    makeRequest({
      id: "R-PENDING",
      priority: 2,
      createdAt: "2026-01-01T00:05:00.000Z",
      effortPoints: 1,
    }),
  ];

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 1);
  assert.equal(
    result.changedRequests.find((request) => request.id === "R-PENDING")
      ?.assignedAgentId,
    "A2",
  );
  assert.deepEqual(result.remainingCapacityByAgent, { A1: 1, A2: 2 });
});

test("equal agent capacities are resolved using the lowest agent ID", () => {
  const agents = [
    makeAgent({ id: "A2", skills: ["api"], capacityPoints: 4 }),
    makeAgent({ id: "A1", skills: ["api"], capacityPoints: 4 }),
  ];
  const requests = [makeRequest({ id: "R1", effortPoints: 2 })];

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 1);
  assert.equal(result.changedRequests[0]?.assignedAgentId, "A1");
  assert.deepEqual(result.remainingCapacityByAgent, { A2: 4, A1: 2 });
});

test("existing assignments consume capacity and are never modified", () => {
  const agents = [
    makeAgent({ id: "A1", skills: ["api", "ui"], capacityPoints: 4 }),
    makeAgent({ id: "A2", skills: ["api"], capacityPoints: 2 }),
  ];
  const existing = makeRequest({
    id: "R-EXISTING",
    priority: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    skill: "ui",
    effortPoints: 3,
    assignedAgentId: "A1",
  });
  const pending = makeRequest({
    id: "R-NEW",
    priority: 2,
    createdAt: "2026-01-01T00:05:00.000Z",
    skill: "api",
    effortPoints: 2,
  });
  const requests = [existing, pending];

  const result = assignRequests(agents, requests);

  // A1 has only 1 point left after existing work, so the 2-point request must
  // go to A2 even though A1 has the larger total capacity.
  assert.equal(result.assignedCount, 1);
  assert.equal(
    result.changedRequests.find((request) => request.id === "R-NEW")
      ?.assignedAgentId,
    "A2",
  );
  assert.equal(
    result.changedRequests.some((request) => request.id === "R-EXISTING"),
    false,
  );
  assert.deepEqual(result.remainingCapacityByAgent, { A1: 1, A2: 0 });

  const nextState = applyEngineChanges(requests, result);
  const existingAfter = nextState.find(
    (request) => request.id === "R-EXISTING",
  );
  assert.deepEqual(existingAfter, {
    ...existing,
    assignedAgentId: "A1",
    unassignedReason: null,
  });
});

test("a second run assigns nothing and produces identical engine state", () => {
  const agents = [makeAgent({ id: "A1", skills: ["api"], capacityPoints: 3 })];
  const requests = [
    makeRequest({
      id: "R-ASSIGN",
      priority: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      effortPoints: 2,
    }),
    makeRequest({
      id: "R-SKILL",
      priority: 2,
      createdAt: "2026-01-01T00:01:00.000Z",
      skill: "security",
      effortPoints: 1,
    }),
    makeRequest({
      id: "R-CAP",
      priority: 2,
      createdAt: "2026-01-01T00:02:00.000Z",
      effortPoints: 2,
    }),
  ];

  const first = assignRequests(agents, requests);
  assert.equal(first.assignedCount, 1);
  assert.deepEqual(first.unassignedIds, ["R-SKILL", "R-CAP"]);
  assert.deepEqual(first.unassignedReasons, {
    "R-SKILL": "no_matching_skill",
    "R-CAP": "no_capacity",
  });

  const afterFirst = applyEngineChanges(requests, first);
  const second = assignRequests(agents, afterFirst);

  assert.equal(second.assignedCount, 0);
  assert.deepEqual(second.unassignedIds, first.unassignedIds);
  assert.deepEqual(second.unassignedReasons, first.unassignedReasons);
  assert.deepEqual(second.changedRequests, []);
  assert.deepEqual(applyEngineChanges(afterFirst, second), afterFirst);
});

test("assignment does not mutate the agents or requests passed in", () => {
  const agents: Agent[] = deepFreeze([
    makeAgent({ id: "A1", skills: ["api", "ui"], capacityPoints: 4 }),
    makeAgent({ id: "A2", skills: ["api"], capacityPoints: 2 }),
  ]);
  const requests: Request[] = deepFreeze([
    makeRequest({
      id: "R-EXISTING",
      priority: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      effortPoints: 2,
      assignedAgentId: "A1",
    }),
    makeRequest({
      id: "R-ASSIGN",
      priority: 2,
      createdAt: "2026-01-01T00:01:00.000Z",
      effortPoints: 1,
    }),
    makeRequest({
      id: "R-SKILL",
      priority: 1,
      createdAt: "2026-01-01T00:02:00.000Z",
      skill: "security",
      effortPoints: 1,
    }),
    makeRequest({
      id: "R-CAP",
      priority: 3,
      createdAt: "2026-01-01T00:03:00.000Z",
      effortPoints: 5,
    }),
  ]);
  const agentsSnapshot = structuredClone(agents);
  const requestsSnapshot = structuredClone(requests);

  const result = assignRequests(agents, requests);

  assert.equal(result.assignedCount, 1);
  assert.deepEqual(agents, agentsSnapshot);
  assert.deepEqual(requests, requestsSnapshot);
});

test("previous unassigned reasons are cleared when a request becomes eligible", () => {
  // No matching skill on the first run, then an agent gains that skill.
  const skillAgents = [
    makeAgent({ id: "A1", skills: ["ui"], capacityPoints: 1 }),
  ];
  const skillRequests = [
    makeRequest({ id: "R-SKILL", skill: "api", effortPoints: 1 }),
  ];
  const skillFirst = assignRequests(skillAgents, skillRequests);
  assert.equal(skillFirst.assignedCount, 0);
  assert.equal(skillFirst.unassignedReasons["R-SKILL"], "no_matching_skill");

  const afterSkillFirst = applyEngineChanges(skillRequests, skillFirst);
  assert.equal(afterSkillFirst[0]?.unassignedReason, "no_matching_skill");

  const skillSecond = assignRequests(
    [makeAgent({ id: "A1", skills: ["ui", "api"], capacityPoints: 1 })],
    afterSkillFirst,
  );
  assert.equal(skillSecond.assignedCount, 1);
  assert.deepEqual(skillSecond.unassignedIds, []);
  assert.deepEqual(skillSecond.unassignedReasons, {});
  assert.equal(skillSecond.changedRequests.length, 1);
  assert.equal(skillSecond.changedRequests[0]?.assignedAgentId, "A1");
  assert.equal(skillSecond.changedRequests[0]?.unassignedReason, null);

  // Insufficient capacity on the first run, then capacity increases.
  const capacityRequests = [
    makeRequest({ id: "R-CAP", skill: "api", effortPoints: 2 }),
  ];
  const capacityFirst = assignRequests(
    [makeAgent({ id: "A1", skills: ["api"], capacityPoints: 1 })],
    capacityRequests,
  );
  assert.equal(capacityFirst.assignedCount, 0);
  assert.equal(capacityFirst.unassignedReasons["R-CAP"], "no_capacity");

  const afterCapacityFirst = applyEngineChanges(
    capacityRequests,
    capacityFirst,
  );
  assert.equal(afterCapacityFirst[0]?.unassignedReason, "no_capacity");

  const capacitySecond = assignRequests(
    [makeAgent({ id: "A1", skills: ["api"], capacityPoints: 2 })],
    afterCapacityFirst,
  );
  assert.equal(capacitySecond.assignedCount, 1);
  assert.deepEqual(capacitySecond.unassignedIds, []);
  assert.deepEqual(capacitySecond.unassignedReasons, {});
  assert.equal(capacitySecond.changedRequests.length, 1);
  assert.equal(capacitySecond.changedRequests[0]?.assignedAgentId, "A1");
  assert.equal(capacitySecond.changedRequests[0]?.unassignedReason, null);
});
