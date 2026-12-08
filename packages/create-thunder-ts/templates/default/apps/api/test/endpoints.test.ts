import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import { createServer } from "@thunderts/core/server";
import { endpoints } from "../src/api/endpoints.js";
import { middleware } from "../src/api/middleware.js";
import { db } from "../src/db.js";

const app = await createServer({ endpoints, middleware, fastify: { logger: false } });

beforeEach(async () => {
  await db.counter.deleteMany();
});

afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

describe("api/endpoints.ts", () => {
  it("GET /health", async () => {
    const res = await app.inject({ url: "/api/health" });
    expect(res.json()).toEqual({ ok: true });
  });

  it("counts clicks", async () => {
    expect((await app.inject({ url: "/api/clicks" })).json()).toEqual({ total: 0 });
    await app.inject({ method: "POST", url: "/api/clicks" });
    const res = await app.inject({ method: "POST", url: "/api/clicks" });
    expect(res.json()).toEqual({ total: 2 });
    expect((await app.inject({ url: "/api/clicks" })).json()).toEqual({ total: 2 });
  });
});

describe("api/middleware.ts", () => {
  it("adds a Server-Timing header", async () => {
    const res = await app.inject({ url: "/api/health" });
    expect(res.headers["server-timing"]).toMatch(/^app;dur=\d+(\.\d)?$/);
  });
});
