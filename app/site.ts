/**
 * The one public origin for this site. Metadata, Open Graph/Twitter image
 * URLs, canonical links, JSON-LD, robots.txt and the sitemap all read it,
 * so they can never disagree or fall back to localhost in a build.
 *
 * Set NEXT_PUBLIC_SITE_URL (e.g. https://your-domain.com) in production.
 * On Vercel the production URL is used when it is unset. The last value
 * is a documented default for local and preview builds; change it to the
 * real domain if it differs.
 */
const DEFAULT_SITE_URL = "https://miro-landing.vercel.app";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit;
  const vercel =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return DEFAULT_SITE_URL;
}

export const SITE_URL = resolveSiteUrl().replace(/\/+$/, "");
