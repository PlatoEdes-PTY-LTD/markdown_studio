// Folder tree, opening, saving, creating, renaming and deleting files, links and pictures.
// Uses the browser's origin private file system as a real read-write folder.
// Usage: node folder.test.js <http(s) url of markdown-studio.html>
const { assert, run } = require('./helpers');

run(async ({ page }) => {
  const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
  const state = () => page.evaluate(() => MarkdownStudioAPI.getState());
  const readFile = p => page.evaluate(async p => {
    let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('project');
    const parts = p.split('/'); const name = parts.pop();
    for (const x of parts) d = await d.getDirectoryHandle(x);
    return (await (await d.getFileHandle(name)).getFile()).text();
  }, p);

  await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    try { await root.removeEntry('project', { recursive: true }); } catch (_) {}
    const p = await root.getDirectoryHandle('project', { create: true });
    const put = async (dir, name, data) => { const f = await dir.getFileHandle(name, { create: true }); const w = await f.createWritable(); await w.write(data); await w.close(); };
    await put(p, 'README.md', '# Project\n\nSee [the guide](docs/guide.md#install).\n\n![logo](docs/img/logo.png)\n');
    await put(p, 'notes.txt', 'plain');
    const docs = await p.getDirectoryHandle('docs', { create: true });
    await put(docs, 'guide.md', '# Guide\n\nIntro\n\n## Install\n\nBack to [readme](../README.md).\n');
    await put(docs, 'faq.markdown', '# FAQ\n');
    const img = await docs.getDirectoryHandle('img', { create: true });
    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
    await put(img, 'logo.png', png);
    await p.getDirectoryHandle('empty', { create: true });
    const nm = await p.getDirectoryHandle('node_modules', { create: true });
    await put(nm, 'skip.md', 'x');
    await MarkdownStudioAPI.openDirectoryHandle(p);
  });

  let s = await state();
  assert(s.folder === 'project' && s.mode === 'readwrite', 'folder opens read & write');
  assert(JSON.stringify(s.tree) === JSON.stringify(['docs/', 'docs/faq.markdown', 'docs/guide.md', 'docs/img/', 'docs/img/logo.png', 'empty/', 'notes.txt', 'README.md']), 'tree has folders and files, node_modules skipped');
  assert(JSON.stringify(s.visible) === JSON.stringify(['docs/', 'empty/', 'README.md']), 'opens showing Markdown files only, folders first, collapsed');
  assert(s.active === 'README.md', 'README opens automatically');
  await page.waitForFunction(() => document.querySelector('.preview img[src^="blob:"]'));
  assert(true, 'local picture shown in the preview');

  await page.click('.row:has-text("docs")');
  s = await state();
  assert(s.visible.includes('  guide.md') && !s.visible.includes('  img/'), 'clicking a folder expands it; picture-only folders stay hidden');

  await page.click('.preview a:has-text("the guide")');
  await page.waitForFunction(() => MarkdownStudioAPI.getState().active === 'docs/guide.md');
  assert((await page.locator('.tab').count()) === 2, 'relative link opens the file in a new tab');
  assert(await page.locator('.row.open-doc:has-text("guide.md")').count() === 1, 'open file is highlighted in the tree');

  await page.locator('textarea.editor').click();
  await page.keyboard.press(mod + '+End');
  await page.keyboard.type('\nMore text.');
  assert((await state()).tabs.find(t => t.path === 'docs/guide.md').dirty, 'typing marks the file unsaved');
  assert(await page.locator('.tab.dirty').count() === 1 && await page.locator('.row .rdot').count() === 1, 'unsaved dot on the tab and in the tree');
  await page.keyboard.press(mod + '+s');
  await page.waitForFunction(() => !MarkdownStudioAPI.getState().tabs.some(t => t.dirty));
  assert((await readFile('docs/guide.md')).endsWith('Back to [readme](../README.md).\n\nMore text.'), 'Save writes the file back into the folder');

  await page.click('.side-head button[aria-label="Show Markdown files only"]');
  s = await state();
  assert(s.visible.includes('notes.txt') && s.visible.includes('  img/'), 'the filter button switches to all files');
  await page.click('.side-head button[aria-label="Show Markdown files only"]');
  s = await state();
  assert(!s.visible.includes('notes.txt') && !s.visible.some(v => v.includes('img')) && s.visible.includes('empty/'), 'and back to Markdown files only');

  await page.fill('#tree-filter', 'faq');
  s = await state();
  assert(JSON.stringify(s.visible) === JSON.stringify(['docs/', '  faq.markdown']), 'filter shows matches with their folders');
  await page.fill('#tree-filter', '');

  // new file in a folder, through the dialog
  await page.click('.row:has-text("docs") >> nth=0', { button: 'right' });
  await page.click('.pop button:has-text("New file")');
  await page.waitForSelector('dialog.dlg[open] input');
  await page.keyboard.type('release notes');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => MarkdownStudioAPI.getState().active === 'docs/release notes.md');
  assert((await readFile('docs/release notes.md')) === '# Release notes\n\n', 'New file creates it on disk with a title and opens it');

  await page.click('.row:has-text("docs") >> nth=0', { button: 'right' });
  await page.click('.pop button:has-text("New folder")');
  await page.waitForSelector('dialog.dlg[open] input');
  await page.keyboard.type('bad/name');
  await page.keyboard.press('Enter');
  assert((await page.locator('.dlg-error').textContent()).includes('cannot contain'), 'invalid names are refused in the dialog');
  await page.fill('dialog.dlg input', 'drafts');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => MarkdownStudioAPI.getState().tree.includes('docs/drafts/'));
  assert(true, 'New folder creates it');

  // rename a file that is open
  const newPath = await page.evaluate(() => MarkdownStudioAPI.rename('docs/release notes.md', 'changes.md'));
  s = await state();
  assert(newPath === 'docs/changes.md' && s.tree.includes('docs/changes.md') && !s.tree.includes('docs/release notes.md'), 'rename moves the file');
  assert(s.tabs.some(t => t.path === 'docs/changes.md' && t.name === 'changes.md'), 'the open tab follows the rename');
  await page.evaluate(() => MarkdownStudioAPI.setText('# Changes\n\nedited after rename\n'));
  await page.evaluate(() => MarkdownStudioAPI.save());
  assert((await readFile('docs/changes.md')) === '# Changes\n\nedited after rename\n', 'saving after rename writes the new file');
  await page.evaluate(() => MarkdownStudioAPI.rename('docs/drafts', 'archive'));
  assert((await state()).tree.includes('docs/archive/'), 'folders can be renamed');

  // delete through the context menu
  await page.locator('.row:has-text("changes.md")').click({ button: 'right' });
  await page.click('.pop button:has-text("Delete")');
  await page.waitForSelector('dialog.dlg[open]');
  assert((await page.locator('dialog.dlg p').textContent()).includes('cannot be undone'), 'delete asks first and warns');
  await page.click('dialog.dlg button:has-text("Cancel")');
  assert((await state()).tree.includes('docs/changes.md'), 'Cancel keeps the file');
  await page.locator('.row:has-text("changes.md")').click({ button: 'right' });
  await page.click('.pop button:has-text("Delete")');
  await page.click('dialog.dlg .btn-danger');
  await page.waitForFunction(() => !MarkdownStudioAPI.getState().tree.includes('docs/changes.md'));
  assert(!(await state()).tabs.some(t => t.path === 'docs/changes.md'), 'deleting closes its tab');

  // keyboard in the tree
  await page.locator('.row:has-text("faq.markdown")').click();
  await page.locator('.tree').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => MarkdownStudioAPI.getState().active === 'docs/guide.md');
  assert(true, 'arrow keys and Enter work in the tree');

  // go to file
  await page.keyboard.press(mod + '+p');
  await page.keyboard.type('readm');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => MarkdownStudioAPI.getState().active === 'README.md');
  assert(true, mod + '+P jumps to a file');

  await page.evaluate(async () => {
    const p = await (await navigator.storage.getDirectory()).getDirectoryHandle('project');
    const f = await p.getFileHandle('README.md'); const w = await f.createWritable(); await w.write('# Changed outside\n'); await w.close();
  });
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForFunction(() => MarkdownStudioAPI.getState().tabs.length && document.querySelector('.toast'));
  await page.evaluate(() => MarkdownStudioAPI.openFile('README.md'));
  assert((await state()).text === '# Changed outside\n', 'a file changed outside the app reloads when it has no unsaved edits');

  await page.evaluate(() => MarkdownStudioAPI.setShowAll(true));
  await page.evaluate(async () => MarkdownStudioAPI.openDirectoryHandle(await (await navigator.storage.getDirectory()).getDirectoryHandle('project')));
  s = await state();
  assert(!s.visible.includes('notes.txt') && s.visible.includes('README.md'), 'opening a folder again goes back to Markdown files only');

  await page.screenshot({ path: __dirname + '/screenshots/folder.png' });
});
