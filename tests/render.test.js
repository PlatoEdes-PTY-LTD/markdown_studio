// Markdown rendering, sanitising, outline and exports. Works from file:// and http.
// Usage: node render.test.js <url or path of markdown-studio.html>
const { assert, run } = require('./helpers');

run(async ({ page }) => {
  const html = await page.evaluate(() => MarkdownStudioAPI.render([
    '---', 'title: Demo', '---',
    '# Title', '', 'Some **bold**, *italic*, ~~gone~~ and `code`.', '',
    '| A | B |', '| --- | --- |', '| 1 | 2 |', '',
    '- [ ] open task', '- [x] done task', '',
    '## Title', '', '[next](other.md#part) [web](https://example.com) [here](#title)', '',
    '<script>window.hacked = 1</script>', '<img src="x" onerror="window.hacked = 2">', '<details><summary>More</summary>Hidden</details>'
  ].join('\n')));
  assert(html.includes('<pre class="front-matter">title: Demo</pre>'), 'front matter shown as a block');
  assert(html.includes('<h1 id="user-content-title">Title</h1>'), 'heading gets a GitHub-style id');
  assert(html.includes('<h2 id="user-content-title-1">'), 'repeated heading gets a numbered id');
  assert(/<table>[\s\S]*<th>A<\/th>[\s\S]*<td>2<\/td>/.test(html), 'GFM table');
  assert(/<del>gone<\/del>/.test(html) && /<strong>bold<\/strong>/.test(html), 'strikethrough and bold');
  assert((html.match(/type="checkbox"/g) || []).length === 2 && !/disabled/.test(html), 'task list checkboxes, clickable in the preview');
  assert(/href="https:\/\/example.com"[^>]*target="_blank"/.test(html) || /target="_blank"[^>]*href="https:\/\/example.com"/.test(html), 'web links open in a new tab');
  assert(/class="md-link"/.test(html), 'relative links are marked for in-app opening');
  assert(!/<script/i.test(html) && !/onerror/i.test(html), 'scripts and event handlers removed');
  assert(/<details><summary>More<\/summary>/.test(html), 'safe raw HTML kept');
  assert(await page.evaluate(() => window.hacked === undefined), 'no injected code ran');

  assert(await page.locator('.welcome').isVisible(), 'welcome screen without open files');
  const name = await page.evaluate(() => MarkdownStudioAPI.newDocument('# Plan\n\nIntro\n\n## Steps\n\n```\n# not a heading\n```\n\nSetext\n------\n'));
  assert(/^Untitled-\d+\.md$/.test(name), 'new untitled document');
  const st = await page.evaluate(() => MarkdownStudioAPI.getState());
  assert(JSON.stringify(st.outline) === JSON.stringify([{ level: 1, text: 'Plan' }, { level: 2, text: 'Steps' }, { level: 2, text: 'Setext' }]), 'outline skips code fences and finds setext headings');
  await page.waitForSelector('.preview h1');
  assert((await page.locator('.preview h1').textContent()) === 'Plan', 'live preview renders');
  await page.click('.side-tabs button:has-text("Outline")');
  assert((await page.locator('.outline button').count()) === 3, 'outline panel lists headings');

  const exported = await page.evaluate(() => MarkdownStudioAPI.exportHtml());
  assert(exported.startsWith('<!doctype html>') && exported.includes('<title>Plan</title>') && exported.includes('<h1 id="plan">'), 'HTML export: title and plain heading ids');
  const docx = await page.evaluate(async () => { const b = MarkdownStudioAPI.exportDocx(); const u = new Uint8Array(await b.arrayBuffer()); return { size: b.size, sig: Array.from(u.slice(0, 4)), text: new TextDecoder().decode(u) }; });
  assert(docx.sig.join(',') === '80,75,3,4' && docx.text.includes('word/document.xml') && docx.text.includes('>Plan</w:t>'), 'Word export is a zip with the text');
  await page.screenshot({ path: __dirname + '/screenshots/render.png' });
});
