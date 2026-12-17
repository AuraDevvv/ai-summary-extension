# 07 · README and end-to-end testing

## Overview
Write the README so anyone can install and use the extension, and run the full test checklist before calling version 1.0.0 done.

## Goal
Someone who has never seen the project can install the extension, add a key and get their first summary by following the README alone. Every item in the checklist below has been checked.

## Depends on
01–06

## Functional requirements
1. **README.md** covers:
   - What it does, with the age-11 summaries and a short example.
   - **Install:** download or clone, `chrome://extensions` → Developer mode → Load unpacked.
   - **Get a Gemini API key** at aistudio.google.com/apikey and paste it in Settings.
   - **Use it:** highlight → Alt+S. Copy, Regenerate, Esc. The toolbar button does the same thing.
   - **Settings:** model, Short/Detailed, and changing the shortcut at `chrome://extensions/shortcuts`.
   - **Privacy:** only the highlighted text is sent to Google Gemini, only when you ask. The key stays in this browser.
   - **Known limits:** `chrome://` pages, the Chrome Web Store and the built-in PDF viewer can't be used. Alt+S may clash with other programs.
   - **Development:** file map, `preview.html`, how to run the unit tests, the regenerate-icons script.
2. **tests/unit-tests.html** runs all unit tests (Gemini client + background flow with fake Chrome APIs) in Chrome and shows PASS/FAIL. It can also run headless.

## End-to-end checklist (manual, in real Chrome with a real key)
1. Load unpacked. There are no errors, and Settings opens on first install.
2. Settings: paste the key → **Test key** → "Key works ✓" → **Save settings**.
3. News article: highlight a paragraph → Alt+S. The card slides in on the left, shows the shimmer, then the summary.
   - The summary reads like it was written for an 11-year-old.
   - It is shorter than the selection.
   - It has no markdown symbols.
4. Copy (paste somewhere to check), Regenerate, ✕, Esc.
5. Detailed length → Save → Alt+S gives 2–3 paragraphs. The text scrolls with the fade, and the buttons stay pinned.
6. A hard text (science or legal page) → the summary is still easy. Optional: Flesch-Kincaid grade 6 or lower.
7. Nothing selected → Alt+S shows "Nothing selected".
8. Wrong key → "not accepted" with **Open Settings**.
9. Text selected in a `<textarea>` gets summarized.
10. github.com (strict CSP) → the card is fully styled.
11. `chrome://extensions` → Alt+S shows the "!" badge and no card.
12. Alt+S twice quickly → only the newest summary shows.
13. Service worker console ("Inspect views" on the extension card) shows no errors.

## Out of scope
Automated browser tests that drive the real extension (Chrome no longer allows loading unpacked extensions from the command line).

## Files
`README.md`, `tests/unit-tests.html`

## Acceptance criteria
- [ ] README written and accurate.
- [ ] Unit tests all pass headless.
- [ ] Checklist items 1–13 checked by you in real Chrome. Results go in this file under "Test results".

## Test results
_Not run yet._
