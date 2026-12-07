import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Build a fresh throwaway test database (test.db) from the migrations. */
export default function globalSetup() {
  const cwd = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    fs.rmSync(path.join(cwd, `test.db${suffix}`), { force: true });
  }
  execSync("pnpm exec prisma migrate deploy", {
    cwd,
    stdio: "ignore",
    env: { ...process.env, DATABASE_URL: "file:./test.db", PRISMA_HIDE_UPDATE_MESSAGE: "1" },
  });
}
