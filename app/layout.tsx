import type { Metadata } from "next";
import Script from "next/script";
import { Newsreader } from "next/font/google";
import { SITE_URL } from "./site";
import "./globals.css";

// Newsreader (variable, with optical sizing) is the face for ALL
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

// SITE_URL (app/site.ts) resolves NEXT_PUBLIC_SITE_URL, then the Vercel
// production URL, then a documented default, so every URL below is
// absolute and never falls back to localhost. The share image itself is
// the app/opengraph-image.png convention: 1200x630, served automatically
// as og:image and reused as twitter:image.
const siteBase = SITE_URL;

// Website analytics only. The Miro desktop app does not use this.
// GA4 loads directly through gtag.js with its measurement ID. The old
// GTM container (GTM-PGMRX56W) fired the same GA4 tag, so loading both
// would send two page_view events. A direct gtag.js tag also lets Tag
// Assistant find the Google tag.
const GA_MEASUREMENT_ID = "G-R1XWKE539B";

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
      downloadUrl: `${siteBase}/miro.exe`,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      url: `${siteBase}/`,
      author: {
        "@type": "Organization",
        name: "Miro",
        url: `${siteBase}/`,
        logo: `${siteBase}/opengraph-image.png`,
      },
    },
    {
      "@type": "WebSite",
      name: "Miro",
      url: `${siteBase}/`,
      publisher: { "@type": "Organization", name: "Miro" },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteBase),
  // Self-canonical on "/", so the rewritten /install, /faq and /how
  // paths consolidate onto the homepage instead of indexing as duplicates.
  alternates: { canonical: "/" },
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
    images: ["/opengraph-image.png"],
  },
  // Icons are provided by the app/icon.png, app/apple-icon.png and
  // app/favicon.ico file conventions (all generated from public/pfp.png).
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${newsreader.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Marks the document as JS-capable before first paint so the
            [data-reveal] hidden state (scoped to html.js in globals.css)
            never applies to no-JS visitors. */}
        <Script id="js-class" strategy="beforeInteractive">
          {`document.documentElement.classList.add('js')`}
        </Script>
        {/* Google Analytics 4: the dataLayer and gtag stub must exist
            before gtag.js loads. The config call queues the page_view, so
            only one page_view is sent per page load. */}
        <Script id="ga-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
        </Script>
        <Script
          id="ga-loader"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
        {/* Download counter: reads the count on load and adds one on each
            download click. All links share the .miro-download class, so
            every download button on the page counts. */}
        <Script id="download-counter" strategy="afterInteractive">
          {`(() => {
  const api = "https://abacus.jasoncameron.dev";
  const key = "soumyaranjan-miro/downloads";
  const out = document.getElementById("dl-count");
  const show = (d) => {
    if (out) out.textContent = ((d && d.value) || 0).toLocaleString();
  };
  if (out) fetch(api + "/get/" + key).then((r) => r.json()).then(show).catch(() => {});
  document.querySelectorAll(".miro-download").forEach((link) => {
    link.addEventListener("click", () => {
      fetch(api + "/hit/" + key, { keepalive: true })
        .then((r) => r.json()).then(show).catch(() => {});
    });
  });
})();`}
        </Script>
      <script defer src="https://cloud.umami.is/script.js" data-website-id="56a15fc5-bf84-497b-ba9e-4eff463d556e"></script>
</body>
    </html>
  );
}
