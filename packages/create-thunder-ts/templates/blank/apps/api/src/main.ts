import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer, listEndpoints, startServer } from "@thunderts/core/server";
import { endpoints } from "./api/endpoints.js";
import { middleware } from "./api/middleware.js";
import { db } from "./db.js";

const here = path.dirname(fileURLToPath(import.meta.url));

const app = await createServer({
  endpoints,
  middleware,
  prefix: "/api",
  // In production the API also serves the built frontend.
  staticDir: path.resolve(here, "../../web/dist"),
  fastify: { logger: { level: process.env.LOG_LEVEL ?? "info" } },
});

app.addHook("onClose", () => db.$disconnect());

console.log(`\n  ⚡ ThunderTS API\n${listEndpoints(endpoints).map((l) => `  ${l}`).join("\n")}\n`);
await startServer(app);
