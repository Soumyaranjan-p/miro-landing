import * as React from "react";

/**
 * The orange primary CTA (Get Miro / Download for Windows).
 *
 * Renders a real <a> when `href` is given, otherwise a <button>.
 * All props and children pass through; `trailingArrow` adds an inline
 * SVG arrow after the children. Style tokens: accentFlame (#EC550B)
 * is defined in the Tailwind theme in app/globals.css (@theme).
 */

const SHARED_CLASS = [
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
  "h-8 pl-3.5 pr-3 has-[>svg]:px-2.5",
  "rounded-[10px] text-base",
  "outline-none focus-visible:ring-2 focus-visible:ring-[#FDBA74]",
  "transition-[background-color,background-image,box-shadow,scale] duration-150 ease-[cubic-bezier(.23,1,.32,1)]",
  "active:scale-[0.97]",
  "motion-reduce:transition-none motion-reduce:active:scale-100",
].join(" ");

const PRIMARY_CLASS = [
  "text-white font-semibold",
  "bg-[linear-gradient(to_bottom,#D04A00,#A83500)]",
  "shadow-[0_0_0_1px_#8A2A00,0_1px_2px_rgb(138_42_0/0.30),inset_0_1px_0_rgb(255_255_255/0.22)]",
  "hover:bg-[linear-gradient(to_bottom,#D85A0A,#B04000)]",
  "hover:shadow-[0_0_0_1px_#A83500,0_2px_6px_rgb(168_53_0/0.35),inset_0_1px_0_rgb(255_255_255/0.28)]",
].join(" ");

/* Secondary: identical size, radius and motion; dark surface instead
   of the orange gradient, with a hairline light ring for definition. */
const SECONDARY_CLASS = [
  "text-white font-medium",
  "bg-[#262626]",
  "shadow-[0_0_0_1px_rgb(255_255_255/0.10),0_1px_2px_rgb(0_0_0/0.35),inset_0_1px_0_rgb(255_255_255/0.08)]",
  "hover:bg-[#2E2E2E]",
  "hover:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_2px_6px_rgb(0_0_0/0.40),inset_0_1px_0_rgb(255_255_255/0.10)]",
].join(" ");

type BaseProps = {
  children: React.ReactNode;
  className?: string;
  /** Orange gradient (default) or the dark secondary surface. */
  variant?: "primary" | "secondary";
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
  const { children, className, variant = "primary", trailingArrow = false, ...rest } = props;
  const variantClass = variant === "secondary" ? SECONDARY_CLASS : PRIMARY_CLASS;
  const classes = [SHARED_CLASS, variantClass, className].filter(Boolean).join(" ");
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
