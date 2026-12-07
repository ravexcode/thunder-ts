import { describe, expect, it } from "@jest/globals";
import { ApiError, createApi } from "../src/client/api.js";
import { defineEndpoints, endpoint } from "../src/server/index.js";

const _endpoints = defineEndpoints({
  "GET /users/:id": ({ params }) => ({ id: params.id, createdAt: new Date() }),
  "POST /users": endpoint({ body: (b: unknown) => b as { name: string }, handler: ({ body }) => body }),
  "GET /search": () => [],
});
type Endpoints = typeof _endpoints;

function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = (url: string, init?: RequestInit) => {
    calls.push({ url, init: init ?? {} });
    return Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
  };
  return { fn: fn as unknown as typeof fetch, calls };
}

describe("createApi", () => {
  it("fills path params and parses JSON", async () => {
    const f = fakeFetch(200, { id: "a b", createdAt: "2026-01-01T00:00:00.000Z" });
    const { api } = createApi<Endpoints>({ fetch: f.fn });
    const user = await api("GET /users/:id", { params: { id: "a b" } });
    expect(f.calls[0].url).toBe("/api/users/a%20b");
    expect(f.calls[0].init.method).toBe("GET");
    expect(user.createdAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("sends JSON bodies", async () => {
    const f = fakeFetch(201, { name: "Ada" });
    const { api } = createApi<Endpoints>({ fetch: f.fn, baseUrl: "https://x.dev/api/" });
    await api("POST /users", { body: { name: "Ada" } });
    expect(f.calls[0].url).toBe("https://x.dev/api/users");
    expect(f.calls[0].init.body).toBe('{"name":"Ada"}');
    expect((f.calls[0].init.headers as Record<string, string>)["content-type"]).toBe("application/json");
  });

  it("serializes query strings and skips undefined", async () => {
    const f = fakeFetch(200, []);
    const { api } = createApi<Endpoints>({ fetch: f.fn });
    await api("GET /search", { query: { q: "gold", page: 2, skip: undefined } });
    expect(f.calls[0].url).toBe("/api/search?q=gold&page=2");
  });

  it("throws ApiError with the server message", async () => {
    const f = fakeFetch(404, { error: "User 9 not found" });
    const { api } = createApi<Endpoints>({ fetch: f.fn });
    const err = await api("GET /users/:id", { params: { id: "9" } }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, message: "User 9 not found" });
  });
});
