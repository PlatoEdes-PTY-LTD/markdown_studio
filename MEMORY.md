# Markdown Studio — Project Memory

Last reviewed: 2026-12-13.

## Purpose and working files

Markdown Studio opens a folder, shows its folders and files as a tree, edits Markdown files and shows a live HTML preview. It is a sibling of WebTalika and Discussion Studio and follows the same delivery model: one self-contained HTML file, a landing page, a README, technical documentation and Playwright tests.

- `markdown-studio.html`: the application. Edit this by default.
- `index.html`: landing page. Keep its feature list and shortcuts in step with the app.
- `README.md`, `markdown-studio-technical-documentation.md`, `CHANGELOG.md`: keep aligned with behaviour and the public API.
- `tests/`: Playwright tests (`npm test` in `tests/`).
- `v1/offline_markdown_studio_new_file.html`: the earlier prototype, kept for reference. Do not edit it.

No build step. There is no `howto.html` interactive tutorial yet (the siblings have one).

## Architecture in brief

- Embedded: Vue 3.5.13 (global build), marked 15.0.12, DOMPurify 3.5.1. Application code is the last `<script>` block. Vendor lines are very long: search with bounded output.
- Vue in-DOM template inside `#app`; everything the template uses must be returned from `setup()`.
- File System Access handles must be wrapped in `markRaw`; calling them through a Vue proxy throws "Illegal invocation".
- Read-write mode needs `showDirectoryPicker` (Chrome, Edge). Firefox and Safari fall back to a read-only `webkitdirectory` input; Save then downloads.
- Preview ids are `user-content-<slug>` (DOMPurify `SANITIZE_NAMED_PROPS`). Use `findHeading(id)`; HTML export strips the prefix.
- Relative pictures are resolved to blob URLs from the tree (`resolveAsset`, `assetUrls`, `assetVersion`).
- A folder always opens in Markdown-only view (`showAll` reset to `false` on open, not saved in prefs).
- Folder rename falls back to copy-then-delete where `FileSystemHandle.move()` is missing (Chromium's OPFS has no directory `move()`).

## Maintenance guidance

- No native `prompt`/`confirm`/`alert`: use `ask()` and `toast()`.
- Edits to the textarea go through `editText` so undo keeps working.
- When adding state, decide whether it belongs in prefs (`markdown-studio.prefs`) or per-doc fields.
- Run only the tests that cover a change (`node run.js <file>`); ask before running the full suite.
- Playwright 1.49.1 needs its own Chromium (`npx playwright install chromium`). The system-Chrome fallback in `tests/helpers.js` launches slowly and can time out.
