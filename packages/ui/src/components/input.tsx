import type { InputHTMLAttributes } from "preact";
import { cx } from "../cx";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string };

/** Dark pill input that sits inside glass panels. */
export function Input({ label, class: className, id, ...rest }: InputProps) {
  const inputId = id ?? (label ? `in-${label.toLowerCase().replace(/\W+/g, "-")}` : undefined);
  const input = (
    <input
      id={inputId}
      {...rest}
      class={cx(
        "h-11 w-full rounded-full border border-white/10 bg-black/40 px-5 text-sm text-white",
        "shadow-[inset_0_2px_6px_rgb(0_0_0/0.5)] transition placeholder:text-ink-500",
        "focus:border-gold-400/60 focus:outline-none focus:ring-4 focus:ring-gold-400/15",
        className as string | undefined,
      )}
    />
  );
  if (!label) return input;
  return (
    <label for={inputId} class="flex flex-col gap-2 text-xs font-medium text-ink-300">
      <span class="pl-4">{label}</span>
      {input}
    </label>
  );
}
