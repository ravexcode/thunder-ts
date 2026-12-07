import type { ComponentChildren } from "preact";
import { cx } from "../../lib/cx";

export function Card({
  children,
  class: className,
  glow = false,
}: {
  children: ComponentChildren;
  class?: string;
  glow?: boolean;
}) {
  return (
    <div
      class={cx(
        "rounded-xl border border-ink-700 bg-ink-900/80 p-6 backdrop-blur",
        glow && "border-gold-700/50 shadow-glow",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children }: { children: ComponentChildren }) {
  return <h3 class="text-base font-semibold text-ink-50">{children}</h3>;
}

export function CardText({ children }: { children: ComponentChildren }) {
  return <p class="mt-1 text-sm leading-relaxed text-ink-400">{children}</p>;
}
