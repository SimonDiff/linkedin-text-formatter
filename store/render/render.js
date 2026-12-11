// Renders the Chrome Web Store images with the real extension loaded.
//   node store/render/render.js [scene ...]
// Needs Playwright with Chromium. Writes to store/images/.
// LinkedIn is never contacted: every https://www.linkedin.com/ request is
// answered with the local mock page in scene.html.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'store/images');

const SCENES = {
  post: { file: 'screenshot-1-post.png', w: 1280, h: 800 },
  comment: { file: 'screenshot-2-comment.png', w: 1280, h: 800 },
  message: { file: 'screenshot-3-message.png', w: 1280, h: 800 },
  warning: { file: 'screenshot-4-warning.png', w: 1280, h: 800 },
  fonts: { file: 'screenshot-5-fonts.png', w: 1280, h: 800 },
  promo: { file: 'promo-small-440x280.png', w: 440, h: 280 },
  marquee: { file: 'marquee-1400x560.png', w: 1400, h: 560 },
};

// Drawing helpers that run in the page.
const HELPERS = () => {
  const add = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstElementChild;
    // In the top layer, so the toolbar's own tooltips and menus don't cover it.
    el.setAttribute('popover', 'manual'); document.body.appendChild(el); el.showPopover(); return el; };
  window.__m = {
    ring(r, pad = 6) { add(`<div class="ring" style="left:${r.x - pad}px;top:${r.y - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>`); },
    // A label joined to an anchor point by a straight leader. side: where the
    // label sits relative to the anchor (left, right, above, below); gap: leader length.
    callout(text, sub, anchor, side, gap = 40, shift = 0) {
      const el = add(`<div class="callout">${text}${sub ? `<small>${sub}</small>` : ''}</div>`);
      const { width: w, height: h } = el.getBoundingClientRect();
      let x, y;
      if (side === 'left') { x = anchor.x - gap - w; y = anchor.y - h / 2 + shift; }
      if (side === 'right') { x = anchor.x + gap; y = anchor.y - h / 2 + shift; }
      if (side === 'above') { x = anchor.x - w / 2 + shift; y = anchor.y - gap - h; }
      if (side === 'below') { x = anchor.x - w / 2 + shift; y = anchor.y + gap; }
      el.style.left = x + 'px'; el.style.top = y + 'px';
      const line = (x1, y1, x2, y2) => add(`<div class="leader" style="left:${Math.min(x1, x2) - 1.5}px;top:${Math.min(y1, y2) - 1.5}px;width:${Math.abs(x2 - x1) + 3}px;height:${Math.abs(y2 - y1) + 3}px"></div>`);
      if (side === 'left') line(x + w, anchor.y, anchor.x, anchor.y);
      if (side === 'right') line(anchor.x, anchor.y, x, anchor.y);
      if (side === 'above') line(anchor.x, y + h, anchor.x, anchor.y);
      if (side === 'below') line(anchor.x, anchor.y, anchor.x, y);
      add(`<div class="leader" style="left:${anchor.x - 5}px;top:${anchor.y - 5}px;width:10px;height:10px;border-radius:50%"></div>`);
    },
    cursor(x, y) {
      add(`<div class="cursor" style="left:${x - 4}px;top:${y - 2}px"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 2.5v17.2l4.3-4.1 2.8 6.4 3-1.3-2.8-6.3h6z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></div>`);
    },
    select(editorSel, text) {
      const ed = document.querySelector(editorSel);
      ed.focus();
      const walker = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        const i = n.data.indexOf(text);
        if (i < 0) continue;
        const r = document.createRange();
        r.setStart(n, i); r.setEnd(n, i + text.length);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        return true;
      }
      throw new Error('text not found: ' + text);
    },
    caretEnd(editorSel) {
      const ed = document.querySelector(editorSel);
      ed.focus();
      const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    },
  };
};

async function rect(loc) { return loc.boundingBox().then((b) => ({ x: b.x, y: b.y, width: b.width, height: b.height })); }
const mid = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

async function run(page, name) {
  const m = (fn, ...a) => page.evaluate(([fn, a]) => window.__m[fn](...a), [fn, a]);
  const tb = page.locator('ltf-toolbar').first();
  const btn = (sel) => tb.locator(`button${sel}`).first();
  const click = async (sel) => { await btn(sel).click(); await page.waitForTimeout(150); };
  // Hover a button (shows its tooltip) and draw a pointer on it.
  const pointAt = async (sel) => {
    const r = await rect(btn(sel)); const p = mid(r);
    // Leave first: a click may have left the pointer here, and no mouseover would fire.
    await page.mouse.move(1, 1); await page.mouse.move(p.x, p.y, { steps: 4 }); await page.waitForTimeout(450);
    await m('cursor', p.x + 2, p.y + 2);
    return r;
  };
  const left = (r) => ({ x: r.x - 3, y: r.y + r.height / 2 });
  const top = (r) => ({ x: r.x + r.width / 2, y: r.y - 3 });
  const bottom = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height + 3 });

  if (name === 'post' || name === 'marquee') {
    const ed = '[role=dialog] .tiptap';
    await m('select', ed, 'What changed for our customers:');
    await click('[data-native]');
    await m('select', ed, 'Reports load 3× faster');
    await m('select', ed, 'What changed for our customers:');
    const b = await pointAt('[data-native]');
    if (name === 'marquee') return;
    await m('callout', 'Real LinkedIn™ bold', 'Safe for search and screen readers', left(b), 'left', 34, 0);
    const c = await rect(tb.locator('.count'));
    await m('callout', 'Live character count', 'x / 3,000 from the first word', top(c), 'above', 34, -40);
    return;
  }

  if (name === 'warning') {
    const ed = '[role=dialog] .tiptap';
    await m('select', ed, 'Hire for curiosity');
    await pointAt('[data-style="italic"]');
    const tip = await rect(page.locator('ltf-tip .tip').first());
    await m('callout', 'Stylized buttons are flagged', 'Look-alike letters hurt search and accessibility', { x: tip.x + tip.width + 3, y: tip.y + tip.height / 2 }, 'right', 30);
    const safe = await rect(tb.locator('.group').first());
    await m('callout', 'Safe styles come first', 'Real bold, case and lists', left(safe), 'left', 34);
    return;
  }

  const ced = '.comments-comment-box [contenteditable]';
  if (name === 'promo') {
    await m('select', ced, 'everything');
    await click('[data-style="bold"]');
    await m('caretEnd', ced);
    await page.mouse.move(1, 1);
    return;
  }
  if (name === 'fonts') {
    const items = page.locator('ltf-popover .pop button');
    await m('select', ced, 'Congrats on the launch!');
    await btn('[data-pop="more"]').click();
    await page.waitForTimeout(300);
    await items.nth(1).click();
    await page.waitForTimeout(200);
    await m('select', ced, 'Onboarding is where it all starts.');
    await btn('[data-pop="more"]').click();
    await page.waitForTimeout(300);
    const it = await rect(items.nth(1));
    await page.mouse.move(it.x + 40, it.y + it.height / 2); await page.waitForTimeout(200);
    await m('cursor', it.x + 42, it.y + it.height / 2 + 2);
    const pop = await rect(page.locator('ltf-popover .pop').first());
    await m('callout', 'More fonts, one click', 'Serif, script, double-struck, monospace', { x: pop.x + pop.width + 3, y: pop.y + 40 }, 'right', 30);
    return;
  }
  if (name === 'comment') {
    await m('select', ced, 'The first week decides everything.');
    await click('[data-style="italic"]');
    await m('select', ced, 'halved our ramp-up time');
    await click('[data-style="bold"]');
    await m('caretEnd', ced);
    await page.mouse.move(1, 1);
    const c = await rect(page.locator('ltf-counter .count').first());
    await m('callout', 'Always-visible counter', 'LinkedIn™ only shows it once you’re over', { x: c.x + c.width - 6, y: c.y + c.height / 2 }, 'right', 44);
    const it = await rect(btn('[data-style="italic"]'));
    await m('callout', 'Bold, italic, underline, strikethrough', 'Unicode styles, clearly marked', top(it), 'above', 22, 90);
    return;
  }
  if (name === 'message') {
    const ed = '.msg-form__contenteditable';
    await m('select', ed, 'Yes, I’m open to new roles');
    await click('[data-style="bold"]');
    await m('select', ed, 'Remote or hybrid');
    await click('[data-style="italic"]');
    await m('caretEnd', ed);
    await page.mouse.move(1, 1);
    const bar = await rect(tb.locator('.bar'));
    await m('callout', 'Toolbar in every chat', 'Floating windows and the Messaging page', left(bar), 'left', 34);
  }
}

(async () => {
  const want = process.argv.slice(2);
  const names = want.length ? want : Object.keys(SCENES);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ltf-render-'));
  const ctx = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1400, height: 800 },
    deviceScaleFactor: 1,
    args: [`--disable-extensions-except=${ROOT}`, `--load-extension=${ROOT}`],
  });
  await ctx.route('https://www.linkedin.com/**', (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/__scene.js') return route.fulfill({ path: path.join(__dirname, 'scene.js'), contentType: 'text/javascript' });
    if (u.pathname === '/__icon128.png') return route.fulfill({ path: path.join(ROOT, 'icons/icon128.png'), contentType: 'image/png' });
    return route.fulfill({ path: path.join(__dirname, 'scene.html'), contentType: 'text/html; charset=utf-8' });
  });
  for (const name of names) {
    const s = SCENES[name];
    const page = await ctx.newPage();
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.goto(`https://www.linkedin.com/feed/?scene=${name}&w=${s.w}&h=${s.h}`);
    await page.evaluate(HELPERS);
    await page.waitForSelector('ltf-toolbar', { state: 'attached', timeout: 10000 });
    await page.waitForTimeout(400);
    await run(page, name);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, s.file), clip: { x: 0, y: 0, width: s.w, height: s.h } });
    console.log('wrote', s.file);
    await page.close();
  }
  await ctx.close();
})().catch((e) => { console.error(e); process.exit(1); });
