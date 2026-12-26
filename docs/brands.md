# Brands and tokens

A brand is one file, `brand/brand.mjs`. The build turns it into CSS and stops when contrast is too low.
`npx ochra brand brand/brand.mjs --check` checks it on its own.

| Key | Meaning |
|---|---|
| `name` | used in `data-brand`; lowercase letters, digits, `-` |
| `defaultMode` | `light` (also follows the system setting) or `dark` (stays dark unless `data-theme="light"`) |
| `palette` | named `#rrggbb` colours |
| `light`, `dark` | a colour for every role below |
| `shape` | `radius`, `radius-sm` |
| `type` | `font-display`, `font-text`, `display-weight`, `display-stretch`, `display-case`, `display-tracking` |

## Fonts

`font-display` and `font-text` take `var(--ochra-family-grotesk)`, `var(--ochra-family-serif)`,
`var(--ochra-family-mono)` or your own font stack.

## Changing the colours

Tinting only the accent leaves the rest neutral. For a warm or cool site change all of these together,
for light and for dark: `bg`, `surface`, `surface-2`, `line`, `border`, then `accent`, `accent-edge`,
`accent-ink`, `signature`, `focus`. Name your own colours in `palette` and keep the lightness of the
starter values; that usually keeps contrast passing.

## Colour roles (`--ds-*`)

| Role | Use | Required contrast |
|---|---|---|
| `bg`, `surface`, `surface-2` | page, cards, hover | |
| `fg`, `fg-muted`, `accent-ink` | text, secondary text, links | 7:1 on all three surfaces |
| `border`, `accent-edge`, `signature`, `focus` | outlines, accents, focus | 3:1 on all three surfaces |
| `accent`, `on-accent` | filled buttons and their text | 7:1 |
| `inverse-bg`, `inverse-fg` | inverted sections | 7:1 |
| `line` | decorative separators | none |

The check covers these pairs only. It does not test text placed on photos or colours you write yourself.
