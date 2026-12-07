import path from "node:path";
import { fileURLToPath } from "node:url";

// Runs in every test worker before the test file. Workers may start in the repo
// root, so use an absolute path to the throwaway test database.
const apiDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.env.DATABASE_URL = `file:${path.join(apiDir, "test.db")}`;
