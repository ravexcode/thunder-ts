import { afterAll, describe, expect, it } from "@jest/globals";
import { createServer } from "@thunderts/core/server";
import { endpoints } from "../src/api/endpoints.js";
import { middleware } from "../src/api/middleware.js";

const app = await createServer({ endpoints, middleware, fastify: { logger: false } });

afterAll(() => app.close());

describe("api/endpoints.ts", () => {
  it("GET /health", async () => {
    const res = await app.inject({ url: "/api/health" });
    expect(res.json()).toEqual({ ok: true });
  });
});
