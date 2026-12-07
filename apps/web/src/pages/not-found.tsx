import { Button } from "../components/ui";

export default function NotFound() {
  return (
    <section class="space-y-6 py-16 text-center">
      <p class="text-8xl font-extrabold text-gold-gradient">404</p>
      <p class="text-ink-400">This page does not exist.</p>
      <Button href="/" variant="secondary">
        Go home
      </Button>
    </section>
  );
}
