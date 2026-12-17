# 09 · Privacy notice in the extension

## Overview
The Chrome Web Store's user-data policy needs a clear notice **inside the extension** saying what data is sent where; the store description doesn't count. Free Gemini keys also let Google use what you send to improve its products, so people should know this before they summarize something private.

## Goal
Before someone saves a key, they can see, in plain words, what happens to the text they highlight and to their key.

## Depends on
05, 08.

## Functional requirements
1. A "How your data is used" box on the Settings page, between the heading and the form. It's always visible, in the light beige style.
   - **What is sent:** only the text you highlight, and only when you press the shortcut, click the toolbar button, or click Regenerate.
   - **Where:** straight to Google Gemini (`generativelanguage.googleapis.com`) using your key. Nothing goes to the developer or to any other server.
   - **Your key:** saved only in this browser.
   - **Free keys:** Google may use the text to improve its products, so don't summarize passwords or private, medical or work information. Paid keys aren't used this way.
   - A link to the full privacy policy (GitHub Pages).
2. The notice uses short sentences, like the summaries.
3. Nothing else changes: no extra clicks or checkboxes. Highlighting text and pressing the shortcut is already a clear action by the user.

## Out of scope
Analytics, telemetry, accounts. The extension has none, and the policy says so.

## Files
`options.html`, `options.css`

## Acceptance criteria
- [ ] The notice is visible without scrolling on a 1280 × 800 screen.
- [ ] The privacy policy link opens the policy page.
