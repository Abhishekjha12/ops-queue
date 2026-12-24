import type { Agent, Request, UnassignedReason } from "../../types";

export interface AssignmentResult {
  assignedCount: number;
  unassignedIds: string[];
  unassignedReasons: Record<string, UnassignedReason>;
}

export interface AssignmentEngineResult extends AssignmentResult {
  changedRequests: Request[];
  remainingCapacityByAgent: Record<string, number>;
}

function compareStrings(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

function compareRequests(a: Request, b: Request): number {
  return (
    a.priority - b.priority ||
    compareStrings(a.createdAt, b.createdAt) ||
    compareStrings(a.id, b.id)
  );
}

export function assignRequests(
  agents: readonly Agent[],
  requests: readonly Request[],
): AssignmentEngineResult {
  const workingRequests = requests.map((request) => ({ ...request }));
  const originalById = new Map(
    requests.map((request) => [request.id, request]),
  );

  const remainingByAgent = new Map<string, number>();
  for (const agent of agents) {
    remainingByAgent.set(agent.id, agent.capacityPoints);
  }

  for (const request of requests) {
    if (request.assignedAgentId === null) {
      continue;
    }

    const remaining = remainingByAgent.get(request.assignedAgentId);
    if (remaining === undefined) {
      throw new Error(
        `Request "${request.id}" is assigned to unknown agent "${request.assignedAgentId}".`,
      );
    }

    remainingByAgent.set(
      request.assignedAgentId,
      remaining - request.effortPoints,
    );
  }

  const pendingRequests = workingRequests
    .filter((request) => request.assignedAgentId === null)
    .sort(compareRequests);

  const changedRequests: Request[] = [];
  const unassignedIds: string[] = [];
  const unassignedReasons: Record<string, UnassignedReason> = {};
  let assignedCount = 0;

  for (const request of pendingRequests) {
    let hasSkillMatch = false;
    let bestAgentId: string | null = null;
    let bestRemainingAfter = Number.NEGATIVE_INFINITY;

    for (const agent of agents) {
      if (!agent.skills.includes(request.skill)) {
        continue;
      }

      hasSkillMatch = true;
      const remaining = remainingByAgent.get(agent.id);
      if (remaining === undefined || remaining < request.effortPoints) {
        continue;
      }

      const remainingAfter = remaining - request.effortPoints;
      if (
        bestAgentId === null ||
        remainingAfter > bestRemainingAfter ||
        (remainingAfter === bestRemainingAfter &&
          compareStrings(agent.id, bestAgentId) < 0)
      ) {
        bestAgentId = agent.id;
        bestRemainingAfter = remainingAfter;
      }
    }

    if (bestAgentId !== null) {
      remainingByAgent.set(bestAgentId, bestRemainingAfter);
      request.assignedAgentId = bestAgentId;
      request.unassignedReason = null;
      assignedCount += 1;
      changedRequests.push({ ...request });
      continue;
    }

    const reason: UnassignedReason = hasSkillMatch
      ? "no_capacity"
      : "no_matching_skill";
    request.unassignedReason = reason;
    unassignedIds.push(request.id);
    unassignedReasons[request.id] = reason;

    const original = originalById.get(request.id);
    if (original?.unassignedReason !== reason) {
      changedRequests.push({ ...request });
    }
  }

  const remainingCapacityByAgent: Record<string, number> = {};
  for (const agent of agents) {
    remainingCapacityByAgent[agent.id] =
      remainingByAgent.get(agent.id) ?? agent.capacityPoints;
  }

  return {
    assignedCount,
    unassignedIds,
    unassignedReasons,
    changedRequests,
    remainingCapacityByAgent,
  };
}
