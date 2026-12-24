import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";

import { SCHEMA_SQL } from "./schema";
import { seedDatabase } from "./seed";

const globalForDatabase = globalThis as unknown as {
  opsQueueDatabase?: Database.Database;
};

export function getDatabasePath(): string {
  const configuredPath = process.env.OPS_QUEUE_DB_PATH?.trim();

  if (configuredPath) {
    return path.resolve(configuredPath);
  }

  return path.join(process.cwd(), "data", "ops-queue.db");
}

function createDatabase(): Database.Database {
  const databasePath = getDatabasePath();
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });

  const db = new Database(databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(SCHEMA_SQL);
  seedDatabase(db);

  return db;
}

export function getDb(): Database.Database {
  if (!globalForDatabase.opsQueueDatabase) {
    globalForDatabase.opsQueueDatabase = createDatabase();
  }

  return globalForDatabase.opsQueueDatabase;
}
