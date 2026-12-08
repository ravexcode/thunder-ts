import type { ComponentChildren } from "preact";
import { Alert, Badge, Button, Card, CardText, CardTitle, IconButton, Input, Spinner } from "@thunderts/ui";

const gold = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"] as const;
const ink = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "850", "900", "950"] as const;

function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <Card class="space-y-5">
      <h2 class="text-xs font-semibold tracking-[0.2em] text-gold-300 uppercase">{title}</h2>
      {children}
    </Card>
  );
}

function Swatches({ name, steps }: { name: string; steps: readonly string[] }) {
  return (
    <div class="grid grid-cols-6 gap-2 sm:grid-cols-12">
      {steps.map((step) => (
        <div key={step} class="space-y-1">
          <div class="h-11 rounded-xl ring-1 ring-white/10" style={{ background: `var(--color-${name}-${step})` }} />
          <p class="font-mono text-[10px] text-ink-400">{step}</p>
        </div>
      ))}
    </div>
  );
}

export default function UiKit() {
  return (
    <div class="space-y-8">
      <header class="space-y-3 pb-6 text-center">
        <Badge tone="gold">Template</Badge>
        <h1 class="text-silver text-5xl font-bold sm:text-6xl">
          <span class="text-gold-gradient">Golden Glass</span> UI kit
        </h1>
        <p class="mx-auto max-w-xl text-ink-300">
          Frosted glass over a black canvas lit by gold. Tokens and components live in <code>packages/ui</code>.
        </p>
      </header>

      <Section title="Colors">
        <p class="text-sm text-ink-300">gold</p>
        <Swatches name="gold" steps={gold} />
        <p class="text-sm text-ink-300">ink</p>
        <Swatches name="ink" steps={ink} />
      </Section>

      <Section title="Buttons">
        <div class="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="light">Light</Button>
          <Button variant="glass">Glass</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <IconButton label="GitHub" href="https://github.com">
            <svg viewBox="0 0 24 24" class="size-4" fill="currentColor">
              <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.29-1.69-1.29-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
            </svg>
          </IconButton>
          <IconButton label="Star">★</IconButton>
        </div>
      </Section>

      <Section title="Badges">
        <div class="flex flex-wrap gap-2">
          <Badge>Glass</Badge>
          <Badge tone="gold">Gold</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="danger">Danger</Badge>
        </div>
      </Section>

      <Section title="Forms">
        <div class="grid gap-4 sm:grid-cols-2">
          <Input label="Name" placeholder="Ada Lovelace" />
          <Input label="Email" type="email" placeholder="ada@example.com" />
        </div>
        <div class="flex max-w-md gap-2">
          <Input placeholder="Enter email" aria-label="Email" />
          <Button variant="light">Subscribe</Button>
        </div>
      </Section>

      <Section title="Feedback">
        <div class="space-y-3">
          <Alert title="Heads up">Gold alerts carry information.</Alert>
          <Alert tone="danger" title="Something failed">
            Danger alerts announce themselves to screen readers.
          </Alert>
          <Spinner />
        </div>
      </Section>

      <div class="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle>Glass card</CardTitle>
          <CardText>Frosted panel with a top highlight and a deep shadow.</CardText>
        </Card>
        <Card glow>
          <CardTitle>Glow card</CardTitle>
          <CardText>Gold edge and glow for the panel that matters most.</CardText>
        </Card>
      </div>

      <Section title="Typography">
        <div class="space-y-2">
          <p class="text-silver text-5xl font-bold">Silver display</p>
          <p class="text-gold-gradient text-5xl font-bold">Gold display</p>
          <p class="text-ink-200">Body text in ink-200 reads well on glass.</p>
          <p class="text-sm text-ink-400">Muted text for secondary details.</p>
          <p>
            Inline <code>code</code> picks up the gold.
          </p>
        </div>
      </Section>
    </div>
  );
}
