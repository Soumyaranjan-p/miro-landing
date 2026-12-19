import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import "./globals.css";
import "./miro/styles/miro-tokens.css";
import "./miro/styles/notch.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// Newsreader (variable, with optical sizing) is now the face for ALL
// landing-page text — headlines, body, buttons and demo chips. It is
// the free stand-in for Season Mix, which is a paid Displaay font and
// not available on Google Fonts. Loaded here via next/font/google it
// is downloaded at build time and self-hosted, so it works in
// production with no font files to upload. See .mi-display and the
// body font stack in globals.css.
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-display",
  display: "swap",
});

const title = "Miro | Notch app for Windows, inspired by Dynamic Island";
// Claims checked against the app: no account exists anywhere in Miro,
// and AI usage reads only local files (the five adapters in
// Miro2's usage engine read local jsonl/SQLite stores; only token
// totals are extracted). Lyrics remain the one network feature and
// are disclosed on the page, so the description scopes the claim to
// AI usage rather than promising nothing ever leaves the PC.
const description =
  "Music, focus timer, tasks, water and AI usage in one notch at the top of your Windows screen. No account. AI usage reads only local files on your PC.";

// Set NEXT_PUBLIC_SITE_URL in production (e.g. https://your-domain.com).
// Everything URL-shaped (metadataBase, canonical, OG/Twitter images,
// robots sitemap line, sitemap entries, JSON-LD url fields) reads this
// one variable; when it is unset those fields are simply left out
// instead of hardcoding a placeholder domain. The share image itself
// is the app/opengraph-image.png (+ twitter-image.png) convention:
// 1200x630, served automatically as og:image / twitter:image.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
const siteBase = siteUrl?.replace(/\/+$/, "");

// Structured data, matching only what the page visibly states. Miro is
// free (confirmed), so offers carries a $0 price; no ratings/reviews
// exist to claim. URL fields appear only when the domain is configured.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Miro",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Windows 10, Windows 11",
      description,
      downloadUrl: "https://github.com/Soumyaranjan-p/Miro2/releases",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      ...(siteBase ? { url: `${siteBase}/` } : {}),
      author: {
        "@type": "Organization",
        name: "Miro",
        ...(siteBase
          ? { url: `${siteBase}/`, logo: `${siteBase}/opengraph-image.png` }
          : {}),
      },
    },
    {
      "@type": "WebSite",
      name: "Miro",
      ...(siteBase ? { url: `${siteBase}/` } : {}),
      publisher: { "@type": "Organization", name: "Miro" },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  // Self-canonical on "/" once a domain exists, so the rewritten
  // /install, /faq and /how paths consolidate onto the homepage
  // instead of indexing as duplicates. Omitted without a domain.
  ...(siteBase ? { alternates: { canonical: "/" } } : {}),
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "Miro",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Miro logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/twitter-image.png"],
  },
  // Icons are provided by the app/icon.png, app/apple-icon.png and
  // app/favicon.ico file conventions (all generated from public/pfp.png).
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${inter.variable} ${newsreader.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Marks the document as JS-capable before first paint so the
            [data-reveal] hidden state (scoped to html.js in globals.css)
            never applies to no-JS visitors. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>{children}</body>
    </html>
  );
}
