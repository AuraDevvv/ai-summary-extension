# Simple Summary (Chrome extension)

Highlight text on any web page, press **Alt+S**, and get a short summary from Google Gemini, **written so an 11-year-old can understand it**. The summary appears in a card on the left side of the screen.

> **Highlighted:** "Researchers call it the spacing effect. When you review material in short sessions spread across several days, your brain has to work a little harder to recall it each time…" (reading level: grade 10.8)
>
> **Summary:** "This text is about a learning trick called the spacing effect. It means you study a little bit each day, not all at once. Every time you practice, your brain has to work to remember. That work makes the memory stronger…" (reading level: grade 4.1)

## Install
**From the Chrome Web Store:** coming soon. The link will be here once the listing is approved.

**From this folder** (developer mode):
1. Download this repository (green **Code** button → **Download ZIP**, then unzip it) or clone it.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `ai-summary-extension` folder.
5. The Settings page opens by itself. Keep it open for the next step.

## Get a Gemini API key
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and sign in with a Google account.
2. Click **Create API key** and copy it.
3. Paste it into **Gemini API key** on the Settings page, click **Test key**, then **Save settings**.

You can open Settings again later: right-click the Simple Summary toolbar icon → **Options**.

## Use it
1. Highlight some text on a page. Text inside text boxes works too.
2. Press **Alt+S**, or click the Simple Summary button in the toolbar.
3. The card slides in on the left. Then:
   - **Copy** copies the summary.
   - **Regenerate** writes a new version.
   - **✕** or **Esc** closes the card.

## Settings
| Setting | What it does |
|---|---|
| Gemini API key | Your key. It is stored only in this browser. |
| Model | Default `gemini-3.1-flash-lite`. Any Gemini model name works, e.g. `gemini-3.5-flash`. |
| Summary length | **Short**: 1 paragraph. **Detailed**: 2–3 paragraphs. |
| Keyboard shortcut | Shows the current shortcut. **Change shortcut** opens `chrome://extensions/shortcuts`. |

Summaries always follow the same rules:
- Short sentences and everyday words.
- Hard words explained in brackets.
- No made-up facts.
- Always shorter than what you highlighted.
- Calm wording for upsetting topics.
- Written in the same language as the text.

## Privacy
- Only the text you highlight is sent, only when you press Alt+S or the toolbar button, and only to Google's Gemini API (`generativelanguage.googleapis.com`).
- Your API key is kept in `chrome.storage.local` on this computer and goes only to Gemini.
- The extension can't read pages on its own. It uses Chrome's `activeTab` permission, which gives access to a tab only when you press the shortcut or click the button there.
- With a **free** Gemini key, Google may use the text to improve its products, so don't summarize private information. Paid keys aren't used this way.
- Full policy: [auradevvv.github.io/ai-summary-extension/privacy.html](https://auradevvv.github.io/ai-summary-extension/privacy.html)

## Known limits
- Chrome doesn't let extensions run on `chrome://` pages, the Chrome Web Store, or the built-in PDF viewer. There, the toolbar icon shows a red **!** for a few seconds instead of the card.
- If another program already uses **Alt+S**, Chrome may not assign it. Set a different shortcut at `chrome://extensions/shortcuts`, or use the toolbar button.
- Very long selections are cut to 30,000 characters. The card tells you when that happens.
- If you reload or update the extension, refresh any page that already shows a card.

## Development

| File | What it is |
|---|---|
| `manifest.json` | Extension manifest (Manifest V3), with the Alt+S command and permissions |
| `background.js` | Service worker: reads the selection, injects the card, calls Gemini |
| `gemini.js` | Gemini API client: the age-11 prompt, request, errors, answer cleanup |
| `content.js`, `card.css` | The summary card (closed Shadow DOM, no `innerHTML`) |
| `options.html/.js/.css` | Settings page |
| `preview.html` | The real card with sample data, so you can check the design without the extension |
| `tests/` | Unit tests (Gemini client, background flow, card) with a tiny browser test runner |
| `tools/run-tests.ps1` | Runs the unit tests in headless Chrome |
| `tools/make-icons.ps1` | Rebuilds the icons in `icons/` |
| `prototype/` | The approved clickable design prototype |
| `docs/` | The plan (`PLAN.md`, `STORE-RELEASE.md`), one PRD per task (`docs/tasks/`), and the GitHub Pages site (`index.html`, `privacy.html`) |
| `store/` | Chrome Web Store images and `listing.md` (text for every dashboard field) |
| `tools/package.ps1` | Builds the store zip in `dist/` |
| `tools/make-store-images.ps1` | Remakes the store screenshots and promo tiles |

```powershell
# Run all unit tests (prints PASS/FAIL, exit code 0 when everything passes)
powershell -ExecutionPolicy Bypass -File tools\run-tests.ps1

# Rebuild the icons
powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1

# Build the Chrome Web Store zip (dist\simple-summary-<version>.zip)
powershell -ExecutionPolicy Bypass -File tools\package.ps1

# Remake the store screenshots and promo tiles (needs Chrome and Edge)
powershell -ExecutionPolicy Bypass -File tools\make-store-images.ps1
```

To check the card's design, open `preview.html` straight from the folder in Chrome. Use the bar at the bottom to switch between states, or highlight text and press Alt+S.

After changing code, click the reload icon on the extension's card at `chrome://extensions`, then refresh the page you're testing on.
