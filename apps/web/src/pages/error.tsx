import { Alert, Button } from "../components/ui";

export default function ErrorPage({ error, reset }: { error: unknown; reset: () => void }) {
  return (
    <section class="space-y-4">
      <Alert tone="danger" title="Something went wrong">
        <pre class="mt-2 overflow-auto font-mono text-xs">{String(error)}</pre>
      </Alert>
      <Button variant="secondary" onClick={reset}>
        Try again
      </Button>
    </section>
  );
}
