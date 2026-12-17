# Phase 2: publish "Simple Summary" on the Chrome Web Store

**Goal:** anyone can install the extension from the Chrome Web Store. Each person uses **their own free Gemini API key**:
- It's saved only in their browser.
- It's sent only to Google.
- Their usage never costs you anything, and you never see their key or their text.

The extension already works this way. This phase makes it ready for the store.

**Status (2026-12-17):** plan saved ✓ · icon chosen: **Option A, page** ✓ · PRDs 08–13 written ✓ · tasks 08–12 built ✓ · commit email switched to noreply, repo public, Pages live ✓ · next: you register as a developer and submit (task 13 steps 3–5).

## Decisions made
| Topic | Decision |
|---|---|
| Store name | **Simple Summary**. Google's branding rules don't allow "Google" or "Gemini" in the name without written permission. The description may say it works with Google Gemini™, with the trademark line. |
| Icon | New icon, no sparkle, because the white four-point star looks like Google's Gemini logo. You choose from 3 options in the prototype. |
| Privacy policy home | Make the repo **public** and serve the policy with free GitHub Pages from `docs/`. |
| API keys | Everyone brings their own key. There's no server, no account system and no shared key. |

## What the store requires (from the official docs, read 2026-12-17)
- **Developer account:**
  - A Google account, a verified email, and a publisher name.
  - A one-time registration fee. The docs don't state the amount; the dashboard shows it.
  - Your country must be on the supported list.
  - New publishers can publish at most 2 extensions.
- **Images:**
  - Required: a 128×128 PNG icon (96×96 artwork with 16px of transparent padding) and at least 1 screenshot. Up to 5 are allowed, at 1280×800 or 640×400, full bleed with square corners.
  - Optional: a small promo tile (440×280), which helps the extension appear higher in lists, and a marquee (1400×560).
- **Privacy tab:**
  - A single-purpose statement.
  - A reason for each permission.
  - "No remote code".
  - The data types handled, plus the limited-use certification.
  - A **privacy policy URL**. It's required because the extension handles *website content* (the highlighted text) and *authentication information* (the API key), even though the key is only stored locally.
- **Prominent disclosure inside the extension:** the store description alone isn't enough, so the Settings page must say clearly what gets sent where.
- **Review:** upload the zip in the dashboard → fill in Store listing, Privacy and Distribution → Submit for review. Review time varies. You can also choose to publish later: you get up to 30 days after approval.

## Tasks (one PRD each, written after the icon is chosen)
| # | Task | What changes |
|---|---|---|
| 08 | Rebrand to Simple Summary + new icon | `manifest.json` name, short_name, store-ready description (≤132 chars), `homepage_url`. Card, settings and toolbar titles. `make-icons.ps1` draws the chosen icon, with a 96px artwork + padding version for the store. Tests updated. |
| 09 | In-extension privacy disclosure | A clear box in Settings: "When you press Alt+S, only the text you highlighted is sent to Google Gemini using your key. With a free key, Google may use it to improve its products. Don't summarize private information." Shown on first run, before the key is saved. |
| 10 | Privacy policy + project page | `docs/privacy.html` and a small `docs/index.html` landing page in the same style. Turn on GitHub Pages (main, `/docs`). |
| 11 | Store package | `tools/package.ps1` builds `dist/simple-summary-<version>.zip` with only the runtime files (no tests, docs, prototypes or preview). It checks the zip loads (headless Edge) and lists its contents. |
| 12 | Store listing assets | 5 screenshots at 1280×800 (card result, loading, detailed, nothing selected, settings) made from the real UI. A 440×280 promo tile. `store/listing.md` with copy-paste text for every dashboard field (summary, description, single purpose, permission reasons, data disclosures, test instructions). |
| 13 | Go public + submit | Fix the commit email first (see below) → make the repo public → enable Pages → you register as a developer and upload the zip; I give you each field's text. |

## Before the repo goes public: commit email
Every commit so far shows the author email `gewuerzente2@gmail.com`, and anyone can read it once the repo is public. The fix is to switch to your GitHub "noreply" address and rewrite the history with one force-push, like we did for the author name. I'll ask before doing this.

## What I can't do for you
- Register the developer account and pay the fee. That's tied to your Google account and payment.
- Click **Submit for review** in the dashboard. I prepare the zip, images and every text field so it's just copy and paste.
