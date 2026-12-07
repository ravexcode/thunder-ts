export default function ErrorPage({ error, reset }: { error: unknown; reset: () => void }) {
  return (
    <section class="space-y-4">
      <h1 class="text-2xl font-bold text-red-400">Something went wrong</h1>
      <pre class="overflow-auto rounded bg-zinc-900 p-4 text-sm">{String(error)}</pre>
      <button onClick={reset} class="rounded-md border border-zinc-700 px-4 py-2 text-sm">
        Try again
      </button>
    </section>
  );
}
