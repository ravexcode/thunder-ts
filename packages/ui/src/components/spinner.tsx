export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" class="inline-flex items-center gap-2 text-sm text-ink-300">
      <span class="size-4 animate-spin rounded-full border-2 border-gold-300 border-r-transparent" />
      {label}…
    </span>
  );
}
