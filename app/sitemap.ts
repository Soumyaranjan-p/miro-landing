import type { MetadataRoute } from "next";

/**
 * Single-page site: the sitemap lists the canonical homepage only.
 * The /install, /faq and /how paths rewrite to this same page and
 * canonicalize to "/" (see alternates in app/layout.tsx), so they
 * are deliberately not listed here. Without NEXT_PUBLIC_SITE_URL
 * there is no absolute URL to submit, so the sitemap is empty
 * rather than pointing at a placeholder domain.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const siteBase = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (!siteBase) return [];
  return [{ url: `${siteBase}/` }];
}
