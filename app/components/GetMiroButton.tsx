import * as React from "react";

/**
 * The orange primary CTA (Get Miro / Download for Windows).
 *
 * Renders a real <a> when `href` is given, otherwise a <button>.
 * All props and children pass through; `trailingArrow` adds an inline
 * SVG arrow after the children. Every colour is a token in app/tokens.css,
 * so the same class string is also a Tailwind utility (text-accent-ink,
 * bg-paper-2, shadow-primary).
 */

const SHARED_CLASS = [
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
  "transition-[background-color,background-image,box-shadow,scale] duration-150 ease-[cubic-bezier(.23,1,.32,1)]",
  "active:scale-[0.97]",
  "motion-reduce:transition-none motion-reduce:active:scale-100",
].join(" ");

/* md is the header and inline control; lg is the hero download action, a
   full 44px target with the optical insets one step wider. */
const SIZE_CLASS = {
  md: "h-8 pl-3.5 pr-3 has-[>svg]:px-2.5 rounded-[10px] text-base",
  lg: "h-11 pl-5 pr-5 has-[>svg]:px-4 rounded-[12px] text-[15px]",
} as const;

const PRIMARY_CLASS = [
  "text-accent-ink font-semibold",
  "bg-[linear-gradient(to_bottom,var(--color-accent),var(--color-accent-deep))]",
  "shadow-primary hover:shadow-primary-hover",
  "hover:bg-[linear-gradient(to_bottom,var(--color-accent-hover),var(--color-accent))]",
].join(" ");

/* Secondary: identical size, radius and motion; the raised paper instead
   of the amber gradient, with a hairline ring for definition. */
const SECONDARY_CLASS = [
  "text-ink font-medium",
  "bg-paper-2 hover:bg-paper-3",
  "shadow-secondary hover:shadow-secondary-hover",
].join(" ");

type BaseProps = {
  children: React.ReactNode;
  className?: string;
  /** Orange gradient (default) or the dark secondary surface. */
  variant?: "primary" | "secondary";
  /** Compact control (default) or the 44px hero action. */
  size?: "md" | "lg";
  /** Render an inline SVG arrow after the children. */
  trailingArrow?: boolean;
  [key: `data-${string}`]: string | boolean | undefined;
};

export type GetMiroButtonProps =
  | (BaseProps &
      { href: string } &
      Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className">)
  | (BaseProps &
      { href?: undefined } &
      Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "type"> & {
        type?: "button" | "submit" | "reset";
      });

function TrailingArrow() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M4 12h16m0 0-6-6m6 6-6 6" />
    </svg>
  );
}

export const GetMiroButton = React.forwardRef<
  HTMLAnchorElement | HTMLButtonElement,
  GetMiroButtonProps
>(function GetMiroButton(props, ref) {
  const {
    children,
    className,
    variant = "primary",
    size = "md",
    trailingArrow = false,
    ...rest
  } = props;
  const variantClass = variant === "secondary" ? SECONDARY_CLASS : PRIMARY_CLASS;
  const classes = [SHARED_CLASS, SIZE_CLASS[size], variantClass, className]
    .filter(Boolean)
    .join(" ");
  const arrow = trailingArrow ? <TrailingArrow /> : null;

  if ("href" in rest && rest.href) {
    return (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        className={classes}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {children}
        {arrow}
      </a>
    );
  }

  const { type = "button", ...buttonRest } = rest as Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "className" | "type"
  > & { type?: "button" | "submit" | "reset" };
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type={type}
      className={classes}
      {...buttonRest}
    >
      {children}
      {arrow}
    </button>
  );
});

export default GetMiroButton;
