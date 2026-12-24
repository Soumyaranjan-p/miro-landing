import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Slash routes for the landing sections: /install, /faq and /how
  // serve the home page at that URL (the page scrolls to the section).
  async rewrites() {
    return [
      { source: "/install", destination: "/" },
      { source: "/faq", destination: "/" },
      { source: "/how", destination: "/" },
    ];
  },
  // The installer is a static 6.7 MB file: let repeat downloads reuse the
  // cached copy for a day instead of revalidating it every time.
  async headers() {
    return [
      {
        source: "/miro.exe",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400" },
        ],
      },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
