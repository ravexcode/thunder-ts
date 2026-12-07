import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ComponentChildren } from "preact";
import { cx } from "../../lib/cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-b from-gold-300 to-gold-500 text-ink-950 shadow-glow hover:from-gold-200 hover:to-gold-400",
  secondary: "border border-gold-700/60 bg-ink-850 text-gold-200 hover:border-gold-500 hover:bg-ink-800",
  ghost: "text-ink-300 hover:bg-ink-800 hover:text-gold-200",
  danger: "border border-red-900 bg-red-950/40 text-red-300 hover:bg-red-950/70",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children?: ComponentChildren;
}

export type ButtonProps = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "size"> & { href?: undefined };
export type LinkButtonProps = BaseProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cx(
    "inline-flex select-none items-center justify-center gap-2 rounded-lg font-semibold transition",
    "disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    extra,
  );
}

export function Button(props: ButtonProps | LinkButtonProps) {
  const { variant, size, loading, children, class: className, ...rest } = props;
  const classes = buttonClass(variant, size, className as string | undefined);
  const content = (
    <>
      {loading && <span class="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {children}
    </>
  );
  if (typeof rest.href === "string") {
    return (
      <a {...rest} class={classes}>
        {content}
      </a>
    );
  }
  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      {...buttonProps}
      class={classes}
      disabled={Boolean(buttonProps.disabled) || loading}
      aria-busy={loading}
      // Never fire clicks while loading, even from synthetic events.
      onClick={loading ? undefined : buttonProps.onClick}
    >
      {content}
    </button>
  );
}
