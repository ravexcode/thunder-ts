import type { ComponentChildren } from "preact";
import { cx } from "../cx";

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
        "glass-subtle rounded-2xl px-5 py-4 text-sm",
        tone === "gold" ? "border-gold-400/30 text-gold-100" : "border-red-400/30 text-red-100",
      )}
    >
      {title && <p class="font-semibold">{title}</p>}
      {children && <div class={title ? "mt-1 opacity-85" : undefined}>{children}</div>}
    </div>
  );
}
