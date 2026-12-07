import { Badge, Button, Card, CardText, CardTitle } from "../components/ui";
import { useApi } from "../lib/api";

const features = [
  {
    title: "routes.ts",
    text: "Every page in one file. Lazy-loaded chunks, layouts, titles and a 404 page out of the box.",
  },
  {
    title: "api/endpoints.ts",
    text: 'Every endpoint in one file, keyed by "METHOD /path". Fastify underneath, Zod-ready validation.',
  },
  {
    title: "End-to-end types",
    text: "The frontend imports the endpoint map. Wrong params or bodies fail at compile time.",
  },
  {
    title: "Prisma",
    text: "Type-safe database access with migrations. SQLite by default, Postgres in two lines.",
  },
];

const snippet = `// apps/api/src/api/endpoints.ts
export const endpoints = defineEndpoints({
  "GET /users/:id": users.show,
  "POST /users": users.create,
});

// apps/web/src/pages/users/[id].tsx
const { data } = useApi("GET /users/:id", { params: { id } });`;

export default function Home() {
  const health = useApi("GET /health");
  const online = !health.loading && health.data?.ok === true;

  return (
    <div class="space-y-20">
      <section class="space-y-6 pt-6 text-center">
        <Badge tone={health.loading ? "neutral" : online ? "success" : "danger"}>
          <span class={`size-1.5 rounded-full ${health.loading ? "bg-ink-400" : online ? "bg-emerald-400" : "bg-red-400"}`} />
          API {health.loading ? "checking" : online ? "online" : "offline"}
        </Badge>
        <h1 class="mx-auto max-w-3xl text-5xl font-extrabold tracking-tight sm:text-6xl">
          Full-stack TypeScript, <span class="text-gold-gradient">struck by lightning.</span>
        </h1>
        <p class="mx-auto max-w-2xl text-lg text-ink-400">
          Preact and Tailwind on the front. Fastify and Prisma on the back. Routes in <code>routes.ts</code>,
          endpoints in <code>api/endpoints.ts</code>, and types flowing between them.
        </p>
        <div class="flex justify-center gap-3">
          <Button href="/users" size="lg">
            Try the demo
          </Button>
          <Button href="/ui" variant="secondary" size="lg">
            View the UI kit
          </Button>
        </div>
      </section>

      <section class="grid gap-4 sm:grid-cols-2">
        {features.map((f) => (
          <Card key={f.title}>
            <CardTitle>
              <span class="text-gold-300">{f.title}</span>
            </CardTitle>
            <CardText>{f.text}</CardText>
          </Card>
        ))}
      </section>

      <Card glow class="overflow-x-auto p-0">
        <div class="flex items-center gap-1.5 border-b border-ink-800 px-4 py-3">
          <span class="size-2.5 rounded-full bg-ink-700" />
          <span class="size-2.5 rounded-full bg-ink-700" />
          <span class="size-2.5 rounded-full bg-gold-500" />
        </div>
        <pre class="p-5 font-mono text-sm leading-relaxed text-ink-200">{snippet}</pre>
      </Card>
    </div>
  );
}
