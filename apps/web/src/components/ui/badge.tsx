import type { ComponentChildren } from "preact";
import { cx } from "../../lib/cx";

export type BadgeTone = "gold" | "neutral" | "success" | "danger";

const tones: Record<BadgeTone, string> = {
  gold: "border-gold-700/60 bg-gold-950/60 text-gold-300",
  neutral: "border-ink-700 bg-ink-850 text-ink-300",
  success: "border-emerald-900 bg-emerald-950/50 text-emerald-300",
  danger: "border-red-900 bg-red-950/50 text-red-300",
};

export function Badge({ tone = "gold", children }: { tone?: BadgeTone; children: ComponentChildren }) {
  return (
    <span class={cx("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone])}>
      {children}
    </span>
  );
}
