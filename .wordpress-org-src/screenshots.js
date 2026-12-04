// node screenshots.js <cookie file> <out dir> <post id>  (Studio test site :8885)
const { chromium } = require('playwright');
const fs = require('fs');
const [ln, lv, an, av] = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n');
const OUT = process.argv[3], ID = process.argv[4], B = 'http://localhost:8885';
const URL = 'https://www.linkedin.com/feed/update/urn:li:activity:7529140518161649664/';
(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await ctx.addCookies([ln, an].map((n, i) => ({ name: n, value: i ? av : lv, domain: 'localhost', path: '/' })));
  const p = await ctx.newPage();
  const editor = async (url) => {
    await p.goto(B + url);
    const f = p.frameLocator('iframe[name="editor-canvas"]');
    await p.waitForTimeout(2500);
    for (const sel of ['button[aria-label="Close"]', '.components-modal__header button']) { const b = p.locator(sel).first(); if (await b.isVisible().catch(() => false)) await b.click(); }
    return f;
  };
  const canvas = async (f) => (await f.locator('body').count()) ? f : p;
  const hideBar = () => p.addStyleTag({ content: '.block-editor-block-contextual-toolbar{display:none !important}' });
  // LinkedIn's cookie notice inside the embed: refuse it so the post shows.
  const reject = async (root) => {
    for (const fr of root.frames ? root.frames() : []) {
      if (!fr.url().includes('linkedin.com/embed')) continue;
      const b = fr.locator('button:has-text("Reject")').first();
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    }
  };

  // 1. Paste to embed: the block with the post in the editor, sidebar open.
  let f = await editor(`/wp-admin/post.php?post=${ID}&action=edit`);
  let c = await canvas(f);
  const blk = c.locator('[data-type="bbefl/linkedin-post"]').first();
  await blk.click({ position: { x: 20, y: 20 } });
  await p.waitForTimeout(6000); await reject(p); await hideBar(); await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/screenshot-1.png' });

  // 2. The block placeholder, after picking LinkedIn from the inserter.
  await p.goto(B + '/wp-admin/post-new.php');
  await p.waitForTimeout(2500);
  for (const sel of ['button[aria-label="Close"]']) { const b = p.locator(sel).first(); if (await b.isVisible().catch(() => false)) await b.click(); }
  await p.evaluate(() => { wp.data.dispatch('core/editor').editPost({ title: 'My latest LinkedIn post' }); wp.data.dispatch('core/block-editor').insertBlocks(wp.blocks.createBlock('bbefl/linkedin-post')); });
  await p.waitForTimeout(1500);
  c = await canvas(p.frameLocator('iframe[name="editor-canvas"]'));
  const input = c.locator('[data-type="bbefl/linkedin-post"] input').first();
  await input.fill(URL);
  await hideBar(); await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/screenshot-2.png' });

  // 3. Compact view with the height setting.
  f = await editor(`/wp-admin/post.php?post=${ID}&action=edit`);
  c = await canvas(f);
  await c.locator('[data-type="bbefl/linkedin-post"]').first().click({ position: { x: 20, y: 20 } });
  await p.waitForTimeout(800);
  const t = p.locator('.components-toggle-control:has-text("Compact") input');
  if (await t.count()) await t.first().check();
  await p.waitForTimeout(6000); await reject(p); await hideBar(); await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/screenshot-3.png' });

  // 4. Front end.
  const q = await br.newPage({ viewport: { width: 1280, height: 1100 }, deviceScaleFactor: 1.5 });
  await q.goto(`${B}/?p=${ID}`);
  await q.waitForTimeout(7000); await reject(q); await q.waitForTimeout(1500);
  await q.screenshot({ path: OUT + '/screenshot-4.png' });
  await br.close();
})();
