import { Button, Card } from "@thunderts/ui";

export default function NotFound() {
  return (
    <div class="mx-auto max-w-lg px-6 pt-24">
      <Card class="space-y-5 py-12 text-center">
        <p class="text-silver text-7xl font-bold">404</p>
        <p class="text-ink-300">This page is not in the docs.</p>
        <Button href="/docs/introduction" variant="light">
          Back to the docs
        </Button>
      </Card>
    </div>
  );
}
