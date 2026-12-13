# Changelog

## Unreleased

### Changed

- Opening a folder now always shows only Markdown files (and the folders that contain them). The filter button in the sidebar still switches to all files; that choice is no longer remembered between folders.

## 1.0.0 — 2026-12-13

First release as a full application, replacing the prototype `offline_markdown_studio_new_file.html` (kept in `v1/`).

### Added

- Folder tree with folders and files: expand and collapse, keyboard navigation, filter, Markdown-only view, file-type icons, unsaved markers.
- Create, rename and delete files and folders from the tree (context menu, `F2`, `Delete`), with confirmation for delete.
- Tabs for several open files, with unsaved-change prompts on close.
- GitHub-flavoured Markdown preview (marked) with sanitising (DOMPurify): tables, task lists, front matter, raw HTML, heading anchors.
- Pictures from the open folder in the preview, and a picture viewer for image files in the tree.
- Links between Markdown files open in the app; `#heading` links scroll the preview.
- Clickable task checkboxes that edit the source.
- Edit, Split and Preview views; resizable sidebar and splitter; scroll sync anchored on headings.
- Outline panel and Go to file (`Ctrl`/`⌘`+`P`).
- Format toolbar and shortcuts; list continuation; Tab and Shift+Tab indentation; undo-friendly edits.
- Save in place, Save as, and download fallback for browsers without folder access.
- Reopen the last folder with its tabs; reload files changed by other apps.
- Export to HTML, Word (`.docx`), print / PDF, and Copy HTML.
- Dark mode, status bar (line, column, words, characters, reading time), keyboard shortcut list.
- Drag and drop of folders and files.
- `window.MarkdownStudioAPI` for scripts and tests.
- Landing page (`index.html`), icon, README, technical documentation, Playwright tests.

### Changed from the prototype

- Save writes to the open file instead of always asking where to save.
- Native `prompt`, `confirm` and `alert` replaced by in-app dialogs and messages.
- The hand-written Markdown parser replaced by marked plus DOMPurify.
- The Word export's ZIP writer rewritten to build the file from byte chunks, so large documents no longer overflow the call stack.
