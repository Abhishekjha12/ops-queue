# Ops Queue

## Overview

Ops Queue is a request-routing workspace for a small operations team. Incoming requests are stored in SQLite, displayed as expandable cards, and routed automatically by a deterministic server-side assignment engine based on priority, required skill, and agent capacity.

The application combines a Next.js interface for creating and tracking requests with a REST API and a persistent SQLite backend. Assignment is never performed manually or simulated in the browser: the UI shows the result of calling the backend engine.

## Features

- **Request intake**: A drop-zone button opens a modal form for title, priority, required skill, and effort points. The server controls request IDs, timestamps, and initial assignment state.
- **Incoming and Assigned collections**: Requests are shown as expandable cards grouped into Incoming (unassigned) and Assigned sections.
- **Real assignment runs**: "Run Assignment" calls `POST /api/assign`, shows a processing state, reloads the request list, and moves newly routed cards to Assigned.
- **Unassigned reasons**: Requests that cannot be routed remain visible with `no_matching_skill` or `no_capacity` and a human-readable explanation.
- **Agent capacity drawer**: Displays each agent's skills, used/remaining capacity, and active assignments derived from current requests.
- **Filters and search**: Filter by assignment status, priority, and skill, or search by request ID, title, skill, agent ID, or reason. Filters persist in `localStorage`.
- **Validation and feedback**: Shared client/server validation, inline field errors, API error messages, loading states, empty states, and dismissible toasts.
- **Motion and accessibility**: Layout transitions, staggered card entry, modal/drawer animations, focus trapping, Escape/backdrop closing, scroll locking, and reduced-motion support.

## Technology Stack

- **Framework**: Next.js 16.5.3 (App Router), React 19.3.1, React DOM 19.3.1
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4.3.3 with `@tailwindcss/turbopack`
- **Animation and icons**: Motion `^12.43.0`, `lucide-react` `^1.96.0`
- **Database**: SQLite via `better-sqlite3` 11.10.0
- **Testing**: Node.js built-in test runner (`node:test`) with `tsx` `^4.23.16`
- **Linting**: ESLint 10 with `eslint-config-next` 16.5.3
- **Next.js configuration**: `cacheComponents: true` and `partialPrefetching: true` in `next.config.ts`

## Prerequisites

- **Node.js 20.19.0** (the version used for development and verification)
- npm (bundled with Node.js 20.x)
- No external database or service is required. SQLite is embedded.
- If a prebuilt `better-sqlite3` binary is unavailable for your platform, native build tools (Python and a C/C++ toolchain) are needed for `npm install`.

## Installation and Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The database file is created and seeded automatically on first database access.

Optional database location override:

```bash
# PowerShell
$env:OPS_QUEUE_DB_PATH = "C:\path\to\ops-queue.db"
npm run dev

# macOS / Linux
OPS_QUEUE_DB_PATH=/path/to/ops-queue.db npm run dev
```

If `OPS_QUEUE_DB_PATH` is not set, the database path is `data/ops-queue.db` relative to the project directory.

## Production Build and Startup

```bash
npm run build
npm run start
```

The production server defaults to port 3000. Set `PORT` or pass `-p <port>` to `next start` if another port is needed. The SQLite database is opened on demand at runtime; the build itself does not require a database.

## Automated Tests

```bash
npm test
```

The suite uses Node's built-in test runner with `tsx` and runs **22 passing tests**:

- **Assignment engine (11)**: priority ordering; `createdAt` ordering; request ID tie-breaking; `no_matching_skill`; `no_capacity`; selection by greatest remaining capacity after assignment; lowest-agent-ID tie-break; existing assignments consuming capacity and staying unmodified; idempotent second run; input immutability; clearing a previous unassigned reason when a request becomes eligible.
- **Validation (6)**: valid input and title trimming; title length boundaries; invalid priority/skill/effort values; missing fields and incorrect types; fractional numeric values; ignored client-supplied server-controlled fields.
- **Database integration (4)**: seed data loading exactly once; untouched seed producing 6 assigned and 3 unassigned requests with expected assignments and reasons; assignments and new requests surviving close/reopen; repeated assignment runs preserving state without writes.
- **API integration (1)**: `POST /api/requests` ignores client-supplied `id`, `createdAt`, `assignedAgentId`, and `unassignedReason`, returning a server-generated UUID and timestamp.

Database and API tests use isolated temporary SQLite files under the OS temp directory via `OPS_QUEUE_DB_PATH`, then close connections and delete the temporary directories. The development database is never modified by the tests.

Additional checks:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## API Documentation

### Conventions

- All endpoints return JSON with `Cache-Control: no-store`.
- Successful responses return the resource, array, or result directly (no envelope).
- Errors use the shape:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message.",
    "fields": { "optional": "field-level errors" }
  }
}
```

- `GET` handlers call Next.js `connection()` before database access so responses are produced at request time under Cache Components.

### `GET /api/agents`

Returns the agent roster ordered by agent ID.

Example `200` response:

```json
[
  {
    "id": "A1",
    "name": "Anika",
    "skills": ["api", "ui"],
    "capacityPoints": 4
  },
  {
    "id": "A2",
    "name": "Dev",
    "skills": ["api", "data"],
    "capacityPoints": 5
  },
  {
    "id": "A3",
    "name": "Mira",
    "skills": ["ui", "data"],
    "capacityPoints": 3
  }
]
```

### `GET /api/requests`

Returns all requests ordered by `priority ASC, createdAt ASC, id ASC`.

Example `200` response excerpt (after one assignment run on the seed):

```json
[
  {
    "id": "R101",
    "title": "Production API timeout",
    "priority": 1,
    "createdAt": "2026-11-10T09:00:00Z",
    "skill": "api",
    "effortPoints": 3,
    "assignedAgentId": "A2",
    "unassignedReason": null
  },
  {
    "id": "R105",
    "title": "Security review request",
    "priority": 1,
    "createdAt": "2026-11-10T09:40:00Z",
    "skill": "security",
    "effortPoints": 1,
    "assignedAgentId": null,
    "unassignedReason": "no_matching_skill"
  }
]
```

### `POST /api/requests`

Creates a new unassigned request.

Request body fields:

| Field | Rules |
| --- | --- |
| `title` | String; trimmed; 3 to 120 characters |
| `priority` | Integer: `1` (Urgent), `2` (Elevated), `3` (Standard) |
| `skill` | One of `api`, `ui`, `data`, `security` |
| `effortPoints` | Integer from `1` to `5` |

Client-supplied `id`, `createdAt`, `assignedAgentId`, `unassignedReason`, and unknown fields are ignored. The server generates a UUID, sets `createdAt` to the current UTC ISO timestamp, and stores the request as unassigned with `unassignedReason: null`.

Example request:

```json
{
  "title": "Add API rate limiting",
  "priority": 2,
  "skill": "api",
  "effortPoints": 3
}
```

Example `201` response:

```json
{
  "id": "7e45b9bf-8690-4701-9d2d-1b68a99ea3e7",
  "title": "Add API rate limiting",
  "priority": 2,
  "createdAt": "2026-11-11T09:00:00.000Z",
  "skill": "api",
  "effortPoints": 3,
  "assignedAgentId": null,
  "unassignedReason": null
}
```

Example `400` validation error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "fields": {
      "title": "Title must be between 3 and 120 characters.",
      "effortPoints": "Effort points must be between 1 and 5."
    }
  }
}
```

Malformed JSON returns `400` with code `INVALID_JSON` and message `"Request body must be valid JSON."`.

### `POST /api/assign`

Runs the deterministic assignment engine once. No request body is required.

Example `200` response on the untouched seed:

```json
{
  "assignedCount": 6,
  "unassignedIds": ["R105", "R106", "R108"],
  "unassignedReasons": {
    "R105": "no_matching_skill",
    "R106": "no_capacity",
    "R108": "no_capacity"
  }
}
```

The response is a summary only; call `GET /api/requests` to retrieve updated `assignedAgentId` values. A second run with no newly eligible work returns `assignedCount: 0` with the same unassigned IDs and reasons.

Unexpected server errors return `500` with code `INTERNAL_SERVER_ERROR` and message `"An unexpected server error occurred."`.

## Database Schema and Seed Initialization

The default database file is `data/ops-queue.db`; it is ignored by Git. Connections use WAL journal mode, `foreign_keys = ON`, and a `busy_timeout` of 5000 ms.

### Schema

```sql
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
```

### One-Time Seed Initialization

- Seed data lives in `seed.json` and contains 3 agents and 9 requests.
- When a new database connection is created, the schema is applied and `seedDatabase` runs inside a transaction.
- `app_meta` stores a `seeded_at` marker. If the marker exists, seeding returns without changes, so restarting or reopening the database never duplicates or overwrites data.
- If the marker is absent, seed agents and requests are inserted with `ON CONFLICT(id) DO NOTHING` and the marker is written.

## Design Notes

### Architecture and Separation of Concerns

- `src/types/index.ts`: shared domain types and type guards.
- `src/lib/db/`: SQLite connection management, schema, seed loading, and repository queries.
- `src/lib/assignment/engine.ts`: pure assignment logic over in-memory agents and requests.
- `src/lib/assignment/service.ts`: transactional orchestration that reads the database, calls the engine, and persists changed requests.
- `src/lib/validation/request.ts`: shared request validation used by both form and API.
- `src/app/api/`: thin route handlers for HTTP parsing, validation responses, and status codes.
- `src/lib/api/responses.ts`: consistent JSON error and success responses with `no-store`.
- `src/lib/client/` and `src/components/workspace/`: browser API client, persisted filters, display helpers, and interactive UI components.

The assignment engine has no database or UI dependencies, so it can be tested directly with deterministic fixtures. Persistence is isolated in the service and repository layers.

### Deterministic Assignment Algorithm

1. Clone the request list and index the original requests by ID.
2. Initialize each agent's remaining capacity to `capacityPoints`.
3. For every existing assigned request, subtract its effort from the assigned agent's remaining capacity. Existing assignments are never reassigned or otherwise modified.
4. Filter to unassigned requests and sort them by priority, `createdAt`, and ID.
5. For each pending request, inspect all agents:
   - An agent is skill-eligible when `agent.skills` includes the request's skill.
   - An eligible agent can take the request when its remaining capacity is at least the request's `effortPoints`.
   - Among feasible agents, choose the one with the greatest remaining capacity **after** subtracting the request's effort. Ties go to the lexicographically lowest agent ID.
6. If an agent is chosen, assign the request, clear `unassignedReason`, deduct the effort from that agent's remaining capacity, and count it as newly assigned.
7. If no agent is chosen, record `no_capacity` when at least one agent has the required skill (but none can fit the effort), otherwise `no_matching_skill`.

The engine returns newly assigned counts, all currently unassigned IDs/reasons, changed requests, and remaining capacity per agent. The public `runAssignment` result exposes only `assignedCount`, `unassignedIds`, and `unassignedReasons`.

### Priority Ordering and Tie-Breaking

Pending requests are processed in ascending order of:

1. `priority` (`1` is processed before `2`, then `3`)
2. `createdAt` (ascending, lexicographic comparison of stored ISO-8601 strings)
3. `id` (ascending lexicographic comparison)

Agent ties for equal remaining capacity after assignment are resolved by ascending agent ID.

### Capacity Calculation

- Capacity is measured in integer "effort points".
- Existing assigned requests consume capacity before any pending request is considered.
- Unassigned requests do not consume capacity.
- Each successful assignment immediately reduces the chosen agent's remaining capacity for the rest of the run.
- The engine expects existing assignments to reference known agents; an unknown assigned agent ID raises an error and rolls back the run.

### Idempotency

- Requests that already have an `assignedAgentId` are skipped as pending work and are never modified.
- Unassigned requests keep their existing reason unless the engine computes a different reason; only changes are persisted.
- Running assignment again with unchanged inputs produces `assignedCount: 0`, identical state, and no row-changing SQL statements because `changedRequests` is empty.
- When an unassigned request becomes eligible (for example, after a future agent or capacity change), a successful assignment sets `assignedAgentId` and clears `unassignedReason` to `NULL`.

### SQLite Transactions and Concurrency Protection

- `runAssignment` executes inside a `better-sqlite3` transaction started with `.immediate()`, which issues `BEGIN IMMEDIATE` and takes SQLite's write lock before reading state.
- This serializes concurrent assignment runs in the same database so two runs cannot read the same capacity and over-allocate it.
- WAL mode allows readers during normal operation, and a 5000 ms busy timeout waits for a competing writer.
- Assignment updates include `WHERE assigned_agent_id IS NULL`; if an update fails because a request was already assigned, the service throws and the transaction rolls back.
- Reason updates only apply while `assigned_agent_id IS NULL` and only when the reason actually changes.

### Time and Space Complexity

Let `A` be the number of agents, `R` the number of requests, and `P <= R` the number of pending requests.

- Time: `O(R)` to account for existing assignments, `O(P log P)` to sort pending requests, and `O(A * P)` to scan agents for each pending request. Total: `O(R log R + A * R)`.
- Space: `O(A + R)` for request clones, lookup maps, remaining-capacity state, and result arrays.
- The repository query also sorts requests by `(priority, created_at, id)` in SQLite.

### Assumptions and Tradeoffs

- SQLite with `better-sqlite3` is synchronous and intended for a single-process local/small-team deployment. It is not a distributed or serverless multi-writer design.
- Agent roster and capacities come from the seed data; there is no agent management UI or API yet. Changing them currently requires editing the seed/database and resetting or updating rows manually.
- Timestamps are stored as ISO-8601 UTC strings and compared lexicographically. API-created timestamps use `Date.prototype.toISOString()`.
- Assignment is intentionally deterministic and greedy in priority order; it does not search for a globally optimal allocation across all requests.
- The API has no authentication or multi-user authorization and exposes full request/agent data to anyone who can reach the server.
- Filtering and search are performed client-side over the loaded request list; the client also sorts for display, and there is no pagination. This is appropriate for the small queue size but would need server-side querying at larger scale.

## Expected Assignment Results for the Original Nine Seeded Requests

After a fresh seed, calling `POST /api/assign` once produces **6 assigned requests and 3 unassigned requests**:

| Request | Priority | Skill | Effort | Result |
| --- | --- | --- | --- | --- |
| R101 | 1 | api | 3 | Assigned to A2 |
| R102 | 2 | ui | 2 | Assigned to A1 |
| R103 | 1 | data | 2 | Assigned to A3 |
| R104 | 3 | api | 1 | Assigned to A2 |
| R105 | 1 | security | 1 | Unassigned: `no_matching_skill` |
| R106 | 2 | api | 3 | Unassigned: `no_capacity` |
| R107 | 2 | ui | 2 | Assigned to A1 |
| R108 | 2 | data | 3 | Unassigned: `no_capacity` |
| R109 | 3 | data | 1 | Assigned to A2 |

Remaining capacity after that run: A1 `0 / 4`, A2 `0 / 5`, A3 `1 / 3`.

## Resetting the Local Database Safely

Resetting is destructive: it deletes all created requests, assignments, and unassigned reasons, and restores the original seed.

1. Stop any running dev or production server process so SQLite file handles are released.
2. If `OPS_QUEUE_DB_PATH` is set, delete that database file and any `-wal`/`-shm` sidecar files instead of the default path below.
3. Otherwise delete `data/ops-queue.db`, `data/ops-queue.db-wal`, `data/ops-queue.db-shm`, or the entire `data/` directory.

```powershell
# PowerShell (default path)
Remove-Item -Recurse -Force .\data
```

```bash
# macOS / Linux (default path)
rm -rf ./data
```

4. Restart the app. On first database access, the schema is recreated and `seed.json` initializes the original 3 agents and 9 requests.

## Possible Improvement With Additional Time

Add validated agent-management endpoints and UI for creating/editing agents, skills, and capacity. Today, blocked requests can only become newly eligible through external database/seed changes; an in-app roster editor would make that workflow usable end-to-end while exercising the engine's reason-clearing behavior.

## Incomplete Requirements

No known requirements from the defined scope are incomplete. Authentication/authorization, agent-management UI/API, pagination, and deployment/CI setup were not part of the requested scope and are not implemented.

## AI Assistance Disclosure

This is a personal practice project. It was developed with AI assistance using OpenCode and ChatGPT.

## Time Spent

_Time spent: [developer to supply actual duration]_
