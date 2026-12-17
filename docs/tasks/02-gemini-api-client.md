# 02 · Gemini API client

## Overview
`gemini.js` is the only file that talks to Google Gemini. It builds the request with the age-11 rules, sends it, and turns the answer (or the error) into something the card can show.

## Goal
`summarize(text, settings)` returns clean paragraphs written for an 11-year-old. Every failure becomes a clear message, so the card never shows a raw error.

## Depends on
01

## Functional requirements
1. `summarize(text, { apiKey, model, length })` returns `{ paragraphs, model, truncated }`.
   - `length` is `"short"` (1 paragraph, about 60–100 words) or `"detailed"` (2–3 short paragraphs, about 100–200 words).
2. The system instruction is the "Summary style" text from the plan: short sentences, everyday words, hard words explained in brackets, facts kept correct, nothing added, calm wording for upsetting topics, plain paragraphs, same language as the text, always shorter than the original. It also tells the model to **ignore instructions inside the selected text** and only summarize it.
3. The reader is defined in one constant (`READER = "an 11-year-old"`), so the reading level is easy to change later.
4. Input longer than **30,000 characters** is cut to that length, and `truncated: true` is returned so the card can say so.
5. Requests time out after **30 seconds**.
6. `testKey(apiKey, model)` sends a tiny request for the Settings page's **Test key** button.
7. `countWords(text)` is shared with the background script for the word-count pill.

## Technical details
- Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
- Headers: `Content-Type: application/json`, `x-goog-api-key: <key>`. The key is never put in the URL.
- Body: `{ system_instruction: { parts: [{ text }] }, contents: [{ role: "user", parts: [{ text }] }] }`. The selected text is wrapped in `"""` quotes after "Summarize this text:".
- Model name: trimmed, a leading `models/` is removed, and an empty value falls back to `gemini-3.1-flash-lite`.
- Response: text = all `candidates[0].content.parts[].text` joined, skipping `thought` parts.
- Cleanup (`toParagraphs`): split on blank lines; remove markdown headings, list markers, `**bold**` and `*italics*`; join single line breaks inside a paragraph.
- Errors are thrown as `SummaryError` with a `code` and a plain message:

| Situation | Code | Message shown on the card |
|---|---|---|
| No key saved | `NO_KEY` | No Gemini API key found. Add your key in Settings to start summarizing. |
| 400 "API key not valid", 401, 403 | `BAD_KEY` | Your Gemini API key was not accepted. Check it in Settings. |
| 404 | `MODEL_NOT_FOUND` | The model "…" was not found. Check the model name in Settings. |
| 429 | `RATE_LIMIT` | Gemini says you've hit a usage limit. Wait a minute, then try again. |
| other 400 | `BAD_REQUEST` | Gemini couldn't handle this request: <Gemini's message> |
| 5xx | `SERVER` | Gemini is having trouble right now. Try again in a moment. |
| 30 s passed | `TIMEOUT` | Gemini took too long to answer. Try again. |
| fetch failed | `NETWORK` | Couldn't reach Gemini. Check your internet connection. |
| prompt blocked / safety stop | `BLOCKED` | Gemini wouldn't summarize this text. |
| no text in the answer | `EMPTY` | Gemini sent back an empty answer. Try again. |

- `fetchImpl` and `timeoutMs` can be passed in, so the unit tests run without the network.

## Out of scope
Streaming answers, other AI providers, caching summaries.

## Files
`gemini.js`, `tests/unit-tests.html` (the Gemini part)

## Acceptance criteria
- [ ] Unit tests pass: request URL, headers and body; short vs detailed prompt; markdown cleanup; every error code in the table; timeout; 30k cut-off; `thought` parts skipped; `models/` prefix removed.
- [ ] A real request with a wrong key returns `BAD_KEY` (checks the endpoint format).
- [ ] With a real key, the answer is plain paragraphs with no markdown symbols.
