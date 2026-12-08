import { Badge, Button, Card, CardText, CardTitle } from "@thunderts/ui";
import { useApi } from "../lib/api";

const features = [
  { title: "routes.ts", text: "Every page in one file. Lazy chunks, layouts, titles and a 404 page." },
  { title: "api/endpoints.ts", text: 'Every endpoint in one file, keyed by "METHOD /path". Fastify underneath.' },
  { title: "End-to-end types", text: "The frontend imports the endpoint map. Wrong params fail at compile time." },
  { title: "Prisma", text: "Type-safe database access with migrations. SQLite by default." },
];

const snippet = `export const endpoints = defineEndpoints({
  "GET /users/:id": users.show,
  "POST /users": users.create,
});

const { data } = useApi("GET /users/:id", { params: { id } });`;

export default function Home() {
  const health = useApi("GET /health");
  const online = !health.loading && health.data?.ok === true;

  return (
    <div class="space-y-24">
      <section class="flex flex-col items-center gap-7 text-center">
        <Badge>
          <span
            class={`size-1.5 rounded-full ${health.loading ? "bg-ink-400" : online ? "bg-emerald-400" : "bg-red-400"}`}
          />
          API {health.loading ? "checking" : online ? "online" : "offline"}
        </Badge>
        <h1 class="text-silver max-w-3xl text-5xl leading-[1.05] font-bold sm:text-7xl">
          Full-stack TypeScript, <span class="text-gold-gradient">lightning fast.</span>
        </h1>

        <Card class="w-full max-w-xl px-8 py-9 sm:px-12">
          <h2 class="text-2xl font-medium text-white">Build your next app</h2>
          <p class="mx-auto mt-2 max-w-sm text-sm text-ink-300">
            Preact and Tailwind on the front, Fastify and Prisma on the back, types flowing between them.
          </p>
          <div class="mt-7 flex flex-wrap justify-center gap-3">
            <Button href="/users" variant="light">
              Try the demo
            </Button>
            <Button href="/ui" variant="glass">
              View the UI kit
            </Button>
          </div>
        </Card>
      </section>

      <section class="grid gap-4 sm:grid-cols-2">
        {features.map((f) => (
          <Card key={f.title}>
            <CardTitle>
              <code class="text-gold-200">{f.title}</code>
            </CardTitle>
            <CardText>{f.text}</CardText>
          </Card>
        ))}
      </section>

      <Card glow class="overflow-x-auto p-0">
        <div class="flex items-center gap-1.5 border-b border-white/10 px-5 py-3.5">
          <span class="size-2.5 rounded-full bg-white/15" />
          <span class="size-2.5 rounded-full bg-white/15" />
          <span class="size-2.5 rounded-full bg-gold-400" />
        </div>
        <pre class="p-6 font-mono text-sm leading-relaxed text-ink-100">{snippet}</pre>
      </Card>
    </div>
  );
}
