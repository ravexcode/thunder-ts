import { Badge, Button, Card, CardText, CardTitle, IconButton, Watermark } from "@thunderts/ui";
import { SearchBox } from "../components/search";

const starts = [
  { href: "/docs/installation", title: "Installation", text: "Create an app and run it in a minute." },
  { href: "/docs/routing", title: "routes.ts", text: "Declare every page in one file." },
  { href: "/docs/endpoints", title: "api/endpoints.ts", text: "Declare every endpoint in one file." },
  { href: "/docs/api-client", title: "Typed API client", text: "Call the backend with checked types." },
  { href: "/docs/golden-glass", title: "Golden Glass UI", text: "The glass design system and its tokens." },
  { href: "/docs/testing", title: "Testing", text: "Jest for the server, client and UI." },
];

export default function Home() {
  return (
    <div class="flex min-h-[calc(100vh-4.5rem)] flex-col">
      <section class="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-6 pt-20 text-center">
        <Badge>⚡ Documentation</Badge>
        <h1 class="text-silver text-6xl leading-none font-bold sm:text-8xl">ThunderTS</h1>

        <Card class="w-full max-w-2xl px-8 py-9 sm:px-12">
          <h2 class="text-2xl font-medium text-white">Learn ThunderTS</h2>
          <p class="mx-auto mt-2 max-w-md text-sm text-ink-300">
            The full-stack TypeScript framework: Preact and Tailwind on the front, Fastify and Prisma on the back.
          </p>
          <div class="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row">
            <SearchBox large />
            <Button href="/docs/introduction" variant="light" class="shrink-0">
              Get started
            </Button>
          </div>
        </Card>

        <div class="flex gap-2">
          <IconButton label="Installation" href="/docs/installation">
            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />
            </svg>
          </IconButton>
          <IconButton label="API reference" href="/docs/reference">
            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="m8 7-5 5 5 5m8-10 5 5-5 5" />
            </svg>
          </IconButton>
          <IconButton label="Golden Glass UI" href="/docs/golden-glass">
            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
            </svg>
          </IconButton>
        </div>
      </section>

      <section class="mx-auto mt-20 grid w-full max-w-5xl gap-4 px-6 sm:grid-cols-2 lg:grid-cols-3">
        {starts.map((s) => (
          <a key={s.href} href={s.href} class="group">
            <Card class="h-full transition group-hover:bg-white/[0.07]">
              <CardTitle>
                <span class="transition group-hover:text-gold-200">{s.title} →</span>
              </CardTitle>
              <CardText>{s.text}</CardText>
            </Card>
          </a>
        ))}
      </section>

      <footer class="relative mt-auto pt-24">
        <Watermark text="Docs" />
        <p class="absolute inset-x-0 bottom-6 text-center text-xs text-ink-400">
          © {new Date().getFullYear()} ThunderTS • Golden Glass • MIT
        </p>
      </footer>
    </div>
  );
}
