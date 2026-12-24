import type { MetadataRoute } from "next";
import { SITE_URL } from "./site";

/**
 * Crawl policy. Search-discovery bots are explicitly allowed so the
 * site can be found and cited (Google/Bing feed AI Overviews and
 * ChatGPT/Copilot; Perplexity and Claude run their own search bots).
 * Training crawlers are disallowed: GPTBot (OpenAI training),
 * ClaudeBot (Anthropic training) and Google-Extended (Gemini/
 * grounding training) may not train on this content. The wildcard
 * rule allows everything else. The sitemap line always resolves through
 * SITE_URL (app/site.ts).
 */
export default function robots(): MetadataRoute.Robots {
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
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
