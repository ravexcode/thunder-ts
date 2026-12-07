import { useApi } from "../lib/api";

export default function Home() {
  const health = useApi("GET /health");

  return (
    <section class="space-y-6">
      <h1 class="text-4xl font-bold tracking-tight">
        Full-stack TypeScript, <span class="text-thunder-400">fast</span>.
      </h1>
      <p class="max-w-2xl text-zinc-400">
        Preact + Tailwind on the front, Fastify + Prisma on the back. Routes live in{" "}
        <code class="text-thunder-400">routes.ts</code>, endpoints in{" "}
        <code class="text-thunder-400">api/endpoints.ts</code>, and the types flow between them.
      </p>
      <div class="inline-flex items-center gap-2 rounded-full border border-zinc-800 px-4 py-2 text-sm">
        <span
          class={`size-2 rounded-full ${
            health.loading ? "bg-zinc-500" : health.data?.ok ? "bg-emerald-400" : "bg-red-500"
          }`}
        />
        API {health.loading ? "checking…" : health.data?.ok ? "online" : "offline"}
      </div>
    </section>
  );
}
