# Markdown Studio — technical documentation

Version 1.0.0. This document describes how `markdown-studio.html` is built, how its parts fit together, and how to change it safely.

## 1. Files

| File | Purpose |
|---|---|
| `markdown-studio.html` | The application. One self-contained file: CSS, markup, embedded libraries, application code. |
| `index.html` | Landing page (features, shortcuts, export, browser support). |
| `markdown-studio-icon.svg` | App icon, used by the landing page. The app embeds its own copy as a data URL. |
| `README.md` | User guide. |
| `CHANGELOG.md` | Release notes. |
| `MEMORY.md` | Working notes for maintainers and AI agents. |
| `tests/` | Playwright browser tests. |
| `v1/` | The earlier prototype (`offline_markdown_studio_new_file.html`), kept for reference. |

There is no build step. Edit `markdown-studio.html` directly.

## 2. Structure of `markdown-studio.html`

1. `<style>`: all CSS. Colours are CSS variables on `:root`; `:root[data-theme=dark]` overrides them for dark mode.
2. `<div id="app">`: the Vue in-DOM template (top bar, sidebar, tabs, format bar, panes, welcome screen, status bar, menus, dialog, quick open, lightbox, toasts).
3. Four `<script>` blocks, in order:
   - Vue 3.5.13 (global build, `window.Vue`)
   - marked 15.0.12 (`window.marked`)
   - DOMPurify 3.5.1 (`window.DOMPurify`)
   - the application code

The vendor scripts contain very long lines. Search for application symbols with bounded output (for example `grep -n "function renamePath"`), not by reading whole lines.

## 3. Application code

The application script has two parts: module-level helpers, then one Vue component (`createApp({ setup() { … } })`).

### 3.1 Module-level helpers

| Area | Symbols |
|---|---|
| Paths | `joinPath`, `dirOf`, `baseName`, `resolvePath(baseDir, rel)` (returns `null` if a path leaves the folder), `validName` |
| Reading folders | `readHandleTree` (File System Access handles), `treeFromFiles` (File objects with relative paths), `entryToList` (drag-and-drop entries) |
| Writing | `ensureWrite(handle)` (queries, then requests `readwrite` permission), `writeHandle`, `entryExists` |
| Persistence | `idb` (IndexedDB key-value store `markdown-studio` / `kv`, key `lastFolder`), `loadJSON` / `saveJSON` (localStorage) |
| Rendering | `renderMarkdown(src, ctx)`, `splitFrontMatter`, `computeOutline`, `makeSlugger`, `plainInline` |
| Word export | `createDocx`, `wordBlocks`, `wordList`, `wordTable`, `wordRuns`, `zipStored`, `crc32` |
| Editor | `editText`, `lineBounds`, `LINE_KINDS`, `measureOffsets`, `lineOffset` |
| UI data | `ICONS` (inline SVG strings), `FORMAT_BUTTONS`, `EXPORT_CSS` |

### 3.2 State inside `setup()`

| State | Meaning |
|---|---|
| `tree` | Root node of the open folder (`shallowRef`). Nodes are `{ kind: 'dir' \| 'file', name, path, handle?, file?, children?, mdCount? }`. `path` is relative to the folder; the root's path is `''`. |
| `nodeIndex` | `Map` from path to node, rebuilt by `setTree`. |
| `rootHandle` | The folder's `FileSystemDirectoryHandle`, or `null` when the folder is open read-only. `canWrite` is `!!rootHandle`. |
| `expanded`, `selectedPath`, `filter`, `showAll` | Tree view state. `expanded` is a `Set` of paths, replaced (not mutated) so Vue sees changes. |
| `docs`, `activeId` | Open tabs. A doc is `{ id, name, path, handle, text, saved, inFolder, untitled, mtime, diskChanged, scrollTop, selStart, selEnd, previewTop }`. It is unsaved when `text !== saved`. |
| `view`, `split`, `wrap`, `syncScroll`, `theme`, `sidebarOpen`, `sidebarWidth` | Preferences, saved in localStorage under `markdown-studio.prefs`. |

`visibleRows` flattens the tree into `{ node, depth }` rows for rendering. Without a filter it follows `expanded`; with one it lists matching files and their folders. `showAll` starts `false` and is reset to `false` whenever a folder opens (`useDirectoryHandle`, `useFileTree`), so a folder always opens in Markdown-only mode; the filter button in the sidebar header toggles it for the session. It is not saved in preferences. In Markdown-only mode a folder is shown when it holds Markdown somewhere inside (`mdCount > 0`) or is empty.

**Handles must stay raw.** File System Access methods throw "Illegal invocation" when called on a Vue proxy, so every handle is wrapped in `markRaw` before it goes into reactive state.

### 3.3 Opening folders

- `openFolder` uses `showDirectoryPicker({ mode: 'readwrite' })`. Where that is missing or fails, it falls back to `<input webkitdirectory>` (`onFolderInput` → `useFileTree`), which is read-only.
- `useDirectoryHandle(handle, { restoreTabs })` closes the previous folder's tabs, reads the tree, stores the handle in IndexedDB, and opens `README.md`, `index.md` or the first Markdown file at the top level. With `restoreTabs`, it reopens the tabs saved in localStorage (`markdown-studio.tabs`) for a folder with the same name.
- On start-up, if the last folder's handle still has permission, it reopens with its tabs. Otherwise the welcome screen and sidebar offer **Reopen**, which asks for permission on click.
- Drag and drop prefers `getAsFileSystemHandle` (read-write in Chrome and Edge) and falls back to `webkitGetAsEntry` (read-only).

### 3.4 Saving

- `saveDoc(doc)`: writes through the doc's handle after `ensureWrite`. With no handle, or if permission is refused, it calls `saveDocAs`.
- `saveDocAs(doc)`: `showSaveFilePicker` (starting in the open folder). If the chosen file is inside the folder (`rootHandle.resolve`), the doc becomes a folder doc with that path and the tree refreshes. Without the picker, the file is downloaded.
- External changes: on window focus, `checkDiskChanges` compares each handle's `lastModified` with `doc.mtime`. Docs with no unsaved edits reload; others get `diskChanged` and a warning. The tree also refreshes on focus, at most every 3 seconds.

### 3.5 Creating, renaming, deleting

`createFileIn`, `createFolderIn`, `renamePath` and `deletePath` do the work; the `…Action` functions wrap them in dialogs. All call `requireWritable` first.

- New files without an extension get `.md`. New Markdown files from the UI start with a `# Title` line taken from the file name.
- Rename uses `handle.move(newName)` where the browser has it. Otherwise a file is copied and the old one removed; a folder is copied recursively and the old one removed. Open tabs, expanded folders and the selection are remapped to the new path.
- Delete uses `removeEntry(name, { recursive })`, then closes tabs inside the deleted path without asking (the confirmation dialog has already said that unsaved changes will be lost).

### 3.6 Rendering the preview

`renderMarkdown(src, ctx)`:

1. Splits YAML front matter off and shows it as `<pre class="front-matter">`.
2. Parses with marked (GFM). A custom `heading` renderer adds GitHub-style ids (`makeSlugger`: lower case, punctuation removed, spaces to `-`, repeats numbered `-1`, `-2`).
3. Sanitises with DOMPurify, `SANITIZE_NAMED_PROPS: true`, so ids become `user-content-<slug>` (avoids DOM clobbering of names such as `title`). `findHeading(id)` looks for both forms. HTML export strips the prefix.
4. A DOMPurify hook:
   - opens `http(s)`, `mailto` and `tel` links in a new tab; marks other relative links `md-link`;
   - removes `disabled` from task checkboxes so they can be clicked (preview only);
   - replaces relative `<img src>` with a blob URL from the folder (`resolveAsset`). A picture that is not loaded yet keeps its path in `data-src`; when it loads, `assetVersion` changes and the preview re-renders.

`ctx.keepSrc: true` (exports, Copy HTML) leaves picture paths and checkboxes as written.

`previewClick` handles links: `#id` scrolls the preview, relative `.md` paths open through `openNode` (a folder path opens its `README` or `index`), checkboxes call `toggleTask`, which finds the n-th task line outside code fences and edits it through `editText`.

### 3.7 Editor

The editor is a `<textarea>` keyed by doc id, so each tab gets a fresh element and the browser's undo history never crosses documents. Each doc remembers its scroll position and selection.

`editText` inserts with `document.execCommand('insertText')` so undo works, falling back to `setRangeText` plus an `input` event. All formatting goes through it: `wrapSelection`, `toggleLines`, `cycleHeading`, `insertBlock`, `indentLines`, list continuation in `editorKeys`.

`Tab` indents; `Esc` then `Tab` moves focus out of the editor (keyboard-trap escape).

### 3.8 Scroll sync and outline

`computeOutline(text)` finds ATX and setext headings, skipping code fences and front matter, with the same slugs as the renderer.

Scroll sync anchors on headings: `buildPairs` measures each heading's position in the editor (`measureOffsets`, one hidden mirror element) and in the preview, and `mapScroll` interpolates between pairs. Pairs are cached and rebuilt after the preview, wrapping or the window size changes. A short lock stops the two panes feeding back into each other.

### 3.9 Dialogs, menus, toasts

There are no native `prompt`, `confirm` or `alert` calls: sandboxed viewers block them. `ask(opts)` shows the `<dialog class="dlg">` and resolves `{ value, input }`; `value` is `null` for Cancel and Escape. `validate` keeps the dialog open with an error message. The global `keydown` handler does nothing while the dialog is open.

## 4. Developer API

`window.MarkdownStudioAPI`:

| Call | Result |
|---|---|
| `version` | `'1.0.0'` |
| `openDirectoryHandle(handle, { restoreTabs, noAutoOpen })` | Opens a folder. |
| `getState()` | `{ folder, mode ('readwrite' \| 'readonly' \| null), tree (paths; folders end in '/'), visible (indented rows as shown), tabs [{ name, path, dirty, active }], active, text, view, outline [{ level, text }] }` |
| `openFile(path)` | Opens a file in the folder. |
| `newDocument(text)` | Opens an untitled tab; returns its name. |
| `setText(text)` | Replaces the active document's text. |
| `save()` | Saves the active document. |
| `closeTab(pathOrName, { discard })` | Closes a tab (asks when unsaved unless `discard`). |
| `createFile(dirPath, name, text)` / `createFolder(dirPath, name)` | Creates an item; returns its path. |
| `rename(path, newName)` | Renames; returns the new path. |
| `delete(path, { confirm })` | Shows the same confirmation the person sees; `{ confirm: false }` skips it. |
| `expand(path)`, `refresh()`, `setView(v)`, `setShowAll(bool)`, `setFilter(text)` | View helpers. |
| `render(markdown)` | Sanitised HTML for any Markdown. |
| `previewHtml()` | The preview's current HTML. |
| `exportHtml()` / `exportDocx()` | The export as a string / `Blob`. |

Errors are thrown as `Error` with a readable message.

## 5. Storage

| Where | Key | Content |
|---|---|---|
| localStorage | `markdown-studio.prefs` | View, split, wrap, scroll sync, theme, sidebar |
| localStorage | `markdown-studio.tabs` | `{ folder, paths, active }` of the last read-write folder |
| IndexedDB `markdown-studio` / `kv` | `lastFolder` | The last folder's directory handle |

## 6. Limits

- Folders are read in full when opened. Reading stops after 20,000 entries, and the sidebar says so.
- Only `.md`, `.markdown`, `.mdown` and `.mkd` files open in the editor. Pictures open in a viewer; other files are listed but not opened.
- No syntax highlighting in code blocks, no math, no Mermaid diagrams.
- Word export: pictures become their alt text; nested blockquotes are indented, not boxed.
- Delete is permanent (the File System Access API has no Trash).
- In Firefox and Safari, folders are read-only.

## 7. Testing

See [`tests/README.md`](tests/README.md). The folder tests use the origin private file system (`navigator.storage.getDirectory()`), which behaves like a real read-write folder and needs no picker, so they run over `http://localhost`.

When changing the app:

1. Check the script blocks parse (`node -e` with `new Function` over each `<script>` block, as in `tests/README.md`).
2. Run the test file that covers the change, for example `node run.js folder.test.js`.
3. Update the tests, README and this document with any change in behaviour or API.
