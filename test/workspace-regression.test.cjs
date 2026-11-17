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
test('PIF QUOTE notation reuses entered values and defaults pending payment to NA', () => {
  const { api } = loadApp();
  const note = api.generatePifQuoteNote({ amount: '1189.33', date: '2026-11-16', decision: 'Declined' });
  assert.equal(note.split('\n').length, 5);
  assert.match(note, /^PIF QUOTE \(PENDING AND EXISTING LOANS\)\nCustomer Requested Pay in Full Quote\n/);
  assert.match(note, /Advised PIF amount is: \$1,189\.33 for pay off date of 11\/16\/2026, advised customer quote is only good for the date quoted, as interest is accrued daily, and offered to set up payment for the customer\./);
  assert.match(note, /Did Customer Accept\/Decline to Set Up PIF: Declined/);
  assert.match(note, /Notified Customer of Pending Payment \(if applicable\): NA$/);
});
test('PIF QUOTE notation tracks input changes and rejects incomplete input', () => {
  const { api } = loadApp();
  const accepted = api.generatePifQuoteNote({ amount: '752.30', date: '2026-11-03', decision: 'Accepted', pendingNotify: 'Card ending 4242' });
  assert.match(accepted, /Advised PIF amount is: \$752\.30 for pay off date of 11\/03\/2026/);
  assert.match(accepted, /Did Customer Accept\/Decline to Set Up PIF: Accepted/);
  assert.match(accepted, /Notified Customer of Pending Payment \(if applicable\): Card ending 4242$/);
  assert.equal(api.generatePifQuoteNote({ amount: '1.00', date: '2026-11-16', decision: 'Accepted', pendingNotify: '   ' }).split('\n').pop(), 'Notified Customer of Pending Payment (if applicable): NA');
  assert.equal(api.generatePifQuoteNote({ amount: '', date: '2026-11-16', decision: 'Declined' }), '');
  assert.equal(api.generatePifQuoteNote({ amount: '0', date: '2026-11-16', decision: 'Declined' }), '');
  assert.equal(api.generatePifQuoteNote({ amount: 'abc', date: '2026-11-16', decision: 'Declined' }), '');
  assert.equal(api.generatePifQuoteNote({ amount: '100.00', date: '', decision: 'Declined' }), '');
  assert.equal(api.generatePifQuoteNote({ amount: '100.00', date: '2026-13-45', decision: 'Declined' }), '');
  assert.equal(api.generatePifQuoteNote({ amount: '100.00', date: '2026-11-16', decision: '' }), '');
  assert.equal(api.generatePifQuoteNote({ amount: '100.00', date: '2026-11-16', decision: 'Accepted-ish' }), '');
});
test('Pay in Full notation preserves entered method, disclosure, fees, and authorization values', () => {
  const { api } = loadApp();
  const note = api.generatePifNote({
    requestDate: '2026-11-03',
    processDate: '2026-11-04',
    pifAmount: '752.30',
    paymentMethod: 'ACH',
    disclosureRead: 'Y',
    managedFees: '$104.91 - $96.17= Y $8.74',
    pendingNotify: 'NA',
    authEmailSent: 'Y'
  });
  assert.equal(note.split('\n').length, 9);
  assert.match(note, /^PAY IN FULL\nCustomer requested to Pay in Full on 11\/03\/2026\nPIF Processing Date: 11\/04\/2026\nPIF Amount: \$752\.30\nPayment Method: ACH\nPAYMENT DISCLOSURE READ: Y\nManaged Fee\(s\) \(if applicable\): \$104\.91 - \$96\.17= Y \$8\.74\nNotified Customer of Pending Payment \(if applicable\): NA\nPAYMENT AUTHORIZATION EMAIL SENT: Y$/);
  const no = api.generatePifNote({ requestDate: '2026-11-03', processDate: '2026-11-04', pifAmount: '752.30', disclosureRead: 'N', authEmailSent: 'N' });
  assert.match(no, /PAYMENT DISCLOSURE READ: N/);
  assert.match(no, /PAYMENT AUTHORIZATION EMAIL SENT: N$/);
});
test('mode switcher exposes the quote and pay-off workflows without losing legacy booleans', () => {
  const { api, context } = loadApp();
  const calls = [];
  vm.runInContext('globalThis.__tools = []; globalThis.JPUsage.setTool = name => globalThis.__tools.push(name);', context);
  context.responseMode('quote');
  context.responseMode('pay');
  context.responseMode(false);
  context.responseMode(true);
  assert.deepEqual([...context.__tools], ['pif-quote', 'pay-off', 'pif-quote', 'pay-off']);
  assert.equal(typeof api.responseMode, 'function');
  assert.equal(typeof api.updatePayoffNotation, 'function');
});
test('updatePayoffNotation normalizes empty and whitespace-only pending payment to NA at the call site', () => {
  const { context } = loadApp();
  const els = {};
  const field = (id, value) => (els[id] = { id, value, textContent: '', disabled: false, addEventListener() {} });
  field('pay-authdate', '2026-11-03'); field('pay-date', '2026-11-04'); field('pay-amount', '752.30');
  field('pay-method', 'ACH'); field('pay-disclosure', 'Y'); field('pay-fees', '');
  field('pay-pending', 'NA'); field('pay-authemail', 'Y');
  field('payoff-notation-output', ''); field('copy-payoff-notation', ''); field('payoff-notation-status', '');
  context.document.getElementById = id => els[id] || null;
  const pendingLine = () => els['payoff-notation-output'].value.split('\n')[7];
  for (const [input, expected] of [['', 'NA'], ['   ', 'NA'], ['\t \n', 'NA'], ['NA', 'NA'], ['Card ending 4242', 'Card ending 4242'], ['  Card ending 4242  ', 'Card ending 4242']]) {
    els['pay-pending'].value = input;
    context.updatePayoffNotation();
    assert.equal(pendingLine(), `Notified Customer of Pending Payment (if applicable): ${expected}`, JSON.stringify(input));
    assert.equal(els['payoff-notation-output'].value.split('\n').length, 9);
    assert.equal(els['copy-payoff-notation'].disabled, false);
  }
  // The shared helper itself is unchanged: it does not trim or default on its own for whitespace.
  const { api } = loadApp();
  assert.match(api.generatePifNote({ requestDate: '2026-11-03', processDate: '2026-11-04', pifAmount: '1.00' }), /Pending Payment \(if applicable\): NA\n/);
});
test('Pay in Full notation is generated from the Pay Off Script view itself', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const payoff = html.slice(html.indexOf('id="pay-view"'), html.indexOf('id="brandsview"'));
  // The standalone Pay in Full tab and its duplicate inputs are gone.
  assert.doesNotMatch(html, /pitf-/);
  assert.equal((html.match(/id="payoff-mode-switcher"/g) || []).length, 1);
  const switcher = html.slice(html.indexOf('id="payoff-mode-switcher"'), html.indexOf('id="response-clear"'));
  assert.equal((switcher.match(/class="desk-btn(?=\s|")/g) || []).length, 2);
  assert.match(switcher, /id="quote-tab"/);
  assert.match(switcher, /id="pay-tab"/);
  // The notation preview lives inside the Pay Off Script view with its own copy button.
  assert.match(payoff, /id="payoff-notation-output"/);
  assert.match(payoff, /id="copy-payoff-notation"/);
  assert.match(payoff, /id="payoff-notation-status"/);
  // Only the fields with no Pay Off Script equivalent are added; the rest are reused.
  for (const id of ['pay-amount', 'pay-authdate', 'pay-date', 'pay-method', 'pay-disclosure', 'pay-fees', 'pay-pending', 'pay-authemail']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist exactly once`);
  }
  assert.equal((payoff.match(/id="pay-amount"/g) || []).length, 1, 'the amount input is reused, not duplicated');
  assert.match(payoff, /id="pay-pending"[^>]*value="NA"/, 'pending payment defaults to NA');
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
test('payroll finder entry lives exclusively under the Phone Desk subnav', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const phone = html.slice(html.indexOf('id="subnav-phone"'), html.indexOf('id="subnav-chat"'));
  const chat = html.slice(html.indexOf('id="subnav-chat"'), html.indexOf('class="subnav-meta"'));
  assert.equal((phone.match(/Payroll Deposit Finder/g) || []).length, 1, 'Phone Desk must expose exactly one payroll entry');
  assert.equal((chat.match(/Payroll Deposit Finder/g) || []).length, 0, 'Chat Desk must not expose a payroll entry');
  assert.match(phone, /id="tab-phone-payroll"/);
  assert.doesNotMatch(html, /tab-chat-payroll/);
  assert.doesNotMatch(html, /Shared Tool/);
  assert.equal((phone.match(/class="subnav-tab(?=\s|")/g) || []).length, 4);
  assert.equal((chat.match(/class="subnav-tab(?=\s|")/g) || []).length, 3);
  const command = html.slice(html.indexOf('data-action="open-payroll"'), html.indexOf('data-action="toggle-theme"'));
  assert.match(command, /Phone Desk/);
  assert.doesNotMatch(command, /Chat Desk/);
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

test('Chat Desk Pay Off Script Stage 2 and Stage 3 render revised templates and bind inputs dynamically', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="followup-prompt-text"[^>]*>Complete details on the left to generate the follow-up &amp; contact script\.<\/p>/);

  const els = {};
  const field = (id, value = '') => (els[id] = { id, value, textContent: '', disabled: false, addEventListener() {} });
  field('pay-brand', 'Minto Money');
  field('pay-name', '  Jane   Doe  ');
  field('pay-amount', '$752.30');
  field('pay-date', '2026-11-04');
  field('pay-authdate', '2026-11-03');
  field('pay-lastfour', '4242');
  field('pay-phone', '(844) 456-4686');
  field('pay-output', '');
  field('consent-prompt-text', '');
  field('followup-prompt-text', '');
  field('copy-payoff', '');
  field('copy-question', '');
  field('copy-consent', '');
  field('copy-followup', '');

  const { context } = loadApp();
  context.document.getElementById = id => els[id] || null;
  context.updateResponses();

  const expectedConsent = 'Jane Doe, your request to pay this loan in full will be processed today in the amount of $752.30. Please be advised that processing may take 1-2 business days to be reflected in your bank account. Once this payment has been posted successfully, this account will be paid in full, and you will receive an email notification.';
  const expectedFollowup = 'You, Jane Doe, have agreed to make a payment to Minto Money in the amount of $752.30 on 11/04/26 via your bank account ending in 4242. You are authorizing this transaction on 11/03/26. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at (844) 456-4686.';

  assert.equal(els['consent-prompt-text'].textContent, expectedConsent);
  assert.equal(els['followup-prompt-text'].textContent, expectedFollowup);
  assert.equal(
    els['pay-output'].value,
    [
      'Alright, will you be using your checking account information on file to make the payment?',
      expectedConsent,
      expectedFollowup
    ].join('\n\n')
  );
  assert.equal(els['copy-consent'].disabled, false);
  assert.equal(els['copy-followup'].disabled, false);
  assert.equal(els['copy-payoff'].disabled, false);

  els['pay-name'].value = '';
  context.updateResponses();
  assert.equal(els['consent-prompt-text'].textContent, 'Complete details on the left to generate the authorization consent script.');
  assert.equal(els['followup-prompt-text'].textContent, 'Complete details on the left to generate the follow-up & contact script.');
  assert.equal(els['copy-consent'].disabled, true);
  assert.equal(els['copy-followup'].disabled, true);
});
