import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ComponentChildren } from "preact";
import { cx } from "../cx";

export type ButtonVariant = "primary" | "light" | "glass" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 text-ink-950 shadow-glow hover:brightness-110",
  light: "bg-white text-ink-950 shadow-[0_8px_30px_-8px_rgb(255_255_255/0.45)] hover:bg-ink-100",
  glass: "glass-subtle text-ink-50 hover:bg-white/10",
  ghost: "text-ink-300 hover:bg-white/5 hover:text-white",
  danger: "border border-red-500/30 bg-red-500/10 text-red-200 backdrop-blur hover:bg-red-500/20",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-xs",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-7 text-base",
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
    "inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition duration-200",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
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

/** Square glass button for icons (social links, toolbar actions). Needs an aria-label. */
export function IconButton({
  label,
  href,
  children,
  onClick,
}: {
  label: string;
  href?: string;
  children: ComponentChildren;
  onClick?: () => void;
}) {
  const classes =
    "glass-subtle grid size-9 place-items-center rounded-xl text-ink-200 transition hover:bg-white/10 hover:text-white";
  return href ? (
    <a href={href} aria-label={label} class={classes} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
      {children}
    </a>
  ) : (
    <button type="button" aria-label={label} class={classes} onClick={onClick}>
      {children}
    </button>
  );
}
