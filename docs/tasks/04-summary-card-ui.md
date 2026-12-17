# 04 · Summary card UI

## Overview
`content.js` and `card.css` are the card you see on the page. They implement the approved design from `prototype/design-prototype.html`.

## Goal
The card looks exactly like the approved prototype on any website, including sites with their own heavy CSS or strict security rules (CSP).

## Depends on
01

## Functional requirements
1. **Position:** fixed to the left edge, 24px from the left and 24px from the top. 380px wide, up to 75% of the window tall. On windows narrower than 520px it is the window width minus 32px. It slides in from the left.
2. **States** (driven by `ais:state` messages from task 03):
   - **Loading:** shimmering skeleton lines (4 for Short, 7 for Detailed), a beige "Summarizing…" pill with animated dots, and disabled Copy/Regenerate buttons.
   - **Result:** summary paragraphs and a beige pill like "132 words → 85 words · 2.7s", with **Copy** (indigo) and **Regenerate** (white outline) buttons. If the input was cut, a note says only the first part was summarized.
   - **No selection:** "Nothing selected. Highlight some text first, then press Alt + S", with the real shortcut shown as key caps, and a **Got it** button.
   - **Error:** "Couldn't summarize" and the message from task 02.
     - Key or model problems show **Open Settings** + **Try again**.
     - Other errors show **Try again**.
     - If the extension was reloaded, it says to refresh the page and shows **Close**.
3. **Long summaries:** only the text scrolls. The pill and buttons stay pinned, and the text fades at the bottom while there is more to read.
4. **Interactions:**
   - **Copy** copies the paragraphs and shows "Copied ✓" for 1.5s. It falls back to `execCommand('copy')` on non-HTTPS pages.
   - **Regenerate** and **Try again** ask the background for a new summary of the same text.
   - **✕** and **Esc** close the card. Alt+S again reopens it with a new summary.
5. **Footer:** "Gemini · <model>" on the left and "Esc to close" on the right.
6. **Old answers:** a `result`/`error` whose id doesn't match the latest `loading` is ignored.

## Technical details
- **Isolation:** the card lives in a **closed Shadow DOM** on a custom element `<ai-summary-card>`, attached to `<html>`. The host is reset with `all: initial !important` through the CSSOM (not a `style` attribute), so page CSS can't leak in.
- **Styles:**
  - `card.css` is fetched and applied with a constructable stylesheet (`adoptedStyleSheets`), which page CSP rules don't block.
  - If the fetch fails, it falls back to a `<link>` inside the shadow root.
  - The card stays hidden until its styles are ready, so it never flashes unstyled.
- **Safety:**
  - No `innerHTML` anywhere. Icons are built with `createElementNS`, and all text goes in with `textContent`.
  - The script runs only once per page (a global guard), so injecting it again is harmless.
- **Accessibility:**
  - `role="dialog"` with `aria-label="AI Summary"`. The body is an `aria-live="polite"` region.
  - Buttons have visible focus rings, and the closed card is `visibility: hidden`.
  - `prefers-reduced-motion` turns animations off.

## Design specs
| Token | Value |
|---|---|
| Indigo (text, icons) | `#1E0F6B` |
| Button gradient | `#1E0F6B → #2A17B5` (135°) |
| Card background | `rgba(230,239,251,.94) → rgba(199,218,242,.94)` (160°), blur 18px |
| Card border / radius / shadow | 1px `rgba(255,255,255,.85)` / 28px / `0 28px 60px -14px rgba(30,15,107,.38)` |
| Beige pill | `#EDE3C4`, 13px semibold |
| Error icon | background `#FBE3E8`, color `#8A1634` |
| Title | 20px bold. Body text 15px, line-height 1.65 |
| Buttons | 44px tall pills, 15px semibold |
| Font | `"Segoe UI", Inter, system-ui, -apple-system, Roboto, sans-serif` (no web fonts) |
| Slide-in | 0.42s `cubic-bezier(.2,.9,.25,1.08)` |

## Out of scope
Dragging or resizing the card, dark mode, text-to-speech.

## Files
`content.js`, `card.css`

## Acceptance criteria
- [ ] The preview page (task 06) shows all 4 states matching the prototype screenshots.
- [ ] On a site with strict CSP (e.g. github.com) the card is fully styled.
- [ ] Page CSS such as `div { color: red }` does not change the card.
- [ ] Copy, Regenerate, ✕ and Esc work. Pressing Alt+S twice quickly only shows the newest summary.
