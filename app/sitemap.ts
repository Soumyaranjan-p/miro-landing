import type { MetadataRoute } from "next";
import { SITE_URL } from "./site";

/**
 * Single-page site: the sitemap lists the canonical homepage only.
 * The /install, /faq and /how paths rewrite to this same page and
 * canonicalize to "/" (see alternates in app/layout.tsx), so they
 * are deliberately not listed here. The origin comes from SITE_URL
 * (app/site.ts), so the sitemap is never empty.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/` }];
}
