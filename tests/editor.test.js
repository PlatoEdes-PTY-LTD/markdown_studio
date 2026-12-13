// Editor helpers: list continuation, shortcuts, toolbar, tabs, task boxes, views.
// Usage: node editor.test.js <url of markdown-studio.html>
const { assert, run } = require('./helpers');

run(async ({ page }) => {
  const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
  const text = () => page.evaluate(() => MarkdownStudioAPI.getState().text);
  await page.evaluate(() => MarkdownStudioAPI.newDocument(''));
  const ed = page.locator('textarea.editor');
  await ed.click();

  await page.keyboard.type('- one');
  await page.keyboard.press('Enter');
  await page.keyboard.type('two');
  assert(await text() === '- one\n- two', 'Enter continues a bullet list');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  assert(await text() === '- one\n- two\n', 'Enter on an empty item ends the list');

  await page.keyboard.type('1. a');
  await page.keyboard.press('Enter');
  assert((await text()).endsWith('1. a\n2. '), 'numbered list counts up');
  await page.keyboard.press('Tab');
  assert((await text()).endsWith('1. a\n  2. '), 'Tab indents a list item');
  await page.keyboard.press('Shift+Tab');
  assert((await text()).endsWith('1. a\n2. '), 'Shift+Tab outdents it');

  await page.evaluate(() => MarkdownStudioAPI.setText('hello world'));
  await ed.evaluate(el => { el.focus(); el.setSelectionRange(6, 11); });
  await page.keyboard.press(mod + '+b');
  assert(await text() === 'hello **world**', mod + '+B makes the selection bold');
  await page.keyboard.press(mod + '+b');
  assert(await text() === 'hello world', 'pressing it again removes the bold');
  await page.keyboard.press(mod + '+z');
  assert(await text() === 'hello **world**', 'undo works after toolbar edits');

  await ed.evaluate(el => { el.focus(); el.setSelectionRange(0, 0); });
  await page.click('.formatbar button[aria-label="Heading"]');
  assert((await text()).startsWith('# hello'), 'Heading button adds #');
  await page.click('.formatbar button[aria-label="Heading"]');
  assert((await text()).startsWith('## hello'), 'and cycles the level');

  await page.evaluate(() => MarkdownStudioAPI.setText('- [ ] first\n- [ ] second\n\n```\n- [ ] in code\n```'));
  await page.waitForSelector('.preview input[type=checkbox]');
  await page.locator('.preview input[type=checkbox]').nth(1).click();
  assert(await text() === '- [ ] first\n- [x] second\n\n```\n- [ ] in code\n```', 'ticking a task in the preview edits the source');

  await page.click('.seg button[title="Preview only"]');
  assert(!(await ed.isVisible()) && await page.locator('.preview').isVisible(), 'preview-only view');
  await page.click('.seg button[title="Editor only"]');
  assert(await ed.isVisible() && !(await page.locator('.preview').isVisible()), 'editor-only view');
  await page.click('.seg button[title="Editor and preview side by side"]');

  await page.evaluate(() => MarkdownStudioAPI.newDocument('second doc'));
  assert((await page.locator('.tab').count()) === 2, 'two tabs');
  await page.locator('.tab').nth(1).locator('.tab-close').click();
  await page.waitForSelector('dialog.dlg[open]');
  assert((await page.locator('dialog.dlg h2').textContent()) === 'Save changes?', 'closing an unsaved tab asks first');
  await page.click('dialog.dlg button:has-text("Cancel")');
  assert((await page.locator('.tab').count()) === 2, 'Cancel keeps the tab');
  await page.locator('.tab').nth(1).locator('.tab-close').click();
  await page.click('dialog.dlg button:has-text("Don\'t save")');
  assert((await page.locator('.tab').count()) === 1, "Don't save closes it");

  await page.keyboard.press(mod + '+/');
  assert(await page.locator('dialog.dlg .keys-table').isVisible(), 'shortcut list opens');
  await page.keyboard.press('Escape');
  await page.click('.tb-btn[aria-label="Switch to dark mode"]');
  assert(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'dark mode');
  await page.screenshot({ path: __dirname + '/screenshots/editor-dark.png' });
});
