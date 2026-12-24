import assert from "node:assert/strict";
import { test } from "node:test";

import { runAssignment } from "../src/lib/assignment";
import {
  getAgents,
  getDb,
  getRequests,
  insertRequest,
} from "../src/lib/db";
import { seedDatabase } from "../src/lib/db/seed";
import {
  closeTestDatabase,
  withTempDatabase,
} from "./helpers/temp-database";

test("seed data loads exactly once", async () => {
  await withTempDatabase(() => {
    assert.equal(getAgents().length, 3);
    assert.equal(getRequests().length, 9);

    // Seeding again on an already-seeded database must be a no-op.
    seedDatabase(getDb());
    assert.equal(getAgents().length, 3);
    assert.equal(getRequests().length, 9);

    const markers = getDb()
      .prepare("SELECT COUNT(*) AS count FROM app_meta WHERE key = 'seeded_at'")
      .get() as { count: number };
    assert.equal(markers.count, 1);

    // Reopening the same file must not duplicate the seed rows.
    closeTestDatabase();
    assert.equal(getAgents().length, 3);
    assert.equal(getRequests().length, 9);
  });
});

test("untouched seed produces six assigned and three unassigned requests", async () => {
  await withTempDatabase(() => {
    const result = runAssignment();

    assert.deepEqual(result, {
      assignedCount: 6,
      unassignedIds: ["R105", "R106", "R108"],
      unassignedReasons: {
        R105: "no_matching_skill",
        R106: "no_capacity",
        R108: "no_capacity",
      },
    });

    const requests = getRequests();
    const assignedRequests = requests.filter(
      (request) => request.assignedAgentId !== null,
    );
    const unassignedRequests = requests.filter(
      (request) => request.assignedAgentId === null,
    );

    assert.equal(assignedRequests.length, 6);
    assert.equal(unassignedRequests.length, 3);

    const byId = new Map(requests.map((request) => [request.id, request]));
    const expectedAssignments: Record<string, string> = {
      R101: "A2",
      R102: "A1",
      R103: "A3",
      R104: "A2",
      R107: "A1",
      R109: "A2",
    };

    for (const [id, agentId] of Object.entries(expectedAssignments)) {
      const request = byId.get(id);
      assert.ok(request, `expected ${id} to exist`);
      assert.equal(request.assignedAgentId, agentId, `${id} assignment`);
      assert.equal(request.unassignedReason, null, `${id} reason cleared`);
    }

    for (const id of ["R105", "R106", "R108"]) {
      const request = byId.get(id);
      assert.ok(request, `expected ${id} to exist`);
      assert.equal(request.assignedAgentId, null, `${id} stays unassigned`);
    }

    assert.equal(byId.get("R105")?.unassignedReason, "no_matching_skill");
    assert.equal(byId.get("R106")?.unassignedReason, "no_capacity");
    assert.equal(byId.get("R108")?.unassignedReason, "no_capacity");
  });
});

test("assignments and new requests survive closing and reopening the database", async () => {
  await withTempDatabase(() => {
    runAssignment();

    const created = insertRequest({
      id: "R-NEW-UI",
      title: "Post-reopen UI polish",
      priority: 2,
      createdAt: "2026-11-11T09:00:00.000Z",
      skill: "ui",
      effortPoints: 1,
    });

    const beforeClose = getRequests();
    assert.equal(beforeClose.length, 10);
    assert.deepEqual(
      beforeClose.find((request) => request.id === created.id),
      created,
    );

    closeTestDatabase();

    const afterReopen = getRequests();
    assert.equal(afterReopen.length, 10);
    assert.deepEqual(afterReopen, beforeClose);
    assert.deepEqual(
      afterReopen.find((request) => request.id === "R101"),
      beforeClose.find((request) => request.id === "R101"),
    );
    assert.equal(
      afterReopen.filter((request) => request.assignedAgentId !== null).length,
      6,
    );
    assert.equal(
      afterReopen.find((request) => request.id === "R105")?.unassignedReason,
      "no_matching_skill",
    );
    assert.equal(
      afterReopen.find((request) => request.id === "R106")?.unassignedReason,
      "no_capacity",
    );
    assert.equal(
      afterReopen.find((request) => request.id === "R108")?.unassignedReason,
      "no_capacity",
    );

    // The new request persisted as pending, and A3 still had 1 point left
    // from before the restart, so it routes to A3 on this later run.
    const secondRun = runAssignment();
    assert.equal(secondRun.assignedCount, 1);
    assert.ok(!secondRun.unassignedIds.includes(created.id));
    assert.deepEqual(secondRun.unassignedIds, ["R105", "R106", "R108"]);

    closeTestDatabase();

    const afterSecondReopen = getRequests();
    assert.equal(afterSecondReopen.length, 10);
    const routedNewRequest = afterSecondReopen.find(
      (request) => request.id === created.id,
    );
    assert.ok(routedNewRequest);
    assert.equal(routedNewRequest.assignedAgentId, "A3");
    assert.equal(routedNewRequest.unassignedReason, null);

    const unchangedSeedRequests = afterSecondReopen.filter(
      (request) => request.id !== created.id,
    );
    assert.deepEqual(
      unchangedSeedRequests,
      beforeClose.filter((request) => request.id !== created.id),
    );
  });
});

test("repeated assignment runs preserve state without writes", async () => {
  await withTempDatabase(() => {
    const first = runAssignment();
    const stateAfterFirst = getRequests();
    const changesAfterFirst = getDb()
      .prepare("SELECT total_changes() AS count")
      .get() as { count: number };

    const second = runAssignment();
    const stateAfterSecond = getRequests();
    const changesAfterSecond = getDb()
      .prepare("SELECT total_changes() AS count")
      .get() as { count: number };

    assert.deepEqual(second, {
      assignedCount: 0,
      unassignedIds: first.unassignedIds,
      unassignedReasons: first.unassignedReasons,
    });
    assert.deepEqual(stateAfterSecond, stateAfterFirst);
    assert.equal(
      changesAfterSecond.count - changesAfterFirst.count,
      0,
      "second run must not execute row-changing SQL statements",
    );
  });
});
