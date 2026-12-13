# Markdown Studio tests

Browser tests with Playwright (Chromium).

```sh
cd tests
npm install
npx playwright install chromium   # once, if the browser is missing
npm test                          # all test files
node run.js folder.test.js        # one file
```

`run.js` serves the project folder on a free `localhost` port and runs each test file as its own process.

| File | Covers | Runs on |
|---|---|---|
| `render.test.js` | Markdown rendering, heading ids, sanitising, outline, HTML and Word export | `file://` and `http://` |
| `editor.test.js` | List continuation, Tab, shortcuts, toolbar, undo, task boxes, views, tabs, dialogs, dark mode | `http://` |
| `folder.test.js` | Folder tree, opening, saving, new file and folder, rename, delete, filter, links, pictures, quick open, external changes | `http://` (needs a secure context) |

The folder tests build a sample folder in the browser's origin private file system and open it with `MarkdownStudioAPI.openDirectoryHandle`, so no file picker is involved.

Screenshots are written to `screenshots/` (ignored by git).

Check that the app's scripts parse:

```sh
node -e "const h=require('fs').readFileSync('../markdown-studio.html','utf8');[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m,i)=>{new Function(m[1]);console.log('script',i,'ok')})"
```
