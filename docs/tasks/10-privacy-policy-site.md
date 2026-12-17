# 10 · Privacy policy + project page (GitHub Pages)

## Overview
The store needs a public privacy policy URL. The repo becomes public, and GitHub Pages serves the `docs/` folder.

## Goal
`https://<user>.github.io/<repo>/privacy.html` and a short project page are online, in the extension's light blue + indigo style.

## Depends on
08, 09.

## Functional requirements
1. `docs/privacy.html`, a plain-language policy with a "last updated" date:
   - What data is handled: the highlighted text, the API key, and settings (model, length).
   - When and where each is sent: text and key go to Google Gemini only, on your action. Settings stay in `chrome.storage.local`.
   - What is **not** done: no collection by the developer, no analytics, no ads, no selling or sharing, no remote code.
   - The Google free-tier note, with links to Google's privacy policy and the Gemini API terms.
   - How to delete everything: remove the extension.
   - A contact: the GitHub issues page.
2. `docs/index.html`: name, icon, one-line pitch, install link (the store link, added once it's live), how to get a key, link to the policy.
3. `docs/.nojekyll`, so Pages serves the files as they are.
4. Both pages are self-contained (no remote fonts or scripts) and readable on a phone.

## Out of scope
A custom domain.

## Files
`docs/privacy.html`, `docs/index.html`, `docs/.nojekyll`, `docs/assets/icon128.png`

## Acceptance criteria
- [ ] Both pages open from disk and look right in a screenshot.
- [ ] After going public (task 13), both URLs load over HTTPS.
