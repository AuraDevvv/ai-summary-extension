# 11 · Store package (zip)

## Overview
The store takes a zip with `manifest.json` at its root. It should contain only what the extension needs to run.

## Goal
One command builds `dist/simple-summary-<version>.zip`, ready to upload.

## Depends on
08.

## Functional requirements
1. `tools/package.ps1`:
   - Reads the version from `manifest.json`.
   - Copies only these files: `manifest.json`, `background.js`, `gemini.js`, `content.js`, `card.css`, `options.html`, `options.js`, `options.css`, `icons/*.png`.
   - Zips them with `manifest.json` at the root.
2. It fails with a clear message if:
   - a file that `manifest.json` refers to is missing, or
   - any staged file contains something that looks like an API key (`AIza…`).
3. It prints the zip's contents and size.
4. `dist/` is already in `.gitignore`.

## Technical details
- Tests, docs, prototypes, `preview.html` and `tools/` are not shipped.
- Checked by loading the unzipped folder in headless Edge, which still allows `--load-extension`.

## Files
`tools/package.ps1`

## Acceptance criteria
- [ ] The zip has exactly the files listed, with `manifest.json` at the root.
- [ ] The unzipped folder loads, with the 3 permissions and Alt+S assigned.
