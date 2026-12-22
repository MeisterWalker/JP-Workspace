const test = require('node:test');
const assert = require('node:assert/strict');
const converter = require('../currency-converter.js');
const current = Date.parse('2026-12-21T10:00:00Z');
const rows = () => Object.entries({ PHP: 58.5, EUR: 0.9, GBP: 0.8, JPY: 150, CAD: 1.4, AUD: 1.5, SGD: 1.3 }).map(([quote, rate]) => ({ base: 'USD', quote, rate, date: '2026-12-18', private: 'discard' }));
async function request(handler, method = 'GET', url = '/api/exchange-rates') {
  const headers = {};
  const res = { setHeader(k, v) { headers[k] = v; }, end(s) { this.body = JSON.parse(s); } };
  await handler({ method, url }, res);
  return { status: res.statusCode, body: res.body, headers };
}

test('Currency math handles USD/PHP, reverse and cross rates, zero, and invalid amounts', () => {
  assert.equal(converter.convert('100', 1, 58.5), 5850);
  assert.equal(converter.convert('5850', 58.5, 1), 100);
  assert.equal(converter.convert('90', 0.9, 150), 15000);
  assert.equal(converter.convert('0', 1, 58.5), 0);
  assert.equal(converter.convert('12.50', 1, 58.5), 731.25);
  for (const amount of ['', '-1', '1e5', '1,000', '1.234', '12345678901', 'NaN', '<script>']) assert.equal(converter.convert(amount, 1, 58.5), null);
  assert.equal(converter.convert('1', 0, 1), null);
  assert.equal(converter.convert('1', NaN, 1), null);
});

test('Rates endpoint requests only public fixed currency data, strips extras, caches, and rejects writes', async () => {
  const { createExchangeRatesHandler } = await import('../api/exchange-rates.mjs');
  let calls = 0;
  const handler = createExchangeRatesHandler({ now: () => current, fetchImpl: async (url, options) => {
    calls++;
    assert.equal(new URL(url).origin, 'https://api.frankfurter.dev');
    assert.equal(new URL(url).searchParams.has('amount'), false);
    assert.ok(options.signal);
    return { ok: true, json: async () => rows() };
  } });
  const response = await request(handler, 'GET', '/api/exchange-rates?amount=sensitive&base=BOGUS');
  assert.equal(response.status, 200);
  assert.equal(response.body.rates.USD, 1);
  assert.equal(response.body.rates.PHP, 58.5);
  assert.equal(response.body.stale, false);
  assert.equal(response.body.kind, 'reference');
  assert.equal(JSON.stringify(response.body).includes('private'), false);
  assert.equal(converter.validData(response.body), true);
  await request(handler);
  assert.equal(calls, 1);
  assert.equal((await request(handler, 'POST')).status, 405);
  assert.equal(calls, 1);
});

test('Expired cache refreshes, provider failure marks cached rates stale, and old data expires', async () => {
  const { createExchangeRatesHandler } = await import('../api/exchange-rates.mjs');
  let now = current;
  let failing = false;
  let calls = 0;
  const handler = createExchangeRatesHandler({ now: () => now, fetchImpl: async () => { calls++; if (failing) throw new Error('offline'); return { ok: true, json: async () => rows() }; } });
  await request(handler);
  now += 16 * 60000;
  await request(handler);
  assert.equal(calls, 2);
  now += 16 * 60000;
  failing = true;
  const cached = await request(handler);
  assert.equal(cached.status, 200);
  assert.equal(cached.body.stale, true);
  assert.equal(cached.headers['Cache-Control'], 'no-store');
  await request(handler);
  assert.equal(calls, 3, 'Failure cooldown prevents repeated upstream requests');
  now += 25 * 3600000;
  assert.equal((await request(handler)).status, 503);
});

test('Malformed or incomplete provider responses never become usable rates', async () => {
  const { createExchangeRatesHandler } = await import('../api/exchange-rates.mjs');
  const invalid = [null, rows().slice(1), rows().map((r, i) => i === 0 ? { ...r, rate: -2 } : r), rows().map((r, i) => i === 0 ? { ...r, rate: '58.5' } : r), rows().map((r, i) => i === 0 ? { ...r, date: '2026-02-30' } : r)];
  for (const payload of invalid) {
    const handler = createExchangeRatesHandler({ now: () => current, fetchImpl: async () => ({ ok: true, json: async () => payload }) });
    assert.equal((await request(handler)).status, 503);
  }
  assert.equal(converter.validData({ rates: { USD: 1 } }), false);
});

test('Concurrent rate requests share a single provider fetch', async () => {
  const { createExchangeRatesHandler } = await import('../api/exchange-rates.mjs');
  let release;
  let calls = 0;
  const wait = new Promise(resolve => { release = resolve; });
  const handler = createExchangeRatesHandler({ now: () => current, fetchImpl: async () => { calls++; await wait; return { ok: true, json: async () => rows() }; } });
  const pending = [request(handler), request(handler), request(handler)];
  release();
  assert.equal((await Promise.all(pending)).every(r => r.status === 200), true);
  assert.equal(calls, 1);
});
