const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

// Run the complete existing application with a minimal, empty document.
// Timers are inert and transport fails if accidentally attempted.
function loadApp() {
  const stored = {}, events = {}, root = { dataset: {}, style: {} };
  const themeHandlers = [];
  const themeButton = { setAttribute() {}, addEventListener(name, fn) { if (name === 'click') themeHandlers.push(fn); } };
  const context = {
    document: {
      documentElement: root,
      getElementById: id => id === 'theme-toggle' ? themeButton : null,
      querySelectorAll: () => [], querySelector: () => null, addEventListener() {}
    },
    window: { addEventListener(name, fn) { events[name] = fn; }, scrollTo() {} },
    location: { protocol: 'file:', hash: '', search: '' },
    localStorage: { getItem: key => stored[key], setItem: (key, value) => { stored[key] = value; } },
    URLSearchParams, URL, Intl, Date,
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    fetch() { throw Error('Regression harness must not make network requests'); },
    module: { exports: {} }
  };
  context.window.location = context.location;
  vm.createContext(context); vm.runInContext(source, context);
  return { context, api: context.module.exports, stored, root, themeHandlers, events };
}

test('complete application initializes and retains EPIC/FAQ catalogs', () => {
  const { api } = loadApp();
  assert.equal(api.epicNotesData.length, 62);
  assert.equal(api.availableEpicNotes.length, 49);
  assert.equal(api.customerFaqsData.length, 18);
  assert.equal(api.DENIAL_REASONS.length, 26);
});
test('theme controller toggles and persists both themes', () => {
  const h = loadApp();
  assert.equal(h.root.dataset.theme, 'light');
  h.themeHandlers[0]();
  assert.equal(h.root.dataset.theme, 'dark');
  assert.equal(h.stored['jp-workspace.theme.v1'], 'dark');
  h.themeHandlers[0]();
  assert.equal(h.root.dataset.theme, 'light');
  assert.equal(h.stored['jp-workspace.theme.v1'], 'light');
});
test('EPIC search prioritizes titles and isolates saved template values', () => {
  const { api } = loadApp();
  assert.ok(api.scoreNoteSearch({ title: 'Customer Verification', body: '' }, 'customer') >
    api.scoreNoteSearch({ title: 'ACH', body: 'customer' }, 'customer'));
  api.setTemplateValue('one', 'followup', '8 PM');
  api.setTemplateValue('two', 'followup', '9 PM');
  assert.equal(api.getTemplateValue('one', 'followup'), '8 PM');
  assert.equal(api.getTemplateValue('two', 'followup'), '9 PM');
});
test('FAQ search returns relevant results and supports category filtering', () => {
  const { api } = loadApp();
  const military = api.searchFaqs('military');
  assert.ok(military.length > 0);
  assert.match(JSON.stringify(military), /military/i);
  assert.ok(api.searchFaqs('', 'Payments & Payoffs').every(faq => faq.category === 'Payments & Payoffs'));
});
test('financial cents and fee adjustment calculations remain exact', () => {
  const { api } = loadApp();
  assert.equal(api.parseCents('$1,234.56'), 123456);
  assert.equal(api.formatCurrency(123456), '$1,234.56');
  const fee = api.calculateInterestAdjustment('100.00', '108.74', '104.91');
  assert.equal(fee.adjCents, 9617);
  assert.equal(fee.diffCents, 874);
  assert.equal(fee.notation, '$104.91 - $96.17= Y $8.74');
  assert.equal(api.calculateInterestAdjustment('100', '100', '10').valid, false);
  assert.equal(api.calculateInterestAdjustment('100', '120', '10').valid, false);
});
test('PAY IN FULL notation keeps exact amount, date, and nine-line format', () => {
  const { api } = loadApp();
  const note = api.generatePifNote({ requestDate: '2026-11-15', processDate: '2026-11-16', pifAmount: '100.25' });
  assert.equal(note.split('\n').length, 9);
  assert.match(note, /^PAY IN FULL\nCustomer requested to Pay in Full on 11\/15\/2026/);
  assert.match(note, /PIF Processing Date: 11\/16\/2026\nPIF Amount: \$100.25/);
});
test('business dates skip weekends, federal holidays, and handle leap day', () => {
  const { api } = loadApp();
  assert.equal(api.getNextBusinessDay('2026-11-13'), '2026-11-16');
  assert.equal(api.getNextBusinessDay('2026-11-25'), '2026-11-27');
  assert.equal(api.getNextBusinessDay('2024-02-28'), '2024-02-29');
  assert.equal(api.getNextBusinessDay('2026-12-31'), '2027-01-04');
  assert.equal(api.getSuggestedProcessingDate('Debit Card', '2026-11-16'), '2026-11-16');
  assert.equal(api.getSuggestedProcessingDate('ACH', '2026-11-16'), '2026-11-17');
});
test('Five9 speaker order, timestamps, and chat termination are preserved', () => {
  const { context } = loadApp();
  const raw = 'Sample Agent8:23 am\nHello\nSample Customer8:24 am\nThank you.\nSample Agent8:25 am\nChat terminated by the agent';
  const parsed = context.parseTranscript(raw);
  const options = { agent: 'Sample Agent', customer: 'Sample Customer', label: 'Advice', system: true, timestamps: false };
  const formatted = context.formatTranscript(parsed, options);
  assert.equal(formatted, 'Advice: Hello\nCustomer: Thank you.\nSystem: Chat terminated by the agent');
  assert.match(context.formatTranscript(parsed, { ...options, timestamps: true }), /\[8:23 am\]/);
  assert.doesNotMatch(context.formatTranscript(parsed, { ...options, system: false }), /terminated/);
});
test('payroll finder filters, sorts four most recent deposits, and averages cents', () => {
  const { context } = loadApp();
  const statement = 'Date\tDescription\tAmount\tRunning Total\n' +
    ['11/01/26', '11/08/26', '10/25/26', '10/18/26', '10/11/26'].map(date => `${date}\tSAMPLE PAYROLL\t$100.00\t$500.00`).join('\n') +
    '\n11/09/26\tOTHER TRANSFER\t$900.00\t$1400.00\n11/10/26\tSAMPLE REPAYMENT\t($50.00)\t$1350.00';
  const parsed = context.parsePayrollStatement(statement);
  const found = context.findPayrollDeposits(parsed, 'sample');
  assert.equal(found.matched, 5);
  assert.equal(found.rows.length, 4);
  assert.equal(found.rows[0].date, '11/08/2026');
  assert.equal(parsed.withdrawals, 1);
  assert.match(context.formatPayrollSummary(found.rows), /Average per paycheck: \$100.00/);
});
test('brand inventory, quote generation, and counter abstraction remain available', () => {
  const { context } = loadApp();
  assert.equal(vm.runInContext('payoffBrands.length', context), 8);
  assert.match(context.makeQuote({ amount: '100.25', date: '2026-11-16', today: '2026-11-15' }), /\$100.25/);
  assert.equal(context.makeQuote({ amount: 'abc', date: '2026-11-16' }), '');
  assert.equal(typeof context.JPUsage.setTool, 'function');
  assert.equal(typeof context.JPUsage.trackCopy, 'function');
});

test('Bank Lookup button text palettes exceed 4.5:1 contrast in both themes', () => {
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const bank = fs.readFileSync(path.resolve(__dirname, '../bank-lookup.css'), 'utf8');
  const light = style.slice(style.indexOf(':root {'), style.indexOf(':root[data-theme="dark"]'));
  const dark = style.slice(style.indexOf(':root[data-theme="dark"]'), style.indexOf('Base & Reset'));
  const token = (block, name) => block.match(new RegExp('--' + name + ':\\s*(#[a-f0-9]{6})', 'i'))[1];
  function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  assert.match(bank, /\.bank-lookup \.btn-primary \{ background: var\(--accent-hover\)/);
  assert.match(bank, /:root\[data-theme="dark"\] \.bank-lookup \.btn-primary \{[^}]*color: var\(--bg-app\)/);
  assert.ok(contrast(token(light, 'accent-text'), token(light, 'accent-hover')) >= 4.5);
  assert.ok(contrast(token(dark, 'bg-app'), token(dark, 'accent')) >= 4.5);
  assert.ok(contrast(token(dark, 'bg-app'), token(dark, 'accent-hover')) >= 4.5);
});
