import type { MetadataRoute } from "next";

/**
 * Crawl policy. Search-discovery bots are explicitly allowed so the
 * site can be found and cited (Google/Bing feed AI Overviews and
 * ChatGPT/Copilot; Perplexity and Claude run their own search bots).
 * Training crawlers are disallowed: GPTBot (OpenAI training),
 * ClaudeBot (Anthropic training) and Google-Extended (Gemini/
 * grounding training) may not train on this content. The wildcard
 * rule allows everything else. The sitemap line appears only when
 * NEXT_PUBLIC_SITE_URL is configured (see app/layout.tsx).
 */
export default function robots(): MetadataRoute.Robots {
  const siteBase = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");

  return {
    rules: [
      { userAgent: "*", allow: "/" },
      {
        userAgent: [
          "OAI-SearchBot",
          "PerplexityBot",
          "Claude-SearchBot",
          "meta-webindexer",
        ],
        allow: "/",
      },
      {
        userAgent: [
          "GPTBot",
          "ClaudeBot",
          "meta-externalagent",
          "Google-Extended",
        ],
        disallow: "/",
      },
    ],
    ...(siteBase ? { sitemap: `${siteBase}/sitemap.xml` } : {}),
  };
}
