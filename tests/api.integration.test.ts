import assert from "node:assert/strict";
import { test } from "node:test";

import { POST } from "../src/app/api/requests/route";
import { getRequests } from "../src/lib/db";
import { withTempDatabase } from "./helpers/temp-database";

test("request creation endpoint ignores client-supplied server-controlled fields", async () => {
  await withTempDatabase(async () => {
    const spoofedCreatedAt = "1999-01-01T00:00:00.000Z";
    const response = await POST(
      new Request("http://localhost/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "  Spoofed request  ",
          priority: 1,
          skill: "api",
          effortPoints: 2,
          id: "CLIENT-SUPPLIED-ID",
          createdAt: spoofedCreatedAt,
          assignedAgentId: "A1",
          unassignedReason: "no_capacity",
        }),
      }),
    );

    assert.equal(response.status, 201);
    assert.equal(response.headers.get("Cache-Control"), "no-store");

    const created = (await response.json()) as Record<string, unknown>;

    assert.equal(typeof created.id, "string");
    assert.notEqual(created.id, "CLIENT-SUPPLIED-ID");
    assert.match(
      created.id as string,
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    assert.equal(created.title, "Spoofed request");
    assert.equal(created.priority, 1);
    assert.equal(created.skill, "api");
    assert.equal(created.effortPoints, 2);
    assert.equal(typeof created.createdAt, "string");
    assert.notEqual(created.createdAt, spoofedCreatedAt);
    assert.ok(!Number.isNaN(Date.parse(created.createdAt as string)));
    assert.equal(created.assignedAgentId, null);
    assert.equal(created.unassignedReason, null);

    const stored = getRequests().find((request) => request.id === created.id);
    assert.ok(stored, "created request should be persisted");
    assert.deepEqual(stored, created);
  });
});
