# Chrome Web Store listing: copy and paste

Upload `dist/simple-summary-<version>.zip` (made by `tools\package.ps1`). Then fill in each dashboard tab with the text below.

---

## Store listing tab

**Name** (comes from the manifest): `Simple Summary`

**Summary** (comes from the manifest, 118 of 132 characters):
```
Highlight text, press Alt+S, and get a short summary that an 11-year-old can understand. Uses your own Gemini API key.
```

**Description:**
```
Long article? Hard words? Highlight the text, press Alt+S, and Simple Summary writes a short summary that an 11-year-old can understand.

HOW IT WORKS
1. Highlight text on any web page (text boxes work too).
2. Press Alt+S, or click the Simple Summary button in the toolbar.
3. A card slides in on the left with your summary.

WHAT YOU GET
• Short sentences and everyday words.
• Hard words explained in brackets, like "photosynthesis (how plants make food from sunlight)".
• Short (1 paragraph) or Detailed (2–3 paragraphs) summaries.
• Always shorter than the text you highlighted, and in the same language.
• Copy and Regenerate buttons. Esc closes the card.

USES YOUR OWN FREE GEMINI KEY
Simple Summary works with Google Gemini™. Get a free API key at aistudio.google.com/apikey, paste it into Settings, and you're ready. Free keys have daily limits set by Google.

PRIVACY
• Only the text you highlight is sent, and only when you ask for a summary.
• It goes straight to Google Gemini with your key. Nothing is sent to the developer.
• Your key is saved only in your browser. No accounts, no tracking, no ads.
• With a free key, Google may use the text to improve its products, so don't summarize private information.
Privacy policy: https://auradevvv.github.io/ai-summary-extension/privacy.html

Can't use Alt+S? Change the shortcut at chrome://extensions/shortcuts, or click the toolbar button.

Google and Gemini are trademarks of Google LLC. Simple Summary is not made by or affiliated with Google.
```

**Category:** Productivity → Tools. Education also fits; pick whichever the dashboard offers that's closest.

**Language:** English

**Graphic assets** (all in `store/`):
| Field | File | Size |
|---|---|---|
| Store icon | comes from the zip (`icons/icon128.png`) | 128×128 |
| Screenshots | `screenshot-1.png` … `screenshot-5.png` (upload in this order) | 1280×800 |
| Small promo tile | `promo-small.png` | 440×280 |
| Marquee promo tile | `promo-marquee.png` | 1400×560 |

**Official URL:** none. **Homepage URL:** `https://auradevvv.github.io/ai-summary-extension/` · **Support URL:** `https://github.com/AuraDevvv/ai-summary-extension/issues`

**Mature content:** No

---

## Privacy tab

**Single purpose:**
```
Summarize text that the user highlights on a web page, in simple language an 11-year-old can understand, using the user's own Google Gemini API key.
```

**Permission justifications:**

`activeTab`
```
Lets the extension read the text the user highlighted, only in the tab where the user pressed the shortcut (Alt+S) or clicked the toolbar button. Nothing runs on other tabs or in the background.
```

`scripting`
```
Used right after the user presses the shortcut or clicks the toolbar button: one small function reads the highlighted text, and the summary card (content.js) is injected into that same tab to show the result. No scripts run on pages the user doesn't ask to summarize.
```

`storage`
```
Saves the user's settings in chrome.storage.local on their own computer: their Gemini API key, the model name and the summary length (short or detailed).
```

Host permission `https://generativelanguage.googleapis.com/*`
```
This is Google's Gemini API. The highlighted text and the user's own API key are sent here to write the summary, only when the user asks for one. It's the only server the extension talks to.
```

**Remote code:** `No, I am not using remote code.`

**Data usage:** tick these data types:
- ☑ **Authentication information**: the user's own Gemini API key. It's stored locally and sent only to Google's Gemini API.
- ☑ **Website content**: the text the user highlights. It's sent to Google's Gemini API only when the user asks for a summary.

Leave every other type unticked: no personal info, health, financial, communications, location, web history or user activity.

Tick all three certifications:
- ☑ I do not sell or transfer user data to third parties, outside of the approved use cases.
- ☑ I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- ☑ I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** `https://auradevvv.github.io/ai-summary-extension/privacy.html`

---

## Distribution tab
- **Payments:** Free
- **Visibility:** Public. Choose Unlisted instead if you want only people with the link to find it at first.
- **Regions:** All regions

---

## Test instructions tab (only reviewers see this)
Reviewers need a working Gemini key to test summaries. **Make a separate key just for review** at aistudio.google.com/apikey, paste it where shown below, and delete that key once the extension is approved.

```
Simple Summary needs a Google Gemini API key. A test key for this review:
<PASTE A REVIEW-ONLY KEY HERE>

1. After installing, the Settings page opens. Paste the key, click "Test key" (it should say "Key works ✓"), then "Save settings".
2. Open any article (for example a Wikipedia page), highlight a paragraph, and press Alt+S (or click the Simple Summary toolbar button).
3. A card appears on the left with a simple summary. Try Copy, Regenerate, the ✕ button and Esc.
4. Press Alt+S with nothing highlighted: the card explains what to do.
5. In Settings, switch Summary length to "Detailed" for 2–3 paragraphs.
Without a key, the card says "No Gemini API key found" and offers an Open Settings button.
```
