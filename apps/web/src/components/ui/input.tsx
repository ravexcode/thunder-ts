import type { InputHTMLAttributes } from "preact";
import { cx } from "../../lib/cx";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string };

export function Input({ label, class: className, id, ...rest }: InputProps) {
  const inputId = id ?? (label ? `in-${label.toLowerCase().replace(/\W+/g, "-")}` : undefined);
  const input = (
    <input
      id={inputId}
      {...rest}
      class={cx(
        "h-10 w-full rounded-lg border border-ink-700 bg-ink-900 px-3 text-sm text-ink-100",
        "placeholder:text-ink-500 transition focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/30",
        className as string | undefined,
      )}
    />
  );
  if (!label) return input;
  return (
    <label for={inputId} class="flex flex-col gap-1.5 text-xs font-medium tracking-wide text-ink-300 uppercase">
      {label}
      {input}
    </label>
  );
}
