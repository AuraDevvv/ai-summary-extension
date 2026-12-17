# 08 · Rebrand to Simple Summary + new icon

## Overview
Rename the extension from "AI Summary" to **Simple Summary** and replace the four-point sparkle (too close to Google's Gemini logo) with the approved **page** icon: a white rounded page with three lines on the indigo circle (Option A in `prototype/icon-options.html`).

## Goal
Everywhere a user sees the extension (toolbar, `chrome://extensions`, the card, Settings, the store), it is called Simple Summary and shows the page icon.

## Depends on
01–07 (all built).

## Functional requirements
1. `manifest.json`:
   - `name`: "Simple Summary". `short_name`: "Simple Summary".
   - `description` (≤ 132 characters, shown in the store): "Highlight text, press Alt+S, and get a short summary that an 11-year-old can understand. Uses your own Gemini API key."
   - `homepage_url`: the GitHub Pages project page.
   - `action.default_title`: "Simple Summary: summarize highlighted text (Alt+S)".
   - Version `1.1.0`.
2. Card: the header title and `aria-label` say "Simple Summary". The page icon replaces the sparkle in the header circle. All messages that name the extension use the new name.
3. Settings page: `<title>`, heading and help text use the new name, and the page icon replaces the sparkle.
4. Background: the toolbar titles (normal and "can't run on this page") and console messages use the new name.
5. Icons (`tools/make-icons.ps1`):
   - 16, 32 and 48 px: full-size circle with the page.
   - 16 and 32 px also get a thin light ring so they stand out on dark toolbars.
   - 128 px: the circle is drawn at **96 × 96 with 16 px of transparent padding** on every side, as the Chrome Web Store asks.
6. The preview page and the unit-test page titles use the new name.

## Technical details
- The page artwork is on a 24-unit grid:
  - page: `rect x=7 y=5 w=10 h=14 rx=2.2`, white
  - lines: `M9.6 9h4.8`, `M9.6 12h4.8`, `M9.6 15h2.6`, stroke `#2A17B5`, width 1.6, round caps
- The card builds the icon with `createElementNS` (no `innerHTML`), like its other icons.
- The `.spark` CSS class is renamed `.logo`.

## Out of scope
Changing colors, the card layout or the shortcut.

## Files
`manifest.json`, `background.js`, `content.js`, `card.css`, `options.html`, `options.css`, `preview.html`, `tests/unit-tests.html`, `tools/make-icons.ps1`, `icons/*.png`

## Acceptance criteria
- [ ] `grep "AI Summary"` finds nothing in the extension's runtime files.
- [ ] The icons at 16/32/48/128 show the page. The 128 icon has a 16 px transparent border.
- [ ] All unit tests pass. Screenshots of the card and Settings show the new name and icon.
