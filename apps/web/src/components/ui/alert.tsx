import type { ComponentChildren } from "preact";
import { cx } from "../../lib/cx";

export function Alert({
  tone = "gold",
  title,
  children,
}: {
  tone?: "gold" | "danger";
  title?: string;
  children?: ComponentChildren;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      class={cx(
        "rounded-lg border-l-4 px-4 py-3 text-sm",
        tone === "gold" ? "border-gold-400 bg-gold-950/40 text-gold-100" : "border-red-500 bg-red-950/40 text-red-200",
      )}
    >
      {title && <p class="font-semibold">{title}</p>}
      {children && <div class={title ? "mt-0.5 opacity-90" : undefined}>{children}</div>}
    </div>
  );
}
