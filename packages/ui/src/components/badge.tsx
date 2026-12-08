import type { ComponentChildren } from "preact";
import { cx } from "../cx";

export type BadgeTone = "glass" | "gold" | "success" | "danger";

const tones: Record<BadgeTone, string> = {
  glass: "glass-subtle text-ink-100",
  gold: "border border-gold-400/30 bg-gold-400/10 text-gold-200",
  success: "border border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  danger: "border border-red-400/25 bg-red-400/10 text-red-200",
};

/** Small pill label, like the "Waitlist" chip above a hero title. */
export function Badge({ tone = "glass", children }: { tone?: BadgeTone; children: ComponentChildren }) {
  return (
    <span
      class={cx(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium backdrop-blur",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
