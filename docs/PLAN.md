# AI Summary Chrome Extension: Plan + Design

## THIS STEP: save the plan + build a clickable design prototype (no extension code yet)
1. **Save the plan** as `C:\Users\hp\github_git\ai-summary-extension\docs\PLAN.md` (the full content of this file).
2. **Prototype design:** `C:\Users\hp\github_git\ai-summary-extension\prototype\design-prototype.html`. It is one standalone HTML file that runs with no API key, and I'll open it in Chrome for you.
   - A fake article page in the screenshot's style (soft blue gradient, indigo headings) with a paragraph already highlighted.
   - The summary card on the **left**, in the light blue + indigo style, with exactly the colors, sizes and font described in the Design section below.
   - A small switcher bar to flip between the 4 states: Loading (shimmer) · Result · No selection · Error / No API key.
   - Working interactions: slide-in animation, Copy ("Copied ✓"), Regenerate (shows loading, then a different sample summary), ✕ and Esc to close, and **Alt+S** to reopen it.
   - A second tab showing the **Settings page** design (API key with show/hide, model field, length setting, Save / Test key).
3. **Stop for your feedback** on the design. After you approve it, the next step is the PRDs per task (below), then the implementation.

**Status (2026-12-17):** plan saved ✓ · prototype approved ✓ · 7 task PRDs written ✓ · all 7 tasks built ✓ · 43/43 unit tests pass ✓ · loads in a Chromium browser with Alt+S assigned ✓ · next: the manual end-to-end checklist in real Chrome with your Gemini key (`docs/tasks/07-readme-and-e2e-testing.md`).

**Phase 2 (Chrome Web Store release as "Simple Summary"):** see [`STORE-RELEASE.md`](STORE-RELEASE.md). Tasks 08–12 done; task 13 (go public + submit) is next.

### Later step (after the design is approved): one PRD per task
Files to write in `C:\Users\hp\github_git\ai-summary-extension\docs\`:
- `PLAN.md`: this whole plan (context, design mockup, file list, verification).
- `tasks/README.md`: the task list in build order, with the dependencies between tasks.
- One PRD file per task, all with the same sections: **Overview · Goal · Depends on · Functional requirements · Technical details · Design specs (UI tasks only) · Out of scope · Files · Acceptance criteria**.

| # | PRD file | Scope | Depends on |
|---|---|---|---|
| 01 | `tasks/01-project-setup-manifest.md` | Folder structure, `manifest.json` (MV3, Alt+S command, permissions, web_accessible_resources, options_page), icon generation script + `icons/*.png` | none |
| 02 | `tasks/02-gemini-api-client.md` | `gemini.js`: request format, age-11 system instruction (see "Summary style"), short/detailed length, input cut-off, 30s timeout, error mapping (400/403/429/network), parsing the response | 01 |
| 03 | `tasks/03-background-service-worker.md` | `background.js`: command listener, selection capture (allFrames + textarea/input), injecting content.js/card.css, loading/result/error messages, regenerate/openOptions, restricted-page handling | 01, 02 |
| 04 | `tasks/04-summary-card-ui.md` | `content.js` + `card.css`: Shadow DOM card on the left, the 4 states, Copy/Regenerate/Close/Esc, slide-in, stats pill, full color/size/font specs + mockup | 01 |
| 05 | `tasks/05-settings-page.md` | `options.html/js/css`: API key (show/hide), model field (default `gemini-3.1-flash-lite`), length setting, Save, Test key, same light blue + indigo look | 01, 02 |
| 06 | `tasks/06-design-preview-page.md` | `preview.html`: shows all 4 card states with sample text, no API key needed | 04 |
| 07 | `tasks/07-readme-and-e2e-testing.md` | `README.md` (setup, Gemini key, load unpacked, changing the shortcut, known limits) + the end-to-end test checklist from Verification | 01–06 |

After you approve this plan, I write only these docs. Building the code from the PRDs is the next step, when you ask for it.

## Context
You want a Chrome extension that works like this: highlight text on any page, press **Alt+S**, and get an AI summary (one paragraph or more) from **Google Gemini**. The summary shows in a card on the **left side** of the screen. The card copies the **light blue + indigo** look of your screenshot: soft blue gradient, deep indigo text, rounded pill buttons, beige pill tag. Every summary is written so an **11-year-old** can understand it.

**Model note:** Gemini has no plain "3.1 Flash" text model. The closest one is **`gemini-3.1-flash-lite`**, so that is the default. The model name is a text field in Settings, so you can switch to `gemini-3.5-flash`, etc. without changing any code.

---

## Summary style: written for 11-year-olds
Every summary must be easy for an **11-year-old** to understand, whatever the page is about (news, science, law, a recipe…). The length (Short / Detailed) still comes from Settings.

**Rules sent to Gemini:** this is the `system_instruction` in `gemini.js`. It is kept in one constant, so the reading level is easy to change later.
```
You summarize text so that an 11-year-old can easily understand it.
- Use short sentences (about 8–15 words) and everyday words a 5th or 6th grader knows.
- If a hard or technical word is needed, explain it in simple words right after it,
  for example: "photosynthesis (how plants make food from sunlight)".
- Keep every important fact correct. Never add facts that are not in the text.
- Use a friendly, clear tone, and talk to the reader as "you" when it fits.
  Use at most one simple everyday comparison, and only if it makes the idea clearer.
- If the text is about upsetting or grown-up topics, describe them calmly and plainly,
  without graphic details.
- Write plain paragraphs only: no headings, lists, bold text or markdown.
- Write in the same language as the text.
- Always make the summary shorter than the original text. If the text is short, write less.
- Length (Short):    exactly 1 paragraph, about 60–100 words.
  Length (Detailed): 2–3 short paragraphs, about 100–200 words in total.
```

**Before / after** (from the prototype):
| | Text | Reading level |
|---|---|---|
| Highlighted paragraph | "Researchers call it the spacing effect. When you review material in short sessions spread across several days, your brain has to work a little harder to recall it each time…" | Grade 10.8 |
| Summary | "This text is about a learning trick called the spacing effect. It means you study a little bit each day, not all at once. Every time you practice, your brain has to work to remember. That work makes the memory stronger…" | Grade 4.1 |

**Target:** Flesch-Kincaid grade 6 or lower (an 11-year-old is in about grade 5–6). All 5 sample summaries in the prototype score between 4.1 and 5.2.

---

## Design: the summary card

Position: fixed to the **left edge** (24px from left, 24px from top). It is 380px wide and up to 75% of the screen tall. If the summary is long, only the summary text scrolls. The word-count pill and the buttons stay pinned at the bottom, and the text fades out at its bottom edge while there is more to read. It slides in from the left. It sits above everything on the page and lives in a Shadow DOM, so website CSS can't change how it looks.

```
 SCREEN
┌──────────────────────────────────────────────────────────────────────┐
│ ╭──────────────────────────────────────╮                             │
│ │  ✦  AI Summary                    ✕  │  ← indigo #1E0F6B, 20px bold│
│ │  ──────────────────────────────────  │    thin X close (like the   │
│ │                                      │    gold popup's X)          │
│ │  This text is about the German       │  ← written for an 11-year-  │
│ │  Method. It is an easy way to learn  │    old: short, simple words │
│ │  to read the Qur'an. You learn with  │  ← indigo body text, 15px,  │
│ │  short lessons and word patterns.    │    line-height 1.65         │
│ │  You can start with a free starter   │      (rest of the web page  │
│ │  pack...                             │       stays visible here)   │
│ │                                      │                             │
│ │  ╭────────────────────────────────╮  │                             │
│ │  │ 142 words → 38 words · 2.1s    │  │  ← beige pill #EDE3C4       │
│ │  ╰────────────────────────────────╯  │    (like "Start Your        │
│ │                                      │     Journey" bar)           │
│ │  ╭━━━━━━━━━━━━╮  ╭──────────────╮    │                             │
│ │  ┃   Copy     ┃  │  Regenerate  │    │  ← indigo filled pill  +    │
│ │  ╰━━━━━━━━━━━━╯  ╰──────────────╯    │    white outline pill       │
│ ╰──────────────────────────────────────╯                             │
│   ↑ card bg: gradient #E6EFFB → #C7DAF2, white 1px border,           │
│     radius 28px, soft indigo shadow, backdrop blur                   │
└──────────────────────────────────────────────────────────────────────┘
```

**States**
| State | What shows |
|---|---|
| Loading | Header plus 4 shimmering skeleton lines in pale indigo. The beige pill says "Summarizing…" |
| Result | Summary paragraphs, stats pill, Copy / Regenerate buttons |
| No selection | Short message: "Highlight some text first, then press Alt+S" |
| No API key / error | Error text plus an indigo **Open Settings** pill button |

**Interactions:** Copy shows "Copied ✓" for 1.5s. Regenerate re-runs the request. ✕ or **Esc** closes the card. Pressing Alt+S again replaces the card with a new summary.

**Colors (from the screenshot):** indigo `#1E0F6B`, button gradient `#1E0F6B → #2A17B5`, page blue `#C7DAF2`, beige `#EDE3C4`, white outline `#FFFFFF` on `rgba(255,255,255,.6)`. Font: system sans (`"Segoe UI", Inter, system-ui`). No remote fonts, so the card still works on sites with strict CSP.

**Settings page:** uses the same look. It has fields for the API key (password field with show/hide), the model name (default `gemini-3.1-flash-lite`) and summary length (Short: 1 paragraph / Detailed: 2–3 paragraphs), plus a Save pill button and a "Test key" button.

---

## Files to create
Folder: `C:\Users\hp\github_git\ai-summary-extension\`

| File | Purpose |
|---|---|
| `manifest.json` | Manifest V3. `commands.summarize-selection` with `suggested_key` **Alt+S**. Permissions: `activeTab`, `scripting`, `storage`. `host_permissions`: `https://generativelanguage.googleapis.com/*`. `options_page`, icons. |
| `background.js` | Service worker. On the command: (1) `chrome.scripting.executeScript` (allFrames) reads the selection, including selections inside `<textarea>`/`<input>`. (2) It injects `content.js` + `card.css` into the active tab. (3) It sends a "loading" message, calls Gemini, then sends "result" or "error". It also handles "regenerate" and "openOptions" messages from the card. |
| `gemini.js` | Imported by `background.js`. `summarize(text, {apiKey, model, length})` sends a `POST` to `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` with the `x-goog-api-key` header, `system_instruction` (the age-11 rules from "Summary style": simple words, short sentences, hard words explained, plain prose, 1 vs 2–3 paragraphs, same language as the input) and `contents`. It reads `candidates[0].content.parts[].text`, shows clear error messages for 400/403/429, cuts input off at about 30k characters, and times out after 30s. |
| `content.js` | Builds the card inside a closed Shadow DOM, with guards against injecting it twice. Handles all four states, the Copy/Regenerate/Close/Esc actions and the slide-in animation. Inserts text with `textContent` only, never raw HTML, so the summary text can't inject code. |
| `card.css` | All card styles (the design above), loaded into the shadow root through `web_accessible_resources`. |
| `options.html` / `options.js` / `options.css` | Settings page. Saves to `chrome.storage.local`, and "Test key" sends a tiny request. |
| `icons/icon16.png`, `icon48.png`, `icon128.png` | Simple indigo circle with a ✦ spark, generated with a small PowerShell/System.Drawing script. |
| `preview.html` | Standalone page that shows the card in all four states with sample text, so you can check the design in a browser without an API key. |
| `README.md` | How to get a Gemini API key, load the extension, and change the shortcut. |

**Why load the code only when you press Alt+S, instead of a content script on every page:** with `activeTab`, the extension only touches a tab when you press Alt+S. There's no "read all your data on all websites" warning, and nothing runs on pages you don't summarize.

**Known limits (to note in the README):** extensions can't run on `chrome://` pages or the Chrome Web Store. Built-in PDF viewer selections may not be readable. If another extension or Chrome already uses Alt+S, set the shortcut manually at `chrome://extensions/shortcuts`.

---

## Verification
1. Open `preview.html` in Chrome and check the design and all four states.
2. Load the extension: `chrome://extensions` → Developer mode → **Load unpacked** → choose the `ai-summary-extension` folder. Make sure there are no errors and that Alt+S appears at `chrome://extensions/shortcuts`.
3. In Settings, paste your Gemini key (from aistudio.google.com) and click **Test key**. It should report success.
4. On a news article: highlight a paragraph and press Alt+S. The card should slide in on the left, show the loading state, then the summary. The summary should read like it was written for an 11-year-old: short sentences, everyday words, hard words explained in brackets. Then test Copy, Regenerate, ✕ and Esc.
5. Reading level: summarize a hard text, like a science or legal page. The summary should still be easy to read. To measure it, paste it into any Flesch-Kincaid readability checker and aim for grade 6 or lower.
6. Edge cases:
   - Press Alt+S with nothing selected. You should get the "No selection" message.
   - Use a wrong key. You should get the error with an Open Settings button.
   - Select text in a textarea.
   - Select text on a site with strict CSP (e.g. github.com).
   - Switch to Detailed length. You should get 2–3 paragraphs.
7. Look for errors in the service worker console (the "Inspect views" link on the extension card).
