# Miro landing

Marketing page for Miro, a Dynamic Island-style strip for Windows. Built with
Next.js 16 (App Router), React 19 and Tailwind CSS 4.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

## Site URL

`app/site.ts` resolves the absolute site URL from `NEXT_PUBLIC_SITE_URL`, then
the Vercel project URL, then the default `https://miro-landing.vercel.app`.
Set `NEXT_PUBLIC_SITE_URL` to your own domain in production so the metadata,
robots and sitemap use it.

## Analytics

The website uses Google Analytics 4 (`G-R1XWKE539B`) through gtag.js and
Umami (`56a15fc5-bf84-497b-ba9e-4eff463d556e`) through
https://cloud.umami.is/script.js, both loaded in `app/layout.tsx`. The Miro
desktop app has no analytics and keeps its data on the PC. This applies to the
website only.

## Installer

`public/miro.exe` is served at `/miro.exe`.
