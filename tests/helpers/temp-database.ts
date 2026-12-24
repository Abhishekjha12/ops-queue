import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import type Database from "better-sqlite3";

interface DatabaseGlobal {
  opsQueueDatabase?: Database.Database;
}

const globalForDatabase = globalThis as typeof globalThis & DatabaseGlobal;

/**
 * Closes the cached connection without touching any files. The next getDb()
 * call will open the database at the current OPS_QUEUE_DB_PATH.
 */
export function closeTestDatabase(): void {
  const database = globalForDatabase.opsQueueDatabase;

  if (database?.open) {
    database.close();
  }

  delete globalForDatabase.opsQueueDatabase;
}

/**
 * Runs a test against a fresh SQLite database in the OS temp directory. The
 * connection is closed, the environment restored, and the database directory
 * removed even when the test throws.
 */
export async function withTempDatabase(
  run: (dbPath: string) => void | Promise<void>,
): Promise<void> {
  const previousDbPath = process.env.OPS_QUEUE_DB_PATH;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "ops-queue-test-"));
  const dbPath = path.join(directory, "ops-queue-test.db");

  closeTestDatabase();
  process.env.OPS_QUEUE_DB_PATH = dbPath;

  try {
    await run(dbPath);
  } finally {
    closeTestDatabase();

    if (previousDbPath === undefined) {
      delete process.env.OPS_QUEUE_DB_PATH;
    } else {
      process.env.OPS_QUEUE_DB_PATH = previousDbPath;
    }

    fs.rmSync(directory, { recursive: true, force: true });
  }
}
