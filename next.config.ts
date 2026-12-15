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
