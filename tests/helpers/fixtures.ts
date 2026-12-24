import type { Agent, Request } from "../../src/types";
import type { AssignmentEngineResult } from "../../src/lib/assignment";

export function makeAgent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: "A1",
    name: "Test Agent",
    skills: ["api"],
    capacityPoints: 4,
    ...overrides,
  };
}

export function makeRequest(overrides: Partial<Request> = {}): Request {
  return {
    id: "R1",
    title: "Test request",
    priority: 2,
    createdAt: "2026-01-01T00:00:00.000Z",
    skill: "api",
    effortPoints: 1,
    assignedAgentId: null,
    unassignedReason: null,
    ...overrides,
  };
}

/**
 * Applies the engine's changed requests to a snapshot so a follow-up run can
 * be evaluated against the resulting state.
 */
export function applyEngineChanges(
  requests: readonly Request[],
  result: AssignmentEngineResult,
): Request[] {
  const changedById = new Map(
    result.changedRequests.map((request) => [request.id, request]),
  );

  return requests.map((request) => changedById.get(request.id) ?? request);
}
