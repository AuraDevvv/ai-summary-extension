# 03 · Background service worker

## Overview
`background.js` is the extension's coordinator. When you press Alt+S it reads your selection, puts the card on the page, asks Gemini for the summary, and sends the result to the card.

## Goal
Alt+S on any normal web page shows the card in its loading state right away, then the summary or a clear error. Pages Chrome doesn't allow extensions on fail quietly with a "!" badge instead of breaking.

## Depends on
01, 02

## Functional requirements
1. Listens for the `summarize-selection` command (Alt+S) and for clicks on the toolbar button. Both start the same flow.
2. **Reading the selection**
   - Runs a small function in **every frame** of the tab (`allFrames: true`), so text selected inside an iframe also works. If that fails, it retries in the main frame only.
   - Reads selections inside `<textarea>` and text `<input>` fields as well as normal page text.
   - Picks the frame that has focus, then the main frame, then the longest selection.
   - Tidies whitespace: non-breaking spaces become spaces, runs of spaces collapse, and at most one blank line is kept between paragraphs.
3. **Injecting the card:** injects `content.js` into the main frame. It's safe to inject again because the card ignores a second copy.
4. **Flow**
   - Nothing selected → sends the `empty` state, including the current shortcut text (e.g. "Alt+S").
   - Text selected → sends `loading` right away, calls `summarize()`, then sends `result` (paragraphs, word counts, seconds, model, truncated) or `error` (code and message).
5. **Card requests:** `ais:regenerate` (with the original text) runs the flow again. `ais:openOptions` opens Settings. Every message is answered with `{ ok: true }`.
6. **Pages Chrome blocks** (`chrome://`, the Chrome Web Store, the built-in PDF viewer, other extensions' pages): shows a red "!" badge on the toolbar button with the title "AI Summary can't run on this page", and clears it after 5 seconds.
7. **First install** opens the Settings page so you can paste your API key.

## Technical details
- Settings are read from `chrome.storage.local` on every run: `{ apiKey: "", model: "gemini-3.1-flash-lite", length: "short" }`.
- **Messages to the card** go to frame 0 only, via `chrome.tabs.sendMessage(tabId, msg, { frameId: 0 })`:

| `state` | Extra fields |
|---|---|
| `loading` | `id`, `input`, `inputWords`, `model`, `length` |
| `result` | `id`, `paragraphs[]`, `inputWords`, `outputWords`, `seconds`, `model`, `truncated` |
| `empty` | `id`, `shortcut` |
| `error` | `id`, `code`, `message`, `model` |

  Every message has `type: "ais:state"`.
- Each run gets a new `id` (`crypto.randomUUID()`). The card only accepts `result`/`error` for the latest `loading` id, so pressing Alt+S twice quickly never shows an old answer.
- The flow doesn't depend on any memory in the service worker: the card sends the text back with `regenerate`. This matters because Chrome stops idle service workers after about 30 seconds.

## Out of scope
Context menu entry, summarizing a whole page with no selection, history of past summaries.

## Files
`background.js`, `tests/unit-tests.html` (the background part, run against fake Chrome APIs)

## Acceptance criteria
- [ ] With a fake Chrome API and a fake Gemini, Alt+S sends `loading` then `result` to frame 0, with matching ids and correct word counts.
- [ ] Nothing selected sends `empty` with the shortcut text.
- [ ] No API key sends `error` with code `NO_KEY`.
- [ ] A blocked page sets the "!" badge and sends nothing.
- [ ] A selection in a focused iframe wins over a stale selection in the main page.
- [ ] `ais:regenerate` runs a new summary with a new id.
