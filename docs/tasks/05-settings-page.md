# 05 · Settings page

## Overview
`options.html` is where you paste your Gemini API key, choose the model and choose the summary length. It uses the same light blue + indigo look as the card (see the "Settings page" tab of the prototype).

## Goal
You can set up the extension in under a minute and check that your key works without leaving the page.

## Depends on
01, 02

## Functional requirements
1. **Gemini API key:**
   - A password field with a show/hide eye button.
   - Help text links to `https://aistudio.google.com/apikey`.
2. **Model:** a text field, default `gemini-3.1-flash-lite`. Help text: "Any Gemini model name works, e.g. gemini-3.5-flash".
3. **Summary length:** a two-option pill switch, **Short** (1 paragraph) and **Detailed** (2–3 paragraphs).
4. **Keyboard shortcut:**
   - Shows the **current** shortcut from `chrome.commands.getAll()` as key caps, or "Not set" if Chrome didn't assign one.
   - A **Change shortcut** button opens `chrome://extensions/shortcuts`.
   - It refreshes when you come back to the tab.
5. **Save settings** (also the Enter key):
   - Stores the values in `chrome.storage.local`.
   - Shows "Settings saved ✓". If no key was entered, it shows "Saved. Add an API key to start summarizing."
   - An empty model falls back to the default.
6. **Test key:**
   - Calls `testKey()` with the values currently typed in, even if they aren't saved yet.
   - Shows a spinner while waiting.
   - On success, says "Key works ✓ <model> answered." and adds "Click Save settings to keep it." if there are unsaved changes.
   - On failure, shows the task 02 message in the red error style.
7. The page opens automatically after the first install (task 03).

## Technical details
- `options.js` is an ES module that imports `DEFAULT_MODEL` and `testKey` from `gemini.js`.
- Status messages are set with `textContent`.
- The key is stored in `chrome.storage.local`, not `sync`, so it never leaves this computer except to call Gemini.

## Design specs
Same tokens as task 04. In addition:
- **Panel:** max 560px wide, padding 34px, radius 28px.
- **Inputs:** 50px tall pills with a white 1.5px border. Focus ring `0 0 0 4px rgba(42,23,181,.12)`.
- **Length switch:** the active option uses the indigo gradient.
- **Status pills:** beige for success, `#FBE3E8`/`#8A1634` for errors.

## Out of scope
Several keys or profiles, choosing a reading level (it's fixed to age 11), syncing settings between computers.

## Files
`options.html`, `options.js`, `options.css`

## Acceptance criteria
- [ ] Saved values are still there after closing and reopening the page.
- [ ] The show/hide eye toggles the key between dots and text.
- [ ] Test key with a wrong key shows the "not accepted" message. A real key shows "Key works ✓".
- [ ] The shortcut row shows Alt+S, and updates after you change it and return to the tab.
