import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import { createServer } from "@thunderts/core/server";
import { endpoints } from "../src/api/endpoints.js";
import { db } from "../src/db.js";

const app = await createServer({ endpoints, fastify: { logger: false } });

beforeEach(async () => {
  await db.post.deleteMany();
  await db.user.deleteMany();
});

afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

describe("api/endpoints.ts", () => {
  it("GET /health", async () => {
    const res = await app.inject({ url: "/api/health" });
    expect(res.json()).toMatchObject({ ok: true });
  });

  it("creates, lists, shows, updates and deletes a user", async () => {
    const created = await app.inject({
      method: "POST",
      url: "/api/users",
      payload: { name: "Ada", email: "ada@example.com" },
    });
    expect(created.statusCode).toBe(201);
    const { id } = created.json<{ id: number }>();

    const list = await app.inject({ url: "/api/users" });
    expect(list.json()).toEqual([expect.objectContaining({ id, name: "Ada", _count: { posts: 0 } })]);

    const shown = await app.inject({ url: `/api/users/${id}` });
    expect(shown.json()).toMatchObject({ id, email: "ada@example.com", posts: [] });

    const updated = await app.inject({ method: "PATCH", url: `/api/users/${id}`, payload: { name: "Ada L." } });
    expect(updated.json()).toMatchObject({ name: "Ada L." });

    expect((await app.inject({ method: "DELETE", url: `/api/users/${id}` })).statusCode).toBe(204);
    expect((await app.inject({ url: `/api/users/${id}` })).statusCode).toBe(404);
  });

  it("filters the list with ?q", async () => {
    await db.user.createMany({
      data: [
        { name: "Grace", email: "grace@example.com" },
        { name: "Linus", email: "linus@example.com" },
      ],
    });
    const res = await app.inject({ url: "/api/users?q=Gra" });
    expect(res.json<{ name: string }[]>().map((u) => u.name)).toEqual(["Grace"]);
  });

  it("rejects invalid bodies with 400", async () => {
    const res = await app.inject({ method: "POST", url: "/api/users", payload: { name: "", email: "nope" } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: "Validation failed" });
  });

  it("rejects duplicate emails with 409", async () => {
    const payload = { name: "Ada", email: "ada@example.com" };
    await app.inject({ method: "POST", url: "/api/users", payload });
    const res = await app.inject({ method: "POST", url: "/api/users", payload });
    expect(res.statusCode).toBe(409);
  });
});
