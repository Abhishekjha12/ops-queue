import {
  getAgents,
  getDb,
  getRequests,
  updateRequestAssignment,
  updateRequestUnassignedReason,
} from "../db";
import { assignRequests, type AssignmentResult } from "./engine";

export function runAssignment(): AssignmentResult {
  const execute = getDb().transaction((): AssignmentResult => {
    const agents = getAgents();
    const requests = getRequests();
    const result = assignRequests(agents, requests);

    for (const request of result.changedRequests) {
      if (request.assignedAgentId !== null) {
        const updated = updateRequestAssignment(
          request.id,
          request.assignedAgentId,
        );
        if (!updated) {
          throw new Error(
            `Request "${request.id}" was already assigned during the run.`,
          );
        }
      } else if (request.unassignedReason !== null) {
        updateRequestUnassignedReason(request.id, request.unassignedReason);
      }
    }

    return {
      assignedCount: result.assignedCount,
      unassignedIds: result.unassignedIds,
      unassignedReasons: result.unassignedReasons,
    };
  });

  // Immediate transactions take the write lock before reading state, so
  // concurrent runs are serialized and cannot over-allocate capacity.
  return execute.immediate();
}
