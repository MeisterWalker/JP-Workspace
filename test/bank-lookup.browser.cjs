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
    await browser.defaultBrowserContext().overridePermissions(origin, ['clipboard-read', 'clipboard-write']);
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
    await check('payroll finder entry lives only under the Phone Desk subnav', async () => {
      const phone = await page.$$eval('#subnav-phone .subnav-tab', els => els.filter(el => /Payroll Deposit Finder/.test(el.textContent)).length);
      const chat = await page.$$eval('#subnav-chat .subnav-tab', els => els.filter(el => /Payroll Deposit Finder/.test(el.textContent)).length);
      assert.equal(phone, 1);
      assert.equal(chat, 0);
      // The old direct hash still lands on the single payroll view, under the Phone Desk.
      await page.evaluate(() => { location.hash = '#payroll-deposits'; });
      await page.waitForFunction(() => !document.querySelector('#payrollview').hidden);
      assert.equal(await visible('#subnav-phone'), true);
      assert.equal(await visible('#subnav-chat'), false);
      assert.equal(await visible('#tab-phone-payroll'), true);
    });
    const setInput = (selector, value) => page.$eval(selector, (el, val) => { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
    const setSelect = (selector, value) => page.$eval(selector, (el, val) => { el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); }, value);
    const shot = async (selector, name) => {
      if (!process.env.SCREENSHOT_DIR) return;
      fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
      const element = await page.$(selector);
      if (element) await element.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, name) });
    };
    const quoteNote = [
      'PIF QUOTE (PENDING AND EXISTING LOANS)',
      'Customer Requested Pay in Full Quote',
      'Advised PIF amount is: $1,189.33 for pay off date of 11/16/2026, advised customer quote is only good for the date quoted, as interest is accrued daily, and offered to set up payment for the customer.',
      'Did Customer Accept/Decline to Set Up PIF: Declined',
      'Notified Customer of Pending Payment (if applicable): NA'
    ].join('\n');
    const pitfNote = [
      'PAY IN FULL',
      'Customer requested to Pay in Full on 11/03/2026',
      'PIF Processing Date: 11/04/2026',
      'PIF Amount: $752.30',
      'Payment Method: ACH',
      'PAYMENT DISCLOSURE READ: Y',
      'Managed Fee(s) (if applicable): $104.91 - $96.17= Y $8.74',
      'Notified Customer of Pending Payment (if applicable): NA',
      'PAYMENT AUTHORIZATION EMAIL SENT: Y'
    ].join('\n');

    for (const theme of ['light', 'dark']) {
      await check(`PIF Quote notation: ${theme} template, live updates, validation, independent copy`, async () => {
        await page.setViewport({ width: 1440, height: 1000 });
        await page.goto(origin + '/?theme=' + theme + '#pif-quote', { waitUntil: 'networkidle0' });
        assert.equal(await visible('#quote-view'), true);
        assert.equal(await visible('#pay-view'), false);
        assert.equal((await page.$$eval('#payoff-mode-switcher button', els => els.map(el => el.textContent.trim()))).join('|'), 'PIF Quote|Pay Off Script');
        // Empty state must not fabricate a completed notation.
        assert.equal(await page.$eval('#quote-notation-output', el => el.value), '');
        assert.equal(await page.$eval('#copy-quote-notation', el => el.disabled), true);
        await setInput('#quote-amount', '1189.33');
        await setInput('#quote-date', '2026-11-16');
        await setSelect('#quote-decision', 'Declined');
        await page.waitForFunction(expected => document.querySelector('#quote-notation-output').value === expected, {}, quoteNote);
        assert.equal(await page.$eval('#copy-quote-notation', el => el.disabled), false);
        // The customer-facing quote stays independent and unchanged.
        assert.match(await page.$eval('#quote-output', el => el.value), /^Your payoff amount as of 11\/16\/26 is \$1,189\.33\./);
        // Decision, amount, and date changes flow through automatically.
        await setSelect('#quote-decision', 'Accepted');
        await page.waitForFunction(() => document.querySelector('#quote-notation-output').value.includes('Did Customer Accept/Decline to Set Up PIF: Accepted'));
        await setInput('#quote-amount', '752.30');
        await setInput('#quote-date', '2026-11-03');
        await page.waitForFunction(() => document.querySelector('#quote-notation-output').value.includes('$752.30 for pay off date of 11/03/2026'));
        // Pending payment values flow through; blanks fall back to NA.
        await setInput('#quote-pending', 'Card ending 4242');
        await page.waitForFunction(() => document.querySelector('#quote-notation-output').value.endsWith('Notified Customer of Pending Payment (if applicable): Card ending 4242'));
        await setInput('#quote-pending', '   ');
        await page.waitForFunction(() => document.querySelector('#quote-notation-output').value.endsWith('Notified Customer of Pending Payment (if applicable): NA'));
        await setInput('#quote-amount', '1189.33');
        await setInput('#quote-date', '2026-11-16');
        await setSelect('#quote-decision', 'Declined');
        await page.waitForFunction(expected => document.querySelector('#quote-notation-output').value === expected, {}, quoteNote);
        await shot('#quote-view .prompter-stack .card:last-child', `pif-quote-notation-${theme}.png`);
        // Copy Notation copies only the EpicLoan notation.
        await page.click('#copy-quote-notation');
        await page.waitForFunction(() => document.querySelector('#copy-quote-notation').textContent === 'Copied!');
        assert.equal(await page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n')), quoteNote);
        // Copy Quote still copies only the customer-facing response.
        await page.click('#copy-quote');
        assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^Your payoff amount as of 11\/16\/26 is \$1,189\.33\./);
        // Invalid amount removes the notation instead of faking a value.
        await setInput('#quote-amount', '0');
        await page.waitForFunction(() => document.querySelector('#quote-notation-output').value === '' && document.querySelector('#copy-quote-notation').disabled === true);
        assert.match(await text('#quote-notation-status'), /Still needed: valid payoff amount/);
      });
    }

    await check('Pay in Full notation: generated inside the Pay Off Script view from its own inputs', async () => {
      await page.setViewport({ width: 1440, height: 1000 });
      await page.goto(origin + '/?theme=light#pay-off', { waitUntil: 'networkidle0' });
      // The standalone Pay in Full tab is gone; the notation now lives in the Pay Off Script view.
      assert.equal(await visible('#pay-view'), true);
      assert.equal(await page.evaluate(() => document.querySelector('#pitf-view') === null && document.querySelector('#pitf-tab') === null), true);
      assert.equal((await page.$$eval('#payoff-mode-switcher button', els => els.map(el => el.textContent.trim()))).join('|'), 'PIF Quote|Pay Off Script');
      assert.equal((await page.$$eval('#payoff-mode-switcher button', els => els.filter(el => el.classList.contains('active')).map(el => el.id))).join('|'), 'pay-tab');
      assert.equal(await page.$eval('#payoff-notation-output', el => el.value), '');
      assert.equal(await page.$eval('#copy-payoff-notation', el => el.disabled), true);
      assert.equal(await page.$eval('#pay-pending', el => el.value), 'NA');
      // Reused Pay Off Script inputs (amount, authorization date, ACH debit date) plus only the notation-specific fields.
      await setInput('#pay-authdate', '2026-11-03');
      await setInput('#pay-date', '2026-11-04');
      await setInput('#pay-amount', '752.30');
      await setSelect('#pay-method', 'ACH');
      await setSelect('#pay-disclosure', 'Y');
      await setInput('#pay-fees', '$104.91 - $96.17= Y $8.74');
      await setSelect('#pay-authemail', 'Y');
      await page.waitForFunction(expected => document.querySelector('#payoff-notation-output').value === expected, {}, pitfNote);
      assert.equal(await page.$eval('#copy-payoff-notation', el => el.disabled), false);
      await shot('#pay-view', 'payoff-notation-light.png');
      // Changing the reused amount and dates updates the notation.
      await setInput('#pay-amount', '13.05');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value.includes('PIF Amount: $13.05'));
      await setInput('#pay-amount', '752.30');
      await setInput('#pay-authdate', '2026-11-02');
      await setInput('#pay-date', '2026-11-05');
      await page.waitForFunction(() => /Customer requested to Pay in Full on 11\/02\/2026\nPIF Processing Date: 11\/05\/2026/.test(document.querySelector('#payoff-notation-output').value));
      await setInput('#pay-authdate', '2026-11-03');
      await setInput('#pay-date', '2026-11-04');
      // Method, disclosure, managed fees, and authorization email are reflected independently.
      await setSelect('#pay-method', 'Debit Card');
      await setSelect('#pay-disclosure', 'N');
      await setSelect('#pay-authemail', 'N');
      await page.waitForFunction(() => {
        const value = document.querySelector('#payoff-notation-output').value;
        return value.includes('Payment Method: Debit Card') && /PAYMENT DISCLOSURE READ: N\n/.test(value) && value.endsWith('PAYMENT AUTHORIZATION EMAIL SENT: N');
      });
      await setInput('#pay-fees', '$10.00 - $8.00= Y $2.00');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value.includes('Managed Fee(s) (if applicable): $10.00 - $8.00= Y $2.00'));
      // Pending payment flows through; empty and whitespace-only values fall back to NA.
      await setInput('#pay-pending', 'Card ending 4242');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value.endsWith('Notified Customer of Pending Payment (if applicable): Card ending 4242\nPAYMENT AUTHORIZATION EMAIL SENT: N'));
      await setInput('#pay-pending', '');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value.includes('Notified Customer of Pending Payment (if applicable): NA\nPAYMENT AUTHORIZATION EMAIL SENT: N'));
      await setInput('#pay-pending', 'Card ending 4242');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value.endsWith('Notified Customer of Pending Payment (if applicable): Card ending 4242\nPAYMENT AUTHORIZATION EMAIL SENT: N'));
      await setInput('#pay-pending', '   ');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value.includes('Notified Customer of Pending Payment (if applicable): NA\nPAYMENT AUTHORIZATION EMAIL SENT: N'));
      // Restore the canonical notation, then copy it independently of the script.
      await setSelect('#pay-method', 'ACH');
      await setSelect('#pay-disclosure', 'Y');
      await setSelect('#pay-authemail', 'Y');
      await setInput('#pay-fees', '$104.91 - $96.17= Y $8.74');
      await page.waitForFunction(expected => document.querySelector('#payoff-notation-output').value === expected, {}, pitfNote);
      await page.click('#copy-payoff-notation');
      await page.waitForFunction(() => document.querySelector('#copy-payoff-notation').textContent === 'Copied!');
      assert.equal(await page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n')), pitfNote);
      // Copy Pay Off Script still copies only the customer-facing script.
      // Stage 1 follows Account Last 4 live: placeholder until 4 valid digits, then the digits.
      const stage1 = () => page.$eval('#question-prompt-text', el => el.textContent);
      const ph = 'Alright, will you be using your checking account information on file ending in [Account Last 4] to make the payment?';
      assert.equal(await stage1(), ph);
      await setInput('#pay-lastfour', '42');
      await page.waitForFunction(expected => document.querySelector('#question-prompt-text').textContent === expected, {}, ph);
      await setInput('#pay-lastfour', '4242');
      await page.waitForFunction(() => document.querySelector('#question-prompt-text').textContent === 'Alright, will you be using your checking account information on file ending in 4242 to make the payment?');
      await setInput('#pay-lastfour', '1357');
      await page.waitForFunction(() => document.querySelector('#question-prompt-text').textContent.includes('ending in 1357 to make'));
      await setInput('#pay-lastfour', '4242');
      await setInput('#pay-name', 'Jane Doe');
      await setSelect('#pay-brand', 'Minto Money');
      await page.waitForFunction(() => !document.querySelector('#copy-payoff').disabled);
      const script = await page.$eval('#pay-output', el => el.value);
      assert.match(script, /^Alright, will you be using your checking account information on file ending in 4242 to make the payment\?/);
      assert.equal(script.split('\n\n')[0], await stage1(), 'Stage 1 preview and combined script use the identical question');
      assert.match(script, /bank account on file ending in 4242\./);
      // Copy Question copies exactly the Stage 1 text with the entered digits.
      await page.$eval('#copy-question', el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.click('#copy-question');
      await page.waitForFunction(() => document.querySelector('#copy-question').textContent === 'Copied!');
      assert.equal(await page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n')), 'Alright, will you be using your checking account information on file ending in 4242 to make the payment?');
      assert.match(script, /You, Jane Doe, have agreed to make a payment to Minto Money in the amount of \$752\.30 on 11\/04\/26 via your bank account on file ending in 4242\. You are authorizing this transaction on 11\/03\/26\./);
      assert.ok(script.endsWith(`contact our Customer Care Team at ${await page.$eval('#pay-phone', el => el.value)}.`));
      assert.doesNotMatch(script, /PAY IN FULL/);
      await page.click('#copy-payoff');
      await page.waitForFunction(() => document.querySelector('#copy-payoff').textContent === 'Copied!');
      assert.equal(await page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n')), script);
      assert.equal(await page.$eval('#payoff-notation-output', el => el.value), pitfNote);
      // Editing Account Last 4 updates the combined script immediately; Clear Details resets Stage 1.
      await setInput('#pay-lastfour', '9876');
      await page.waitForFunction(() => document.querySelector('#pay-output').value.startsWith('Alright, will you be using your checking account information on file ending in 9876 to make the payment?'));
      await page.click('#response-clear');
      await page.waitForFunction(expected => document.querySelector('#question-prompt-text').textContent === expected, {}, ph);
      assert.equal(await page.$eval('#pay-lastfour', el => el.value), '');
      assert.equal(await page.$eval('#pay-output', el => el.value), '');
      assert.equal(await page.$eval('#copy-question', el => el.disabled), true);
      // Side-by-side fields share the exact same top and bottom edge on every row (desktop width).
      const misaligned = await page.evaluate(() => {
        const out = [];
        for (const row of document.querySelectorAll('#pay-view .form-row')) {
          const boxes = [...row.querySelectorAll(':scope > .form-group > input, :scope > .form-group > select')].map(el => el.getBoundingClientRect());
          if (boxes.length < 2) continue;
          const sameTop = boxes.every(b => Math.abs(b.top - boxes[0].top) < 0.5);
          const sameBottom = boxes.every(b => Math.abs(b.bottom - boxes[0].bottom) < 0.5);
          if (!sameTop || !sameBottom) out.push([...row.querySelectorAll('label')].map(l => l.textContent.trim().replace(/\s+/g, ' ')).join(' | '));
        }
        return out;
      });
      assert.deepEqual(misaligned, [], 'two-column inputs must align: ' + misaligned.join('; '));
      // Restore the details needed by the remaining notation assertions.
      await setInput('#pay-name', 'Jane Doe');
      await setInput('#pay-lastfour', '4242');
      await setInput('#pay-amount', '752.30');
      await setInput('#pay-authdate', '2026-11-03');
      await setInput('#pay-date', '2026-11-04');
      await setSelect('#pay-method', 'ACH');
      await setSelect('#pay-disclosure', 'Y');
      await setSelect('#pay-authemail', 'Y');
      await setInput('#pay-fees', '$104.91 - $96.17= Y $8.74');
      await page.waitForFunction(expected => document.querySelector('#payoff-notation-output').value === expected, {}, pitfNote);
      // Clearing a required selection withdraws the notation.
      await setSelect('#pay-disclosure', '');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value === '' && document.querySelector('#copy-payoff-notation').disabled === true);
      assert.match(await text('#payoff-notation-status'), /payment disclosure read \(Yes or No\)/);
      // Invalid amounts and impossible date ordering are rejected explicitly.
      await setSelect('#pay-disclosure', 'Y');
      await setInput('#pay-amount', 'abc');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value === '');
      assert.match(await text('#payoff-notation-status'), /valid amount/);
      await setInput('#pay-amount', '752.30');
      await setInput('#pay-date', '2026-10-01');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value === '');
      assert.match(await text('#payoff-notation-status'), /ACH debit date on or after the authorization date/);
      await setInput('#pay-date', '2026-11-04');
      await setInput('#pay-authdate', '');
      await page.waitForFunction(() => document.querySelector('#payoff-notation-output').value === '');
      assert.match(await text('#payoff-notation-status'), /authorization date/);
      // Clear Details resets the notation fields and the preview together.
      await setInput('#pay-authdate', '2026-11-03');
      await page.click('#response-clear');
      await page.waitForFunction(() => {
        const empty = id => document.querySelector(id).value === '';
        return empty('#payoff-notation-output') && empty('#pay-method') && empty('#pay-disclosure') && empty('#pay-authemail') && empty('#pay-fees') && empty('#pay-amount')
          && document.querySelector('#pay-pending').value === 'NA' && document.querySelector('#copy-payoff-notation').disabled === true;
      });
      // Switching back to PIF Quote restores that workflow's state untouched.
      await page.click('#quote-tab');
      assert.equal(await visible('#quote-view'), true);
      assert.equal(await visible('#pay-view'), false);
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
