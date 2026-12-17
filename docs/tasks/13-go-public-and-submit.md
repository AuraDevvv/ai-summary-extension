# 13 · Go public + submit

## Overview
The final steps, several of which need you.

## Steps
1. **Commit email** (needs your OK): rewrite the history so commits use your GitHub noreply address instead of your personal Gmail, then force-push.
2. **Make the repo public** and turn on GitHub Pages (branch `main`, folder `/docs`). Check that both policy URLs load.
3. **You:**
   - Register at the Chrome Web Store developer dashboard: Google account, verified email, publisher name, one-time fee.
   - Your country must be on the supported list.
4. **You:**
   - Add new item → upload `dist/simple-summary-<version>.zip`.
   - Fill in the Store listing, Privacy, Distribution (Public, all regions) and Test instructions tabs, pasting from `store/listing.md`.
   - Upload the images from `store/`.
   - Submit for review.
5. After approval: add the store link to the README and `docs/index.html`.

## Acceptance criteria
- [ ] The store listing is live and installs from the store.
- [ ] Fresh install → Settings opens → key → Alt+S works.
