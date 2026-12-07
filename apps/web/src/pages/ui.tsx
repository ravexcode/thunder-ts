import type { ComponentChildren } from "preact";
import { Alert, Badge, Button, Card, CardText, CardTitle, Input, Spinner } from "../components/ui";

const gold = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"] as const;
const ink = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "850", "900", "950"] as const;

function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="space-y-4">
      <h2 class="text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Swatches({ name, steps }: { name: string; steps: readonly string[] }) {
  return (
    <div class="grid grid-cols-6 gap-2 sm:grid-cols-12">
      {steps.map((step) => (
        <div key={step} class="space-y-1">
          <div class="h-12 rounded-md ring-1 ring-white/5" style={{ background: `var(--color-${name}-${step})` }} />
          <p class="font-mono text-[10px] text-ink-500">{step}</p>
        </div>
      ))}
    </div>
  );
}

export default function UiKit() {
  return (
    <div class="space-y-14">
      <header class="space-y-2">
        <h1 class="text-4xl font-extrabold tracking-tight">
          <span class="text-gold-gradient">Golden Dark</span> UI kit
        </h1>
        <p class="text-ink-400">
          The ThunderTS template: gold accents on near-black. Tokens live in <code>src/app.css</code>, components in{" "}
          <code>src/components/ui</code>.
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
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Badges">
        <div class="flex flex-wrap gap-2">
          <Badge>Gold</Badge>
          <Badge tone="neutral">Neutral</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="danger">Danger</Badge>
        </div>
      </Section>

      <Section title="Forms">
        <div class="grid max-w-xl gap-4 sm:grid-cols-2">
          <Input label="Name" placeholder="Ada Lovelace" />
          <Input label="Email" type="email" placeholder="ada@example.com" />
        </div>
      </Section>

      <Section title="Feedback">
        <div class="space-y-3">
          <Alert title="Heads up">Gold alerts carry neutral information.</Alert>
          <Alert tone="danger" title="Something failed">Danger alerts announce themselves to screen readers.</Alert>
          <Spinner />
        </div>
      </Section>

      <Section title="Cards">
        <div class="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardTitle>Plain card</CardTitle>
            <CardText>Ink surface with a subtle border.</CardText>
          </Card>
          <Card glow>
            <CardTitle>Glow card</CardTitle>
            <CardText>Gold edge and glow for the thing that matters most.</CardText>
          </Card>
        </div>
      </Section>

      <Section title="Typography">
        <div class="space-y-2">
          <p class="text-5xl font-extrabold tracking-tight text-gold-gradient">Display</p>
          <p class="text-3xl font-bold">Heading</p>
          <p class="text-ink-300">Body text in ink-300 reads well on ink-950.</p>
          <p class="text-sm text-ink-500">Muted text for secondary details.</p>
          <p>
            Inline <code>code</code> picks up the gold.
          </p>
        </div>
      </Section>
    </div>
  );
}
