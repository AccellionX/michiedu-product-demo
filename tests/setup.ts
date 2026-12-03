import { beforeAll } from "vitest";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const testDbPath = path.resolve(__dirname, "../prisma/test.db");

process.env.DATABASE_URL = `file:${testDbPath}`;
process.env.DEMO_MODE = "true";
process.env.REMINDER_WORKER_ID = "test-worker";

beforeAll(() => {
  // Isolated SQLite file for tests — delete + push avoids destructive migrate flags.
  for (const file of [testDbPath, `${testDbPath}-journal`, `${testDbPath}-wal`, `${testDbPath}-shm`]) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  execSync("npx prisma db push --skip-generate", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
    cwd: path.resolve(__dirname, ".."),
  });
});
