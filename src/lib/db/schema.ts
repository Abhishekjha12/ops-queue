export const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    skills TEXT NOT NULL CHECK (json_valid(skills) AND json_type(skills) = 'array'),
    capacity_points INTEGER NOT NULL CHECK (capacity_points > 0)
  );

  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    priority INTEGER NOT NULL CHECK (priority IN (1, 2, 3)),
    created_at TEXT NOT NULL CHECK (length(created_at) > 0),
    skill TEXT NOT NULL CHECK (skill IN ('api', 'ui', 'data', 'security')),
    effort_points INTEGER NOT NULL CHECK (effort_points > 0),
    assigned_agent_id TEXT REFERENCES agents(id) ON UPDATE CASCADE ON DELETE SET NULL,
    unassigned_reason TEXT CHECK (
      unassigned_reason IS NULL
      OR unassigned_reason IN ('no_matching_skill', 'no_capacity')
    ),
    CHECK (assigned_agent_id IS NULL OR unassigned_reason IS NULL)
  );

  CREATE INDEX IF NOT EXISTS idx_requests_assigned_agent_id
    ON requests (assigned_agent_id);
`;
