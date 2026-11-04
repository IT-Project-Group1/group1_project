# OpenCharities brand — usage rules

`tokens.json` holds the values. This file says how to use them. Both are the
source of truth for every surface: marketing site, platform, decks, email,
video, dashboards, social and print. Base: Huisstijlhandboek V2 (Social
Brothers), extended 2026-10-01 with the layout-gallery deck and the live blog.
Copy provided unchanged for course use; brand changes are made by the OpenCharities team.

## How to use this in the course

Use the tokens in `app/oc-tokens.css` (CSS variables such as `var(--oc-purple)`) and the components in `components/brand/`. Never write a hex colour or a font family of your own. This file and the tokens are provided as-is by the OpenCharities team; do not edit them. Sections below that mention other repositories, `npm run sync` or `dist/` describe the team's own tooling and do not apply to you.

## Colour

The page is calm (beige, white, grey text) so the confetti can carry meaning.

| Role | Tokens | Rule |
|---|---|---|
| Base | `beige` page, `white` cards, `sand` wrappers/insets, `muted` quiet blocks, `border` | Beige is the default page; white cards sit on it. |
| Text | `text` for body **and headings**, `text-muted` for meta | Headings are grey, not purple (the blog sets this). Never pure black. |
| Purple | `purple`, `purple-dark` (hover, text on lavender), `purple-tint` (lines, rings) | Interactive or emphatic only: CTAs, links, numerals, one band per page. Never body text. |
| Confetti | `blue`, `green`/`mint`, `yellow`, `lavender` | Each carries a meaning, below. Use as fills, never as text. |
| Tints | `blue-tint`, `green-tint`, `yellow-tint` | Card fills when the full colour is too loud. |
| Strong | `blue-strong`, `green-strong` | Marks and icons that must read on white: info badges, progress, "verified". |
| Text on colour | `purple-dark`, `blue-dark`, `green-dark`, `yellow-dark`, `coral-dark` | The only way to put coloured text on a coloured fill. |
| Coral | `coral`, `coral-tint`, `coral-dark` | At risk / overdue only. Never decoration, never a chart series. |
| Red | `red`, `red-dark` | `red`: the cross glyph and error marks. `red-dark`: fill behind white text on error states. Nothing else. |
| Lavender accent | `lavender-accent` (#D2C0FF) | The fourth offset-shadow colour. Fill or shadow only, never text, never a chart series. Approved 2026-10-19. |
| Chart-only | `amber`, `aqua` | Chart series only. Never UI chrome or text. |

**Colour meaning** (decks, diagrams, comparisons, dashboards):

- **yellow** — the world as it is today: friction, manual work
- **green / mint** — the after state, what OpenCharities makes true, the tick
- **blue** — neutral, structural, "here is a concept"
- **lavender** — the one thing to remember, the closing line
- **purple** — the brand accent and the action

## Charts and status

**Series** (`series.1`–`series.5`): purple, amber, blue-strong, aqua,
purple-tint — assigned in that order, never cycled; a 6th series folds into
"Other" or small multiples. Validated colour-blind safe on white and beige
(dataviz `validate_palette`, 2026-10-01). Amber, aqua and purple-tint are
below 3:1 on white, so every chart has direct labels or a table view. Colour
follows the entity, not its rank. Text in charts stays in `text` /
`text-muted`, never the series colour.

**Status** — reserved, never a series, always icon + label:

| State | Token | Example |
|---|---|---|
| success | `green-strong` | goal reached, payment verified |
| warning | `yellow-dark` on `yellow-tint` | pending, needs a look |
| risk | `coral` (text `coral-dark` on `coral-tint`) | at risk, overdue |
| error | `red-dark` with white text | failed, blocked |

## Type

- **DM Sans** for everything: body 400, UI 500, semibold 600 for labels,
  bold 700 for headings. Web body 16–20px; deck body ≥ 11pt.
- **Playwrite IS** is the accent and part of the brand. Use it for:
  - the "Open" of the wordmark (always);
  - **one** short phrase (≤ 5 words) per page, slide, email or scene — a
    kicker, a closing label ("One question"), a sign-off, a card subtitle.
  
  Never body copy, never a full heading, never a button or a number.
- Fallback stack: `'DM Sans', Arial, sans-serif`. No system-ui stacks, no other
  families (Palanquin, Source Sans, Caveat, Roboto are drift).

## Shape and depth: the outlined style

Every box is outlined: a solid `outline.width` (2px, 1.5px under 480px) line in
`text`, plus a hard offset shadow (`shadow.offset-*`, zero blur) in an accent
colour. This replaces the soft purple shadows `oc-1`..`oc-3` for new work; they
stay in the tokens until consumers have moved.

- Radius: `base` 10px (inputs), `tile` 12px (icon tiles), `card` 16px,
  `card-lg` 24px (callouts, newsletter, feature cards), `pill` for buttons,
  chips and avatars.
- Offset shadows: `offset-sm` chips and tabs, `offset-md` buttons and inputs,
  `offset-lg` cards and callouts, `offset-hover` an interactive card on hover,
  `offset-press` a pressed button (it moves 2px toward the shadow).
- **One offset shadow per visual cluster.** A pill, tile or card nested inside a
  card gets the outline only (`flat`, no `raised`).
- **Accents** `accent.mint | blue | yellow | lavender` (mint, blue, yellow,
  `lavender-accent`) colour the shadow. They are decoration: chosen by an explicit
  `accent` prop or list index, never by DOM order, so reordering never recolours.
  Coral and red are never accents. Status chips and tints keep their semantic fills.
- Reserve the shadow (`layout.shadow-reserve`, 5px right and below) so
  `overflow:hidden` parents, grids and the viewport edge do not clip it.
- Reading column: `measure` 68ch.
- High-contrast and print: shadows vanish, so the 2px outline must carry the
  shape; print has no shadows and hides nothing.

### Washes: heroes and section blobs

Soft colour washes (`wash.hero`, `wash.panel`: radial blobs under a vertical
mask) are allowed in **heroes** and at most one closing panel per page. Never
behind forms or running text, at most 3 blobs, static (never animated). The mask
fades to the page colour so content below keeps its contrast. **Text on a wash is
solid `text` (#414141)**: lead, body and eyebrow alike. Muted text and
translucent text fail AA on the lavender blob (4.0 to 4.3:1); muted stays on
beige, sand and white. This replaces the earlier "no gradients" rule for the
platform. **No waves** anywhere; sections separate by wash and spacing, not a line.

### Section separation: Wash

Decided 2026-10-19; replaces the earlier section tab and desktop rule. Sections
are separated by a faint colour blob (`wash.blob-a` lavender, `blob-b` blue,
`blob-c` green, `blob-d` yellow, rotating by position in groups of four) and
extra spacing only. **No edges:** no section pill-tab, no rule, no hero
bottom border, no 2px frame around the page shell. The blob is a decorative
pseudo-element (`.oc-section + .oc-section::before`), clipped horizontally,
never behind running text that needs contrast (the content sits above it and
the blob fades to transparent). Section padding is `space-6` (mobile) and
`space-7` (from 768px); a section that follows another gets `space-8 + space-2`
on top, and the hero ends with `space-8`.

### Spacing scale and flow

`layout.space-1..8` = 4, 8, 12, 16, 24, 32, 48, 64px (`--oc-space-N`). Containers
(`.oc-flow`, `.oc-section`, `.oc-hero`, `.oc-card`, `.oc-panel`; not flex or
grid) space their children with `--oc-flow` (default `space-4`): 24px after a
card, panel or grid, 32px before an h2, 24px before an h3, 12px under an h1/h2, 24px before a button,
8px under an h3 or eyebrow, 24px before a heading's card or grid. `.oc-tight`
sets `--oc-flow` to `space-2`. Flow rules use `:is()` so they outrank element
resets; **any reset you add must use `:where()`** so it cannot zero the rhythm.

## Motion: Lift & pop

Tokens `motion.*`: 80ms (press), 200ms (hover, colour), 600ms (reveal),
`ease-out`, `ease-pop` (overshoot), rise 24px, stagger 80ms.

- Sections rise and fade in once; children of a grid pop in with a stagger.
- Raised cards (not `flat`) lift 3px toward the cursor and their offset shadow
  grows, only under `(hover: hover)`. Reveals animate `translate`/`scale`, never
  `transform`, so they cannot fight the hover. Reduced motion drops the movement.
- Buttons press 2px in 80ms.
- **Content is visible without JavaScript.** The hidden start state exists only
  under `html.js-motion` (set by `OcMotionScript`) and
  `prefers-reduced-motion: no-preference`; a 2s CSS failsafe shows content if
  the observer never fires. Never gate above-the-fold content.
- **Reduced motion removes all movement**: reveal, pop, hover lift, tab stretch,
  focus translate, loading pulse. Colour changes stay, instant.

## States

- **Focus**: `:focus-visible` 2px purple ring, offset 5px (clear of the shadow);
  white on purple bands. At least 3:1 against element and page.
- **Disabled**: 50% opacity, no shadow, `aria-disabled` on links.
- **Loading**: three pulsing dots, the control stays 44px, real visually-hidden
  "Loading" text and `aria-busy`.
- **Error**: red border plus icon plus text in `text` colour (red is never text).
- **Toggle**: "on" shows a check glyph as well as the mint track (mint on white
  is 1.2:1).
- **Tap targets** are at least 44px (one 44px button size; footer chips are a
  44px hit area around the visible chip). Labels wrap; Dutch runs ~20% longer.
- Small text on `blue` is `text`, not `blue-dark` (4.5:1).

## Type scale

DM Sans. Sizes are fluid between 390px and 1280px viewports (`type.*`). Approved 2026-10-19.

| Role | Size | Weight / line | Note |
|---|---|---|---|
| display | 56 to 72 | 700 / 1.0, tracking -0.03em | hero numeral; purple allowed |
| h1 | 28 to 40 | 700 / 1.15 | `text`, not purple |
| h2 / h3 | 24 / 18 | 700 / 1.2 / 1.3 | |
| body / lead | 16 / 18 to 20 | 400 / 1.6 / 1.5 | measure 68ch |
| label | 14 | 600 / 1.4 | buttons 16 |
| eyebrow | 12 | 600 / 1.4, uppercase +0.08em | `text-muted` on beige or sand, `text` on a wash |

## Components every surface shares

The layout gallery is the visual reference. Its patterns have the same
anatomy on the web, in email and in video:

- **Stat card** — big purple numeral, one-line label in `text`, source in
  `text-muted`.
- **Quote** — large opening mark, quote in DM Sans, attribution in
  `text-muted`; interviewees are anonymised.
- **Chips** — pill, tint fill, `text` label, optional icon.
- **Compare** — yellow "today" side, mint "after" side.
- **Closing / CTA** — lavender card (the footer owns the purple band), one action.
- **Footer** — the page's one purple band: white text, white wordmark, 2px outline
  rule on top, links as white-outlined chips (44px hit area) or underlined text.
  Because the footer is the one purple band, closing CTA bands are lavender.

## Email

Email clients drop shadows, so email buttons are **flat outlined**: purple fill, white
label, 2px `text` outline, pill radius, no offset shadow and never a baked-in
shadow image. Same for transactional and marketing mail, so every button stays a
real, localisable, accessible link. No gradients, no animation anywhere in email.

Two targets, both generated from tokens (`npm run build`), both committed:

| Target | Files | Use |
|---|---|---|
| MJML (newsletters, outreach) | `dist/email/*.mjml`, `dist/email-head.mjml` | Header, banner, hero, divider, stat-card, steps, cta-row, closing, footer. Cards, rules and buttons carry the 2px outline; no shadow. |
| Loops LMX (transactional) | `dist/email/lmx/*.lmx` | `style` (once, first), `banner`, `button`, `callout`, `divider`, `footer`. |

LMX mapping (it has no shadow, gradient, animation or nesting):

- Body outline: `<Style borderWidth="2" borderColor=text borderRadius="16">`, plus `textLinkColor` purple and button defaults.
- Callout and footer: `<Section blockColor blockBorderWidth blockBorderColor blockBorderRadius>`. Width and colour are both required. Outlook ignores radius.
- Button: `<Button bgColor=purple textColor=white borderWidth="2" borderColor=text borderRadius="999">`.
- Rule: `<Divider color=text borderWidth="2">`.
- Wash: a hosted PNG banner as the first block, `dist/email/wash-banner.png` (1200x320, 2x of 600x160, about 33 KB). It is rendered from the `wash.hero` and `wash.hero-mask` tokens over white by `scripts/wash-png.mjs`, so it changes when the wash tokens change. Upload it to Loops (Uploads API) and put the hosted URL in `src` (`BANNER_URL`); the alt text carries the headline, so there is no live text on the image.
- The LMX snippets follow the Loops LMX docs but have not been validated against the live API yet (that happens when a template is upserted).
- Dark mode may invert some fills; the white body and dark outline survive, the wash may not. Accepted.

## Logo

Wordmark: "Open" in Playwrite IS + "Charities" in DM Sans Bold, one word,
`text` on light, white on purple. The name is always **OpenCharities**.
