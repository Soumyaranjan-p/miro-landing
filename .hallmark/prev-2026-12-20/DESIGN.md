# Design: Miro landing

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: atmospheric
- Shape of the first page: the owner's centred single column (848px), hero above the live island demo. A restyle kept this layout; the wider recomposition is proposed and waiting on approval.
- Theme: brand (PRODUCT.md: base #171616, flame #EC550B, lab blue #196BF9, Newsreader)
- Axes: dark/roman-serif/warm · posture: restrained

## Tokens
`app/tokens.css` is the source of truth. The roles:
```css
:root {
  --color-paper: oklch(20.1% 0.002 17);  --color-paper-2: oklch(26.5% 0.006 50);  --color-paper-3: oklch(30.5% 0.007 50);
  --color-ink: oklch(98.6% 0.002 326);  --color-ink-2: oklch(67.3% 0.001 286);  --color-muted: oklch(60% 0.01 50);  --color-rule: oklch(98.6% 0.002 326 / 0.12);
  --color-accent: oklch(64.6% 0.199 40);  --color-accent-ink: oklch(20.1% 0.002 17);  --color-focus: oklch(83.7% 0.117 66);
  --color-flame: oklch(55.5% 0.176 39);  --color-flame-deep: oklch(49.5% 0.159 39);  --color-field: oklch(27.8% 0.03 257);  --color-field-deep: oklch(18.3% 0.031 263);
  --font-display: var(--font-newsreader), Georgia, "Times New Roman", serif;  --font-body: var(--font-display);  --font-outlier: var(--font-body);
  --radius-control: 12px;  --radius-card: 16px;  --radius-pill: 999px;  --rule-hair: 1px;  --shadow-card: none;
}
```
The spacing scale, the type scale, the easings and the durations are the scaffold's and live in `app/tokens.css`. The island demo (`app/miro/**`) keeps its own token sheet, scoped to `.notch-root`: it is the product's interface, not the page's.

## Controls
- Primary: a two-stop flame gradient (`--color-flame` to `--color-flame-deep`), the light label at 4.9:1 or better on the lightest stop · 12px radius · 44px, and 52px in the hero (`btn-lg`)
- Secondary: the raised surface `--color-paper-2` with a hairline ring · same radius and heights
- The demo chips share the secondary recipe. Every control has hover, `:focus-visible` (2px `--color-focus`, instant), `:active` and disabled (opacity, `cursor: not-allowed` and the attribute together).

## Motion
- Character: calm; one scroll reveal (the owner's 800ms fade and rise, scoped to `html.js`); under reduced motion everything ends at once.
- Smooth scrolling is Lenis; sound effects are the owner's Web Audio blips (off by default).

## Exports
`app/tokens.css` in this project: a Tailwind v4 `@theme static` block, so every colour, face, size and radius is also a utility (`text-ink-2`, `bg-paper-2`, `text-lead`, `rounded-card`).
