// Shared setup for the browser tests.
const { chromium } = require('playwright');
const path = require('path');

const assert = (c, m) => { if (!c) { throw new Error('FAIL: ' + m); } console.log('ok  ' + m); };

async function launch(viewport) {
  let browser;
  try { browser = await chromium.launch(); }
  catch (e) { browser = await chromium.launch({ channel: 'chrome' }); }
  const context = await browser.newContext({ viewport: viewport || { width: 1400, height: 900 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const target = process.argv[2];
  const url = /^https?:/.test(target) ? target : 'file://' + path.resolve(target);
  await page.goto(url);
  await page.waitForFunction(() => window.MarkdownStudioAPI);
  return { browser, page, errors };
}

function run(fn) {
  (async () => {
    let ctx;
    try {
      ctx = await launch();
      await fn(ctx);
      assert(ctx.errors.length === 0, 'no page errors' + (ctx.errors.length ? ': ' + ctx.errors.join(' | ') : ''));
      await ctx.browser.close();
    } catch (e) {
      console.error(e.message || e);
      if (ctx) await ctx.browser.close();
      process.exit(1);
    }
  })();
}

module.exports = { assert, run };
