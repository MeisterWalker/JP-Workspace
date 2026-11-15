const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const api = require('../bank-lookup-service.js');

for (const number of ['121000358', '021000021', '011000015', '026009593']) {
  test('accepts valid ABA string ' + number, () => {
    assert.deepEqual(api.validateRoutingNumber(number), { valid: true, routingNumber: number, message: '' });
  });
}
for (const value of ['', null, undefined, 121000358, '121000359', '000000000', '12100035',
  '1210003580', 'abcdefghi', '12100x358', ' 121000358', '121000358 ', '121-00358', '１２１０００３５８', '990000000']) {
  test('rejects invalid routing input ' + JSON.stringify(value), () => {
    const result = api.validateRoutingNumber(value);
    assert.equal(result.valid, false);
    assert.ok(result.message.length > 0);
  });
}

test('mock result has historical provenance and unverified eligibility', async () => {
  const service = api.createMockService({ delayMs: 0 });
  const result = await service.lookup('121000358');
  assert.equal(api.mode, 'mock');
  assert.equal(service.mode, 'mock');
  assert.equal(result.routingNumber, '121000358');
  assert.equal(result.bankName, 'BANK OF AMERICA, N.A.');
  assert.equal(result.city, 'HENRICO');
  assert.equal(result.state, 'VA');
  assert.equal(result.directoryDate, 'November 2018');
  assert.equal(result.directoryStatus, '1');
  assert.match(result.source, /mock fixture/);
  assert.match(result.currentStatus, /not verified/i);
  assert.equal(result.achStatus, 'Not verified');
  assert.equal(result.wireStatus, 'Not verified');
  result.bankName = 'Changed by caller';
  assert.equal((await service.lookup('121000358')).bankName, 'BANK OF AMERICA, N.A.');
});

test('missing leading-zero number returns null without normalization', async () => {
  assert.equal(await api.createMockService({ delayMs: 0 }).lookup('021000021'), null);
});
test('mock service rejects invalid input, unknown scenarios, and simulated failure', async () => {
  const service = api.createMockService({ delayMs: 0 });
  await assert.rejects(service.lookup('121000359'), /ABA validation/);
  await assert.rejects(service.lookup('121000358', { scenario: 'live' }), /Unsupported mock/);
  await assert.rejects(service.lookup('121000358', { scenario: 'error' }), /Simulated mock service error/);
  assert.equal((await service.lookup('121000358')).mode, 'mock');
});

function element() {
  const listeners = {};
  const attributes = {};
  const classes = new Set();
  return {
    value: '', textContent: '', hidden: false, disabled: false, readOnly: false,
    dataset: {}, style: {},
    classList: {
      add: name => classes.add(name), remove: name => classes.delete(name),
      contains: name => classes.has(name),
      toggle(name, force) { if (force ?? !classes.has(name)) classes.add(name); else classes.delete(name); }
    },
    setAttribute: (name, value) => { attributes[name] = String(value); },
    getAttribute: name => attributes[name] ?? null,
    removeAttribute: name => { delete attributes[name]; },
    addEventListener: (name, handler) => { (listeners[name] ??= []).push(handler); },
    async dispatch(name) { for (const handler of listeners[name] || []) await handler({ preventDefault() {}, target: this }); },
    focus() { this.focused = true; }, scrollIntoView() {},
    querySelectorAll: () => [], querySelector: () => null
  };
}

function uiHarness() {
  const ids = [...read('index.html').matchAll(/id="(bank-[^"]+)"/g)].map(match => match[1]);
  const nodes = Object.fromEntries(ids.map(id => [id, element()]));
  nodes['bank-scenario'].value = 'lookup';
  nodes['bank-result'].hidden = true;
  let resolve, reject, calls = 0, lastNumber;
  const pending = new Promise((yes, no) => { resolve = yes; reject = no; });
  const service = { lookup(number) { calls++; lastNumber = number; return pending; } };
  const form = nodes['bank-lookup-form'];
  form.reset = () => { nodes['bank-routing-number'].value = ''; nodes['bank-scenario'].value = 'lookup'; };
  form.requestSubmit = () => { form.submission = form.dispatch('submit'); };
  vm.runInNewContext(read('bank-lookup-ui.js'), {
    document: { getElementById: id => nodes[id] || null },
    JPBankLookup: { ...api, createMockService: () => service }
  });
  return { nodes, resolve, reject, calls: () => calls, number: () => lastNumber };
}

test('UI invalid input is announced, focused, and does not call service', async () => {
  const h = uiHarness();
  await h.nodes['bank-lookup-form'].dispatch('submit');
  assert.equal(h.calls(), 0);
  assert.equal(h.nodes['bank-routing-number'].getAttribute('aria-invalid'), 'true');
  assert.equal(h.nodes['bank-routing-number'].focused, true);
  assert.match(h.nodes['bank-status'].textContent, /Enter a nine-digit/);
});
test('UI transitions loading to result and safely renders text', async () => {
  const h = uiHarness(), n = h.nodes;
  n['bank-routing-number'].value = '121000358';
  const request = n['bank-lookup-form'].dispatch('submit');
  assert.equal(n['bank-lookup-form'].getAttribute('aria-busy'), 'true');
  assert.equal(n['bank-search'].disabled, true);
  assert.equal(n['bank-routing-number'].readOnly, true);
  assert.match(n['bank-status'].textContent, /Searching/);
  await n['bank-lookup-form'].dispatch('submit');
  assert.equal(h.calls(), 1);
  h.resolve({ ...(await api.createMockService({ delayMs: 0 }).lookup('121000358')), bankName: '<img onerror=alert(1)>' });
  await request;
  assert.equal(n['bank-result'].hidden, false);
  assert.equal(n['bank-result-bankName'].textContent, '<img onerror=alert(1)>');
  assert.equal(n['bank-search'].disabled, false);
  assert.equal(n['bank-lookup-form'].getAttribute('aria-busy'), 'false');
  assert.match(n['bank-status'].textContent, /MOCK DATA.*November 2018.*not verified/);
  await n['bank-routing-number'].dispatch('input');
  assert.equal(n['bank-result'].hidden, true);
});
test('UI no-results state preserves leading zeros and does not claim invalid bank', async () => {
  const h = uiHarness(), n = h.nodes;
  n['bank-routing-number'].value = '021000021';
  const request = n['bank-lookup-form'].dispatch('submit');
  h.resolve(null); await request;
  assert.equal(h.number(), '021000021');
  assert.equal(n['bank-result'].hidden, true);
  assert.match(n['bank-status'].textContent, /does not indicate whether/);
});
test('UI service failure recovers controls and keeps results hidden', async () => {
  const h = uiHarness(), n = h.nodes;
  n['bank-routing-number'].value = '121000358';
  const request = n['bank-lookup-form'].dispatch('submit');
  h.reject(new Error('Simulated failure')); await request;
  assert.equal(n['bank-state-title'].textContent, 'Mock search could not finish');
  assert.equal(n['bank-status'].textContent, 'Simulated failure');
  assert.equal(n['bank-result'].hidden, true);
  assert.equal(n['bank-search'].disabled, false);
});
test('reset during loading cancels stale rendering and restores input focus', async () => {
  const h = uiHarness(), n = h.nodes;
  n['bank-routing-number'].value = '121000358';
  const request = n['bank-lookup-form'].dispatch('submit');
  await n['bank-reset'].dispatch('click');
  h.resolve({ bankName: 'Stale response' }); await request;
  assert.equal(n['bank-result'].hidden, true);
  assert.equal(n['bank-routing-number'].value, '');
  assert.equal(n['bank-routing-number'].focused, true);
  assert.equal(n['bank-search'].disabled, false);
  assert.match(n['bank-status'].textContent, /Ready for a sample search/);
});
test('sample button selects lookup mode and submits the historical sample', async () => {
  const h = uiHarness(), n = h.nodes;
  n['bank-scenario'].value = 'error';
  await n['bank-use-sample'].dispatch('click');
  assert.equal(n['bank-scenario'].value, 'lookup');
  assert.equal(h.number(), '121000358');
  h.resolve(null); await n['bank-lookup-form'].submission;
});

// Exercise actual routing functions and event bindings, without a third-party DOM library.
function navigationHarness(initialHash = '') {
  const nodes = Object.fromEntries([...read('index.html').matchAll(/id="([^"]+)"/g)].map(m => [m[1], element()]));
  const events = {}, stored = {}, presence = [], entries = [initialHash];
  let position = 0;
  const location = { hash: initialHash };
  const context = {
    $: id => nodes[id] || null, location,
    localStorage: { getItem: key => stored[key], setItem: (key, value) => { stored[key] = value; } },
    window: { addEventListener: (name, fn) => { events[name] = fn; }, scrollTo() {} },
    history: { pushState(_state, _title, hash) { entries.splice(++position); entries.push(hash); location.hash = hash; } },
    JPUsage: { setTool: key => presence.push(key) }, responseMode() {}, setTimeout: fn => fn(),
  };
  const app = read('app.js');
  const source = app.slice(app.indexOf('// --- 10. PRIMARY'), app.indexOf('// --- 11. RAYCAST'));
  vm.createContext(context); vm.runInContext(source, context);
  return { nodes, context, entries, presence,
    go(delta) { position += delta; location.hash = entries[position]; events.popstate(); },
    hash(hash) { location.hash = hash; events.hashchange(); }
  };
}

test('direct link and refresh restore Bank Lookup without adding history', () => {
  for (let attempt = 0; attempt < 2; attempt++) {
    const h = navigationHarness('#bank-lookup');
    h.context.restoreRoute();
    assert.equal(h.nodes.bankview.hidden, false);
    assert.equal(h.nodes.homeview.hidden, true);
    assert.equal(h.nodes['subnav-phone'].hidden, true);
    assert.equal(h.nodes['subnav-chat'].hidden, true);
    assert.equal(h.nodes['desk-bank-btn'].getAttribute('aria-pressed'), 'true');
    assert.equal(h.nodes['desk-phone-btn'].getAttribute('aria-pressed'), 'false');
    assert.equal(h.entries.length, 1);
    assert.equal(h.presence.at(-1), null);
  }
});
test('Back/Forward switches actual views and does not duplicate history', () => {
  const h = navigationHarness('#home');
  h.context.restoreRoute();
  h.nodes['desk-bank-btn'].onclick();
  h.nodes['desk-phone-btn'].onclick();
  assert.equal(h.nodes.notesview.hidden, false);
  h.go(-1);
  assert.equal(h.nodes.bankview.hidden, false);
  h.go(-1);
  assert.equal(h.nodes.homeview.hidden, false);
  h.go(1);
  assert.equal(h.nodes.bankview.hidden, false);
  h.go(1);
  assert.equal(h.nodes.notesview.hidden, false);
  assert.equal(h.nodes.bankview.hidden, true);
  assert.equal(h.entries.length, 3);
});
test('hash changes and existing direct links retain their sections and counter keys', () => {
  const h = navigationHarness();
  for (const [hash, view, presence] of [
    ['#bank-lookup', 'bankview', null], ['#chat-formatter', 'formatview', 'chat-formatter'],
    ['#customer-faqs', 'faqview', null], ['#notes', 'notesview', null],
    ['#pif-quote', 'payoffview', 'pay-off'], ['#pay-off', 'payoffview', 'pay-off'],
    ['#brand-directory', 'brandsview', null], ['#payroll-deposits', 'payrollview', 'payroll-deposits'],
    ['#usage', 'usage-panel', null], ['#home', 'homeview', null]
  ]) {
    h.hash(hash);
    assert.equal(h.nodes[view].hidden, false, hash);
    assert.equal(h.presence.at(-1), presence, hash);
    assert.equal(h.nodes.bankview.hidden, hash !== '#bank-lookup');
  }
});
test('command palette markup and real command dispatch register Bank Lookup', () => {
  assert.match(read('index.html'), /data-action="open-bank"/);
  const h = navigationHarness();
  const source = read('app.js');
  const start = source.indexOf('function executeCommand(action)');
  const end = source.indexOf('\n}', start) + 2;
  vm.runInContext(source.slice(start, end), h.context);
  h.context.executeCommand('open-bank');
  assert.equal(h.nodes.bankview.hidden, false);
  assert.equal(h.context.location.hash, '#bank-lookup');
  assert.equal(h.nodes['bank-routing-number'].focused, true);
});

test('HTML IDs and Bank Lookup label/description references are unique and resolve', () => {
  const html = read('index.html');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML IDs');
  const bank = html.slice(html.indexOf('<section id="bankview"'), html.indexOf('  </main>'));
  for (const match of bank.matchAll(/(?:aria-labelledby|aria-describedby|for)="([^"]+)"/g)) {
    for (const id of match[1].split(' ')) assert.ok(ids.includes(id), 'Missing reference ' + id);
  }
  for (const match of [...bank.matchAll(/\bid="([^"]+)"/g)]) {
    assert.ok(!/[\u0000-\u001f]/.test(match[1]));
  }
});

test('mock implementation has no network, storage, HTML injection, or live-mode path', () => {
  const service = read('bank-lookup-service.js'), ui = read('bank-lookup-ui.js');
  assert.doesNotMatch(service + ui, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage)\b/);
  assert.doesNotMatch(service + ui, /https?:\/\/|x-api-key|process\.env|innerHTML/);
  assert.match(read('index.html'), /MOCK DATA.*HISTORICAL DATA.*NOVEMBER 2018/);
  assert.match(read('index.html'), /type="text" inputmode="numeric"/);
  assert.match(read('index.html'), /id="bank-status"[^>]*aria-live="polite"/);
});
