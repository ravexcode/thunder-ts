import { afterAll, describe, expect, it } from "@jest/globals";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  conflict,
  createServer,
  defineMiddleware,
  defineEndpoints,
  endpoint,
  HttpError,
  listEndpoints,
} from "../src/server/index.js";

const parseName = (input: unknown) => {
  const body = input as { name?: unknown };
  if (typeof body?.name !== "string" || !body.name) {
    throw Object.assign(new Error("invalid"), { issues: [{ path: ["name"], message: "Required" }] });
  }
  return { name: body.name };
};

const endpoints = defineEndpoints({
  "GET /hello": () => ({ hello: "world" }),
  "GET /items/:id/tags/:tag": ({ params }) => ({ id: params.id, tag: params.tag }),
  "POST /items": endpoint({ body: parseName, status: 201, handler: ({ body }) => ({ created: body.name }) }),
  "GET /search": endpoint({
    query: { parse: (q: unknown) => ({ q: String((q as { q?: string }).q ?? "") }) },
    handler: ({ query }) => ({ q: query.q }),
  }),
  "DELETE /items/:id": () => undefined,
  "GET /teapot": () => {
    throw new HttpError(418, "I'm a teapot", { brew: false });
  },
  "GET /taken": () => {
    throw conflict("Taken");
  },
  "GET /boom": () => {
    throw new Error("secret internals");
  },
});

const app = await createServer({ endpoints, fastify: { logger: false } });
afterAll(() => app.close());

describe("createServer", () => {
  it("serves JSON under /api", async () => {
    const res = await app.inject({ method: "GET", url: "/api/hello" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ hello: "world" });
  });

  it("passes path params", async () => {
    const res = await app.inject({ method: "GET", url: "/api/items/7/tags/new" });
    expect(res.json()).toEqual({ id: "7", tag: "new" });
  });

  it("validates the body and uses the endpoint status", async () => {
    const ok = await app.inject({ method: "POST", url: "/api/items", payload: { name: "box" } });
    expect(ok.statusCode).toBe(201);
    expect(ok.json()).toEqual({ created: "box" });

    const bad = await app.inject({ method: "POST", url: "/api/items", payload: {} });
    expect(bad.statusCode).toBe(400);
    expect(bad.json()).toMatchObject({ error: "Validation failed", details: [{ path: ["name"] }] });
  });

  it("accepts parsers with a parse() method", async () => {
    const res = await app.inject({ method: "GET", url: "/api/search?q=gold" });
    expect(res.json()).toEqual({ q: "gold" });
  });

  it("returns 204 when the handler returns nothing", async () => {
    const res = await app.inject({ method: "DELETE", url: "/api/items/1" });
    expect(res.statusCode).toBe(204);
    expect(res.body).toBe("");
  });

  it("maps HttpError to its status", async () => {
    const teapot = await app.inject({ method: "GET", url: "/api/teapot" });
    expect(teapot.statusCode).toBe(418);
    expect(teapot.json()).toEqual({ error: "I'm a teapot", details: { brew: false } });
    expect((await app.inject({ method: "GET", url: "/api/taken" })).statusCode).toBe(409);
  });

  it("hides internal error messages", async () => {
    const res = await app.inject({ method: "GET", url: "/api/boom" });
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: "Internal server error" });
  });

  it("returns JSON 404 for unknown API routes", async () => {
    const res = await app.inject({ method: "GET", url: "/api/missing" });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: "Route GET /api/missing not found" });
  });
});

describe("static frontend", () => {
  it("serves files and falls back to index.html for app routes", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "thunder-static-"));
    fs.writeFileSync(path.join(dir, "index.html"), "<div id=app></div>");
    fs.writeFileSync(path.join(dir, "robots.txt"), "ok");
    const web = await createServer({ endpoints: {}, staticDir: dir, fastify: { logger: false } });

    expect((await web.inject({ url: "/robots.txt" })).body).toBe("ok");
    const page = await web.inject({ url: "/users/42" });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain("id=app");
    expect((await web.inject({ url: "/api/nope" })).statusCode).toBe(404);

    await web.close();
    fs.rmSync(dir, { recursive: true });
  });

  it("serves prerendered pages and the 200.html shell for the rest", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "thunder-static-"));
    fs.writeFileSync(path.join(dir, "index.html"), "home");
    fs.writeFileSync(path.join(dir, "200.html"), "shell");
    fs.mkdirSync(path.join(dir, "docs/intro"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs/intro/index.html"), "intro");
    const web = await createServer({ endpoints: {}, staticDir: dir, fastify: { logger: false } });

    expect((await web.inject({ url: "/" })).body).toBe("home");
    expect((await web.inject({ url: "/docs/intro" })).body).toBe("intro");
    expect((await web.inject({ url: "/docs/intro?x=1" })).body).toBe("intro");
    expect((await web.inject({ url: "/users/42" })).body).toBe("shell");
    expect((await web.inject({ url: "/../../etc/passwd" })).body).toBe("shell");

    await web.close();
    fs.rmSync(dir, { recursive: true });
  });
});

describe("defineEndpoints", () => {
  it("rejects malformed keys", () => {
    expect(() => defineEndpoints({ "FETCH /x": () => 1 } as never)).toThrow(/Invalid endpoint key/);
    expect(() => defineEndpoints({ "GET x": () => 1 } as never)).toThrow(/Invalid endpoint key/);
  });

  it("lists endpoints with the prefix", () => {
    expect(listEndpoints({ "GET /": 0, "POST /users": 0 })).toEqual(["GET    /api", "POST   /api/users"]);
  });
});

describe("middleware", () => {
  it("runs around endpoints in order and can change the response", async () => {
    const calls: string[] = [];
    const app = await createServer({
      fastify: { logger: false },
      endpoints: defineEndpoints({ "GET /ping": () => (calls.push("handler"), { pong: true }) }),
      middleware: [
        defineMiddleware(async ({ reply, path }, next) => {
          calls.push(`outer ${path}`);
          const result = await next();
          reply.header("x-timed", "1");
          return result;
        }),
        defineMiddleware((_ctx, next) => (calls.push("inner"), next())),
      ],
    });
    const res = await app.inject({ url: "/api/ping?x=1" });
    expect(res.json()).toEqual({ pong: true });
    expect(res.headers["x-timed"]).toBe("1");
    expect(calls).toEqual(["outer /api/ping", "inner", "handler"]);
    await app.close();
  });

  it("can answer early or throw", async () => {
    const app = await createServer({
      fastify: { logger: false },
      endpoints: defineEndpoints({ "GET /a": () => ({ a: 1 }), "GET /b": () => ({ b: 1 }) }),
      middleware: defineMiddleware(({ path }, next) => {
        if (path === "/api/a") return { blocked: true };
        if (path === "/api/b") throw new HttpError(401, "No");
        return next();
      }),
    });
    expect((await app.inject({ url: "/api/a" })).json()).toEqual({ blocked: true });
    expect((await app.inject({ url: "/api/b" })).statusCode).toBe(401);
    await app.close();
  });
});
