# Components and fonts

All classes use the `ds-` prefix and work inside an element with `data-brand`.

| Class | Use |
|---|---|
| `ds-display`, `ds-h1`, `ds-h2`, `ds-h3` | headings |
| `ds-lead`, `ds-prose` | introduction, long reading text |
| `ds-meta` | short facts; child elements are separated by "·" |
| `ds-logo`, `ds-logo--mono` | logo; `--mono` inverts a black raster logo in dark mode |
| `ds-button`, `ds-button--ghost` | buttons |
| `ds-link-row` with `__icon`, `__title`, `__note`, `__meta`, `__arrow`; `--plain` without an icon | link list row |
| `ds-tag` | label |
| `ds-figure` | image with caption |

## Scales

`--ds-space-1` to `-9`, `--ds-step--2` to `-6`, `--ds-leading-*`, `--ds-dur-*`, `--ds-ease`, `--ds-measure`, `--ds-width-*`.

## Fonts

Ochra self-hosts Bricolage Grotesque, Newsreader and IBM Plex Mono through Fontsource (SIL OFL), and ships
only the families your brand uses.
Loading them from your own domain keeps visitor addresses away from font providers.
