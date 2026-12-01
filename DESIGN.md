---
name: SaveSync
description: Game-save backup and sync for PC players, drawn as a black-and-white data field.
colors:
  void: "#000000"
  lumin: "#ffffff"
  rule: "rgb(255 255 255 / 0.24)"
  rule-strong: "rgb(255 255 255 / 0.62)"
  ink-muted: "rgb(255 255 255 / 0.68)"
  ink-faint: "rgb(255 255 255 / 0.55)"
  signal-neon: "#a6ff00"
typography:
  display:
    fontFamily: "Azeret Mono, ui-monospace, Consolas, monospace"
    fontSize: "clamp(1.9rem, 3vw, 2.6rem)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.04em"
    fontFeature: "\"tnum\" on"
  headline:
    fontFamily: "Azeret Mono, ui-monospace, Consolas, monospace"
    fontSize: "1.7rem"
    fontWeight: 500
    letterSpacing: "-0.04em"
    fontFeature: "\"tnum\" on"
  title:
    fontFamily: "Azeret Mono, ui-monospace, Consolas, monospace"
    fontSize: "1.16rem"
    fontWeight: 500
    letterSpacing: "-0.03em"
    fontFeature: "\"tnum\" on"
  body:
    fontFamily: "Azeret Mono, ui-monospace, Consolas, monospace"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\" on"
  label:
    fontFamily: "Azeret Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.84rem"
    fontWeight: 500
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\" on"
  meta:
    fontFamily: "Azeret Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.72rem"
    fontWeight: 400
    fontFeature: "\"tnum\" on"
rounded:
  none: "0px"
spacing:
  hairline: "1px"
  control-y: "0.58rem"
  control-x: "0.84rem"
  field: "0.72rem 0.8rem"
  panel: "clamp(1.15rem, 3vw, 2rem)"
  gutter: "clamp(1.1rem, 4vw, 3.75rem)"
components:
  button-primary:
    backgroundColor: "{colors.signal-neon}"
    textColor: "{colors.void}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.58rem 1rem"
    height: "2.67rem"
  button-primary-hover:
    backgroundColor: "{colors.lumin}"
    textColor: "{colors.void}"
  button-secondary:
    backgroundColor: "{colors.void}"
    textColor: "{colors.lumin}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.58rem 0.84rem"
    height: "2.67rem"
  button-secondary-hover:
    backgroundColor: "{colors.lumin}"
    textColor: "{colors.void}"
  button-disabled:
    backgroundColor: "{colors.void}"
    textColor: "{colors.ink-faint}"
  input:
    backgroundColor: "{colors.void}"
    textColor: "{colors.lumin}"
    rounded: "{rounded.none}"
    padding: "{spacing.field}"
  nav-item:
    backgroundColor: "{colors.void}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.none}"
    height: "2.75rem"
  nav-item-active:
    backgroundColor: "{colors.lumin}"
    textColor: "{colors.void}"
  tab-selected:
    backgroundColor: "{colors.lumin}"
    textColor: "{colors.void}"
  game-card:
    backgroundColor: "{colors.void}"
    textColor: "{colors.lumin}"
    rounded: "{rounded.none}"
    padding: "0.55rem 0.55rem 0.7rem"
  game-card-selected:
    backgroundColor: "{colors.lumin}"
    textColor: "{colors.void}"
  panel:
    backgroundColor: "{colors.void}"
    textColor: "{colors.lumin}"
    rounded: "{rounded.none}"
    padding: "{spacing.panel}"
  alert:
    backgroundColor: "{colors.lumin}"
    textColor: "{colors.void}"
    padding: "0.5rem 0.7rem"
---

# Design System: SaveSync

## Overview

**Creative North Star: "Campo de Dados"**

SaveSync is a black-and-white data field. Every game's saves are a signal, and the interface reads like an instrument printout: a pure black void, pure white ink, hairline white rules, square corners and one monospaced family with tabular numerals. Protection is shown as density: a game with many copies carries a dense barcode, an unprotected one an empty baseline. The world grew from the catalog world ikeda-datamatics and replaces the earlier dark launcher look entirely.

There are no grey fills. Everything secondary is white at reduced strength on black, so the palette is two values plus one signal. The single colour, the brand neon, is a status, not a decoration: it marks what is safe in the cloud and the one primary action on a screen. Emphasis otherwise comes from inversion. Active, selected, hovered and alerting things become a white plate with black ink, which is the loudest thing this world can say.

Density is moderate and calm: covers sit in a ruled field separated by 1px lines, panels are outlined rather than filled, and motion reads the field like a code: a 1px white scan line reveals each view left to right (320ms), every card's barcode prints up from the baseline card by card (35ms apart, capped at 12), a white segment runs along the status rule while syncing, short colour fades mark state, and a bar grows once when a copy is made. Behind the signed-in workspace the layout's rules continue as a 48px white grid (0.07, ticks 0.2 on crossings); every ~8s a soft white pulse crosses it diagonally (4.2s), held still under reduced motion and paused while the tab is hidden. The rail holds only Biblioteca and Configurações; Backups, Sincronização and Catálogo are tabs inside Configurações. Where the player picks a save (game registration, and the backup panel of a game page) the catalog's save paths fold behind one "Sugestões" button. The library opens with a catalog search (top left; picking a result opens the registration filled in). With no games it shows a tilted wall of covers at 0.5 fading in from the right (drifting slowly, still under reduced motion) behind "Seus saves merecem um backup." and the first action; from the first game on, the grid ends with an accent-outlined add tile and dashed empty slots that fade out, up to 12 tiles.

**Key Characteristics:**
- Pure #000 and #fff, with rules and secondary text as white at reduced alpha.
- One mono family (Azeret Mono), tabular numerals everywhere, sentence case.
- Neon only for cloud-safe state and the primary action.
- State is inversion: a white plate with black ink.
- Square corners on every surface and control.
- Backup history drawn as a barcode, one bar per copy.

## Colors

Two values and a signal: black void, white ink at three strengths, and one neon reserved for safety.

### Primary
- **Signal Neon** (`signal-neon`): the primary action's fill (with black ink), cloud-safe icons (the cloud glyph in the header status when signed in, the cloud account icon) and the bars of copies already in the cloud. It is exposed as `--accent` and is user-selectable in Settings (Verde SaveSync by default; Verde claro, Ciano, Âmbar, Rosa and Violeta are offered). Whichever is chosen takes the same single role; the system never shows two accents.

### Neutral
- **Void** (`void`): every background: page, shell, rail, panels, cards, inputs, the sign-in field. Also the ink on any white plate or neon fill.
- **Lumin** (`lumin`): primary text, headings, field labels, the focus ring, the caret, text selection, inverted plates, and local-only barcode bars.
- **Hairline Rule** (`rule`): resting borders of panels, the nav rail edge, cover cells, disabled controls.
- **Strong Rule** (`rule-strong`): borders of controls and inputs, the header's bottom rule, the auth tab frame, catalog and hero frames.
- **Muted Ink** (`ink-muted`): supporting copy, inactive nav items and tabs, toolbar counts, backup dates on cards.
- **Faint Ink** (`ink-faint`): placeholders, the app version, disabled control text.

### Named Rules
**The Signal Rule.** Neon means "safe in the cloud" or "do this next". It never marks focus, hover, selection, checkboxes, links or decoration.

**The No-Grey Rule.** Nothing is filled grey. Secondary values are white at 0.24 / 0.55 / 0.62 / 0.68 alpha over black.

**The White Plate Rule.** Active, selected, hovered and alert states invert to a white plate with black ink. Errors are set as a white plate, not in red.

## Typography

**Display Font:** Azeret Mono (with ui-monospace, Consolas, monospace), self-hosted as a variable woff2 (weights 100 to 900, latin and latin-ext subsets).
**Body Font:** the same family.

**Character:** one mono voice for everything, tightened slightly (-0.01em at the root, -0.03 to -0.04em on headings) so it reads as a dense printout rather than a terminal. Numerals are tabular everywhere (`"tnum" on` at the root), so dates and sizes align in columns.

### Hierarchy
- **Display** (500, clamp(1.9rem, 3vw, 2.6rem), 1.05): page headings in the app.
- **Headline** (500, 1.7rem): the sign-in heading.
- **Title** (500, 1.16rem, -0.03em): panel headings; the library hero and game page headings share weight and tracking at their own larger clamps.
- **Body** (400, 15px, 1.55): running text; sign-in intro capped at 34ch.
- **Label** (500, 0.78 to 0.88rem): buttons (0.84rem), nav items (0.86rem), field labels (0.8rem), header status (0.78rem).
- **Meta** (400, 0.72rem, tabular): last-backup dates on cards, the app version.

### Named Rules
**The One Voice Rule.** A single mono family carries every role; hierarchy comes from size and the 400/500 weight pair, never from a second face.

**The Sentence Case Rule.** All copy, including buttons, tabs and labels, is in sentence case. No uppercase tracking.

## Layout

The signed-in app is a shell grid: a header bar across the top (min 4rem, strong rule beneath), a left rail of sections (13.75rem, hairline rule on its right) and the main column with a fluid gutter (clamp(1.1rem, 4vw, 3.75rem)). Panels pad at clamp(1.15rem, 3vw, 2rem).

The library is a ruled field: covers fill `repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr))` with a 1px gap and each cell outlined in a hairline rule, so a short last row leaves black, not grey.

Sign-in is a full-bleed data field with the form as a black column on the right (minmax(22rem, 30rem)), separated by a full-strength white rule. At 760px and below the field collapses to a 9rem strip above the form, and the rule moves to the top edge; the nav rail becomes an overlay drawer.

## Elevation & Depth

Flat. Depth is never shadowed; it is drawn with rules (hairline or strong) and with inversion. The one shadow in the system is functional: the mobile nav drawer casts `0 1rem 2rem rgb(0 0 0 / 0.8)` to separate it from the content it overlays.

### Named Rules
**The Ruled-Not-Raised Rule.** Surfaces are separated by 1px white rules, never by tone or shadow.

## Shapes

Square corners everywhere (0px): panels, buttons, inputs, selects, tabs, cards, cover art, nav items, the header status, accent swatches. Borders are 1px. Cover art without an image is a field of 1px white verticals every 7px at 0.18 alpha. The sign-in field marks its sine crossings with 6px squares, never circles.

## Components

### Buttons
Blunt and printed: square, outlined, inverting on hover.
- **Shape:** square (0px), 1px border, min height 2.67rem, label type 500 at 0.84rem.
- **Primary:** neon fill and border, black ink, 0.58rem 1rem padding. Hover inverts to a white plate with black ink.
- **Secondary / Icon:** black fill, white ink, strong-rule border. Hover inverts to a white plate.
- **Disabled:** black fill, hairline border, faint ink.
- **Transition:** background, color and border-color at 0.15s; none under reduced motion.

### Inputs / Fields
- **Style:** black fill, strong-rule 1px border, white ink and caret, faint placeholder, square. Sign-in fields pad 0.72rem 0.8rem.
- **Hover:** border to full white.
- **Focus:** border to full white plus a 2px white outline offset 2px.
- **Checkbox:** native control with a white accent colour (white plate, black check), never neon.
- **Error:** the message beneath the form becomes a white plate with black ink (0.5rem 0.7rem).

### Navigation
- **Rail:** black, hairline rule on the right. Items are muted ink at 0.86rem/500 with a transparent 1px border.
- **Hover:** white ink and a hairline border.
- **Active:** white plate, black ink and icon.
- **Header status:** strong-rule outlined chip (0.78rem/500); hover inverts. The cloud icon turns neon only when signed in.

### Tabs and filters
Auth tabs sit in a strong-rule frame with no gap; game tabs and backup filters are the same kind of segment. Inactive is muted ink; the selected segment is a white plate with black ink.

### Cards / Containers
- **Panel:** black fill, hairline border, square, panel padding. Hero and catalog frames use the strong rule.
- **Game card:** a cell in the ruled field, black, 0.55rem 0.55rem 0.7rem padding, title at 0.84rem/500, then the backup barcode and a tabular meta date. Hover and selected invert to a white plate; the date dims to black at 0.72 and the barcode inverts with it.

### Backup barcode (signature)
Each game's history as a code strip: one bar per active (non-trashed) copy, placed by date across at least 30 days with the newest at the right edge, 2 to 4px wide by relative size, each bar kept 1px apart from its newer neighbour. Drawn as crisp-edged SVG at its real pixel width.
- **Baseline:** 1px ticks every 6px, every fifth tick taller, white at 0.32: the empty field a copy lands on.
- **Bars:** white for local-only copies, neon once the copy is in the cloud (a 0.6s fill fade).
- **New copy:** a copy under a minute old grows from the baseline once (scaleY 0.08 to 1, 0.5s, cubic-bezier(0.16, 1, 0.3, 1)).
- **On a white plate:** ticks become black at 0.35 and all bars black.
- **Sizes:** 1.4rem tall on cards; 2.6rem tall, max 34rem wide on the game page.
- **Accessibility:** decorative (aria-hidden); the text beside it carries the same information.
- **Empty library:** the hero repeats the motif as baseline ticks with no bars (white verticals at 0.55 every 48px over 0.3 every 8px).

### Barcode wordmark (sign-in)
The sign-in screen is the SaveSync name set full width in Azeret Mono 800 and cut into seeded vertical slices 1 to 4px wide with 1 to 5px gaps (fixed seed, identical on every visit), over a baseline of ticks (white 0.35, every 6px, taller every fifth). A 1.5px white scan line reads the word left to right (6.5s, ease in-out) and the read part turns to the accent ("safe in the cloud"); the fully read word holds 1.4s, fades back to white in 0.9s, and the read starts over. Small logo top left; below the word, the promise sits bottom left and the form is a black column bottom right. On laptop-height screens (760px+ wide, 920px or less tall) the word, logo and promise share the left column and the form runs the full height on the right; on phones everything stacks (logo, word, form, promise). Under reduced motion the scan line holds still at 62% and no animation frame runs; animation also pauses while the tab is hidden. Decorative (aria-hidden) canvas; the heading and the logo carry the name. Replaces the old data field (DataField.tsx, no longer rendered).

## Do's and Don'ts

### Do:
- **Do** keep every background #000 and every rule a white alpha (0.24 resting, 0.62 strong, full white for the sign-in column edge).
- **Do** show active, selected, hovered and alert states as a white plate with black ink.
- **Do** reserve the neon for the primary action and for cloud-safe state, including barcode bars already in the cloud.
- **Do** use the white focus ring (2px solid #fff, offset 3px; 2px on inputs) on every focusable element.
- **Do** set all type in Azeret Mono with tabular numerals and sentence case.
- **Do** draw new protection as bars on a baseline, and let a new bar grow once.
- **Do** turn off transitions, the bar-grow and barcode print-in, and the menu drop, hold the sign-in scan line still, reduce the view scan to a 140ms fade and the sync sweep to a still lit rule, under prefers-reduced-motion.

### Don't:
- **Don't** fill anything grey; secondary values are white at reduced alpha.
- **Don't** round corners or use circular markers.
- **Don't** use neon for focus, hover, selection, checkboxes, links or decoration.
- **Don't** add a second typeface or uppercase tracked labels.
- **Don't** use shadows for depth; separate with rules.
- **Don't** set errors in red; invert them to a white plate.
