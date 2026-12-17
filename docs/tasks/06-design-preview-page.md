# 06 · Design preview page

## Overview
`preview.html` shows the **real** card (the actual `content.js` and `card.css`, not a copy) on a sample article. A small fake version of the Chrome API feeds it sample states. It is the quickest way to check the design after any change, with no API key and no extension install.

## Goal
Open `preview.html` straight from the folder in Chrome and click through every state of the real card.

## Depends on
04

## Functional requirements
1. A sample article (the spacing-effect text from the prototype) with one paragraph pre-selected.
2. A control bar at the bottom with these buttons: **Loading**, **Result (short)**, **Result (detailed)**, **No selection**, **Error: no key**, **Error: rate limit**.
3. **Alt+S** on the page works like the real extension: highlighted text goes loading → sample result (about 1.2s), and no highlight shows "Nothing selected".
4. **Regenerate** and **Try again** inside the card show loading, then the next sample summary.
5. **Open Settings** shows a small note that it would open the Settings page.
6. All sample summaries are written at the age-11 level (the same texts as the prototype, grade 4–5).

## Technical details
- A fake `window.chrome` is defined **before** `content.js` loads:
  - `runtime.getURL(path)` returns the path.
  - `runtime.onMessage.addListener` keeps the card's listener.
  - `runtime.sendMessage` gives the card's requests to the preview script.
- The preview sends `ais:state` messages exactly like `background.js`, so it exercises the same code path.
- When the page is opened from a file, `fetch('card.css')` is blocked, so `content.js` uses its `<link>` fallback. This also tests the fallback.
- Deep links for screenshots: `preview.html?state=loading|result|detailed|empty|error|ratelimit`.

## Out of scope
Settings page preview (open `options.html` in the loaded extension instead), real Gemini calls.

## Files
`preview.html`

## Acceptance criteria
- [ ] Opening the file shows the styled card, with no console errors.
- [ ] Every control bar button shows its state. Headless screenshots match the prototype.
- [ ] Regenerate cycles through different sample summaries.
