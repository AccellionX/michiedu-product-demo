#!/usr/bin/env node
/**
 * Ensures a seeded SQLite database exists for builds / Vercel demos
 * when DATABASE_URL is unset or points at the local demo file.
 *
 * Note: Prisma resolves relative `file:` URLs against the prisma/ directory.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const demoDb = path.join(root, "prisma", "demo.db");

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:./demo.db";
}

const url = process.env.DATABASE_URL;

if (!url.startsWith("file:")) {
  console.log("DATABASE_URL is not SQLite — skipping demo DB prepare.");
  process.exit(0);
}

const rawPath = url.replace(/^file:/, "");
const absolute = path.isAbsolute(rawPath)
  ? rawPath
  : path.resolve(root, "prisma", rawPath.replace(/^\.\//, ""));

console.log(`Preparing demo database at ${absolute}`);
process.env.DATABASE_URL = url.startsWith("file:/") && !url.startsWith("file://")
  ? url
  : path.isAbsolute(rawPath)
    ? `file:${absolute}`
    : "file:./demo.db";

if (fs.existsSync(absolute) && fs.statSync(absolute).size > 0) {
  console.log("Demo database already present.");
  process.exit(0);
}

fs.mkdirSync(path.dirname(absolute), { recursive: true });

execSync("npx prisma db push --skip-generate", {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});

execSync("npx tsx prisma/seed.ts", {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});

console.log("Demo database prepared.");
