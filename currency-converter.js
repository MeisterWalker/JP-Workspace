(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.JPCurrencyConverter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const CURRENCIES = Object.freeze({ USD: 'US dollar', PHP: 'Philippine peso', EUR: 'Euro', GBP: 'British pound', JPY: 'Japanese yen', CAD: 'Canadian dollar', AUD: 'Australian dollar', SGD: 'Singapore dollar' });
  const REFRESH_MS = 15 * 60 * 1000;
  let data = null;
  let checkedAt = 0;
  let busy = false;
  let failed = false;
  let initialized = false;
  let copyVersion = 0;
  const el = id => root.document?.getElementById(id);

  function convert(amount, fromRate, toRate) {
    const text = String(amount).trim();
    if (!/^\d{1,10}(?:\.\d{0,2})?$/.test(text)) return null;
    const n = Number(text);
    if (![n, fromRate, toRate].every(Number.isFinite) || fromRate <= 0 || toRate <= 0) return null;
    const result = n / fromRate * toRate;
    return Number.isFinite(result) ? result : null;
  }

  function validData(value) {
    return value?.base === 'USD' && value.kind === 'reference'
      && Number.isFinite(Date.parse(value.fetchedAt))
      && Object.keys(CURRENCIES).every(code => typeof value.rates?.[code] === 'number' && Number.isFinite(value.rates[code]) && value.rates[code] > 0
        && (code === 'USD' ? value.rates[code] === 1 : /^\d{4}-\d{2}-\d{2}$/.test(value.dates?.[code] || '')));
  }

  function formatAmount(value, code) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'code' }).format(value);
  }

  function render() {
    const from = el('fx-from')?.value || 'USD';
    const to = el('fx-to')?.value || 'PHP';
    const usable = data && Date.now() - Date.parse(data.fetchedAt) <= 86400000;
    const rate = usable ? data.rates[to] / data.rates[from] : null;
    const rateText = rate === null ? '' : new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format(rate);
    const amount = usable ? convert(el('fx-amount')?.value, data.rates[from], data.rates[to]) : null;
    const stale = usable && (failed || data.stale || Date.now() - Date.parse(data.fetchedAt) > REFRESH_MS);
    el('fx-pair').textContent = from + ' → ' + to;
    el('fx-pill-rate').textContent = rateText;
    el('fx-trigger').title = usable ? `1 ${from} = ${rateText} ${to}. ${stale ? 'Cached' : 'Reference'} rate. Open currency converter.` : 'Open currency converter. Rates unavailable.';
    el('fx-trigger').dataset.state = usable ? (stale ? 'stale' : 'ready') : (busy ? 'loading' : 'error');
    el('fx-rate-line').textContent = usable ? `1 ${from} = ${rateText} ${to}` : (busy ? 'Fetching latest reference rates...' : 'Rates unavailable');
    el('fx-result').textContent = amount === null ? (usable ? 'Enter a valid amount' : 'Waiting for rates') : formatAmount(amount, to);
    el('fx-copy').disabled = amount === null;
    el('fx-copy').textContent = 'Copy result';
    el('fx-refresh').disabled = busy;
    const dates = usable ? [data.dates[from], data.dates[to]].filter(Boolean).sort() : [];
    el('fx-rate-date').textContent = dates.length ? 'Rate date: ' + dates[0] : '';
    el('fx-checked').textContent = checkedAt ? 'Checked ' + new Date(checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    el('fx-status').textContent = busy ? 'Refreshing rates...' : (!usable ? 'Could not load exchange rates. Select Refresh to retry.' : (stale ? 'Cached reference rate. Refresh is temporarily unavailable.' : 'Reference rates update periodically. Bank and transfer fees may differ.'));
  }

  async function refresh() {
    if (busy) return;
    busy = true;
    render();
    try {
      const response = await root.fetch('/api/exchange-rates', { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Rates unavailable');
      const value = await response.json();
      if (!validData(value)) throw new Error('Invalid rates');
      data = value;
      failed = false;
      checkedAt = Date.now();
    } catch { failed = true; }
    finally { busy = false; render(); }
  }

  function setOpen(open, focus = false) {
    const panel = el('fx-popover');
    if (!panel) return;
    panel.hidden = !open;
    el('fx-trigger').setAttribute('aria-expanded', String(open));
    if (open) {
      render();
      if (focus) el('fx-amount').focus();
      if (!data || failed || Date.now() - checkedAt > REFRESH_MS) refresh();
    }
  }

  function clear() {
    copyVersion++;
    if (el('fx-amount')) el('fx-amount').value = '1';
    if (el('fx-from')) el('fx-from').value = 'USD';
    if (el('fx-to')) el('fx-to').value = 'PHP';
    setOpen(false);
    if (initialized) render();
  }

  function init() {
    if (initialized || !el('fx-trigger')) return;
    initialized = true;
    for (const id of ['fx-from', 'fx-to']) {
      for (const [code, name] of Object.entries(CURRENCIES)) {
        const option = root.document.createElement('option');
        option.value = code;
        option.textContent = code + ' · ' + name;
        el(id).appendChild(option);
      }
    }
    clear();
    el('fx-trigger').addEventListener('click', () => setOpen(el('fx-popover').hidden, true));
    el('fx-close').addEventListener('click', () => { setOpen(false); el('fx-trigger').focus(); });
    el('fx-refresh').addEventListener('click', refresh);
    for (const id of ['fx-from', 'fx-to', 'fx-amount']) el(id).addEventListener(id === 'fx-amount' ? 'input' : 'change', () => { copyVersion++; render(); });
    el('fx-swap').addEventListener('click', () => {
      const from = el('fx-from').value;
      el('fx-from').value = el('fx-to').value;
      el('fx-to').value = from;
      copyVersion++;
      render();
    });
    el('fx-copy').addEventListener('click', async () => {
      if (el('fx-copy').disabled) return;
      const version = ++copyVersion;
      try {
        await root.navigator.clipboard.writeText(el('fx-result').textContent);
        if (version === copyVersion) el('fx-copy').textContent = 'Copied!';
      } catch { el('fx-status').textContent = 'Copy unavailable. Select the result to copy it manually.'; }
    });
    root.document.addEventListener('click', e => { if (!el('fx-menu').contains(e.target)) setOpen(false); });
    root.document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !el('fx-popover').hidden) { setOpen(false); el('fx-trigger').focus(); }
    });
    root.addEventListener('hashchange', () => setOpen(false));
    root.document.addEventListener('visibilitychange', () => {
      if (!root.document.hidden && (!checkedAt || Date.now() - checkedAt > REFRESH_MS)) refresh();
    });
    root.setInterval(() => {
      if (!root.document.hidden && el('fx-trigger').getClientRects().length && Date.now() - checkedAt > REFRESH_MS) refresh();
    }, 60000);
    refresh();
  }
  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }
  return Object.freeze({ init, clear, convert, validData, CURRENCIES });
});
