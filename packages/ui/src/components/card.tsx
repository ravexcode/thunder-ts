import type { ComponentChildren } from "preact";
import { cx } from "../cx";

/** Frosted glass panel. `glow` adds a gold edge for the panel that matters most. */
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
    <div class={cx("glass rounded-[var(--radius-glass)] p-6", glow && "ring-1 ring-gold-400/30 shadow-glow", className)}>
      {children}
    </div>
  );
}

export function CardTitle({ children }: { children: ComponentChildren }) {
  return <h3 class="text-base font-semibold text-white">{children}</h3>;
}

export function CardText({ children }: { children: ComponentChildren }) {
  return <p class="mt-1.5 text-sm leading-relaxed text-ink-300">{children}</p>;
}
