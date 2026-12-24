"use client";

import Link from "next/link";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { scrollToSection, scrollToTop } from "../lib/smooth-scroll";
import GetMiroButton from "./GetMiroButton";

/*
 * Slash-route navigation. /install, /faq and /how are real paths
 * (rewritten to / in next.config.ts). Clicking one scrolls to its
 * section smoothly and pushes the path, so the address bar reads
 * /install while staying on the same page.
 */
type SectionId = "install" | "faq" | "how";

function goSection(event: ReactMouseEvent, id: SectionId, path: string) {
  event.preventDefault();
  scrollToSection(id);
  window.history.pushState(null, "", path);
}

export function HomeLink({
  children,
  className,
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  ariaLabel: string;
}) {
  const goHome = (event: ReactMouseEvent) => {
    event.preventDefault();
    scrollToTop();
    window.history.pushState(null, "", "/");
  };
  return (
    <Link href="/" onClick={goHome} className={className} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

export function SectionLink({
  id,
  children,
  className,
}: {
  id: SectionId;
  children: ReactNode;
  className?: string;
}) {
  const path = `/${id}`;
  return (
    <a
      href={path}
      onClick={(event) => goSection(event, id, path)}
      className={className}
    >
      {children}
    </a>
  );
}

export function SectionButton({
  id,
  variant,
  size,
  children,
}: {
  id: SectionId;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  children: ReactNode;
}) {
  const path = `/${id}`;
  return (
    <GetMiroButton
      variant={variant}
      size={size}
      href={path}
      data-sound="click"
      onClick={(event) => goSection(event, id, path)}
    >
      {children}
    </GetMiroButton>
  );
}
