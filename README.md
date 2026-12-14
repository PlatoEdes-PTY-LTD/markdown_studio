# Markdown Studio

**Write in Markdown. See it as you go.** Markdown Studio is a free, single-file browser app for editing Markdown. Open a whole folder, browse its folders and files in a tree, edit any Markdown file, and see the HTML preview update as you type. Save goes straight back to your disk.

- **[Open Markdown Studio](https://platoedes-pty-ltd.github.io/markdown_studio/markdown-studio.html)**: the app, ready to use in your browser
- **[Website](https://platoedes-pty-ltd.github.io/markdown_studio/)**: features, shortcuts and download
- **[Read the technical documentation](markdown-studio-technical-documentation.md)**
- **[View the changelog](CHANGELOG.md)**

No installation, account, or server is required. The app works offline after you download the HTML file.

This repository ([github.com/PlatoEdes-PTY-LTD/markdown_studio](https://github.com/PlatoEdes-PTY-LTD/markdown_studio)) holds the app, its website and its tests. The website is published with GitHub Pages at **https://platoedes-pty-ltd.github.io/markdown_studio/**.

## Features

- **Folder tree**: open a folder and see its folders and files as a tree. Folders come first, and you can expand, collapse, filter and move through them with the keyboard. A folder opens showing only Markdown files (and the folders that hold them); the filter button at the top of the tree shows all files. `.git` and `node_modules` are skipped.
- **Live preview**: GitHub-flavoured Markdown (tables, task lists, strikethrough, autolinks), YAML front matter, raw HTML such as `<details>`, and pictures stored in the folder. The preview is sanitised, so scripts in a document never run.
- **Three views**: editor only, preview only, or both side by side with a splitter you can drag. Editor and preview scroll together, lined up by heading.
- **Tabs**: open several files at once. A dot marks unsaved changes on the tab and in the tree. Closing an unsaved tab asks first.
- **Files and folders**: create, rename and delete files and folders from the tree's context menu (right-click, or the `⋯` button). Delete always asks, and warns that it cannot be undone. Open tabs follow renames.
- **Linked documents**: click a link to another `.md` file in the preview and it opens in a new tab, at the heading named after `#`. Links to `#headings` scroll the preview.
- **Outline**: the sidebar's Outline tab lists the headings of the open file. Click one to jump there.
- **Go to file**: press `Ctrl`/`⌘`+`P` and type a few letters of a file name.
- **Writing helpers**: a toolbar and shortcuts for headings, bold, italic, strikethrough, code, links, pictures, quotes, lists, task lists, code blocks, tables and rules. Lists continue when you press Enter, and Tab / Shift+Tab indent and outdent lines. Undo works after all of them.
- **Clickable task lists**: tick a checkbox in the preview and the source changes from `[ ]` to `[x]`.
- **Status bar**: line and column, words, characters and reading time.
- **Picks up where you left off**: reopen the last folder in one click with the same tabs open (Chrome and Edge). Files changed by another app reload by themselves when they have no unsaved edits.
- **Export**: a standalone HTML page, a Word document (`.docx`), print or Save as PDF, or copy the HTML.
- **Dark mode**: follows your system setting until you choose.
- **Drag and drop**: drop a folder or a Markdown file onto the window to open it.
- **Developer API**: `window.MarkdownStudioAPI` for scripts and tests.

## Quick start

1. Open **[Markdown Studio](https://platoedes-pty-ltd.github.io/markdown_studio/markdown-studio.html)** in a modern browser, or download `markdown-studio.html` from the [website](https://platoedes-pty-ltd.github.io/markdown_studio/) and open it from your disk.
2. Click **Open folder** and choose a folder.

### Which browser?

| Browser | What you get |
|---|---|
| Chrome, Edge (desktop) | Full access: Save writes the file in place; create, rename and delete files and folders; reopen the last folder. |
| Firefox, Safari | Folders open read-only. You can browse and edit; Save downloads a copy. |

Opening the HTML file straight from your disk (`file://`) works in Chrome and Edge.

## Using the app

| Action | How |
|---|---|
| Open a folder | **Open folder** in the toolbar, or drop a folder on the window. |
| Open a file | Click it in the tree, press `Ctrl`/`⌘`+`P`, or use **Open file**. |
| New file or folder | The buttons at the top of the tree, or right-click a folder. |
| Rename / delete | Right-click an item, or select it and press `F2` / `Delete`. |
| Save | `Ctrl`/`⌘`+`S`. **Save as** is `Ctrl`/`⌘`+`Shift`+`S`. |
| Change the view | **Edit**, **Split** or **Preview** in the toolbar. |
| Resize panes | Drag the splitter, or the sidebar edge. Double-click to reset. |
| Show or hide the sidebar | The sidebar button, or `Ctrl`/`⌘`+`\`. |
| Next / previous tab, close tab | `Alt`+`]` / `Alt`+`[`, `Alt`+`W`. |
| Leave the editor with the keyboard | Press `Esc`, then `Tab`. |
| See every shortcut | `Ctrl`/`⌘`+`/`. |

## Developer API

The app exposes `window.MarkdownStudioAPI` for scripts and browser tests:

```js
const root = await navigator.storage.getDirectory();          // any FileSystemDirectoryHandle
await MarkdownStudioAPI.openDirectoryHandle(root);
await MarkdownStudioAPI.createFile('docs', 'intro.md', '# Intro\n');
await MarkdownStudioAPI.openFile('docs/intro.md');
MarkdownStudioAPI.setText('# Intro\n\nHello.');
await MarkdownStudioAPI.save();
MarkdownStudioAPI.getState();   // { folder, mode, tree, visible, tabs, active, text, view, outline }
```

The full list of calls is in the [technical documentation](markdown-studio-technical-documentation.md#developer-api).

## Privacy

There is no server. The app reads and writes only the folder or files you choose, in your browser. Nothing is uploaded. Preferences (theme, view, sidebar width) are kept in the browser's local storage, and the last folder's handle in IndexedDB so it can be reopened.

## Repository layout

| Path | What it is |
|---|---|
| `markdown-studio.html` | The app: one self-contained HTML file. |
| `index.html` | The website's home page (GitHub Pages serves it at https://platoedes-pty-ltd.github.io/markdown_studio/). |
| `markdown-studio-icon.svg` | The icon. |
| `markdown-studio-technical-documentation.md` | How the app is built. |
| `CHANGELOG.md` | Release notes. |
| `LICENSE` | The MIT license. |
| `tests/` | Browser tests. |
| `v1/` | The earlier prototype, kept for reference. |

GitHub Pages publishes the repository root, so every change to `markdown-studio.html` or `index.html` on the published branch goes live on the website.

## Tests

Browser tests live in [`tests/`](tests/README.md): `cd tests && npm install && npm test`.

## License

[MIT](LICENSE). The embedded Vue 3 (MIT), marked (MIT) and DOMPurify (Apache-2.0 / MPL-2.0) libraries keep their own licenses.

## Credits

Built with [Vue 3](https://vuejs.org/) (MIT), [marked](https://marked.js.org/) (MIT) and [DOMPurify](https://github.com/cure53/DOMPurify) (Apache-2.0 / MPL-2.0), all embedded in the HTML file.

© PlatoEdes Pty Ltd · [admin@platoedes.com.au](mailto:admin@platoedes.com.au)
