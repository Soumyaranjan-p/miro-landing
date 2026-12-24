# Design: Miro landing

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: atmospheric
- Shape of the first page: the owner's centred single column (848px), hero above the live island demo. A colour restyle kept this layout.
- Theme: brand-light, the owner's palette. The ground is warm paper (`#F5F0EB`), the signal is purple (`#B175CE`), the ink is a deep plum-black (`#2A1F26`), the neutrals are tinted toward the plum, and the demo stage is a night-plum field so the black island still reads. Orange (`#EC550B`) is retired from the page. The one cooler note is the Windows badge beam: azure blue, the hue Windows 10 and 11 share, so the badge reads as the platform and the purple stays with the primary action.
- Axes: light/roman-serif/warm · posture: restrained (the pink owns only the primary action; the stage is a declared dark surface)

## Tokens
`app/tokens.css` is the source of truth, a Tailwind v4 `@theme static` block, so every colour and shadow is also a utility (`text-ink-2`, `bg-paper-2`, `shadow-primary`, `ring-rule`). The roles:
```css
--color-paper: oklch(95.8% 0.009 68);  --color-paper-2: oklch(98.4% 0.007 68);  --color-paper-3: oklch(94.3% 0.013 345);
--color-ink: oklch(25.5% 0.021 340);  --color-ink-2: oklch(47.4% 0.022 348);  --color-muted: oklch(52.7% 0.022 348);
--color-rule: oklch(25.5% 0.021 340 / 0.12);  --color-rule-2: oklch(25.5% 0.021 340 / 0.22);
--color-accent: oklch(65.9% 0.142 314);  --color-accent-hover: oklch(69.9% 0.121 314);  --color-accent-deep: oklch(56.9% 0.156 314);
--color-accent-ink: oklch(25.5% 0.021 340);  --color-accent-ring: oklch(40.9% 0.131 314);  --color-focus: oklch(50% 0.15 314);
--color-field: oklch(29.6% 0.047 330);  --color-field-deep: oklch(19.4% 0.022 334);  --color-lab: oklch(57.1% 0.225 261);
--color-win: oklch(56.8% 0.167 251);  --color-win-bright: oklch(68.5% 0.156 240);  --color-win-deep: oklch(46.1% 0.132 250);  --color-win-glow: oklch(80.4% 0.122 231);
```
The shadows (`--shadow-border`, `--shadow-stage`, `--shadow-primary`, `--shadow-secondary`, each with a hover step) are built from these in the same file. The names the markup already reads (`--text-primary`, `--text-secondary`, `--text-tertiary`, `--hairline`, `--hairline-strong`, `--surface-raised`) map onto the roles in its `:root` block.

Type, spacing and motion are the owner's and live where they always did (Tailwind's defaults, `app/globals.css`): Newsreader for display and body through `next/font`. The island demo (`app/miro/**`) keeps its own token sheet, scoped to `.notch-root`: it is the product's interface, not the page's.

To move the signal, change the five `--color-accent*` lines and `--color-focus`; the paper and ink neutrals follow the hue in their third number (68/340).

## Controls
- Primary: a two-stop pink gradient (`--color-accent` to `--color-accent-deep`), the dark plum `--color-accent-ink` label at 5.3:1 or better on the deepest stop and 7.7:1 on the base stop, `--shadow-primary` (a ring, a drop, an inset highlight) · 10px radius · 32px
- Hero download action: the same primary recipe at 44px with 12px radius, wider insets and the lifted shadow (`--shadow-primary-lift`), one 1px hover rise, reduced motion drops the rise. Icon and label stay on the same line.
- Secondary: the raised `--color-paper-2` with `--shadow-secondary` · same radius and height; the hero pair matches the 44px action
- The demo chips share the secondary recipe. Focus is one recipe for the whole page: a 2px `--color-focus` outline, 2px off, instant (`app/base.css`).
- Windows badge (`For Windows 10 & 11`, hero): `BorderBeam` with `size="sm"`, `theme="light"`, `staticColors`, `brightness={1}`, `saturation={1}`, `glowSize={0.75}`, `duration={4}`. Its own `css` prop holds one clean comet on the Windows blue ramp in tokens: `--color-win-deep` `#005A9E` → `--color-win` `#0078D4` (Windows 11 Fluent primary) → `--color-win-bright` `#00A4EF` (Windows 10 accent) → `--color-win-glow` `#60CDFF` (Fluent light accent), hue 231–251. `::after` is the 1px stroke ring (opacity 0.96), `[data-beam-bloom]` is the soft halo (opacity 0.32), `::before` is switched off. The text stays `--color-ink` on `--color-paper-2` (15.2:1); the beam carries no text.

## Motion
- Character: calm; one scroll reveal (the owner's 800ms fade and rise, scoped to `html.js`); under reduced motion everything ends at once.
- Smooth scrolling is Lenis; sound effects are the owner's Web Audio blips (off by default).

## Kept on purpose
The owner's layout, type and copy stay, so these Hallmark reflexes are waived on the stamp rather than fixed: the three optical insets off the 4px scale, the controls under 44px (and the island's app-sized controls), the hairline-separated 49px section rhythm, the island's own 10px label step, and no disabled state (no control on the page can be disabled).
