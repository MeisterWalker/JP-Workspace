/* Optional local browser verification. No dependency is added to the app.
 * PUPPETEER_MODULE may point to an existing installed Puppeteer package.
 * Uses its own headless browser/profile and an ephemeral loopback-only server.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const root = path.resolve(__dirname, '..');
const headers = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers[0].headers;
const allowed = new Set(['index.html', 'style.css', 'app.js', 'bank-lookup.css', 'bank-lookup-service.js', 'bank-lookup-ui.js', 'favicon.svg']);
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const requests = [], errors = [], checks = [];
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  requests.push({ pathname, method: req.method });
  if (pathname === '/api/usage') {
    // A deterministic local counter fixture. Never contact deployed counters/Redis.
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    const tools = Object.fromEntries(['chat-formatter', 'pif-quote', 'pay-off', 'payroll-deposits'].map(id => [id, { online: 1, uses: 4 }]));
    return res.end(JSON.stringify({ configured: true, onlineNow: 1, totalUses: 16, tools }));
  }
  const name = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!allowed.has(name)) { res.writeHead(404); return res.end(); }
  for (const header of headers) res.setHeader(header.key, header.value);
  res.setHeader('Content-Type', mime[path.extname(name)] + '; charset=utf-8');
  res.end(fs.readFileSync(path.join(root, name)));
});

async function main() {
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.setRequestInterception(true);
    page.on('request', request => {
      const url = request.url();
      const scheme = url.slice(0, url.indexOf(':')).toLowerCase();
      // data:/blob: are browser-internal inline resources, never network requests.
      if (scheme === 'data' || scheme === 'blob') { request.continue(); return; }
      if (new URL(url).origin === origin) request.continue();
      else { errors.push('Unexpected external request: ' + url); request.abort(); }
    });
    page.on('pageerror', error => errors.push(error.message));
    const visible = selector => page.$eval(selector, el => !el.hidden && !!el.getClientRects().length);
    const text = selector => page.$eval(selector, el => el.textContent);
    async function check(name, fn) { await fn(); checks.push(name); console.log('PASS ' + name); }
    async function fill(value) {
      await page.click('#bank-routing-number');
      await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
      await page.keyboard.press('Backspace');
      if (value) await page.type('#bank-routing-number', value);
    }

    for (const theme of ['light', 'dark']) {
      for (const width of [1440, 1024, 768, 390, 320]) {
        await check(`${theme} layout ${width}px: direct link, warnings, no horizontal overflow`, async () => {
          await page.setViewport({ width, height: 900, isMobile: width < 600, hasTouch: width < 600 });
          await page.goto(origin + '/?theme=' + theme + '#bank-lookup', { waitUntil: 'networkidle0' });
          assert.equal(await visible('#bankview'), true);
          assert.equal(await visible('#homeview'), false);
          assert.equal(await page.$eval('html', el => el.dataset.theme), theme);
          assert.match(await text('.bank-warning'), /MOCK DATA.*HISTORICAL DATA.*NOVEMBER 2018/s);
          const layout = await page.evaluate(() => ({
            width: innerWidth, scroll: document.documentElement.scrollWidth,
            bankScroll: document.querySelector('#bankview').scrollWidth,
            bankWidth: document.querySelector('#bankview').clientWidth,
            columns: getComputedStyle(document.querySelector('.bank-grid')).gridTemplateColumns.split(' ').length,
            nav: [...document.querySelectorAll('.desk-switcher button')].map(el => {
              const rect = el.getBoundingClientRect(); return { id: el.id, left: rect.left, right: rect.right, name: el.getAttribute('aria-label') || el.title || el.textContent.trim() };
            })
          }));
          assert.ok(layout.scroll <= layout.width + 1, JSON.stringify(layout));
          assert.ok(layout.bankScroll <= layout.bankWidth + 1, JSON.stringify(layout));
          assert.equal(layout.columns, width <= 760 ? 1 : 2);
          for (const button of layout.nav) {
            assert.ok(button.name, button.id + ' needs an accessible name');
            assert.ok(button.left >= 0 && button.right <= width, JSON.stringify(button));
          }
          await page.click('#bank-use-sample');
          await page.waitForFunction(() => !document.querySelector('#bank-result').hidden);
          assert.match(await text('#bank-result'), /November 2018/);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          if (process.env.SCREENSHOT_DIR && [1440, 390, 320].includes(width)) {
            fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
            await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, `bank-${theme}-${width}.png`), fullPage: true });
          }
        });
      }
    }
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(origin + '/?theme=light#bank-lookup');
    await check('keyboard validation, focus, labels, and Enter submission', async () => {
      await page.click('#bank-search');
      assert.equal(await page.$eval('#bank-routing-number', el => el.getAttribute('aria-invalid')), 'true');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'bank-routing-number');
      await fill('121000359'); await page.keyboard.press('Enter');
      assert.match(await text('#bank-status'), /ABA validation/);
      await fill('abcdefghi'); await page.keyboard.press('Enter');
      assert.match(await text('#bank-status'), /exactly nine digits/);
      await fill('121000358'); await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'bank-scenario');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'bank-search');
      const focus = await page.$eval('#bank-search', el => ({ style: getComputedStyle(el).outlineStyle, width: getComputedStyle(el).outlineWidth }));
      assert.notEqual(focus.style, 'none'); assert.notEqual(focus.width, '0px');
      await page.keyboard.press('Enter');
      assert.equal(await page.$eval('#bank-lookup-form', el => el.getAttribute('aria-busy')), 'true');
      await page.waitForFunction(() => !document.querySelector('#bank-result').hidden);
      assert.equal(await text('#bank-result-routingNumber'), '121000358');
      assert.match(await text('#bank-result-currentStatus'), /not verified/);
    });
    await check('no results with leading zero and recoverable simulated error', async () => {
      await fill('021000021'); await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('#bank-state-title').textContent === 'No mock record found');
      assert.match(await text('#bank-status'), /021000021.*does not indicate whether/);
      await fill('121000358'); await page.select('#bank-scenario', 'error'); await page.click('#bank-search');
      await page.waitForFunction(() => document.querySelector('#bank-state-title').textContent === 'Mock search could not finish');
      assert.match(await text('#bank-status'), /Simulated mock service error/);
      await page.click('#bank-reset');
      assert.equal(await page.$eval('#bank-routing-number', el => el.value), '');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'bank-routing-number');
    });
    await check('navigation, Back, Forward, refresh, hash changes, command keyboard dispatch', async () => {
      await page.click('#desk-phone-btn');
      assert.equal(await visible('#notesview'), true);
      await page.click('#desk-bank-btn');
      await page.goBack(); assert.equal(await visible('#notesview'), true);
      await page.goForward(); assert.equal(await visible('#bankview'), true);
      await page.reload(); assert.equal(await visible('#bankview'), true);
      await page.evaluate(() => { location.hash = '#customer-faqs'; });
      await page.waitForFunction(() => !document.querySelector('#faqview').hidden);
      await page.keyboard.down('Control'); await page.keyboard.press('k'); await page.keyboard.up('Control');
      await page.type('#command-input', 'Bank Lookup'); await page.keyboard.press('Enter');
      assert.equal(await visible('#bankview'), true);
      assert.equal(await page.$eval('#command-modal', el => el.hidden), true);
      assert.equal(new URL(page.url()).hash, '#bank-lookup');
    });
    await check('existing tools: notes, FAQ, formatter, payoff, payroll, brands, counters, themes', async () => {
      const existing = await page.evaluate(() => {
        const sample = 'Sample Agent8:23 am\nHello\nSample Customer8:24 am\nThank you.\nSample Agent8:25 am\nChat terminated by the agent';
        const parsed = parseTranscript(sample);
        return {
          templates: availableEpicNotes.length,
          faq: searchFaqs('military', 'all').length,
          cents: parseCents('104.91'),
          adjustment: calculateInterestAdjustment('100.00', '108.74', '104.91').notation,
          nextDate: getNextBusinessDay('2026-11-25'),
          transcript: formatTranscript(parsed, { agent: 'Sample Agent', customer: 'Sample Customer', label: 'CX', system: true, timestamps: false }),
          brands: payoffBrands.length,
          counter: typeof globalThis.JPUsage.setTool
        };
      });
      assert.equal(existing.templates, 49); assert.ok(existing.faq > 0);
      assert.equal(existing.cents, 10491); assert.equal(existing.adjustment, '$104.91 - $96.17= Y $8.74');
      assert.equal(existing.nextDate, '2026-11-27');
      assert.match(existing.transcript, /Chat terminated by the agent/);
      assert.equal(existing.brands, 8); assert.equal(existing.counter, 'function');
      for (const [hash, selector] of [['#notes','#notesview'], ['#customer-faqs','#faqview'], ['#chat-formatter','#formatview'], ['#pif-quote','#payoffview'], ['#pay-off','#payoffview'], ['#payroll-deposits','#payrollview'], ['#brand-directory','#brandsview'], ['#usage','#usage-panel'], ['#home','#homeview']]) {
        await page.evaluate(hash => { location.hash = hash; }, hash);
        await page.waitForFunction(selector => !document.querySelector(selector).hidden, {}, selector);
      }
      await page.click('#theme-toggle');
      const changed = await page.$eval('html', el => el.dataset.theme);
      // Remove explicit theme URL override before checking persisted preference.
      await page.goto(origin + '/#bank-lookup');
      assert.equal(await page.$eval('html', el => el.dataset.theme), changed);
    });
    await check('no external/bank requests or uncaught browser errors under production CSP', async () => {
      assert.deepEqual(errors, []);
      assert.ok(requests.every(item => item.pathname === '/api/usage' || item.pathname === '/' || allowed.has(item.pathname.slice(1))));
    });
    console.log(JSON.stringify({ checks: checks.length, failures: 0, requests: requests.length, browser: await browser.version() }));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
