import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "./miro/styles/miro-tokens.css";
import "./miro/styles/notch.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Miro - A living notch for Windows",
  description: "Miro is a living notch for Windows. Music, focus timer, tasks and AI usage in one notch at the top of your screen.",
  // Icons are provided by the app/icon.png, app/apple-icon.png and
  // app/favicon.ico file conventions (all generated from public/pfp.png).
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${inter.variable}`}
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
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
