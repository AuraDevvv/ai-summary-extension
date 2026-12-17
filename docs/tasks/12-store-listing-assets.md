# 12 · Store listing assets

## Overview
Images and text for the Chrome Web Store dashboard, made from the real UI so they match what users get.

## Goal
A `store/` folder with everything the dashboard asks for, ready to upload or paste.

## Depends on
08, 09.

## Functional requirements
1. Five screenshots, 1280 × 800 PNG, full bleed:
   1. A summary on an article (short).
   2. A detailed summary (2–3 paragraphs).
   3. Loading.
   4. Settings page with the privacy notice.
   5. "Highlight some text first".
2. A small promo tile, 440 × 280 PNG: icon, name and "Summaries anyone can read".
3. Optionally a marquee, 1400 × 560 PNG.
4. `store/listing.md` with copy-paste text for every dashboard field:
   - name, summary (≤ 132 characters), detailed description (with "Works with Google Gemini™" and the trademark line), category, language
   - single purpose
   - a reason for each permission (`activeTab`, `scripting`, `storage`, the Gemini host)
   - remote code: No
   - data usage: website content + authentication information, with the 3 certifications
   - privacy policy URL
   - test instructions for the reviewer
5. `tools/make-store-images.ps1` makes the images again with headless Chrome from `store/shots.html`, a page that renders each scene at the exact size.

## Files
`store/*.png`, `store/listing.md`, `store/shots.html`, `tools/make-store-images.ps1`

## Acceptance criteria
- [ ] Every PNG has the exact required pixel size.
- [ ] The listing summary is 132 characters or fewer. There's no "Gemini" or "Google" in the name.
