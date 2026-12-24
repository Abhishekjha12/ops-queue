import {
  isPriority,
  isSkill,
  isUnassignedReason,
  type Agent,
  type NewRequest,
  type Request,
  type UnassignedReason,
} from "../../types";
import { getDb } from "./connection";

interface AgentRow {
  id: string;
  name: string;
  skills: string;
  capacity_points: number;
}

interface RequestRow {
  id: string;
  title: string;
  priority: number;
  created_at: string;
  skill: string;
  effort_points: number;
  assigned_agent_id: string | null;
  unassigned_reason: string | null;
}

const REQUEST_COLUMNS = `
  id,
  title,
  priority,
  created_at,
  skill,
  effort_points,
  assigned_agent_id,
  unassigned_reason
`;

function mapAgent(row: AgentRow): Agent {
  const skills: unknown = JSON.parse(row.skills);

  if (!Array.isArray(skills) || !skills.every(isSkill)) {
    throw new Error(`Agent "${row.id}" has invalid skills in the database.`);
  }

  return {
    id: row.id,
    name: row.name,
    skills,
    capacityPoints: row.capacity_points,
  };
}

function mapRequest(row: RequestRow): Request {
  if (!isPriority(row.priority)) {
    throw new Error(`Request "${row.id}" has an invalid priority.`);
  }
  if (!isSkill(row.skill)) {
    throw new Error(`Request "${row.id}" has an invalid skill.`);
  }
  if (
    row.unassigned_reason !== null &&
    !isUnassignedReason(row.unassigned_reason)
  ) {
    throw new Error(`Request "${row.id}" has an invalid unassigned reason.`);
  }

  return {
    id: row.id,
    title: row.title,
    priority: row.priority,
    createdAt: row.created_at,
    skill: row.skill,
    effortPoints: row.effort_points,
    assignedAgentId: row.assigned_agent_id,
    unassignedReason: row.unassigned_reason,
  };
}

export function getAgents(): Agent[] {
  const rows = getDb()
    .prepare(
      "SELECT id, name, skills, capacity_points FROM agents ORDER BY id ASC",
    )
    .all() as AgentRow[];

  return rows.map(mapAgent);
}

export function getRequests(): Request[] {
  const rows = getDb()
    .prepare(
      `SELECT ${REQUEST_COLUMNS}
       FROM requests
       ORDER BY priority ASC, created_at ASC, id ASC`,
    )
    .all() as RequestRow[];

  return rows.map(mapRequest);
}

export function insertRequest(input: NewRequest): Request {
  const db = getDb();

  db.prepare(
    `INSERT INTO requests (id, title, priority, created_at, skill, effort_points)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    input.id,
    input.title,
    input.priority,
    input.createdAt,
    input.skill,
    input.effortPoints,
  );

  const row = db
    .prepare(`SELECT ${REQUEST_COLUMNS} FROM requests WHERE id = ?`)
    .get(input.id) as RequestRow;

  return mapRequest(row);
}

export function updateRequestAssignment(
  requestId: string,
  agentId: string,
): boolean {
  const result = getDb()
    .prepare(
      `UPDATE requests
       SET assigned_agent_id = ?, unassigned_reason = NULL
       WHERE id = ? AND assigned_agent_id IS NULL`,
    )
    .run(agentId, requestId);

  return result.changes > 0;
}

export function updateRequestUnassignedReason(
  requestId: string,
  reason: UnassignedReason,
): boolean {
  const result = getDb()
    .prepare(
      `UPDATE requests
       SET unassigned_reason = ?
       WHERE id = ?
         AND assigned_agent_id IS NULL
         AND unassigned_reason IS NOT ?`,
    )
    .run(reason, requestId, reason);

  return result.changes > 0;
}
