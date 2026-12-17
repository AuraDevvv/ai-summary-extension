# Build tasks

The extension is built in 7 tasks. Each one has its own PRD (product requirements document) in this folder. The full plan and the approved design are in [`../PLAN.md`](../PLAN.md).

| # | Task | PRD | Depends on | Status |
|---|---|---|---|---|
| 01 | Project setup and manifest | [01-project-setup-manifest.md](01-project-setup-manifest.md) | none | Done |
| 02 | Gemini API client | [02-gemini-api-client.md](02-gemini-api-client.md) | 01 | Done |
| 03 | Background service worker | [03-background-service-worker.md](03-background-service-worker.md) | 01, 02 | Done |
| 04 | Summary card UI | [04-summary-card-ui.md](04-summary-card-ui.md) | 01 | Done |
| 05 | Settings page | [05-settings-page.md](05-settings-page.md) | 01, 02 | Done |
| 06 | Design preview page | [06-design-preview-page.md](06-design-preview-page.md) | 04 | Done |
| 07 | README and end-to-end testing | [07-readme-and-e2e-testing.md](07-readme-and-e2e-testing.md) | 01–06 | Done (manual checklist needs your API key) |
| 08 | Rebrand to Simple Summary + new icon | [08-rebrand-and-icon.md](08-rebrand-and-icon.md) | 01–07 | Done |
| 09 | Privacy notice in the extension | [09-privacy-disclosure.md](09-privacy-disclosure.md) | 05, 08 | Done |
| 10 | Privacy policy + project page | [10-privacy-policy-site.md](10-privacy-policy-site.md) | 08, 09 | Done (goes online in 13) |
| 11 | Store package (zip) | [11-store-package.md](11-store-package.md) | 08 | Done |
| 12 | Store listing assets | [12-store-listing-assets.md](12-store-listing-assets.md) | 08, 09 | Done |
| 13 | Go public + submit | [13-go-public-and-submit.md](13-go-public-and-submit.md) | 08–12 | Steps 1–2 done (email, public, Pages); 3–5 need you |

**Build order:** 01 → 02 → 03 and 04 (either order) → 05 → 06 → 07. Phase 2 (Chrome Web Store, see [`../STORE-RELEASE.md`](../STORE-RELEASE.md)): 08 → 09 → 10 → 11 → 12 → 13.

## How the pieces talk to each other

```
 You press Alt+S (or click the toolbar button)
        │
        ▼
 background.js ──1. read the selection (all frames)──▶ the web page
        │      ──2. inject content.js (the card)─────▶ the web page
        │      ──3. "loading" message ───────────────▶ card shows the shimmer
        │
        ├──4. summarize(text) ──▶ gemini.js ──▶ Gemini API
        │
        └──5. "result" or "error" message ──────────▶ card shows the summary

 card ──"regenerate" / "openOptions"──▶ background.js
 options page (Settings) ──chrome.storage.local──▶ background.js reads the key, model and length
```

## Shared decisions (apply to every task)
- **Reading level:** every summary is written so an 11-year-old can understand it (see "Summary style" in the plan).
- **No Claude attribution** in commits or pull requests.
- **Security:** summary text and page text are always inserted with `textContent`, never as HTML. The API key stays in `chrome.storage.local` on this computer and is only sent to `generativelanguage.googleapis.com`.
- **Permissions stay small:** `activeTab`, `scripting`, `storage`, plus the Gemini host. The extension only touches a page when you press Alt+S or click its button.
