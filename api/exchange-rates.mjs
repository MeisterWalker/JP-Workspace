// Public reference data only. Amounts and customer details never reach this endpoint.
export const FX_CURRENCIES = Object.freeze(['USD', 'PHP', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'SGD']);
const CACHE_MS = 15 * 60 * 1000;
const STALE_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 30000;
const SOURCE_URL = 'https://api.frankfurter.dev/v2/rates?base=USD&quotes=PHP,EUR,GBP,JPY,CAD,AUD,SGD';

export function createExchangeRatesHandler({ fetchImpl = globalThis.fetch, now = Date.now } = {}) {
  let cached = null;
  let inFlight = null;
  let retryAt = 0;

  async function loadRates() {
    const response = await fetchImpl(SOURCE_URL, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error('Rate provider unavailable');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Invalid rate data');
    const rates = { USD: 1 };
    const dates = {};
    for (const code of FX_CURRENCIES.slice(1)) {
      const row = rows.find(item => item?.base === 'USD' && item?.quote === code);
      const date = row?.date;
      const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date + 'T00:00:00Z') : NaN;
      if (typeof row?.rate !== 'number' || !Number.isFinite(row.rate) || row.rate <= 0
        || !Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== date || parsed > now() + 86400000) throw new Error('Invalid rate data');
      rates[code] = row.rate;
      dates[code] = date;
    }
    cached = { base: 'USD', rates, dates, fetchedAt: new Date(now()).toISOString(), source: 'Frankfurter', kind: 'reference' };
    retryAt = 0;
    return cached;
  }

  return async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (status, body) => { res.statusCode = status; res.end(JSON.stringify(body)); };
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return send(405, { error: 'Method not allowed.' });
    }
    let failed = false;
    if (!cached || now() - Date.parse(cached.fetchedAt) >= CACHE_MS) {
      try {
        if (now() < retryAt) throw new Error('Retry later');
        if (!inFlight) inFlight = loadRates().finally(() => { inFlight = null; });
        await inFlight;
      } catch {
        retryAt = now() + RETRY_MS;
        failed = true;
      }
    }
    if (!cached || now() - Date.parse(cached.fetchedAt) > STALE_MS) {
      res.setHeader('Cache-Control', 'no-store');
      return send(503, { error: 'Exchange rates are temporarily unavailable. Try again shortly.' });
    }
    res.setHeader('Cache-Control', failed ? 'no-store' : 'public, max-age=60, s-maxage=300');
    return send(200, { ...cached, stale: failed });
  };
}

export default createExchangeRatesHandler();
