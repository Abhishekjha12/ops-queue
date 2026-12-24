import type Database from "better-sqlite3";

import {
  isPriority,
  isSkill,
  type NewRequest,
  type Skill,
} from "../../types";
import seedJson from "../../../seed.json";

interface SeedAgent {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
}

interface SeedData {
  agents: SeedAgent[];
  requests: NewRequest[];
}

function loadSeedData(): SeedData {
  const raw = seedJson as {
    agents: Array<{
      id: string;
      name: string;
      skills: unknown[];
      capacityPoints: number;
    }>;
    requests: Array<{
      id: string;
      title: string;
      priority: unknown;
      createdAt: string;
      skill: unknown;
      effortPoints: number;
    }>;
  };

  const agents = raw.agents.map((agent) => ({
    id: agent.id,
    name: agent.name,
    skills: agent.skills.map((skill) => {
      if (!isSkill(skill)) {
        throw new Error(
          `Unknown skill "${String(skill)}" in seed agent "${agent.id}".`,
        );
      }
      return skill;
    }),
    capacityPoints: agent.capacityPoints,
  }));

  const requests = raw.requests.map((request) => {
    if (!isSkill(request.skill)) {
      throw new Error(
        `Unknown skill "${String(request.skill)}" in seed request "${request.id}".`,
      );
    }
    if (!isPriority(request.priority)) {
      throw new Error(
        `Invalid priority "${String(request.priority)}" in seed request "${request.id}".`,
      );
    }

    return {
      id: request.id,
      title: request.title,
      priority: request.priority,
      createdAt: request.createdAt,
      skill: request.skill,
      effortPoints: request.effortPoints,
    };
  });

  return { agents, requests };
}

export function seedDatabase(db: Database.Database): void {
  const seed = loadSeedData();

  const hasBeenSeeded = db.prepare(
    "SELECT 1 FROM app_meta WHERE key = 'seeded_at'",
  );

  const insertAgent = db.prepare(`
    INSERT INTO agents (id, name, skills, capacity_points)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);

  const insertRequest = db.prepare(`
    INSERT INTO requests (id, title, priority, created_at, skill, effort_points)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);

  const markSeeded = db.prepare(`
    INSERT INTO app_meta (key, value)
    VALUES ('seeded_at', ?)
    ON CONFLICT(key) DO NOTHING
  `);

  const runSeed = db.transaction(() => {
    if (hasBeenSeeded.get()) {
      return;
    }

    for (const agent of seed.agents) {
      insertAgent.run(
        agent.id,
        agent.name,
        JSON.stringify(agent.skills),
        agent.capacityPoints,
      );
    }

    for (const request of seed.requests) {
      insertRequest.run(
        request.id,
        request.title,
        request.priority,
        request.createdAt,
        request.skill,
        request.effortPoints,
      );
    }

    markSeeded.run(new Date().toISOString());
  });

  runSeed();
}
