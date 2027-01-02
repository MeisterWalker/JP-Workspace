const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const brandsConfigSource = fs.readFileSync(path.resolve(__dirname, '../brands.config.js'), 'utf8');
const statesConfigSource = fs.readFileSync(path.resolve(__dirname, '../states.config.js'), 'utf8');
const usMapPathsSource = fs.readFileSync(path.resolve(__dirname, '../us-map-paths.js'), 'utf8');
const scriptsConfigSource = fs.readFileSync(path.resolve(__dirname, '../scripts.config.js'), 'utf8');
const epicNotesDataSource = fs.readFileSync(path.resolve(__dirname, '../epic-notes-data.js'), 'utf8');
const epicAutoDetectSource = fs.readFileSync(path.resolve(__dirname, '../epic-auto-detect.js'), 'utf8');
const situationFinderSource = fs.readFileSync(path.resolve(__dirname, '../situation-finder.js'), 'utf8');
const paymentUtilsSource = fs.readFileSync(path.resolve(__dirname, '../paymentUtils.js'), 'utf8');
const payrollEngineSource = fs.readFileSync(path.resolve(__dirname, '../payroll-engine.js'), 'utf8');
const apiClientSource = fs.readFileSync(path.resolve(__dirname, '../api-client.js'), 'utf8');
const lazyLoaderSource = fs.readFileSync(path.resolve(__dirname, '../lazy-loader.js'), 'utf8');
const agentDrillSource = fs.readFileSync(path.resolve(__dirname, '../agent-drill.js'), 'utf8');
const source = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

function runAppBundle(ctx, { includeAgentDrill = true } = {}) {
  if (!ctx.globalThis) ctx.globalThis = ctx;
  vm.runInContext(brandsConfigSource, ctx);
  vm.runInContext(statesConfigSource, ctx);
  vm.runInContext(usMapPathsSource, ctx);
  vm.runInContext(scriptsConfigSource, ctx);
  vm.runInContext(epicNotesDataSource, ctx);
  vm.runInContext(epicAutoDetectSource, ctx);
  vm.runInContext(situationFinderSource, ctx);
  vm.runInContext(paymentUtilsSource, ctx);
  vm.runInContext(payrollEngineSource, ctx);
  vm.runInContext(apiClientSource, ctx);
  vm.runInContext(lazyLoaderSource, ctx);
  vm.runInContext(source, ctx);
  if (includeAgentDrill) {
    vm.runInContext(agentDrillSource, ctx);
  }
}

// Run the complete existing application with a minimal, empty document.
// Timers are inert and transport fails if accidentally attempted.
function loadApp(customEls = null, initialStorage = null, extraDoc = null) {
  const stored = initialStorage ? { ...initialStorage } : {}, events = {}, windowListeners = {}, root = { dataset: {}, style: {} };
  const themeHandlers = [];
  const themeButton = { setAttribute() { }, addEventListener(name, fn) { if (name === 'click') themeHandlers.push(fn); } };
  const context = {
    document: {
      documentElement: root,
      getElementById: id => (customEls && customEls[id]) || (id === 'theme-toggle' ? themeButton : null),
      querySelectorAll: () => [], querySelector: () => null, addEventListener() { },
      ...(extraDoc || {}),
    },
    window: {
      addEventListener(name, fn) {
        if (!windowListeners[name]) {
          windowListeners[name] = [];
          events[name] = ev => windowListeners[name].forEach(handler => handler(ev));
        }
        windowListeners[name].push(fn);
      },
      scrollTo() { }
    },
    location: { protocol: 'file:', hash: '', search: '' },
    localStorage: { getItem: key => stored[key], setItem: (key, value) => { stored[key] = value; } },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() { }, setTimeout: () => 0, clearTimeout() { },
    fetch() { throw Error('Regression harness must not make network requests'); },
    module: { exports: {} }
  };
  context.window.location = context.location;
  vm.createContext(context); runAppBundle(context);
  return { context, api: context.module.exports, stored, root, themeHandlers, events };
}

test('complete application initializes and retains EPIC/FAQ catalogs', () => {
  const { api } = loadApp();
  assert.equal(api.epicNotesData.length, 64);
  assert.equal(api.availableEpicNotes.length, 51);
  assert.equal(api.customerFaqsData.length, 23);
  assert.equal(api.DENIAL_REASONS.length, 26);
});
test('QA calculator is a shared sidebar tool with deep links and isolated desk navigation', () => {
  const makeNode = () => ({ hidden: false, textContent: '', dataset: {}, setAttribute() {}, addEventListener() {},
    classList: { toggle() {}, remove() {}, add() {} } });
  const nodes = Object.fromEntries(['qa-calculator-view', 'desk-qa-btn', 'grammarview', 'subnav-phone', 'subnav-chat',
    'chat-session-bar', 'status-current-desk', 'status-current-tool', 'topbar-section-title'].map(id => [id, makeNode()]));
  const { context } = loadApp(nodes);
  for (const desk of ['phone', 'chat']) {
    context.JPWorkspaceRouter.routeTo(desk, desk === 'phone' ? 'notes' : 'payoff', false);
    const selectedDesk = context.JPWorkspaceRouter.getCurrentDesk();
    context.JPWorkspaceRouter.routeTo(selectedDesk, 'qa-calculator', false);
    assert.equal(nodes['qa-calculator-view'].hidden, false);
    assert.equal(nodes.grammarview.hidden, true);
    assert.equal(nodes['subnav-phone'].hidden, true);
    assert.equal(nodes['subnav-chat'].hidden, true);
    assert.equal(nodes['chat-session-bar'].hidden, true);
    assert.equal(nodes['status-current-desk'].textContent, 'Tools');
    assert.equal(nodes['status-current-tool'].textContent, 'QA Calculator');
    assert.equal(nodes['topbar-section-title'].textContent, 'QA Calculator');
    assert.equal(context.JPWorkspaceRouter.getCurrentDesk(), selectedDesk);
    context.JPWorkspaceRouter.routeTo(selectedDesk, 'grammar', false);
    assert.equal(nodes['qa-calculator-view'].hidden, true);
  }
  context.location.hash = '#qa-calculator';
  context.JPWorkspaceRouter.restoreRoute();
  assert.equal(nodes['qa-calculator-view'].hidden, false);
});
test('theme controller toggles and persists both themes', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /^<!doctype html>\s*<html lang="en" data-theme="dark">/i, 'initial HTML defaults to Night Mode');
  assert.match(html, /<script src="prepaint\.js"><\/script>\s*<link rel="stylesheet"/, 'pre-paint external script must exist before stylesheets');
  const prepaint = fs.readFileSync(path.resolve(__dirname, '../prepaint.js'), 'utf8');
  assert.match(prepaint, /localStorage\.getItem\(['"]jp-workspace\.theme\.v1['"]\)[\s\S]*?'dark'/);

  const h = loadApp();
  assert.equal(h.root.dataset.theme, 'dark');
  h.themeHandlers[0]();
  assert.equal(h.root.dataset.theme, 'light');
  assert.equal(h.stored['jp-workspace.theme.v1'], 'light');
  h.themeHandlers[0]();
  assert.equal(h.root.dataset.theme, 'dark');
  assert.equal(h.stored['jp-workspace.theme.v1'], 'dark');

  // Even when OS prefers light mode, unstored first-time visitors default to Night Mode.
  const lightOsStored = {}, lightOsRoot = { dataset: {}, style: {} };
  const lightOsCtx = {
    document: { documentElement: lightOsRoot, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null, addEventListener() { } },
    window: { addEventListener() { }, scrollTo() { }, matchMedia: () => ({ matches: false, addEventListener() { } }) },
    location: { protocol: 'file:', hash: '', search: '' },
    localStorage: { getItem: key => lightOsStored[key], setItem: (k, v) => { lightOsStored[k] = v; } },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() { }, setTimeout: () => 0, clearTimeout() { },
    fetch() { throw Error('No network'); },
    module: { exports: {} }
  };
  lightOsCtx.window.location = lightOsCtx.location;
  vm.createContext(lightOsCtx); runAppBundle(lightOsCtx);
  assert.equal(lightOsRoot.dataset.theme, 'dark', 'must default to Night Mode for unstored visitors');

  // Saved light preference in localStorage is respected.
  lightOsStored['jp-workspace.theme.v1'] = 'light';
  const savedLightCtx = { ...lightOsCtx, document: { ...lightOsCtx.document, documentElement: { dataset: {}, style: {} } }, module: { exports: {} } };
  vm.createContext(savedLightCtx); runAppBundle(savedLightCtx);
  assert.equal(savedLightCtx.document.documentElement.dataset.theme, 'light', 'saved Day Mode preference must be respected');
});
test('EPIC search prioritizes titles and isolates saved template values', () => {
  const { api, context } = loadApp();
  assert.ok(api.scoreNoteSearch({ title: 'Customer Verification', body: '' }, 'customer') >
    api.scoreNoteSearch({ title: 'ACH', body: 'customer' }, 'customer'));
  const topThree = [
    'note-customer-verification-cs',
    'note-verification-questions-complete',
    'note-verification-questions-rc-vip-af',
  ];
  for (const query of ['ver', 'verify', 'verification']) {
    const ids = Array.from(context.rankEpicNotes(query), note => note.id);
    assert.deepEqual(ids.slice(0, 3).sort(), topThree, query);
    assert.ok(!ids.includes('note-customer-verification-gaia'), 'Excluded templates stay excluded');
    assert.ok(!ids.includes('note-banking-verification-manual-3way'), 'Excluded templates stay excluded');
  }
  for (const [query, expected] of [
    ['verification complete', 'note-verification-questions-complete'],
    ['rc vip', 'note-verification-questions-rc-vip-af'],
    ['  RC/VIP  ', 'note-verification-questions-rc-vip-af'],
    ['customer verification', 'note-customer-verification-cs'],
    ['underwriting questions', 'note-verification-questions-complete'],
  ]) {
    assert.equal(context.rankEpicNotes(query)[0]?.id, expected, query);
  }
  assert.equal(api.scoreNoteSearch({ title: 'Reversal' }, 'ver'), 0);
  assert.equal(api.scoreNoteSearch({ title: 'Payment Request', body: 'Customer called today' }, 'payment verification'), 0);
  api.setTemplateValue('one', 'followup', '8 PM');
  api.setTemplateValue('two', 'followup', '9 PM');
  assert.equal(api.getTemplateValue('one', 'followup'), '8 PM');
  assert.equal(api.getTemplateValue('two', 'followup'), '9 PM');
});
test('One EPIC search filters notes, suggests workflows, respects categories, and clears without losing drafts', () => {
  const makeNode = () => {
    const listeners = {}, attributes = {};
    return { value: '', hidden: false, innerHTML: '', textContent: '', dataset: {},
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      addEventListener(event, fn) { (listeners[event] ||= []).push(fn); },
      dispatch(event, extra = {}) { (listeners[event] || []).forEach(fn => fn({ target: this, ...extra })); },
      setAttribute(name, value) { attributes[name] = String(value); },
      getAttribute(name) { return attributes[name]; },
      querySelectorAll() { return []; }, querySelector() { return null; }, focus() {},
    };
  };
  const ids = ['notes-search-input', 'notes-search-clear', 'notes-situation-results', 'notes-situation-bar', 'notes-browse-hero', 'notes-browse-heading', 'notes-browse-search-hint', 'notes-browse-count'];
  const els = Object.fromEntries(ids.map(id => [id, makeNode()]));
  const { context, api } = loadApp(els);
  api.setTemplateValue('note-rescind-pending', 'saved-example', 'Keep this draft');
  const search = query => { els['notes-search-input'].value = query; els['notes-search-input'].dispatch('input'); };
  search('verification complete');
  assert.equal(vm.runInContext('lastRenderedBrowseNotes[0].id', context), 'note-verification-questions-complete');
  assert.equal(els['notes-browse-hero'].getAttribute('data-searching'), 'true');
  search('cx wants to cancel payment from yesterday');
  assert.match(els['notes-situation-results'].innerHTML, /data-branch-id="pending"/);
  assert.match(els['notes-situation-results'].innerHTML, /data-branch-id="processed"/);
  assert.doesNotMatch(els['notes-situation-results'].innerHTML, /Matching notes|data-situation-note-id/);
  assert.ok(vm.runInContext('lastRenderedBrowseNotes.some(note => note.id === "note-rescind-pending")', context));
  vm.runInContext('activeNotesCategory = "Verification & Underwriting"; filterEpicNotes();', context);
  assert.equal(els['notes-situation-results'].hidden, true);
  els['notes-search-clear'].onclick();
  assert.equal(els['notes-search-input'].value, '');
  assert.equal(els['notes-situation-bar'].hidden, true);
  assert.equal(els['notes-browse-hero'].getAttribute('data-searching'), 'false');
  assert.equal(vm.runInContext('lastRenderedBrowseNotes.length', context), 51);
  assert.equal(api.getTemplateValue('note-rescind-pending', 'saved-example'), 'Keep this draft');
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.doesNotMatch(html, /id="notes-situation-input"|id="notes-situation-clear"/);
});

test('FAQ search returns relevant results and supports category filtering', () => {
  const { api } = loadApp();
  const military = api.searchFaqs('military');
  assert.ok(military.length > 0);
  assert.match(JSON.stringify(military), /military/i);
  const installment = api.searchFaqs('installment loan');
  assert.ok(installment.some(faq => faq.id === 'faq-installment-loan'));
  const installmentFaq = installment.find(faq => faq.id === 'faq-installment-loan');
  assert.match(installmentFaq.answer, /The term of the loan may vary but is typically 10-16 months\./);
  assert.match(installmentFaq.answer, /Examples of Installment Loans: Auto Loans, Mortgage Loans, Student Loans$/);
  const verify = api.searchFaqs('verify');
  const verifyFaq = verify.find(faq => faq.id === 'faq-verify');
  assert.ok(verifyFaq);
  assert.equal(verifyFaq.question, 'Why/What is verified?');
  assert.match(verifyFaq.answer, /Employment, Income, and Pay-dates\./);
  assert.match(verifyFaq.answer, /"Does this help answer your question\?"$/);
  const approvedByPhrase = api.searchFaqs('already approved').find(faq => faq.id === 'faq-already-approved');
  const approvedByDocs = api.searchFaqs('signing the loan documents').find(faq => faq.id === 'faq-already-approved');
  assert.ok(approvedByPhrase && approvedByDocs && approvedByPhrase.id === approvedByDocs.id);
  assert.equal(approvedByPhrase.question, 'I thought I was already approved for the loan?');
  assert.match(approvedByPhrase.answer, /Pre-Approved based on the information/);
  assert.match(approvedByPhrase.answer, /The contract is not binding until your loan is finalized and processed\./);
  const storingFaq = api.searchFaqs('storing customer information').find(faq => faq.id === 'faq-storing-customer-info');
  assert.ok(storingFaq);
  assert.equal(storingFaq.question, 'Storing Customer Information');
  assert.equal(storingFaq.answer, 'Financial service companies are required to retain application information in accordance with Federal law. For this reason, we are unable to remove your information from our system.');
  const qualificationsFaq = api.searchFaqs('qualifications').find(faq => faq.id === 'faq-qualifications');
  assert.ok(qualificationsFaq);
  assert.equal(qualificationsFaq.question, 'Qualifications');
  assert.equal(qualificationsFaq.answer, 'To be eligible for a loan you need to be at least 18 years old, have a valid checking account registered in your name, and an active source of income.');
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
test('PAY IN FULL notation keeps exact amount, date, and twelve-line format', () => {
  const { api } = loadApp();
  const note = api.generatePifNote({ requestDate: '2026-11-15', processDate: '2026-11-16', pifAmount: '100.25' });
  assert.equal(note.split('\n').length, 12);
  assert.match(note, /^PAY IN FULL\nCustomer requested to Pay in Full on: 11\/15\/26/);
  assert.match(note, /PIF Processing Date: 11\/16\/26\nPIF Amount: \$100.25/);
});
test('PIF QUOTE notation reuses entered values and defaults pending payment to NA', () => {
  const { api } = loadApp();
  const note = api.generatePifQuoteNote({ amount: '1189.33', date: '2026-11-16', decision: 'Declined' });
  assert.equal(note.split('\n').length, 5);
  assert.match(note, /^PIF QUOTE \(PENDING AND EXISTING LOANS\)\nCustomer Requested Pay in Full Quote\n/);
  assert.match(note, /Advised PIF amount is: \$1,189\.33 for pay off date of 11\/16\/26, advised customer quote is only good for the date quoted, as interest is accrued daily, and offered to set up payment for the customer\./);
  assert.match(note, /Did Customer Accept\/Decline to Set Up PIF: Declined/);
  assert.match(note, /Notified Customer of Pending Payment \(if applicable\): NA$/);
});
test('PIF QUOTE notation tracks input changes and rejects incomplete input', () => {
  const { api } = loadApp();
  const accepted = api.generatePifQuoteNote({ amount: '752.30', date: '2026-11-03', decision: 'Accepted', pendingNotify: 'Card ending 4242' });
  assert.match(accepted, /Advised PIF amount is: \$752\.30 for pay off date of 11\/03\/26/);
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
  assert.equal(note.split('\n').length, 12);
  assert.match(note, /^PAY IN FULL\nCustomer requested to Pay in Full on: 11\/03\/26\nPIF Processing Date: 11\/04\/26\nPIF Amount: \$752\.30\nPayment Method: ACH\nIf Payment Method is Debit Card:\n• Agent validated there is no DC Dispute Flag on the account: N\n• Agent reviewed the Policy for utilizing bank account on file via ACH N\nPAYMENT DISCLOSURE READ: Y\nManaged Fee\(s\) \(if applicable\): \$104\.91 - \$96\.17= Y \$8\.74\nNotified Customer of Pending Payment \(if applicable\): NA\nPAYMENT AUTHORIZATION EMAIL SENT: Y$/);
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
  const field = (id, value) => (els[id] = { id, value, textContent: '', disabled: false, addEventListener() { } });
  field('pay-authdate', '2026-11-03'); field('pay-date', '2026-11-04'); field('pay-amount', '752.30');
  field('pay-method', 'ACH'); field('pay-disclosure', 'Y'); field('pay-fees', '');
  field('pay-method', 'ACH'); field('pay-disclosure', 'Y');
  field('pay-pending', 'NA'); field('pay-authemail', 'Y');
  field('payoff-notation-output', ''); field('copy-payoff-notation', ''); field('payoff-notation-status', '');
  context.document.getElementById = id => els[id] || null;
  const pendingLine = () => els['payoff-notation-output'].value.split('\n')[10];
  for (const [input, expected] of [['', 'NA'], ['   ', 'NA'], ['\t \n', 'NA'], ['NA', 'NA'], ['Card ending 4242', 'Card ending 4242'], ['  Card ending 4242  ', 'Card ending 4242']]) {
    els['pay-pending'].value = input;
    context.updatePayoffNotation();
    assert.equal(pendingLine(), `Notified Customer of Pending Payment (if applicable): ${expected}`, JSON.stringify(input));
    assert.equal(els['payoff-notation-output'].value.split('\n').length, 12);
    assert.equal(els['copy-payoff-notation'].disabled, false);
  }
  // The shared helper itself is unchanged: it does not trim or default on its own for whitespace.
  const { api } = loadApp();
  assert.match(api.generatePifNote({ requestDate: '2026-11-03', processDate: '2026-11-04', pifAmount: '1.00' }), /Pending Payment \(if applicable\): NA\n/);
});
test('Pay Off Stage 1 and Stage 2 require a valid account ending for ACH', () => {
  const { context } = loadApp();
  const base = { brand: vm.runInContext('payoffBrands[0]', context), name: 'Jane Doe', amount: '752.30', paymentDate: '2026-11-04', authorizationDate: '2026-11-03', phone: '8005551234' };
  const generated = context.makePayoff({ ...base, lastFour: '4242' });
  assert.equal(generated.stage1, 'Alright, will you be using your checking account information on file ending 4242 to make the payment?');
  assert.equal(generated.disclosure, generated.stage1);
  assert.match(generated.consent, /via your bank account ending in 4242\./);
  for (const lastFour of ['', undefined, '42', '42a4', ' 4242']) {
    assert.equal(context.makePayoff({ ...base, lastFour }), null);
  }
});
test('Pay in Full notation is generated from the Pay Off Script view itself while Managed Fees live in Call Companion', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const payoff = html.slice(html.indexOf('id="pay-view"'), html.indexOf('id="brandsview"'));
  // The standalone Pay in Full tab and its duplicate inputs are gone.
  assert.doesNotMatch(html, /pitf-/);
  assert.equal((html.match(/id="payoff-mode-switcher"/g) || []).length, 1);
  const switcher = html.slice(html.indexOf('id="payoff-mode-switcher"'), html.indexOf('id="response-clear"'));
  assert.equal((switcher.match(/class="desk-btn(?=\s|")/g) || []).length, 3);
  assert.match(switcher, /id="quote-tab"/);
  assert.match(switcher, /id="quote-pending-tab"/);
  assert.match(switcher, /id="pay-tab"/);
  // The notation preview lives inside the Pay Off Script view with its own copy button.
  assert.match(payoff, /id="payoff-notation-output"/);
  assert.match(payoff, /id="copy-payoff-notation"/);
  assert.match(payoff, /id="payoff-notation-status"/);
  assert.doesNotMatch(payoff, /id="pay-output"|id="copy-payoff"|Complete Combined Script/, 'Complete Combined Script removed from Pay Off Script view');
  assert.match(payoff, /id="copy-pay-v1-stage1"[^>]*>Copy Stage 1<\/button>/);
  assert.match(payoff, /id="copy-consent"[^>]*>Copy Stage 2<\/button>/);
  assert.match(payoff, /id="copy-followup"[^>]*>Copy Stage 3<\/button>/);
  assert.match(payoff, /Confirm Payment Account/);
  assert.match(payoff, /Payoff &amp; Payment Authorization/);
  assert.match(payoff, /class="chat-stage-title">Customer Care Contact<\/span>/);
  // Only the fields with no Pay Off Script equivalent are added; the rest are reused.
  for (const id of ['pay-amount', 'pay-authdate', 'pay-date', 'pay-method', 'pay-disclosure', 'pay-pending', 'pay-authemail']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist exactly once`);
  }
  assert.doesNotMatch(payoff, /id="pay-fees"/, 'Redundant manual #pay-fees input removed from Chat Desk');
  assert.equal((payoff.match(/id="pay-amount"/g) || []).length, 1, 'the amount input is reused, not duplicated');
  const pendingSelect = payoff.match(/<select[^>]*id="pay-pending"[\s\S]*?<\/select>/);
  assert.ok(pendingSelect, 'pay-pending must be a <select> dropdown');
  assert.match(pendingSelect[0], /<option value="NA" selected>NA \(Not Applicable\)<\/option>/, 'pending payment defaults to NA');
  assert.match(pendingSelect[0], /<option value="Y">Y \(Yes\)<\/option>/);
  assert.match(pendingSelect[0], /<option value="N">N \(No\)<\/option>/);
  assert.doesNotMatch(html, /id="pay-interest-adj-box"|id="pay-calc-fee-jump"|id="pay-originterest"/, 'Duplicate inline Pay Off fee card and jump button removed');
  for (const id of [
    'pay-epicamount', 'pay-manage-fee-btn', 'pay-diff-calc-box', 'pay-diff-badge', 'pay-diff-calc-formula', 'pay-diff-calc-note',
    'shift-pad-tab-fee', 'shift-pad-panel-fee', 'companion-fee-orig-input'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist exactly once`);
  }
});
test('Chat Desk fee calculator computes difference, applies via Call Companion controller, and resets on Clear Details', () => {
  const els = {};
  const makeEl = (id, value = '') => {
    const classes = new Set();
    const listeners = {};
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
      focus() { },
      trigger(ev) { (listeners[ev] || []).forEach(fn => fn({ target: els[id] })); }
    };
    return els[id];
  };
  for (const [id, val] of [
    ['pay-authdate', '2026-11-03'], ['pay-date', '2026-11-04'], ['pay-amount', '752.30'],
    ['pay-epicamount', '761.04'], ['pay-method', 'ACH'],
    ['pay-disclosure', 'Y'], ['pay-pending', 'NA'], ['pay-authemail', 'Y'],
    ['pay-name', 'Jane Doe'], ['pay-lastfour', '4242']
  ]) makeEl(id, val);
  for (const id of [
    'pay-manage-fee-btn', 'pay-diff-badge', 'pay-diff-calc-formula', 'pay-diff-calc-note',
    'payoff-notation-output', 'copy-payoff-notation', 'payoff-notation-status',
    'response-clear', 'pay-v1-stage1-text', 'consent-prompt-text', 'followup-prompt-text'
  ]) makeEl(id, '');
  els['pay-manage-fee-btn'].hidden = true;

  const { context, api } = loadApp(els);
  api.payFeeCalc.setOriginalInterest('$104.91');
  context.updatePayoffNotation();

  assert.equal(els['pay-diff-badge'].textContent, '+$8.74');
  assert.equal(els['pay-diff-calc-formula'].textContent, "EpicLoan ($761.04) − Today's PIF ($752.30)");
  assert.equal(els['pay-diff-calc-note'].textContent, 'EpicLoan is $8.74 higher than PIF quote');
  assert.equal(els['pay-manage-fee-btn'].hidden, false);
  const snap = api.payFeeCalc.getSnapshot();
  assert.equal(snap.needsFeeManagement, true);
  assert.equal(snap.adjResult.adjCents, 9617);
  assert.equal(snap.currentNotation, '$104.91 - $96.17= Y $8.74');

  // Pending Payment dropdown options Y, N, NA flow cleanly into notation.
  for (const val of ['Y', 'N', 'NA']) {
    els['pay-pending'].value = val;
    context.updatePayoffNotation();
    assert.match(els['payoff-notation-output'].value, new RegExp(`Notified Customer of Pending Payment \\(if applicable\\): ${val}\\n`));
  }
  els['pay-pending'].value = 'Y';

  // Confirm & Apply to Note updates the Pay Off Script notation directly from calculator state.
  assert.equal(api.payFeeCalc.apply(), true);
  assert.equal(api.payFeeCalc.getState().confirmed, true);
  assert.match(els['payoff-notation-output'].value, /Managed Fee\(s\) \(if applicable\): \$104\.91 - \$96\.17= Y \$8\.74\n/);

  // Clear Fee clears in-memory origInterest and removes the fee string from the notation preview immediately.
  api.payFeeCalc.clear();
  assert.equal(api.payFeeCalc.getState().origInterest, '$');
  assert.equal(api.payFeeCalc.getState().confirmed, false);
  assert.match(els['payoff-notation-output'].value, /Managed Fee\(s\) \(if applicable\): \n/);

  // Re-apply then Clear Details resets both calculator state and notation preview.
  api.payFeeCalc.setOriginalInterest('$104.91');
  api.payFeeCalc.apply();
  assert.match(els['payoff-notation-output'].value, /Managed Fee\(s\) \(if applicable\): \$104\.91 - \$96\.17= Y \$8\.74\n/);
  els['response-clear'].onclick();
  assert.equal(els['pay-epicamount'].value, '$');
  assert.equal(api.payFeeCalc.getState().origInterest, '$');
  assert.equal(api.payFeeCalc.getState().confirmed, false);
  assert.equal(els['pay-diff-badge'].textContent, '$0.00');
  assert.equal(els['pay-diff-calc-note'].textContent, 'Amounts match');
  assert.equal(els['pay-manage-fee-btn'].hidden, true);
  assert.equal(els['pay-pending'].value, 'NA');
});
test('Phone Desk keeps PAY IN FULL controls and removes the redundant bottom fee card', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const phone = html.slice(html.indexOf('id="notesview"'), html.indexOf('id="faqview"'));
  assert.doesNotMatch(phone, /id="interest-adj-box"|id="notes-right-adj-wrap"/);
  for (const id of ['note-pifamount', 'note-epicamount', 'note-managedfees', 'note-manage-fee-btn', 'diff-calc-box', 'diff-badge', 'diff-calc-formula', 'diff-calc-note']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must remain exactly once`);
  }
  assert.doesNotMatch(html, /id="interest-adj-box"/);
  assert.match(html, /id="shift-pad-panel-fee"/);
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
test('Brand Directory and Payroll Deposit Finder live in the left sidebar Reference group and out of Phone Desk subnav', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const sidebar = html.slice(html.indexOf('id="workspace-sidebar"'), html.indexOf('id="sidebar-backdrop"'));
  const phone = html.slice(html.indexOf('id="subnav-phone"'), html.indexOf('id="subnav-chat"'));
  const chat = html.slice(html.indexOf('id="subnav-chat"'), html.indexOf('class="subnav-meta"'));
  assert.equal((sidebar.match(/id="desk-brands-btn"/g) || []).length, 1, 'Sidebar must expose Brand Directory');
  assert.equal((sidebar.match(/id="desk-payroll-btn"/g) || []).length, 1, 'Sidebar must expose Payroll Deposit Finder');
  assert.equal((phone.match(/Payroll Deposit Finder/g) || []).length, 0, 'Phone Desk subnav must not duplicate Payroll Deposit Finder');
  assert.equal((phone.match(/Brand Directory/g) || []).length, 0, 'Phone Desk subnav must not duplicate Brand Directory');
  assert.equal((chat.match(/Payroll Deposit Finder/g) || []).length, 0, 'Chat Desk must not expose a payroll entry');
  assert.doesNotMatch(html, /id="sidebar-footer-collapse-btn"/, 'Redundant bottom sidebar collapse button must be removed');
  assert.match(html, /id="sidebar-collapse-btn"/, 'Top sidebar collapse button must remain');
  assert.doesNotMatch(html, /tab-chat-payroll/);
  assert.doesNotMatch(html, /Shared Tool/);
  assert.equal((phone.match(/class="subnav-tab(?=\s|")/g) || []).length, 5);
  assert.equal((chat.match(/class="subnav-tab(?=\s|")/g) || []).length, 3);
  assert.doesNotMatch(chat, /id="tab-chat-quote"/, 'Duplicate PIF Quote tab removed from Chat Desk top sub-nav');
  const command = html.slice(html.indexOf('data-action="open-payroll"'), html.indexOf('data-action="toggle-theme"'));
  assert.match(command, /Reference/);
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

test('Chat Desk Pay Off Version 1 renders and copies account confirmation, payoff authorization, and customer care contact in order', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="followup-prompt-text"[^>]*>Complete details on the left to generate the customer care contact line\.<\/p>/);

  const els = {};
  const field = (id, value = '') => (els[id] = { id, value, textContent: '', disabled: false, addEventListener() {}, add() {} });
  field('pay-brand', 'Minto Money');
  field('pay-name', '  Braden   Hawk  ');
  field('pay-amount', '$1,430.77');
  field('pay-date', '2026-12-07');
  field('pay-authdate', '2026-12-06');
  field('pay-lastfour', '9336');
  field('pay-method', 'ACH');
  field('pay-phone');
  field('pay-v1-stage1-text', '');
  field('followup-prompt-text', '');
  field('copy-pay-v1-stage1', '');
  field('copy-consent', '');
  field('copy-followup', '');

  const { context } = loadApp(els);
  field('consent-prompt-text').replaceChildren = function (...nodes) {
    this.children = nodes;
    this.textContent = nodes.map(node => node.textContent).join('');
  };
  context.document.createTextNode = textContent => ({ textContent });
  context.document.createElement = tagName => ({ tagName });
  els['pay-date'].value = '2026-12-07';
  els['pay-authdate'].value = '2026-12-06';
  context.updateResponses();

  const expectedStage1 = 'Alright, will you be using your checking account information on file ending 9336 to make the payment?';
  const expectedConsent = 'Braden Hawk, your request to pay this loan in full will be processed today in the amount of $1,430.77. Please be advised that processing may take 1-2 business days to be reflected in your bank account. Once this payment has been posted successfully, this account will be paid in full, and you will receive an email notification.\n\nYou, Braden Hawk, have agreed to make a payment to Minto Money in the amount of $1,430.77 on 12/07/2026 via your bank account ending in 9336. You are authorizing this transaction on 12/06/2026. Do you agree to this payment? (say yes)';
  const expectedFollowup = 'If you have any additional questions, please contact our customer care team at (844) 446-4686.';

  assert.equal(els['pay-v1-stage1-text'].textContent, expectedStage1);
  assert.equal(els['consent-prompt-text'].textContent, expectedConsent);
  assert.deepEqual(els['consent-prompt-text'].children.filter(node => node.tagName === 'strong').map(node => node.textContent),
    ['Braden Hawk', '$1,430.77', 'Braden Hawk', '1,430.77', '12/07/2026', '9336', '12/06/2026']);
  assert.equal(els['pay-phone'].value, '(844) 446-4686');
  assert.equal(els['followup-prompt-text'].textContent, expectedFollowup);
  assert.equal(els['copy-pay-v1-stage1'].textContent, 'Copy Stage 1');
  assert.equal(els['copy-consent'].textContent, 'Copy Stage 2');
  assert.equal(els['copy-followup'].textContent, 'Copy Stage 3');
  assert.equal(
    context.makePayoff({
      brand: 'Minto Money',
      name: '  Braden   Hawk  ',
      amount: '$1,430.77',
      paymentDate: '2026-12-07',
      authorizationDate: '2026-12-06',
      lastFour: '9336',
      phone: '(844) 446-4686'
    }).full,
    [expectedStage1, expectedConsent, expectedFollowup].join('\n\n')
  );
  const clipboard = [];
  context.navigator = { clipboard: { writeText: async text => { clipboard.push(text); } } };
  const copyIds = ['copy-pay-v1-stage1', 'copy-consent', 'copy-followup'];
  for (const id of copyIds) {
    assert.equal(els[id].disabled, false);
    await els[id].onclick();
  }
  assert.deepEqual(clipboard, [expectedStage1, expectedConsent, expectedFollowup]);

  els['pay-name'].value = '';
  context.updateResponses();
  assert.equal(els['pay-v1-stage1-text'].textContent, 'Complete details on the left to generate the payment account confirmation script.');
  assert.equal(els['consent-prompt-text'].textContent, 'Complete details on the left to generate the payoff and authorization script.');
  assert.equal(els['followup-prompt-text'].textContent, 'Complete details on the left to generate the customer care contact line.');
  for (const id of copyIds) assert.equal(els[id].disabled, true);
});

test('Chat Desk canned response search header, PIF Quote dropdown, and wrapping notation UI are wired', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const payoffSection = html.slice(html.indexOf('id="payoffview"'), html.indexOf('id="brandsview"'));

  for (const id of ['chat-canned-search', 'chat-canned-search-clear', 'chat-canned-cats', 'chat-canned-select', 'chat-canned-empty', 'chat-canned-reset-btn']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.doesNotMatch(html, /Canned Payoff Responses/, 'Renamed everywhere to Script/Canned Response & Epic Notes');
  assert.match(html, /Script\/Canned Response &amp; Epic Notes/);
  const cannedSelect = payoffSection.match(/<select[^>]*id="chat-canned-select"[\s\S]*?<\/select>/);
  assert.ok(cannedSelect);
  assert.equal((cannedSelect[0].match(/<option\b/g) || []).length, 11, 'Unified Payoff / PIF Scripts, Pending Payment + PIF Disclosure, Loan Transfers, Loan Originations, Rescind, Top Up, Follow Up, Skip Payment, Take a Payment, Reschedule Payment, and ACH Reinstatement options');
  assert.match(cannedSelect[0], /<option value="payoff-pif" selected>Payoff Script \/ PIF Quote \+ Pending<\/option>/);
  assert.match(cannedSelect[0], /<option value="pending-pif">Pending Payment \+ Pay in Full Payment Disclosure<\/option>/);
  assert.match(cannedSelect[0], /<option value="loan-transfers">Loan Transfers - Terms &amp; Conditions &amp; Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="loan-originations">Loan Originations - Terms &amp; Conditions &amp; Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="rescind">Rescind Payment Disclosure - Script &amp; Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="top-up">Top Up's - Terms &amp; Conditions &amp; Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="follow-up">Follow Up Times \/ Numbers - EpicLoan Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="skip-payment">Skip Payment - Courtesy Script &amp; Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="take-payment">Take a Payment - Authorization Script &amp; Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="reschedule-payment">Reschedule Payment - Script &amp; Notation<\/option>/);
  assert.match(cannedSelect[0], /<option value="ach-reinstatement">ACH Reinstatement Disclosure - Script &amp; Notation<\/option>/);
  assert.match(payoffSection, /data-chat-cat="all"[^>]*>All \(11\)</);
  assert.match(payoffSection, /data-chat-cat="ach-reinstatement"[^>]*>ACH Reinstatement \(1\)</);
  assert.match(payoffSection, /data-chat-cat="payoff-pif"[^>]*>Payoff &amp; PIF \(2\)</);
  assert.match(payoffSection, /data-chat-cat="loan-transfers"[^>]*>Loan Transfers \(1\)</);
  assert.match(payoffSection, /data-chat-cat="loan-originations"[^>]*>Loan Originations \(1\)</);
  assert.match(payoffSection, /data-chat-cat="rescind"[^>]*>Rescind \(1\)</);
  assert.match(payoffSection, /data-chat-cat="top-up"[^>]*>Top Up's \(1\)</);
  assert.match(payoffSection, /data-chat-cat="follow-up"[^>]*>Follow Up Times \/ Numbers \(1\)</);
  assert.match(payoffSection, /data-chat-cat="skip-payment"[^>]*>Skip Payment \(1\)</);
  assert.match(payoffSection, /<select[^>]*id="quote-pending"[\s\S]*?<option value="NA" selected>NA \(Not Applicable\)<\/option>[\s\S]*?<option value="Y">Y \(Yes\)<\/option>[\s\S]*?<option value="N">N \(No\)<\/option>[\s\S]*?<\/select>/);
  assert.match(payoffSection, /id="quote-output"[^>]*class="quote-output-textarea"/);
  assert.match(style, /\.quote-output-textarea\s*\{[^}]*min-height:\s*98px;/);
  assert.match(style, /\.notation-output-textarea\s*\{[^}]*white-space:\s*pre-wrap;[^}]*overflow-wrap:\s*break-word;[^}]*overflow-x:\s*hidden;/s);
});
test('All amount inputs default to $ and normalize/parse currency cleanly without double $$', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of ['note-pifamount', 'note-epicamount', 'quote-amount', 'pay-amount', 'pay-epicamount', 'companion-fee-orig-input']) {
    assert.match(html, new RegExp(`id="${id}"[^>]*value="\\$"`), `${id} must default to value="$"`);
  }

  const { api, context } = loadApp();
  assert.equal(api.normalizeCurrencyInput(''), '$');
  assert.equal(api.normalizeCurrencyInput('1200'), '$1200');
  assert.equal(api.normalizeCurrencyInput('$1,200.50'), '$1,200.50');
  assert.equal(api.normalizeCurrencyInput('$$1,200.50'), '$1,200.50');
  assert.equal(api.formatCurrencyOnBlur('$'), '$');
  assert.equal(api.formatCurrencyOnBlur('$1200'), '$1,200.00');
  assert.equal(api.hasCurrencyDigits('$'), false);
  assert.equal(api.hasCurrencyDigits('$1200'), true);
  assert.equal(api.parseCents('$'), 0);
  assert.equal(context.responseAmount('$'), '');
  assert.equal(context.responseAmount('$1,200.50'), '$1,200.50');

  const adjEmptyOrig = api.calculateInterestAdjustment('$752.30', '$761.04', '$');
  assert.equal(adjEmptyOrig.hasInput, false);
  assert.equal(adjEmptyOrig.valid, false);

  const quoteOut = api.generatePifQuoteNote({ amount: '$1,200.50', date: '2026-11-16', decision: 'Accepted' });
  assert.match(quoteOut, /Advised PIF amount is: \$1,200\.50 /);
  assert.doesNotMatch(quoteOut, /\$\$/);

  const pifOut = api.generatePifNote({ requestDate: '2026-11-03', processDate: '2026-11-04', pifAmount: '$1,200.50' });
  assert.match(pifOut, /PIF Amount: \$1,200\.50\n/);
  assert.doesNotMatch(pifOut, /\$\$/);

  // Dynamic template placeholders with $XXX.XX are classified as currency
  const dynFields = api.parseTemplatePlaceholders('Amount: (Insert Payment Amount $XXX.XX) vs (Insert Amounts of PIF $XXX.XX vs. SIF $XXX.XX)');
  assert.equal(dynFields.find(f => f.raw === '(Insert Payment Amount $XXX.XX)')?.type, 'currency');
  assert.equal(dynFields.find(f => f.raw === '(Insert Amounts of PIF $XXX.XX vs. SIF $XXX.XX)')?.type, 'text');
});
test('System-wide required-field highlighter and hard output gate block incomplete output and unlock when complete', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  for (const id of [
    'format-blocker-banner', 'note-blocker-banner', 'quote-blocker-banner',
    'quote-notation-blocker-banner', 'payoff-notation-blocker-banner',
    'payroll-blocker-banner'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(style, /\.is-field-missing\s*\{/);
  assert.match(style, /\.is-field-guided\s*\{/);
  assert.match(style, /:root\[data-theme="dark"\] \.is-field-guided\s*\{/);

  const els = {};
  const makeEl = (id, value = '', extra = {}) => {
    const classes = new Set();
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      addEventListener() { }, focus() { }, scrollIntoView() { },
      ...extra
    };
    return els[id];
  };

  // 1. syncRequiredFieldHighlights: lone "$" counts as empty; guided class advances in order
  const f1 = makeEl('f1', '$', { inputMode: 'decimal' });
  const f2 = makeEl('f2', '');
  const { api, context } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };
  let missing = api.syncRequiredFieldHighlights(null, [
    { el: f1, label: 'Amount' },
    { el: f2, label: 'Name' }
  ]);
  assert.equal(missing.length, 2);
  assert.equal(f1.classList.contains('is-field-missing'), true);
  assert.equal(f1.classList.contains('is-field-guided'), true);
  assert.equal(f2.classList.contains('is-field-missing'), true);
  assert.equal(f2.classList.contains('is-field-guided'), false);

  f1.value = '$100.00';
  missing = api.syncRequiredFieldHighlights(null, [
    { el: f1, label: 'Amount' },
    { el: f2, label: 'Name' }
  ]);
  assert.equal(missing.length, 1);
  assert.equal(f1.classList.contains('is-field-missing'), false);
  assert.equal(f1.classList.contains('is-field-guided'), false);
  assert.equal(f2.classList.contains('is-field-guided'), true);

  f2.value = 'Jane Doe';
  missing = api.syncRequiredFieldHighlights(null, [
    { el: f1, label: 'Amount' },
    { el: f2, label: 'Name' }
  ]);
  assert.equal(missing.length, 0);
  assert.equal(f2.classList.contains('is-field-missing'), false);
  assert.equal(f2.classList.contains('is-field-guided'), false);

  // 2. Phone Desk PAY IN FULL hard gate: blocked when amounts are "$", unlocks when filled
  for (const [id, val] of [
    ['note-reqdate', '2026-11-03'], ['note-procdate', '2026-11-04'],
    ['note-pifamount', '$', { inputMode: 'decimal' }], ['note-epicamount', '$', { inputMode: 'decimal' }],
    ['note-originterest', '$', { inputMode: 'decimal' }],
    ['note-paymethod', 'ACH'], ['note-disclosure', 'Y'], ['note-managedfees', ''],
    ['note-pendingnotify', 'NA'], ['note-authemail', 'Y']
  ]) makeEl(id, val);
  for (const id of [
    'note-output', 'copy-note', 'note-ready-status', 'note-blocker-banner',
    'note-output-subject', 'note-line-count', 'interest-adj-box', 'diff-badge',
    'diff-calc-formula', 'diff-calc-note', 'adj-proc-diff', 'adj-interest-val',
    'adj-interest-badge', 'adj-notation-code', 'adj-red-guidance-box',
    'adj-guidance-amount-val', 'adj-red-fee', 'adj-red-diff', 'copy-adj-fee-btn',
    'copy-adj-fee-direct-btn', 'adj-notation-status', 'adj-apply-btn', 'adj-apply-label',
    'copy-fee-notation', 'note-procdate-warning', 'note-procdate-hint'
  ]) makeEl(id, '');

  context.selectEpicNote('note-pay-in-full');
  assert.equal(els['note-output'].value, '', 'Blocks incomplete PAY IN FULL notation');
  assert.equal(els['copy-note'].disabled, true, 'Disables Copy Complete Note when incomplete');
  assert.equal(els['note-blocker-banner'].hidden, false, 'Shows blocker banner when incomplete');
  assert.equal(els['note-pifamount'].classList.contains('is-field-guided'), true);

  els['note-pifamount'].value = '$752.30';
  els['note-epicamount'].value = '$752.30';
  context.updateNotes();
  assert.match(els['note-output'].value, /^PAY IN FULL\n/);
  assert.equal(els['copy-note'].disabled, false, 'Unlocks Copy Complete Note once required fields filled');
  assert.equal(els['note-blocker-banner'].hidden, true, 'Hides blocker banner once complete');

  // 3. Phone Desk dynamic EPIC Note hard gate: blocks until placeholder filled
  const sampleNote = api.availableEpicNotes.find(n => n.id !== 'note-pay-in-full' && api.parseTemplatePlaceholders(n.body).length > 0);
  const phList = api.parseTemplatePlaceholders(sampleNote.body);
  phList.forEach((_, idx) => makeEl(`dyn-field-${idx}`, ''));
  context.selectEpicNote(sampleNote.id);
  context.updateDynamicNote(sampleNote);
  assert.equal(els['note-output'].value, '', 'Blocks incomplete dynamic template notation');
  assert.equal(els['copy-note'].disabled, true);
  assert.equal(els['note-blocker-banner'].hidden, false);

  phList.forEach(p => api.setTemplateValue(sampleNote.id, p.raw, p.type === 'currency' ? '$250.00' : '2026-11-16'));
  context.updateDynamicNote(sampleNote);
  assert.ok(els['note-output'].value.length > 0, 'Unlocks dynamic template notation when all placeholders filled');
  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-blocker-banner'].hidden, true);
});

test('Smart auto-scroll centering uses cubic ease-in-out and advances only on field completion', () => {
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  assert.match(style, /scroll-margin-top:\s*96px;/);
  assert.match(style, /scroll-margin-bottom:\s*96px;/);

  const { api } = loadApp();
  const makeEl = (id, value = '', extra = {}) => {
    const classes = new Set();
    return {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      addEventListener() { },
      ...extra
    };
  };

  // 1. Safe fallback in Node when getBoundingClientRect is unavailable
  const fallbackField = makeEl('fallback-field', '');
  let fallbackScrolled = false;
  let fallbackFocused = null;
  fallbackField.scrollIntoView = (opts) => { fallbackScrolled = opts; };
  fallbackField.focus = (opts) => { fallbackFocused = opts; };
  api.smoothCenterElement(fallbackField, { shouldFocus: true });
  assert.equal(fallbackScrolled.behavior, 'smooth');
  assert.equal(fallbackScrolled.block, 'center');
  assert.equal(fallbackFocused.preventScroll, true);

  // 2. Advancing from completed field A to unfilled guided field B via completion triggers
  const container = makeEl('test-form', '');
  const fieldA = makeEl('field-a', '', { tagName: 'INPUT' });
  const fieldB = makeEl('field-b', '', { tagName: 'INPUT' });
  const fieldC = makeEl('field-c', '', { tagName: 'SELECT' });

  let scrolledTargets = [];
  let focusedTargets = [];
  fieldB.scrollIntoView = () => scrolledTargets.push(fieldB);
  fieldB.focus = (opts) => focusedTargets.push({ el: fieldB, opts });
  fieldC.scrollIntoView = () => scrolledTargets.push(fieldC);
  fieldC.focus = (opts) => focusedTargets.push({ el: fieldC, opts });

  // Initial load: both A, B, C incomplete -> A is guided, no auto-scroll
  api.syncRequiredFieldHighlights(container, [
    { el: fieldA, label: 'Field A' },
    { el: fieldB, label: 'Field B' },
    { el: fieldC, label: 'Field C' }
  ]);
  assert.equal(fieldA.classList.contains('is-field-guided'), true);
  assert.equal(scrolledTargets.length, 0);

  // Mid-typing input makes A valid -> B becomes guided, still no auto-scroll until completion
  fieldA.value = 'Ready';
  api.syncRequiredFieldHighlights(container, [
    { el: fieldA, label: 'Field A' },
    { el: fieldB, label: 'Field B' },
    { el: fieldC, label: 'Field C' }
  ]);
  assert.equal(fieldB.classList.contains('is-field-guided'), true);
  assert.equal(scrolledTargets.length, 0);

  // Pressing Enter on completed field A advances & focuses field B
  const advancedAB = api.handleRequiredFieldCompletion(fieldA, { trigger: 'enter' });
  assert.equal(advancedAB, true);
  assert.deepEqual(scrolledTargets, [fieldB]);
  assert.equal(focusedTargets.length, 1);
  assert.equal(focusedTargets[0].el, fieldB);
  assert.equal(focusedTargets[0].opts.preventScroll, true);

  // Subsequent blur on already-completed field A must not double-trigger
  const duplicateBlur = api.handleRequiredFieldCompletion(fieldA, { trigger: 'blur' });
  assert.equal(duplicateBlur, false);
  assert.equal(scrolledTargets.length, 1);

  // Completing field B via blur when user clicked another interactive control scrolls without stealing focus
  fieldB.value = 'Done';
  api.syncRequiredFieldHighlights(container, [
    { el: fieldA, label: 'Field A' },
    { el: fieldB, label: 'Field B' },
    { el: fieldC, label: 'Field C' }
  ]);
  const otherBtn = makeEl('other-btn', '', { tagName: 'BUTTON' });
  const advancedBC = api.handleRequiredFieldCompletion(fieldB, { trigger: 'blur', relatedTarget: otherBtn });
  assert.equal(advancedBC, true);
  assert.deepEqual(scrolledTargets, [fieldB, fieldC]);
  assert.equal(focusedTargets.length, 1, 'Should not steal focus when moving to another interactive control');
});

test('Paste EpicLoan and Brand Quick-Ref Strips are removed from DOM while syncBrandQuickRefStrips updates brand state cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'chat-paste-epicloan', 'notes-paste-epicloan', 'epicloan-paste-modal',
    'epicloan-paste-input', 'epicloan-paste-apply', 'epicloan-extract-toast'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 0, `${id} must be removed`);
  }
  assert.equal((html.match(/id="chat-brand-quickref"/g) || []).length, 0, 'Chat Desk Quick-Ref Strip is removed');
  assert.equal((html.match(/id="notes-brand-quickref"/g) || []).length, 0, 'Phone Desk Quick-Ref Strip is removed');

  const els = {
    'pay-brand': { value: 'Minto Money', add() { }, addEventListener() { } },
    'pay-phone': { value: '(844) 456-4686', addEventListener() { } }
  };
  const { api } = loadApp(els);

  api.syncBrandQuickRefStrips('Willow Lake Lending');
  assert.equal(els['pay-brand'].value, 'Willow Lake Lending');
  assert.equal(els['pay-phone'].value, '(855) 857-5253');

  const ref = api.getBrandQuickRef('River Valley');
  assert.equal(ref.phone, '(833) 987-4837');
  assert.ok(ref.cutoff.length > 0 && ref.hours.length > 0 && ref.note.length > 0);
});

test('4-Slot Chat Desk session tabs isolate concurrent customers and clear only active slot', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of ['chat-session-bar', 'chat-session-tabs']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeEl = (id, value = '', extra = {}) => {
    const classes = new Set();
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      add() { },
      focus() { },
      setAttribute() { },
      addEventListener() { },
      ...extra
    };
    return els[id];
  };

  for (const [id, val] of [
    ['pay-brand', 'Minto Money'], ['pay-name', ''], ['pay-amount', '$'], ['pay-epicamount', '$'],
    ['pay-originterest', '$'], ['pay-authdate', '2026-11-16'], ['pay-date', '2026-11-17'],
    ['pay-lastfour', ''], ['pay-phone', '(844) 456-4686'], ['pay-method', ''],
    ['pay-disclosure', ''], ['pay-pending', 'NA'], ['pay-authemail', ''],
    ['quote-amount', '$'], ['quote-date', '2026-11-16'], ['quote-decision', ''], ['quote-pending', 'NA'],
    ['payoff-notation-output', ''], ['payoff-notation-status', ''], ['copy-payoff-notation', ''],
    ['quote-output', ''], ['quote-notation-output', ''], ['quote-notation-status', ''],
    ['pay-adj-apply-btn', ''], ['pay-adj-apply-label', ''], ['pay-adj-notation-code', ''],
    ['pay-adj-interest-val', ''], ['pay-adj-proc-diff', ''], ['pay-adj-interest-badge', ''],
    ['pay-adj-red-guidance-box', ''], ['pay-adj-guidance-amount-val', ''], ['pay-adj-red-fee', ''], ['pay-adj-red-diff', '']
  ]) makeEl(id, val);
  makeEl('pay-tab', '', {});
  makeEl('quote-tab', '', {});
  els['pay-tab'].classList.add('active');

  const { context, api } = loadApp(els);

  // Populate Chat 1 (Minto Money Payoff with confirmed Managed Fee)
  els['pay-name'].value = 'Jane Doe';
  els['pay-brand'].value = 'Minto Money';
  els['pay-amount'].value = '$752.30';
  els['pay-epicamount'].value = '$767.30';
  api.payFeeCalc.setOriginalInterest('$104.91');
  api.payFeeCalc.apply();
  context.updateResponses();

  assert.match(api.formatChatSlotSummary(api.getChatSessionState().slots[0]), /Jane Doe • MM • Payoff/);

  // Switch to Chat 2 and enter a completely different PIF Quote customer
  api.switchChatSlot(1);
  assert.equal(api.getChatSessionState().activeIndex, 1);
  assert.equal(els['pay-name'].value, '', 'Chat 2 starts clean');
  assert.equal(els['pay-amount'].value, '$', 'Chat 2 amount defaults to $');
  assert.equal(api.payFeeCalc.getState().origInterest, '$', 'Chat 2 starts with clean in-memory fee input');
  assert.equal(api.payFeeCalc.getState().confirmed, false);

  els['pay-name'].value = 'Mark Vance';
  els['pay-brand'].value = 'Birch Lending';
  api.responseMode(false); // PIF Quote mode
  els['quote-amount'].value = '$1,120.00';
  context.updateResponses();
  assert.match(api.formatChatSlotSummary(api.getChatSessionState().slots[1]), /Mark Vance • BL • PIF Quote/);

  // Switch back to Chat 1: Jane Doe's values and confirmed in-memory fee state must be intact
  api.switchChatSlot(0);
  assert.equal(els['pay-name'].value, 'Jane Doe');
  assert.equal(els['pay-brand'].value, 'Minto Money');
  assert.equal(els['pay-amount'].value, '$752.30');
  assert.equal(els['pay-epicamount'].value, '$767.30');
  assert.equal(api.payFeeCalc.getState().origInterest, '$104.91');
  assert.equal(api.payFeeCalc.getState().confirmed, true);
  assert.equal(api.payFeeCalc.getState().appliedNotation, '$104.91 - $89.91= Y $15.00');

  // Clear Chat 1 only: Chat 2 must remain intact
  api.resetChatSlot(0, { keepCurrentView: true });
  assert.equal(els['pay-name'].value, '');
  assert.equal(els['pay-amount'].value, '$');
  assert.equal(api.payFeeCalc.getState().origInterest, '$');
  assert.equal(api.payFeeCalc.getState().confirmed, false);
  assert.equal(api.getChatSessionState().slots[1].payName, 'Mark Vance');
  assert.equal(api.getChatSessionState().slots[1].brand, 'Birch Lending');
  assert.equal(api.getChatSessionState().slots[1].quoteAmount, '$1,120.00');
});

test('All 8 brands define exact hex color tokens, SVG logo files, and update active brand CSS variables', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of ['payoff-brand-toolbar', 'chat-brand-logo-badge']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const makeStyleTarget = () => {
    const props = {};
    return {
      dataset: {},
      innerHTML: '',
      textContent: '',
      style: {
        setProperty(k, v) { props[k] = v; },
        getPropertyValue(k) { return props[k] || ''; }
      }
    };
  };

  const els = {
    'pay-brand': { value: 'Minto Money', add() { }, addEventListener() { } },
    'pay-phone': { value: '(844) 456-4686', addEventListener() { } },
    'payoff-brand-toolbar': makeStyleTarget(),
    'chat-brand-logo-badge': makeStyleTarget()
  };

  const { api } = loadApp(els);

  const expectedColors = {
    'Minto Money': ['#7CE878', '#1B9CFC', '#1A1A1A'],
    'Birch Lending': ['#0D422C', '#166544', '#FFFFFF'],
    'Three Sticks Lending': ['#C96928', '#1A1A1A', '#111318'],
    'Willow Lake Lending': ['#1E6B7B', '#489FB5', '#FFFFFF'],
    'Deer Creek Lending': ['#F2545B', '#F78852', '#111318'],
    'Desert Ridge Lending': ['#C61D4B', '#29172B', '#FFFFFF'],
    'Rise Up Lending': ['#0E3D46', '#BE6223', '#FFFFFF'],
    'River Valley Loans': ['#2C3947', '#687786', '#FFFFFF']
  };

  for (const [brand, [primary, secondary, textOnPrimary]] of Object.entries(expectedColors)) {
    const info = api.getBrandQuickRef(brand);
    assert.equal(info.primaryColor, primary);
    assert.equal(info.secondaryColor, secondary);
    assert.equal(info.textOnPrimary, textOnPrimary);
    assert.match(info.logoSvg, /<svg\b/);
    const svgPath = path.resolve(__dirname, '..', info.logoPath);
    assert.equal(fs.existsSync(svgPath), true, `${info.logoPath} must exist on disk`);
    assert.match(fs.readFileSync(svgPath, 'utf8'), /<svg\b/);
  }

  api.syncBrandQuickRefStrips('Desert Ridge Lending');
  assert.equal(els['payoff-brand-toolbar'].style.getPropertyValue('--brand-primary'), '#C61D4B');
  assert.equal(els['payoff-brand-toolbar'].style.getPropertyValue('--brand-secondary'), '#29172B');
  assert.equal(els['payoff-brand-toolbar'].style.getPropertyValue('--brand-text'), '#FFFFFF');
  assert.match(els['chat-brand-logo-badge'].innerHTML, /#C61D4B/);
});

test('Complete Verification template omits redundant Take-Home placeholder while preserving Net Pay Amount', () => {
  const { api } = loadApp();
  const note = api.availableEpicNotes.find(n => n.id === 'note-verification-questions-complete');
  assert.ok(note, 'VERIFICATION QUESTIONS COMPLETE template must exist');
  assert.doesNotMatch(note.body, /Take-Home/i);
  const placeholders = api.parseTemplatePlaceholders(note.body);
  assert.equal(placeholders.some(p => /take-home/i.test(p.raw) || /take-home/i.test(p.label)), false);
  assert.equal(placeholders.some(p => /Insert Net Pay Amount/i.test(p.raw)), true);
});

test('formatNotationWithTitle prepends Subject Title once website-wide across Phone Desk and Chat Desk', () => {
  const els = {};
  const makeEl = (id, value = '') => {
    const classes = new Set();
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      add() { },
      focus() { },
      setAttribute() { },
      addEventListener() { }
    };
    return els[id];
  };
  for (const id of ['note-output', 'copy-note', 'note-ready-status', 'note-output-subject', 'note-line-count', 'note-blocker-banner']) {
    makeEl(id, '');
  }

  const { context, api } = loadApp(els);

  // 1. Helper prepends when missing and avoids duplicating when line 1 matches (case-insensitive)
  assert.equal(
    api.formatNotationWithTitle('VERIFICATION QUESTIONS COMPLETE', 'VBT: Y\nOnline Banking: Y'),
    'VERIFICATION QUESTIONS COMPLETE\nVBT: Y\nOnline Banking: Y'
  );
  assert.equal(
    api.formatNotationWithTitle('PAY IN FULL', 'pay in full\nPIF Amount: $500.00'),
    'pay in full\nPIF Amount: $500.00'
  );
  assert.equal(api.formatNotationWithTitle('ANY TITLE', '   '), '');

  // 2. Phone Desk dynamic template includes Subject Title on line 1
  const verNote = api.availableEpicNotes.find(n => n.id === 'note-verification-questions-complete');
  const phs = api.parseTemplatePlaceholders(verNote.body);
  phs.forEach((p, idx) => {
    makeEl(`dyn-field-${idx}`, '');
    const val = p.type === 'currency' ? '$1,000.00' : p.type === 'date' ? '11/20/26' : 'Y';
    api.setTemplateValue(verNote.id, p.raw, val);
  });
  context.updateDynamicNote(verNote);
  assert.equal(els['note-output'].value.split('\n')[0], 'VERIFICATION QUESTIONS COMPLETE');
  assert.equal(els['note-output'].value.split('\n')[1].startsWith('VBT:'), true);

  // 3. Chat Desk PIF Quote & PAY IN FULL notations keep Subject Title once on line 1
  const quoteText = api.formatNotationWithTitle(
    'PIF QUOTE (PENDING AND EXISTING LOANS)',
    api.generatePifQuoteNote({ amount: '$640.00', date: '2026-11-16', decision: 'Accepted' })
  );
  assert.equal(quoteText.split('\n')[0], 'PIF QUOTE (PENDING AND EXISTING LOANS)');
  assert.notEqual(quoteText.split('\n')[1], 'PIF QUOTE (PENDING AND EXISTING LOANS)');

  const pifText = api.formatNotationWithTitle(
    'PAY IN FULL',
    api.generatePifNote({ requestDate: '2026-11-16', processDate: '2026-11-17', pifAmount: '$640.00' })
  );
  assert.equal(pifText.split('\n')[0], 'PAY IN FULL');
  assert.notEqual(pifText.split('\n')[1], 'PAY IN FULL');
});

test('Selecting a brand on Chat 2 immediately stamps its SVG logo, color border, and brand tag before customer details', () => {
  const els = {};
  const listeners = {};
  const makeMockNode = (tagName = 'DIV') => {
    const children = [];
    const attrs = {};
    const props = {};
    const classes = new Set();
    const node = {
      tagName,
      children,
      dataset: {},
      className: '',
      textContent: '',
      innerHTML: '',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: {
        setProperty(k, v) { props[k] = v; },
        getPropertyValue(k) { return props[k] || ''; }
      },
      setAttribute(k, v) { attrs[k] = v; },
      getAttribute(k) { return attrs[k]; },
      appendChild(child) { children.push(child); return child; },
      replaceChildren(...nodes) { children.length = 0; children.push(...nodes); },
      addEventListener(name, fn) { (listeners[node.id || tagName] ||= {})[name] = fn; },
      add() { }
    };
    return node;
  };

  for (const id of ['pay-brand', 'pay-phone', 'chat-session-tabs']) {
    els[id] = makeMockNode(id === 'pay-brand' ? 'SELECT' : 'DIV');
    els[id].id = id;
  }
  els['pay-brand'].value = 'Minto Money';

  const origDocCreate = global.document?.createElement;
  const { context, api } = loadApp(els);
  context.document.createElement = (tag) => makeMockNode(tag.toUpperCase());

  // Switch to Chat 2 and change brand to Birch Lending with no customer details
  api.switchChatSlot(1);
  els['pay-brand'].value = 'Birch Lending';
  listeners['pay-brand'].change();

  const slot2 = api.getChatSessionState().slots[1];
  assert.equal(slot2.brand, 'Birch Lending');
  assert.equal(slot2.brandTouched, true);
  assert.equal(api.formatChatSlotSummary(slot2), 'Birch Lending');

  // Switch back to Chat 1: Chat 2 tab must still display Birch Lending logo, pill, and #0D422C
  api.switchChatSlot(0);
  const tab2Item = els['chat-session-tabs'].children[1];
  assert.match(tab2Item.className, /brand-assigned/);
  assert.equal(tab2Item.dataset.brand, 'Birch Lending');
  assert.equal(tab2Item.style.getPropertyValue('--brand-primary'), '#0D422C');
  const tab2Btn = tab2Item.children[0];
  assert.match(tab2Btn.children[0].innerHTML, /#0D422C/, 'Chat 2 tab renders Birch Lending SVG logo');
  assert.equal(tab2Btn.children[2].textContent, 'BL');
  assert.equal(tab2Btn.children[3].textContent, 'Birch Lending');

  // Untouched Chat 3 remains clean default dot + Empty
  const tab3Item = els['chat-session-tabs'].children[2];
  assert.doesNotMatch(tab3Item.className, /brand-assigned/);
  assert.equal(tab3Item.children[0].children[2].textContent, 'Empty');

  // Resetting Chat 2 clears its brand stamp back to Empty
  api.resetChatSlot(1);
  assert.equal(api.getChatSessionState().slots[1].brandTouched, false);
  assert.equal(els['chat-session-tabs'].children[1].children[0].children[2].textContent, 'Empty');
  if (origDocCreate) context.document.createElement = origDocCreate;
});

test('Loan Transfers script & LOAN TRANSFER notation gate, format, and integrate with Chat Desk', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, />All \(11\)</);
  assert.match(html, />Loan Transfers \(1\)</);
  for (const id of [
    'loan-transfer-view', 'lt-update-reason', 'lt-remaining-payments',
    'lt-amount-financed', 'lt-regular-payment', 'lt-first-pay-date', 'lt-pif-first-date',
    'lt-apr', 'lt-term-months', 'lt-orig-store', 'lt-transfer-store', 'lt-transfer-reason',
    'lt-vbt', 'lt-mil-bk-debt',
    'lt-correct-paydates', 'lt-verified-banking', 'lt-terms-read', 'lt-esigned',
    'lt-followup-time', 'lt-part1-text', 'lt-part2-text', 'lt-notation-output',
    'copy-lt-part1', 'copy-lt-part2', 'copy-lt-notation'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeEl = (id, value = '', extra = {}) => {
    const classes = new Set();
    const options = [];
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      options,
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      appendChild(opt) { options.push(opt); return opt; },
      setAttribute() { },
      addEventListener() { },
      ...extra
    };
    return els[id];
  };

  for (const id of ['quote-view', 'pay-view', 'payoff-mode-switcher', 'loan-transfer-view', 'lt-orig-store', 'lt-transfer-store']) {
    makeEl(id, '');
  }
  els['lt-orig-store'].options.push({ value: '', textContent: 'Select store #' });
  els['lt-transfer-store'].options.push({ value: '', textContent: 'Select store #' });

  const { context, api } = loadApp(els);
  context.document.createElement = (tag) => makeEl('', '', { tagName: tag.toUpperCase() });
  api.populateLoanTransferStores();

  assert.equal(api.CHAT_CANNED_SCRIPTS.some(s => s.id === 'loan-transfers'), true);
  assert.equal(els['lt-orig-store'].options.length, 75, 'Original Store # populated 1..74 plus default');
  assert.equal(els['lt-transfer-store'].options.length, 75, 'Transfer Store # populated 1..74 plus default');

  api.setChatActiveScript('loan-transfers');
  assert.equal(els['loan-transfer-view'].hidden, false);
  assert.equal(els['quote-view'].hidden, true);
  assert.equal(els['pay-view'].hidden, true);
  assert.equal(els['payoff-mode-switcher'].hidden, true);

  // Incomplete Group A returns empty Part 1
  assert.equal(api.makeLoanTransferPart1({ updateReason: 'Loan Terms' }), '');

  const part1 = api.makeLoanTransferPart1({
    updateReason: 'Pay dates',
    remainingPayments: '6',
    amountFinanced: '$1,200.00',
    regularPayment: '$240.00',
    firstPayDate: '2026-12-04',
    pifFirstDate: '$1,310.50',
    apr: '598.356%',
    termMonths: '12'
  });
  assert.match(part1, /Today we updated your Pay dates per your request\./);
  assert.match(part1, /6 installments/);
  assert.match(part1, /amount financed is \$1,200\.00/);
  assert.match(part1, /ONLY \$240\.00/);
  assert.match(part1, /first payment date of 12\/04\/2026 is \$1,310\.50/);
  assert.match(part1, /Your APR is 598\.356%, and the term of the loan is 12 months\./);

  // Incomplete Group B returns empty notation
  assert.equal(api.makeLoanTransferNotation({ origStore: '12' }), '');

  const notation = api.makeLoanTransferNotation({
    vbt: 'NA',
    milBkDebt: 'Y',
    origStore: '12',
    transferStore: '45',
    transferReason: 'Lost her job',
    correctPayDates: 'Y',
    verifiedBanking: 'NA',
    termsRead: 'Y',
    eSigned: 'Y',
    followUpTime: '08:00PM'
  });
  const lines = notation.split('\n');
  assert.equal(lines[0], 'LOAN TRANSFER');
  assert.notEqual(lines[1], 'LOAN TRANSFER');
  assert.equal(lines.length, 13);
  assert.match(notation, /Verified not Military \(if applicable\): Y/);
  assert.match(notation, /Verified not in Bankruptcy \(if applicable\): Y/);
  assert.match(notation, /Verified not in Debt Consolidation \(if applicable\): Y/);
  assert.match(notation, /Original Store #: 12/);
  assert.match(notation, /Transfer Store #: 45/);
  assert.match(notation, /Reason for Loan Transfer: Lost her job/);
  assert.match(notation, /Follow up Time Set To: 08:00PM/);
});

test('Unified Military/Bankruptcy/Debt field and Loan Originations workflow work across Phone & Chat Desk', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'loan-origination-view', 'lo-amount-financed', 'lo-regular-payment', 'lo-first-pay-date',
    'lo-pif-first-date', 'lo-apr', 'lo-term-months', 'lo-qual-amount', 'lo-accepted-amount',
    'lo-terms-read', 'lo-esigned', 'lo-followup-time', 'lo-part1-text', 'lo-part2-text',
    'lo-notation-output', 'copy-lo-part1', 'copy-lo-part2', 'copy-lo-notation'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(html, /id="lo-followup-time"[\s\S]*value="08:00PM"[\s\S]*value="10:00PM"[\s\S]*value="11:00PM"/);

  const els = {};
  const makeEl = (id, value = '') => {
    const classes = new Set();
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute() { },
      addEventListener() { }
    };
    return els[id];
  };
  for (const id of [
    'quote-view', 'pay-view', 'loan-transfer-view', 'loan-origination-view', 'payoff-mode-switcher',
    'lo-amount-financed', 'lo-regular-payment', 'lo-first-pay-date', 'lo-pif-first-date',
    'lo-apr', 'lo-term-months', 'lo-qual-amount', 'lo-accepted-amount',
    'lo-terms-read', 'lo-esigned', 'lo-followup-time', 'lo-part1-text', 'lo-notation-output',
    'copy-lo-part1', 'copy-lo-notation', 'lo-notation-status'
  ]) {
    makeEl(id, id.startsWith('lo-') && /amount|payment|pif/.test(id) ? '$' : '');
  }

  const { api } = loadApp(els);

  // 1. Unified Y/N/NA outputs all 3 lines identically in Chat Desk & Phone Desk
  for (const val of ['Y', 'N', 'NA']) {
    const ltOut = api.makeLoanTransferNotation({
      milBkDebt: val, origStore: '5', transferStore: '9', transferReason: 'Pay date change',
      termsRead: 'Y', eSigned: 'Y', followUpTime: '10:00PM'
    });
    assert.match(ltOut, new RegExp(`Verified not Military \\(if applicable\\): ${val}`));
    assert.match(ltOut, new RegExp(`Verified not in Bankruptcy \\(if applicable\\): ${val}`));
    assert.match(ltOut, new RegExp(`Verified not in Debt Consolidation \\(if applicable\\): ${val}`));
  }

  const phoneVerNote = api.availableEpicNotes.find(n => n.id === 'note-verification-questions-complete');
  const phs = api.parseTemplatePlaceholders(phoneVerNote.body);
  assert.equal(phs.some(p => p.type === 'ynna' && p.raw === '(Y/N/NA)'), true);

  // 2. Loan Originations script & gated LOAN ORIGINATION notation + 4-slot isolation
  assert.equal(api.CHAT_CANNED_SCRIPTS.some(s => s.id === 'loan-originations'), true);
  api.setChatActiveScript('loan-originations');
  assert.equal(els['loan-origination-view'].hidden, false);
  assert.equal(els['loan-transfer-view'].hidden, true);
  assert.equal(api.makeLoanOriginationPart1({ amountFinanced: '$1,200.00' }), '');
  assert.equal(api.makeLoanOriginationNotation({ qualAmount: '$1,200.00' }), '');

  const loPart1 = api.makeLoanOriginationPart1({
    amountFinanced: '$1,200.00',
    regularPayment: '$240.00',
    firstPayDate: '2026-12-04',
    pifFirstDate: '$1,310.50',
    apr: '598.356%',
    termMonths: '12'
  });
  assert.match(loPart1, /The amount financed is \$1,200\.00\./);
  assert.match(loPart1, /Your regular payment is ONLY \$240\.00/);
  assert.match(loPart1, /first payment date of 12\/04\/2026 is \$1,310\.50\./);
  assert.match(loPart1, /Your APR is 598\.356%, and the term of the loan is 12 months\./);

  const loNotation = api.makeLoanOriginationNotation({
    qualAmount: '$1,200.00',
    acceptedAmount: '$1,000.00',
    termsRead: 'Y',
    eSigned: 'Y',
    followUpTime: '11:00PM'
  });
  assert.deepEqual(loNotation.split('\n'), [
    'LOAN ORIGINATION',
    'Qualification Amount: $1,200.00',
    'Accepted Amount: $1,000.00',
    'Terms & Conditions Read: Y',
    'E-Signed by Customer: Y',
    'Follow up Time Set to: 11:00PM'
  ]);

  // 4-slot isolation: Chat 1 Loan Originations stays separate from Chat 2
  els['lo-qual-amount'].value = '$1,200.00';
  els['lo-accepted-amount'].value = '$1,000.00';
  api.updateLoanOrigination();
  api.switchChatSlot(1);
  assert.equal(els['lo-qual-amount'].value, '$');
  api.switchChatSlot(0);
  assert.equal(els['lo-qual-amount'].value, '$1,200.00');
  assert.equal(els['lo-accepted-amount'].value, '$1,000.00');
});

test('Stage 1 APR highlight pill and Rescind Payment Disclosure workflow work with 4-slot isolation', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  assert.match(style, /\.script-apr-highlight\s*\{/);
  assert.match(style, /:root\[data-theme="dark"\] \.script-apr-highlight\s*\{/);

  for (const id of [
    'rescind-view', 'rescind-salutation', 'rescind-name', 'rescind-amount',
    'rescind-debit-date', 'rescind-auth-date', 'rescind-dba', 'rescind-phone',
    'rescind-reason', 'rescind-funding-received', 'rescind-disclosure-read', 'rescind-auth-email',
    'rescind-stage1-text', 'rescind-stage2-text', 'rescind-notation-output',
    'copy-rescind-stage1', 'copy-rescind-stage2', 'copy-rescind-notation'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeEl = (id, value = '') => {
    const classes = new Set();
    els[id] = {
      id, value, textContent: '', innerHTML: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      add() { },
      focus() { },
      setAttribute() { },
      addEventListener() { }
    };
    return els[id];
  };

  for (const id of [
    'pay-brand', 'pay-phone', 'quote-view', 'pay-view', 'loan-transfer-view', 'loan-origination-view', 'rescind-view',
    'payoff-mode-switcher', 'lt-part1-text', 'lo-part1-text',
    'lo-amount-financed', 'lo-regular-payment', 'lo-first-pay-date', 'lo-pif-first-date', 'lo-apr', 'lo-term-months',
    'rescind-salutation', 'rescind-name', 'rescind-amount', 'rescind-debit-date', 'rescind-auth-date',
    'rescind-dba', 'rescind-phone', 'rescind-reason', 'rescind-funding-received', 'rescind-disclosure-read',
    'rescind-auth-email', 'rescind-stage1-text', 'rescind-stage2-text', 'rescind-notation-output',
    'copy-rescind-stage1', 'copy-rescind-stage2', 'copy-rescind-notation', 'rescind-notation-status', 'chat-wf-step-2-meta'
  ]) {
    makeEl(id, id === 'pay-brand' ? 'Minto Money' : (/amount|payment|pif/.test(id) ? '$' : ''));
  }

  const { api, context } = loadApp(els);

  // 1. APR preview wraps Your APR is ...% in .script-apr-highlight while keeping plain text
  els['lo-amount-financed'].value = '$1,000.00';
  els['lo-regular-payment'].value = '$200.00';
  els['lo-first-pay-date'].value = '2026-12-04';
  els['lo-pif-first-date'].value = '$1,100.00';
  els['lo-apr'].value = '598.356%';
  els['lo-term-months'].value = '12';
  api.updateLoanOrigination();
  assert.match(els['lo-part1-text'].innerHTML, /<span class="script-apr-highlight">Your APR is 598\.356%<\/span>/);
  assert.doesNotMatch(els['lo-part1-text'].dataset.plainText, /<span/);

  // 2. Rescind auto-populates DBA, phone, dates, and Y defaults; Reason is highlighted empty
  api.setChatActiveScript('rescind');
  assert.equal(els['rescind-view'].hidden, false);
  assert.equal(els['rescind-dba'].value, 'Minto Money');
  assert.equal(els['rescind-phone'].value, '(844) 456-4686');
  assert.equal(els['rescind-funding-received'].value, 'Y');
  assert.equal(els['rescind-disclosure-read'].value, 'Y');
  assert.equal(els['rescind-auth-email'].value, 'Y');
  assert.ok(els['rescind-auth-date'].value);
  assert.ok(els['rescind-debit-date'].value);
  assert.equal(els['rescind-reason'].classList.contains('is-field-missing'), true);
  assert.equal(els['copy-rescind-notation'].disabled, true);
  assert.equal(els['copy-rescind-stage1'].disabled, true);
  assert.equal(els['copy-rescind-stage2'].disabled, true);

  els['rescind-name'].value = 'Jane Doe';
  els['rescind-amount'].value = '$500.00';
  api.updateRescind();
  assert.equal(els['rescind-reason'].classList.contains('is-field-guided'), true);
  assert.equal(els['copy-rescind-stage1'].disabled, false);
  assert.equal(els['copy-rescind-stage2'].disabled, false);
  const clipboard = [];
  context.navigator = { clipboard: { writeText: async text => { clipboard.push(text); } } };
  await els['copy-rescind-stage1'].onclick();
  assert.deepEqual(clipboard, [els['rescind-stage1-text'].textContent]);
  assert.match(clipboard[0], /closed\.\n\nYou Jane Doe/);
  assert.match(clipboard[0], /Do you agree to this payment\? \(Say yes\.\)$/);
  assert.doesNotMatch(clipboard[0], /ACH Payment Disclosure:/);
  assert.equal(els['chat-wf-step-2-meta'].textContent, '1/2 copied');

  // 3. Completing Reason unlocks RESCIND PROCESSED notation with title once on line 1
  els['rescind-reason'].value = 'Changed mind';
  api.updateRescind();
  assert.equal(els['copy-rescind-notation'].disabled, false);
  assert.deepEqual(els['rescind-notation-output'].value.split('\n'), [
    'RESCIND PROCESSED',
    'Customer Requested to Cancel Loan',
    'Reason for Rescind (if able to obtain): Changed mind',
    'Confirmed Funding was Received: Y',
    'RESCIND DISCLOSURE READ: Y',
    'PAYMENT AUTHORIZATION EMAIL SENT: Y'
  ]);

  // A clipboard write that finishes during a slot switch still belongs to its original slot.
  let finishCopy;
  context.navigator.clipboard.writeText = text => new Promise(resolve => {
    clipboard.push(text);
    finishCopy = resolve;
  });
  const pendingCopy = els['copy-rescind-stage2'].onclick();
  api.switchChatSlot(1);
  api.setChatActiveScript('rescind');
  assert.equal(els['rescind-reason'].value, '');
  finishCopy();
  await pendingCopy;
  assert.equal(clipboard[1], 'If you have any additional questions, please contact our customer care team at (844) 456-4686.');
  assert.equal(els['chat-wf-step-2-meta'].textContent, 'Waiting for details');
  api.switchChatSlot(0);
  assert.equal(els['rescind-reason'].value, 'Changed mind');
  assert.equal(els['chat-wf-step-2-meta'].textContent, '2/2 copied');
});

test('Pay in Full dropdown defaults (Disclosure=Y, Pending=NA, AuthEmail=Y) apply on load and reset in both Desks', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of ['pay-dc-dispute', 'pay-ach-policy', 'note-dc-dispute', 'note-ach-policy', 'pp-dc-dispute', 'pp-ach-policy']) {
    const select = html.match(new RegExp(`<select id="${id}"[\\s\\S]*?<\\/select>`))?.[0] || '';
    assert.match(select, /<option value="N" selected>N \(No\)<\/option>/, `${id} defaults to No`);
    assert.match(select, /<option value="NA">NA \(Not Applicable\)<\/option>/, `${id} keeps manual NA available`);
    assert.match(select, /<option value="Y">Y \(Yes\)<\/option>/);
    assert.doesNotMatch(select, /<option value="NA" selected>/);
  }
  assert.match(html, /id="pay-disclosure"[\s\S]*?<option value="Y" selected>Y \(Yes\)<\/option>/);
  assert.match(html, /id="pay-pending"[\s\S]*?<option value="NA" selected>NA \(Not Applicable\)<\/option>/);
  assert.match(html, /id="pay-authemail"[\s\S]*?<option value="Y" selected>Y \(Yes\)<\/option>/);
  assert.match(html, /id="quote-pending"[\s\S]*?<option value="NA" selected>NA \(Not Applicable\)<\/option>/);
  assert.match(html, /id="note-disclosure"[\s\S]*?<option value="Y" selected>Y \(Yes\)<\/option>/);
  assert.match(html, /id="note-pendingnotify"[\s\S]*?<option value="NA" selected>NA \(Not Applicable\)<\/option>/);
  assert.match(html, /id="note-authemail"[\s\S]*?<option value="Y" selected>Y \(Yes\)<\/option>/);

  const els = {};
  const makeEl = (id, value = '') => {
    const classes = new Set();
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      add() { },
      focus() { },
      setAttribute() { },
      addEventListener() { }
    };
    return els[id];
  };

  for (const [id, val] of [
    ['pay-brand', 'Minto Money'], ['pay-name', ''], ['pay-amount', '$'], ['pay-epicamount', '$'],
    ['pay-originterest', '$'], ['pay-authdate', '2026-11-16'], ['pay-date', '2026-11-17'],
    ['pay-lastfour', ''], ['pay-phone', '(844) 456-4686'], ['pay-method', ''],
    ['pay-disclosure', 'Y'], ['pay-pending', 'NA'], ['pay-authemail', 'Y'],
    ['quote-amount', '$'], ['quote-date', '2026-11-16'], ['quote-decision', ''], ['quote-pending', 'NA'],
    ['note-reqdate', '2026-11-16'], ['note-procdate', '2026-11-17'],
    ['note-pifamount', '$'], ['note-epicamount', '$'], ['note-originterest', '$'],
    ['note-paymethod', 'ACH'], ['note-disclosure', 'Y'], ['note-managedfees', ''],
    ['note-dc-dispute', 'N'], ['note-ach-policy', 'N'],
    ['note-pendingnotify', 'NA'], ['note-authemail', 'Y'],
    ['payoff-notation-output', ''], ['payoff-notation-status', ''], ['copy-payoff-notation', ''],
    ['note-output', ''], ['copy-note', ''], ['note-ready-status', ''], ['note-reset', ''], ['response-clear', '']
  ]) makeEl(id, val);

  const { context, api } = loadApp(els);
  context.updateResponses();
  assert.equal(els['pay-disclosure'].classList.contains('is-field-missing'), false);
  assert.equal(els['pay-authemail'].classList.contains('is-field-missing'), false);
  assert.equal(els['pay-name'].classList.contains('is-field-guided'), true);

  // Switch to N, then Clear Details in Chat Desk -> restores Y / NA / Y
  els['pay-disclosure'].value = 'N';
  els['pay-pending'].value = 'Y';
  els['pay-authemail'].value = 'N';
  els['response-clear'].onclick();
  assert.equal(els['pay-disclosure'].value, 'Y');
  assert.equal(els['pay-pending'].value, 'NA');
  assert.equal(els['pay-authemail'].value, 'Y');
  assert.equal(els['pay-disclosure'].classList.contains('is-field-missing'), false);
  assert.equal(els['pay-authemail'].classList.contains('is-field-missing'), false);

  // Switch to N in Phone Desk, then Reset Form -> restores Y / NA / Y
  context.selectEpicNote('note-pay-in-full');
  els['note-dc-dispute'].value = 'NA';
  els['note-ach-policy'].value = 'Y';
  els['note-disclosure'].value = 'N';
  els['note-pendingnotify'].value = 'Y';
  els['note-authemail'].value = 'N';
  els['note-reset'].onclick();
  assert.equal(els['note-dc-dispute'].value, 'N');
  assert.equal(els['note-ach-policy'].value, 'N');
  assert.equal(els['note-disclosure'].value, 'Y');
  assert.equal(els['note-pendingnotify'].value, 'NA');
  assert.equal(els['note-authemail'].value, 'Y');
  assert.equal(api.getChatSessionState().slots[1].payDisclosure, 'Y');
  assert.equal(api.getChatSessionState().slots[1].payPending, 'NA');
  assert.equal(api.getChatSessionState().slots[1].payAuthEmail, 'Y');
});

test('Bank Directory top nav tab, routing, and searchable U.S. CS directory work cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="desk-bank-btn"[\s\S]*?<span>Banks<\/span>/);
  assert.equal(html.includes('id="desk-bank-dir-btn"'), false, 'desk-bank-dir-btn must be merged into Banks');
  assert.match(html, /id="banks-tabs-bar"[\s\S]*?id="banks-tab-routing"[\s\S]*?By Routing #[\s\S]*?id="banks-tab-directory"[\s\S]*?Directory/);
  assert.match(html, /id="view-bank-directory"[\s\S]*?Bank Customer Service Directory[\s\S]*?As of November 16, 2026/);
  assert.match(html, /data-action="open-bank-directory"/);
  for (const id of [
    'desk-bank-btn', 'banks-tabs-bar', 'banks-tab-routing', 'banks-tab-directory',
    'view-bank-directory', 'bank-dir-title',
    'bank-dir-count', 'bank-dir-search', 'bank-dir-search-clear',
    'bank-dir-cats', 'bank-dir-cu-regions', 'bank-dir-grid', 'bank-dir-empty', 'bank-dir-reset-btn'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeNode = (id, tagName = 'DIV') => {
    const children = [];
    const classes = new Set();
    const attrs = {};
    els[id] = {
      id, tagName, value: '', textContent: '', hidden: false, children, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = v; },
      getAttribute(k) { return attrs[k]; },
      appendChild(c) { children.push(c); return c; },
      replaceChildren(...ns) { children.length = 0; children.push(...ns); },
      addEventListener() { },
      focus() { },
      add() { }
    };
    return els[id];
  };
  for (const id of [
    'desk-bank-btn', 'banks-tabs-bar', 'banks-tab-routing', 'banks-tab-directory',
    'desk-home-btn', 'desk-phone-btn', 'desk-chat-btn',
    'homeview', 'bankview', 'view-bank-directory', 'desk-mode-label', 'status-current-desk', 'status-current-tool',
    'bank-dir-search', 'bank-dir-search-clear', 'bank-dir-count', 'bank-dir-grid', 'bank-dir-empty', 'bank-dir-cu-regions'
  ]) makeNode(id);

  const { context, api } = loadApp(els);
  context.document.createElement = (tag) => makeNode('', tag.toUpperCase());

  // 1. Routing to Bank Directory updates view, active tab, and breadcrumbs
  api.routeTo('chat', 'bank-directory', false);
  assert.equal(els['banks-tabs-bar'].hidden, false);
  assert.equal(els['view-bank-directory'].hidden, false);
  assert.equal(els['bankview'].hidden, true);
  assert.equal(els['desk-bank-btn'].classList.contains('active'), true);
  assert.equal(els['banks-tab-directory'].classList.contains('active'), true);
  assert.equal(els['banks-tab-routing'].classList.contains('active'), false);
  assert.equal(els['status-current-desk'].textContent, 'Bank Directory');
  assert.equal(els['status-current-tool'].textContent, 'Bank Customer Service Directory');

  // 2. Dataset covers all 4 categories + 7 Credit Union regions
  assert.equal(api.US_BANK_CS_DIRECTORY.filter(i => i.category === 'major').length, 8);
  assert.equal(api.US_BANK_CS_DIRECTORY.filter(i => i.category === 'online').length, 18);
  assert.equal(api.US_BANK_CS_DIRECTORY.filter(i => i.category === 'regional').length, 59);
  const cuRegions = new Set(api.US_BANK_CS_DIRECTORY.filter(i => i.category === 'credit-unions').map(i => i.region));
  assert.equal(cuRegions.size, 7);

  // 3. Filtering by search query, category, and Credit Union region
  const navyMatches = api.filterBankCsDirectory({ query: 'Navy Federal', category: 'all', region: 'all' });
  assert.equal(navyMatches.length, 1);
  assert.equal(navyMatches[0].phone, '1-888-842-6328');

  const midwestMatches = api.filterBankCsDirectory({ query: '', category: 'credit-unions', region: 'Midwest' });
  assert.equal(midwestMatches.length, 20);

  // 4. Rendering builds cards with 1-click Copy buttons
  els['bank-dir-search'].value = 'Chase';
  api.renderBankCsDirectory();
  assert.equal(els['bank-dir-count'].textContent, `Showing 1 of ${api.US_BANK_CS_DIRECTORY.length} institutions`);
  assert.equal(els['bank-dir-grid'].children.length, 1);
  const copyBtn = els['bank-dir-grid'].children[0].children[1].children[1];
  assert.equal(copyBtn.textContent, 'Copy');

  // 5. Category pills have distinct data-category labels/counts and are never overwritten by Phone Desk All (49)
  assert.match(html, /class="dir-pill active" data-category="all"[^>]*>All \(183\)</);
  assert.match(html, /class="dir-pill" data-category="Major National & Mega Banks"[^>]*>Major National &amp; Mega \(8\)</);
  assert.match(html, /class="dir-pill" data-category="Online, Fintech & Specialty Banks"[^>]*>Online &amp; Fintech \(18\)</);
  assert.match(html, /class="dir-pill" data-category="Regional & Mid-Size Banks"[^>]*>Regional &amp; Mid-Size \(59\)</);
  assert.match(html, /class="dir-pill" data-category="Credit Unions"[^>]*>Credit Unions \(98\)</);

  const dirPills = [
    { dataset: { category: 'all' }, textContent: '' },
    { dataset: { category: 'Major National & Mega Banks' }, textContent: '' },
    { dataset: { category: 'Online, Fintech & Specialty Banks' }, textContent: '' },
    { dataset: { category: 'Regional & Mid-Size Banks' }, textContent: '' },
    { dataset: { category: 'Credit Unions' }, textContent: '' }
  ];
  const phonePills = [{ dataset: { cat: 'all' }, textContent: '' }];
  const origQSA = context.document.querySelectorAll;
  context.document.querySelectorAll = (sel) => {
    if (sel === '#view-bank-directory #bank-dir-cats .dir-pill') return dirPills;
    if (sel === '#notesview .notes-cat-chip') return phonePills;
    return [];
  };
  api.updateCategoryChipCounts();
  api.updateBankDirectoryPillCounts();
  assert.equal(phonePills[0].textContent, 'All (51)');
  assert.equal(dirPills.map(p => p.textContent).join(' | '), 'All (183) | Major National & Mega (8) | Online & Fintech (18) | Regional & Mid-Size (59) | Credit Unions (98)');
  assert.equal(api.filterBankCsDirectory({ category: 'Major National & Mega Banks' }).length, 8);
  assert.equal(api.filterBankCsDirectory({ category: 'Online, Fintech & Specialty Banks' }).length, 18);
  assert.equal(api.filterBankCsDirectory({ category: 'Regional & Mid-Size Banks' }).length, 59);
  assert.equal(api.filterBankCsDirectory({ category: 'Credit Unions' }).length, 98);
  assert.equal(api.filterBankCsDirectory({ category: 'all' }).length, 183);
  context.document.querySelectorAll = origQSA;
});

test('Phone Desk Brand Directory exposes Customer Service, Fraud Dept, and Collections numbers with Copy buttons', () => {
  const { api } = loadApp();
  const expected = {
    'Minto Money': ['(844) 456-4686', '(800) 524-7582', '(844) 496-4686'],
    'Birch Lending': ['(833) 742-4724', '(800) 485-5795', '(877) 652-4724'],
    'Three Sticks Lending': ['(844) 328-1024', '(844) 335-0534', '(877) 498-1024'],
    'Willow Lake Lending': ['(855) 857-5253', '(844) 828-5253', '(877) 886-5253'],
    'Deer Creek Lending': ['(877) 522-3337', '(877) 604-3337', '(877) 655-3337'],
    'Desert Ridge Lending': ['(877) 380-3778', '(866) 701-3778', '(844) 618-3778'],
    'Rise Up Lending': ['(855) 609-7473', '(800) 916-9345', '(855) 680-7473'],
    'River Valley Loans': ['(833) 987-4837', '(800) 485-8941', '(833) 907-4837']
  };

  for (const [brand, [cs, fraud, col]] of Object.entries(expected)) {
    const info = api.getBrandQuickRef(brand);
    assert.equal(info.phone, cs);
    assert.equal(info.fraudPhone, fraud);
    assert.equal(info.collectionsPhone, col);
  }

  // Verify renderBrandCards HTML output includes Fraud Dept and Collections Copy buttons
  const cards = [];
  const container = {
    replaceChildren() { cards.length = 0; },
    appendChild(c) { cards.push(c); },
    querySelectorAll() { return []; }
  };
  const { context, api: api2 } = loadApp({ 'brand-cards-container': container });
  context.document.createElement = () => ({ className: '', style: { setProperty() { } }, innerHTML: '' });
  api2.renderBrandCards();
  assert.equal(cards.length, 8);
  const mintoCard = cards[0].innerHTML;
  assert.match(mintoCard, /Customer Service[\s\S]*\(844\) 456-4686[\s\S]*data-dept="Customer Service"/);
  assert.match(mintoCard, /Fraud Dept[\s\S]*\(800\) 524-7582[\s\S]*data-dept="Fraud Dept"/);
  assert.match(mintoCard, /Collections[\s\S]*\(844\) 496-4686[\s\S]*data-dept="Collections"/);
  assert.match(mintoCard, /MAILING ADDRESS[\s\S]*copy-brand-address-btn[\s\S]*Minto Financial d\/b\/a Minto Money\nPO Box 58112\nMinto, AK 99758/);

  assert.match(cards[1].innerHTML, /MAILING ADDRESS[\s\S]*Tolovana Financial dba Birch Lending\nPO Box 58020\nMinto, Alaska 99758/);
  assert.match(cards[2].innerHTML, /MAILING ADDRESS[\s\S]*AFS CS dba Three Sticks Lending\n27565 Research Park Drive, Suite #2\nMission, SD 57555/);
  assert.match(cards[3].innerHTML, /MAILING ADDRESS[\s\S]*Willow Lake Lending\n27565 Research Park Drive, Suite #9\nMission, SD 57555/);
  assert.match(cards[4].innerHTML, /MAILING ADDRESS[\s\S]*Deer Creek Lending\n21977 Hwy 79 - 657\nSanta Ysabel, CA 92070/);
  assert.match(cards[5].innerHTML, /MAILING ADDRESS[\s\S]*Desert Ridge Lending\n21977 Hwy 79 #717\nSanta Ysabel, CA 92070/);

  assert.match(cards[6].innerHTML, /Fraud Dept[\s\S]*\(800\) 916-9345[\s\S]*Collections[\s\S]*\(855\) 680-7473[\s\S]*MAILING ADDRESS[\s\S]*Inazin Lending dba Rise Up Lending\nPO Box 636\nFt\. Thompson, SD 57339/);
  assert.match(cards[7].innerHTML, /Fraud Dept[\s\S]*\(800\) 485-8941[\s\S]*Collections[\s\S]*\(833\) 907-4837[\s\S]*MAILING ADDRESS[\s\S]*Wahido Lending DBA River Valley Loans\nP\.O\. Box 222\nFt\. Thompson, SD 57339/);
  assert.ok(api2);
});

test('Active Brand selector docks cleanly below Active Script and syncs across Chat Desk', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const sessionBarSlice = html.slice(html.indexOf('id="chat-session-bar"'), html.indexOf('id="formatview"'));
  assert.match(sessionBarSlice, /id="chat-session-tabs"/);
  assert.doesNotMatch(sessionBarSlice, /id="pay-brand"/);

  const dockedSlice = html.slice(html.indexOf('id="chat-canned-select"'), html.indexOf('id="quote-view"'));
  assert.match(dockedSlice, /id="payoff-brand-toolbar"[\s\S]*id="chat-session-brand-row"[\s\S]*id="chat-brand-logo-badge"[\s\S]*id="pay-brand"/);
  assert.equal((html.match(/id="pay-brand"/g) || []).length, 1, 'Only one unified pay-brand selector');
  assert.equal((html.match(/id="chat-brand-quickref"/g) || []).length, 0, 'Chat Desk Quick-Ref Strip removed');

  const els = {};
  const listeners = {};
  const makeNode = (id, value = '', tagName = 'DIV') => {
    const props = {};
    const children = [];
    const classes = new Set();
    els[id] = {
      id, value, tagName, children, dataset: {}, textContent: '', innerHTML: '', className: '',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: {
        setProperty(k, v) { props[k] = v; },
        getPropertyValue(k) { return props[k] || ''; }
      },
      setAttribute() { },
      appendChild(c) { children.push(c); return c; },
      replaceChildren(...ns) { children.length = 0; children.push(...ns); },
      addEventListener(name, fn) { (listeners[id] ||= {})[name] = fn; },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('chat-session-tabs', '');
  makeNode('chat-session-brand-row', '');
  makeNode('chat-brand-logo-badge', '');

  const { api } = loadApp(els);

  els['pay-brand'].value = 'Three Sticks Lending';
  listeners['pay-brand'].change();

  assert.equal(els['pay-phone'].value, '(844) 328-1024');
  assert.equal(els['chat-session-brand-row'].style.getPropertyValue('--brand-primary'), '#C96928');
  assert.match(els['chat-brand-logo-badge'].innerHTML, /#C96928/);
  assert.equal(api.getChatSessionState().slots[0].brand, 'Three Sticks Lending');
  assert.equal(api.getChatSessionState().slots[0].brandTouched, true);
});

test("Top Up's Terms & Conditions script, auto-total calculation, gated notation, and 4-slot isolation work cleanly", () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'top-up-view', 'tu-orig-principal', 'tu-topup-amount', 'tu-total-new-loan',
    'tu-regular-payment', 'tu-first-pay-date', 'tu-pif-first-date', 'tu-apr',
    'tu-term-months', 'tu-terms-read', 'tu-esigned', 'tu-followup-time',
    'copy-tu-part1', 'tu-part1-blocker-banner', 'tu-part1-text',
    'copy-tu-part2', 'tu-part2-text',
    'copy-tu-notation', 'tu-notation-blocker-banner', 'tu-notation-output', 'tu-notation-status'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(html, /id="tu-part2-text"[^>]*>Once this loan is paid in full, you may qualify for higher loan amounts and reduced rates as a Returning Customer\. Do you have any questions on how this loan works\?</);

  const listeners = {};
  const els = {};
  const makeNode = (id, value = '', tagName = 'INPUT') => {
    const classes = new Set();
    els[id] = {
      id, value, tagName, hidden: false, disabled: false, dataset: {}, textContent: '', innerHTML: '',
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute() { },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      addEventListener(name, fn) { (listeners[id] ||= {})[name] = fn; },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('quote-view', '', 'DIV');
  makeNode('pay-view', '', 'DIV');
  makeNode('loan-transfer-view', '', 'DIV');
  makeNode('loan-origination-view', '', 'DIV');
  makeNode('rescind-view', '', 'DIV');
  makeNode('top-up-view', '', 'DIV');
  makeNode('payoff-mode-switcher', '', 'DIV');
  makeNode('chat-canned-search', '', 'INPUT');
  makeNode('chat-canned-search-clear', '', 'BUTTON');
  makeNode('chat-canned-select', 'payoff-pif', 'SELECT');
  makeNode('tu-orig-principal', '$', 'INPUT');
  makeNode('tu-topup-amount', '$', 'INPUT');
  makeNode('tu-total-new-loan', '$', 'INPUT');
  makeNode('tu-regular-payment', '$', 'INPUT');
  makeNode('tu-first-pay-date', '', 'INPUT');
  makeNode('tu-pif-first-date', '$', 'INPUT');
  makeNode('tu-apr', '', 'INPUT');
  makeNode('tu-term-months', '', 'INPUT');
  makeNode('tu-terms-read', '', 'SELECT');
  makeNode('tu-esigned', '', 'SELECT');
  makeNode('tu-followup-time', '', 'SELECT');
  makeNode('tu-part1-text', '', 'P');
  makeNode('copy-tu-part1', '', 'BUTTON');
  makeNode('tu-part1-blocker-banner', '', 'DIV');
  makeNode('tu-notation-blocker-banner', '', 'DIV');
  makeNode('tu-notation-output', '', 'TEXTAREA');
  makeNode('copy-tu-notation', '', 'BUTTON');
  makeNode('tu-notation-status', '', 'DIV');

  const { api } = loadApp(els);

  assert.equal(api.CHAT_CANNED_SCRIPTS.some(s => s.id === 'top-up'), true);

  // Search keywords match and activate Top Up's
  for (const term of ['top up', 'top-up', 'topup', 'additional funds']) {
    api.setChatActiveScript('payoff-pif');
    els['chat-canned-search'].value = term;
    listeners['chat-canned-search'].input();
    assert.equal(els['top-up-view'].hidden, false, `Search "${term}" should activate Top Up's`);
  }

  // Group A auto-calculation of Total Amount of New Loan
  els['tu-orig-principal'].value = '$450.00';
  els['tu-topup-amount'].value = '$300.00';
  api.updateTopUp();
  assert.equal(els['tu-total-new-loan'].value, '$750.00');
  assert.equal(els['copy-tu-part1'].disabled, true);

  // Complete remaining Group A fields
  els['tu-regular-payment'].value = '$125.00';
  els['tu-first-pay-date'].value = '2026-12-04';
  els['tu-pif-first-date'].value = '$810.50';
  els['tu-apr'].value = '598.356%';
  els['tu-term-months'].value = '12';
  api.updateTopUp();

  assert.equal(els['copy-tu-part1'].disabled, false);
  const expectedPart1 = "I am required to verbally review the terms of your loan, and it is important that I have your full attention. Today we transferred the remaining principal balance of your previous loan in the amount of $450.00, and you were approved for additional funds in the amount of $300.00. The total amount financed is $750.00. Your regular payment is ONLY $125.00, and you will make your payments on your pay dates. The total payment if you were to pay this loan in full by your first payment date of 12/04/2026 is $810.50. Your APR is 598.356%, and the term of the loan is 12 months. Because this is an expensive form of credit, we encourage our customers to make additional payments towards the principal and/or pay off the loan as soon as possible to save money. To make additional payments or pay your loan in full, you must give 3 business days advance notice, or your regular payment will be drafted as scheduled. It is very important that you sign your new Loan Agreement today by 7 pm CST or the Loan Agreement will be null and void, and you will be responsible for the terms and conditions on the original Loan Agreement. Do you agree to these terms, and promise to make all of your payments on time?";
  assert.equal(els['tu-part1-text'].dataset.plainText, expectedPart1);
  assert.match(els['tu-part1-text'].innerHTML, /<span class="script-apr-highlight">Your APR is 598\.356%<\/span>/);

  // Manual override of Total Amount of New Loan is preserved across principal/top-up edits
  els['tu-total-new-loan'].value = '$775.00';
  listeners['tu-total-new-loan'].input();
  els['tu-orig-principal'].value = '$460.00';
  api.updateTopUp();
  assert.equal(els['tu-total-new-loan'].value, '$775.00');

  // Group B gates TOP UP - Agent Portal notation
  assert.equal(els['copy-tu-notation'].disabled, true);
  assert.equal(els['tu-terms-read'].classList.contains('is-field-guided'), true);

  els['tu-terms-read'].value = 'Y';
  els['tu-esigned'].value = 'N';
  els['tu-followup-time'].value = '10:00PM';
  api.updateTopUp();

  assert.equal(els['copy-tu-notation'].disabled, false);
  assert.deepEqual(els['tu-notation-output'].value.split('\n'), [
    'TOP UP - Agent Portal',
    'Customer Requested Additional Funds',
    'Terms & Conditions Read: Y',
    'E-Signed by Customer: N',
    'Follow up Time set to: 10:00PM'
  ]);

  // 4-slot isolation: Chat 2 starts fresh while Chat 1 keeps Top Up's data
  api.switchChatSlot(1);
  assert.equal(els['tu-orig-principal'].value, '$');
  assert.equal(els['tu-total-new-loan'].value, '$');
  assert.equal(els['tu-followup-time'].value, '');

  api.switchChatSlot(0);
  assert.equal(els['top-up-view'].hidden, false);
  assert.equal(els['tu-total-new-loan'].value, '$775.00');
  assert.equal(els['tu-followup-time'].value, '10:00PM');
});

// ---------------------------------------------------------------------------
// Five9 Worksheet (Phone Desk only)
// ---------------------------------------------------------------------------
function makeWsEl(extra = {}) {
  const classes = new Set();
  const attributes = {};
  return {
    hidden: true, value: '', checked: false, disabled: false, innerHTML: '', textContent: '',
    attributes,
    classList: {
      toggle(c, on) { (on === undefined ? !classes.has(c) : on) ? classes.add(c) : classes.delete(c); },
      contains: c => classes.has(c), add: c => classes.add(c), remove: c => classes.delete(c)
    },
    setAttribute(k, v) { attributes[k] = String(v); }, addEventListener() { }, focus() { },
    ...extra
  };
}

function loadWorksheetHarness() {
  const ids = [
    'homeview', 'bankview', 'view-bank-directory', 'notesview', 'faqview', 'formatview', 'payoffview',
    'brandsview', 'payrollview', 'worksheetview', 'usage-panel', 'subnav-phone', 'subnav-chat', 'chat-session-bar',
    'tab-phone-notes', 'tab-phone-faqs', 'tab-phone-brands', 'tab-phone-payroll', 'tab-phone-worksheet',
    'tab-chat-formatter', 'tab-chat-payoff', 'desk-phone-btn', 'desk-chat-btn', 'desk-home-btn',
    'ws-mode-inbound', 'ws-mode-outbound', 'ws-first-name-field', 'ws-bank-name-field', 'ws-cue', 'ws-outbound-rapport',
    'ws-verify-legend', 'ws-agent-name', 'ws-first-name', 'ws-bank-name', 'ws-greeting-line', 'ws-vbt-confirm-line',
    'ws-bank-verify-line', 'ws-verify-progress', 'ws-step-counter', 'ws-step-title', 'ws-next', 'ws-back', 'ws-finish',
    'ws-status', 'ws-copy-greeting', 'ws-verify-name', 'ws-verify-email', 'ws-verify-phone', 'ws-verify-ssn',
    'ws-step-1-panel', 'ws-step-2-panel', 'ws-step-3-panel', 'ws-step-4-panel', 'ws-step-5-panel',
    'ws-step-tab-1', 'ws-step-tab-2', 'ws-step-tab-3', 'ws-step-tab-4', 'ws-step-tab-5'
  ];
  const els = {};
  ids.forEach(id => { els[id] = makeWsEl(); });
  els['ws-brand'] = makeWsEl({ options: [], add(o) { this.options.push(o); if (!this.value) this.value = o.value; } });
  const stepRadioGroups = {
    'ws-action': ['next', 'no-ssn', 'customer-faqs', 'fast-forward', 'supervisor-request', 'tc-loan-origination',
      'tc-loan-transfers', 'tc-top-ups', 'tc-auto-fund', 'voicemail', 'wire-transfer'],
    'ws-step2-action': ['next', 'customer-faqs', 'fast-forward'],
    'ws-step3-action': ['yes-q1-military', 'yes-q2-q3', 'no-to-all', 'fast-forward', 'customer-faqs'],
    'ws-step4-action': ['account-correct', 'account-incorrect', 'no-account', 'customer-faqs', 'fast-forward', 'close'],
    'ws-step5-action': ['dd-yes', 'dd-no', 'customer-faqs', 'fast-forward', 'store-40-lv', 'close']
  };
  const allGroupRadios = {};
  for (const [groupName, vals] of Object.entries(stepRadioGroups)) {
    allGroupRadios[groupName] = vals.map(v => {
      const r = makeWsEl({ value: v });
      els[`${groupName}-${v}`] = r;
      return r;
    });
  }
  const radios = allGroupRadios['ws-action'];
  const h = loadApp(els);
  h.context.history = { pushState(_s, _t, hash) { h.context.location.hash = hash; } };
  h.context.document.querySelector = sel => {
    const m = sel.match(/input\[name="([^"]+)"\]:checked/);
    if (m && allGroupRadios[m[1]]) return allGroupRadios[m[1]].find(r => r.checked) || null;
    return sel.includes(':checked') ? radios.find(r => r.checked) || null : null;
  };
  return { ...h, els, radios, allGroupRadios };
}

test('Five9 Worksheet markup lives only on Phone Desk with Inbound default, Outbound toggle, and no PII inputs', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const phone = html.slice(html.indexOf('id="subnav-phone"'), html.indexOf('id="subnav-chat"'));
  const chat = html.slice(html.indexOf('id="subnav-chat"'), html.indexOf('class="subnav-meta"'));
  assert.match(phone, /id="tab-phone-worksheet"[\s\S]*Five9 Worksheet/);
  assert.doesNotMatch(chat, /worksheet/i, 'Chat Desk subnav must not expose the worksheet');
  assert.equal((chat.match(/class="subnav-tab(?=\s|")/g) || []).length, 3);

  const start = html.indexOf('<section id="worksheetview"');
  assert.ok(start > 0, '#worksheetview exists');
  const view = html.slice(start, html.indexOf('</section>', start));
  assert.match(view, /aria-labelledby="ws-step-title"/);
  assert.match(view, /id="ws-mode-inbound"[^>]*aria-pressed="true"[^>]*>Inbound \(Default\)/);
  assert.match(view, /id="ws-mode-outbound"[^>]*aria-pressed="false"[^>]*>Outbound/);
  assert.match(view, /Agent&#39;s Phone Name/);
  assert.match(view, /id="ws-first-name-field"[^>]*hidden/);
  assert.match(view, /\(1\/107\)[\s\S]*Customer Greeting/);
  assert.match(view, /id="ws-cue"[^>]*>\(wait for customer concerns\)/);
  assert.match(view, /id="ws-outbound-rapport"[^>]*hidden[\s\S]*Hello, how are you doing today\? I am calling to finalize your loan application\. Is now a good time for you\?/);
  assert.match(view, /id="ws-verify-legend">Alright, &ldquo;For security reasons I need to verify your identity first\.&rdquo;/);
  assert.match(view, /May I please have your <strong>First<\/strong> and <strong>Last<\/strong> name as it appears on your account\?/);
  assert.match(view, /Can you provide the email address\?/);
  assert.match(view, /Can you provide the cell phone number on your application\?/);
  assert.match(view, /Please confirm the last 4 digits of your SSN\./);
  const labels = ['Next', 'I dont want to give my SSN', 'Customer FAQ&#39;s', 'Fast Forward', 'Supervisor Request',
    'Terms &amp; Conditions - Loan Origination / New Terms', 'Terms &amp; Conditions - Loan Transfers',
    'Terms &amp; Conditions - Top Up&#39;s', 'Terms &amp; Conditions - Auto Fund', 'Voicemail', 'Wire Transfer'];
  for (const label of labels) assert.ok(view.includes(`<span>${label}</span>`), `disposition "${label}" present`);
  assert.equal((view.match(/name="ws-action"/g) || []).length, 11);
  assert.match(view, /<legend>Next action<\/legend>/);
  assert.match(view, /id="ws-back"[^>]*disabled/);
  assert.match(view, /id="ws-next"/);
  assert.match(view, /id="ws-finish"/);
  assert.match(view, /id="ws-status"[^>]*aria-live="polite"/);

  // Never collect SSN / email / phone values: no text-capable input may target them.
  for (const [, tag] of view.matchAll(/(<input[^>]*>)/g)) {
    if (/type="(checkbox|radio)"/.test(tag)) continue;
    assert.doesNotMatch(tag, /id="[^"]*(ssn|email|phone)/, `${tag} must not capture SSN/email/phone`);
  }
});

test('Five9 Worksheet greeting supports Inbound (default) and Outbound modes and flags the recording disclosure', () => {
  const { api } = loadApp();
  assert.equal(api.getWorksheetMode(), 'inbound');
  assert.equal(api.FIVE9_WORKSHEET_ACTIONS.length, 11);
  assert.equal(api.FIVE9_WORKSHEET_STEP.total, 107);
  assert.equal(api.makeWorksheetGreeting({}),
    "Thank you for calling (brand name), please be advised that this call may be monitored or recorded for training purposes. This is (Agent's Phone Name). How are you doing today?");
  assert.equal(api.makeWorksheetGreeting({ agentName: ' Jane ', company: 'Minto Money' }),
    'Thank you for calling Minto Money, please be advised that this call may be monitored or recorded for training purposes. This is Jane. How are you doing today?');
  assert.equal(api.makeWorksheetGreeting({ mode: 'outbound', agentName: ' Jane ', company: 'Minto Money', firstName: 'Alex' }),
    'Hi, this is Jane with Minto Money, please be advised that this call may be monitored or recorded for training purposes. May I speak with Alex?');
  assert.equal(api.makeWorksheetGreeting({ mode: 'outbound' }),
    'Hi, this is (Agent Name) with (Company Name), please be advised that this call may be monitored or recorded for training purposes. May I speak with (First Name)?');

  const inboundHtml = api.makeWorksheetGreetingHtml({ agentName: '<script>x</script>', company: '' });
  assert.doesNotMatch(inboundHtml, /<script>/);
  assert.match(inboundHtml, /&lt;script&gt;/);
  assert.match(inboundHtml, /<strong class="ws-compliance"><span class="sr-only">Required disclosure: <\/span>please be advised that this call may be monitored or recorded for training purposes\.<\/strong>/);
  assert.match(inboundHtml, /ws-var ws-var--missing">\(brand name\)<\/strong>, /);
  assert.match(inboundHtml, /Thank you for calling/);
  assert.match(inboundHtml, /&lt;\/script&gt;<\/strong>\. How are you doing today\?/);

  const outboundHtml = api.makeWorksheetGreetingHtml({ mode: 'outbound', agentName: 'Jane', company: 'Minto Money', firstName: '' });
  assert.match(outboundHtml, /ws-var ws-var--missing">\(First Name\)/);
  assert.match(outboundHtml, /Hi, this is/);
});

test('Five9 Worksheet routes via Phone Desk tab and #five9-worksheet hash without exposing Chat Desk', () => {
  const { api, els, events, context } = loadWorksheetHarness();
  api.routeTo('phone', 'worksheet');
  assert.equal(els.worksheetview.hidden, false);
  for (const id of ['notesview', 'faqview', 'brandsview', 'payrollview', 'formatview', 'payoffview', 'homeview']) {
    assert.equal(els[id].hidden, true, `${id} hidden`);
  }
  assert.equal(els['tab-phone-worksheet'].classList.contains('active'), true);
  assert.equal(els['tab-phone-payroll'].classList.contains('active'), false);
  assert.equal(els['subnav-phone'].hidden, false);
  assert.equal(els['subnav-chat'].hidden, true);
  assert.equal(els['chat-session-bar'].hidden, true);
  assert.equal(context.location.hash, '#five9-worksheet');

  api.routeTo('phone', 'notes');
  assert.equal(els.worksheetview.hidden, true);
  context.location.hash = '#phone-worksheet';
  events.hashchange();
  assert.equal(els.worksheetview.hidden, false);
  assert.equal(els['tab-phone-worksheet'].classList.contains('active'), true);
});

test('Five9 Worksheet Next advances directly or runs selected disposition and routes Customer FAQs to Phone Desk', () => {
  const { api, els, radios } = loadWorksheetHarness();
  api.updateFive9Worksheet();
  assert.equal(els['ws-next'].disabled, false, 'Next enabled on step 1 for direct progression');
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 2);
  api.setWorksheetStep(1);
  radios.find(r => r.value === 'wire-transfer').checked = true;
  api.updateFive9Worksheet();
  assert.equal(els['ws-next'].disabled, false);
  els['ws-next'].onclick();
  assert.equal(els['ws-status'].textContent, '"Wire Transfer" step script not captured yet.');
  assert.equal(api.handleWorksheetAction('next'), 'Advanced to (2/108) Verification by Text.');
  assert.equal(api.getWorksheetStep(), 2);
  assert.equal(api.handleWorksheetAction('bogus'), 'Choose a next action first.');

  api.handleWorksheetAction('customer-faqs');
  assert.equal(els.faqview.hidden, false);
  assert.equal(els.worksheetview.hidden, true);
  assert.equal(els['subnav-chat'].hidden, true);
});

test('Five9 Worksheet persists only the agent name, switches Inbound/Outbound modes, and Finish clears customer state', () => {
  const { api, els, radios, stored } = loadWorksheetHarness();
  assert.equal(els['ws-brand'].options.length, 8, 'all 8 brands available as Company Name');
  assert.equal(api.getWorksheetMode(), 'inbound');
  assert.equal(els['ws-mode-inbound'].classList.contains('active'), true);
  assert.equal(els['ws-mode-inbound'].attributes['aria-pressed'], 'true');
  assert.equal(els['ws-mode-outbound'].classList.contains('active'), false);
  assert.equal(els['ws-mode-outbound'].attributes['aria-pressed'], 'false');
  assert.equal(els['ws-first-name-field'].hidden, true);
  assert.equal(els['ws-outbound-rapport'].hidden, true);
  assert.equal(els['ws-cue'].textContent, '(wait for customer concerns)');
  assert.equal(els['ws-verify-legend'].textContent, 'Alright, \u201CFor security reasons I need to verify your identity first.\u201D');

  els['ws-agent-name'].value = 'Jane';
  els['ws-first-name'].value = 'Alexandria';
  els['ws-verify-name'].checked = true;
  els['ws-verify-ssn'].checked = true;
  radios[0].checked = true;
  const state = api.updateFive9Worksheet();
  assert.equal(state.mode, 'inbound');
  assert.equal(state.verified, 2);
  assert.equal(els['ws-verify-progress'].textContent, '2/4 verified');
  assert.match(els['ws-greeting-line'].innerHTML, /Thank you for calling[\s\S]*Minto Money<\/strong>,[\s\S]*This is[\s\S]*Jane<\/strong>\. How are you doing today\?/);
  assert.equal(stored.jp_workspace_five9_ws_agent_v1, 'Jane');
  assert.ok(!Object.values(stored).some(v => String(v).includes('Alexandria')), 'customer first name never persisted');

  api.setWorksheetMode('outbound');
  assert.equal(api.getWorksheetMode(), 'outbound');
  assert.equal(els['ws-mode-inbound'].classList.contains('active'), false);
  assert.equal(els['ws-mode-outbound'].classList.contains('active'), true);
  assert.equal(els['ws-mode-outbound'].attributes['aria-pressed'], 'true');
  assert.equal(els['ws-first-name-field'].hidden, false);
  assert.equal(els['ws-outbound-rapport'].hidden, false);
  assert.equal(els['ws-cue'].textContent, 'Once customer is on the line:');
  assert.equal(els['ws-verify-legend'].textContent, '\u201CFor security reasons I need to verify your identity.\u201D');
  assert.match(els['ws-greeting-line'].innerHTML, /Hi, this is[\s\S]*Jane[\s\S]*Minto Money[\s\S]*Alexandria/);

  api.setWorksheetMode('inbound');
  assert.equal(api.getWorksheetMode(), 'inbound');
  assert.equal(els['ws-first-name-field'].hidden, true);
  assert.equal(els['ws-outbound-rapport'].hidden, true);
  assert.equal(els['ws-cue'].textContent, '(wait for customer concerns)');

  assert.equal(api.resetFive9Worksheet(), 'Worksheet reset.');
  assert.equal(els['ws-first-name'].value, '');
  assert.equal(els['ws-verify-name'].checked, false);
  assert.equal(els['ws-verify-ssn'].checked, false);
  assert.equal(radios[0].checked, false);
  assert.equal(els['ws-next'].disabled, false);
  assert.equal(els['ws-agent-name'].value, 'Jane', 'agent name kept after Finish');
  assert.equal(els['ws-verify-progress'].textContent, '0/4 verified');
});


test('Chat Desk Follow Up Times / Numbers notation includes extra details field box and 4-slot isolation', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  for (const id of [
    'follow-up-view', 'fu-time', 'fu-numbers', 'fu-details',
    'copy-fu-notation', 'fu-notation-blocker-banner', 'fu-notation-output', 'fu-notation-status'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.doesNotMatch(html, /<datalist\s+id="fu-numbers-list"/);
  assert.doesNotMatch(html, /class="fu-quick-chips"/);
  const fuViewStart = html.indexOf('id="follow-up-view"');
  const fuViewSlice = html.slice(fuViewStart, html.indexOf('id="brandsview"'));
  assert.match(fuViewSlice, /<select[^>]*id="fu-time"[^>]*class="config-select dynamic-select"/);
  assert.match(fuViewSlice, /<select[^>]*id="fu-numbers"[^>]*class="config-select dynamic-select"[\s\S]*?<option value="4, 6, 8,">4, 6, 8,<\/option>/);
  assert.match(fuViewSlice, /<textarea[^>]*id="fu-details"[^>]*class="fu-details-textarea"/);
  assert.match(style, /\.form-group\s+textarea\s*\{[^}]*border-radius:\s*var\(--radius-md\)/s);

  const listeners = {};
  const els = {};
  const makeNode = (id, value = '', tagName = 'INPUT') => {
    const classes = new Set();
    els[id] = {
      id, value, tagName, hidden: false, disabled: false, dataset: {}, textContent: '', innerHTML: '',
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute() { },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      addEventListener(name, fn) { (listeners[id] ||= {})[name] = fn; },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('quote-view', '', 'DIV');
  makeNode('pay-view', '', 'DIV');
  makeNode('loan-transfer-view', '', 'DIV');
  makeNode('loan-origination-view', '', 'DIV');
  makeNode('rescind-view', '', 'DIV');
  makeNode('top-up-view', '', 'DIV');
  makeNode('follow-up-view', '', 'DIV');
  makeNode('payoff-mode-switcher', '', 'DIV');
  makeNode('chat-canned-search', '', 'INPUT');
  makeNode('chat-canned-search-clear', '', 'BUTTON');
  makeNode('chat-canned-select', 'payoff-pif', 'SELECT');
  makeNode('fu-time', '', 'SELECT');
  makeNode('fu-numbers', '', 'SELECT');
  makeNode('fu-details', '', 'TEXTAREA');
  makeNode('copy-fu-notation', '', 'BUTTON');
  makeNode('fu-notation-blocker-banner', '', 'DIV');
  makeNode('fu-notation-output', '', 'TEXTAREA');
  makeNode('fu-notation-status', '', 'DIV');

  const { api } = loadApp(els);

  assert.equal(api.CHAT_CANNED_SCRIPTS.some(s => s.id === 'follow-up'), true);
  assert.equal(api.makeFollowUpNotation({
    followUpTime: '09:00PM',
    followUpNumbers: '4, 6, 8,',
    details: 'Cx decided to call us later as she needed time to think on it first.'
  }), [
    'FOLLOW UP TIMES / NUMBERS',
    'Follow Up Time Set to: 09:00PM',
    'Follow Up Numbers needed to Complete Loan: 4, 6, 8,',
    'Cx decided to call us later as she needed time to think on it first.'
  ].join('\n'));

  api.setChatActiveScript('follow-up');
  assert.equal(els['follow-up-view'].hidden, false);
  assert.equal(els['copy-fu-notation'].disabled, true);
  assert.equal(els['fu-time'].classList.contains('is-field-guided'), true);
  assert.equal(els['fu-numbers'].classList.contains('is-field-missing'), true);

  els['fu-time'].value = '09:00PM';
  api.updateFollowUp();
  assert.equal(els['copy-fu-notation'].disabled, true);
  assert.equal(els['fu-numbers'].classList.contains('is-field-guided'), true);

  els['fu-numbers'].value = '4, 6, 8,';
  api.updateFollowUp();
  assert.equal(els['copy-fu-notation'].disabled, false);
  assert.deepEqual(els['fu-notation-output'].value.split('\n'), [
    'FOLLOW UP TIMES / NUMBERS',
    'Follow Up Time Set to: 09:00PM',
    'Follow Up Numbers needed to Complete Loan: 4, 6, 8,'
  ]);

  els['fu-details'].value = 'Cx decided to call us later as she needed time to think on it first.';
  api.updateFollowUp();
  assert.deepEqual(els['fu-notation-output'].value.split('\n'), [
    'FOLLOW UP TIMES / NUMBERS',
    'Follow Up Time Set to: 09:00PM',
    'Follow Up Numbers needed to Complete Loan: 4, 6, 8,',
    'Cx decided to call us later as she needed time to think on it first.'
  ]);

  // 4-slot isolation: Chat 2 starts fresh while Chat 1 keeps Follow Up data
  api.switchChatSlot(1);
  assert.equal(els['fu-time'].value, '');
  assert.equal(els['fu-numbers'].value, '');
  assert.equal(els['fu-details'].value, '');

  api.switchChatSlot(0);
  assert.equal(els['follow-up-view'].hidden, false);
  assert.equal(els['fu-time'].value, '09:00PM');
  assert.equal(els['fu-numbers'].value, '4, 6, 8,');
  assert.equal(els['fu-details'].value, 'Cx decided to call us later as she needed time to think on it first.');
});


test('EPIC Notes browse view spans full workbench width, exposes Quick Launch pills, and updates template count', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  assert.match(style, /\.notes-browse-view\s*\{[^}]*grid-column:\s*1\s*\/\s*-1;[^}]*max-height:/s);
  assert.match(style, /\.notes-browse-grid\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(260px,\s*1fr\)\);/s);

  for (const id of ['notes-quick-picks', 'notes-browse-count']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  for (const noteId of [
    'note-pay-in-full', 'note-pif-quote-pending-existing', 'note-follow-up-times-numbers',
    'note-loan-origination', 'note-loan-transfer', 'note-top-up-agent-portal',
    'note-rescind-processed', 'note-general-questions'
  ]) {
    assert.match(html, new RegExp(`class="notes-quick-pill"[^>]*data-note-id="${noteId}"`));
  }

  const cards = [];
  const makeSimpleEl = (extra = {}) => ({
    hidden: false, value: '', textContent: '', innerHTML: '', children: [],
    classList: { toggle() { }, add() { }, remove() { }, contains() { return false; } },
    setAttribute() { }, addEventListener() { }, scrollTo() { },
    replaceChildren() { this.children.length = 0; },
    appendChild(el) { this.children.push(el); return el; },
    ...extra
  });
  const els = {
    'notes-browse-view': makeSimpleEl(),
    'notes-browse-empty': makeSimpleEl({ hidden: true }),
    'notes-browse-count': makeSimpleEl(),
    'notes-input-pane': makeSimpleEl(),
    'notes-output-pane': makeSimpleEl(),
    'btn-notes-back-browse': makeSimpleEl(),
    'note-example': makeSimpleEl(),
    'note-copy-title-top': makeSimpleEl(),
    'note-reset': makeSimpleEl()
  };
  const { api, context } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };
  context.document.createElement = () => makeSimpleEl({ dataset: {} });
  els['notes-browse-grid'] = { hidden: false, replaceChildren() { cards.length = 0; }, appendChild(c) { cards.push(c); } };
  els['notes-template-select'] = makeSimpleEl();

  api.showNotesBrowseView(api.availableEpicNotes);
  assert.equal(els['notes-browse-count'].textContent, '51 templates');
  assert.equal(cards.length, 51);

  api.showNotesBrowseView([api.availableEpicNotes[0]]);
  assert.equal(els['notes-browse-count'].textContent, '1 template');
  assert.equal(cards.length, 1);
});


test('Switching to Chat Desk defaults to Script/Canned Response & Epic Notes (#payoffview)', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const chatSubnav = html.slice(html.indexOf('id="subnav-chat"'), html.indexOf('class="subnav-meta"'));
  assert.ok(chatSubnav.indexOf('id="tab-chat-payoff"') < chatSubnav.indexOf('id="tab-chat-formatter"'),
    '#tab-chat-payoff must appear first in #subnav-chat');
  assert.match(chatSubnav, /<button class="subnav-tab active" id="tab-chat-payoff"/);
  assert.match(chatSubnav, /<button class="subnav-tab" id="tab-chat-formatter"/);

  const { api, els, events, context } = loadWorksheetHarness();
  assert.equal(api.getChatSessionState().slots[0].section, 'payoff');

  els['desk-chat-btn'].onclick();
  assert.equal(els.payoffview.hidden, false);
  assert.equal(els.formatview.hidden, true);
  assert.equal(els['tab-chat-payoff'].classList.contains('active'), true);
  assert.equal(els['tab-chat-formatter'].classList.contains('active'), false);
  assert.equal(context.location.hash, '#pay-off');

  context.location.hash = '#chat-formatter';
  events.hashchange();
  assert.equal(els.formatview.hidden, false);
  assert.equal(els.payoffview.hidden, true);
  assert.equal(els['tab-chat-formatter'].classList.contains('active'), true);

  context.location.hash = '#chat-desk';
  events.hashchange();
  assert.equal(els.payoffview.hidden, false);
  assert.equal(els.formatview.hidden, true);
  assert.equal(els['tab-chat-payoff'].classList.contains('active'), true);
});

test('Website source files contain zero em-dash characters', () => {
  const sourceFiles = [
    'index.html',
    'app.js',
    'style.css',
    'prepaint.js',
    'brands.config.js',
    'states.config.js',
    'us-map-paths.js',
    'scripts.config.js',
    'epic-notes-data.js',
    'epic-auto-detect.js',
    'situation-finder.js',
    'home-showcase.js',
    'paymentUtils.js',
    'payroll-engine.js',
    'api-client.js',
    'lazy-loader.js',
    'agent-drill.js',
    'bank-lookup-ui.js',
    'bank-lookup-service.js'
  ];
  const emDashPattern = /\u2014|&mdash;|&#8212;|&#x2014;/i;
  for (const relPath of sourceFiles) {
    const content = fs.readFileSync(path.resolve(__dirname, '..', relPath), 'utf8');
    assert.equal(emDashPattern.test(content), false, `${relPath} must not contain em-dash characters`);
  }
});

test('Chat Desk header unifies script selector, search, collapsible category pills, and brand toolbar', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  const subnavMetaSlice = html.slice(html.indexOf('class="subnav-meta"'), html.indexOf('id="chat-session-bar"'));
  assert.match(subnavMetaSlice, /id="tool-activity"/);
  const mainTopSlice = html.slice(html.indexOf('id="main-content"'), html.indexOf('id="homeview"'));
  assert.doesNotMatch(mainTopSlice, /id="tool-activity"/);

  const headerStart = html.indexOf('class="workbench-header notes-header chat-canned-header"');
  assert.ok(headerStart !== -1, 'Unified .chat-canned-header must exist');
  const headerSlice = html.slice(headerStart, html.indexOf('</header>', headerStart));
  assert.match(headerSlice, /class="chat-canned-top-row"[\s\S]*id="chat-canned-select"[\s\S]*class="chat-canned-search-controls"[\s\S]*id="chat-canned-search"[\s\S]*id="chat-canned-cats-toggle"/);
  assert.match(headerSlice, /id="chat-canned-cats-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="chat-canned-cats"/);
  assert.match(headerSlice, /id="payoff-brand-toolbar"[\s\S]*id="pay-brand"/);

  assert.match(style, /\.chat-canned-header\s+\.notes-cat-chips\s*\{[^}]*display:\s*none;/s);
  assert.match(style, /\.chat-canned-header\s+\.notes-cat-chips\.is-open\s*\{[^}]*display:\s*flex;/s);
  assert.match(style, /\.chat-canned-header\s+\.docked-brand-toolbar\s*\{/);

  const makeToggleNode = (initialAttrs = {}) => {
    const classes = new Set();
    const attrs = { ...initialAttrs };
    return {
      dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; }
    };
  };

  const els = {
    'chat-canned-cats': makeToggleNode(),
    'chat-canned-cats-toggle': makeToggleNode({ 'aria-expanded': 'false' })
  };

  loadApp(els);

  assert.equal(typeof els['chat-canned-cats-toggle'].onclick, 'function');
  assert.equal(els['chat-canned-cats'].classList.contains('is-open'), false);
  assert.equal(els['chat-canned-cats-toggle'].getAttribute('aria-expanded'), 'false');

  els['chat-canned-cats-toggle'].onclick();
  assert.equal(els['chat-canned-cats'].classList.contains('is-open'), true);
  assert.equal(els['chat-canned-cats-toggle'].getAttribute('aria-expanded'), 'true');
  assert.equal(els['chat-canned-cats-toggle'].classList.contains('active'), true);

  els['chat-canned-cats-toggle'].onclick();
  assert.equal(els['chat-canned-cats'].classList.contains('is-open'), false);
  assert.equal(els['chat-canned-cats-toggle'].getAttribute('aria-expanded'), 'false');
  assert.equal(els['chat-canned-cats-toggle'].classList.contains('active'), false);
});

test('Phone Desk EPIC Notes and Customer FAQs headers use compact command bar with collapsible category pills', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  const notesHeaderStart = html.indexOf('class="workbench-header notes-header phone-notes-header"');
  assert.ok(notesHeaderStart !== -1, 'Compact .phone-notes-header must exist');
  const notesHeaderSlice = html.slice(notesHeaderStart, html.indexOf('</header>', notesHeaderStart));
  assert.match(notesHeaderSlice, /class="notes-command-top-row"[\s\S]*id="notes-template-select"[\s\S]*class="notes-search-controls"[\s\S]*id="notes-search-input"[\s\S]*id="notes-cats-toggle"[\s\S]*class="pane-actions notes-top-actions"[\s\S]*id="note-example"/);
  assert.match(notesHeaderSlice, /id="notes-cats-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="notes-cat-chips"/);
  assert.match(notesHeaderSlice, /id="notes-cat-chips"/);

  const faqHeaderStart = html.indexOf('<header class="workbench-header faq-header">');
  assert.ok(faqHeaderStart !== -1, '.faq-header must exist');
  const faqHeaderSlice = html.slice(faqHeaderStart, html.indexOf('</header>', faqHeaderStart));
  assert.match(faqHeaderSlice, /class="faq-command-top-row"[\s\S]*id="faq-search-input"[\s\S]*id="faq-cats-toggle"[\s\S]*class="faq-header-meta"/);
  assert.match(faqHeaderSlice, /id="faq-cats-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="faq-filter-chips"/);
  assert.match(faqHeaderSlice, /id="faq-filter-chips"/);

  assert.match(style, /\.phone-notes-header\s+\.notes-cat-chips\s*\{[^}]*display:\s*none;/s);
  assert.match(style, /\.phone-notes-header\s+\.notes-cat-chips\.is-open\s*\{[^}]*display:\s*flex;/s);
  assert.match(style, /\.faq-header\s+\.faq-filter-chips\s*\{[^}]*display:\s*none;/s);
  assert.match(style, /\.faq-header\s+\.faq-filter-chips\.is-open\s*\{[^}]*display:\s*flex;/s);

  const makeToggleNode = (initialAttrs = {}) => {
    const classes = new Set();
    const attrs = { ...initialAttrs };
    return {
      dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; }
    };
  };

  const els = {
    'notes-cat-chips': makeToggleNode(),
    'notes-cats-toggle': makeToggleNode({ 'aria-expanded': 'false' }),
    'faq-filter-chips': makeToggleNode(),
    'faq-cats-toggle': makeToggleNode({ 'aria-expanded': 'false' })
  };

  loadApp(els);

  for (const [btnId, drawerId] of [
    ['notes-cats-toggle', 'notes-cat-chips'],
    ['faq-cats-toggle', 'faq-filter-chips']
  ]) {
    assert.equal(typeof els[btnId].onclick, 'function');
    assert.equal(els[drawerId].classList.contains('is-open'), false);
    assert.equal(els[btnId].getAttribute('aria-expanded'), 'false');

    els[btnId].onclick();
    assert.equal(els[drawerId].classList.contains('is-open'), true);
    assert.equal(els[btnId].getAttribute('aria-expanded'), 'true');
    assert.equal(els[btnId].classList.contains('active'), true);

    els[btnId].onclick();
    assert.equal(els[drawerId].classList.contains('is-open'), false);
    assert.equal(els[btnId].getAttribute('aria-expanded'), 'false');
    assert.equal(els[btnId].classList.contains('active'), false);
  }
});

test('Homepage interactive demo, John Paul story chapters, and fresh-visit boot screen work cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  for (const id of [
    'workspace-boot-screen', 'boot-skip-btn', 'boot-progress-fill', 'boot-steps-list', 'boot-status-text',
    'home-replay-boot-btn', 'home-interactive-demo', 'home-demo-tabs', 'home-demo-option-btn',
    'home-demo-caption', 'home-demo-convo', 'home-demo-status', 'home-demo-launch-btn',
    'story-compare-card', 'story-compare-before', 'story-compare-after', 'story-compare-list',
    'story-chapters', 'story-carousel-prev', 'story-carousel-next', 'story-carousel-counter',
    'story-chapter-spotlight', 'story-carousel-viewport', 'story-carousel-track', 'story-carousel-dots',
    'story-chapter-title', 'story-chapter-metric', 'story-chapter-detail'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.equal((html.match(/data-story-slide="/g) || []).length, 4, 'Ticket deck must contain all 4 story slide cards');
  assert.equal((html.match(/data-story-next="/g) || []).length, 4, 'Ticket deck must contain all 4 next-chapter pill CTAs');
  assert.match(style, /\.story-ticket-spine-title\s*\{[^}]*writing-mode:\s*vertical-rl;/s);
  assert.doesNotMatch(style, /\.home-story-body\s+p\s*\{/, 'Unscoped .home-story-body p must not override story ticket details');
  assert.match(style, /\.home-story-body\s*>\s*p\s*\{/);
  assert.match(style, /\.home-story-body\s*>\s*p\.story-lead\s*\{/);
  assert.match(style, /\.story-ticket\s+\.story-ticket-detail\s*\{[^}]*color:\s*var\(--ticket-muted\);/s);
  assert.match(style, /\.story-ticket-2\s*\{[^}]*--ticket-muted:\s*var\(--accent-text\);[^}]*--ticket-pill-ink:\s*var\(--accent-text\);/s);

  const ticketCoralLight = style.match(/:root\[data-palette="default"\]\s+\.story-ticket-2\s*\{[^}]*background:\s*(#[a-f0-9]{6})/i);
  const ticketCoralDark = style.match(/:root\[data-theme="dark"\]\[data-palette="default"\]\s+\.story-ticket-2\s*\{[^}]*background:\s*(#[a-f0-9]{6})/i);
  assert.ok(ticketCoralLight && ticketCoralLight[1], 'Default light Coral rule must set accessible Card 2 hex background');
  assert.ok(ticketCoralDark && ticketCoralDark[1], 'Default dark Coral rule must set accessible Card 2 hex background');
  const ticketLum = hex => {
    const ch = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255)
      .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return ch[0] * 0.2126 + ch[1] * 0.7152 + ch[2] * 0.0722;
  };
  const ticketContrast = (a, b) => {
    const x = ticketLum(a), y = ticketLum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  assert.ok(ticketContrast(ticketCoralLight[1], '#ffffff') >= 4.5, 'Light Coral Card 2 must meet WCAG AA 4.5:1 against white text');
  assert.ok(ticketContrast(ticketCoralDark[1], '#ffffff') >= 4.5, 'Dark Coral Card 2 must meet WCAG AA 4.5:1 against white text');
  assert.match(html, /<div id="workspace-boot-screen"[^>]*\bhidden\b/, 'Boot screen must stay hidden on load so homepage access is never blocked');
  assert.match(html, /<div id="boot-progress-fill" class="boot-progress-fill" data-stage="0">/);
  assert.doesNotMatch(html, /<div id="boot-progress-fill"[^>]*style=/);

  assert.match(style, /\.workspace-boot-screen\s*\{/);
  assert.match(style, /\.workspace-boot-screen\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
  assert.match(style, /\.boot-progress-fill\[data-stage="3"\]\s*\{\s*transform:\s*scaleX\(1\);\s*\}/);
  assert.match(style, /\.home-example\s*\{[^}]*transform:\s*none;/s);
  assert.match(style, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.workspace-boot-screen/s);

  const faviconSvg = fs.readFileSync(path.resolve(__dirname, '../favicon.svg'), 'utf8');
  assert.match(faviconSvg, /id="jp-fav-grad"/);
  assert.equal((html.match(/class="brand-logo-svg"/g) || []).length, 2, 'The sidebar and footer retain their existing brand badge');
  for (const gradId of ['jp-logo-grad-top', 'jp-logo-grad-footer']) {
    assert.equal((html.match(new RegExp(`id="${gradId}"`, 'g')) || []).length, 1, `${gradId} must be unique`);
  }

  const sessionStored = {};
  const els = {};
  const selectorNodes = {};
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    const attrs = {};
    const styleProps = {};
    const node = {
      id, tagName, hidden: false, textContent: '', innerHTML: '',
      value: '', children: [], dataset: {},
      style: {
        width: '',
        setProperty(k, v) { styleProps[k] = String(v); },
        getPropertyValue(k) { return styleProps[k] || ''; }
      },
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      addEventListener() { }
    };
    els[id] = node;
    return node;
  };

  for (const id of [
    'workspace-boot-screen', 'boot-skip-btn', 'boot-progress-fill', 'boot-status-text',
    'home-replay-boot-btn', 'home-demo-tag', 'home-demo-option-btn', 'home-demo-caption',
    'home-demo-convo', 'home-demo-status', 'home-demo-launch-btn',
    'story-compare-before', 'story-compare-after', 'story-compare-list',
    'story-carousel-prev', 'story-carousel-next', 'story-carousel-counter', 'story-carousel-viewport',
    'story-chapter-title', 'story-chapter-metric', 'story-chapter-detail'
  ]) {
    makeNode(id);
  }

  selectorNodes['#home-demo-tabs [data-home-demo]'] = ['formatter', 'pif', 'notes'].map(m => {
    const n = makeNode(`tab-${m}`, 'BUTTON');
    n.dataset.homeDemo = m;
    return n;
  });
  selectorNodes['#story-chapters [data-story-chapter]'] = ['bottleneck', 'spark', 'system', 'impact'].map(c => {
    const n = makeNode(`ch-${c}`, 'BUTTON');
    n.dataset.storyChapter = c;
    return n;
  });
  selectorNodes['#story-carousel-track [data-story-slide]'] = ['bottleneck', 'spark', 'system', 'impact'].map(c => {
    const n = makeNode(`slide-${c}`, 'ARTICLE');
    n.dataset.storySlide = c;
    return n;
  });
  selectorNodes['#story-carousel-dots [data-story-dot]'] = ['bottleneck', 'spark', 'system', 'impact'].map(c => {
    const n = makeNode(`dot-${c}`, 'BUTTON');
    n.dataset.storyDot = c;
    return n;
  });
  selectorNodes['#boot-steps-list [data-boot-step]'] = ['0', '1', '2', '3'].map(i => {
    const n = makeNode(`step-${i}`, 'DIV');
    n.dataset.bootStep = i;
    return n;
  });

  const ctx = {
    document: {
      documentElement: { dataset: {}, style: {} },
      getElementById: id => els[id] || null,
      querySelectorAll: sel => selectorNodes[sel] || [],
      querySelector: () => null,
      createElement: tag => makeNode(`dyn-${tag}`, tag.toUpperCase()),
      createTextNode: text => ({ textContent: String(text) }),
      addEventListener() { }
    },
    window: { addEventListener() { }, scrollTo() { }, matchMedia: () => ({ matches: false, addEventListener() { } }) },
    location: { protocol: 'file:', hash: '#home', search: '' },
    localStorage: { getItem() { return undefined; }, setItem() { } },
    sessionStorage: { getItem: k => sessionStored[k], setItem: (k, v) => { sessionStored[k] = String(v); } },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() { }, setTimeout: () => 0, clearTimeout() { },
    fetch() { throw Error('No network'); },
    module: { exports: {} }
  };
  ctx.window.location = ctx.location;
  vm.createContext(ctx);
  runAppBundle(ctx);
  const api = ctx.module.exports;

  // Non-blocking boot overlay stays hidden on initial load and starts only when user triggers it
  assert.equal(els['workspace-boot-screen'].hidden, true);
  assert.equal(api.runWorkspaceBootSequence({ force: false }), false);
  assert.equal(els['workspace-boot-screen'].hidden, true);
  assert.equal(api.runWorkspaceBootSequence({ force: true }), true);
  assert.equal(els['workspace-boot-screen'].hidden, false);
  assert.equal(els['boot-progress-fill'].dataset.stage, '0');
  assert.equal(els['boot-progress-fill'].style.width, '', 'The progress stage is styled by CSS');
  api.dismissWorkspaceBootScreen();
  assert.equal(els['workspace-boot-screen'].hidden, true);
  assert.equal(sessionStored.jp_workspace_booted_v1, '1');

  assert.equal(api.runWorkspaceBootSequence({ force: true }), true);
  assert.equal(els['workspace-boot-screen'].hidden, false);
  els['boot-skip-btn'].onclick();
  assert.equal(els['workspace-boot-screen'].hidden, true);

  // Interactive Hero Demo modes & option toggles
  assert.equal(els['home-demo-option-btn'].textContent, 'Timestamps: OFF');
  assert.equal(els['home-demo-convo'].children.length, 3);
  api.toggleHomeDemoOption();
  assert.equal(els['home-demo-option-btn'].textContent, 'Timestamps: ON');
  assert.match(els['home-demo-convo'].children[0].children[0].textContent, /8:22 AM/);
  api.setHomeDemoMode('pif', false);
  assert.equal(els['home-demo-tag'].textContent, 'PAYOFF / FEE CALC');
  assert.equal(els['home-demo-launch-btn'].textContent, 'Open Payoff & Quote');
  api.setHomeDemoMode('notes', true);
  assert.equal(els['home-demo-launch-btn'].textContent, 'Open Customer FAQs');
  api.setHomeDemoMode('bank', false);
  assert.equal(els['home-demo-tag'].textContent, 'BANK LOOKUP');
  assert.equal(els['home-demo-launch-btn'].textContent, 'Open Bank Lookup');

  // Interactive Founder Story horizontal carousel & workflow comparison
  assert.equal(els['story-carousel-counter'].textContent, '01 / 04');
  assert.equal(els['story-carousel-viewport'].style.getPropertyValue('--slide-index'), '0');
  api.setStoryChapter('spark');
  assert.equal(els['story-chapter-metric'].textContent, 'Zero server uploads');
  assert.equal(selectorNodes['#story-chapters [data-story-chapter]'][1].getAttribute('aria-selected'), 'true');
  assert.equal(selectorNodes['#story-carousel-track [data-story-slide]'][1].classList.contains('is-active'), true);
  assert.equal(selectorNodes['#story-carousel-dots [data-story-dot]'][1].classList.contains('is-active'), true);
  assert.equal(els['story-carousel-counter'].textContent, '02 / 04');
  assert.equal(els['story-carousel-viewport'].style.getPropertyValue('--slide-index'), '1');

  assert.equal(api.stepStoryChapter(1), 'system');
  assert.equal(els['story-chapter-metric'].textContent, '8 brands & 62 notes');
  assert.equal(els['story-carousel-counter'].textContent, '03 / 04');

  assert.equal(api.stepStoryChapter(1), 'impact');
  assert.equal(els['story-carousel-counter'].textContent, '04 / 04');
  assert.equal(api.stepStoryChapter(1), 'bottleneck');
  assert.equal(els['story-carousel-counter'].textContent, '01 / 04');
  assert.equal(api.stepStoryChapter(-1), 'impact');
  assert.equal(els['story-carousel-viewport'].style.getPropertyValue('--slide-index'), '3');

  api.setStoryCompareMode('before');
  assert.equal(els['story-compare-before'].getAttribute('aria-pressed'), 'true');
  assert.match(els['story-compare-list'].children[0].textContent, /6\+ separate browser tabs/);
  api.setStoryCompareMode('after');
  assert.equal(els['story-compare-after'].getAttribute('aria-pressed'), 'true');
  assert.match(els['story-compare-list'].children[0].textContent, /1 browser tab/);
});

test('Open Graph and Twitter Card social preview meta tags and 1200x630 og-image.png are valid', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /<link rel="canonical" href="https:\/\/jp-workspace\.vercel\.app\/">/);
  assert.match(html, /<meta property="og:title" content="JP Workspace \| Unified Operations Desk for Phone &amp; Chat Agents">/);
  assert.match(html, /<meta property="og:description" content="JP Workspace by John Paul Lacaron\./);
  assert.doesNotMatch(html, /Raycast-inspired/i);
  assert.match(html, /<meta property="og:image" content="https:\/\/jp-workspace\.vercel\.app\/og-image\.png">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta name="twitter:image" content="https:\/\/jp-workspace\.vercel\.app\/og-image\.png">/);

  const ogPng = fs.readFileSync(path.resolve(__dirname, '../og-image.png'));
  assert.equal(ogPng.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'og-image.png must have valid PNG signature');
  assert.equal(ogPng.readUInt32BE(16), 1200, 'og-image.png width must be 1200px');
  assert.equal(ogPng.readUInt32BE(20), 630, 'og-image.png height must be 630px');

  const ogSvg = fs.readFileSync(path.resolve(__dirname, '../og-image.svg'), 'utf8');
  assert.match(ogSvg, /viewBox="0 0 1200 630"/);
  assert.doesNotMatch(ogSvg, /\u2014/);
});

test('Font switcher defaults to Default Sans, switches between all 3 ready fonts, and persists in localStorage', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  assert.match(html, /id="customize-toggle"[^>]*class="customize-toggle-btn"/);
  assert.match(html, /class="customize-popover"[^>]*id="customize-popover"[^>]*hidden/);
  assert.match(html, /id="font-select"[^>]*class="config-select font-picker-select"/);
  assert.match(html, /<option value="default" selected>Default Sans<\/option>/);
  assert.match(html, /<option value="arial">Arial<\/option>/);
  assert.match(html, /<option value="calibri">Calibri<\/option>/);
  assert.match(html, /<option value="segoe">Segoe UI<\/option>/);
  assert.match(html, /<option value="verdana">Verdana<\/option>/);
  assert.match(html, /<option value="tahoma">Tahoma<\/option>/);
  assert.match(html, /<option value="trebuchet">Trebuchet MS<\/option>/);
  assert.match(html, /<option value="times">Times New Roman<\/option>/);
  assert.match(html, /<option value="georgia">Georgia<\/option>/);
  assert.match(html, /<option value="mono">Consolas Mono<\/option>/);
  assert.match(html, /id="font-preview-sample"/);
  assert.doesNotMatch(html, /Developer Mono/);

  assert.match(css, /:root\[data-font="default"\]\s*\{[\s\S]*?--font-sans:/);
  assert.match(css, /:root\[data-font="arial"\]\s*\{[\s\S]*?--font-sans:[\s\S]*?Arial/);
  assert.match(css, /:root\[data-font="georgia"\]\s*\{[\s\S]*?--font-sans:[\s\S]*?Georgia/);
  assert.match(css, /:root\[data-font="mono"\]\s*\{[\s\S]*?--font-sans:[\s\S]*?Consolas/);
  assert.match(css, /:root\[data-font\] button,\s*:root\[data-font\] input,\s*:root\[data-font\] select,\s*:root\[data-font\] textarea/);

  const fontHandlers = [];
  const toggleHandlers = [];
  const toggleAttrs = {};
  const attrs = {};
  const fontSelect = {
    value: 'default',
    title: '',
    setAttribute(k, v) { attrs[k] = v; },
    addEventListener(name, fn) { if (name === 'change') fontHandlers.push(fn); }
  };
  const customizeToggle = {
    setAttribute(k, v) { toggleAttrs[k] = v; },
    addEventListener(name, fn) { if (name === 'click') toggleHandlers.push(fn); }
  };
  const customizePopover = { hidden: true };
  const previewBadge = { textContent: '' };
  const previewSample = { style: { fontFamily: '' } };

  const h = loadApp({
    'font-select': fontSelect,
    'customize-toggle': customizeToggle,
    'customize-popover': customizePopover,
    'font-preview-badge': previewBadge,
    'font-preview-sample': previewSample
  });
  assert.deepEqual([...h.api.WORKSPACE_FONTS], ['default', 'arial', 'calibri', 'segoe', 'verdana', 'tahoma', 'trebuchet', 'times', 'georgia', 'mono']);
  assert.equal(h.root.dataset.font, 'default');
  assert.equal(h.api.getWorkspaceFont(), 'default');
  assert.equal(fontSelect.value, 'default');
  assert.equal(previewBadge.textContent, 'Default Sans');
  assert.equal(fontHandlers.length, 1);
  assert.equal(toggleHandlers.length, 1);

  toggleHandlers[0]({ stopPropagation() { } });
  assert.equal(customizePopover.hidden, false);
  assert.equal(toggleAttrs['aria-expanded'], 'true');
  toggleHandlers[0]({ stopPropagation() { } });
  assert.equal(customizePopover.hidden, true);
  assert.equal(toggleAttrs['aria-expanded'], 'false');

  fontSelect.value = 'georgia';
  fontHandlers[0]({ target: fontSelect });
  assert.equal(h.root.dataset.font, 'georgia');
  assert.equal(h.api.getWorkspaceFont(), 'georgia');
  assert.equal(h.stored['jp-workspace.font.v1'], 'georgia');
  assert.match(attrs['aria-label'], /Georgia/);
  assert.equal(previewBadge.textContent, 'Georgia');
  assert.match(previewSample.style.fontFamily, /Georgia/);

  assert.equal(h.api.setWorkspaceFont('times'), 'times');
  assert.equal(h.root.dataset.font, 'times');
  assert.equal(fontSelect.value, 'times');
  assert.equal(h.stored['jp-workspace.font.v1'], 'times');

  assert.equal(h.api.setWorkspaceFont('unknown-font'), 'default');
  assert.equal(h.root.dataset.font, 'default');
  assert.equal(fontSelect.value, 'default');
  assert.equal(h.stored['jp-workspace.font.v1'], 'default');

  const restoredSelect = { value: 'default', title: '', setAttribute() { }, addEventListener() { } };
  const restored = loadApp({ 'font-select': restoredSelect }, { 'jp-workspace.font.v1': 'arial' });
  assert.equal(restored.root.dataset.font, 'arial');
  assert.equal(restoredSelect.value, 'arial');
  assert.equal(restored.api.getWorkspaceFont(), 'arial');

  restored.events.storage({ key: 'jp-workspace.font.v1', newValue: 'times' });
  assert.equal(restored.root.dataset.font, 'times');
  assert.equal(restoredSelect.value, 'times');
});

test('Color palette switcher defaults to Coral & Slate, switches across Pink and complementary themes, meets WCAG AA contrast, and persists in localStorage', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  assert.match(html, /id="palette-select"[^>]*class="config-select palette-picker-select"/);
  assert.match(html, /<option value="default" selected>Coral &amp; Slate<\/option>/);
  assert.match(html, /<option value="pink">Rose Quartz \(Pink\)<\/option>/);
  assert.match(html, /<option value="ocean">Ocean Sapphire<\/option>/);
  assert.match(html, /<option value="emerald">Emerald Sage<\/option>/);
  assert.match(html, /<option value="violet">Royal Amethyst<\/option>/);
  assert.match(html, /<option value="amber">Sunset Amber \(Gold\)<\/option>/);
  assert.match(html, /<option value="crimson">Crimson Ruby \(Red\)<\/option>/);
  assert.match(html, /<option value="teal">Nordic Teal \(Cyan\)<\/option>/);
  assert.match(html, /<option value="indigo">Midnight Indigo<\/option>/);
  assert.match(html, /<option value="mono">Graphite Mono \(Slate\)<\/option>/);

  const luminance = hex => {
    const ch = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255)
      .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return ch[0] * 0.2126 + ch[1] * 0.7152 + ch[2] * 0.0722;
  };
  const contrastRatio = (a, b) => {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const extractToken = (block, name) => block.match(new RegExp(`--${name}:\\s*(#[a-f0-9]{6})`, 'i'))[1];

  for (const palette of ['pink', 'ocean', 'emerald', 'violet', 'amber', 'crimson', 'teal', 'indigo', 'mono']) {
    const lightRe = new RegExp(`:root\\[data-palette="${palette}"\\]\\s*\\{([\\s\\S]*?)\\}`);
    const darkRe = new RegExp(`:root\\[data-theme="dark"\\]\\[data-palette="${palette}"\\]\\s*\\{([\\s\\S]*?)\\}`);
    const lightMatch = css.match(lightRe);
    const darkMatch = css.match(darkRe);
    assert.ok(lightMatch, `missing light CSS block for palette ${palette}`);
    assert.ok(darkMatch, `missing dark CSS block for palette ${palette}`);

    for (const [mode, block] of [['light', lightMatch[1]], ['dark', darkMatch[1]]]) {
      const bgApp = extractToken(block, 'bg-app');
      const bgSubtle = extractToken(block, 'bg-subtle');
      const textPrimary = extractToken(block, 'text-primary');
      const textSecondary = extractToken(block, 'text-secondary');
      const textMuted = extractToken(block, 'text-muted');
      const accent = extractToken(block, 'accent');
      const accentHover = extractToken(block, 'accent-hover');
      const accentText = extractToken(block, 'accent-text');

      assert.ok(contrastRatio(textPrimary, bgApp) >= 4.5, `${palette} ${mode} text-primary contrast`);
      assert.ok(contrastRatio(textSecondary, bgApp) >= 4.5, `${palette} ${mode} text-secondary contrast`);
      assert.ok(contrastRatio(textMuted, bgSubtle) >= 4.5, `${palette} ${mode} text-muted contrast`);
      assert.ok(contrastRatio(accentText, accent) >= 4.5, `${palette} ${mode} accent button contrast`);
      assert.ok(contrastRatio(accentText, accentHover) >= 4.5, `${palette} ${mode} accent hover contrast`);
    }
  }

  const paletteHandlers = [];
  const attrs = {};
  const paletteSelect = {
    value: 'default',
    title: '',
    setAttribute(k, v) { attrs[k] = v; },
    addEventListener(name, fn) { if (name === 'change') paletteHandlers.push(fn); }
  };

  const h = loadApp({ 'palette-select': paletteSelect });
  assert.deepEqual([...h.api.WORKSPACE_PALETTES], ['default', 'pink', 'ocean', 'emerald', 'violet', 'amber', 'crimson', 'teal', 'indigo', 'mono']);
  assert.equal(h.root.dataset.palette, 'default');
  assert.equal(h.api.getWorkspacePalette(), 'default');
  assert.equal(paletteSelect.value, 'default');
  assert.equal(paletteHandlers.length, 1);

  paletteSelect.value = 'pink';
  paletteHandlers[0]({ target: paletteSelect });
  assert.equal(h.root.dataset.palette, 'pink');
  assert.equal(h.api.getWorkspacePalette(), 'pink');
  assert.equal(h.stored['jp-workspace.palette.v1'], 'pink');
  assert.match(attrs['aria-label'], /Rose Quartz \(Pink\)/);

  for (const next of ['ocean', 'emerald', 'violet', 'amber', 'crimson', 'teal', 'indigo', 'mono', 'default']) {
    assert.equal(h.api.setWorkspacePalette(next), next);
    assert.equal(h.root.dataset.palette, next);
    assert.equal(paletteSelect.value, next);
    assert.equal(h.stored['jp-workspace.palette.v1'], next);
  }

  assert.equal(h.api.setWorkspacePalette('unknown-color'), 'default');
  assert.equal(h.root.dataset.palette, 'default');
  assert.equal(paletteSelect.value, 'default');
  assert.equal(h.stored['jp-workspace.palette.v1'], 'default');

  const restoredSelect = { value: 'default', title: '', setAttribute() { }, addEventListener() { } };
  const restored = loadApp({ 'palette-select': restoredSelect }, { 'jp-workspace.palette.v1': 'pink' });
  assert.equal(restored.root.dataset.palette, 'pink');
  assert.equal(restoredSelect.value, 'pink');
  assert.equal(restored.api.getWorkspacePalette(), 'pink');

  restored.events.storage({ key: 'jp-workspace.palette.v1', newValue: 'violet' });
  assert.equal(restored.root.dataset.palette, 'violet');
  assert.equal(restoredSelect.value, 'violet');
});

test('Five9 Worksheet Steps 2 to 5 render scripts, requirements, dynamic placeholders, and navigate forward/back cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const start = html.indexOf('<section id="worksheetview"');
  const view = html.slice(start, html.indexOf('</section>', start));

  // Verify Step 2 (Verification by Text) markup & 15 manual-verification stores
  assert.match(view, /For security purposes, I will be sending you a &ldquo;PIN&rdquo; number via text message\. Once you receive the pin number, please read it back to me\./);
  assert.match(view, /Thank you for confirming the pin number[\s\S]*\(Mr\/Mrs Customers Name\)/);
  assert.match(view, /Verification by Text Requirements:/);
  for (const store of [
    'Store 02 - VIP RC Premium', 'Store 11 - VIP RC', 'Store 12 - VIP RC', 'Store 39 - AF',
    'Store 40 - LV', 'Store 57 - AF Premium', 'Store 60 - VIP 11', 'Store 61 - VIP 12',
    'Store 65 - AF Monthly', 'Store 66 - LV Monthly', 'Store 68 - AF Premium Monthly',
    'Store 72 - VIP Premium 02', 'Store 73- VIP AF', 'Store 77- Direct Mail AF', 'Store 78- Direct Mail AF Monthly'
  ]) {
    assert.ok(view.includes(store), `Step 2 store list includes ${store}`);
  }

  // Verify Step 3 (Initial Loan Verification Questions)
  assert.match(view, /I am required to ask some simple yes or no questions\./);
  assert.match(view, /Are you an active member of the military or the spouse or dependent of an active member of the military\?/);
  assert.match(view, /Are you currently in Bankruptcy or are you planning to file for Bankruptcy soon\?/);
  assert.match(view, /Are you currently enrolled or planning to enroll in Debt Management Services\? Or have you been enrolled within the past 6 months\?/);
  for (const label of [
    'If &ldquo;YES&rdquo; to Question 1 (military status)',
    'If &ldquo;YES&rdquo; to Questions 2 or 3',
    'If &ldquo;NO&rdquo; to ALL',
    'Fast Forward',
    'Customer FAQs'
  ]) {
    assert.ok(view.includes(`<span>${label}</span>`), `Step 3 button "${label}" present`);
  }

  // Verify Step 4 (Bank Account Verification) & Step 5 (Direct Deposits)
  assert.match(view, /I show that your account is with[\s\S]*\(Bank Name\)[\s\S]*is this correct\?/);
  assert.match(view, /Is this a Checking Account\?/);
  assert.match(view, /To ensure we deposit your funds into the correct bank account, can you please verify your <strong>\(Routing and Account Number\)<\/strong>\?/);
  for (const label of [
    'Account is Correct - Continue', 'Account is Incorrect', 'No Account',
    'Customer FAQ&#39;s', 'Fast Forward', 'Close'
  ]) {
    assert.ok(view.includes(`<span>${label}</span>`), `Step 4/5 button "${label}" present`);
  }
  assert.match(view, /Do you receive Direct Deposits from your employer going into this account\?/);
  assert.match(view, /Papercheck Process/);
  assert.ok(view.includes('<span>Store 40 - Light Verify Process</span>'));

  const { api, els, radios, allGroupRadios, stored } = loadWorksheetHarness();
  assert.equal(api.FIVE9_WORKSHEET_STEPS.length, 15);
  assert.equal(api.getWorksheetStep(), 1);
  assert.equal(els['ws-step-1-panel'].hidden, false);
  assert.equal(els['ws-step-2-panel'].hidden, true);
  assert.equal(els['ws-back'].disabled, true);

  // Step 1 -> Step 2 (Verification by Text)
  radios.find(r => r.value === 'next').checked = true;
  els['ws-first-name'].value = 'Mrs. Smith';
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 2);
  assert.equal(els['ws-step-counter'].textContent, '(2/108)');
  assert.equal(els['ws-step-title'].textContent, 'Verification by Text');
  assert.equal(els['ws-step-1-panel'].hidden, true);
  assert.equal(els['ws-step-2-panel'].hidden, false);
  assert.equal(els['ws-first-name-field'].hidden, false);
  assert.equal(els['ws-back'].disabled, false);
  assert.match(els['ws-vbt-confirm-line'].innerHTML, /Mrs\. Smith/);
  assert.equal(allGroupRadios['ws-step2-action'].find(r => r.value === 'next').checked, true);

  // Step 2 -> Step 3 (Initial Loan Verification Questions)
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 3);
  assert.equal(els['ws-step-counter'].textContent, '(3/108)');
  assert.equal(els['ws-step-title'].textContent, 'Initial Loan Verification Questions');
  assert.equal(els['ws-step-3-panel'].hidden, false);
  assert.equal(els['ws-next'].disabled, false, 'Step 3 Next enabled for direct progression');

  allGroupRadios['ws-step3-action'].find(r => r.value === 'yes-q1-military').checked = true;
  api.updateFive9Worksheet();
  assert.equal(els['ws-next'].disabled, false);
  assert.equal(api.handleWorksheetAction('yes-q1-military'), '"If "YES" to Question 1 (military status)" step script not captured yet.');

  allGroupRadios['ws-step3-action'].find(r => r.value === 'yes-q1-military').checked = false;
  allGroupRadios['ws-step3-action'].find(r => r.value === 'no-to-all').checked = true;
  els['ws-next'].onclick();

  // Step 4 (Bank Account Verification)
  assert.equal(api.getWorksheetStep(), 4);
  assert.equal(els['ws-step-counter'].textContent, '(4/108)');
  assert.equal(els['ws-step-title'].textContent, 'Bank Account Verification');
  assert.equal(els['ws-bank-name-field'].hidden, false);
  assert.match(els['ws-bank-verify-line'].innerHTML, /\(Bank Name\)/);
  els['ws-bank-name'].value = 'Chase Bank';
  api.updateFive9Worksheet();
  assert.match(els['ws-bank-verify-line'].innerHTML, /Chase Bank/);
  assert.ok(!Object.values(stored).some(v => String(v).includes('Chase Bank')), 'bank name never persisted');

  allGroupRadios['ws-step4-action'].find(r => r.value === 'account-correct').checked = true;
  els['ws-next'].onclick();

  // Step 5 (Direct Deposits) & Back navigation
  assert.equal(api.getWorksheetStep(), 5);
  assert.equal(els['ws-step-counter'].textContent, '(5/108)');
  assert.equal(els['ws-step-title'].textContent, 'Direct Deposits');
  assert.equal(els['ws-step-5-panel'].hidden, false);
  assert.equal(api.handleWorksheetAction('dd-no'), '"No" step script not captured yet.');
  assert.equal(api.stepBackWorksheet(), 4);
  assert.equal(api.getWorksheetStep(), 4);

  // Close action resets all customer fields & returns to Step 1
  api.handleWorksheetAction('close');
  assert.equal(api.getWorksheetStep(), 1);
  assert.equal(els['ws-bank-name'].value, '');
  assert.equal(els['ws-first-name'].value, '');
});

test('Chat Desk Skip Payment courtesy script and SKIP PAYMENT notation gate, format, sync brand phone, and isolate across 4 chat slots', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'skip-payment-view', 'sp-orig-date', 'sp-final-date', 'sp-final-amount',
    'sp-next-date', 'sp-next-amount', 'sp-phone', 'sp-courtesy', 'sp-added-final',
    'sp-advised-next', 'sp-email-sent', 'copy-sp-script', 'sp-script-blocker-banner',
    'sp-script-text', 'sp-stage2-text', 'copy-sp-stage2', 'copy-sp-notation', 'sp-notation-blocker-banner',
    'sp-notation-output', 'sp-notation-status'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeNode = (id, value = '', tagName = 'INPUT') => {
    const classes = new Set();
    els[id] = {
      id, value, tagName, hidden: false, disabled: false, dataset: {}, textContent: '', innerHTML: '',
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute() { },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      addEventListener() { },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('quote-view', '', 'DIV');
  makeNode('pay-view', '', 'DIV');
  makeNode('loan-transfer-view', '', 'DIV');
  makeNode('loan-origination-view', '', 'DIV');
  makeNode('rescind-view', '', 'DIV');
  makeNode('top-up-view', '', 'DIV');
  makeNode('follow-up-view', '', 'DIV');
  makeNode('skip-payment-view', '', 'DIV');
  makeNode('payoff-mode-switcher', '', 'DIV');
  makeNode('chat-canned-select', 'payoff-pif', 'SELECT');
  makeNode('sp-orig-date', '', 'INPUT');
  makeNode('sp-final-date', '', 'INPUT');
  makeNode('sp-final-amount', '$', 'INPUT');
  makeNode('sp-next-date', '', 'INPUT');
  makeNode('sp-next-amount', '$', 'INPUT');
  makeNode('sp-phone', '', 'INPUT');
  makeNode('sp-courtesy', 'Y', 'SELECT');
  makeNode('sp-added-final', 'Y', 'SELECT');
  makeNode('sp-advised-next', 'Y', 'SELECT');
  makeNode('sp-email-sent', 'Y', 'SELECT');
  makeNode('copy-sp-script', '', 'BUTTON');
  makeNode('sp-script-blocker-banner', '', 'DIV');
  makeNode('sp-script-text', '', 'P');
  makeNode('sp-stage2-text', '', 'P');
  makeNode('copy-sp-stage2', '', 'BUTTON');
  makeNode('copy-sp-notation', '', 'BUTTON');
  makeNode('sp-notation-blocker-banner', '', 'DIV');
  makeNode('sp-notation-output', '', 'TEXTAREA');
  makeNode('sp-notation-status', '', 'DIV');

  const { api } = loadApp(els);
  assert.equal(api.CHAT_CANNED_SCRIPTS.some(s => s.id === 'skip-payment'), true);

  assert.equal(api.makeSkipPaymentScript({ origDate: '2026-11-09' }), '');
  assert.equal(api.makeSkipPaymentNotation({ origDate: '2026-11-02' }), '');

  const expectedScript = 'As a one-time customer courtesy, I can offer to Skip this payment for you. By skipping the original payment date of 11/09/26, this payment will be added to the last payment on your payment schedule for 12/15/26. Making the final payment $1,235.00. Your confirmation is required in order to process this request. Please note that your next scheduled payment is 11/16/26 for $89.66. If you need further assistance, please contact us at (844) 446-4686.';
  assert.equal(api.makeSkipPaymentScript({
    origDate: '2026-11-09',
    finalDate: '2026-12-15',
    finalAmount: '$1235',
    nextDate: '2026-11-16',
    nextAmount: '$89.66',
    phone: '(844) 446-4686'
  }), expectedScript);

  const expectedNotation = [
    'SKIP PAYMENT',
    'Customer Requested to Skip Payment Date of: 11/02/26.',
    'Advised Payment Skipped is a one-time courtesy: Y',
    'Advised Skip Payment is being Added to the Final Payment on: Y 03/26/27 for the amount of $1,200.00',
    'Advised Customer of the Next Payment Due Date and Amount: Y',
    'SKIP PAYMENT EMAIL SENT: Y'
  ].join('\n');
  assert.equal(api.makeSkipPaymentNotation({
    origDate: '11/02/2026',
    courtesy: 'Y',
    addedFinal: 'Y',
    finalDate: '03/26/2027',
    finalAmount: '$1200',
    advisedNext: 'Y',
    emailSent: 'Y'
  }), expectedNotation);

  api.setChatActiveScript('skip-payment');
  assert.equal(els['skip-payment-view'].hidden, false);
  assert.equal(els['copy-sp-script'].disabled, true);
  assert.equal(els['copy-sp-notation'].disabled, true);
  assert.equal(els['sp-orig-date'].classList.contains('is-field-guided'), true);

  els['sp-orig-date'].value = '2026-11-09';
  els['sp-final-date'].value = '2026-12-15';
  els['sp-final-amount'].value = '$1235';
  els['sp-next-date'].value = '2026-11-16';
  els['sp-next-amount'].value = '$89.66';
  els['sp-phone'].value = '(844) 446-4686';
  api.updateSkipPayment();

  assert.equal(els['copy-sp-script'].disabled, false);
  assert.equal(els['copy-sp-notation'].disabled, false);
  assert.equal(els['sp-script-text'].textContent, expectedScript.split(' Please note')[0]);
  assert.equal(els['sp-stage2-text'].textContent, expectedScript.slice(expectedScript.indexOf('Please note')));
  assert.match(els['sp-notation-output'].value, /Customer Requested to Skip Payment Date of: 11\/09\/26\./);

  // Brand quick-ref sync populates #sp-phone automatically
  api.syncBrandQuickRefStrips('Birch Lending');
  assert.equal(els['sp-phone'].value, '(833) 742-4724');
  assert.match(els['sp-stage2-text'].textContent, /\(833\) 742-4724/);

  // 4-slot isolation: Chat 2 starts fresh while Chat 1 keeps Skip Payment values
  api.switchChatSlot(1);
  assert.equal(els['sp-orig-date'].value, '');
  assert.equal(els['sp-final-amount'].value, '$');
  assert.equal(els['copy-sp-notation'].disabled, true);

  api.switchChatSlot(0);
  assert.equal(els['skip-payment-view'].hidden, false);
  assert.equal(els['sp-orig-date'].value, '2026-11-09');
  assert.equal(els['sp-final-amount'].value, '$1235');
  assert.equal(els['sp-next-amount'].value, '$89.66');
});

test('Phone Desk RESCHEDULE PAYMENT Managed Fees supports NA without $ prefix and PAY IN FULL Managed Fees supports No amendments were necessary quick option plus free typing', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="note-managedfees-no-amendments"[^>]*>No amendments were necessary<\/button>/);

  const createdNodes = [];
  const els = {};
  const listeners = {};
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) { (listeners[node.id] ||= {})[name] = fn; },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');
  makeNode('note-reqdate', 'INPUT', { value: '2026-11-17' });
  makeNode('note-procdate', 'INPUT', { value: '2026-11-18' });
  makeNode('note-pifamount', 'INPUT', { value: '$500.00' });
  makeNode('note-epicamount', 'INPUT', { value: '$500.00' });
  makeNode('note-originterest', 'INPUT', { value: '$' });
  makeNode('note-paymethod', 'SELECT', { value: 'ACH' });
  makeNode('note-disclosure', 'SELECT', { value: 'Y' });
  makeNode('note-pendingnotify', 'SELECT', { value: 'NA' });
  makeNode('note-authemail', 'SELECT', { value: 'Y' });
  makeNode('note-managedfees', 'INPUT', { value: '' });
  makeNode('note-managedfees-no-amendments', 'BUTTON');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  // Helper checks: $NA/na -> NA without $ prefix
  assert.equal(h.api.normalizeManagedFeeInput('$NA'), 'NA');
  assert.equal(h.api.normalizeManagedFeeInput('na'), 'NA');
  assert.equal(h.api.normalizeManagedFeeInput('n/a'), 'NA');
  assert.equal(h.api.normalizeManagedFeeInput('25.50'), '$25.50');
  assert.equal(h.api.isValidManagedFeeValue('NA'), true);
  assert.equal(h.api.isValidManagedFeeValue('$'), false);

  // 1. RESCHEDULE PAYMENT Managed Fee(s) defaults to NA and supports quick NA button & typing NA cleanly without $NA
  h.api.selectEpicNote('note-reschedule-payment');
  assert.ok(els['dyn-field-4'], 'Fees Managed input rendered for RESCHEDULE PAYMENT');
  assert.ok(els['dyn-field-4-na-btn'], 'NA quick button rendered below Fees Managed input');
  assert.equal(els['dyn-field-4'].placeholder, '$0.00 or NA');
  assert.equal(els['dyn-field-4'].value, 'NA', 'Managed Fee(s) defaults to NA on template open');
  assert.equal(els['dyn-field-4-na-btn'].getAttribute('aria-pressed'), 'true');

  els['dyn-field-0'].value = '2026-11-02';
  listeners['dyn-field-0'].input({ target: els['dyn-field-0'] });
  els['dyn-field-1'].value = '2026-11-11';
  listeners['dyn-field-1'].input({ target: els['dyn-field-1'] });
  els['dyn-field-2'].value = '2026-11-18';
  listeners['dyn-field-2'].input({ target: els['dyn-field-2'] });
  const ynGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  ynGroups.forEach(group => group.children[0].onclick());

  assert.equal(els['dyn-field-4'].value, 'NA');
  assert.equal(els['dyn-field-4-na-btn'].getAttribute('aria-pressed'), 'true');
  assert.match(els['note-output'].value, /Managed Fee\(s\) \(if applicable\): NA\n/);
  assert.doesNotMatch(els['note-output'].value, /\$NA/);

  // Clicking NA button when active toggles to $ so agent can type a dollar fee, and clicking again restores NA
  els['dyn-field-4-na-btn'].onclick();
  assert.equal(els['dyn-field-4'].value, '$');
  assert.equal(els['dyn-field-4-na-btn'].getAttribute('aria-pressed'), 'false');
  els['dyn-field-4-na-btn'].onclick();
  assert.equal(els['dyn-field-4'].value, 'NA');
  assert.equal(els['dyn-field-4-na-btn'].getAttribute('aria-pressed'), 'true');

  // Typing numeric dollar value still formats normally without $NA
  els['dyn-field-4'].value = '45';
  listeners['dyn-field-4'].input({ target: els['dyn-field-4'] });
  listeners['dyn-field-4'].blur();
  assert.equal(els['dyn-field-4'].value, '$45.00');
  assert.equal(els['dyn-field-4-na-btn'].getAttribute('aria-pressed'), 'false');
  assert.match(els['note-output'].value, /Managed Fee\(s\) \(if applicable\): \$45\.00\n/);

  // Typing $NA normalizes to NA immediately
  els['dyn-field-4'].value = '$NA';
  listeners['dyn-field-4'].input({ target: els['dyn-field-4'] });
  assert.equal(els['dyn-field-4'].value, 'NA');
  assert.match(els['note-output'].value, /Managed Fee\(s\) \(if applicable\): NA\n/);

  // 2. PAY IN FULL Managed Fee(s) quick-click + free typing
  h.api.selectEpicNote('note-pay-in-full');
  els['note-managedfees-no-amendments'].onclick();
  assert.equal(els['note-managedfees'].value, 'No amendments were necessary');
  assert.equal(els['note-managedfees-no-amendments'].getAttribute('aria-pressed'), 'true');
  assert.match(els['note-output'].value, /Managed Fee\(s\) \(if applicable\): No amendments were necessary\n/);

  // Clicking quick button again toggles back to empty; user can also type freely
  els['note-managedfees-no-amendments'].onclick();
  assert.equal(els['note-managedfees'].value, '');
  assert.equal(els['note-managedfees-no-amendments'].getAttribute('aria-pressed'), 'false');

  els['note-managedfees'].value = 'Custom amendment note $10.00';
  h.context.updateNotes();
  assert.equal(els['note-managedfees-no-amendments'].getAttribute('aria-pressed'), 'false');
  assert.match(els['note-output'].value, /Managed Fee\(s\) \(if applicable\): Custom amendment note \$10\.00\n/);
});

test('Phone Desk dynamic EPIC Notes and PAY IN FULL notations convert YYYY-MM-DD date inputs to MM/DD/YY', () => {
  const createdNodes = [];
  const els = {};
  const listeners = {};
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) { (listeners[node.id] ||= {})[name] = fn; },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');
  makeNode('note-reqdate', 'INPUT', { value: '2026-11-17' });
  makeNode('note-procdate', 'INPUT', { value: '2026-11-18' });
  makeNode('note-pifamount', 'INPUT', { value: '$500.00' });
  makeNode('note-epicamount', 'INPUT', { value: '$500.00' });
  makeNode('note-originterest', 'INPUT', { value: '$' });
  makeNode('note-paymethod', 'SELECT', { value: 'ACH' });
  makeNode('note-disclosure', 'SELECT', { value: 'Y' });
  makeNode('note-pendingnotify', 'SELECT', { value: 'NA' });
  makeNode('note-authemail', 'SELECT', { value: 'Y' });
  makeNode('note-managedfees', 'INPUT', { value: '' });
  makeNode('note-managedfees-no-amendments', 'BUTTON');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  // Date normalizer calendar/leap-year checks
  assert.equal(h.api.formatSkipPaymentDate('2024-02-29'), '02/29/24');
  assert.equal(h.api.formatSkipPaymentDate('02/29/2024'), '02/29/24');
  assert.equal(h.api.formatSkipPaymentDate('2025-02-29'), '');
  assert.equal(h.api.formatSkipPaymentDate('02/29/2025'), '');

  // 1. ACH REVOKE - SINGLE PAYMENT formats both date inputs as MM/DD/YY (never raw YYYY-MM-DD)
  h.api.selectEpicNote('note-ach-revoke-single-payment');
  els['dyn-field-0'].value = '2026-11-17';
  listeners['dyn-field-0'].input({ target: els['dyn-field-0'] });
  els['dyn-field-1'].value = '2026-11-20';
  listeners['dyn-field-1'].input({ target: els['dyn-field-1'] });
  const revokeYnGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  revokeYnGroups.forEach(group => {
    const btnY = group.children[0];
    if (!/\bactive\b/.test(btnY.className || '') && !btnY.classList.contains('active')) btnY.onclick();
  });

  assert.match(els['note-output'].value, /Customer requested ACH Revocation Only for Next Upcoming Payment on 11\/17\/26/);
  assert.match(els['note-output'].value, /Payment due on 11\/20\/26 was changed from ACH to Debit\./);
  assert.doesNotMatch(els['note-output'].value, /\b2026-11-/);

  // 2. RESCHEDULE PAYMENT formats all 3 date inputs as MM/DD/YY
  createdNodes.length = 0;
  h.api.selectEpicNote('note-reschedule-payment');
  els['dyn-field-0'].value = '2026-11-02';
  listeners['dyn-field-0'].input({ target: els['dyn-field-0'] });
  els['dyn-field-1'].value = '2026-11-11';
  listeners['dyn-field-1'].input({ target: els['dyn-field-1'] });
  els['dyn-field-2'].value = '2026-11-18';
  listeners['dyn-field-2'].input({ target: els['dyn-field-2'] });
  const reschedYnGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  reschedYnGroups.forEach(group => {
    const btnY = group.children[0];
    if (!/\bactive\b/.test(btnY.className || '') && !btnY.classList.contains('active')) btnY.onclick();
  });

  assert.match(els['note-output'].value, /Customer Requested to Reschedule Payment from: 11\/02\/26 to 11\/11\/26\./);
  assert.match(els['note-output'].value, /Advised Customer Next Scheduled Payment is: 11\/18\/26/);
  assert.doesNotMatch(els['note-output'].value, /\b2026-11-/);

  // 3. PAY IN FULL Phone Desk form formats Request Date and Processing Date as MM/DD/YY
  h.api.selectEpicNote('note-pay-in-full');
  els['note-reqdate'].value = '2026-11-17';
  els['note-procdate'].value = '2026-11-18';
  h.context.updateNotes();
  assert.match(els['note-output'].value, /Customer requested to Pay in Full on: 11\/17\/26/);
  assert.match(els['note-output'].value, /PIF Processing Date: 11\/18\/26/);
  assert.doesNotMatch(els['note-output'].value, /11\/17\/2026|11\/18\/2026|2026-11-/);

  // 4. PIF QUOTE (PENDING AND EXISTING LOANS) includes NA (Not Applicable) option and defaults Notified Customer of Pending Payment to NA
  createdNodes.length = 0;
  h.api.selectEpicNote('note-pif-quote-pending-existing');
  const pifQuoteYnGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  assert.equal(pifQuoteYnGroups.length, 1);
  const [pifBtnY, pifBtnN, pifBtnNA] = pifQuoteYnGroups[0].children;
  assert.equal(pifQuoteYnGroups[0].children.length, 3);
  assert.equal(pifBtnY.textContent, 'Y (Yes)');
  assert.equal(pifBtnN.textContent, 'N (No)');
  assert.equal(pifBtnNA.textContent, 'NA (Not Applicable)');
  assert.ok(/\bactive\b/.test(pifBtnNA.className || '') || pifBtnNA.classList.contains('active'));

  els['dyn-field-0'].value = '245.50';
  listeners['dyn-field-0'].input({ target: els['dyn-field-0'] });
  els['dyn-field-2'].value = 'Accepted';
  listeners['dyn-field-2'].change({ target: els['dyn-field-2'] });
  assert.match(els['note-output'].value, /Notified Customer of Pending Payment \(if applicable\): NA/);

  pifBtnY.onclick();
  assert.match(els['note-output'].value, /Notified Customer of Pending Payment \(if applicable\): Y/);
  pifBtnN.onclick();
  assert.match(els['note-output'].value, /Notified Customer of Pending Payment \(if applicable\): N/);
  pifBtnNA.onclick();
  assert.match(els['note-output'].value, /Notified Customer of Pending Payment \(if applicable\): NA/);
});

test('Skip Payment auto-calculates Final Payment Amount from Last Regular Payment plus Next Scheduled Payment on Chat Desk and Phone Desk with clear instructions', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of ['sp-calc-instruction', 'sp-last-reg-amount', 'sp-final-calc-hint']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(html, /How to get Final Payment:/);

  const createdNodes = [];
  const els = {};
  const listeners = {};
  const fire = (el, type) => {
    const fns = (listeners[el.id] && listeners[el.id][type]) || [];
    for (const fn of fns) fn({ target: el });
  };
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) {
        listeners[node.id] ||= {};
        listeners[node.id][name] ||= [];
        listeners[node.id][name].push(fn);
      },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('pay-brand', 'SELECT', { value: 'Minto Money' });
  makeNode('pay-phone', 'INPUT', { value: '(844) 456-4686' });
  makeNode('quote-view', 'DIV');
  makeNode('pay-view', 'DIV');
  makeNode('loan-transfer-view', 'DIV');
  makeNode('loan-origination-view', 'DIV');
  makeNode('rescind-view', 'DIV');
  makeNode('top-up-view', 'DIV');
  makeNode('follow-up-view', 'DIV');
  makeNode('skip-payment-view', 'DIV');
  makeNode('payoff-mode-switcher', 'DIV');
  makeNode('chat-canned-select', 'SELECT', { value: 'payoff-pif' });
  makeNode('sp-orig-date', 'INPUT');
  makeNode('sp-final-date', 'INPUT');
  makeNode('sp-last-reg-amount', 'INPUT', { value: '$' });
  makeNode('sp-final-amount', 'INPUT', { value: '$' });
  makeNode('sp-final-calc-hint', 'SPAN');
  makeNode('sp-next-date', 'INPUT');
  makeNode('sp-next-amount', 'INPUT', { value: '$' });
  makeNode('sp-phone', 'INPUT');
  makeNode('sp-courtesy', 'SELECT', { value: 'Y' });
  makeNode('sp-added-final', 'SELECT', { value: 'Y' });
  makeNode('sp-advised-next', 'SELECT', { value: 'Y' });
  makeNode('sp-email-sent', 'SELECT', { value: 'Y' });
  makeNode('copy-sp-script', 'BUTTON');
  makeNode('sp-script-blocker-banner', 'DIV');
  makeNode('sp-script-text', 'P');
  makeNode('copy-sp-notation', 'BUTTON');
  makeNode('sp-notation-blocker-banner', 'DIV');
  makeNode('sp-notation-output', 'TEXTAREA');
  makeNode('sp-notation-status', 'DIV');

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-instruction-card', 'DIV', { hidden: true });
  makeNode('note-instruction-text', 'SPAN');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  // 1. Direct helper calculation check
  const direct = h.api.calculateSkipFinalPayment('$1,145.34', '$89.66');
  assert.equal(direct.formattedTotal, '$1,235.00');
  assert.equal(direct.totalCents, 123500);

  // 2. Chat Desk Skip Payment auto-sum: Last Regular + Next Scheduled -> Final Payment Amount
  h.api.setChatActiveScript('skip-payment');
  els['sp-orig-date'].value = '2026-11-09';
  fire(els['sp-orig-date'], 'input');
  els['sp-final-date'].value = '2026-12-15';
  fire(els['sp-final-date'], 'input');
  els['sp-next-date'].value = '2026-11-16';
  fire(els['sp-next-date'], 'input');
  els['sp-phone'].value = '(844) 446-4686';
  fire(els['sp-phone'], 'input');

  els['sp-last-reg-amount'].value = '1145.34';
  fire(els['sp-last-reg-amount'], 'input');
  els['sp-next-amount'].value = '89.66';
  fire(els['sp-next-amount'], 'input');

  assert.equal(els['sp-final-amount'].value, '$1,235.00');
  assert.match(els['sp-final-calc-hint'].textContent, /Auto-sum: Last Reg \(\$1,145\.34\) \+ Next Payment \(\$89\.66\) = \$1,235\.00/);
  assert.match(els['sp-script-text'].textContent, /Making the final payment \$1,235\.00\./);
  assert.match(els['sp-notation-output'].value, /for the amount of \$1,235\.00/);

  // Manual override on Final Payment is preserved, then recalculated when Last Regular Payment changes
  els['sp-final-amount'].value = '1300.00';
  fire(els['sp-final-amount'], 'input');
  assert.match(els['sp-notation-output'].value, /for the amount of \$1,300\.00/);

  els['sp-last-reg-amount'].value = '1200.00';
  fire(els['sp-last-reg-amount'], 'input');
  assert.equal(els['sp-final-amount'].value, '$1,289.66');
  assert.match(els['sp-notation-output'].value, /for the amount of \$1,289\.66/);

  // 4-slot Chat Session isolation preserves sp-last-reg-amount per slot
  h.api.switchChatSlot(1);
  assert.equal(els['sp-last-reg-amount'].value, '$');
  assert.equal(els['sp-final-amount'].value, '$');
  h.api.switchChatSlot(0);
  assert.equal(els['sp-last-reg-amount'].value, '$1200.00');
  assert.equal(els['sp-final-amount'].value, '$1,289.66');

  // 3. Phone Desk SKIP PAYMENT EPIC Note displays instructions & inline Final Payment auto-calculator
  h.api.selectEpicNote('note-skip-payment');
  assert.equal(els['note-instruction-card'].hidden, false);
  assert.match(els['note-instruction-text'].textContent, /How to get Final Payment:/);
  assert.ok(els['skip-note-calc-instruction'], 'Inline instruction rendered on Phone Desk SKIP PAYMENT');
  assert.ok(els['skip-note-last-reg'], 'Last Regular Payment input rendered on Phone Desk SKIP PAYMENT');
  assert.ok(els['skip-note-next-amt'], 'Next Scheduled Payment input rendered on Phone Desk SKIP PAYMENT');

  els['dyn-field-0'].value = '2026-11-02';
  fire(els['dyn-field-0'], 'input');
  els['dyn-field-3'].value = '2027-03-26';
  fire(els['dyn-field-3'], 'input');
  const skipYnGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  skipYnGroups.forEach(group => {
    const btnY = group.children[0];
    if (!/\bactive\b/.test(btnY.className || '') && !btnY.classList.contains('active')) btnY.onclick();
  });

  els['skip-note-last-reg'].value = '1110.34';
  fire(els['skip-note-last-reg'], 'input');
  els['skip-note-next-amt'].value = '89.66';
  fire(els['skip-note-next-amt'], 'input');

  assert.equal(els['dyn-field-4'].value, '$1,200.00');
  assert.match(els['skip-note-calc-summary'].textContent, /Auto-sum: Last Reg \(\$1,110\.34\) \+ Next Scheduled \(\$89\.66\) = \$1,200\.00/);
  assert.match(els['note-output'].value, /^SKIP PAYMENT\nCustomer Requested to Skip Payment Date of: 11\/02\/26\./);
  assert.match(els['note-output'].value, /03\/26\/27 for the amount of \$1,200\.00/);
});

test('Phone Desk ADDITIONAL NOTES under Others category renders 9 checklist options with Payroll and Sup inputs and outputs only checked lines', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /data-cat="Others"[^>]*>Others \(1\)<\/button>/);

  const createdNodes = [];
  const els = {};
  const listeners = {};
  const fire = (el, type) => {
    const fns = (listeners[el.id] && listeners[el.id][type]) || [];
    for (const fn of fns) fn({ target: el });
  };
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', checked: false, hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) {
        listeners[node.id] ||= {};
        listeners[node.id][name] ||= [];
        listeners[node.id][name].push(fn);
      },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-instruction-card', 'DIV', { hidden: true });
  makeNode('note-instruction-text', 'SPAN');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  const addNote = h.api.availableEpicNotes.find(n => n.id === 'note-additional-notes');
  assert.ok(addNote, 'note-additional-notes exists in availableEpicNotes');
  assert.equal(addNote.category, 'Others');
  assert.equal(addNote.title, 'ADDITIONAL NOTES');
  assert.equal(addNote.checklistItems.length, 9);

  // Active Template dropdown includes Others (2) -> ADDITIONAL NOTES, GHOST CALL
  makeNode('notes-template-select', 'SELECT');
  h.context.populateNotesTemplateSelect();
  const othersGroup = els['notes-template-select'].children.find(g => g.tagName === 'OPTGROUP' && g.label === 'Others (2)');
  assert.ok(othersGroup, 'Active Template dropdown renders Others (2) optgroup');
  assert.equal(othersGroup.children.some(o => o.value === 'note-additional-notes' && o.textContent === 'ADDITIONAL NOTES'), true);

  // Blocked initially until at least one checkbox is selected
  h.api.selectEpicNote('note-additional-notes');
  assert.equal(els['note-output'].value, '');
  assert.equal(els['copy-note'].disabled, true);
  assert.equal(els['note-blocker-banner'].hidden, false);

  // Check plain checklist items
  els['addnote-check-0'].checked = true;
  fire(els['addnote-check-0'], 'change');
  els['addnote-check-4'].checked = true;
  fire(els['addnote-check-4'], 'change');
  els['addnote-check-6'].checked = true;
  fire(els['addnote-check-6'], 'change');

  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-output'].value, [
    'ADDITIONAL NOTES',
    "VQ'S & VBT done by the prev representative",
    'Routing # verified through google.com',
    'Bank is a joint account'
  ].join('\n'));

  // Checking Payroll Name without entering a name blocks output until entered
  els['addnote-check-7'].checked = true;
  fire(els['addnote-check-7'], 'change');
  assert.equal(els['copy-note'].disabled, true);
  assert.equal(els['note-output'].value, '');

  els['addnote-input-7'].value = 'ACME PAYROLL';
  fire(els['addnote-input-7'], 'input');

  // Typing in 1 DD approved by Sup auto-checks its checkbox and appends to output
  els['addnote-input-8'].value = 'Supervisor Jane';
  fire(els['addnote-input-8'], 'input');
  assert.equal(els['addnote-check-8'].checked, true);
  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-output'].value, [
    'ADDITIONAL NOTES',
    "VQ'S & VBT done by the prev representative",
    'Routing # verified through google.com',
    'Bank is a joint account',
    "Cx's payroll name is: ACME PAYROLL",
    '1 DD approved by Sup: Supervisor Jane'
  ].join('\n'));
});

test('Phone Desk CUSTOMER REQUESTED SETTLEMENT renders Reason for Settlement, Settlement Offer ($), and Yes/No supervisor review dropdown', () => {
  const createdNodes = [];
  const els = {};
  const listeners = {};
  const fire = (el, type) => {
    const fns = (listeners[el.id] && listeners[el.id][type]) || [];
    for (const fn of fns) fn({ target: el });
  };
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', checked: false, hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) {
        listeners[node.id] ||= {};
        listeners[node.id][name] ||= [];
        listeners[node.id][name].push(fn);
      },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  h.api.selectEpicNote('note-customer-requested-settlement');
  assert.ok(els['dyn-field-0'], 'Reason for Settlement input rendered');
  assert.ok(els['dyn-field-1'], 'Settlement Offer currency input rendered');
  assert.ok(els['dyn-field-2'], 'Supervisor review Yes/No dropdown rendered');
  assert.equal(els['dyn-field-2'].tagName, 'SELECT');
  assert.deepEqual(
    els['dyn-field-2'].children.map(o => o.value),
    ['', 'Yes', 'No']
  );

  // Output stays gated until all 3 fields are populated
  assert.equal(els['copy-note'].disabled, true);
  assert.equal(els['note-output'].value, '');

  els['dyn-field-0'].value = 'Financial hardship';
  fire(els['dyn-field-0'], 'input');
  els['dyn-field-1'].value = '450.00';
  fire(els['dyn-field-1'], 'input');
  els['dyn-field-2'].value = 'Yes';
  fire(els['dyn-field-2'], 'change');

  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-output'].value, [
    'CUSTOMER REQUESTED SETTLEMENT',
    '• Reason for the settlement: Financial hardship',
    '• Settlement offer: $450.00',
    '• Request submitted to supervisor for review: Yes'
  ].join('\n'));
});

test('Phone Desk CLIENT BANKING INFO. - NOT UNIQUE renders 5 independent fields including investigation description and 3 separate Y/N toggles', () => {
  const createdNodes = [];
  const els = {};
  const listeners = {};
  const fire = (el, type) => {
    const fns = (listeners[el.id] && listeners[el.id][type]) || [];
    for (const fn of fns) fn({ target: el });
  };
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', checked: false, hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) {
        listeners[node.id] ||= {};
        listeners[node.id][name] ||= [];
        listeners[node.id][name].push(fn);
      },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  h.api.selectEpicNote('note-client-banking-not-unique');
  assert.equal(els['note-field-count'].textContent, '5 fields ready');
  assert.ok(els['dyn-field-0'], 'Loan number input rendered');
  assert.ok(els['dyn-field-3'], 'Brief Description of the Investigation input rendered');

  const ynGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  assert.equal(ynGroups.length, 3, 'Renders 3 independent Y/N toggle groups');

  els['dyn-field-0'].value = '2465454545';
  fire(els['dyn-field-0'], 'input');
  els['dyn-field-3'].value = 'Verified joint bank ownership with customer';
  fire(els['dyn-field-3'], 'input');

  // Select Y, N, Y independently across the 3 Y/N groups
  createdNodes.filter(n => n.className === 'dynamic-yn-group')[0].children[0].onclick();
  createdNodes.filter(n => n.className === 'dynamic-yn-group')[1].children[1].onclick();
  createdNodes.filter(n => n.className === 'dynamic-yn-group')[2].children[0].onclick();

  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-output'].value, [
    'CLIENT BANKING INFO. - NOT UNIQUE',
    'Alert received for Bank Account info Not Unique.',
    'This account is related to loan #: 2465454545',
    'Both Accounts share both the same Routing and Account Number: Y',
    'Both Accounts only share the Account Number: N',
    'Brief Description of the investigation (See Client Does Not Have Unique Info. Process for examples): Verified joint bank ownership with customer',
    'Did the Investigation Require Supervisor Approval: Y'
  ].join('\n'));
});

test('Phone Desk CLIENT CELL PHONE # - NOT UNIQUE renders 4 fields including Brief Description of the Investigation and Y/N supervisor approval', () => {
  const createdNodes = [];
  const els = {};
  const listeners = {};
  const fire = (el, type) => {
    const fns = (listeners[el.id] && listeners[el.id][type]) || [];
    for (const fn of fns) fn({ target: el });
  };
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', checked: false, hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) {
        listeners[node.id] ||= {};
        listeners[node.id][name] ||= [];
        listeners[node.id][name].push(fn);
      },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  h.api.selectEpicNote('note-client-cell-not-unique');
  assert.equal(els['note-field-count'].textContent, '4 fields ready');
  assert.ok(els['dyn-field-0'], 'Loan number input rendered');
  assert.ok(els['dyn-field-1'], 'Alternate phone number input rendered');
  assert.ok(els['dyn-field-2'], 'Brief Description of the Investigation input rendered');

  els['dyn-field-0'].value = '2121';
  fire(els['dyn-field-0'], 'input');
  els['dyn-field-1'].value = 'NA';
  fire(els['dyn-field-1'], 'input');
  els['dyn-field-2'].value = 'Confirmed shared family mobile plan';
  fire(els['dyn-field-2'], 'input');

  const ynGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  assert.equal(ynGroups.length, 1);
  ynGroups[0].children[0].onclick();

  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-output'].value, [
    'CLIENT CELL PHONE # - NOT UNIQUE',
    'Alert received for Cell Phone Number Not Unique.',
    'This account is related to loan #: 2121',
    'Requested the newest account to provide an alternate phone number: NA',
    'Brief Description of the Investigation: (See Client Does Not Have Unique Info. Process for examples): Confirmed shared family mobile plan',
    'Did the Investigation Require Supervisor Approval: Y'
  ].join('\n'));
});

test('PAY IN FULL notations across Phone Desk and Chat Desk include conditional Debit Card checks and updated wording', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'note-debit-checks-wrap', 'note-dc-dispute', 'note-ach-policy',
    'pay-debit-checks-wrap', 'pay-dc-dispute', 'pay-ach-policy'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeNode = (id, tagName = 'INPUT', extra = {}) => {
    const classes = new Set();
    els[id] = {
      id, tagName, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute() { },
      addEventListener() { },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      scrollTo() { },
      add() { },
      ...extra
    };
    return els[id];
  };

  makeNode('pay-brand', 'SELECT', { value: 'Minto Money' });
  makeNode('pay-name', 'INPUT', { value: 'Jane Doe' });
  makeNode('pay-amount', 'INPUT', { value: '$500.00' });
  makeNode('pay-epicamount', 'INPUT', { value: '$500.00' });
  makeNode('pay-originterest', 'INPUT', { value: '$' });
  makeNode('pay-authdate', 'INPUT', { value: '2026-11-20' });
  makeNode('pay-date', 'INPUT', { value: '2026-11-20' });
  makeNode('pay-lastfour', 'INPUT', { value: '4242' });
  makeNode('pay-phone', 'INPUT', { value: '(844) 456-4686' });
  makeNode('pay-method', 'SELECT', { value: 'ACH' });
  makeNode('pay-debit-checks-wrap', 'DIV', { hidden: true });
  makeNode('pay-dc-dispute', 'SELECT', { value: 'N' });
  makeNode('pay-ach-policy', 'SELECT', { value: 'N' });
  makeNode('pay-disclosure', 'SELECT', { value: 'Y' });
  makeNode('pay-pending', 'SELECT', { value: 'NA' });
  makeNode('pay-authemail', 'SELECT', { value: 'Y' });
  makeNode('payoff-notation-output', 'TEXTAREA');
  makeNode('copy-payoff-notation', 'BUTTON');
  makeNode('payoff-notation-status', 'DIV');
  makeNode('payoff-notation-blocker-banner', 'DIV');

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');
  makeNode('note-reqdate', 'INPUT', { value: '2026-11-20' });
  makeNode('note-procdate', 'INPUT', { value: '2026-11-20' });
  makeNode('note-pifamount', 'INPUT', { value: '$500.00' });
  makeNode('note-epicamount', 'INPUT', { value: '$500.00' });
  makeNode('note-originterest', 'INPUT', { value: '$' });
  makeNode('note-paymethod', 'SELECT', { value: 'ACH' });
  makeNode('note-debit-checks-wrap', 'DIV', { hidden: true });
  makeNode('note-dc-dispute', 'SELECT', { value: '' });
  makeNode('note-ach-policy', 'SELECT', { value: '' });
  makeNode('note-disclosure', 'SELECT', { value: 'Y' });
  makeNode('note-managedfees', 'INPUT', { value: 'No amendments were necessary' });
  makeNode('note-managedfees-no-amendments', 'BUTTON');
  makeNode('note-pendingnotify', 'SELECT', { value: 'Y' });
  makeNode('note-authemail', 'SELECT', { value: 'Y' });

  const h = loadApp(els);
  const copied = [];
  h.context.navigator = { clipboard: { writeText: async value => { copied.push(value); } } };

  // 1. Chat Desk: Debit Card checks default to N and keep Y/N/NA available
  assert.equal(els['pay-dc-dispute'].value, 'N');
  assert.equal(els['pay-ach-policy'].value, 'N');
  els['pay-authdate'].value = '2026-11-20';
  els['pay-date'].value = '2026-11-20';
  h.api.updatePayoffNotation();
  assert.equal(els['pay-debit-checks-wrap'].hidden, false);
  assert.equal(els['copy-payoff-notation'].disabled, false);
  assert.match(els['payoff-notation-output'].value, /If Payment Method is Debit Card:\n• Agent validated there is no DC Dispute Flag on the account: N\n• Agent reviewed the Policy for utilizing bank account on file via ACH N/);
  await els['copy-payoff-notation'].onclick();
  assert.equal(copied.at(-1), els['payoff-notation-output'].value);

  els['pay-method'].value = 'Debit Card';
  els['pay-dc-dispute'].value = 'Y';
  els['pay-ach-policy'].value = 'Y';
  h.api.updatePayoffNotation();
  assert.equal(els['pay-debit-checks-wrap'].hidden, false);
  assert.equal(els['copy-payoff-notation'].disabled, false);
  assert.equal(els['payoff-notation-output'].value, [
    'PAY IN FULL',
    'Customer requested to Pay in Full on: 11/20/26',
    'PIF Processing Date: 11/20/26',
    'PIF Amount: $500.00',
    'Payment Method: Debit Card',
    'If Payment Method is Debit Card:',
    '• Agent validated there is no DC Dispute Flag on the account: Y',
    '• Agent reviewed the Policy for utilizing bank account on file via ACH Y',
    'PAYMENT DISCLOSURE READ: Y',
    'Managed Fee(s) (if applicable): ',
    'Notified Customer of Pending Payment (if applicable): NA',
    'PAYMENT AUTHORIZATION EMAIL SENT: Y'
  ].join('\n'));

  // Fresh slots default to N, and switching preserves deliberate Y and NA answers.
  h.api.switchChatSlot(1);
  assert.equal(els['pay-dc-dispute'].value, 'N');
  assert.equal(els['pay-ach-policy'].value, 'N');
  assert.equal(els['pay-debit-checks-wrap'].hidden, false);
  h.api.switchChatSlot(0);
  assert.equal(els['pay-dc-dispute'].value, 'Y');
  assert.equal(els['pay-ach-policy'].value, 'Y');
  assert.equal(els['pay-debit-checks-wrap'].hidden, false);
  els['pay-dc-dispute'].value = 'NA';
  els['pay-ach-policy'].value = 'NA';
  h.api.switchChatSlot(1);
  h.api.switchChatSlot(0);
  assert.equal(els['pay-dc-dispute'].value, 'NA');
  assert.equal(els['pay-ach-policy'].value, 'NA');
  h.api.updatePayoffNotation();
  assert.match(els['payoff-notation-output'].value, /there is no DC Dispute Flag on the account: NA[\s\S]*Policy for utilizing bank account on file via ACH NA/);

  h.api.resetChatSlot(0, { keepCurrentView: true });
  assert.equal(els['pay-dc-dispute'].value, 'N');
  assert.equal(els['pay-ach-policy'].value, 'N');
  const olderSlot = h.api.getChatSessionState().slots[3];
  delete olderSlot.payDcDispute;
  delete olderSlot.payAchPolicy;
  h.api.switchChatSlot(3);
  assert.equal(els['pay-dc-dispute'].value, 'N');
  assert.equal(els['pay-ach-policy'].value, 'N');

  // 2. Phone Desk: PAY IN FULL always shows Debit Card checks with NA option and Y/N support
  h.api.selectEpicNote('note-pay-in-full');
  els['note-reqdate'].value = '2026-11-20';
  els['note-procdate'].value = '2026-11-20';
  els['note-paymethod'].value = 'ACH';
  h.context.updateNotes();
  assert.equal(els['note-debit-checks-wrap'].hidden, false);
  assert.equal(els['copy-note'].disabled, false);
  assert.match(els['note-output'].value, /If Payment Method is Debit Card:\n• Agent validated there is no DC Dispute Flag on the account: N\n• Agent reviewed the Policy for utilizing bank account on file via ACH N/);
  await els['copy-note'].onclick();
  assert.equal(copied.at(-1), els['note-output'].value);

  els['note-paymethod'].value = 'Debit Card';
  els['note-dc-dispute'].value = 'Y';
  els['note-ach-policy'].value = 'N';
  h.context.updateNotes();
  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-output'].value, [
    'PAY IN FULL',
    'Customer requested to Pay in Full on: 11/20/26',
    'PIF Processing Date: 11/20/26',
    'PIF Amount: $500.00',
    'Payment Method: Debit Card',
    'If Payment Method is Debit Card:',
    '• Agent validated there is no DC Dispute Flag on the account: Y',
    '• Agent reviewed the Policy for utilizing bank account on file via ACH N',
    'PAYMENT DISCLOSURE READ: Y',
    'Managed Fee(s) (if applicable): No amendments were necessary',
    'Notified Customer of Pending Payment (if applicable): Y',
    'PAYMENT AUTHORIZATION EMAIL SENT: Y'
  ].join('\n'));
});

test('Phone Desk RESCIND PENDING renders Communications Method dropdown with SMS, CHAT, EMAIL', () => {
  const createdNodes = [];
  const els = {};
  const listeners = {};
  const fire = (el, type) => {
    const fns = (listeners[el.id] && listeners[el.id][type]) || [];
    for (const fn of fns) fn({ target: el });
  };
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', checked: false, hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) {
        listeners[node.id] ||= {};
        listeners[node.id][name] ||= [];
        listeners[node.id][name].push(fn);
      },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'SPAN');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-field-count', 'SPAN');
  makeNode('note-blocker-banner', 'DIV');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  h.api.selectEpicNote('note-rescind-pending');
  assert.ok(els['dyn-field-0'], 'Communications Method select rendered');
  assert.equal(els['dyn-field-0'].tagName, 'SELECT');
  assert.deepEqual(
    els['dyn-field-0'].children.map(o => o.value),
    ['', 'SMS', 'CHAT', 'EMAIL', 'PHONE']
  );

  els['dyn-field-0'].value = 'PHONE';
  fire(els['dyn-field-0'], 'change');
  els['dyn-field-1'].value = 'No longer needed';
  fire(els['dyn-field-1'], 'input');
  const ynGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  assert.equal(ynGroups.length, 5, 'RESCIND PENDING must have 5 separate Y/N controls');
  ynGroups[0].children[1].onclick(); // N
  ynGroups[1].children[0].onclick(); // Y
  ynGroups[2].children[0].onclick(); // Y
  ynGroups[3].children[1].onclick(); // N
  ynGroups[4].children[0].onclick(); // Y

  assert.equal(els['copy-note'].disabled, false);
  assert.equal(
    els['note-output'].value,
    'RESCIND PENDING\nCustomer Requested to Cancel Loan via: PHONE\nReason for Rescind: No longer needed\nWas Funding Received: N\nVerified Banking ABA / Account Numbers: Y\nRESCIND DISCLOSURE READ: Y\nScheduled Follow Up Reminder for Pending Rescind: N\nPAYMENT AUTHORIZATION EMAIL SENT: Y'
  );
  assert.doesNotMatch(els['note-output'].value, /if able to obtain/i);

  // RESCIND PROCESSED exposes 3 independent Y/N toggle groups
  createdNodes.length = 0;
  h.api.selectEpicNote('note-rescind-processed');
  els['dyn-field-0'].value = 'Wanted to return';
  fire(els['dyn-field-0'], 'input');
  const processedYnGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  assert.equal(processedYnGroups.length, 3, 'RESCIND PROCESSED must have 3 separate Y/N controls');
  processedYnGroups[0].children[0].onclick(); // Y
  processedYnGroups[1].children[1].onclick(); // N
  processedYnGroups[2].children[0].onclick(); // Y
  assert.equal(
    els['note-output'].value,
    'RESCIND PROCESSED\nCustomer Requested to Cancel Loan\nReason for Rescind: Wanted to return\nConfirmed Funding was Received: Y\nRESCIND DISCLOSURE READ: N\nPAYMENT AUTHORIZATION EMAIL SENT: Y'
  );

  // TOP UP - Agent Portal exposes Follow Up Time dropdown (matching Loan Origination) and 2 separate Y/N toggles
  createdNodes.length = 0;
  h.api.selectEpicNote('note-top-up-agent-portal');
  const topUpYnGroups = createdNodes.filter(n => n.className === 'dynamic-yn-group');
  assert.equal(topUpYnGroups.length, 2, 'TOP UP - Agent Portal must have 2 separate Y/N controls');
  assert.equal(els['dyn-field-2'].tagName, 'SELECT');
  assert.deepEqual(
    els['dyn-field-2'].children.map(o => o.value),
    ['', '8:00 PM', '10:00 PM', '11:00 PM']
  );
  topUpYnGroups[0].children[0].onclick(); // Terms & Conditions: Y
  topUpYnGroups[1].children[1].onclick(); // E-Signed: N
  els['dyn-field-2'].value = '10:00 PM';
  fire(els['dyn-field-2'], 'change');
  assert.equal(
    els['note-output'].value,
    'TOP UP - Agent Portal\nCustomer Requested Additional Funds\nTerms & Conditions Read: Y\nE-Signed by Customer: N\nFollow up Time set to: 10:00 PM'
  );
});

test('Chat Desk Pending Payment + Pay in Full Payment Disclosure generates Stage 1, Stage 2, combined output, syncs brand, and isolates across 4 chat slots', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'pending-pif-view', 'pp-salutation', 'pp-name', 'pp-pif-amount', 'pp-pending-amount', 'pp-pending-date',
    'pp-debit-date', 'pp-method', 'pp-lastfour', 'pp-auth-date',
    'pp-dba', 'pp-phone', 'pp-stage1-text', 'pp-stage2-text', 'pp-stage3-text',
    'copy-pp-stage1', 'copy-pp-stage2', 'copy-pp-stage3', 'copy-pp-full', 'copy-pp-v2-full'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeNode = (id, value = '', tagName = 'INPUT') => {
    const classes = new Set();
    els[id] = {
      id, value, tagName, hidden: false, disabled: false, dataset: {}, textContent: '', innerHTML: '',
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute() { },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      addEventListener() { },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('quote-view', '', 'DIV');
  makeNode('pay-view', '', 'DIV');
  makeNode('loan-transfer-view', '', 'DIV');
  makeNode('loan-origination-view', '', 'DIV');
  makeNode('rescind-view', '', 'DIV');
  makeNode('top-up-view', '', 'DIV');
  makeNode('follow-up-view', '', 'DIV');
  makeNode('skip-payment-view', '', 'DIV');
  makeNode('pending-pif-view', '', 'DIV');
  makeNode('payoff-mode-switcher', '', 'DIV');
  makeNode('chat-canned-select', 'payoff-pif', 'SELECT');
  makeNode('pp-salutation', 'Mrs.', 'SELECT');
  makeNode('pp-name', '', 'INPUT');
  makeNode('pp-pif-amount', '$', 'INPUT');
  makeNode('pp-pending-amount', '$', 'INPUT');
  makeNode('pp-pending-date', '', 'INPUT');
  makeNode('pp-pay-amount', '$', 'INPUT');
  makeNode('pp-debit-date', '', 'INPUT');
  makeNode('pp-method', 'ACH', 'SELECT');
  makeNode('pp-lastfour', '', 'INPUT');
  makeNode('pp-auth-date', '2026-11-20', 'INPUT');
  makeNode('pp-dba', 'Minto Money', 'INPUT');
  makeNode('pp-phone', '(844) 456-4686', 'INPUT');
  makeNode('pp-stage1-text', '', 'P');
  makeNode('pp-stage2-text', '', 'P');
  makeNode('pp-stage3-text', '', 'P');
  makeNode('pp-full-output', '', 'TEXTAREA');
  makeNode('copy-pp-stage1', '', 'BUTTON');
  makeNode('copy-pp-stage2', '', 'BUTTON');
  makeNode('copy-pp-stage3', '', 'BUTTON');
  makeNode('copy-pp-full', '', 'BUTTON');
  makeNode('pp-blocker-banner', '', 'DIV');
  makeNode('pp-status', '', 'DIV');

  const { api } = loadApp(els);
  assert.equal(api.CHAT_CANNED_SCRIPTS.some(s => s.id === 'pending-pif'), true);

  api.setChatActiveScript('pending-pif');
  assert.equal(els['pending-pif-view'].hidden, false);
  assert.equal(els['copy-pp-stage1'].disabled, true);
  assert.equal(els['copy-pp-stage2'].disabled, true);
  assert.equal(els['copy-pp-full'].disabled, true);

  // Stage 1 appears once ACH + 4-digit ending are provided, while Stage 2 waits for pending date/debit date
  els['pp-salutation'].value = '';
  els['pp-name'].value = 'Jane Doe';
  els['pp-pif-amount'].value = '$752.30';
  els['pp-pending-amount'].value = '$89.66';
  els['pp-method'].value = 'ACH';
  els['pp-lastfour'].value = '0980';
  api.updatePendingPif();
  assert.equal(els['copy-pp-stage1'].disabled, false);
  assert.equal(els['copy-pp-stage2'].disabled, true);
  assert.equal(
    els['pp-stage1-text'].textContent,
    'Alright, will you be using your checking account information on file ending 0980 to make the payment?'
  );

  els['pp-salutation'].value = 'Mrs.';
  els['pp-name'].value = 'Jane Doe';
  els['pp-pif-amount'].value = '$752.30';
  els['pp-pending-amount'].value = '$89.66';
  els['pp-pending-date'].value = '2026-11-21';
  els['pp-pay-amount'].value = '$752.30';
  els['pp-debit-date'].value = '2026-11-23';
  els['pp-method'].value = 'Debit Card';
  els['pp-lastfour'].value = '4242';
  els['pp-auth-date'].value = '2026-11-20';
  api.updatePendingPif();

  assert.equal(els['copy-pp-stage1'].disabled, false);
  assert.equal(els['copy-pp-stage2'].disabled, false);
  assert.equal(els['copy-pp-stage3'].disabled, false);
  assert.equal(els['copy-pp-full'].disabled, false);
  assert.equal(
    els['pp-stage1-text'].textContent,
    'Alright, will you be using your debit card information on file ending 4242 to make the payment?'
  );
  assert.equal(
    els['pp-stage2-text'].textContent,
    'Today I am scheduling your request to pay this loan in full. Please be advised there is currently a pending payment in the amount of $89.66 on 11/21/26. You, Mrs. Jane Doe, have agreed to make a payment to Minto Money in the amount of $752.30 on 11/23/26 via your debit card ending in 4242. You are authorizing this transaction on 11/20/26. Please say (Yes) if you agree to this payment.'
  );
  assert.equal(
    els['pp-stage3-text'].textContent,
    'Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification. If you have any additional questions, please contact our Customer Care Team at (844) 456-4686.'
  );
  assert.equal(
    els['pp-full-output'].value,
    [els['pp-stage1-text'].textContent, els['pp-stage2-text'].textContent, els['pp-stage3-text'].textContent].join('\n\n')
  );
  assert.doesNotMatch(els['pp-full-output'].value, /Pending Payment \+ Pay in Full Payment Disclosure|ACH\/Debit Payment Disclosure:/);

  // Brand sync updates DBA and phone across Stage 2 and Stage 3
  api.syncBrandQuickRefStrips('Birch Lending');
  assert.equal(els['pp-dba'].value, 'Birch Lending');
  assert.equal(els['pp-phone'].value, '(833) 742-4724');
  assert.match(els['pp-stage2-text'].textContent, /Birch Lending/);
  assert.match(els['pp-stage3-text'].textContent, /\(833\) 742-4724\.$/);

  // 4-slot isolation: Chat 2 starts fresh while Chat 1 preserves values including pp-pending-date
  api.switchChatSlot(1);
  assert.equal(els['pp-name'].value, '');
  assert.equal(els['pp-pif-amount'].value, '$');
  assert.equal(els['pp-pending-date'].value, '');
  assert.equal(els['copy-pp-full'].disabled, true);

  api.switchChatSlot(0);
  assert.equal(els['pending-pif-view'].hidden, false);
  assert.equal(els['pp-name'].value, 'Jane Doe');
  assert.equal(els['pp-pending-date'].value, '2026-11-21');
  assert.equal(els['pp-lastfour'].value, '4242');
});

test('Chat Desk Pending Payment + Pay in Full includes Pay in Full EpicLoan notation, Processing Difference, Call Companion Managed Fee adjustment, and 4-slot isolation', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.doesNotMatch(html, /id="pp-interest-adj-box"|id="pp-calc-fee-jump"|id="pp-originterest"/, 'Duplicate inline Pending + PIF fee card and jump button removed');
  for (const id of [
    'pp-epicamount', 'pp-manage-fee-btn', 'pp-diff-badge', 'pp-diff-calc-formula', 'pp-diff-calc-note',
    'pp-method', 'pp-dc-dispute', 'pp-ach-policy', 'pp-disclosure', 'pp-pending-notify', 'pp-authemail',
    'pp-pif-notation-output', 'copy-pp-pif-notation', 'pp-pif-notation-blocker-banner', 'pp-pif-notation-status'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeNode = (id, value = '', tagName = 'DIV') => {
    const classes = new Set();
    els[id] = {
      id,
      tagName,
      value,
      textContent: '',
      hidden: false,
      disabled: false,
      open: false,
      children: [],
      className: '',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute() { },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      addEventListener() { },
      focus() { },
      scrollIntoView() { },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('quote-view', '', 'DIV');
  makeNode('pay-view', '', 'DIV');
  makeNode('loan-transfer-view', '', 'DIV');
  makeNode('loan-origination-view', '', 'DIV');
  makeNode('rescind-view', '', 'DIV');
  makeNode('top-up-view', '', 'DIV');
  makeNode('follow-up-view', '', 'DIV');
  makeNode('skip-payment-view', '', 'DIV');
  makeNode('pending-pif-view', '', 'DIV');
  makeNode('payoff-mode-switcher', '', 'DIV');
  makeNode('chat-canned-select', 'payoff-pif', 'SELECT');

  makeNode('pp-salutation', 'Mrs.', 'SELECT');
  makeNode('pp-name', 'Jane Doe', 'INPUT');
  makeNode('pp-pif-amount', '$255.00', 'INPUT');
  makeNode('pp-pending-amount', '$50.00', 'INPUT');
  makeNode('pp-pending-date', '2026-11-21', 'INPUT');
  makeNode('pp-pay-amount', '$255.00', 'INPUT');
  makeNode('pp-debit-date', '2026-11-23', 'INPUT');
  makeNode('pp-pay-type', 'debit card', 'SELECT');
  makeNode('pp-lastfour', '4242', 'INPUT');
  makeNode('pp-auth-date', '2026-11-20', 'INPUT');
  makeNode('pp-dba', 'Minto Money', 'INPUT');
  makeNode('pp-phone', '(844) 456-4686', 'INPUT');
  makeNode('pp-stage1-text', '', 'P');
  makeNode('pp-stage2-text', '', 'P');
  makeNode('pp-stage3-text', '', 'P');
  makeNode('pp-full-output', '', 'TEXTAREA');
  makeNode('copy-pp-stage1', '', 'BUTTON');
  makeNode('copy-pp-stage2', '', 'BUTTON');
  makeNode('copy-pp-stage3', '', 'BUTTON');
  makeNode('copy-pp-full', '', 'BUTTON');
  makeNode('pp-blocker-banner', '', 'DIV');
  makeNode('pp-status', '', 'DIV');

  makeNode('pp-epicamount', '$', 'INPUT');
  makeNode('pp-manage-fee-btn', '', 'BUTTON');
  els['pp-manage-fee-btn'].hidden = true;
  makeNode('pp-diff-badge', '$0.00', 'SPAN');
  makeNode('pp-diff-calc-formula', '', 'SPAN');
  makeNode('pp-diff-calc-note', '', 'SPAN');
  makeNode('pp-method', '', 'SELECT');
  makeNode('pp-dc-dispute', 'N', 'SELECT');
  makeNode('pp-ach-policy', 'N', 'SELECT');
  makeNode('pp-disclosure', 'Y', 'SELECT');
  makeNode('pp-pending-notify', 'Y', 'SELECT');
  makeNode('pp-authemail', 'Y', 'SELECT');

  makeNode('pp-pif-notation-output', '', 'TEXTAREA');
  makeNode('copy-pp-pif-notation', '', 'BUTTON');
  makeNode('pp-pif-notation-blocker-banner', '', 'DIV');
  makeNode('pp-pif-notation-status', '', 'DIV');

  const { api, context } = loadApp(els);
  api.setChatActiveScript('pending-pif');
  api.updatePendingPif();

  // Payment method is required for PAY IN FULL notation
  assert.equal(els['copy-pp-pif-notation'].disabled, true);
  assert.match(els['pp-pif-notation-blocker-banner'].textContent, /Payment Method/);
  els['pp-method'].value = 'ACH';
  api.updatePendingPifNotation();
  assert.match(els['pp-pif-notation-output'].value, /account: N\n.*via ACH N\n/);
  let copied;
  context.navigator = { clipboard: { writeText: async value => { copied = value; } } };
  await els['copy-pp-pif-notation'].onclick();
  assert.equal(copied, els['pp-pif-notation-output'].value);

  // Enter Debit Card + EpicLoan higher than PIF ($270.00 vs $255.00 => +$15.00 diff)
  els['pp-method'].value = 'Debit Card';
  els['pp-dc-dispute'].value = 'Y';
  els['pp-ach-policy'].value = 'Y';
  els['pp-epicamount'].value = '$270.00';
  api.ppFeeCalc.setOriginalInterest('$45.00');
  api.updatePendingPifNotation();

  assert.equal(els['pp-diff-badge'].textContent, '$15.00');
  assert.equal(els['pp-manage-fee-btn'].hidden, false);
  assert.equal(api.ppFeeCalc.getSnapshot().adjResult.adjCents, 3000);
  assert.equal(api.ppFeeCalc.getSnapshot().currentNotation, '$45.00 - $30.00= Y $15.00');

  // Confirm & Apply Managed Fee into PAY IN FULL notation
  assert.equal(api.ppFeeCalc.apply(), true);
  assert.match(els['pp-pif-notation-output'].value, /^PAY IN FULL\n/);
  assert.match(els['pp-pif-notation-output'].value, /Customer requested to Pay in Full on: 11\/20\/26/);
  assert.match(els['pp-pif-notation-output'].value, /PIF Processing Date: 11\/23\/26/);
  assert.match(els['pp-pif-notation-output'].value, /PIF Amount: \$255\.00/);
  assert.match(els['pp-pif-notation-output'].value, /Payment Method: Debit Card/);
  assert.match(els['pp-pif-notation-output'].value, /Agent validated there is no DC Dispute Flag on the account: Y/);
  assert.match(els['pp-pif-notation-output'].value, /Agent reviewed the Policy for utilizing bank account on file via ACH Y/);
  assert.match(els['pp-pif-notation-output'].value, /Managed Fee\(s\) \(if applicable\): \$45\.00 - \$30\.00= Y \$15\.00/);
  assert.match(els['pp-pif-notation-output'].value, /Notified Customer of Pending Payment \(if applicable\): Y/);
  assert.match(els['pp-pif-notation-output'].value, /PAYMENT AUTHORIZATION EMAIL SENT: Y/);

  // Error guidance triggers when difference exceeds original fee ($10.00 vs $15.00)
  api.ppFeeCalc.setOriginalInterest('$10.00');
  assert.equal(api.ppFeeCalc.getSnapshot().adjResult.valid, false);
  assert.match(api.ppFeeCalc.getSnapshot().adjResult.message, /exceeds original interest fee/i);

  // Clear Fee resets Managed Fee line
  api.ppFeeCalc.clear();
  assert.equal(api.ppFeeCalc.getState().origInterest, '$');
  assert.match(els['pp-pif-notation-output'].value, /Managed Fee\(s\) \(if applicable\): $/m);

  // Re-apply fee and switch to ACH with NA checks to verify 4-slot isolation of both form and in-memory fee state
  api.ppFeeCalc.setOriginalInterest('$45.00');
  api.ppFeeCalc.apply();
  els['pp-method'].value = 'ACH';
  els['pp-dc-dispute'].value = 'NA';
  els['pp-ach-policy'].value = 'NA';
  api.updatePendingPifNotation();
  assert.match(els['pp-pif-notation-output'].value, /Payment Method: ACH/);
  assert.match(els['pp-pif-notation-output'].value, /Agent validated there is no DC Dispute Flag on the account: NA/);
  assert.match(els['pp-pif-notation-output'].value, /Managed Fee\(s\) \(if applicable\): \$45\.00 - \$30\.00= Y \$15\.00/);

  api.switchChatSlot(1);
  assert.equal(els['pp-epicamount'].value, '$');
  assert.equal(els['pp-method'].value, '');
  assert.equal(els['pp-dc-dispute'].value, 'N');
  assert.equal(els['pp-ach-policy'].value, 'N');
  assert.equal(api.ppFeeCalc.getState().origInterest, '$');
  assert.equal(api.ppFeeCalc.getState().confirmed, false);
  assert.equal(els['copy-pp-pif-notation'].disabled, true);

  api.switchChatSlot(0);
  assert.equal(els['pp-epicamount'].value, '$270.00');
  assert.equal(els['pp-method'].value, 'ACH');
  assert.equal(els['pp-dc-dispute'].value, 'NA');
  assert.equal(els['pp-ach-policy'].value, 'NA');
  assert.equal(api.ppFeeCalc.getState().origInterest, '$45.00');
  assert.equal(api.ppFeeCalc.getState().confirmed, true);
  assert.equal(api.ppFeeCalc.getState().appliedNotation, '$45.00 - $30.00= Y $15.00');
  assert.equal(els['copy-pp-pif-notation'].disabled, false);
  api.resetChatSlot(0, { keepCurrentView: true });
  assert.equal(els['pp-dc-dispute'].value, 'N');
  assert.equal(els['pp-ach-policy'].value, 'N');
  assert.equal(api.ppFeeCalc.getState().origInterest, '$');
  assert.equal(api.ppFeeCalc.getState().confirmed, false);
  const olderSlot = api.getChatSessionState().slots[3];
  delete olderSlot.ppDcDispute;
  delete olderSlot.ppAchPolicy;
  api.switchChatSlot(3);
  assert.equal(els['pp-dc-dispute'].value, 'N');
  assert.equal(els['pp-ach-policy'].value, 'N');
});

test('Chat Desk Pay Off Script supports Version 1 / Version 2 toggle, exact Version 2 wording, and 4-slot isolation', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'pay-script-version-toggle', 'pay-script-v1-btn', 'pay-script-v2-btn',
    'pay-v1-stages', 'pay-v2-stage-card',
    'pay-v2-confirmation-text', 'pay-v2-disclosure-text', 'pay-v2-processing-text', 'pay-v2-followup-text',
    'copy-pay-v2-confirmation', 'copy-pay-v2-disclosure', 'copy-pay-v2-processing', 'copy-pay-v2-followup', 'copy-pay-v2-full'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(html, /id="pay-script-v1-btn"[^>]*>Version 1<\/button>/);
  assert.match(html, /id="pay-script-v2-btn"[^>]*>Version 2<\/button>/);

  const els = {};
  const makeNode = (id, value = '', tagName = 'DIV') => {
    const classes = new Set();
    els[id] = {
      id,
      tagName,
      value,
      textContent: '',
      hidden: false,
      disabled: false,
      attrs: {},
      children: [],
      className: '',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      handlers: {},
      addEventListener(event, fn) { (this.handlers[event] ||= []).push(fn); },
      dispatch(event) { for (const fn of this.handlers[event] || []) fn({ target: this }); },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-name', 'Jane Doe', 'INPUT');
  makeNode('pay-amount', '$752.30', 'INPUT');
  makeNode('pay-date', '2026-11-23', 'INPUT');
  makeNode('pay-authdate', '2026-11-20', 'INPUT');
  makeNode('pay-lastfour', '2311', 'INPUT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('pay-method', 'ACH', 'SELECT');
  makeNode('pay-script-v1-btn', '', 'BUTTON');
  makeNode('pay-script-v2-btn', '', 'BUTTON');
  makeNode('pay-v1-stages', '', 'DIV');
  makeNode('pay-v2-stage-card', '', 'DIV');
  makeNode('pay-v1-stage1-text', '', 'P');
  makeNode('pp-phone', '', 'INPUT');
  makeNode('followup-prompt-text', '', 'P');
  makeNode('pay-v2-confirmation-text', '', 'P');
  makeNode('pay-v2-disclosure-text', '', 'P');
  makeNode('pay-v2-processing-text', '', 'P');
  makeNode('pay-v2-followup-text', '', 'P');
  makeNode('copy-pay-v1-stage1', '', 'BUTTON');
  makeNode('copy-consent', '', 'BUTTON');
  makeNode('copy-followup', '', 'BUTTON');
  makeNode('copy-pay-v2-confirmation', '', 'BUTTON');
  makeNode('copy-pay-v2-disclosure', '', 'BUTTON');
  makeNode('copy-pay-v2-processing', '', 'BUTTON');
  makeNode('copy-pay-v2-followup', '', 'BUTTON');
  makeNode('copy-pay-v2-full', '', 'BUTTON');

  const { api, context, stored } = loadApp(els);

  // Default is Version 1
  assert.equal(els['pay-v1-stages'].hidden, false);
  assert.equal(els['pay-v2-stage-card'].hidden, true);
  assert.equal(els['pay-script-v1-btn'].classList.contains('active'), true);
  assert.equal(els['pay-script-v2-btn'].classList.contains('active'), false);

  assert.equal(els['pay-phone'].value, '(844) 446-4686');
  // Toggle to Version 2
  els['pay-script-v2-btn'].onclick();
  assert.equal(els['pay-v1-stages'].hidden, true);
  assert.equal(els['pay-v2-stage-card'].hidden, false);
  assert.equal(els['pay-script-v2-btn'].classList.contains('active'), true);
  assert.equal(els['pay-script-v2-btn'].attrs['aria-pressed'], 'true');

  api.updateResponses();
  assert.equal(els['copy-pay-v2-disclosure'].disabled, false);
  assert.equal(els['copy-pay-v2-processing'].disabled, false);
  assert.equal(els['copy-pay-v2-followup'].disabled, false);
  assert.equal(els['copy-pay-v2-full'].disabled, false);
  assert.equal(
    els['pay-v2-disclosure-text'].textContent,
    'Today I am scheduling your request to pay this loan in full. You Jane Doe have agreed to make a payment to Minto Money in the amount of $752.30 on 11/23/26 via your Bank Account. You are authorizing this transaction on 11/20/26. Please say (Yes) if you agree to this payment.'
  );
  assert.equal(
    els['pay-v2-processing-text'].textContent,
    'Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification.'
  );
  assert.equal(
    els['pay-v2-followup-text'].textContent,
    'If you have any additional questions, please contact our Customer Care Team at (844) 456-4686.'
  );

  assert.equal(els['pay-phone'].value, '(844) 456-4686');
  assert.equal(els['pay-v2-confirmation-text'].textContent, 'Alright, will you be using your checking account information on file ending 2311 to make the payment?');
  const ids = ['confirmation', 'disclosure', 'processing', 'followup'];
  const displayed = ids.map(id => els[`pay-v2-${id}-text`].textContent);
  const clipboard = [], history = [];
  context.navigator = { clipboard: { writeText: async text => clipboard.push(text) } };
  context.JPWorkspaceCopyHistory = { record: (label, text) => history.push([label, text]) };
  for (const [i, id] of ids.entries()) {
    const button = els[`copy-pay-v2-${id}`];
    assert.equal(button.disabled, false);
    assert.equal(button.textContent, `Copy Stage ${i + 1}`);
    await button.onclick();
  }
  await els['copy-pay-v2-full'].onclick();
  assert.deepEqual(clipboard, [...displayed, displayed.join('\n\n')]);
  assert.equal(clipboard[4].split(displayed[2]).length - 1, 1);
  assert.deepEqual(history.map(([label]) => label), [
    'Pay Off V2 Stage 1 - Confirm Payment Account', 'Pay Off V2 Stage 2 - Payoff & Payment Authorization',
    'Pay Off V2 Stage 3 - Payment Processing', 'Pay Off V2 Stage 4 - Customer Care Contact', 'Pay Off V2 Full Script'
  ]);
  assert.deepEqual(history.map(([, text]) => text), clipboard);

  // Switching payment method to Debit Card updates Version 2 payment type
  els['pay-method'].value = 'Debit Card';
  api.updateResponses();
  assert.match(els['pay-v2-disclosure-text'].textContent, /via your Debit Card\./);

  els['pay-lastfour'].value = '';
  api.updateResponses();
  assert.equal(els['pay-v2-confirmation-text'].textContent, 'Alright, will you be using your debit card information on file to make the payment?');
  els['pay-script-v1-btn'].onclick();
  els['pay-phone'].value = '(800) 555-0100';
  els['pay-phone'].dispatch('input');
  assert.match(els['followup-prompt-text'].textContent, /800\) 555-0100\.$/);
  assert.equal(stored['jp-workspace.brand-phones.v2'], undefined);
  els['pay-script-v2-btn'].onclick();

  // 4-slot isolation: Chat 2 defaults to v1 while Chat 1 stays v2
  api.switchChatSlot(1);
  assert.equal(els['pay-v1-stages'].hidden, false);
  assert.equal(els['pay-v2-stage-card'].hidden, true);

  assert.equal(els['pay-phone'].value, '(844) 446-4686');
  assert.equal(els['pp-phone'].value, '(844) 456-4686');
  assert.equal(els['copy-pay-v2-full'].disabled, true);
  els['pay-brand'].value = 'Birch Lending';
  els['pay-brand'].dispatch('change');
  assert.equal(els['pay-phone'].value, '(833) 742-4724');
  els['pay-script-v2-btn'].onclick();
  assert.equal(els['pay-phone'].value, '(833) 742-4724');
  els['pay-name'].value = 'Test Customer';
  els['pay-amount'].value = '$25.00';
  els['pay-lastfour'].value = '0007';
  els['pay-method'].value = 'ACH';
  api.updateResponses();
  await els['copy-pay-v2-full'].onclick();
  assert.match(clipboard.at(-1), /checking account information on file ending 0007 to make the payment\?/);
  assert.match(clipboard.at(-1), /payment to Birch Lending/);
  assert.match(clipboard.at(-1), /\(833\) 742-4724\.$/);
  api.switchChatSlot(0);
  assert.equal(els['pay-phone'].value, '(800) 555-0100');
  els['pay-lastfour'].value = '0012';
  api.updateResponses();
  await els['copy-pay-v2-confirmation'].onclick();
  assert.equal(clipboard.at(-1), 'Alright, will you be using your debit card information on file ending 0012 to make the payment?');
  assert.equal(els['pay-v1-stages'].hidden, true);
  assert.equal(els['pay-v2-stage-card'].hidden, false);
});

test('Chat Desk Pending Payment + Pay in Full supports Version 1 / Version 2 toggle, 3-stage Version 2 wording, and 4-slot isolation', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'pp-script-version-toggle', 'pp-script-v1-btn', 'pp-script-v2-btn',
    'pp-v1-stages', 'pp-v2-stages',
    'pp-v2-stage1-text', 'pp-v2-stage2-text', 'pp-v2-stage3-text',
    'copy-pp-v2-stage1', 'copy-pp-v2-stage2', 'copy-pp-v2-stage3', 'copy-pp-v2-full'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(html, /id="pp-script-v1-btn"[^>]*>Version 1<\/button>/);
  assert.match(html, /id="pp-script-v2-btn"[^>]*>Version 2<\/button>/);

  const els = {};
  const makeNode = (id, value = '', tagName = 'DIV') => {
    const classes = new Set();
    els[id] = {
      id,
      tagName,
      value,
      textContent: '',
      hidden: false,
      disabled: false,
      attrs: {},
      children: [],
      className: '',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      addEventListener() { },
      add() { }
    };
    return els[id];
  };

  makeNode('pay-brand', 'Minto Money', 'SELECT');
  makeNode('pay-phone', '(844) 456-4686', 'INPUT');
  makeNode('pending-pif-view', '', 'DIV');
  makeNode('pp-script-v1-btn', '', 'BUTTON');
  makeNode('pp-script-v2-btn', '', 'BUTTON');
  makeNode('pp-v1-stages', '', 'DIV');
  makeNode('pp-v2-stages', '', 'DIV');
  makeNode('pp-salutation', '', 'SELECT');
  makeNode('pp-name', 'Jane Doe', 'INPUT');
  makeNode('pp-pif-amount', '$752.30', 'INPUT');
  makeNode('pp-pending-amount', '$50.00', 'INPUT');
  makeNode('pp-debit-date', '2026-11-23', 'INPUT');
  makeNode('pp-pay-type', 'bank account', 'SELECT');
  makeNode('pp-lastfour', '4242', 'INPUT');
  makeNode('pp-auth-date', '2026-11-20', 'INPUT');
  makeNode('pp-dba', 'Minto Money', 'INPUT');
  makeNode('pp-phone', '(844) 456-4686', 'INPUT');
  makeNode('pp-stage1-text', '', 'P');
  makeNode('pp-stage2-text', '', 'P');
  makeNode('pp-stage3-text', '', 'P');
  makeNode('pp-v2-stage1-text', '', 'P');
  makeNode('pp-v2-stage2-text', '', 'P');
  makeNode('pp-v2-stage3-text', '', 'P');
  makeNode('pp-full-output', '', 'TEXTAREA');
  makeNode('copy-pp-stage1', '', 'BUTTON');
  makeNode('copy-pp-stage2', '', 'BUTTON');
  makeNode('copy-pp-stage3', '', 'BUTTON');
  makeNode('copy-pp-v2-stage1', '', 'BUTTON');
  makeNode('copy-pp-v2-stage2', '', 'BUTTON');
  makeNode('copy-pp-v2-stage3', '', 'BUTTON');
  makeNode('copy-pp-v2-full', '', 'BUTTON');
  makeNode('copy-pp-full', '', 'BUTTON');

  const { api } = loadApp(els);
  api.setChatActiveScript('pending-pif');

  // Default is Version 1
  assert.equal(els['pp-v1-stages'].hidden, false);
  assert.equal(els['pp-v2-stages'].hidden, true);
  assert.equal(els['pp-script-v1-btn'].classList.contains('active'), true);

  // Switch to Version 2
  els['pp-script-v2-btn'].onclick();
  assert.equal(els['pp-v1-stages'].hidden, true);
  assert.equal(els['pp-v2-stages'].hidden, false);
  assert.equal(els['pp-script-v2-btn'].classList.contains('active'), true);

  assert.equal(
    els['pp-v2-stage1-text'].textContent,
    'Today I am scheduling your request to pay this loan in full. You Jane Doe have agreed to make a payment to Minto Money in the amount of $752.30 on 11/23/26 via your Bank Account. You are authorizing this transaction on 11/20/26. Please say (Yes) if you agree to this payment.'
  );
  assert.equal(
    els['pp-v2-stage2-text'].textContent,
    'Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification.'
  );
  assert.equal(
    els['pp-v2-stage3-text'].textContent,
    'If you have any additional questions, please contact our Customer Care Team at (844) 456-4686.'
  );
  assert.equal(els['copy-pp-v2-full'].disabled, false);
  assert.match(els['pp-full-output'].value, /^Today I am scheduling your request to pay this loan in full\.[\s\S]*Please say \(Yes\) if you agree to this payment\.\n\nPlease note that processing may take up to 3 business days\.[\s\S]*\n\nIf you have any additional questions, please contact our Customer Care Team at \(844\) 456-4686\.$/);

  // 4-slot isolation: Chat 2 defaults to v1 while Chat 1 stays v2
  api.switchChatSlot(1);
  assert.equal(els['pp-v1-stages'].hidden, false);
  assert.equal(els['pp-v2-stages'].hidden, true);

  api.switchChatSlot(0);
  assert.equal(els['pp-v1-stages'].hidden, true);
  assert.equal(els['pp-v2-stages'].hidden, false);
});

test('Phone Desk GHOST CALL note renders Y/N toggle, AGENT/CUSTOMER dropdown, and account info field', () => {
  const createdNodes = [];
  const els = {};
  const makeGhostNode = (id, value = '', tagName = 'DIV') => {
    const classes = new Set();
    els[id] = {
      id,
      tagName,
      value,
      textContent: '',
      hidden: false,
      disabled: false,
      children: [],
      className: '',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute() { },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      addEventListener() { },
      add() { }
    };
    return els[id];
  };

  makeGhostNode('notes-dynamic-form', '', 'DIV');
  makeGhostNode('notes-pif-form', '', 'DIV');
  makeGhostNode('notes-browse-view', '', 'DIV');
  makeGhostNode('notes-input-pane', '', 'DIV');
  makeGhostNode('notes-output-pane', '', 'DIV');
  makeGhostNode('note-output', '', 'TEXTAREA');
  makeGhostNode('copy-note', '', 'BUTTON');
  makeGhostNode('note-ready-status', '', 'SPAN');
  makeGhostNode('note-output-subject', '', 'SPAN');
  makeGhostNode('note-line-count', '', 'SPAN');
  makeGhostNode('note-field-count', '', 'SPAN');
  makeGhostNode('note-blocker-banner', '', 'DIV');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeGhostNode('', '', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  h.api.selectEpicNote('note-ghost-call');
  const ghostNote = h.api.availableEpicNotes.find(n => n.id === 'note-ghost-call');
  assert.ok(ghostNote);
  assert.equal(ghostNote.title, 'GHOST CALL');
  assert.equal(ghostNote.category, 'Others');
  const disconnectSelect = createdNodes.find(n => n.tagName === 'SELECT');
  assert.ok(disconnectSelect);
  assert.deepEqual(disconnectSelect.children.map(o => o.value), ['', 'AGENT', 'CUSTOMER']);

  const ynGroup = createdNodes.find(n => n.className === 'dynamic-yn-group');
  assert.ok(ynGroup);
  ynGroup.children[0].onclick();
  disconnectSelect.value = 'AGENT';
  h.api.setTemplateValue('note-ghost-call', '(AGENT OR CUSTOMER)', 'AGENT');
  h.api.setTemplateValue('note-ghost-call', '(Insert information related to the call)', 'Verified loan balance');
  h.context.updateNotes();

  assert.equal(
    els['note-output'].value,
    'GHOST CALL\nCall connected successfully; however, no response was received from the customer after multiple attempts to establish communication.\nGhost Call Script was provided: Y\nCall was disconnected by: AGENT\nAccount information discussed: Verified loan balance'
  );
});

test('Five9 Worksheet Steps 6 to 9 render Online Banking, Verify Employment, Internet Access, DecisionLogic and navigate cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'ws-step-tab-6', 'ws-step-tab-7', 'ws-step-tab-8', 'ws-step-tab-9',
    'ws-step-6-panel', 'ws-step-7-panel', 'ws-step-8-panel', 'ws-step-9-panel',
    'ws-step6-action-yes-continue', 'ws-step7-action-matches-epic',
    'ws-step8-action-yes-dl', 'ws-step9-action-confirmed'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    els[id] = {
      id,
      tagName,
      value: '',
      textContent: '',
      innerHTML: '',
      checked: false,
      hidden: false,
      disabled: false,
      attrs: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      addEventListener() { }
    };
    return els[id];
  };

  makeNode('ws-step-counter', 'P');
  makeNode('ws-step-title', 'H2');
  makeNode('ws-status', 'P');
  makeNode('ws-back', 'BUTTON');
  makeNode('ws-next', 'BUTTON');
  for (let i = 1; i <= 9; i++) {
    makeNode(`ws-step-${i}-panel`, 'DIV');
    makeNode(`ws-step-tab-${i}`, 'BUTTON');
  }
  makeNode('ws-step5-action-dd-yes', 'INPUT');
  makeNode('ws-step6-action-yes-continue', 'INPUT');
  makeNode('ws-step7-action-matches-epic', 'INPUT');
  makeNode('ws-step8-action-yes-dl', 'INPUT');
  makeNode('ws-step9-action-confirmed', 'INPUT');

  const { api } = loadApp(els);
  assert.equal(api.FIVE9_WORKSHEET_STEPS.length, 15);

  api.setWorksheetStep(5);
  els['ws-step5-action-dd-yes'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 6);
  assert.equal(els['ws-step-counter'].textContent, '(6/108)');
  assert.equal(els['ws-step-title'].textContent, 'Online Banking');

  els['ws-step6-action-yes-continue'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 7);
  assert.equal(els['ws-step-counter'].textContent, '(7/108)');
  assert.equal(els['ws-step-title'].textContent, 'Verify Employment');

  els['ws-step7-action-matches-epic'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 8);
  assert.equal(els['ws-step-counter'].textContent, '(8/108)');
  assert.equal(els['ws-step-title'].textContent, 'Internet Access');

  els['ws-step8-action-yes-dl'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 9);
  assert.equal(els['ws-step-counter'].textContent, '(9/108)');
  assert.equal(els['ws-step-title'].textContent, 'DecisionLogic');
  assert.equal(els['ws-step-9-panel'].hidden, false);

  api.stepBackWorksheet();
  assert.equal(api.getWorksheetStep(), 8);
});

test('Five9 Worksheet Steps 10-12 and 16-18 render Banking Wrap-Up through Closing and navigate cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'ws-step-tab-10', 'ws-step-tab-11', 'ws-step-tab-12', 'ws-step-tab-16', 'ws-step-tab-17', 'ws-step-tab-18',
    'ws-step-10-panel', 'ws-step-11-panel', 'ws-step-12-panel', 'ws-step-16-panel', 'ws-step-17-panel', 'ws-step-18-panel',
    'ws-step10-action-approved', 'ws-step11-action-approve-loan', 'ws-step12-action-no-questions',
    'ws-step16-action-signed', 'ws-step17-action-ach-opted-in', 'ws-step18-action-customer-faqs'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const els = {};
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    els[id] = {
      id,
      tagName,
      value: '',
      textContent: '',
      innerHTML: '',
      checked: false,
      hidden: false,
      disabled: false,
      attrs: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      addEventListener() { }
    };
    return els[id];
  };

  makeNode('ws-step-counter', 'P');
  makeNode('ws-step-title', 'H2');
  makeNode('ws-status', 'P');
  makeNode('ws-back', 'BUTTON');
  makeNode('ws-next', 'BUTTON');
  for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 17, 18]) {
    makeNode(`ws-step-${s}-panel`, 'DIV');
    makeNode(`ws-step-tab-${s}`, 'BUTTON');
  }
  makeNode('ws-step9-action-confirmed', 'INPUT');
  makeNode('ws-step10-action-approved', 'INPUT');
  makeNode('ws-step11-action-approve-loan', 'INPUT');
  makeNode('ws-step12-action-no-questions', 'INPUT');
  makeNode('ws-step16-action-signed', 'INPUT');
  makeNode('ws-step17-action-ach-opted-in', 'INPUT');

  const { api } = loadApp(els);
  assert.equal(api.FIVE9_WORKSHEET_STEPS.length, 15);

  api.setWorksheetStep(9);
  els['ws-step9-action-confirmed'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 10);
  assert.equal(els['ws-step-counter'].textContent, '(10/108)');
  assert.equal(els['ws-step-title'].textContent, 'Banking Wrap-Up');

  els['ws-step10-action-approved'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 11);
  assert.equal(els['ws-step-counter'].textContent, '(11/108)');
  assert.equal(els['ws-step-title'].textContent, 'Approval');

  els['ws-step11-action-approve-loan'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 12);
  assert.equal(els['ws-step-counter'].textContent, '(12/108)');
  assert.equal(els['ws-step-title'].textContent, 'Terms & Conditions - Loan Origination / New Terms');

  els['ws-step12-action-no-questions'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 16);
  assert.equal(els['ws-step-counter'].textContent, '(16/108)');
  assert.equal(els['ws-step-title'].textContent, 'Esignature');

  api.stepBackWorksheet();
  assert.equal(api.getWorksheetStep(), 12);
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 16);

  els['ws-step16-action-signed'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 17);
  assert.equal(els['ws-step-counter'].textContent, '(17/108)');
  assert.equal(els['ws-step-title'].textContent, 'Verify Signature');

  els['ws-step17-action-ach-opted-in'].checked = true;
  els['ws-next'].onclick();
  assert.equal(api.getWorksheetStep(), 18);
  assert.equal(els['ws-step-counter'].textContent, '(18/108)');
  assert.equal(els['ws-step-title'].textContent, 'Closing');
  assert.equal(els['ws-step-18-panel'].hidden, false);
});

test('Five9 Worksheet updates campaign banner and removes Quick Notation Mini Pad cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.equal((html.match(/id="ws-campaign-label"/g) || []).length, 1, 'ws-campaign-label must exist once');
  for (const removedId of [
    'ws-notation-dock', 'ws-mini-quick-chips',
    'ws-mini-note-search', 'ws-mini-search-results', 'ws-mini-note-select', 'ws-mini-note-fields',
    'ws-mini-note-output', 'ws-mini-note-copy', 'ws-mini-note-clear', 'ws-mini-open-full',
    'ws-mini-pin-btn', 'ws-mini-pin-label', 'ws-mini-personal-chips'
  ]) {
    assert.equal(html.includes(`id="${removedId}"`), false, `${removedId} must be removed`);
  }

  const els = {
    'ws-brand': { id: 'ws-brand', value: 'Minto Money', addEventListener() {} },
    'ws-campaign-label': { id: 'ws-campaign-label', textContent: '' },
  };
  const h = loadApp(els);
  assert.equal(typeof h.api.selectWsMiniNote, 'undefined', 'selectWsMiniNote must be removed');
  h.api.setWorksheetMode('outbound');
  assert.equal(els['ws-campaign-label'].textContent, 'Worksheet : Minto Money (Outbound)');
});

test('Phone Desk EPIC Notes output revamp supports Formatted/Plain toggle, clickable Pending rows, blocker cap +N more, and KB link visibility', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'note-progress-pill', 'note-preview-formatted-btn', 'note-preview-plain-btn',
    'note-structured-preview', 'note-plain-wrap'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }

  const createdNodes = [];
  const els = {};
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    const listeners = {};
    const node = {
      id,
      tagName,
      value: '',
      href: '',
      textContent: '',
      hidden: false,
      disabled: false,
      attrs: {},
      children: [],
      className: '',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      style: { setProperty() { }, getPropertyValue() { return ''; } },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      focus() { },
      addEventListener(type, fn) {
        if (!listeners[type]) listeners[type] = [];
        listeners[type].push(fn);
      },
      click() {
        (listeners.click || []).forEach(fn => fn({ target: node }));
      },
      add() { }
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('notes-dynamic-form', 'DIV');
  makeNode('notes-pif-form', 'DIV');
  makeNode('notes-browse-view', 'DIV');
  makeNode('notes-input-pane', 'DIV');
  makeNode('notes-output-pane', 'DIV');
  makeNode('note-output', 'TEXTAREA');
  makeNode('copy-note', 'BUTTON');
  makeNode('note-ready-status', 'SPAN');
  makeNode('note-output-subject', 'CODE');
  makeNode('note-line-count', 'SPAN');
  makeNode('note-progress-pill', 'SPAN');
  makeNode('note-preview-formatted-btn', 'BUTTON');
  makeNode('note-preview-plain-btn', 'BUTTON');
  makeNode('note-structured-preview', 'DIV');
  makeNode('note-plain-wrap', 'DIV');
  makeNode('note-blocker-banner', 'DIV');
  makeNode('note-kb-row', 'DIV');
  makeNode('note-kb-link', 'A');
  makeNode('note-kb-na', 'SPAN');

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  // 1. Formatted vs Plain Text toggle
  h.api.setNotePreviewMode('plain');
  assert.equal(els['note-structured-preview'].hidden, true);
  assert.equal(els['note-plain-wrap'].hidden, false);
  assert.equal(els['note-preview-plain-btn'].attrs['aria-pressed'], 'true');

  h.api.setNotePreviewMode('formatted');
  assert.equal(els['note-structured-preview'].hidden, false);
  assert.equal(els['note-plain-wrap'].hidden, true);
  assert.equal(els['note-preview-formatted-btn'].attrs['aria-pressed'], 'true');

  // 2. Empty KB link is hidden on GHOST CALL, real KB link shows on ACH REINSTATEMENT
  h.api.selectEpicNote('note-ghost-call');
  assert.equal(els['note-kb-row'].hidden, true);

  h.api.selectEpicNote('note-ach-reinstatement');
  assert.equal(els['note-kb-row'].hidden, false);
  assert.match(els['note-kb-link'].href, /operations\.helpdocsonline\.com\/ach-reinstatement-procedure-2/);

  // 3. Blocker banner caps at 3 chips + "+N more" when > 3 fields missing, and expands on click
  h.api.renderBlockerBanner(els['note-blocker-banner'], [
    { label: 'Field A' },
    { label: 'Field B' },
    { label: 'Field C' },
    { label: 'Field D' },
    { label: 'Field E' }
  ]);
  assert.equal(els['note-blocker-banner'].hidden, false);
  const chipContainer = els['note-blocker-banner'].children[1];
  assert.equal(chipContainer.children.length, 4);
  assert.equal(chipContainer.children[3].textContent, '+2 more');
  chipContainer.children[3].click();
  assert.equal(els['note-blocker-banner'].children[1].children.length, 5);

  // 4. Structured preview renders Pending rows on incomplete GHOST CALL and completes when filled
  createdNodes.length = 0;
  h.api.selectEpicNote('note-ghost-call');
  assert.equal(els['copy-note'].disabled, true);
  assert.equal(els['note-output'].value, '');
  assert.equal(els['note-progress-pill'].textContent, '0 / 3 complete');
  assert.equal(els['note-progress-pill'].classList.contains('is-complete'), false);
  const pendingBtns = createdNodes.filter(n => n.className === 'note-preview-pending-btn');
  assert.equal(pendingBtns.length, 3);

  h.api.setTemplateValue('note-ghost-call', '(Y/N)', 'Y');
  h.api.setTemplateValue('note-ghost-call', '(AGENT OR CUSTOMER)', 'CUSTOMER');
  h.api.setTemplateValue('note-ghost-call', '(Insert information related to the call)', 'Callback requested');
  h.context.updateNotes();
  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['note-progress-pill'].textContent, '3 / 3 complete');
  assert.equal(els['note-progress-pill'].classList.contains('is-complete'), true);
});

test('Chat Desk UX revamp supports Script/Note/Both tabs, 4-slot isolation, smart drawers, stage tracking, workflow strip, and structured notation preview', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  // Static HTML structure checks across refactored Chat Desk views
  for (const id of [
    'chat-workflow-strip', 'chat-wf-step-1', 'chat-wf-step-2', 'chat-wf-step-3',
    'pay-diff-drawer', 'pay-diff-drawer-pill', 'pay-wrapup-drawer', 'pay-wrapup-summary-pill',
    'pp-diff-drawer', 'pp-diff-drawer-pill', 'pp-wrapup-drawer', 'pp-wrapup-summary-pill',
    'quote-structured-preview', 'payoff-structured-preview', 'lt-structured-preview',
    'lo-structured-preview', 'rescind-structured-preview', 'tu-structured-preview',
    'fu-structured-preview', 'sp-structured-preview', 'pp-pif-structured-preview'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  for (const dualView of [
    'quote-view', 'pay-view', 'pending-pif-view',
    'loan-transfer-view', 'loan-origination-view',
    'rescind-view', 'top-up-view', 'skip-payment-view'
  ]) {
    assert.match(html, new RegExp(`data-chat-pane="${dualView}"[^>]*data-output-tab="script"`), `${dualView} defaults to script tab`);
  }
  assert.match(html, /data-chat-pane="follow-up-view"[^>]*data-output-tab="note"/, 'follow-up-view defaults to note view');
  assert.match(html, /class="format-speaker-pickers"/, 'Five9 Chat Formatter groups speaker pickers cleanly');
  assert.match(style, /\[data-output-tab="script"\]\s+\.chat-note-panel\s*\{\s*display:\s*none;/s);
  assert.match(style, /\[data-output-tab="note"\]\s+\.chat-script-panel\s*\{\s*display:\s*none;/s);

  const createdNodes = [];
  const els = {};
  const listeners = {};
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id,
      tagName,
      value: '',
      hidden: false,
      disabled: false,
      open: false,
      textContent: '',
      innerHTML: '',
      className: '',
      dataset: {},
      children: [],
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      scrollTo() { },
      focus() { },
      addEventListener(type, fn) {
        if (!listeners[type]) listeners[type] = [];
        listeners[type].push(fn);
      },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  makeNode('chat-session-tabs', 'DIV');
  makeNode('chat-workflow-strip', 'DIV');
  makeNode('chat-wf-step-1', 'BUTTON');
  makeNode('chat-wf-step-2', 'BUTTON');
  makeNode('chat-wf-step-3', 'BUTTON');
  makeNode('chat-wf-step-1-meta', 'SPAN');
  makeNode('chat-wf-step-2-meta', 'SPAN');
  makeNode('chat-wf-step-3-meta', 'SPAN');

  makeNode('pay-view', 'DIV');
  makeNode('quote-view', 'DIV', { hidden: true });
  makeNode('follow-up-view', 'DIV', { hidden: true });
  makeNode('quote-tab', 'BUTTON');
  makeNode('pay-tab', 'BUTTON');
  els['pay-tab'].classList.add('active');
  makeNode('pay-brand', 'SELECT', { value: 'Minto Money' });
  makeNode('pay-name', 'INPUT', { value: '' });
  makeNode('pay-amount', 'INPUT', { value: '$' });
  makeNode('pay-epicamount', 'INPUT', { value: '$' });
  makeNode('pay-authdate', 'INPUT', { value: '2026-11-20' });
  makeNode('pay-date', 'INPUT', { value: '2026-11-20' });
  makeNode('pay-lastfour', 'INPUT', { value: '' });
  makeNode('pay-phone', 'INPUT', { value: '(844) 456-4686' });
  makeNode('pay-method', 'SELECT', { value: 'ACH' });
  makeNode('pay-dc-dispute', 'SELECT', { value: 'NA' });
  makeNode('pay-ach-policy', 'SELECT', { value: 'NA' });
  makeNode('pay-disclosure', 'SELECT', { value: 'Y' });
  makeNode('pay-pending', 'SELECT', { value: 'NA' });
  makeNode('pay-authemail', 'SELECT', { value: 'Y' });
  makeNode('pay-originterest', 'INPUT', { value: '$' });
  makeNode('pay-debit-checks-wrap', 'DIV', { hidden: false });
  makeNode('pay-diff-drawer', 'DETAILS', { open: false });
  makeNode('pay-diff-drawer-pill', 'SPAN');
  makeNode('pay-wrapup-drawer', 'DETAILS', { open: false });
  makeNode('pay-wrapup-summary-pill', 'SPAN');
  makeNode('payoff-notation-output', 'TEXTAREA');
  makeNode('payoff-structured-preview', 'DIV');
  makeNode('copy-payoff-notation', 'BUTTON');
  makeNode('payoff-notation-blocker-banner', 'DIV');
  makeNode('payoff-notation-status', 'DIV');
  makeNode('response-clear', 'BUTTON');

  makeNode('pp-method', 'SELECT', { value: '' });
  makeNode('pp-dc-dispute', 'SELECT', { value: 'NA' });
  makeNode('pp-ach-policy', 'SELECT', { value: 'NA' });
  makeNode('pp-disclosure', 'SELECT', { value: 'Y' });
  makeNode('pp-pending-notify', 'SELECT', { value: 'Y' });
  makeNode('pp-authemail', 'SELECT', { value: 'Y' });
  makeNode('pp-diff-drawer', 'DETAILS', { open: false });
  makeNode('pp-diff-drawer-pill', 'SPAN');
  makeNode('pp-wrapup-drawer', 'DETAILS', { open: false });
  makeNode('pp-wrapup-summary-pill', 'SPAN');

  const payPaneNode = makeNode('', 'DIV', { dataset: { chatPane: 'pay-view', outputTab: 'script' } });
  const scriptTabBtn = makeNode('', 'BUTTON', { dataset: { paneTarget: 'pay-view', tabMode: 'script' }, attrs: {} });
  scriptTabBtn.classList.add('active');
  const noteTabBtn = makeNode('', 'BUTTON', { dataset: { paneTarget: 'pay-view', tabMode: 'note' }, attrs: {} });
  const bothTabBtn = makeNode('', 'BUTTON', { dataset: { paneTarget: 'pay-view', tabMode: 'both' }, attrs: {} });
  const plainWrap = makeNode('', 'DIV', { hidden: true });
  const formattedBtn = makeNode('', 'BUTTON', { dataset: { notationMode: 'formatted' } });
  formattedBtn.classList.add('active');
  const plainBtn = makeNode('', 'BUTTON', { dataset: { notationMode: 'plain' } });
  const stageBadge = makeNode('', 'SPAN', { hidden: true });
  const stageGroup = makeNode('', 'DIV', { hidden: false });
  const stageCard = makeNode('', 'DIV', {
    dataset: { stageKey: 'copy-pay-v1-stage1' },
    parentElement: stageGroup,
    querySelector: sel => (sel === '.stage-copied-badge' ? stageBadge : null)
  });

  const selectorMap = {
    '[data-chat-pane="pay-view"]': [payPaneNode],
    '.chat-output-tab[data-pane-target="pay-view"]': [scriptTabBtn, noteTabBtn, bothTabBtn],
    '.chat-structured-preview': [els['payoff-structured-preview']],
    '.chat-notation-plain-wrap': [plainWrap],
    '.chat-notation-mode-toggle .note-mode-btn': [formattedBtn, plainBtn],
    '.stage-card[data-stage-key]': [stageCard]
  };

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.querySelectorAll = sel => selectorMap[sel] || [];
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  // 1. Default output tab is 'script', switches across 'note' / 'both' / 'script', and isolates across 4 chat slots
  assert.equal(h.api.getChatOutputTab('pay-view'), 'script');
  assert.equal(h.api.getChatOutputTab('follow-up-view'), 'note');

  h.api.setChatOutputTab('pay-view', 'note');
  assert.equal(h.api.getChatOutputTab('pay-view'), 'note');
  assert.equal(payPaneNode.dataset.outputTab, 'note');
  assert.equal(noteTabBtn.classList.contains('active'), true);

  h.api.markChatStageCopied('copy-pay-v1-stage1');
  h.api.switchChatSlot(1);
  assert.equal(h.api.getChatOutputTab('pay-view'), 'script');
  assert.equal(payPaneNode.dataset.outputTab, 'script');

  h.api.switchChatSlot(0);
  assert.equal(h.api.getChatOutputTab('pay-view'), 'note');
  assert.equal(stageCard.classList.contains('is-stage-copied'), true);
  assert.equal(stageBadge.hidden, false);

  // 2. Smart drawers auto-open on Debit Card and non-zero Processing Amount Difference, and reset cleanly
  assert.equal(els['pay-wrapup-drawer'].open, false);
  els['pay-method'].value = 'Debit Card';
  h.context.updatePayoffNotation();
  assert.equal(els['pay-wrapup-drawer'].open, true);
  assert.equal(els['pay-debit-checks-wrap'].hidden, false);
  assert.match(els['pay-wrapup-summary-pill'].textContent, /Debit checks/);

  els['pay-amount'].value = '$500.00';
  els['pay-epicamount'].value = '$515.00';
  h.context.updatePayoffNotation();
  assert.equal(els['pay-diff-drawer'].open, true);
  assert.equal(els['pay-diff-drawer-pill'].textContent, 'Diff: +$15.00');
  assert.equal(els['chat-wf-step-3-meta'].textContent, 'Ready to copy');

  // Follow Up view hides Step 2 in the workflow strip
  h.api.setChatActiveScript('follow-up');
  assert.equal(els['chat-wf-step-2'].hidden, true);
  h.api.setChatActiveScript('payoff-pif');
  assert.equal(els['chat-wf-step-2'].hidden, false);

  // 3. Formatted/Plain notation toggle & structured preview Pending/Completed states
  createdNodes.length = 0;
  els['pay-amount'].value = '$';
  h.context.updatePayoffNotation();
  assert.ok(createdNodes.some(n => n.className === 'note-preview-pending-btn'));

  els['pay-amount'].value = '$500.00';
  h.context.updatePayoffNotation();
  assert.ok(createdNodes.some(n => n.className === 'note-preview-row'));

  h.api.setChatNotationPreviewMode('plain');
  assert.equal(els['payoff-structured-preview'].hidden, true);
  assert.equal(plainWrap.hidden, false);
  assert.equal(plainBtn.classList.contains('active'), true);

  h.api.setChatNotationPreviewMode('formatted');
  assert.equal(els['payoff-structured-preview'].hidden, false);
  assert.equal(plainWrap.hidden, true);

  // Clear Details resets drawers, stage copied status, and tab back to clean slot
  els['response-clear'].onclick();
  assert.equal(els['pay-diff-drawer'].open, false);
  assert.equal(els['pay-wrapup-drawer'].open, false);
  assert.equal(els['pay-diff-drawer-pill'].textContent, '$0.00 (Match)');
  assert.equal(h.api.getChatOutputTab('pay-view'), 'script');
});

test('Compact density preference defaults to Comfortable, toggles Compact mode, persists in localStorage, and syncs across storage events', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  for (const id of ['density-toggle', 'density-comfortable-btn', 'density-compact-btn']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(css, /:root\[data-density="compact"\]\s+\.form-group input/);

  const makeToggleBtn = () => {
    const classes = new Set();
    const attrs = {};
    const handlers = {};
    return {
      attrs,
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      addEventListener(type, fn) { handlers[type] = fn; },
      click() { handlers.click?.(); }
    };
  };

  const comfortBtn = makeToggleBtn();
  const compactBtn = makeToggleBtn();
  const h = loadApp({
    'density-comfortable-btn': comfortBtn,
    'density-compact-btn': compactBtn
  });

  assert.deepEqual([...h.api.WORKSPACE_DENSITIES], ['comfortable', 'compact']);
  assert.equal(h.root.dataset.density, 'comfortable');
  assert.equal(h.api.getWorkspaceDensity(), 'comfortable');
  assert.equal(comfortBtn.classList.contains('active'), true);
  assert.equal(comfortBtn.attrs['aria-pressed'], 'true');
  assert.equal(compactBtn.classList.contains('active'), false);

  compactBtn.click();
  assert.equal(h.root.dataset.density, 'compact');
  assert.equal(h.api.getWorkspaceDensity(), 'compact');
  assert.equal(h.stored['jp-workspace.density.v1'], 'compact');
  assert.equal(compactBtn.classList.contains('active'), true);
  assert.equal(compactBtn.attrs['aria-pressed'], 'true');
  assert.equal(comfortBtn.attrs['aria-pressed'], 'false');

  assert.equal(h.api.setWorkspaceDensity('unknown'), 'comfortable');
  assert.equal(h.root.dataset.density, 'comfortable');
  assert.equal(h.stored['jp-workspace.density.v1'], 'comfortable');

  const restored = loadApp(
    { 'density-comfortable-btn': makeToggleBtn(), 'density-compact-btn': makeToggleBtn() },
    { 'jp-workspace.density.v1': 'compact' }
  );
  assert.equal(restored.root.dataset.density, 'compact');
  assert.equal(restored.api.getWorkspaceDensity(), 'compact');

  restored.events.storage({ key: 'jp-workspace.density.v1', newValue: 'comfortable' });
  assert.equal(restored.root.dataset.density, 'comfortable');
});

test('Hybrid Pinned Favorites, Recent, and Team Most Used EPIC Notes persist local pins/recent and rank Redis team counts safely', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const usageMjs = fs.readFileSync(path.resolve(__dirname, '../api/usage.mjs'), 'utf8');

  for (const id of [
    'note-pin-active-btn', 'note-pin-active-label',
    'notes-smart-bar', 'notes-pinned-row', 'notes-pinned-list',
    'notes-recent-row', 'notes-recent-list',
    'notes-trending-row', 'notes-trending-label', 'notes-trending-list'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  assert.match(style, /\.notes-smart-pill\.is-pinned/);
  assert.match(style, /\.notes-card-pin-btn\.is-pinned/);
  assert.match(usageMjs, /const NOTE_ID\s*=\s*\/\^note-\[a-z0-9-\]\{2,64\}\$\//);
  assert.match(usageMjs, /if\s*\(action==='note-use'/);
  assert.match(usageMjs, /note-counts/);
  assert.match(usageMjs, /noteCounts=noteCounts/);
  assert.match(usageMjs, /Array\.isArray\(stats\.noteCounts\)/);

  const els = {};
  const makeNode = (id, tagName = 'DIV', extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '',
      className: '', dataset: {}, children: [], attrs,
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      addEventListener() { },
      scrollTo() { },
      add() { },
      ...extra
    };
    if (id) els[id] = node;
    return node;
  };

  for (const id of [
    'notes-browse-view', 'notes-input-pane', 'notes-output-pane', 'btn-notes-back-browse',
    'note-pin-active-btn', 'note-pin-active-label', 'note-copy-title-top', 'note-reset',
    'notes-pinned-row', 'notes-pinned-list', 'notes-recent-row', 'notes-recent-list',
    'notes-trending-row', 'notes-trending-label', 'notes-trending-list', 'notes-browse-grid',
    'notes-browse-empty', 'notes-browse-count', 'notes-template-select', 'notes-dynamic-form',
    'notes-pif-form', 'note-output', 'copy-note', 'note-blocker-banner'
  ]) {
    makeNode(id, 'DIV');
  }

  const h = loadApp(els);
  h.context.document.createElement = tag => makeNode('', tag.toUpperCase());

  // 1. Pinned favorites reject invalid IDs, toggle valid note IDs, and persist non-PII prefs
  assert.equal(h.api.togglePinEpicNote('note-does-not-exist'), false);
  assert.equal(h.api.togglePinEpicNote('note-ghost-call'), true);
  assert.deepEqual([...h.api.getPinnedNoteIds()], ['note-ghost-call']);
  assert.equal(h.api.isNotePinned('note-ghost-call'), true);

  const savedPrefs = JSON.parse(h.stored['jp-workspace.notes-prefs.v1']);
  assert.deepEqual(savedPrefs.pinned, ['note-ghost-call']);

  h.api.selectEpicNote('note-ghost-call');
  assert.equal(els['note-pin-active-btn'].hidden, false);
  assert.equal(els['note-pin-active-btn'].classList.contains('is-pinned'), true);
  assert.equal(els['note-pin-active-label'].textContent, 'Pinned');

  h.api.togglePinEpicNote('note-ach-reinstatement');

  // 2. Recent tracking & local copy counts
  h.api.recordEpicNoteUsage('note-reschedule-payment', { copied: true });
  h.api.recordEpicNoteUsage('note-reschedule-payment', { copied: true });
  assert.equal(els['notes-recent-row'].hidden, false);
  assert.ok(els['notes-recent-list'].children.some(c => c.dataset.noteKey === 'note-reschedule-payment'));

  // 3. Redis team counts sanitize bad keys, fall back gracefully on [], and rank Team Most Used
  h.api.applyTeamNoteCounts([]);
  assert.equal(els['notes-trending-label'].textContent, 'Popular Starter:');

  const cleanedCounts = h.api.applyTeamNoteCounts({
    'note-ach-reinstatement': 18,
    'note-reschedule-payment': 7,
    'bad-key': 99,
    'note-not-real': 42
  });
  assert.deepEqual({ ...cleanedCounts }, { 'note-ach-reinstatement': 18, 'note-reschedule-payment': 7 });
  assert.equal(els['notes-trending-label'].textContent, 'Team Most Used:');
  const ranked = h.api.getTopPopularNoteIds(6);
  assert.equal(ranked[0], 'note-ach-reinstatement');
  assert.equal(ranked[1], 'note-reschedule-payment');

  // 4. Persisted pinned state restores on fresh reload from localStorage
  const reloaded = loadApp({}, { 'jp-workspace.notes-prefs.v1': h.stored['jp-workspace.notes-prefs.v1'] });
  assert.deepEqual([...reloaded.api.getPinnedNoteIds()], ['note-ach-reinstatement', 'note-ghost-call']);
});

test('Homepage Creator Showcase optimizes image assets, syncs dual Day/Night scene with theme, formats Cebu clock, and validates Contact Modal', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const creatorDir = path.resolve(__dirname, '../assets/creator');

  // 1. Verify creator image assets exist and overlook JPEGs are optimized under 500 KB
  for (const fname of ['cebu-night.jpg', 'cebu-day.jpg', 'jp-portrait.png']) {
    const fpath = path.join(creatorDir, fname);
    assert.ok(fs.existsSync(fpath), `${fname} must exist in assets/creator/`);
    if (fname.endsWith('.jpg')) {
      const size = fs.statSync(fpath).size;
      assert.ok(size > 1024 && size < 500 * 1024, `${fname} must be optimized under 500 KB (got ${size} bytes)`);
    }
  }

  // 2. Verify dedicated About Me page separation, highlighted topbar nav, and unique IDs
  for (const id of [
    'desk-about-btn', 'aboutview', 'home-about-link', 'about-back-home-btn',
    'about-open-phone-btn', 'about-open-chat-btn',
    'creator-showcase', 'creator-bg-night', 'creator-bg-day', 'creator-portrait-img',
    'creator-cebu-time', 'creator-theme-switch', 'creator-day-btn', 'creator-night-btn',
    'creator-contact-btn', 'creator-contact-modal', 'story-details'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once`);
  }
  const homeSectionSlice = html.slice(html.indexOf('<section id="homeview"'), html.indexOf('<section id="aboutview"'));
  const aboutSectionSlice = html.slice(html.indexOf('<section id="aboutview"'), html.indexOf('<section id="formatview"'));
  assert.doesNotMatch(homeSectionSlice, /id="creator-showcase"/);
  assert.match(aboutSectionSlice, /id="creator-showcase"/);
  assert.match(html, /<button id="desk-about-btn" class="desk-btn desk-btn-highlight"[^>]*>[\s\S]*About JP/);
  assert.match(style, /\.desk-btn-highlight\s*\{/);
  assert.match(style, /@property --about-glow-angle\b/);
  assert.match(style, /@keyframes about-beam-spin\b/);
  assert.match(style, /\.creator-portrait-img\s*\{[^}]*top:\s*-27\.3%;[^}]*height:\s*161\.6%;/s);
  assert.match(style, /\.creator-sky-orb\s*\{/);

  const els = {};
  let focusTarget = '';
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, hidden: id === 'creator-contact-modal' || id === 'aboutview', textContent: '', value: '', href: '',
      dataset: {}, attrs, style: {}, children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      focus() { focusTarget = id; },
      scrollIntoView() { node.scrolledIntoViewCount = (node.scrolledIntoViewCount || 0) + 1; },
      addEventListener() { }
    };
    els[id] = node;
    return node;
  };

  for (const id of [
    'homeview', 'aboutview', 'bankview', 'view-bank-directory', 'notesview', 'faqview', 'formatview',
    'payoffview', 'brandsview', 'payrollview', 'worksheetview', 'usage-panel',
    'subnav-phone', 'subnav-chat', 'chat-session-bar',
    'desk-home-btn', 'desk-phone-btn', 'desk-chat-btn', 'desk-bank-btn', 'desk-bank-dir-btn', 'desk-about-btn',
    'desk-mode-label', 'status-current-desk', 'status-current-tool', 'story-details', 'creator-read-story-link',
    'theme-toggle', 'theme-label', 'creator-showcase', 'creator-cebu-time',
    'creator-theme-switch', 'creator-day-btn', 'creator-night-btn',
    'creator-contact-btn', 'creator-contact-modal', 'creator-contact-close',
    'creator-contact-cancel', 'creator-contact-form', 'creator-contact-name',
    'creator-contact-name-error', 'creator-contact-email', 'creator-contact-email-error',
    'creator-contact-message', 'creator-contact-message-error',
    'creator-contact-success', 'creator-contact-thanks', 'creator-contact-mailto',
    'creator-contact-reset', 'creator-copy-email-btn'
  ]) {
    makeNode(id);
  }

  const h = loadApp(els);
  h.context.history = { pushState(_s, _t, hash) { h.context.location.hash = hash; } };

  // 3. Dedicated About JP routing & nav highlight sync
  h.api.routeTo('chat', 'about');
  assert.equal(els['homeview'].hidden, true);
  assert.equal(els['aboutview'].hidden, false);
  assert.equal(els['desk-about-btn'].classList.contains('active'), true);
  assert.equal(els['desk-about-btn'].getAttribute('aria-pressed'), 'true');
  assert.equal(els['desk-home-btn'].classList.contains('active'), false);
  assert.equal(els['desk-chat-btn'].classList.contains('active'), false);
  assert.equal(els['desk-phone-btn'].classList.contains('active'), false);
  assert.equal(els['subnav-phone'].hidden, true);
  assert.equal(els['subnav-chat'].hidden, true);
  assert.equal(els['chat-session-bar'].hidden, true);
  assert.equal(els['status-current-desk'].textContent, 'About JP');
  assert.equal(h.context.location.hash, '#about-jp');

  // Clicking "Read my story" scrolls to #story-details without redirecting to EPIC Notes
  let readStoryPrevented = false;
  els['creator-read-story-link'].onclick({ preventDefault() { readStoryPrevented = true; } });
  assert.equal(readStoryPrevented, true);
  assert.equal(els['story-details'].scrolledIntoViewCount, 1);
  assert.equal(els['aboutview'].hidden, false);
  assert.equal(els['notesview'].hidden, true);

  // Switching back to Overview restores #homeview and hides #aboutview
  h.api.routeTo('chat', 'home');
  assert.equal(els['homeview'].hidden, false);
  assert.equal(els['aboutview'].hidden, true);
  assert.equal(els['desk-about-btn'].classList.contains('active'), false);
  assert.equal(els['desk-about-btn'].getAttribute('aria-pressed'), 'false');

  // Deep-linking #about-jp, #about-me alias, #why-built, and #story-details open dedicated #aboutview via restoreRoute()
  h.context.location.hash = '#about-jp';
  h.api.restoreRoute();
  assert.equal(els['aboutview'].hidden, false);
  assert.equal(els['homeview'].hidden, true);

  h.context.location.hash = '#home';
  h.api.restoreRoute();
  assert.equal(els['homeview'].hidden, false);

  h.context.location.hash = '#about-me';
  h.api.restoreRoute();
  assert.equal(els['aboutview'].hidden, false);

  h.context.location.hash = '#home';
  h.api.restoreRoute();
  assert.equal(els['homeview'].hidden, false);

  h.context.location.hash = '#story-details';
  h.api.restoreRoute();
  assert.equal(els['aboutview'].hidden, false);
  assert.equal(els['notesview'].hidden, true);

  h.context.location.hash = '#why-built';
  h.api.restoreRoute();
  assert.equal(els['aboutview'].hidden, false);

  // 4. Dual Day/Night scene synchronization with workspace theme (Night Mode default)
  assert.equal(h.api.getWorkspaceTheme(), 'dark');
  assert.equal(els['creator-showcase'].dataset.scene, 'night');
  assert.equal(els['creator-theme-switch'].getAttribute('aria-checked'), 'true');
  assert.equal(els['creator-night-btn'].classList.contains('is-active'), true);

  h.api.setWorkspaceTheme('light');
  assert.equal(h.root.dataset.theme, 'light');
  assert.equal(h.stored['jp-workspace.theme.v1'], 'light');
  assert.equal(els['theme-toggle'].getAttribute('aria-pressed'), 'false');
  assert.equal(els['creator-showcase'].dataset.scene, 'day');
  assert.equal(els['creator-theme-switch'].getAttribute('aria-checked'), 'false');
  assert.equal(els['creator-day-btn'].classList.contains('is-active'), true);

  // Scenic switch click flips back to Dark/Night cleanly
  els['creator-theme-switch'].onclick();
  assert.equal(h.root.dataset.theme, 'dark');
  assert.equal(els['creator-showcase'].dataset.scene, 'night');
  assert.equal(els['creator-theme-switch'].getAttribute('aria-checked'), 'true');
  assert.equal(els['creator-night-btn'].classList.contains('is-active'), true);

  // 5. Cebu, PH 24-hour PHT clock formatting
  assert.equal(h.api.formatCebuClock(new Date('2026-11-21T16:30:00Z')), '00:30');
  assert.match(els['creator-cebu-time'].textContent, /^\d{2}:\d{2} PHT$/);

  // 6. Contact form validation and accessible modal open/close flow
  const bad = h.api.validateCreatorContactForm({ name: 'J', email: 'not-an-email', message: 'Hi' });
  assert.equal(bad.isValid, false);
  assert.ok(bad.errors.name && bad.errors.email && bad.errors.message);

  const good = h.api.validateCreatorContactForm({
    name: 'Agent Alex',
    email: 'alex@example.com',
    message: 'Great improvement on the dual-desk workflow!'
  });
  assert.equal(good.isValid, true);
  assert.deepEqual({ ...good.errors }, {});

  assert.equal(h.api.openCreatorContactModal(), true);
  assert.equal(els['creator-contact-modal'].hidden, false);
  assert.equal(focusTarget, 'creator-contact-name');

  assert.equal(h.api.closeCreatorContactModal(), true);
  assert.equal(els['creator-contact-modal'].hidden, true);
  assert.equal(focusTarget, 'creator-contact-btn');
});

test('Revamped 6-section interactive homepage renders all sections, enforces mock disclosures, runs interactive previews, and meets WCAG AA contrast', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const homeSlice = html.slice(html.indexOf('<section id="homeview"'), html.indexOf('<section id="aboutview"'));

  // 1. All 6 sections and required IDs exist once inside #homeview
  for (const id of [
    'home-hero-section', 'home-problem', 'workspace-destinations',
    'home-preview-section', 'home-philosophy', 'home-final-cta',
    'home-hero-explore-btn', 'home-hero-discover-btn', 'home-hero-cmd-btn',
    'home-problem-grid', 'home-problem-toggle-both', 'home-problem-toggle-fragmented', 'home-problem-toggle-unified',
    'home-card-chat', 'home-card-phone', 'home-card-bank',
    'home-sandbox', 'home-sandbox-tabs', 'home-sandbox-chat', 'home-sandbox-phone', 'home-sandbox-bank',
    'sandbox-bank-input', 'sandbox-bank-validate', 'sandbox-bank-output',
    'home-final-enter-btn', 'footer-nav-home', 'footer-nav-chat', 'footer-nav-phone', 'footer-nav-bank', 'footer-nav-about'
  ]) {
    assert.equal((homeSlice.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist once inside #homeview`);
  }

  // Unique SVG logo gradient IDs preserved (3 .brand-logo-svg + 2 .home-mark-svg)
  assert.equal((html.match(/class="home-mark-svg"/g) || []).length, 2, 'Hero and Final CTA must render unique home-mark-svg marks');
  for (const gradId of ['jp-logo-grad-hero', 'jp-logo-grad-finale']) {
    assert.equal((html.match(new RegExp(`id="${gradId}"`, 'g')) || []).length, 1, `${gradId} must be unique`);
  }

  // 2. Accuracy & FedACH Bank Lookup Showcase
  assert.match(homeSlice, /FEDERAL RESERVE FEDACH DIRECTORY/);
  assert.match(homeSlice, /Sticky Notes/);
  assert.match(homeSlice, /Knowledgebase/);
  assert.match(homeSlice, /Google Routing Lookup/);
  assert.doesNotMatch(homeSlice, /John Paul Lacaron.*team of/i, 'Must not fabricate user counts or personal bio inside Section 05');

  // 3. WCAG AA contrast check for default Coral Light & Dark homepage primary CTAs
  const lum = hex => {
    const ch = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255)
      .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return ch[0] * 0.2126 + ch[1] * 0.7152 + ch[2] * 0.0722;
  };
  const cr = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  assert.ok(cr('#c93a1c', '#ffffff') >= 4.5, 'Day Mode default Coral CTA must meet WCAG AA 4.5:1');
  assert.ok(cr('#bf3619', '#ffffff') >= 4.5, 'Night Mode default Coral CTA must meet WCAG AA 4.5:1');
  const showcaseStyle = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');
  assert.match(showcaseStyle, /prefers-reduced-motion:\s*reduce[\s\S]*\.sc-circuit-pulse/);
  assert.match(showcaseStyle, /prefers-reduced-motion:\s*reduce[\s\S]*\.pub-nav-link\.pub-nav-about-glow::before/);

  // 4. Interactive sandbox & section state logic
  const els = {};
  const selectorNodes = {};
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, hidden: id === 'home-sandbox-phone' || id === 'home-sandbox-bank',
      textContent: '', value: id === 'sandbox-bank-input' ? '121000358' : '',
      dataset: {}, attrs, style: {}, children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      scrollIntoView() { node.scrollCount = (node.scrollCount || 0) + 1; },
      addEventListener() { }
    };
    els[id] = node;
    return node;
  };

  for (const id of [
    'homeview', 'aboutview', 'bankview', 'view-bank-directory', 'notesview', 'faqview', 'formatview',
    'payoffview', 'brandsview', 'payrollview', 'worksheetview', 'usage-panel',
    'home-problem-grid', 'home-problem-toggle-both', 'home-problem-toggle-fragmented', 'home-problem-toggle-unified',
    'home-sandbox-chat', 'home-sandbox-phone', 'home-sandbox-bank',
    'sandbox-chat-ts', 'sandbox-chat-concern', 'sandbox-chat-term', 'sandbox-chat-raw', 'sandbox-chat-formatted', 'sandbox-chat-concern-box',
    'sandbox-phone-left-title', 'sandbox-phone-right-title', 'sandbox-phone-right-badge', 'sandbox-phone-employer', 'sandbox-phone-meta', 'sandbox-phone-input', 'sandbox-phone-output',
    'sandbox-bank-input', 'sandbox-bank-output'
  ]) {
    makeNode(id);
  }
  selectorNodes['#home-sandbox-tabs [data-sandbox-desk]'] = ['chat', 'phone', 'bank'].map(d => {
    const n = makeNode(`sb-tab-${d}`, 'BUTTON');
    n.dataset.sandboxDesk = d;
    return n;
  });

  const ctx = {
    document: {
      documentElement: { dataset: {}, style: {} },
      getElementById: id => els[id] || null,
      querySelectorAll: sel => selectorNodes[sel] || [],
      querySelector: () => null,
      createElement: tag => makeNode(`dyn-${tag}-${Math.random().toString(36).slice(2, 6)}`, tag.toUpperCase()),
      createTextNode: text => ({ textContent: String(text) }),
      addEventListener() { }
    },
    window: { addEventListener() { }, scrollTo() { }, matchMedia: () => ({ matches: false, addEventListener() { } }) },
    location: { protocol: 'file:', hash: '#home-preview-section', search: '' },
    localStorage: { getItem() { return undefined; }, setItem() { } },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() { }, setTimeout: () => 0, clearTimeout() { },
    fetch() { throw Error('No network'); },
    module: { exports: {} }
  };
  ctx.window.location = ctx.location;
  vm.createContext(ctx);
  runAppBundle(ctx);
  const api = ctx.module.exports;

  // Hash route #home-preview-section stays on #homeview
  assert.equal(els['homeview'].hidden, false);
  assert.equal(els['aboutview'].hidden, true);

  // Problem comparison switcher
  assert.equal(api.setHomeProblemView('before'), 'before');
  assert.equal(els['home-problem-grid'].dataset.compareFocus, 'before');
  assert.equal(api.setHomeProblemView('after'), 'after');
  assert.equal(els['home-problem-toggle-unified'].getAttribute('aria-pressed'), 'true');
  api.setHomeProblemView('both');
  assert.equal(els['home-problem-grid'].dataset.compareFocus, 'both');

  // Sandbox desk switching: Chat -> Phone -> Bank
  assert.equal(els['home-sandbox-chat'].hidden, false);
  assert.match(els['sandbox-chat-formatted'].textContent, /Alex Morgan/);
  assert.equal(api.setHomeSandboxDesk('phone'), 'phone');
  assert.equal(els['home-sandbox-phone'].hidden, false);
  assert.equal(els['home-sandbox-chat'].hidden, true);
  assert.equal(els['sandbox-phone-employer'].textContent, 'Alex Morgan (Sample)');
  assert.equal(els['sandbox-phone-output'].children[2].children[1].textContent, '$925.50');

  // Payoff Auto-Calc integer-cent math & edge cases
  const customPayoff = api.computeHomeSandboxPayoff({ quote: '1580.75', pending: '415.25', acct: '7719', method: 'ACH Debit', customer: 'Sam Patel' });
  assert.equal(customPayoff.remainingFormatted, '$1,165.50');
  assert.match(customPayoff.noteText, /\$1,165\.50/);
  assert.match(customPayoff.scriptText, /7719/);

  const overPending = api.computeHomeSandboxPayoff({ quote: '300.00', pending: '450.00', acct: '4821', method: 'ACH Debit', customer: 'Alex Morgan' });
  assert.equal(overPending.exceedsQuote, true);
  assert.equal(overPending.remainingCents, 0);
  assert.match(overPending.noteText, /HOLD/);

  // Companion & Scripts note polishing + verbatim script pairing
  assert.equal(api.setHomeSandboxPhoneScenario('companion-script'), 'companion-script');
  assert.equal(els['sandbox-phone-employer'].textContent, 'Jordan Taylor (Sample)');
  assert.match(els['sandbox-phone-output'].children[0].children[1].textContent, /EPIC CALL NOTE \| PAYOFF WITH PENDING PAYMENT/);
  assert.match(els['sandbox-phone-output'].children[1].children[1].textContent, /\$635\.00/);

  const customPolished = api.polishHomeSandboxCompanionNote('cx called abt moving pmt due date from fri to mon w/ no fee', 'payoff-pending');
  assert.equal(customPolished.isCustom, true);
  assert.match(customPolished.polishedNote, /Customer called about moving payment due date/);
  assert.match(customPolished.scriptTitle, /Due Date/);

  // Payroll Averager consolidated tab
  assert.equal(api.setHomeSandboxPhoneScenario('payroll'), 'payroll');
  assert.equal(els['sandbox-phone-employer'].textContent, 'Northwind Logistics');
  assert.equal(els['sandbox-phone-output'].children[1].children[1].textContent, '$1,413.75');

  assert.equal(api.setHomeSandboxDesk('bank'), 'bank');
  assert.equal(els['home-sandbox-bank'].hidden, false);
  assert.equal(els['home-sandbox-phone'].hidden, true);

  // Local ABA checksum & historical fixture boundary validation
  const validSample = api.validateHomeSandboxRouting('121000358');
  assert.equal(validSample.valid, true);
  assert.equal(validSample.isHistoricalFixture, true);
  assert.equal(validSample.fixtureRecord.bankName, 'BANK OF AMERICA, N.A.');

  const validNonSample = api.validateHomeSandboxRouting('021000021');
  assert.equal(validNonSample.valid, true);
  assert.equal(validNonSample.isHistoricalFixture, false);
  assert.equal(validNonSample.fixtureRecord, null);

  const invalidChecksum = api.validateHomeSandboxRouting('121000359');
  assert.equal(invalidChecksum.valid, false);
  assert.equal(invalidChecksum.fixtureRecord, null);
});

test('All static notation date inputs use typeable text boxes and normalize flexible date entry accurately', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const dateIds = [
    'note-reqdate', 'note-procdate', 'quote-date', 'pay-authdate', 'pay-date',
    'lt-first-pay-date', 'lo-first-pay-date', 'rescind-debit-date', 'rescind-auth-date',
    'tu-first-pay-date', 'sp-orig-date', 'sp-next-date', 'sp-final-date',
    'pp-pending-date', 'pp-debit-date', 'pp-auth-date',
  ];

  assert.equal(html.includes('type="date"'), false, 'Static HTML should not contain raw browser type="date" inputs that trap keyboard input');
  for (const id of dateIds) {
    assert.match(
      html,
      new RegExp(`<input[^>]*id="${id}"[^>]*data-date-input="true"`),
      `${id} must have data-date-input="true"`
    );
  }

  const els = {};
  const makeDateEl = (id, value = '') => {
    const classes = new Set();
    els[id] = {
      id,
      value,
      hidden: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      options: [],
      add(o) { this.options.push(o); },
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute() {},
      getAttribute() { return ''; },
      addEventListener() {},
      focus() {},
    };
    return els[id];
  };

  [
    ['pay-brand', 'Minto Money'], ['pay-name', 'Jane Doe'], ['pay-amount', '$752.30'],
    ['pay-epicamount', '$752.30'], ['pay-originterest', '$'], ['pay-authdate', '12/01/2025'],
    ['pay-date', '01/05/2026'], ['pay-lastfour', '1234'], ['pay-phone', '800-555-0199'],
    ['pay-method', 'ACH'], ['pay-dc-dispute', 'NA'], ['pay-ach-policy', 'NA'],
    ['pay-disclosure', 'Y'], ['pay-pending', 'NA'], ['pay-authemail', 'Y'],
  ].forEach(([id, val]) => makeDateEl(id, val));
  ['payoff-notation-output', 'payoff-notation-status', 'payoff-notation-blocker-banner'].forEach(id => makeDateEl(id));

  const { api, context } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };

  assert.equal(api.normalizeFlexibleDateToIso('11/25/2026'), '2026-11-25');
  assert.equal(api.normalizeFlexibleDateToIso('11/25/26'), '2026-11-25');
  assert.equal(api.normalizeFlexibleDateToIso('11-5-26'), '2026-11-05');
  assert.equal(api.normalizeFlexibleDateToIso('11.25.2026'), '2026-11-25');
  assert.equal(api.normalizeFlexibleDateToIso('112526'), '2026-11-25');
  assert.equal(api.normalizeFlexibleDateToIso('11252026'), '2026-11-25');
  assert.equal(api.normalizeFlexibleDateToIso('2026-11-25'), '2026-11-25');
  assert.equal(api.normalizeFlexibleDateToIso('02/29/2028'), '2028-02-29');
  assert.equal(api.normalizeFlexibleDateToIso('02/29/2026'), '');
  assert.equal(api.normalizeFlexibleDateToIso('13/45/2026'), '');

  assert.equal(context.responseDate('112526'), '11/25/26');
  assert.equal(api.formatDateMMDDYYYY('112526'), '11/25/2026');

  const sameDayQuote = context.makeQuote({ amount: '$500.00', date: '11/22/2026', today: '2026-11-22' });
  assert.match(sameDayQuote, /only good for today since the interest accumulates daily/);

  // Cross-year comparison: 12/01/2025 auth -> 01/05/2026 debit is chronologically valid (and accepts typed MMDDYY)
  els['pay-authdate'].value = '12/01/2025';
  els['pay-date'].value = '010526';
  api.updatePayoffNotation();
  assert.match(els['payoff-notation-output'].value, /Customer requested to Pay in Full on: 12\/01\/25/);
  assert.match(els['payoff-notation-output'].value, /PIF Processing Date: 01\/05\/26/);
});

test('Phone Desk Scripts tab exposes plain read-only Latency, Customer Complaint, and States We Do Not Lend scripts with zero input fields', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const phone = html.slice(html.indexOf('id="subnav-phone"'), html.indexOf('id="subnav-chat"'));
  assert.match(phone, /id="tab-phone-scripts"[\s\S]*<span>Scripts<\/span>/);

  const start = html.indexOf('<section id="scriptsview"');
  assert.ok(start > 0, '#scriptsview must exist');
  const scriptsSection = html.slice(start, html.indexOf('</section>', start));
  const stageStart = scriptsSection.indexOf('id="phone-scripts-grid"');
  assert.ok(stageStart > 0, '#phone-scripts-grid reading stage must exist');
  const scriptsData = require('../scripts.config.js');
  const renderedStage = scriptsData.renderAllCardsHtml();
  assert.doesNotMatch(renderedStage, /<(input|textarea|select)\b/i, 'Phone Desk Script cards must remain read-only with zero customer form input fields');
  assert.match(scriptsSection, /id="phone-scripts-search"[^>]*type="search"|type="search"[^>]*id="phone-scripts-search"/, 'Phone Desk Scripts must provide an accessible script directory searchbox');
  assert.match(scriptsSection, /id="phone-scripts-cat-bar"/, 'Category filter chips bar must exist');
  assert.match(scriptsSection, /id="phone-scripts-pinned-group"/, 'Dynamic Pinned favorites section must exist');
  assert.match(renderedStage, /data-pin-script="rescind-loan"/, 'Pin buttons must exist for scripts');
  assert.match(scriptsSection, /id="phone-scripts-stepper"/, 'Prev/Next script stepper must exist');

  assert.match(renderedStage, /Latency Script/);
  assert.match(renderedStage, /we&rsquo;ve received word that we are currently having a system update/);
  assert.match(renderedStage, /Would it be okay if we call you back once the system is up and running again\?/);

  assert.match(renderedStage, /Ghost Script/);
  assert.match(renderedStage, /I am unable to hear you on the line\. If you can hear me, please disconnect and call us back so we can assist you\. We apologize for the inconvenience, and thank you for understanding\./);

  assert.match(renderedStage, /Customer Complaint Script/);
  assert.match(renderedStage, /Customer Advocacy Team/);
  assert.match(renderedStage, /https:\/\/operations\.helpdocsonline\.com\/customer-complaint-script-3\$section%202/);

  assert.match(renderedStage, /ACH Revoke/);
  assert.match(renderedStage, /As requested, your account has been updated, and the ACH authorization has been revoked\./);
  assert.match(renderedStage, /We accept Cashier's Check, Debit Card, or Money Order\./);

  assert.match(renderedStage, /Top Up Script/);
  assert.match(renderedStage, /I am required to verbally review the terms of your loan and it is important that I have your full attention\./);
  assert.match(renderedStage, /sign your new Loan Agreement today by 7pm CST/);

  assert.match(renderedStage, /States We Do Not Lend/);
  assert.match(renderedStage, /Per our Tribal regulators, we are unable to lend in certain States\./);
  assert.match(renderedStage, /Denial Script/);
  assert.match(renderedStage, /Adverse Action Notice/);
  assert.match(renderedStage, /Before we disconnect, did you have any additional questions that I can answer for you\?/);
  assert.match(renderedStage, /Top Up Denial Script/);
  assert.match(renderedStage, /Script 1 &middot; Not Currently Eligible/);
  assert.match(renderedStage, /Script 2 &middot; Responded Yes to Verification Questions/);
  assert.match(renderedStage, /Script 3 &middot; Edge Denial/);
  assert.match(renderedStage, /Script 4 &middot; Pending Payment/);
  assert.match(renderedStage, /<span class="phone-script-badge">Loan Terms<\/span>/);
  assert.doesNotMatch(renderedStage, /6\/103/);
  assert.match(renderedStage, /\(Adverse Action Notice\)/);
  assert.match(renderedStage, /We will release the funds to:/);
  assert.match(renderedStage, /committed to being your #1 source for a resolution!/);
  assert.match(renderedStage, /data-script-card="decision-logic"/);
  assert.match(renderedStage, /First check to see if the customer has completed a Decision Logic\./);
  assert.match(renderedStage, /confidential and secure link that will allow us to view a/);
  assert.match(renderedStage, /Click this link to continue/);
  assert.match(renderedStage, /data-script-card="three-way-bank-call"/);
  assert.match(renderedStage, /3 Way Bank Call/);
  assert.match(renderedStage, /complete a 3-Way call with your bank\./);
  assert.match(renderedStage, /Routing and Account number information to provide to the bank representative\./);
  assert.match(renderedStage, /mutual customer on the line\. I am needing to verify some checking account information/);
  assert.match(renderedStage, /Open and Active Checking account with No ACH Restrictions\./);
  assert.match(renderedStage, /NSF Fees from a competitor loan\./);
  assert.match(renderedStage, /data-script-card="rescind-loan"/);
  assert.match(renderedStage, /Rescind a Loan/);
  assert.match(renderedStage, /within the cancellation period of your loan, no interest will be applied\./);
  assert.match(renderedStage, /\(Insert Customer's First and Last Name\)/);
  assert.match(renderedStage, /\(Pause - Wait for Customer Verbal Response\)/);
  assert.match(renderedStage, /\(Insert DBA Customer Service Phone Number\)/);
  assert.match(renderedStage, /data-script-card="reschedule-payment"/);
  assert.match(renderedStage, /Reschedule Payment/);
  assert.match(renderedStage, /have agreed to reschedule your payment due on/);
  assert.match(renderedStage, /\(Insert Original Payment Date MM\/DD\/YY\)/);
  assert.match(renderedStage, /\(Insert Rescheduled Payment Date MM\/DD\/YY\)/);
  assert.match(renderedStage, /\(Insert Next Scheduled Due Date MM\/DD\/YY\)/);
  assert.match(renderedStage, /\(Insert Next Scheduled Payment Amount \$XXX\.XX\)/);
  assert.match(scriptsSection, /Show All \(18\)/);
  assert.match(scriptsSection, /class="phone-scripts-workspace"/, 'Phone Desk Scripts must use the Split Script Reader layout');
  assert.match(scriptsSection, /id="phone-scripts-size-group"/, 'Reading size controls (A-/A/A+) must exist');
  assert.match(scriptsSection, /class="phone-script-cue"/, 'Silent agent stage cues must be visually distinguished from spoken fill-ins');
  assert.match(scriptsSection, /aria-orientation="vertical"/, 'Left script rail must expose accessible vertical tablist semantics');
  assert.match(scriptsSection, /id="phone-scripts-live-status"[^>]*aria-live="polite"/);
  for (const state of [
    'Alaska - AK', 'Arkansas - AR', 'Connecticut - CT', 'District of Columbia - DC',
    'Georgia - GA', 'Illinois - IL', 'Maryland - MD', 'Minnesota - MN', 'New Jersey - NJ',
    'New York - NY', 'Pennsylvania - PA', 'Vermont - VT', 'Virginia - VA', 'West Virginia - WV',
  ]) {
    assert.ok(renderedStage.includes(`<li>${state}</li>`), `missing restricted state ${state}`);
  }

  const { api, els, context, events } = loadWorksheetHarness();
  els.scriptsview = { hidden: true };
  els['tab-phone-scripts'] = els['tab-phone-faqs'];
  api.routeTo('phone', 'scripts');
  assert.equal(els.scriptsview.hidden, false);
  assert.equal(context.location.hash, '#phone-scripts');

  api.routeTo('phone', 'notes');
  assert.equal(els.scriptsview.hidden, true);
  context.location.hash = '#scripts';
  events.hashchange();
  assert.equal(els.scriptsview.hidden, false);
});

test('Phone Desk Custom Scripts & Notes tab supports creating, reordering, styling, layout switching, and persisting locally', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const phone = html.slice(html.indexOf('id="subnav-phone"'), html.indexOf('id="subnav-chat"'));
  assert.match(phone, /id="tab-phone-custom"[\s\S]*Custom Scripts &amp; Notes/);

  const stage = { dataset: {}, addEventListener() {} };
  const els = {
    'custom-notes-stage': stage,
    'custom-notes-list': { innerHTML: '' },
    'custom-notes-count': { textContent: '' },
    'custom-note-split-reader': { hidden: true, innerHTML: '' },
    'custom-pref-layout': { value: 'cards', addEventListener() {} },
    'custom-pref-style': { value: 'default', addEventListener() {} },
    'custom-pref-size': { value: 'md', addEventListener() {} },
    'custom-pref-sort': { value: 'custom', addEventListener() {} },
  };
  const h = loadApp(els);
  const customApi = h.context.JPWorkspaceCustomNotes;
  assert.ok(customApi, 'JPWorkspaceCustomNotes API exposed');

  const added = customApi.addItem({
    title: 'My Custom Retention Script',
    category: 'Script',
    tag: 'Retention',
    body: 'Hi [Customer Name], let me check the best option for you.',
  });
  assert.ok(added?.id);
  assert.equal(customApi.getItems()[0].title, 'My Custom Retention Script');

  const prefs = customApi.setPrefs({ layout: 'split', cardStyle: 'accent-left', textSize: 'lg', sort: 'pinned' });
  assert.equal(prefs.layout, 'split');
  assert.equal(stage.dataset.layout, 'split');
  assert.equal(stage.dataset.cardStyle, 'accent-left');
  assert.equal(stage.dataset.textSize, 'lg');
  assert.equal(els['custom-note-split-reader'].hidden, false);
  assert.ok(h.stored['jp-workspace.custom-notes.v1']);
  assert.ok(h.stored['jp-workspace.custom-notes-prefs.v1']);

  assert.match(html, /id="custom-tour-overlay"/);
  assert.match(html, /id="custom-tour-replay-btn"/);
  assert.match(html, /id="custom-folders-panel"/);
  assert.match(html, /id="custom-folder-context-menu"/);
  assert.match(html, /id="custom-note-context-menu"/);
  assert.doesNotMatch(html, /data-folder-select="unfiled"/);
  assert.match(html, /JP Workspace 2\.7/);
  assert.doesNotMatch(html, /JP Desk v2\.5/);
  assert.doesNotMatch(html, /JP Worksheet 2\.6/);
  assert.equal(customApi.isTourDismissed(), false);

  const rootFolder = customApi.createFolder('Escalations', null);
  assert.ok(rootFolder?.id);
  const subFolder = customApi.createFolder('Supervisor Callbacks', rootFolder.id);
  assert.equal(subFolder?.parentId, rootFolder.id);
  assert.equal(customApi.assignItemFolder(added.id, subFolder.id), true);
  assert.equal(customApi.getItems().find(x => x.id === added.id)?.folderId, subFolder.id);
  assert.equal(customApi.deleteFolder(subFolder.id), true);
  assert.equal(customApi.getItems().find(x => x.id === added.id)?.folderId, rootFolder.id);
  assert.equal(customApi.deleteCustomItem(added.id), true);
  assert.equal(customApi.getItems().some(x => x.id === added.id), false);

  // Chat Desk tab + OneNote/Notepad structured import preserving order
  const chat = html.slice(html.indexOf('id="subnav-chat"'), html.indexOf('class="subnav-meta"'));
  assert.match(chat, /id="tab-chat-custom"[\s\S]*Custom Scripts &amp; Notes/);
  const imp = customApi.importStructuredText('# OneNote Section\n## First Script\nLine one\n## Second Script\nLine two', 'OneNote.md');
  assert.equal(imp.importedCount, 2);
  assert.equal(imp.folderCount, 1);
  assert.equal(customApi.getItems()[0].title, 'First Script');
  assert.equal(customApi.getItems()[1].title, 'Second Script');
  assert.equal(customApi.getPrefs().sort, 'custom');

  // Guard against Windows/OneDrive .url InternetShortcut files
  const urlGuard = customApi.importStructuredText('[InternetShortcut]\nURL=https://example.sharepoint.com/onenote', 'Minto money.url');
  assert.equal(urlGuard.importedCount, 0);
  assert.equal(urlGuard.error, 'internet_shortcut');

  // Extract OneNote .mht (Single File Web Page) quoted-printable HTML
  const mhtSample = [
    'MIME-Version: 1.0',
    'Content-Type: multipart/related; boundary="----=_NextPart_01"',
    '',
    '------=_NextPart_01',
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    '<html><body><h1>Minto Folder</h1><h2>Mht Script</h2><p>Hello=20World</p></body></html>',
    '------=_NextPart_01--'
  ].join('\r\n');
  const mhtImp = customApi.importStructuredText(mhtSample, 'Minto.mht');
  assert.equal(mhtImp.importedCount, 1);
  assert.equal(mhtImp.folderCount, 1);
  assert.equal(customApi.getItems()[0].title, 'Mht Script');
  assert.match(customApi.getItems()[0].body, /Hello World/);
});

test('Phone Desk LOAN TRANSFER uses Y/NA toggles, separate Terms & Conditions and E-Signed fields, and Follow-Up dropdown', () => {
  const { api } = loadApp();
  const ltNote = api.availableEpicNotes.find(n => n.id === 'note-loan-transfer');
  assert.ok(ltNote, 'note-loan-transfer exists');

  const placeholders = api.parseTemplatePlaceholders(ltNote.body);
  const yna = placeholders.find(p => p.raw === '(Y/NA)');
  const terms = placeholders.find(p => p.raw === '(Terms & Conditions Y/NA)');
  const esigned = placeholders.find(p => p.raw === '(E-Signed Y/NA)');
  const followup = placeholders.find(p => p.raw === '(Insert Follow-Up Time)');

  assert.equal(yna?.type, 'yna');
  assert.equal(terms?.type, 'yna');
  assert.equal(esigned?.type, 'yna');
  assert.ok(followup, 'Follow-Up Time placeholder exists');

  const dd = api.NOTE_CUSTOM_DROPDOWNS['note-loan-transfer']?.['(Insert Follow-Up Time)'];
  assert.deepEqual([...(dd?.options || [])], ['8:00 PM', '10:00 PM', '11:00 PM']);
});

test('Phone Desk notations expose separate Copy Title and Copy Notes (body-only) controls', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="copy-note-title"[\s\S]*Copy Title/);
  assert.match(html, /id="copy-note-body"[\s\S]*Copy Notes/);

  const { api } = loadApp();
  const full = 'OPERATIONS SUPPORT REQUEST\nThe customer requested Wanted a copy of his LA\nRequest Follow Up was submitted to Operations Y';
  assert.equal(
    api.extractNoteBodyWithoutTitle(full, 'OPERATIONS SUPPORT REQUEST'),
    'The customer requested Wanted a copy of his LA\nRequest Follow Up was submitted to Operations Y'
  );
});

test('Phone Desk exposes Next Call Reset button and Call Companion hosts session-only Recent Copies for both desks', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="note-reset-form-btn"[\s\S]*Next Call Reset/);
  assert.equal(html.includes('id="note-history-btn"'), false, 'note-history-btn must be removed');
  assert.equal(html.includes('id="note-history-drawer"'), false, 'note-history-drawer must be removed');
  assert.match(html, /id="companion-recent-section"/);
  assert.match(html, /id="companion-recent-count"/);
  assert.match(html, /id="companion-recent-list"/);
  assert.match(html, /id="companion-recent-clear-btn"/);

  const recentCount = { textContent: '' };
  const recentList = { innerHTML: '', addEventListener() {} };
  const recentClearBtn = { addEventListener() {} };
  const h = loadApp({
    'companion-recent-count': recentCount,
    'companion-recent-list': recentList,
    'companion-recent-clear-btn': recentClearBtn,
  });

  const histApi = h.context.JPWorkspaceCopyHistory;
  assert.ok(histApi, 'JPWorkspaceCopyHistory exposed');

  // Records Phone Desk copy and Chat Desk copy strictly in memory (max 10 items, zero Web Storage writes)
  const storedBefore = JSON.stringify(h.stored);
  histApi.record('PAY IN FULL', 'PAY IN FULL\nAmount: $500.00');
  histApi.record('Chat: Pay Off Stage 1', 'Today I am scheduling your request to pay this loan in full.');
  assert.equal(histApi.getItems().length, 2);
  assert.equal(recentCount.textContent, '2');
  assert.match(recentList.innerHTML, /PAY IN FULL/);
  assert.match(recentList.innerHTML, /Chat: Pay Off Stage 1/);
  assert.equal(JSON.stringify(h.stored), storedBefore, 'Recent Copies must never write to localStorage');

  // Cap at 10 items
  for (let i = 0; i < 12; i += 1) {
    histApi.record(`Item ${i}`, `Body ${i}`);
  }
  assert.equal(histApi.getItems().length, 10);
  assert.equal(recentCount.textContent, '10');

  histApi.clear();
  assert.equal(histApi.getItems().length, 0);
  assert.equal(recentCount.textContent, '0');
});

test('Chat Desk Skip and Take Payment split closing messages into independently copied Stage 2', async () => {
  const els = {};
  const makeNode = id => (els[id] = { id, value: '', textContent: '', hidden: false, disabled: false,
    dataset: {}, tagName: 'INPUT', addEventListener() {}, setAttribute() {}, add() {},
    classList: { add() {}, remove() {}, toggle() {} } });
  for (const prefix of ['sp', 'tp']) {
    for (const suffix of ['script-text', 'stage2-text']) makeNode(prefix + '-' + suffix);
    for (const suffix of ['script', 'stage2']) makeNode('copy-' + prefix + '-' + suffix);
  }
  const values = {
    'pay-brand': 'Minto Money', 'sp-orig-date': '2026-12-31', 'sp-final-date': '2027-12-18',
    'sp-final-amount': '$200', 'sp-next-date': '2026-12-23', 'sp-next-amount': '$100', 'sp-phone': '(844) 456-4686',
    'tp-customer-name': 'Alex Example', 'tp-amount': '$50', 'tp-payment-date': '2026-12-23',
    'tp-auth-date': '2026-12-22', 'tp-method': 'ACH', 'tp-last4': '1234', 'tp-phone': '(844) 456-4686'
  };
  Object.keys(values).forEach(makeNode);
  const { context, api } = loadApp(els);
  context.navigator = { clipboard: { writeText: async text => copied.push(text) } };
  const copied = [];
  for (const [id, value] of Object.entries(values)) els[id].value = value;
  api.updateSkipPayment();
  api.updateTakePayment();
  assert.match(els['sp-script-text'].textContent, /Making the final payment \$200\.00\. Your confirmation is required in order to process this request\.$/);
  assert.equal(els['sp-stage2-text'].textContent, 'Please note that your next scheduled payment is 12/23/26 for $100.00. If you need further assistance, please contact us at (844) 456-4686.');
  assert.match(els['tp-script-text'].textContent, /Do you agree to this payment\? \(Say yes\.\)$/);
  assert.equal(els['tp-stage2-text'].textContent, 'If you have any additional questions, please contact our customer care team at (844) 456-4686.');
  for (const prefix of ['sp', 'tp']) {
    assert.equal(els['copy-' + prefix + '-script'].disabled, false);
    assert.equal(els['copy-' + prefix + '-stage2'].disabled, false);
    await els['copy-' + prefix + '-script'].onclick();
    await els['copy-' + prefix + '-stage2'].onclick();
  }
  assert.deepEqual(copied, ['sp-script-text', 'sp-stage2-text', 'tp-script-text', 'tp-stage2-text'].map(id => els[id].textContent));
  for (const [id, view] of [['sp', 'skip-payment-view'], ['tp', 'take-payment-view']]) {
    assert.equal(vm.runInContext(`chatViewProgress['${view}'].stageBtnIds.join(',')`, context), `copy-${id}-script,copy-${id}-stage2`);
    assert.equal(vm.runInContext(`chatCopiedStages['copy-${id}-stage2']`, context), true);
  }
  els['sp-next-date'].value = '2027-01-02';
  els['sp-next-amount'].value = '$75.25';
  els['sp-phone'].value = '(833) 742-4724';
  els['tp-phone'].value = '(833) 742-4724';
  api.updateSkipPayment(); api.updateTakePayment();
  assert.match(els['sp-stage2-text'].textContent, /01\/02\/27 for \$75\.25/);
  assert.match(els['tp-stage2-text'].textContent, /\(833\) 742-4724/);
  els['sp-next-date'].value = ''; els['tp-customer-name'].value = '';
  api.updateSkipPayment(); api.updateTakePayment();
  for (const prefix of ['sp', 'tp']) {
    assert.equal(els['copy-' + prefix + '-script'].disabled, true);
    assert.equal(els['copy-' + prefix + '-stage2'].disabled, true);
    assert.equal(els[prefix + '-stage2-text'].textContent, '');
  }
});

test('Chat Desk support closings use one terminal period even when the phone input includes punctuation', () => {
  const { api, context } = loadApp();
  const phone = ' (844) 456-4686. ';
  const fields = {
    brand: 'Minto Money', dbaName: 'Minto Money', customerName: 'Alex Example', name: 'Alex Example',
    lastFour: '1234', amount: '100', pifAmount: '100', pendingAmount: '50', pendingDate: '2026-12-24', paymentAmount: '100',
    origDate: '2026-12-23', paymentDate: '2026-12-28', debitDate: '2026-12-28', newDate: '2026-12-28',
    authDate: '2026-12-22', authorizationDate: '2026-12-22', finalDate: '2027-02-15', finalAmount: '200',
    nextDate: '2027-01-12', nextAmount: '100', phone, dbaPhone: phone,
  };
  const payoff = api.makePayoff(fields);
  const reschedule = api.makeReschedulePaymentScript(fields);
  assert.match(payoff.consent, /Do you agree to this payment\? \(say yes\)$/);
  assert.match(reschedule.stage1, /Do you agree to this payment\?$/);
  for (const [name, text] of Object.entries({
    payoff: payoff.followup,
    payoffV2: payoff.v2Full,
    pending: api.makePendingPifFull(fields),
    pendingV2: context.makePendingPifV2Stage3(fields),
    rescind: api.makeRescindScript(fields).stage2,
    skip: api.makeSkipPaymentScriptStages(fields).stage2,
    take: api.makeTakePaymentScriptStages(fields).stage2,
    reschedule: reschedule.stage2,
  })) assert.match(text, /\(844\) 456-4686\.$/, name);
});

test('Chat Desk Take a Payment generates exact authorization script and TAKE A PAYMENT notation', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /value="take-payment"/);
  assert.match(html, /id="take-payment-view"/);
  assert.match(html, /id="tp-customer-name"/);
  assert.match(html, /id="tp-notation-output"/);

  const { api } = loadApp();
  const scriptAch = api.makeTakePaymentScript({
    customerName: 'Valerie Hanson',
    brand: 'Minto Money',
    amount: '$50.00',
    paymentDate: '2026-11-04',
    method: 'ACH',
    lastFour: '5160',
    authDate: '2026-11-03',
    phone: '(844) 456-4686'
  });
  assert.equal(
    scriptAch,
    'You, Valerie Hanson, have agreed to make a payment to Minto Money in the amount of $50.00 on 11/04/2026 via your bank account ending in 5160. You are authorizing this transaction on 11/03/2026. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at (844) 456-4686.'
  );

  const scriptCard = api.makeTakePaymentScript({
    customerName: 'Valerie Hanson',
    brand: 'Minto Money',
    amount: '50',
    paymentDate: '11/04/2026',
    method: 'Debit Card',
    lastFour: '9876',
    authDate: '11/03/2026',
    phone: '(844) 456-4686'
  });
  assert.match(scriptCard, /via your debit card ending in 9876/);

  const notation = api.makeTakePaymentNotation({
    amount: '$1200',
    method: 'ACH',
    paymentDate: '2026-11-02',
    managedFees: 'NA',
    emailSent: 'Y',
    disclosureRead: 'Y'
  });
  assert.equal(
    notation,
    [
      'TAKE A PAYMENT',
      'Customer Requested to Make a Payment in the Amount of: $1,200.00 via ACH for 11/02/2026.',
      'Managed Fee(s) (if applicable): NA',
      'PAYMENT AUTHORIZATION EMAIL SENT: Y',
      'PAYMENT DISCLOSURE READ: Y'
    ].join('\n')
  );
});

test('Chat Desk and Phone Desk date inputs auto-insert slashes while typing and allow backspace', () => {
  const { api } = loadApp();
  assert.equal(api.formatSlashDateWhileTyping('0', ''), '0');
  assert.equal(api.formatSlashDateWhileTyping('06', '0'), '06/');
  assert.equal(api.formatSlashDateWhileTyping('062', '06/'), '06/2');
  assert.equal(api.formatSlashDateWhileTyping('06/21', '06/2'), '06/21/');
  assert.equal(api.formatSlashDateWhileTyping('06/21/2026', '06/21/202'), '06/21/2026');
  assert.equal(api.formatSlashDateWhileTyping('06212026', ''), '06/21/2026');
  assert.equal(api.formatSlashDateWhileTyping('06', '06/'), '06');
  assert.equal(api.formatSlashDateWhileTyping('06/21', '06/21/'), '06/21');
  assert.equal(api.formatSlashDateWhileTyping('2026-06-21', ''), '2026-06-21');
  assert.equal(api.formatSlashDateWhileTyping('1/5/2026', '1/5/202'), '1/5/2026');
});

test('Chat Desk Reschedule Payment generates exact disclosure script and RESCHEDULE PAYMENT notation', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /value="reschedule-payment"/);
  assert.match(html, /id="reschedule-payment-view"/);
  assert.match(html, /id="rp-customer-name"/);
  assert.match(html, /id="rp-notation-output"/);
  for (const stage of ['stage1', 'stage2']) {
    assert.match(html, new RegExp(`data-stage-key="copy-rp-${stage}"[\\s\\S]*?id="copy-rp-${stage}"[\\s\\S]*?id="rp-${stage}-text"`));
  }

  const { api } = loadApp();
  const bankFields = {
    customerName: 'Alex Rivera',
    origDate: '2026-11-17',
    newDate: '2026-11-30',
    brand: 'Minto Money',
    amount: '$281.19',
    method: 'bank account',
    lastFour: '3792',
    authDate: '2026-11-15',
    nextDate: '2026-12-01',
    nextAmount: '$563.13',
    phone: '(844) 446-4686'
  };
  const scriptBank = api.makeReschedulePaymentScript(bankFields);
  const expectedConsent = 'You, Alex Rivera, have rescheduled your original payment due on 11/17/2026 to 11/30/2026. You agree to make a payment to Minto Money in the amount of $281.19 on 11/30/2026 via your bank account ending in 3792. You are authorizing this transaction on 11/15/2026. Do you agree to this payment?';
  const expectedFollowup = 'Please be advised the next regularly scheduled payment due date is on 12/01/2026 in the amount of $563.13. If you have any additional questions, please contact our customer care team at (844) 446-4686.';
  assert.equal(scriptBank.stage1, expectedConsent);
  assert.equal(scriptBank.stage2, expectedFollowup);
  assert.equal(api.makeReschedulePaymentScript({ ...bankFields, lastFour: '' }), null);
  assert.equal(api.makeReschedulePaymentScript({ ...bankFields, nextAmount: '' }), null);

  const scriptCard = api.makeReschedulePaymentScript({
    customerName: 'Alex Rivera',
    origDate: '11/17/2026',
    newDate: '11/30/2026',
    brand: 'Minto Money',
    amount: '281.19',
    method: 'debit card',
    lastFour: '9012',
    authDate: '11/15/2026',
    nextDate: '12/01/2026',
    nextAmount: '563.13',
    phone: '(844) 446-4686'
  });
  assert.equal(scriptCard.stage1, expectedConsent.replace('bank account ending in 3792', 'debit card ending in 9012'));
  assert.equal(scriptCard.stage2, expectedFollowup);

  const notation = api.makeReschedulePaymentNotation({
    origDate: '2026-11-02',
    newDate: '2026-11-10',
    nextDate: '2026-11-10',
    understood: 'Y',
    managedFees: 'NA',
    emailSent: 'Y',
    disclosureRead: 'Y'
  });
  assert.equal(
    notation,
    [
      'RESCHEDULE PAYMENT',
      'Customer Requested to Reschedule Payment from: 11/02/2026 to 11/10/2026.',
      'Advised Customer Next Scheduled Payment is: 11/10/2026',
      'Customer Understood/Agreed: Y',
      'Managed Fee(s) (if applicable): NA',
      'PAYMENT AUTHORIZATION EMAIL SENT: Y',
      'RESCHEDULE PAYMENT DISCLOSURE READ: Y'
    ].join('\n')
  );
});

test('Chat Desk PIF Quote + Pending generates exact script and exposes 3 mode switcher buttons', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="quote-tab"[^>]*>PIF Quote<\/button>/);
  assert.match(html, /id="quote-pending-tab"[^>]*>PIF Quote \+ Pending<\/button>/);
  assert.match(html, /id="pay-tab"[^>]*>Pay Off Script<\/button>/);
  assert.match(html, /id="quote-pending-amount"/);
  assert.match(html, /id="quote-pending-date"/);

  const { api } = loadApp();
  const script = api.makeQuoteWithPending({
    amount: '$443.91',
    date: '2026-11-12',
    pendingAmount: '$133.90',
    pendingDate: '2026-11-12'
  });
  assert.equal(
    script,
    'Your amount for payoff as of 11/12/2026 is $443.91, and please be advised that there is a regular payment that is currently pending in the amount of $133.90 on 11/12/2026. The payoff amount that I have provided is only good for the specific date that you requested, as interest accumulates daily. Would you like me to schedule that payment for you today?'
  );
});

test('Live banner, script reorder, Chat Quick-Fill, Live Floor, and Mobile Companion HTML hooks exist', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'live-announcement-banner',
    'chat-canned-reorder-btn',
    'chat-quickfill-btn',
    'chat-quickfill-clear-inline',
    'admin-mobile-companion-btn',
    'admin-tab-live',
    'admin-panel-live',
    'admin-banner-form',
    'chat-quickfill-modal',
    'chat-script-order-modal',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
  assert.match(html, /data-action="open-chat-quickfill"/);
});

test('Personal Script Favorites Order persists and maps Alt+1..Alt+0 shortcuts in Chat Desk', () => {
  const makeMockEl = id => {
    const options = [];
    const focused = { count: 0 };
    return {
      id,
      value: '',
      hidden: false,
      options,
      replaceChildren() { options.length = 0; },
      appendChild(node) { options.push(node); },
      addEventListener() {},
      classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
      setAttribute() {},
      querySelector: () => ({ focus() { focused.count += 1; }, disabled: false }),
      _focused: focused,
    };
  };
  const customEls = {
    'chat-canned-select': makeMockEl('chat-canned-select'),
    'chat-canned-search': makeMockEl('chat-canned-search'),
    'chat-canned-search-clear': makeMockEl('chat-canned-search-clear'),
    'chat-canned-empty': makeMockEl('chat-canned-empty'),
    'take-payment-view': makeMockEl('take-payment-view'),
    'reschedule-payment-view': makeMockEl('reschedule-payment-view'),
  };

  const { api, context, stored, events } = loadApp(customEls);
  context.history = { replaceState() {}, pushState() {} };
  const updatedOrder = api.saveChatScriptOrder(['take-payment', 'reschedule-payment']);
  assert.equal(updatedOrder[0], 'take-payment');
  assert.equal(updatedOrder[1], 'reschedule-payment');
  assert.equal(updatedOrder.length, api.CHAT_CANNED_SCRIPTS.length);
  assert.deepEqual(JSON.parse(stored['jp-workspace.chat-script-order.v1']), Array.from(updatedOrder));

  const orderedScripts = api.getOrderedChatScripts();
  assert.equal(orderedScripts[0].id, 'take-payment');
  assert.equal(orderedScripts[1].id, 'reschedule-payment');
  assert.equal(customEls['chat-canned-select'].options[0]?.value, 'take-payment');

  // Switch to Chat Desk Payoff scripts view and jump with Alt+1 / Alt+2
  api.routeTo('chat', 'payoff');
  let prevented = false;
  events.keydown({
    altKey: true,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    key: '2',
    code: 'Digit2',
    preventDefault() { prevented = true; },
  });
  assert.equal(prevented, true);
  assert.equal(customEls['chat-canned-select'].value, 'reschedule-payment');
});

test('Chat Desk Quick-Fill populates all Chat Desk scripts without modifying Phone Desk and clears on demand', () => {
  const mkInput = (initial = '') => ({
    value: initial,
    hidden: false,
    disabled: false,
    dataset: {},
    classList: {
      _set: new Set(),
      toggle(c, f) { (f === undefined ? !this._set.has(c) : f) ? this._set.add(c) : this._set.delete(c); },
      add(...cs) { cs.forEach(c => this._set.add(c)); },
      remove(...cs) { cs.forEach(c => this._set.delete(c)); },
      contains(c) { return this._set.has(c); },
    },
    addEventListener() {},
    setAttribute() {},
    focus() {},
  });

  const ids = [
    'qf-name', 'qf-last4', 'qf-amount', 'qf-pending-amount', 'qf-pay-date', 'qf-auth-date',
    'chat-quickfill-btn', 'chat-quickfill-clear-inline', 'chat-quickfill-modal',
    'pay-name', 'pp-name', 'tp-customer-name', 'rp-customer-name', 'rescind-name',
    'pay-lastfour', 'pp-lastfour', 'tp-last4', 'rp-last4',
    'pay-amount', 'quote-amount', 'pp-pif-amount', 'tp-amount', 'rp-amount', 'rescind-amount',
    'pp-pending-amount', 'quote-pending-amount', 'quote-pending',
    'pay-date', 'pp-debit-date', 'tp-payment-date', 'rp-new-date', 'rescind-debit-date', 'quote-date',
    'pay-authdate', 'pp-auth-date', 'tp-auth-date', 'rp-auth-date', 'rescind-auth-date',
    'note-customer-name', 'note-last4', 'note-amount',
  ];
  const customEls = {};
  for (const id of ids) customEls[id] = mkInput('');
  customEls['quote-pending'].value = 'NA';
  customEls['chat-quickfill-clear-inline'].hidden = true;
  customEls['chat-quickfill-modal'].hidden = true;

  // Pre-seed Phone Desk inputs to verify Chat Quick-Fill never modifies Phone Desk
  customEls['note-customer-name'].value = 'Phone Only Customer';
  customEls['note-last4'].value = '8888';
  customEls['note-amount'].value = '$999.00';

  const { api } = loadApp(customEls);

  api.applyChatQuickFill({
    name: 'Jamie Lee',
    last4: '4321',
    amount: '312.45',
    pendingAmount: '95.00',
    payDate: '12/04/2026',
    authDate: '12/01/2026',
  });

  for (const id of ['pay-name', 'pp-name', 'tp-customer-name', 'rp-customer-name', 'rescind-name']) {
    assert.equal(customEls[id].value, 'Jamie Lee');
  }
  for (const id of ['pay-lastfour', 'pp-lastfour', 'tp-last4', 'rp-last4']) {
    assert.equal(customEls[id].value, '4321');
  }
  for (const id of ['pay-amount', 'quote-amount', 'pp-pif-amount', 'tp-amount', 'rp-amount', 'rescind-amount']) {
    assert.equal(customEls[id].value, '$312.45');
  }
  for (const id of ['pp-pending-amount', 'quote-pending-amount']) {
    assert.equal(customEls[id].value, '$95.00');
  }
  for (const id of ['pay-date', 'pp-debit-date', 'tp-payment-date', 'rp-new-date', 'rescind-debit-date', 'quote-date']) {
    assert.equal(customEls[id].value, '12/04/2026');
  }
  for (const id of ['pay-authdate', 'pp-auth-date', 'tp-auth-date', 'rp-auth-date', 'rescind-auth-date']) {
    assert.equal(customEls[id].value, '12/01/2026');
  }
  assert.equal(customEls['quote-pending'].value, 'Y');
  assert.equal(customEls['chat-quickfill-clear-inline'].hidden, false);
  assert.equal(customEls['chat-quickfill-btn'].classList.contains('is-populated'), true);

  // Phone Desk MUST remain untouched
  assert.equal(customEls['note-customer-name'].value, 'Phone Only Customer');
  assert.equal(customEls['note-last4'].value, '8888');
  assert.equal(customEls['note-amount'].value, '$999.00');

  // Clear Quick-Fill resets Chat Desk fields while leaving Phone Desk untouched
  api.clearChatQuickFill();
  for (const id of ['pay-name', 'pp-name', 'tp-customer-name', 'rp-customer-name', 'rescind-name', 'pay-lastfour', 'pp-lastfour', 'tp-last4', 'rp-last4', 'pay-date', 'pay-authdate']) {
    assert.equal(customEls[id].value, '');
  }
  for (const id of ['pay-amount', 'quote-amount', 'pp-pif-amount', 'tp-amount', 'rp-amount', 'rescind-amount', 'pp-pending-amount', 'quote-pending-amount']) {
    assert.equal(customEls[id].value, '$');
  }
  assert.equal(customEls['quote-pending'].value, 'NA');
  assert.equal(customEls['chat-quickfill-clear-inline'].hidden, true);
  assert.equal(customEls['chat-quickfill-btn'].classList.contains('is-populated'), false);
  assert.equal(customEls['note-customer-name'].value, 'Phone Only Customer');
  assert.equal(customEls['note-last4'].value, '8888');
  assert.equal(customEls['note-amount'].value, '$999.00');
});

test('My Profile view, sidebar/popover triggers, welcome toast HTML hooks, and #profile hash route work cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'profileview',
    'desk-profile-btn',
    'topbar-profile-btn',
    'cmd-item-profile',
    'profile-heatmap-grid',
    'profile-badges-grid',
    'profile-goal-ring-fill',
    'welcome-back-toast',
    'welcome-back-profile-btn',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
  assert.match(html, /data-action="open-profile"/);

  const mkNode = id => {
    const classes = new Set();
    const attrs = {};
    return {
      id,
      hidden: id === 'profileview',
      textContent: '',
      classList: {
        toggle(c, f) { (f === undefined ? !classes.has(c) : f) ? classes.add(c) : classes.delete(c); },
        add(...cs) { cs.forEach(c => classes.add(c)); },
        remove(...cs) { cs.forEach(c => classes.delete(c)); },
        contains(c) { return classes.has(c); },
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener() {},
    };
  };

  const customEls = {
    profileview: mkNode('profileview'),
    'desk-profile-btn': mkNode('desk-profile-btn'),
    'desk-mode-label': mkNode('desk-mode-label'),
    'status-current-desk': mkNode('status-current-desk'),
    'status-current-tool': mkNode('status-current-tool'),
  };

  const { api, context } = loadApp(customEls);
  let lastHash = '';
  context.history = {
    replaceState() {},
    pushState(_s, _t, h) { lastHash = h; context.location.hash = h; },
  };

  api.routeTo('chat', 'profile', true);
  assert.equal(customEls.profileview.hidden, false);
  assert.equal(customEls['desk-profile-btn'].getAttribute('aria-pressed'), 'true');
  assert.equal(lastHash, '#profile');
  assert.equal(customEls['status-current-desk'].textContent, 'Profile');

  customEls.profileview.hidden = true;
  context.location.hash = '#profile';
  api.restoreRoute();
  assert.equal(customEls.profileview.hidden, false);
});

test('Phone Desk TOP UP DENIAL (CUSTOMER) omits redundant if able to obtain field and profile nickname controls exist', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'profile-nickname-form',
    'profile-nickname-input',
    'profile-nickname-save-btn',
    'profile-nickname-clear-btn',
    'profile-nickname-status',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }

  const createdNodes = [];
  const els = {};
  const listeners = {};
  const fire = (el, type) => {
    const fns = (listeners[el.id] && listeners[el.id][type]) || [];
    for (const fn of fns) fn({ target: el });
  };
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', checked: false, hidden: false, disabled: false, textContent: '', innerHTML: '',
      dataset: {}, children: [], style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) {
        listeners[node.id] ||= {};
        listeners[node.id][name] ||= [];
        listeners[node.id][name].push(fn);
      },
      appendChild(c) { node.children.push(c); return c; },
      replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
      querySelector: () => null,
      scrollTo() { },
      add() { },
    };
    if (id) els[id] = node;
    return node;
  };

  for (const id of [
    'notes-dynamic-form', 'notes-pif-form', 'notes-browse-view', 'notes-input-pane',
    'notes-output-pane', 'note-output', 'copy-note', 'note-ready-status',
    'note-output-subject', 'note-line-count', 'note-field-count', 'note-blocker-banner',
  ]) {
    makeNode(id, id === 'note-output' ? 'TEXTAREA' : id === 'copy-note' ? 'BUTTON' : 'DIV');
  }

  const h = loadApp(els);
  h.context.document.getElementById = id => els[id] || createdNodes.find(n => n.id === id) || null;
  h.context.document.createElement = tag => {
    const n = makeNode('', tag.toUpperCase());
    Object.defineProperty(n, 'id', {
      get() { return this._id || ''; },
      set(v) { this._id = v; if (v) els[v] = this; }
    });
    createdNodes.push(n);
    return n;
  };

  h.api.selectEpicNote('note-top-up-denial-customer');
  assert.ok(els['dyn-field-0'], 'Y/N/NA verification select exists');
  assert.equal(els['dyn-field-0'].tagName, 'SELECT');
  assert.ok(els['dyn-field-1'], 'Top Up Qualification Amount input exists');
  assert.ok(els['dyn-field-2'], 'Reason Top Up was Declined input exists');
  assert.equal(els['dyn-field-3'], undefined, 'Redundant extra input must not exist');
  assert.equal(
    createdNodes.some(n => /if able to obtain/i.test(String(n.placeholder || n.innerHTML || n.textContent || ''))),
    false,
    'No if able to obtain label or input should be rendered'
  );

  els['dyn-field-0'].value = 'Y';
  fire(els['dyn-field-0'], 'change');
  els['dyn-field-1'].value = '$500.00';
  fire(els['dyn-field-1'], 'input');
  els['dyn-field-2'].value = 'Rates too high';
  fire(els['dyn-field-2'], 'input');

  assert.doesNotMatch(els['note-output'].value, /if able to obtain/i);
  assert.match(els['note-output'].value, /Customer was offered additional funds of: \$500\.00/);
  assert.match(els['note-output'].value, /Customer declined the additional funds offer due to: Rates too high/);
});

test('Interactive glassy sidebar renders 4 accordion groups, keeps all desk buttons, and toggles group state + pointer sheen', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../auth-admin.css'), 'utf8');
  const sidebarHtml = html.slice(html.indexOf('id="workspace-sidebar"'), html.indexOf('id="sidebar-backdrop"'));

  for (const groupKey of ['workspace', 'tools', 'reference', 'creator', 'account']) {
    assert.match(sidebarHtml, new RegExp(`data-sidebar-group="${groupKey}"`));
    assert.match(sidebarHtml, new RegExp(`data-sidebar-group-toggle="${groupKey}"`));
  }
  assert.equal((sidebarHtml.match(/class="sidebar-group-items"/g) || []).length, 5);
  for (const deskId of [
    'desk-home-btn', 'desk-phone-btn', 'desk-chat-btn', 'desk-brands-btn',
    'desk-payroll-btn', 'desk-bank-btn', 'desk-phonetics-btn',
    'desk-grammar-btn', 'desk-about-btn', 'desk-testimonials-btn',
    'desk-profile-btn', 'desk-updates-btn', 'desk-admin-btn'
  ]) {
    assert.ok(sidebarHtml.includes(`id="${deskId}"`), `Missing #${deskId} inside sidebar`);
  }

  assert.match(css, /backdrop-filter:\s*blur\(/);
  assert.match(css, /--glass-x/);
  assert.match(css, /--glass-y/);
  assert.match(css, /\.sidebar-group\.is-collapsed\s+\.sidebar-group-items/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);

  const mkClasses = () => {
    const set = new Set();
    return {
      add: (...cs) => cs.forEach(c => set.add(c)),
      remove: (...cs) => cs.forEach(c => set.delete(c)),
      contains: c => set.has(c),
      toggle: (c, f) => ((f === undefined ? !set.has(c) : f) ? (set.add(c), true) : (set.delete(c), false)),
    };
  };

  const makeGroup = key => {
    const groupAttrs = { 'data-sidebar-group': key };
    const btnAttrs = { 'data-sidebar-group-toggle': key, 'aria-expanded': 'true' };
    const clickHandlers = [];
    const group = {
      dataset: { sidebarGroup: key },
      classList: mkClasses(),
      getAttribute: k => groupAttrs[k],
    };
    const btn = {
      dataset: { sidebarGroupToggle: key },
      getAttribute: k => btnAttrs[k],
      setAttribute: (k, v) => { btnAttrs[k] = String(v); },
      closest: sel => (sel === '.sidebar-group' ? group : null),
      addEventListener: (name, fn) => { if (name === 'click') clickHandlers.push(fn); },
      click: () => clickHandlers.forEach(fn => fn()),
    };
    return { key, group, btn };
  };

  const groups = ['workspace', 'reference', 'creator', 'account'].map(makeGroup);
  const sidebarStyleVars = {};
  const sidebarListeners = {};
  const sidebarEl = {
    id: 'workspace-sidebar',
    dataset: {},
    style: { setProperty: (k, v) => { sidebarStyleVars[k] = String(v); } },
    getBoundingClientRect: () => ({ left: 10, top: 10, width: 232, height: 600 }),
    addEventListener: (name, fn) => { (sidebarListeners[name] ||= []).push(fn); },
  };

  const h = loadApp({ 'workspace-sidebar': sidebarEl });
  h.context.document.querySelectorAll = sel => (sel === '[data-sidebar-group-toggle]' ? groups.map(g => g.btn) : []);
  h.context.document.querySelector = sel => {
    const match = /data-sidebar-group="([^"]+)"/.exec(sel);
    return match ? groups.find(g => g.key === match[1])?.group || null : null;
  };
  h.context.window.matchMedia = () => ({ matches: false });

  h.api.initSidebarGlassAndAccordions();

  const ref = groups[1];
  assert.equal(ref.group.classList.contains('is-collapsed'), false);
  assert.equal(ref.btn.getAttribute('aria-expanded'), 'true');

  ref.btn.click();
  assert.equal(ref.group.classList.contains('is-collapsed'), true);
  assert.equal(ref.btn.getAttribute('aria-expanded'), 'false');
  assert.equal(h.stored['jp-workspace.sidebar-groups.v1'], '["reference"]');

  ref.btn.click();
  assert.equal(ref.group.classList.contains('is-collapsed'), false);
  assert.equal(ref.btn.getAttribute('aria-expanded'), 'true');
  assert.equal(h.stored['jp-workspace.sidebar-groups.v1'], '[]');

  sidebarListeners.pointermove?.forEach(fn => fn({ clientX: 84, clientY: 130 }));
  assert.equal(sidebarStyleVars['--glass-x'], '74px');
  assert.equal(sidebarStyleVars['--glass-y'], '120px');
  assert.equal(sidebarStyleVars['--glass-active'], '1');

  sidebarListeners.pointerleave?.forEach(fn => fn());
  assert.equal(sidebarStyleVars['--glass-active'], '0');
});

test('Chat Desk 1-click script dock renders slim pills, toggles Hide/Scripts(10), and supports custom hotkeys', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'chat-script-dock-shell',
    'chat-script-group-tabs',
    'chat-script-dock',
    'chat-script-dock-toggle',
    'chat-script-dock-toggle-label',
    'chat-script-compact-bar',
    'chat-script-compact-name',
    'chat-script-compact-expand',
    'chat-script-match-status',
    'chat-script-hotkey-status',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
  for (const g of ['all', 'payments', 'loans', 'wrapup']) {
    assert.match(html, new RegExp(`data-script-group="${g}"`));
  }

  const mkClasses = () => {
    const set = new Set();
    return {
      add: (...cs) => cs.forEach(c => c && set.add(c)),
      remove: (...cs) => cs.forEach(c => c && set.delete(c)),
      contains: c => set.has(c),
      toggle: (c, f) => ((f === undefined ? !set.has(c) : f) ? (set.add(c), true) : (set.delete(c), false)),
    };
  };

  const makeMockEl = (id, tagName = 'DIV') => {
    const attrs = {};
    const listeners = {};
    const node = {
      id,
      tagName,
      value: '',
      hidden: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      dataset: {},
      children: [],
      options: [],
      _className: '',
      classList: mkClasses(),
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(name, fn) { (listeners[name] ||= []).push(fn); },
      click() { (listeners.click || []).forEach(fn => fn()); },
      appendChild(child) {
        node.children.push(child);
        if (tagName === 'SELECT') node.options.push(child);
        return child;
      },
      replaceChildren(...next) {
        node.children.length = 0;
        if (tagName === 'SELECT') node.options.length = 0;
        next.forEach(c => node.appendChild(c));
      },
      querySelectorAll(sel) {
        if (sel === '[data-chat-script-id]') {
          return node.children.filter(c => Boolean(c.dataset?.chatScriptId));
        }
        return [];
      },
      querySelector() { return null; },
    };
    Object.defineProperty(node, 'className', {
      get() { return node._className; },
      set(v) {
        node._className = String(v || '');
        node.classList = mkClasses();
        node._className.split(/\s+/).filter(Boolean).forEach(c => node.classList.add(c));
      },
    });
    return node;
  };

  const groupTabs = ['all', 'payments', 'loans', 'wrapup'].map(groupKey => {
    const tab = makeMockEl('', 'BUTTON');
    tab.dataset.scriptGroup = groupKey;
    tab.setAttribute('data-script-group', groupKey);
    if (groupKey === 'all') tab.classList.add('active');
    return tab;
  });

  const customEls = {
    'chat-script-dock-shell': makeMockEl('chat-script-dock-shell'),
    'chat-script-dock': makeMockEl('chat-script-dock'),
    'chat-script-dock-toggle': makeMockEl('chat-script-dock-toggle', 'BUTTON'),
    'chat-script-dock-toggle-label': makeMockEl('chat-script-dock-toggle-label', 'SPAN'),
    'chat-script-dock-meta': makeMockEl('chat-script-dock-meta', 'DIV'),
    'chat-script-match-status': makeMockEl('chat-script-match-status', 'SPAN'),
    'chat-script-compact-icon': makeMockEl('chat-script-compact-icon', 'SPAN'),
    'chat-script-compact-name': makeMockEl('chat-script-compact-name', 'STRONG'),
    'chat-script-compact-type': makeMockEl('chat-script-compact-type', 'SPAN'),
    'chat-script-compact-hotkey': makeMockEl('chat-script-compact-hotkey', 'KBD'),
    'chat-canned-select': makeMockEl('chat-canned-select', 'SELECT'),
    'chat-canned-search': makeMockEl('chat-canned-search', 'INPUT'),
    'chat-canned-search-clear': makeMockEl('chat-canned-search-clear', 'BUTTON'),
    'chat-canned-empty': makeMockEl('chat-canned-empty'),
    'quote-pending-tab': makeMockEl('quote-pending-tab', 'BUTTON'),
    'quote-tab': makeMockEl('quote-tab', 'BUTTON'),
    'pay-tab': makeMockEl('pay-tab', 'BUTTON'),
  };

  const { api, context, stored, events } = loadApp(customEls);
  context.history = { replaceState() {}, pushState() {} };
  context.document.createElement = tag => makeMockEl('', tag.toUpperCase());

  const scripts = api.CHAT_CANNED_SCRIPTS;
  assert.equal(scripts.length, 11);
  const groupCounts = { payments: 0, loans: 0, wrapup: 0 };
  for (const s of scripts) {
    assert.ok(s.shortLabel && s.outputType && s.icon, `Missing UI metadata on ${s.id}`);
    groupCounts[s.group] += 1;
  }
  assert.deepEqual(groupCounts, { payments: 6, loans: 3, wrapup: 2 });

  api.renderChatScriptDock();
  const tiles = customEls['chat-script-dock'].children;
  assert.equal(tiles.length, 11, 'Dock must render all 11 slim pills');
  assert.equal(tiles[0].children.length, 3, 'Each slim pill has icon, title, and hotkey badge only');

  const getHotkeyText = tile => tile.children[2]?.textContent || '';
  assert.deepEqual(
    tiles.map(getHotkeyText),
    ['Alt+1', 'Alt+2', 'Alt+3', 'Alt+4', 'Alt+5', 'Alt+6', 'Alt+7', 'Alt+8', 'Alt+9', 'Alt+0', 'Alt+Shift+1']
  );

  // Clicking Skip Payment tile updates active script and inline compact preview info
  const skipTile = tiles.find(t => t.dataset.chatScriptId === 'skip-payment');
  skipTile.click();
  assert.equal(customEls['chat-canned-select'].value, 'skip-payment');
  assert.equal(skipTile.getAttribute('aria-pressed'), 'true');
  assert.equal(customEls['chat-script-compact-name'].textContent, 'Skip Payment');
  assert.equal(customEls['chat-script-compact-type'].textContent, 'Courtesy + Note');
  assert.equal(customEls['chat-script-compact-hotkey'].textContent, 'Alt+8');

  // Filtering to Loans group renders 3 loan pills while preserving their true global Alt hotkeys
  const loansFiltered = scripts.filter(s => s.group === 'loans');
  api.renderChatScriptDock(loansFiltered);
  const loanTiles = customEls['chat-script-dock'].children;
  assert.deepEqual(
    loanTiles.map(t => t.dataset.chatScriptId),
    ['loan-transfers', 'loan-originations', 'top-up']
  );
  assert.deepEqual(loanTiles.map(getHotkeyText), ['Alt+3', 'Alt+4', 'Alt+6']);

  // Collapsible toggle hides full grid, switches to compact inline pill, and persists
  api.setChatDockCompact(true);
  assert.equal(customEls['chat-script-dock-shell'].classList.contains('is-compact'), true);
  assert.equal(customEls['chat-script-dock-toggle'].getAttribute('aria-expanded'), 'false');
  assert.equal(customEls['chat-script-dock-toggle-label'].textContent, 'Scripts (11)');
  assert.equal(stored['jp-workspace.chat-dock-compact.v1'], '1');

  api.setChatDockCompact(false);
  assert.equal(customEls['chat-script-dock-shell'].classList.contains('is-compact'), false);
  assert.equal(customEls['chat-script-dock-toggle'].getAttribute('aria-expanded'), 'true');
  assert.equal(customEls['chat-script-dock-toggle-label'].textContent, 'Hide');
  assert.equal(stored['jp-workspace.chat-dock-compact.v1'], '0');
  assert.equal(groupTabs.length, 4);

  // Custom hotkey formatting, validation, conflict deduplication, and clearing
  assert.equal(api.formatHotkeyFromEvent({ altKey: true, key: 'p', code: 'KeyP' }), 'Alt+P');
  assert.equal(api.formatHotkeyFromEvent({ altKey: true, shiftKey: true, key: 'S', code: 'KeyS' }), 'Alt+Shift+S');
  assert.equal(api.formatHotkeyFromEvent({ ctrlKey: true, shiftKey: true, key: 'm', code: 'KeyM' }), 'Ctrl+Shift+M');
  assert.equal(api.formatHotkeyFromEvent({ key: 'F4', code: 'F4' }), 'F4');
  assert.equal(api.formatHotkeyFromEvent({ altKey: true, key: 'q', code: 'KeyQ' }), '', 'Alt+Q reserved for Quick-Fill');
  assert.equal(api.formatHotkeyFromEvent({ ctrlKey: true, key: 'k', code: 'KeyK' }), '', 'Ctrl+K reserved for Command Palette');
  assert.equal(api.formatHotkeyFromEvent({ key: 'p', code: 'KeyP' }), '', 'Bare keys rejected');

  assert.equal(api.setChatScriptCustomHotkey('take-payment', 'Alt+P'), 'Alt+P');
  assert.equal(api.setChatScriptCustomHotkey('rescind', 'F4'), 'F4');
  assert.deepEqual(JSON.parse(stored['jp-workspace.chat-script-hotkeys.v1']), {
    'take-payment': 'Alt+P',
    rescind: 'F4',
  });

  // Assigning F4 to follow-up deduplicates from rescind and reverts rescind to Alt+5
  api.setChatScriptCustomHotkey('follow-up', 'F4');
  assert.equal(api.getChatScriptHotkeyLabel('follow-up'), 'F4');
  assert.equal(api.getChatScriptHotkeyLabel('rescind'), 'Alt+5');

  // Claiming Alt+1 on loan-transfers suppresses duplicate Alt+1 badge on slot-1 payoff-pif
  api.setChatScriptCustomHotkey('loan-transfers', 'Alt+1');
  assert.equal(api.getChatScriptHotkeyLabel('loan-transfers'), 'Alt+1');
  assert.equal(api.getChatScriptHotkeyLabel('payoff-pif'), '');
  assert.equal(api.clearChatScriptCustomHotkey('loan-transfers'), true);
  assert.equal(api.getChatScriptHotkeyLabel('payoff-pif'), 'Alt+1');
  assert.equal(api.getChatScriptHotkeyLabel('loan-transfers'), 'Alt+3');

  // Live keydown events trigger custom hotkeys inside Chat Desk
  api.routeTo('chat', 'payoff');
  let altPPrevented = false;
  events.keydown({
    altKey: true,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    key: 'p',
    code: 'KeyP',
    preventDefault() { altPPrevented = true; },
  });
  assert.equal(altPPrevented, true);
  assert.equal(customEls['chat-canned-select'].value, 'take-payment');

  let f4Prevented = false;
  events.keydown({
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    key: 'F4',
    code: 'F4',
    preventDefault() { f4Prevented = true; },
  });
  assert.equal(f4Prevented, true);
  assert.equal(customEls['chat-canned-select'].value, 'follow-up');
});

test('Chat Desk ACH Reinstatement Disclosure and updated Rescind Payment Disclosure generate exact scripts, notations, and 4-slot isolation', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'ach-reinstatement-view', 'ar-salutation', 'ar-name', 'ar-date', 'ar-dba',
    'ar-supervisor', 'ar-disclosure-read', 'ar-script-text', 'ar-notation-output',
    'copy-ar-script', 'copy-ar-notation', 'ar-notation-status'
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }

  const els = {};
  const makeEl = (id, value = '') => {
    const classes = new Set();
    els[id] = {
      id, value, textContent: '', disabled: false, hidden: false, open: false, dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      add() { },
      focus() { },
      setAttribute() { },
      addEventListener() { },
      options: [],
      replaceChildren() { this.options.length = 0; },
      appendChild(o) { this.options.push(o); }
    };
    return els[id];
  };

  for (const id of [
    'pay-brand', 'pay-phone', 'quote-view', 'pay-view', 'pending-pif-view',
    'loan-transfer-view', 'loan-origination-view', 'rescind-view', 'ach-reinstatement-view',
    'top-up-view', 'follow-up-view', 'skip-payment-view', 'take-payment-view', 'reschedule-payment-view',
    'payoff-mode-switcher', 'chat-canned-select',
    'ar-salutation', 'ar-name', 'ar-date', 'ar-dba', 'ar-supervisor', 'ar-disclosure-read',
    'ar-script-text', 'ar-notation-output', 'copy-ar-script', 'copy-ar-notation', 'ar-notation-status'
  ]) {
    makeEl(id);
  }
  els['pay-brand'].value = 'Minto Money';
  els['ar-view'] = els['ach-reinstatement-view'];

  const { api } = loadApp(els);

  // 1. ACH Reinstatement generates exact script & ACH REINSTATEMENT notation with MM/DD/YYYY date
  api.setChatActiveScript('ach-reinstatement');
  assert.equal(els['ach-reinstatement-view'].hidden, false);
  assert.equal(els['ar-dba'].value, 'Minto Money');
  assert.equal(els['ar-disclosure-read'].value, 'Y');
  assert.ok(els['ar-date'].value);
  assert.equal(els['copy-ar-script'].disabled, true);
  assert.equal(els['copy-ar-notation'].disabled, true);

  els['ar-salutation'].value = 'Mr.';
  els['ar-name'].value = 'John Doe';
  els['ar-date'].value = '2026-10-30';
  els['ar-supervisor'].value = 'Jane Supervisor';
  api.updateAchReinstatement();

  assert.equal(els['copy-ar-script'].disabled, false);
  assert.equal(els['copy-ar-notation'].disabled, false);
  assert.equal(
    els['ar-script-text'].textContent,
    'You Mr. John Doe are authorizing Minto Money to reinstate the ACH payment method for automatic payments effective as of 10/30/2026. Please note, your full repayment schedule, including your payment dates and amounts will be available in your consumer loan schedule. Please confirm you are agreeing to Reinstate the ACH payment method for the duration of the loan. (wait for yes.)'
  );
  assert.deepEqual(els['ar-notation-output'].value.split('\n'), [
    'ACH REINSTATEMENT',
    'Customer requested to reinstate ACH Authorization on 10/30/2026',
    'Supervisor completed the reinstatement: Jane Supervisor',
    'ACH REINSTATMENT DISCLOSURE READ: Y'
  ]);

  // 2. 4-slot isolation keeps Chat 1 ACH Reinstatement separate from Chat 2
  api.switchChatSlot(1);
  assert.equal(els['ar-name'].value, '');
  assert.equal(els['ar-supervisor'].value, '');
  api.switchChatSlot(0);
  assert.equal(els['ar-name'].value, 'John Doe');
  assert.equal(els['ar-supervisor'].value, 'Jane Supervisor');

  // 3. Updated Rescind Payment Disclosure wording matches prompt verbatim
  const rescindScript = api.makeRescindScript({
    salutation: 'Mrs.',
    customerName: 'Jane Doe',
    amount: '$400.00',
    debitDate: '2026-11-04',
    authDate: '2026-10-30',
    dbaName: 'Minto Money',
    dbaPhone: '(844) 456-4686'
  });
  assert.equal(
    rescindScript.stage1,
    [
      'Mrs. Jane Doe, you are within the cancellation period of your loan, no interest will be applied. We will request to have the principal loan amount withdrawn within the next 3-business days. Please leave the funds available in your account. Upon receiving the retrieved funds, this account will be closed.',
      'You Mrs. Jane Doe have agreed to make a payment to Minto Money in the amount of $400.00 on 11/04/2026 via ACH using the bank account on file. You are authorizing this transaction on 10/30/2026. Do you agree to this payment? (Say yes.)'
    ].join('\n\n')
  );
  assert.equal(rescindScript.stage2, 'If you have any additional questions, please contact our customer care team at (844) 456-4686.');
  assert.doesNotMatch(rescindScript.stage1 + rescindScript.stage2, /ACH Payment Disclosure:/);
});


test('Session-Only Shift Scratchpad & Personal Tally works across Chat Desk and Phone Desk with zero persistence', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="topbar-scratchpad-btn"/);
  assert.match(html, /id="scratchpad-topbar-count"/);
  assert.match(html, /id="shift-scratchpad-drawer"/);
  assert.match(html, /id="shift-tally-grid"/);
  assert.match(html, /id="shift-scratchpad-input"/);
  assert.match(html, /id="shift-scratchpad-wipe-btn"/);

  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  assert.match(authAdminSrc, /JPShiftScratchpad\?\.clearAll\?\.\(\)/, 'logout must wipe Shift Scratchpad');

  const mkEl = (extra = {}) => {
    const listeners = {};
    const attrs = {};
    const classes = new Set();
    return {
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      attrs,
      classes,
      listeners,
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c); else classes.add(c);
          } else if (force) classes.add(c); else classes.delete(c);
        },
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => attrs[k] ?? null,
      addEventListener: (ev, fn) => {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev, payload = {}) {
        (listeners[ev] || []).forEach(fn => fn(payload));
      },
      focus() { this.focused = true; },
      ...extra,
    };
  };

  const els = {
    'topbar-scratchpad-btn': mkEl(),
    'scratchpad-topbar-count': mkEl({ hidden: true }),
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-scratchpad-close-btn': mkEl(),
    'shift-tally-total': mkEl(),
    'shift-tally-grid': mkEl(),
    'shift-tally-copy-btn': mkEl(),
    'shift-tally-reset-btn': mkEl(),
    'shift-scratchpad-input': mkEl(),
    'shift-scratchpad-meta': mkEl(),
    'shift-scratchpad-copy-btn': mkEl({ disabled: true }),
    'shift-scratchpad-wipe-btn': mkEl({ disabled: true }),
  };

  const { context, stored } = loadApp(els);
  const pad = context.JPShiftScratchpad;
  assert.ok(pad, 'JPShiftScratchpad should be exposed on globalThis');

  const storageKeysBefore = Object.keys(stored);

  // Open / close drawer state & ARIA
  assert.equal(els['shift-scratchpad-drawer'].hidden, true);
  pad.open();
  assert.equal(els['shift-scratchpad-drawer'].hidden, false);
  assert.equal(els['topbar-scratchpad-btn'].attrs['aria-expanded'], 'true');
  assert.equal(els['topbar-scratchpad-btn'].classes.has('active'), true);

  // Auto-tally from Chat Desk tools & Phone Desk EPIC notes
  pad.recordToolAction('pay-off');
  pad.recordToolAction('pay-off'); // deduped within 8s
  pad.recordToolAction('pif-quote');
  pad.recordToolAction('rescind');
  pad.recordNoteAction('note-skip-payment');
  pad.recordNoteAction('note-reschedule-payment');
  pad.recordNoteAction('note-loan-transfer');
  pad.recordNoteAction('note-general-inquiry');

  const counts = pad.getCounts();
  assert.equal(counts.payoff, 1);
  assert.equal(counts['pif-quote'], 1);
  assert.equal(counts.rescind, 1);
  assert.equal(counts.skip, 1);
  assert.equal(counts.reschedule, 1);
  assert.equal(counts.transfer, 1);
  assert.equal(counts.other, 1);
  assert.equal(els['shift-tally-total'].textContent, '7 handled');
  assert.equal(els['scratchpad-topbar-count'].textContent, '7');
  assert.equal(els['scratchpad-topbar-count'].hidden, false);
  assert.match(pad.buildRecapText(), /^Shift Recap: 7 handled \| Payoffs \/ PIF: 1/);

  // Scratchpad input stays strictly in-memory
  els['shift-scratchpad-input'].value = 'Caller wants Friday debit, confirm routing later';
  els['shift-scratchpad-input'].dispatch('input');
  assert.match(els['shift-scratchpad-meta'].textContent, /^7 words/);
  assert.equal(els['shift-scratchpad-copy-btn'].disabled, false);
  assert.equal(els['shift-scratchpad-wipe-btn'].disabled, false);
  assert.deepEqual(Object.keys(stored), storageKeysBefore, 'Scratchpad must never write to localStorage');

  // Next Customer (Wipe) clears pad without resetting tally
  pad.wipeScratchpad();
  assert.equal(els['shift-scratchpad-input'].value, '');
  assert.equal(els['shift-scratchpad-copy-btn'].disabled, true);
  assert.equal(els['shift-scratchpad-wipe-btn'].disabled, true);
  assert.equal(pad.getCounts().payoff, 1);

  // clearAll (used on logout) wipes pad, resets tallies, hides badge, and closes drawer
  pad.clearAll();
  assert.equal(els['shift-scratchpad-drawer'].hidden, true);
  assert.equal(els['shift-tally-total'].textContent, '0 handled');
  assert.equal(els['scratchpad-topbar-count'].hidden, true);
  assert.equal(pad.buildRecapText(), 'Shift Recap: 0 handled');
});


test('Shift Scratchpad AI Polish into EPIC Note and Personal Shift & Break Reminders work cleanly', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="shift-scratchpad-polish-btn"/);
  assert.match(html, /id="shift-polished-note-box"/);
  assert.match(html, /id="shift-polished-note-output"/);
  assert.match(html, /id="topbar-reminders-btn"/);
  assert.match(html, /id="shift-reminders-popover"/);
  assert.doesNotMatch(html, /class="shift-reminders-card"/, 'Break reminders must live in the topbar popover, not the scratchpad drawer');
  assert.match(html, /id="shift-rem-enabled"/);
  assert.match(html, /id="shift-rem-sound"/);
  assert.match(html, /id="shift-rem-start"/);
  assert.match(html, /id="shift-rem-progress-card"/);
  assert.match(html, /id="shift-week-strip"/);
  assert.match(html, /id="shift-rem-customize-btn"/);
  assert.match(html, /id="shift-rem-customize-panel"/);
  assert.match(html, /id="shift-rem-break1"/);
  assert.match(html, /id="shift-rem-lunch"/);
  assert.match(html, /id="shift-rem-break2"/);
  assert.match(html, /id="shift-rem-clockout"/);
  assert.match(html, /id="shift-reminder-toast"/);

  const mkEl = (extra = {}) => {
    const listeners = {};
    const attrs = {};
    const classes = new Set();
    return {
      hidden: false,
      disabled: false,
      checked: false,
      value: '',
      textContent: '',
      innerHTML: '',
      attrs,
      classes,
      listeners,
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c); else classes.add(c);
          } else if (force) classes.add(c); else classes.delete(c);
        },
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      removeAttribute: k => { delete attrs[k]; },
      getAttribute: k => attrs[k] ?? null,
      addEventListener: (ev, fn) => {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev, payload = {}) {
        (listeners[ev] || []).forEach(fn => fn(payload));
      },
      focus() {},
      ...extra,
    };
  };

  const els = {
    'topbar-scratchpad-btn': mkEl(),
    'scratchpad-topbar-count': mkEl({ hidden: true }),
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-scratchpad-close-btn': mkEl(),
    'shift-tally-total': mkEl(),
    'shift-tally-grid': mkEl(),
    'shift-tally-copy-btn': mkEl(),
    'shift-tally-reset-btn': mkEl(),
    'shift-scratchpad-input': mkEl(),
    'shift-scratchpad-meta': mkEl(),
    'shift-scratchpad-polish-btn': mkEl({ disabled: true }),
    'shift-scratchpad-copy-btn': mkEl({ disabled: true }),
    'shift-scratchpad-wipe-btn': mkEl({ disabled: true }),
    'shift-polished-note-box': mkEl({ hidden: true }),
    'shift-polished-note-output': mkEl(),
    'shift-polished-copy-btn': mkEl(),
    'shift-polished-close-btn': mkEl(),
    'shift-reminders-menu': mkEl(),
    'topbar-reminders-btn': mkEl(),
    'shift-reminders-popover': mkEl({ hidden: true }),
    'shift-reminders-close-btn': mkEl(),
    'shift-rem-customize-btn': mkEl(),
    'shift-rem-customize-panel': mkEl({ hidden: true }),
    'shift-widget-orb': mkEl(),
    'shift-widget-kicker': mkEl(),
    'shift-rem-status-text': mkEl(),
    'shift-week-strip': mkEl(),
    'shift-rem-progress-card': mkEl({ hidden: false }),
    'shift-rem-metric-kicker': mkEl(),
    'shift-rem-left-label': mkEl(),
    'shift-rem-total-sub': mkEl(),
    'shift-rem-pct-label': mkEl(),
    'shift-rem-progress-fill': mkEl({ style: {} }),
    'shift-rem-chips': mkEl(),
    'shift-rem-enabled': mkEl({ checked: false }),
    'shift-rem-sound': mkEl({ checked: true }),
    'shift-rem-tone': mkEl({ value: 'alarm' }),
    'shift-rem-start': mkEl(),
    'shift-rem-next-pill': mkEl(),
    'shift-rem-test-btn': mkEl(),
    'shift-rem-clear-btn': mkEl(),
    'shift-rem-break1': mkEl(),
    'shift-rem-lunch': mkEl(),
    'shift-rem-break2': mkEl(),
    'shift-rem-clockout': mkEl(),
    'shift-reminder-toast': mkEl({ hidden: true }),
    'shift-reminder-toast-title': mkEl(),
    'shift-reminder-toast-sub': mkEl(),
    'shift-reminder-snooze-btn': mkEl(),
    'shift-reminder-dismiss-btn': mkEl(),
  };

  const { context, stored } = loadApp(els);
  const pad = context.JPShiftScratchpad;
  assert.ok(pad);

  // 1) AI Polish into Note redacts PII before calling /api/ai-assist and clears on wipe
  let capturedBody = null;
  context.fetch = async (_url, init) => {
    capturedBody = JSON.parse(init.body || '{}');
    return {
      ok: true,
      json: async () => ({
        note: 'The customer requested a skip payment of $145. I confirmed the new payment date of 12/06.',
      }),
    };
  };

  els['shift-scratchpad-input'].value = 'Customer: John Smith, SSN ending in 9988, called abt fri pmt $145, wants skip to 12/06';
  els['shift-scratchpad-input'].dispatch('input');
  assert.equal(els['shift-scratchpad-polish-btn'].disabled, false);

  const polished = await pad.polishScratchpadIntoNote();
  assert.equal(capturedBody.action, 'scratchpad-note');
  assert.doesNotMatch(capturedBody.text, /John Smith|9988/);
  assert.match(polished, /\$145/);
  assert.equal(els['shift-polished-note-box'].hidden, false);
  assert.equal(els['shift-polished-note-output'].value, polished);

  pad.wipeScratchpad();
  assert.equal(els['shift-polished-note-box'].hidden, true);
  assert.equal(els['shift-polished-note-output'].value, '');

  // 2) Personal Shift & Break Reminders save locally, compute next countdown + total shift progress, and fire once per milestone
  pad.setReminderSchedule({
    enabled: true,
    sound: true,
    start: '08:00',
    break1: '10:15',
    lunch: '12:30',
    break2: '15:00',
    clockout: '17:00',
  });
  assert.ok(stored['jp_workspace_shift_reminders_v1'], 'Break times should save locally');

  const beforeBreak = new Date(2026, 10, 29, 9, 50, 0);
  const nextInfo = pad.getNextShiftReminder(beforeBreak);
  assert.equal(nextInfo.state, 'upcoming');
  assert.equal(nextInfo.text, 'Next: Break 1 in 25m');
  assert.equal(nextInfo.pillText, 'Break 1 \u00b7 25m');

  // Total shift countdown (08:00 to 17:00 = 9h; at 09:50 -> 7h 10m left, ~20%)
  const shiftCd = pad.getShiftCountdown(beforeBreak);
  assert.equal(shiftCd.configured, true);
  assert.equal(shiftCd.state, 'active');
  assert.equal(shiftCd.text, '7h 10m left in shift');
  assert.equal(shiftCd.pct, 20);

  // Overnight shift support (22:00 to 06:00; at 02:00 -> 4h left, 50%)
  pad.setReminderSchedule({ enabled: true, sound: false, start: '22:00', clockout: '06:00' });
  const overnightCd = pad.getShiftCountdown(new Date(2026, 10, 30, 2, 0, 0));
  assert.equal(overnightCd.text, '4h left in shift');
  assert.equal(overnightCd.pct, 50);

  // Restore day shift schedule (Mon-Fri workweek, Sat/Sun off)
  pad.setReminderSchedule({
    enabled: true,
    sound: true,
    tone: 'alarm',
    daysOff: [0, 6],
    start: '08:00',
    break1: '10:15',
    lunch: '12:30',
    break2: '15:00',
    clockout: '17:00',
  });

  // Customize panel toggles cleanly
  els['shift-rem-customize-btn'].dispatch('click');
  assert.equal(els['shift-rem-customize-panel'].hidden, false);
  els['shift-rem-customize-btn'].dispatch('click');
  assert.equal(els['shift-rem-customize-panel'].hidden, true);

  // Sunday (Nov 29, 2026) is a scheduled Day Off -> alarms auto-mute
  const sundayBreak = new Date(2026, 10, 29, 10, 15, 0);
  assert.equal(pad.isDayOff(sundayBreak), true);
  assert.equal(pad.checkDueShiftReminders(sundayBreak), null);
  assert.equal(els['shift-reminder-toast'].hidden, true);

  // Monday (Nov 30, 2026) is a workday -> break fires once
  const atBreak = new Date(2026, 10, 30, 10, 15, 0);
  assert.equal(pad.isDayOff(atBreak), false);
  const firedFirst = pad.checkDueShiftReminders(atBreak);
  assert.equal(firedFirst, 'break1');
  assert.equal(els['shift-reminder-toast'].hidden, false);
  assert.equal(els['shift-reminder-toast-title'].textContent, 'Break 1 Reminder');
  assert.equal(els['shift-reminder-toast-sub'].textContent, 'Scheduled for 10:15 AM');

  // Calling again in the same minute must not duplicate
  els['shift-reminder-dismiss-btn'].dispatch('click');
  assert.equal(els['shift-reminder-toast'].hidden, true);
  const firedSecond = pad.checkDueShiftReminders(atBreak);
  assert.equal(firedSecond, null);
  assert.equal(els['shift-reminder-toast'].hidden, true);

  // Toggling Monday to Day Off persists and mutes Monday
  pad.toggleDayOff(1);
  assert.equal(pad.isDayOff(atBreak), true);
});

test('EPIC Notes discovery uses one segmented shelf switcher (Quick Launch, Pinned, Recent, Team Most Used) with calm cards', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  // Markup: one tablist, four tabs wired to the existing shelf containers (no duplicate IDs)
  const heroStart = html.indexOf('id="notes-browse-hero"');
  const heroSlice = html.slice(heroStart, html.indexOf('id="notes-browse-grid"', heroStart));
  assert.match(heroSlice, /id="notes-shelf-tabs"[^>]*role="tablist"/);
  for (const [key, panel] of [['quick', 'notes-quick-picks'], ['pinned', 'notes-pinned-row'], ['recent', 'notes-recent-row'], ['trending', 'notes-trending-row']]) {
    assert.equal((html.match(new RegExp(`id="notes-shelf-tab-${key}"`, 'g')) || []).length, 1, `tab ${key} must exist once`);
    assert.match(heroSlice, new RegExp(`id="notes-shelf-tab-${key}"[^>]*role="tab"[^>]*data-shelf="${key}"[^>]*aria-controls="${panel}"`));
    assert.match(heroSlice, new RegExp(`id="${panel}"[^>]*role="tabpanel"`));
  }
  // Only the active shelf panel is visible; empty Recent stays hidden; grid breathes at 260px
  assert.match(style, /\.notes-browse-hero\s+\.notes-shelf-panel\s*\{[^}]*display:\s*none;/s);
  assert.match(style, /\.notes-browse-hero\[data-shelf="pinned"\]\s+#notes-pinned-row/);
  assert.match(style, /\.notes-smart-row\[hidden\]\s*\{[^}]*display:\s*none\s*!important;/s);
  assert.match(style, /\.notes-browse-card-title\s*\{[^}]*-webkit-line-clamp:\s*2;/s);
  assert.match(style, /\.notes-back-browse-btn\s*\{/);
  const cmdRowStart = html.indexOf('id="notes-command-top-row"');
  const cmdRowSlice = html.slice(cmdRowStart, html.indexOf('id="notes-cat-chips"', cmdRowStart));
  assert.ok(
    cmdRowSlice.indexOf('id="btn-notes-back-browse"') > 0 &&
    cmdRowSlice.indexOf('id="btn-notes-back-browse"') < cmdRowSlice.indexOf('id="notes-template-select"'),
    'Back to Notes button must sit prominently on the left before Active Template'
  );
  const appSrc = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
  assert.doesNotMatch(appSrc, /notes-browse-card-snippet/, 'Browse cards should stay compact title-only without body previews');

  const els = {};
  const makeNode = (id, tagName = 'DIV') => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id, tagName, value: '', hidden: false, textContent: '', innerHTML: '', className: '', dataset: {}, children: [], attrs, tabIndex: 0,
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false))
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      addEventListener() { }, scrollTo() { }, focus() { }, querySelector: () => null, querySelectorAll: () => [],
    };
    if (id) els[id] = node;
    return node;
  };
  for (const id of [
    'notes-browse-hero', 'notes-shelf-tabs', 'notes-shelf-tab-quick', 'notes-shelf-tab-pinned', 'notes-shelf-tab-recent',
    'notes-shelf-tab-trending', 'notes-shelf-pinned-count', 'notes-shelf-recent-count', 'notes-shelf-trending-text',
    'notes-pinned-row', 'notes-pinned-list', 'notes-recent-row', 'notes-recent-list', 'notes-trending-row',
    'notes-trending-label', 'notes-trending-list', 'notes-browse-view', 'notes-browse-grid', 'notes-browse-empty',
    'notes-browse-count', 'notes-template-select', 'notes-input-pane', 'notes-output-pane', 'btn-notes-back-browse',
    'note-pin-active-btn', 'note-pin-active-label', 'note-example', 'note-copy-title-top', 'note-reset'
  ]) makeNode(id);

  // Fresh agent (no pins, no saved shelf) lands on Quick Launch; Recent tab hidden while empty
  const h = loadApp(els);
  h.context.document.createElement = tag => makeNode('', tag.toUpperCase());
  h.api.renderNotesSmartStrips();
  assert.equal(h.api.getActiveNotesShelf(), 'quick');
  assert.equal(els['notes-browse-hero'].dataset.shelf, 'quick');
  assert.equal(els['notes-shelf-tab-quick'].getAttribute('aria-selected'), 'true');
  assert.equal(els['notes-shelf-tab-pinned'].getAttribute('aria-selected'), 'false');
  assert.equal(els['notes-shelf-tab-recent'].hidden, true);
  assert.equal(els['notes-shelf-trending-text'].textContent, 'Popular Starter');
  assert.equal(els['notes-trending-label'].textContent, 'Popular Starter:');

  // Pinning updates the Pinned count, floats pinned card to slot 1 of the browse grid, and persists shelf
  h.api.togglePinEpicNote('note-ghost-call');
  assert.equal(els['notes-shelf-pinned-count'].textContent, '1');
  assert.equal(els['notes-browse-grid'].children[0]?.dataset?.id, 'note-ghost-call', 'Pinned favorite must auto-arrange to the very first card in the browse grid');
  assert.equal(els['notes-browse-grid'].children[0]?.className, 'notes-browse-card is-pinned-card');
  assert.equal(h.api.setNotesShelf('pinned'), 'pinned');
  assert.equal(h.stored['jp-workspace.notes-shelf.v1'], 'pinned');
  assert.equal(els['notes-browse-hero'].dataset.shelf, 'pinned');
  assert.equal(els['notes-shelf-tab-pinned'].classList.contains('active'), true);
  assert.equal(els['notes-shelf-tab-pinned'].tabIndex, 0);
  assert.equal(els['notes-shelf-tab-quick'].tabIndex, -1);

  // Asking for an empty Recent shelf falls back safely; unknown shelves are ignored
  assert.equal(h.api.setNotesShelf('recent', { persist: false }), 'pinned');
  assert.equal(h.api.setNotesShelf('bogus'), 'pinned');

  // Recording usage reveals the Recent tab with its count and lets it be selected
  h.api.recordEpicNoteUsage('note-reschedule-payment');
  assert.equal(els['notes-shelf-tab-recent'].hidden, false);
  assert.equal(els['notes-shelf-recent-count'].textContent, '1');
  assert.equal(h.api.setNotesShelf('recent'), 'recent');

  // Live team counts relabel the trending tab
  h.api.applyTeamNoteCounts({ 'note-ach-reinstatement': 9 });
  assert.equal(els['notes-shelf-trending-text'].textContent, 'Team Most Used');
  assert.equal(h.api.setNotesShelf('trending'), 'trending');

  // Saved shelf restores on reload
  const reload = loadApp(els, { 'jp-workspace.notes-shelf.v1': 'trending' });
  reload.context.document.createElement = tag => makeNode('', tag.toUpperCase());
  reload.api.renderNotesSmartStrips();
  assert.equal(reload.api.getActiveNotesShelf(), 'trending');
});


test('Unified Hotkey Directory modal displays, filters, rebinds, prevents conflicts, and dispatches custom global shortcuts', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="statusbar-hotkeys-btn"/);
  assert.match(html, /id="topbar-hotkeys-btn"/);
  assert.match(html, /data-action="open-hotkeys"/);
  assert.match(html, /id="hotkey-directory-modal"/);
  assert.match(html, /id="hotkey-dir-search"/);
  assert.match(html, /id="hotkey-dir-tabs"/);
  assert.match(html, /id="hotkey-dir-list"/);

  const authApiSrc = fs.readFileSync(path.resolve(__dirname, '../api/auth.mjs'), 'utf8');
  assert.match(authApiSrc, /base\.globalHotkeys\s*=\s*cleanGlobal/, 'api/auth.mjs must sanitize and sync globalHotkeys');

  const mkEl = (extra = {}) => {
    const listeners = {};
    const attrs = {};
    const classes = new Set();
    return {
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      attrs,
      classes,
      listeners,
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c); else classes.add(c);
          } else if (force) classes.add(c); else classes.delete(c);
        },
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => attrs[k] ?? null,
      addEventListener: (ev, fn) => {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev, payload = {}) {
        (listeners[ev] || []).forEach(fn => fn(payload));
      },
      focus() {},
      querySelectorAll: () => [],
      ...extra,
    };
  };

  const els = {
    'topbar-scratchpad-btn': mkEl(),
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'topbar-reminders-btn': mkEl(),
    'shift-reminders-popover': mkEl({ hidden: true }),
    'statusbar-hotkeys-btn': mkEl(),
    'topbar-hotkeys-btn': mkEl(),
    'hotkey-directory-modal': mkEl({ hidden: true }),
    'hotkey-directory-backdrop': mkEl(),
    'hotkey-dir-close': mkEl(),
    'hotkey-dir-done': mkEl(),
    'hotkey-dir-reset-all': mkEl(),
    'hotkey-dir-search': mkEl(),
    'hotkey-dir-tabs': mkEl(),
    'hotkey-dir-status': mkEl({ hidden: true }),
    'hotkey-dir-list': mkEl(),
  };

  const { context, stored } = loadApp(els);
  const hk = context.JPHotkeyDirectory;
  assert.ok(hk, 'JPHotkeyDirectory should be exposed on globalThis');

  // Open modal via statusbar button and confirm unified items render
  els['statusbar-hotkeys-btn'].dispatch('click');
  assert.equal(els['hotkey-directory-modal'].hidden, false);
  assert.match(els['hotkey-dir-list'].innerHTML, /Shift Scratchpad/);
  assert.match(els['hotkey-dir-list'].innerHTML, /Shift Clock/);
  assert.match(els['hotkey-dir-list'].innerHTML, /Chat Script:/);
  hk.close();
  assert.equal(els['hotkey-directory-modal'].hidden, true);

  // Rebind Shift Scratchpad from Alt+S to F4 and verify live dispatch
  assert.equal(hk.getShortcut('toggle-scratchpad'), 'Alt+S');
  hk.setGlobalHotkey('toggle-scratchpad', 'F4');
  assert.equal(hk.getShortcut('toggle-scratchpad'), 'F4');
  assert.match(stored['jp-workspace.global-hotkeys.v1'] || '', /"toggle-scratchpad":"F4"/);

  let prevented = false;
  const firedF4 = hk.handleKeydown({ key: 'F4', code: 'F4', preventDefault: () => { prevented = true; } });
  assert.equal(firedF4, true);
  assert.equal(prevented, true);
  assert.equal(els['shift-scratchpad-drawer'].hidden, false, 'Custom F4 shortcut must open Shift Scratchpad');

  // Conflict guard: assigning F4 to Shift Clock clears it from Shift Scratchpad (restoring Alt+S)
  hk.setGlobalHotkey('toggle-reminders', 'F4');
  assert.equal(hk.getShortcut('toggle-reminders'), 'F4');
  assert.equal(hk.getShortcut('toggle-scratchpad'), 'Alt+S');

  // Reset all defaults restores Alt+B and Alt+S
  hk.resetAllHotkeys();
  assert.equal(hk.getShortcut('toggle-reminders'), 'Alt+B');
  assert.equal(hk.getShortcut('toggle-scratchpad'), 'Alt+S');
});


test('US Address Guide reference tool exposes sidebar item, #us-addresses public route, live USPS decoder, and filterable grid', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="desk-address-guide-btn"/);
  assert.match(html, /id="addressguideview"/);
  assert.match(html, /id="address-guide-input"/);
  assert.match(html, /id="address-guide-decoder"/);
  assert.match(html, /id="address-guide-grid"/);
  assert.match(html, /data-action="open-address-guide"/);

  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  assert.match(authAdminSrc, /PUBLIC_SECTIONS\s*=\s*new Set\([^)]*'address-guide'/);

  const mkEl = (extra = {}) => {
    const listeners = {};
    const attrs = {};
    const classes = new Set();
    return {
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      attrs,
      classes,
      listeners,
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c); else classes.add(c);
          } else if (force) classes.add(c); else classes.delete(c);
        },
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => attrs[k] ?? null,
      addEventListener: (ev, fn) => {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev, payload = {}) {
        (listeners[ev] || []).forEach(fn => fn(payload));
      },
      focus() {},
      querySelectorAll: () => [],
      ...extra,
    };
  };

  const els = {
    'addressguideview': mkEl({ hidden: true }),
    'desk-address-guide-btn': mkEl(),
    'address-guide-input': mkEl(),
    'address-guide-clear-btn': mkEl({ disabled: true }),
    'address-guide-decoder': mkEl(),
    'address-guide-tabs': mkEl(),
    'address-guide-count': mkEl(),
    'address-guide-grid': mkEl(),
  };

  const { context } = loadApp(els);
  const guide = context.JPAddressGuide;
  assert.ok(guide, 'JPAddressGuide should be exposed on globalThis');
  assert.equal(guide.items.length, 75);
  assert.match(els['address-guide-grid'].innerHTML, /Circle/);
  assert.match(els['address-guide-grid'].innerHTML, /Drive/);

  // Decode multi-token street address line
  const decoded = guide.decodeAddressLine('412 Oak Cir NE, Apt 3B');
  assert.deepEqual(
    Array.from(decoded, d => `${d.abbr}=${d.full}`),
    ['Cir=Circle', 'NE=Northeast', 'Apt=Apartment']
  );

  // Typing into input updates decoder chips and filters grid
  els['address-guide-input'].value = 'Dr';
  els['address-guide-input'].dispatch('input');
  assert.match(els['address-guide-decoder'].innerHTML, /Drive/);
  assert.equal(els['address-guide-clear-btn'].disabled, false);

  // Category filter switches cleanly
  els['address-guide-clear-btn'].dispatch('click');
  guide.setCategory('direction');
  assert.equal(els['address-guide-count'].textContent, '8 abbreviations');
});

test('Phone Desk Scripts JPPhoneScripts supports search, category filters, pinned favorites, stepper, and Show All', () => {
  const mkNode = (extra = {}) => {
    const listeners = {};
    const attrs = {};
    const classes = new Set();
    const children = [];
    const node = {
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      tabIndex: -1,
      parentNode: null,
      dataset: {},
      children,
      attrs,
      classes,
      listeners,
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c); else classes.add(c);
          } else if (force) classes.add(c); else classes.delete(c);
        },
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => attrs[k] ?? null,
      addEventListener: (ev, fn) => {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev, payload = {}) {
        (listeners[ev] || []).forEach(fn => fn({ preventDefault() {}, stopPropagation() {}, ...payload }));
      },
      appendChild(child) {
        if (child.parentNode && Array.isArray(child.parentNode.children)) {
          const idx = child.parentNode.children.indexOf(child);
          if (idx >= 0) child.parentNode.children.splice(idx, 1);
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel === '[data-script-row]' && cur.dataset?.scriptRow) return cur;
          if (sel === '.phone-scripts-search-box' && cur.classes?.has('phone-scripts-search-box')) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      querySelector(sel) {
        return this.querySelectorAll(sel)[0] || null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = n => {
          for (const ch of (n.children || [])) {
            const match =
              (sel === '[data-script-filter]' && ch.dataset?.scriptFilter) ||
              (sel === '[data-script-row]' && ch.dataset?.scriptRow) ||
              (sel === '.phone-scripts-group-count' && ch.classes?.has('phone-scripts-group-count'));
            if (match) out.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return out;
      },
      focus() {},
      select() {},
      ...extra,
    };
    return node;
  };

  const scriptDefs = [
    { key: 'terms-conditions', cat: 'loans', label: 'Terms and Conditions', text: 'amount financed APR loan terms' },
    { key: 'rescind-loan', cat: 'payments', label: 'Rescind a Loan', text: 'cancellation period principal loan amount ACH' },
    { key: 'denial', cat: 'denials', label: 'Denial Script', text: 'Adverse Action Notice unable to extend' },
  ];

  const pinnedList = mkNode({ dataset: {} });
  const pinnedGroup = mkNode({ dataset: { scriptGroup: 'pinned' }, hidden: true });
  pinnedGroup.appendChild(pinnedList);

  const groupLists = {};
  const groups = [pinnedGroup];
  for (const cat of ['loans', 'payments', 'denials']) {
    const gCount = mkNode();
    gCount.classList.add('phone-scripts-group-count');
    const gList = mkNode({ dataset: { scriptGroupList: cat } });
    const grp = mkNode({ dataset: { scriptGroup: cat } });
    grp.appendChild(gCount);
    grp.appendChild(gList);
    groupLists[cat] = gList;
    groups.push(grp);
  }

  const navRows = [];
  const navTabs = [];
  const pinBtns = [];
  const cards = [];

  scriptDefs.forEach((def, idx) => {
    const row = mkNode({ dataset: { scriptRow: def.key, scriptCat: def.cat, scriptOrder: String(idx) }, textContent: def.label });
    const tab = mkNode({ dataset: { scriptFilter: def.key, scriptCat: def.cat }, textContent: def.label });
    const pinBtn = mkNode({ dataset: { pinScript: def.key } });
    row.appendChild(tab);
    row.appendChild(pinBtn);
    groupLists[def.cat].appendChild(row);
    navRows.push(row);
    navTabs.push(tab);
    pinBtns.push(pinBtn);

    const card = mkNode({ dataset: { scriptCard: def.key, scriptCat: def.cat }, textContent: def.text, hidden: idx !== 0 });
    card.setAttribute('aria-label', def.label);
    cards.push(card);
  });

  const searchBox = mkNode();
  searchBox.classList.add('phone-scripts-search-box');
  const searchInput = mkNode();
  searchBox.appendChild(searchInput);

  const els = {
    'scriptsview': mkNode({ hidden: false }),
    'phone-scripts-shell': mkNode({ dataset: { scriptSize: 'standard' } }),
    'phone-scripts-live-status': mkNode(),
    'phone-scripts-count-badge': mkNode(),
    'phone-scripts-search': searchInput,
    'phone-scripts-search-clear': mkNode({ hidden: true }),
    'phone-scripts-view-all-btn': mkNode(),
    'phone-scripts-pinned-count': mkNode(),
    'phone-scripts-pinned-group': pinnedGroup,
    'phone-scripts-pinned-list': pinnedList,
    'phone-scripts-pinned-group-count': mkNode(),
    'phone-scripts-empty': mkNode({ hidden: true }),
    'phone-scripts-empty-title': mkNode(),
    'phone-scripts-empty-desc': mkNode(),
    'phone-scripts-empty-reset': mkNode(),
    'phone-scripts-stepper': mkNode(),
    'phone-scripts-prev-btn': mkNode(),
    'phone-scripts-next-btn': mkNode(),
    'phone-scripts-pos-label': mkNode(),
  };

  const catChips = ['all', 'pinned', 'loans', 'payments', 'denials'].map(c =>
    mkNode({ dataset: { scriptCatFilter: c } })
  );

  const selectorMap = {
    '#phone-scripts-cat-bar [data-script-cat-filter]': () => catChips,
    '#phone-scripts-filter-bar [data-script-group]': () => groups,
    '#phone-scripts-filter-bar [data-script-group-list]': () => Object.values(groupLists),
    '#phone-scripts-filter-bar [data-script-row]': () => navRows,
    '#phone-scripts-filter-bar [data-script-filter]': () => {
      const ordered = [];
      for (const g of groups) {
        ordered.push(...g.querySelectorAll('[data-script-filter]'));
      }
      return ordered;
    },
    '#phone-scripts-grid [data-script-card]': () => cards,
    '#phone-scripts-size-group [data-script-size]': () => [],
    '#scriptsview [data-pin-script]': () => pinBtns,
    '#phone-scripts-cat-bar [data-cat-count]': () => [],
    '#scriptsview .phone-script-body p': () => [],
    '#scriptsview [data-copy-script]': () => [],
  };

  const { context } = loadApp(els, null, {
    querySelectorAll(sel) {
      return selectorMap[sel] ? selectorMap[sel]() : [];
    },
  });

  const ps = context.JPPhoneScripts;
  assert.ok(ps, 'JPPhoneScripts should be exposed on window');
  assert.equal(ps.getState().visibleCount, 3);
  assert.equal(els['phone-scripts-count-badge'].textContent, '3 scripts');
  assert.equal(els['phone-scripts-pos-label'].textContent, '1 of 3');

  // Search full-text body phrase inside Rescind a Loan
  ps.setSearch('cancellation period');
  assert.equal(ps.getState().visibleCount, 1);
  assert.equal(ps.getState().activeScriptKey, 'rescind-loan');
  assert.equal(cards[1].hidden, false);
  assert.equal(cards[0].hidden, true);
  assert.equal(els['phone-scripts-count-badge'].textContent, '1 of 3 scripts');

  // Empty search state triggers cleanly and resets
  ps.setSearch('nonexistent-xyz');
  assert.equal(ps.getState().visibleCount, 0);
  assert.equal(els['phone-scripts-empty'].hidden, false);
  els['phone-scripts-empty-reset'].dispatch('click');
  assert.equal(ps.getState().visibleCount, 3);
  assert.equal(els['phone-scripts-empty'].hidden, true);

  // Pinning moves script into #phone-scripts-pinned-list and updates Pinned category
  ps.togglePin('rescind-loan');
  assert.equal(pinnedList.children.length, 1);
  assert.equal(pinnedList.children[0].dataset.scriptRow, 'rescind-loan');
  assert.equal(pinnedGroup.hidden, false);
  assert.equal(els['phone-scripts-pinned-count'].textContent, '1');

  ps.setCategory('pinned');
  assert.equal(ps.getState().visibleCount, 1);
  assert.equal(ps.getState().activeScriptKey, 'rescind-loan');

  // Show All mode shows all matching cards and hides stepper
  ps.setCategory('all');
  ps.toggleShowAll();
  assert.equal(ps.getState().showAllMode, true);
  assert.equal(els['phone-scripts-view-all-btn'].textContent, 'Focused View');
  assert.equal(els['phone-scripts-stepper'].hidden, true);
  assert.equal(cards.every(c => !c.hidden), true);

  // Stepper advances cleanly in Focused View
  ps.toggleShowAll();
  assert.equal(els['phone-scripts-stepper'].hidden, false);
  const beforeKey = ps.getState().activeScriptKey;
  ps.step(1);
  assert.notEqual(ps.getState().activeScriptKey, beforeKey);
});

test('Phone Desk Script-Note 1-click pairing, Active Brand Glance Bar, and optional non-blocking QA Micro-Checklist work cleanly', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="note-open-script-btn"/);
  assert.match(html, /id="note-qa-strip"/);
  assert.match(html, /id="note-qa-toggle-btn"/);
  assert.match(html, /id="phone-scripts-brand-bar"/);
  const renderedCards = require('../scripts.config.js').renderAllCardsHtml();
  assert.match(renderedCards, /data-open-epic-note="note-rescind-pending"/);
  assert.match(renderedCards, /data-open-epic-note="note-rescind-processed"/);
  assert.match(renderedCards, /data-open-epic-note="note-reschedule-payment"/);
  assert.match(renderedCards, /data-open-epic-note="note-denial"/);
  assert.match(renderedCards, /data-open-epic-note="note-top-up-agent-portal"/);
  assert.match(renderedCards, /data-open-epic-note="note-ghost-call"/);
  assert.match(renderedCards, /data-open-epic-note="note-ach-revoke-all-payments"/);

  const mkEl = (extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const listeners = {};
    return {
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      children: [],
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, f) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (f ? classes.add(c) : classes.delete(c))),
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => attrs[k] ?? null,
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch(ev, p = {}) { (listeners[ev] || []).forEach(fn => fn(p)); },
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren() { this.children.length = 0; },
      scrollTo() {},
      ...extra,
    };
  };

  const els = {
    'note-open-script-btn': mkEl({ hidden: true }),
    'note-open-script-label': mkEl(),
    'note-qa-strip': mkEl({ hidden: true }),
    'note-qa-items': mkEl(),
    'note-qa-count': mkEl(),
    'note-qa-toggle-btn': mkEl(),
    'phone-scripts-brand-dot': mkEl(),
    'phone-scripts-brand-dba': mkEl(),
    'phone-scripts-brand-phone': mkEl(),
    'phone-scripts-brand-chips': mkEl(),
    'phone-scripts-brand-copy': mkEl(),
    'notes-browse-view': mkEl(),
    'notes-input-pane': mkEl(),
    'notes-output-pane': mkEl(),
    'notes-pif-form': mkEl(),
    'notes-dynamic-form': mkEl(),
    'copy-note': mkEl(),
  };

  const { api, context, stored } = loadApp(els, null, {
    createElement: () => mkEl(),
  });

  // Pairing lookups
  assert.equal(api.getPairedScriptForNote('note-rescind-pending').scriptKey, 'rescind-loan');
  assert.equal(api.getPairedScriptForNote('note-rescind-processed').scriptKey, 'rescind-loan');
  assert.equal(api.getPairedScriptForNote('note-reschedule-payment').scriptKey, 'reschedule-payment');
  assert.equal(api.getPairedScriptForNote('note-denial').scriptKey, 'denial');
  assert.equal(api.getPairedScriptForNote('note-top-up-agent-portal').scriptKey, 'top-up');
  assert.equal(api.getPairedScriptForNote('note-ghost-call').scriptKey, 'ghost');
  assert.equal(api.getPairedScriptForNote('note-ach-revoke-all-payments').scriptKey, 'ach-revoke');
  assert.equal(api.getPairedScriptForNote('note-additional-notes'), null);

  // Active Brand Glance Bar updates DBA & phone
  context.JPPhoneScripts.setActiveBrand('Birch Lending');
  assert.equal(els['phone-scripts-brand-dba'].textContent, 'Birch Lending');
  assert.equal(els['phone-scripts-brand-phone'].textContent, '(833) 742-4724');
  assert.equal(stored['jp-workspace.active-phone-brand.v1'], 'Birch Lending');

  // QA Micro-Checklist appears on high-risk notes, stays non-blocking, and toggles hide cleanly
  assert.equal(api.getQaChecklistForNote('note-pay-in-full').length, 3);
  assert.equal(api.getQaChecklistForNote('note-rescind-pending').length, 3);
  assert.equal(api.getQaChecklistForNote('note-loan-origination').length, 3);
  assert.equal(api.getQaChecklistForNote('note-top-up-agent-portal').length, 3);
  assert.equal(api.getQaChecklistForNote('note-ghost-call').length, 0);

  api.selectEpicNote('note-rescind-pending');
  assert.equal(els['note-open-script-btn'].hidden, false);
  assert.equal(els['note-open-script-btn'].dataset.targetScript, 'rescind-loan');
  assert.equal(els['note-qa-strip'].hidden, false);
  assert.equal(els['note-qa-items'].children.length, 3);
  assert.equal(els['note-qa-count'].textContent, '0/3');

  // Toggle hide persists in localStorage
  els['note-qa-toggle-btn'].dispatch('click');
  assert.equal(stored['jp-workspace.qa-checklist.v1'], 'hidden');
  assert.equal(els['note-qa-items'].hidden, true);
  assert.equal(els['note-qa-toggle-btn'].textContent, 'Show QA Check');

  // Non-QA note hides QA strip and non-paired note hides Read Script button
  api.selectEpicNote('note-additional-notes');
  assert.equal(els['note-qa-strip'].hidden, true);
  assert.equal(els['note-open-script-btn'].hidden, true);
});

test('US State, Area Code & Local Time Lookup resolves all 51 jurisdictions, 14 restricted states, Arizona/Hawaii DST, and TCPA hours', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="desk-state-lookup-btn"/);
  assert.match(html, /id="statelookupview"/);
  assert.match(html, /id="state-lookup-input"/);
  assert.match(html, /data-action="open-state-lookup"/);

  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  assert.doesNotMatch(authAdminSrc, /PUBLIC_SECTIONS\s*=\s*new Set\([^)]*'state-lookup'/, 'State lookup contains company lending restrictions and must require sign-in');

  const { context } = loadApp();
  const sl = context.JPStateLookup;
  assert.ok(sl, 'JPStateLookup should be exposed on globalThis');
  assert.equal(sl.STATES.length, 51, '50 states + DC');
  const restrictedCodes = sl.STATES.filter(s => s.restricted).map(s => s.code).sort();
  assert.deepEqual(
    Array.from(restrictedCodes),
    ['AK', 'AR', 'CT', 'DC', 'GA', 'IL', 'MD', 'MN', 'NJ', 'NY', 'PA', 'VA', 'VT', 'WV']
  );

  // Area code lookups including formatted phone numbers
  const mn = sl.lookup('612', new Date('2026-07-15T17:00:00Z'));
  assert.equal(mn.state.code, 'MN');
  assert.equal(mn.state.restricted, true);
  assert.equal(mn.areaCode, '612');
  assert.equal(mn.clock.withinTcpa, true);

  const gaFromPhone = sl.lookup('(404) 555-0199', new Date('2026-07-15T17:00:00Z'));
  assert.equal(gaFromPhone.state.code, 'GA');
  assert.equal(gaFromPhone.state.restricted, true);

  // Arizona stays MST year-round (UTC-7 even in July -> 17:00Z = 10:00 AM MST)
  const az = sl.lookup('602', new Date('2026-07-15T17:00:00Z'));
  assert.equal(az.state.code, 'AZ');
  assert.equal(az.state.restricted, false);
  assert.equal(az.clock.tz, 'America/Phoenix');
  assert.equal(az.clock.hour24, 10);

  // Hawaii stays HST year-round (UTC-10 -> 15:30Z = 5:30 AM HST, outside TCPA 8 AM - 9 PM)
  const hiEarly = sl.lookup('808', new Date('2026-07-15T15:30:00Z'));
  assert.equal(hiEarly.state.code, 'HI');
  assert.equal(hiEarly.state.restricted, false);
  assert.equal(hiEarly.clock.tz, 'Pacific/Honolulu');
  assert.equal(hiEarly.clock.withinTcpa, false);

  // State name lookup works cleanly
  const va = sl.lookup('Virginia', new Date('2026-07-15T17:00:00Z'));
  assert.equal(va.state.code, 'VA');
  assert.equal(va.state.restricted, true);
});

test('Zero-PII Agent Warmup & Hard Scenario Drill generates paraphrased questions, scores streaks, and tracks missed review without PII', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.match(html, /id="desk-drill-btn"/);
  assert.match(html, /id="drillview"/);
  assert.match(html, /id="drill-start-btn"/);
  assert.match(html, /data-action="open-drill"/);

  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  assert.match(authAdminSrc, /PUBLIC_SECTIONS\s*=\s*new Set\([^)]*'drill'/);

  const { context, stored } = loadApp();
  const drill = context.JPAgentDrill;
  assert.ok(drill, 'JPAgentDrill should be exposed on globalThis');
  assert.ok(drill.HARD_SCENARIO_BANK.length >= 16, 'At least 16 paraphrased hard scenarios');
  assert.ok(drill.HARD_SCENARIO_BANK.every(s => Array.isArray(s.prompts) && s.prompts.length >= 2), 'Every scenario has multiple paraphrased prompt variants');

  // Verify every topic builds a valid shuffled deck with 4 choices
  for (const topic of ['mixed', 'scenarios', 'addresses', 'states', 'brands', 'phonetics']) {
    const deck = drill.generateDrillDeck(topic);
    assert.ok(deck.length >= 8, `Topic ${topic} should have >= 8 questions`);
    assert.ok(deck.every(q => q.options.length === 4 && q.correctIdx >= 0 && q.correctIdx < 4 && q.why));
  }

  // Run an untimed practice session: 1 correct + 1 wrong -> finishes with personal best persisted (numeric only)
  drill.start('scenarios', 'practice');
  let st = drill.getState();
  assert.equal(st.running, true);
  drill.answer(st.currentQuestion.correctIdx);
  assert.equal(drill.getState().score, 15);
  assert.equal(drill.getState().streak, 1);

  drill.next();
  st = drill.getState();
  const wrongIdx = (st.currentQuestion.correctIdx + 1) % 4;
  drill.answer(wrongIdx);
  assert.equal(drill.getState().streak, 0);
  assert.equal(drill.getState().missedCount, 1);

  drill.finish();
  assert.equal(drill.getState().running, false);
  assert.equal(stored['jp-workspace.drill-best.v1'], '15');
});

test('Agent Warmup Drill removes area-code trivia, unlocks cute custom badges (8 PNG assets), caps public flex at 3, and renders Public Leaderboard', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  for (const id of [
    'drill-view-tabs', 'drill-lb-count', 'drill-badges-tab-count',
    'drill-leaderboard-panel', 'drill-lb-podium', 'drill-lb-self-card', 'drill-lb-list', 'drill-self-rank-pill',
    'drill-badges-panel', 'drill-equipped-count', 'drill-equipped-preview', 'drill-badges-grid',
    'drill-new-badges-banner', 'profile-drill-flex', 'member-drill-flex',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }

  let savedCloudPayloads = [];
  const mkEl = (extra = {}) => {
    const classes = new Set();
    const attrs = {};
    const listeners = {};
    return {
      hidden: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => attrs[k] ?? null,
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      querySelectorAll: () => [],
      replaceChildren() {},
      appendChild() {},
      ...extra,
    };
  };

  const els = {
    'drillview': mkEl({ hidden: false }),
    'drill-view-tabs': mkEl(),
    'drill-lb-count': mkEl(),
    'drill-badges-tab-count': mkEl(),
    'drill-play-panel': mkEl({ hidden: false }),
    'drill-leaderboard-panel': mkEl({ hidden: true }),
    'drill-badges-panel': mkEl({ hidden: true }),
    'drill-lb-subtitle': mkEl(),
    'drill-lb-podium': mkEl({ hidden: true }),
    'drill-lb-self-card': mkEl({ hidden: true }),
    'drill-lb-list': mkEl(),
    'drill-self-rank-pill': mkEl({ hidden: true }),
    'drill-lb-refresh-btn': mkEl(),
    'drill-equipped-count': mkEl(),
    'drill-equipped-preview': mkEl(),
    'drill-badges-grid': mkEl(),
    'drill-new-badges-banner': mkEl({ hidden: true }),
    'drill-new-badges-list': mkEl(),
    'drill-open-badges-btn': mkEl(),
    'drill-setup-card': mkEl({ hidden: false }),
    'drill-hud': mkEl({ hidden: true }),
    'drill-stage': mkEl({ hidden: true }),
    'drill-summary': mkEl({ hidden: true }),
    'drill-summary-stats': mkEl(),
  };

  const { context, stored } = loadApp(els);
  context.JPAuth = {
    isAuthenticated: () => true,
    saveWorkspacePrefs: payload => { savedCloudPayloads.push(payload); },
  };
  const drill = context.JPAgentDrill;
  assert.equal(drill.BADGE_CATALOG.length, 8);

  // Verify all 8 custom cute PNG assets exist on disk with valid PNG header
  for (const badge of drill.BADGE_CATALOG) {
    const assetPath = path.resolve(__dirname, '..', badge.icon);
    assert.ok(fs.existsSync(assetPath), `Badge PNG missing: ${badge.icon}`);
    const head = fs.readFileSync(assetPath).subarray(0, 4);
    assert.deepEqual(Array.from(head), [0x89, 0x50, 0x4e, 0x47], `Expected PNG magic bytes for ${badge.icon}`);
  }

  // Verify States & Time deck has ZERO area-code trivia questions and covers customer-stated state / DST / TCPA rules
  const stateDeck = drill.generateDrillDeck('states');
  assert.ok(stateDeck.length >= 8, 'States & Time deck should have >= 8 questions');
  for (const q of stateDeck) {
    assert.doesNotMatch(q.prompt, /area\s*code|\b404\b|\b678\b|\b612\b/i, `Area-code trivia must not appear in States & Time drill: ${q.prompt}`);
  }
  assert.ok(stateDeck.some(q => /Arizona/i.test(q.prompt)), 'Should include Arizona no-DST question');
  assert.ok(stateDeck.some(q => /restricted|do not lend|eligible|TCPA/i.test(q.prompt + ' ' + q.why)), 'Should test state lending eligibility or TCPA hours');

  // Complete a 5-question 100%-accuracy States & Time sprint -> unlocks First Spark, Hot Streak, Flawless Run, State Navigator
  drill.start('states', 'sprint');
  for (let i = 0; i < 5; i++) {
    const cur = drill.getState().currentQuestion;
    drill.answer(cur.correctIdx);
    if (i < 4) drill.next();
  }
  drill.finish();

  const statsAfter = drill.getStats();
  assert.ok(statsAfter.badges.includes('first-spark'), 'Should unlock first-spark');
  assert.ok(statsAfter.badges.includes('hot-streak'), 'Should unlock hot-streak');
  assert.ok(statsAfter.badges.includes('flawless-run'), 'Should unlock flawless-run');
  assert.ok(statsAfter.badges.includes('state-navigator'), 'Should unlock state-navigator');
  assert.equal(statsAfter.equippedBadges.length, 3, 'Auto-equips up to 3 public flex badges');
  assert.equal(els['drill-new-badges-banner'].hidden, false);
  assert.ok(savedCloudPayloads.some(p => p.drillStats && p.drillStats.totalRuns === 1), 'Syncs drillStats to cloud prefs');
  assert.ok(stored['jp-workspace.drill-stats.v1'], 'Persists drill stats locally');

  // Equipping a 4th unlocked badge rotates out the oldest to enforce max 3; locked badge rejected
  assert.equal(drill.toggleEquipBadge('century-club'), false, 'Locked badge cannot be flexed');
  const fourthUnlocked = statsAfter.badges.find(id => !statsAfter.equippedBadges.includes(id));
  assert.ok(fourthUnlocked);
  assert.equal(drill.toggleEquipBadge(fourthUnlocked), true);
  assert.equal(drill.getStats().equippedBadges.length, 3);
  assert.ok(drill.getStats().equippedBadges.includes(fourthUnlocked));
  assert.match(els['drill-badges-grid'].innerHTML, /Flexing Publicly/);
  assert.equal(els['drill-equipped-count'].textContent, 'Flexing 3 / 3');

  // Public Leaderboard renders ascending 3 -> 2 -> 1 staircase podium, floating self-status banner, and zero-padded 04+ crowned rows
  drill.switchView('leaderboard');
  assert.equal(els['drill-leaderboard-panel'].hidden, false);
  assert.equal(els['drill-play-panel'].hidden, true);
  drill.renderLeaderboardData({
    selfRank: 2,
    leaderboard: [
      { rank: 1, id: 'u1', publicName: 'Ace', avatarKey: 'cyber-shiba', agentType: 'phone', bestScore: 185, bestStreak: 9, bestAccuracy: 100, totalRuns: 12, totalCorrect: 80, badges: ['century-club'], equippedBadges: ['century-club'], isSelf: false },
      { rank: 2, id: 'u2', publicName: 'Minto Nova', avatarKey: 'clay-panda', agentType: 'both', bestScore: 145, bestStreak: 7, bestAccuracy: 94, totalRuns: 9, totalCorrect: 54, badges: ['sprint-ace', 'hot-streak'], equippedBadges: ['sprint-ace', 'hot-streak'], isSelf: true },
      { rank: 3, id: 'u3', publicName: 'Skye', avatarKey: 'anime-kitsune', agentType: 'chat', bestScore: 120, bestStreak: 6, bestAccuracy: 90, totalRuns: 6, totalCorrect: 36, badges: ['first-spark'], equippedBadges: ['first-spark'], isSelf: false },
      { rank: 4, id: 'u4', publicName: 'Kitsune Ops', avatarKey: 'anime-mage', agentType: 'phone', bestScore: 95, bestStreak: 5, bestAccuracy: 88, totalRuns: 5, totalCorrect: 28, badges: ['first-spark'], equippedBadges: ['first-spark'], isSelf: false },
    ],
  });
  assert.equal(els['drill-lb-count'].textContent, '4');
  assert.equal(els['drill-self-rank-pill'].hidden, false);
  assert.equal(els['drill-self-rank-pill'].textContent, 'Your Rank: #2');
  assert.equal(els['drill-lb-podium'].hidden, false);
  assert.equal(els['drill-lb-podium'].dataset.count, '3');
  assert.match(els['drill-lb-podium'].innerHTML, /assets\/badges\/century-club\.png/);
  const skyeIdx = els['drill-lb-podium'].innerHTML.indexOf('Skye');
  const novaIdx = els['drill-lb-podium'].innerHTML.indexOf('Minto Nova');
  const aceIdx = els['drill-lb-podium'].innerHTML.indexOf('Ace');
  assert.ok(skyeIdx > -1 && novaIdx > skyeIdx && aceIdx > novaIdx, 'Podium should ascend 3rd -> 2nd -> 1st left-to-right');
  assert.equal(els['drill-lb-self-card'].hidden, false);
  assert.match(els['drill-lb-self-card'].innerHTML, /Platinum/);
  assert.match(els['drill-lb-self-card'].innerHTML, /#2/);
  assert.match(els['drill-lb-list'].innerHTML, />04</);
  assert.match(els['drill-lb-list'].innerHTML, /Kitsune Ops/);
  assert.match(els['drill-lb-list'].innerHTML, /drill-lb-crown/);
});

test('Agent Warmup Drill prevents immediate repeats across runs, expands dynamic pools, rotates scenario prompts, and guarantees answer slot moves on revisit', () => {
  const { context } = loadApp();
  const drill = context.JPAgentDrill;

  // 1. Expanded unique decks across all topics + zero duplicate keys + zero triple consecutive identical answer slots
  const expectedMinSizes = {
    scenarios: 16,
    addresses: 20,
    states: 20,
    brands: 20,
    phonetics: 20,
    mixed: 40,
  };
  for (const [topic, minLen] of Object.entries(expectedMinSizes)) {
    const deck = drill.generateDrillDeck(topic);
    assert.ok(deck.length >= minLen, `Expected ${topic} deck >= ${minLen}, got ${deck.length}`);
    const keys = new Set(deck.map(q => q.key));
    assert.equal(keys.size, deck.length, `Topic ${topic} must have zero duplicate question keys inside one deck`);
    for (let i = 0; i < deck.length; i++) {
      assert.equal(new Set(deck[i].options).size, 4, `Question ${deck[i].key} must have 4 distinct options`);
      assert.equal(deck[i].options[deck[i].correctIdx], deck[i].correct);
      if (i >= 2) {
        const sameThree = deck[i].correctIdx === deck[i - 1].correctIdx && deck[i - 1].correctIdx === deck[i - 2].correctIdx;
        assert.equal(sameThree, false, `Topic ${topic} must not place correct answer in same slot 3x in a row`);
      }
    }
  }

  // 2. Cross-run anti-repeat: Run 2 prioritizes unseen questions instead of repeating Run 1 immediately
  drill.start('scenarios', 'practice');
  const run1Seen = new Map();
  for (let i = 0; i < 6; i++) {
    const q = drill.getState().currentQuestion;
    run1Seen.set(q.key, { correctIdx: q.correctIdx, prompt: q.prompt });
    drill.answer(q.correctIdx);
    if (i < 5) drill.next();
  }
  drill.finish();

  drill.start('scenarios', 'practice');
  const run2FirstSixKeys = [];
  for (let i = 0; i < 6; i++) {
    const q = drill.getState().currentQuestion;
    run2FirstSixKeys.push(q.key);
    assert.equal(run1Seen.has(q.key), false, `Run 2 opening question ${q.key} must not immediately repeat Run 1`);
    drill.answer(q.correctIdx);
    if (i < 5) drill.next();
  }

  drill.finish();

  // 3. Full wrap-around revisit: advance through all 16 scenarios + 16 wrapped scenarios in one untimed run
  const fresh = loadApp().context.JPAgentDrill;
  fresh.start('scenarios', 'practice');
  const pass1Order = [];
  const pass1Meta = new Map();
  for (let i = 0; i < 16; i++) {
    const q = fresh.getState().currentQuestion;
    assert.equal(pass1Meta.has(q.key), false, `Pass 1 must not repeat ${q.key} before exhausting all 16 scenarios`);
    pass1Order.push(q.key);
    pass1Meta.set(q.key, { correctIdx: q.correctIdx, prompt: q.prompt });
    fresh.answer(q.correctIdx);
    fresh.next();
  }

  const lastFivePass1 = new Set(pass1Order.slice(-5));
  for (let i = 0; i < 16; i++) {
    const q = fresh.getState().currentQuestion;
    const prev = pass1Meta.get(q.key);
    assert.ok(prev, `Pass 2 question ${q.key} should exist from pass 1`);
    if (i < 5) {
      assert.equal(lastFivePass1.has(q.key), false, `Refill opening question ${q.key} must not repeat last 5 questions`);
    }
    assert.notEqual(q.correctIdx, prev.correctIdx, `Revisited ${q.key} must place correct answer in a different position than previous ${prev.correctIdx}`);
    assert.notEqual(q.prompt, prev.prompt, `Revisited ${q.key} must rotate to an alternate paraphrased prompt wording`);
    fresh.answer(q.correctIdx);
    if (i < 15) fresh.next();
  }
  fresh.finish();
});

test('Tier 4 F1-F7: Shared-PC wipe, EPIC per-occurrence placeholders, overnight shift clock, brand fixes, slot isolation, formatter, address & state edge cases', async () => {
  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  assert.match(authAdminSrc, /JPWorkspaceWipeSession\?\.\(\{\s*resetDrillLocal:\s*true\s*\}\)/, 'logout and session eviction must invoke JPWorkspaceWipeSession');

  // 1) F2: Per-occurrence placeholders keep duplicate (Y/N) and (MM/DD/YY) completely independent while keeping Mil/BK/CCCS Y/N/NA unified
  const { context, api, els } = (() => {
    const createdNodes = [];
    const e = {};
    const listeners = {};
    const makeNode = (id, tagName = 'DIV', extra = {}) => {
      const classes = new Set();
      const attrs = {};
      const node = {
        id, tagName, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '',
        dataset: {}, children: [], style: {},
        classList: {
          add: (...cs) => cs.forEach(c => classes.add(c)),
          remove: (...cs) => cs.forEach(c => classes.delete(c)),
          contains: c => classes.has(c),
          toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false)),
        },
        setAttribute(k, v) { attrs[k] = String(v); },
        getAttribute(k) { return attrs[k]; },
        addEventListener(name, fn) { (listeners[node.id] ||= {})[name] = fn; },
        appendChild(c) { node.children.push(c); return c; },
        replaceChildren(...ns) { node.children.length = 0; node.children.push(...ns); },
        querySelector: () => null,
        querySelectorAll: () => [],
        scrollTo() { },
        focus() { e.focused = node; },
        add() { },
        ...extra,
      };
      if (id) e[id] = node;
      return node;
    };
    for (const id of [
      'notes-dynamic-form', 'notes-pif-form', 'notes-browse-view', 'notes-input-pane', 'notes-output-pane',
      'note-output', 'copy-note', 'copy-note-body', 'note-reset', 'note-ready-status', 'note-output-subject', 'note-line-count',
      'note-field-count', 'note-blocker-banner', 'note-structured-preview', 'note-progress-pill',
      'fmt-summary-box', 'fmt-summary-output', 'raw', 'output', 'pay-brand', 'pay-phone', 'pay-name',
      'qf-name', 'qf-last4', 'qf-amount', 'qf-pending-amount', 'qf-pay-date', 'qf-auth-date',
      'chat-quickfill-btn', 'chat-quickfill-clear-inline', 'chat-session-tabs',
      'phone-scripts-brand-dot', 'phone-scripts-brand-dba', 'phone-scripts-brand-phone', 'phone-scripts-brand-chips',
      'payroll-raw', 'grammar-input', 'grammar-output',
    ]) {
      makeNode(id, id === 'note-output' || id === 'fmt-summary-output' || id === 'raw' ? 'TEXTAREA' : 'DIV');
    }
    e['fmt-summary-box'].hidden = true;
    e['pay-brand'].value = 'Minto Money';
    const h = loadApp(e);
    h.context.document.getElementById = id => e[id] || createdNodes.find(n => n.id === id) || null;
    h.context.document.createElement = tag => {
      const n = makeNode('', tag.toUpperCase());
      Object.defineProperty(n, 'id', {
        get() { return this._id || ''; },
        set(v) { this._id = v; if (v) e[v] = this; },
      });
      createdNodes.push(n);
      return n;
    };
    return { context: h.context, api: h.api, els: e };
  })();

  // ACH REVOKE ALL PAYMENTS has 4 independent (Y/N) toggles + strict 3-option Payment Method dropdown
  const achNote = api.availableEpicNotes.find(n => n.id === 'note-ach-revoke-all-payments');
  const achPhs = api.parseTemplatePlaceholders(achNote.body);
  const achYnPhs = achPhs.filter(p => p.raw === '(Y/N)');
  assert.equal(achYnPhs.length, 4, 'ACH REVOKE must produce 4 independent (Y/N) controls');
  assert.equal(new Set(achYnPhs.map(p => p.key)).size, 4);
  let requestDay = 5; // Saturday, then Sunday and Monday.
  context.Date = class extends Date {
    constructor(...args) {
      super(...(args.length ? args : [2026, 11, requestDay]));
    }
  };
  let copiedNote;
  context.navigator = { clipboard: { writeText: async text => { copiedNote = text; } } };
  context.selectEpicNote(achNote.id);
  assert.equal(els['dyn-field-0'].readOnly, true);
  assert.equal(els['dyn-field-0'].value, '12/05/2026');
  els['note-reset'].onclick();
  assert.equal(els['dyn-field-0'].value, '12/05/2026');
  const achMethodSelect = els['dyn-field-3'];
  assert.ok(achMethodSelect, 'ACH REVOKE Payment Method control must render at index 3');
  assert.equal(achMethodSelect.tagName, 'SELECT', 'ACH REVOKE Payment Method must render as a dropdown');
  const achMethodOptions = (achMethodSelect.children || []).map(o => o.value).filter(Boolean);
  assert.deepEqual(achMethodOptions, ['Debit Card', 'Cashier Check', 'Money Order']);
  const methodPlaceholder = achPhs.find(p => p.raw === '(Insert New Payment Method Debit, CC, or Money Order)');
  api.setTemplateValue(achNote.id, methodPlaceholder.key, 'Cashier Check');
  api.setTemplateValue(achNote.id, achYnPhs[0].key, 'Y');
  api.setTemplateValue(achNote.id, achYnPhs[1].key, 'N');
  api.setTemplateValue(achNote.id, achYnPhs[2].key, 'Y');
  api.setTemplateValue(achNote.id, achYnPhs[3].key, 'N');
  context.updateDynamicNote(achNote);
  assert.match(els['note-output'].value, /for all Future Payments on 12\/05\/26/);
  assert.match(els['note-output'].value, /ACH Authorization has been Revoked: Y/);
  assert.match(els['note-output'].value, /Account Flagged as ACH Revocation: N/);
  assert.match(els['note-output'].value, /New Payment Method: Cashier Check/);
  assert.match(els['note-output'].value, /ACH REVOKE EMAIL SENT: Y/);
  assert.match(els['note-output'].value, /SUPERVISOR EMAILED: N/);
  requestDay = 6;
  await els['copy-note'].onclick();
  assert.match(copiedNote, /for all Future Payments on 12\/06\/26/);
  assert.equal(els['dyn-field-0'].value, '12/06/2026');
  requestDay = 7;
  await els['copy-note-body'].onclick();
  assert.match(copiedNote, /^Customer requested ACH Revocation for all Future Payments on 12\/07\/26/);
  assert.equal(els['dyn-field-0'].value, '12/07/2026');
  context.Date = Date;

  const verification = api.availableEpicNotes.find(n => n.id === 'note-customer-verification-cs');
  const verificationFields = api.parseTemplatePlaceholders(verification.body);
  const verificationValues = () => Array.from(verificationFields, p =>
    context.getPlaceholderTemplateValue(verification.id, p));
  const verificationRow = () => els['notes-dynamic-form'].children[0];
  const verificationToggle = (fieldIndex, choiceIndex) =>
    els['notes-dynamic-form'].children[1].children[fieldIndex].children[1].children[choiceIndex];
  const assertVerificationProgress = yesCount => {
    const [progress, action, status] = verificationRow().children;
    assert.equal(progress.children[0].textContent, `${yesCount} of 6 marked Yes`);
    assert.deepEqual(progress.children[1].children.map(segment => segment.classList.contains('is-filled')),
      Array.from({ length: 6 }, (_, i) => i < yesCount));
    assert.equal(action.getAttribute('aria-disabled'), String(yesCount === 6));
    assert.equal(status.getAttribute('role'), 'status');
  };
  context.selectEpicNote(verification.id);
  assert.deepEqual(verificationValues(), Array(6).fill(''));
  assertVerificationProgress(0);
  verificationToggle(0, 0).onclick();
  verificationToggle(1, 1).onclick();
  assertVerificationProgress(1);
  assert.deepEqual(verificationValues(), ['Y', 'N', '', '', '', '']);
  assert.equal(verificationToggle(2, 2).textContent, 'NA (Not Applicable)');
  verificationToggle(2, 2).onclick();
  assert.equal(verificationToggle(2, 2).getAttribute('aria-pressed'), 'true');
  assert.equal(verificationToggle(2, 1).getAttribute('aria-pressed'), 'false');
  assert.equal(els.focused, verificationToggle(2, 2));
  verificationToggle(2, 2).onclick();
  assert.equal(verificationValues()[2], '');
  assert.equal(els['copy-note'].disabled, true);

  const mixed = ['Y', 'Y', 'N', 'NA', 'NA', 'NA'];
  mixed.forEach((value, index) => {
    const choice = verificationToggle(index, ['Y', 'N', 'NA'].indexOf(value));
    if (choice.getAttribute('aria-pressed') !== 'true') choice.onclick();
  });
  assert.deepEqual(verificationValues(), mixed);
  assertVerificationProgress(2);
  assert.equal(els['copy-note'].disabled, false);
  assert.equal(els['copy-note-body'].disabled, false);
  const expectedLines = verification.body.split('\n').map((line, index) => line.replace('(Y/N)', mixed[index]));
  assert.deepEqual(els['note-output'].value.split('\n').filter(line => line.includes(': ')), expectedLines);
  await els['copy-note'].onclick();
  assert.deepEqual(copiedNote.split('\n').filter(line => line.includes(': ')), expectedLines);
  await els['copy-note-body'].onclick();
  assert.deepEqual(copiedNote.split('\n'), expectedLines);

  const action = els['note-set-all-yes'];
  action.onclick();
  assert.deepEqual(verificationValues(), Array(6).fill('Y'));
  assertVerificationProgress(6);
  assert.equal(els['note-set-all-yes'], action);
  assert.equal(els.focused, action);
  assert.equal(els['note-verification-status'].textContent, 'All 6 fields marked Yes.');
  assert.equal(els['note-output'].value.match(/: Y$/gm)?.length, 6);
  action.onclick();
  assertVerificationProgress(6);
  verificationToggle(0, 1).onclick();
  assertVerificationProgress(5);
  assert.deepEqual(verificationValues(), ['N', 'Y', 'Y', 'Y', 'Y', 'Y']);
  assert.equal(els['note-verification-status'].textContent, '');
  verificationToggle(0, 1).onclick();
  assertVerificationProgress(5);
  assert.deepEqual(verificationValues(), ['', 'Y', 'Y', 'Y', 'Y', 'Y']);
  action.onclick();
  assertVerificationProgress(6);
  els['note-reset'].onclick();
  assert.deepEqual(verificationValues(), Array(6).fill(''));
  assertVerificationProgress(0);
  context.selectEpicNote('note-lite-verify-stores-40-66');
  assert.equal(els['notes-dynamic-form'].children[0].className, 'form-group dynamic-placeholder-group');

  // LITE VERIFY keeps 2 distinct (MM/DD/YY) dates independent while unifying 3 Mil/BK/CCCS (Y/N/NA)
  const lvNote = api.availableEpicNotes.find(n => n.id === 'note-lite-verify-stores-40-66');
  const lvPhs = api.parseTemplatePlaceholders(lvNote.body);
  const lvDates = lvPhs.filter(p => p.raw === '(MM/DD/YY)');
  const lvYnna = lvPhs.filter(p => p.type === 'ynna');
  assert.equal(lvDates.length, 2, 'Lite Verify must keep Last and Next Direct Deposit dates separate');
  assert.notEqual(lvDates[0].key, lvDates[1].key);
  assert.equal(lvYnna.length, 1, 'Military/BK/Debt Consolidation Y/N/NA stays unified');

  // 2) F3: Overnight Shift Clock (21:00 -> 06:00, Sat/Sun off) handles midnight wrap + 5-min pre-warning
  const pad = context.JPShiftScratchpad;
  pad.setReminderSchedule({
    enabled: true, sound: false, tone: 'alarm', daysOff: [0, 6],
    start: '21:00', break1: '23:00', lunch: '01:00', break2: '03:30', clockout: '06:00',
  });
  // Friday 23:30 -> Next is Lunch at 01:00 (1h 30m), NOT "Done for today"
  const friLate = new Date(2026, 10, 27, 23, 30, 0); // Fri Nov 27, 2026
  const nextFriLate = pad.getNextShiftReminder(friLate);
  assert.equal(nextFriLate.state, 'upcoming');
  assert.equal(nextFriLate.slot.key, 'lunch');
  assert.equal(nextFriLate.diffMin, 90);
  // Saturday 00:55 AM (still Friday's overnight shift!) -> NOT Day Off, fires 5-min pre-warning for Lunch!
  const satEarly = new Date(2026, 10, 28, 0, 55, 0); // Sat Nov 28, 2026 00:55
  assert.equal(pad.isDayOff(satEarly), false, 'Post-midnight tail of Friday overnight shift must NOT flip to Day Off');
  const preKey = pad.checkDueShiftReminders(satEarly);
  assert.equal(preKey, 'pre5:lunch');
  // Saturday 08:00 AM (past shift end + buffer) -> Day Off!
  const satMorning = new Date(2026, 10, 28, 8, 0, 0);
  assert.equal(pad.isDayOff(satMorning), true);

  // 3) F4: Phone Scripts Brand Glance Bar uses primaryColor (never fallback var(--accent))
  const testBrand = 'Green Arrow Loans';
  const expectedBrandColor = context.getBrandQuickRef(testBrand).primaryColor;
  context.JPPhoneScripts?.setActiveBrand?.(testBrand);
  assert.equal(els['phone-scripts-brand-dot'].style.background, expectedBrandColor);
  assert.notEqual(els['phone-scripts-brand-dot'].style.background, 'var(--accent)');

  // 4) F5: 4-slot Chat AI Summary + Quick-Fill isolation, Global hotkey default collision guard, and Five9 3-speaker + disconnect formatter
  els['fmt-summary-output'].value = 'Slot 1 Summary';
  els['fmt-summary-box'].hidden = false;
  context.applyChatQuickFill({ name: 'Jane Doe', last4: '1234', amount: '$300.00' });
  api.switchChatSlot(1);
  assert.equal(els['fmt-summary-output'].value, '', 'Slot 2 must not inherit Slot 1 AI summary');
  assert.equal(els['fmt-summary-box'].hidden, true);
  assert.equal(els['qf-name'].value, '', 'Slot 2 must not inherit Slot 1 Quick-Fill name');
  api.switchChatSlot(0);
  assert.equal(els['fmt-summary-output'].value, 'Slot 1 Summary', 'Switching back to Slot 1 restores its AI summary');
  assert.equal(els['fmt-summary-box'].hidden, false);

  // Global hotkey collision guard blocks shadowing an active default shortcut (Alt+S = Shift Scratchpad)
  const blockedShadow = context.JPHotkeyDirectory.setGlobalHotkey('toggle-reminders', 'Alt+S');
  assert.equal(blockedShadow, '', 'Must block binding to another action active default shortcut');

  // Five9 formatter handles 3-speaker transfer and preserves disconnect notice when system=true
  const xferRaw = 'DCL Chat Campaign8:16 am\nJane Doe8:17 am\nPayment question\nAgent One8:18 am\nThank you for contacting us, transferring you now.\nAgent Two8:19 am\nHello, I am taking over your chat.\nAgent TwoThe customer may have been disconnected so your messages will not be received by the customer.';
  const xferParsed = context.parseTranscript(xferRaw);
  const xferRoles = context.detectTranscriptRoles(xferParsed);
  assert.equal(xferRoles.customer, 'Jane Doe');
  assert.equal(xferRoles.agent, 'Agent One');
  assert.deepEqual([...xferRoles.extraAgents], ['Agent Two']);
  const xferOut = context.formatTranscript(xferParsed, {
    customer: xferRoles.customer, agent: xferRoles.agent, extraAgents: xferRoles.extraAgents, label: 'Advice', system: true, timestamps: false,
  });
  assert.match(xferOut, /Advice: Hello, I am taking over your chat\./);
  assert.match(xferOut, /System: The customer may have been disconnected/);

  // 5) F7: Context-aware Address Guide (Miami FL != Floor, Fl 3 == Floor) & State Lookup Toll-Free / Territory
  const guide = context.JPAddressGuide;
  const miamiDecoded = guide.decodeAddressLine('123 Main St, Miami, FL 33101');
  assert.equal(miamiDecoded.some(d => d.abbr === 'Fl'), false, 'Miami, FL 33101 must not decode FL as Floor');
  const floorDecoded = guide.decodeAddressLine('123 Main St Fl 3');
  assert.equal(floorDecoded.some(d => d.abbr === 'Fl'), true, 'Fl 3 must still decode as Floor');
  const ctZipDecoded = guide.decodeAddressLine('45 Oak Rd, Hartford CT 06103');
  assert.equal(ctZipDecoded.some(d => d.abbr === 'Ct'), false, 'Hartford CT 06103 must not decode CT as Court');

  const stLookup = context.JPStateLookup;
  const tf = stLookup.lookup('800-555-0199');
  assert.equal(tf.matchType, 'toll-free');
  const pr = stLookup.lookup('787');
  assert.equal(pr.matchType, 'territory');
  assert.equal(pr.state.code, 'PR');
  assert.equal(pr.state.restricted, true);

  // 6) F1: Shared-PC Logout Wipe clears chat slots, copy history, payroll, grammar, EPIC stores, and isolates Drill user switch
  els['payroll-raw'].value = '11/01/26 PAYROLL $500.00';
  els['grammar-input'].value = 'draft text';
  context.JPWorkspaceCopyHistory.record('TEST', 'Sensitive note text');
  context.JPAgentDrill.hydrateStats({ bestScore: 220, badges: ['first-spark', 'century-club'], equippedBadges: ['century-club'] }, 'user-A');
  assert.equal(context.JPAgentDrill.getStats().bestScore, 220);

  context.JPWorkspaceWipeSession({ resetDrillLocal: true });
  assert.equal(els['fmt-summary-output'].value, '');
  assert.equal(els['payroll-raw'].value, '');
  assert.equal(els['grammar-input'].value, '');
  assert.equal(context.JPWorkspaceCopyHistory.getItems().length, 0);
  assert.equal(context.JPAgentDrill.getStats().bestScore, 0, 'Logout wipe must clear previous agent local Drill stats');

  // Switching directly from User A to User B without wipe also prevents cross-user Math.max bleed
  context.JPAgentDrill.hydrateStats({ bestScore: 190, badges: ['first-spark'] }, 'user-A');
  assert.equal(context.JPAgentDrill.getStats().bestScore, 190);
  context.JPAgentDrill.hydrateStats({ bestScore: 20, badges: [] }, 'user-B');
  assert.equal(context.JPAgentDrill.getStats().bestScore, 20, 'User B must not inherit User A local bestScore');
});

test('Pay in Full processing-date inputs use warm amber UI and helper instruction across Phone Desk and Chat Desk', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');

  // CSS rules for .epic-ach-red-label and .epic-ach-red-input use warm amber/yellow instead of #ef4444
  const achBlockMatch = css.match(/\.epic-ach-red-label\s*\{[\s\S]*?\.epic-ach-inline-meta\s*\{/);
  assert.ok(achBlockMatch, 'Missing .epic-ach-red-label CSS block');
  const achBlock = achBlockMatch[0];
  assert.match(achBlock, /#f5b942/);
  assert.match(achBlock, /#b45309/);
  assert.match(achBlock, /\.epic-ach-hint/);
  assert.doesNotMatch(achBlock, /#ef4444/i);

  // All 3 processing-date inputs include the amber helper instruction
  const hint = 'Enter the next processing date amount here to calculate the difference';
  for (const id of ['note-epicamount', 'pay-epicamount', 'pp-epicamount']) {
    const idx = html.indexOf(`id="${id}"`);
    assert.ok(idx !== -1, `Missing #${id} in index.html`);
    const snippet = html.slice(idx, idx + 450);
    assert.ok(snippet.includes(hint), `Missing helper instruction near #${id}`);
  }
});

test('Shift Scratchpad accesses Custom Scripts directly, inserts/copies items, and saves polished notes to Custom Scripts with PII masking', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const id of [
    'shift-pad-tab-pad', 'shift-pad-tab-custom', 'shift-custom-count-pill',
    'shift-pad-panel-pad', 'shift-pad-panel-custom', 'shift-custom-search',
    'shift-custom-open-full-btn', 'shift-custom-cat-chips', 'shift-custom-list',
    'shift-polished-save-custom-btn', 'shift-polished-save-panel', 'shift-polished-save-title',
    'shift-polished-save-category', 'shift-polished-save-folder', 'shift-polished-save-confirm-btn',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }

  const mkEl = (init = {}) => {
    const classes = new Set();
    const listeners = {};
    const el = {
      hidden: false,
      disabled: false,
      checked: false,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      children: [],
      attributes: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch: (ev, extra = {}) => { (listeners[ev] || []).forEach(fn => fn({ target: el, ...extra })); },
      setAttribute: (k, v) => { el.attributes[k] = String(v); },
      getAttribute: k => el.attributes[k] ?? null,
      appendChild: child => { el.children.push(child); return child; },
      replaceChildren: () => { el.children = []; },
      focus: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      ...init,
    };
    return el;
  };

  let routed = null;
  const els = {
    'topbar-scratchpad-btn': mkEl(),
    'scratchpad-topbar-count': mkEl({ hidden: true }),
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-scratchpad-close-btn': mkEl(),
    'shift-pad-tab-pad': mkEl({ classList: (() => { const s = new Set(['active']); return { add: c => s.add(c), remove: c => s.delete(c), contains: c => s.has(c), toggle: (c, f) => (f === undefined ? !s.has(c) : f) ? (s.add(c), true) : (s.delete(c), false) }; })() }),
    'shift-pad-tab-custom': mkEl(),
    'shift-custom-count-pill': mkEl({ textContent: '0' }),
    'shift-pad-panel-pad': mkEl({ hidden: false }),
    'shift-pad-panel-custom': mkEl({ hidden: true }),
    'shift-custom-search': mkEl(),
    'shift-custom-open-full-btn': mkEl(),
    'shift-custom-cat-chips': mkEl(),
    'shift-custom-list': mkEl(),
    'shift-tally-total': mkEl(),
    'shift-tally-grid': mkEl(),
    'shift-tally-copy-btn': mkEl(),
    'shift-tally-reset-btn': mkEl(),
    'shift-scratchpad-input': mkEl(),
    'shift-scratchpad-meta': mkEl(),
    'shift-scratchpad-polish-btn': mkEl({ disabled: true }),
    'shift-scratchpad-copy-btn': mkEl({ disabled: true }),
    'shift-scratchpad-wipe-btn': mkEl({ disabled: true }),
    'shift-polished-note-box': mkEl({ hidden: true }),
    'shift-polished-note-output': mkEl(),
    'shift-polished-save-custom-btn': mkEl(),
    'shift-polished-save-panel': mkEl({ hidden: true }),
    'shift-polished-save-title': mkEl(),
    'shift-polished-save-category': mkEl({ value: 'Script' }),
    'shift-polished-save-folder': mkEl({ value: '' }),
    'shift-polished-save-hint': mkEl(),
    'shift-polished-save-cancel-btn': mkEl(),
    'shift-polished-save-confirm-btn': mkEl(),
    'shift-polished-copy-btn': mkEl(),
    'shift-polished-close-btn': mkEl(),
  };

  const { context } = loadApp(els);
  context.JPWorkspaceRouter = {
    getCurrentDesk: () => 'phone',
    getCurrentSection: () => 'notes',
    routeTo: (d, s) => { routed = { desk: d, section: s }; },
  };

  const customApi = context.JPWorkspaceCustomNotes;
  const pad = context.JPShiftScratchpad;
  const initialCount = customApi.getItems().length;
  const folder = customApi.createFolder('Callback Scripts', null);
  const existing = customApi.addItem({
    title: 'Warm Transfer Opening',
    category: 'Script',
    folderId: folder.id,
    body: 'Thank you for holding. Connecting your call now.',
  });

  // 1) Switching to Custom Scripts tab renders existing scripts & updates badge count
  pad.setTab('custom');
  assert.equal(els['shift-pad-panel-pad'].hidden, true);
  assert.equal(els['shift-pad-panel-custom'].hidden, false);
  assert.equal(els['shift-custom-count-pill'].textContent, String(initialCount + 1));
  assert.match(els['shift-custom-list'].innerHTML, /Warm Transfer Opening/);
  assert.match(els['shift-custom-list'].innerHTML, /Folder: Callback Scripts/);

  // 2) "Use in Pad" inserts custom script into scratchpad textarea and switches back to Scratchpad tab
  els['shift-custom-list'].dispatch('click', {
    target: {
      closest: () => ({
        dataset: { padCustomAction: 'insert', customId: existing.id },
        getAttribute: () => null,
      }),
    },
  });
  assert.equal(els['shift-pad-panel-pad'].hidden, false);
  assert.equal(els['shift-scratchpad-input'].value, 'Thank you for holding. Connecting your call now.');

  // 3) "Open Full Tab" closes drawer and routes to custom-notes
  pad.open();
  assert.equal(els['shift-scratchpad-drawer'].hidden, false);
  els['shift-custom-open-full-btn'].dispatch('click');
  assert.equal(els['shift-scratchpad-drawer'].hidden, true);
  assert.deepEqual(routed, { desk: 'phone', section: 'custom-notes' });

  // 4) Saving a polished note masks PII, stores folderId & category, hides inline save panel, and refreshes Custom Scripts tab
  els['shift-polished-note-box'].hidden = false;
  els['shift-polished-note-output'].value = 'Customer: Jane Doe called about SSN ending in 4321 and $250.00 skip payment.';
  assert.equal(pad.openSavePolishedForm(), true);
  assert.equal(els['shift-polished-save-panel'].hidden, false);
  assert.match(els['shift-polished-save-folder'].innerHTML, /Callback Scripts/);

  const saved = pad.savePolishedToCustom({
    title: 'Skip Payment Polish Template',
    category: 'Script',
    folderId: folder.id,
  });
  assert.ok(saved);
  assert.equal(saved.title, 'Skip Payment Polish Template');
  assert.equal(saved.category, 'Script');
  assert.equal(saved.folderId, folder.id);
  assert.doesNotMatch(saved.body, /Jane Doe|4321/);
  assert.match(saved.body, /\[NAME\]/);
  assert.match(saved.body, /\$250\.00/);
  assert.equal(els['shift-polished-save-panel'].hidden, true);
  assert.equal(els['shift-custom-count-pill'].textContent, String(initialCount + 2));
  assert.match(els['shift-custom-list'].innerHTML, /Skip Payment Polish Template/);
});

test('Call Companion 3-tab drawer opens paired Phone Desk scripts side-by-side without forcing popup on EPIC Note selection', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const id of [
    'companion-script-ready-dot', 'shift-pad-tab-scripts', 'shift-scripts-matched-dot',
    'shift-pad-panel-scripts', 'companion-script-context', 'companion-script-context-text',
    'companion-script-return-paired-btn', 'companion-script-brand-bar', 'companion-script-brand-select',
    'companion-script-brand-phone', 'companion-script-brand-copy', 'companion-script-select',
    'companion-script-open-full-btn', 'companion-script-badge', 'companion-script-title',
    'companion-script-copy-btn', 'companion-script-body', 'note-ref-strip',
    'note-ref-divider', 'note-script-ref-group',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
  assert.match(html, /<h2>Call Companion<\/h2>/);
  assert.doesNotMatch(html, /\u2014|&mdash;/, 'Must not contain em dashes');

  const mkEl = (init = {}) => {
    const classes = new Set(init._classes || []);
    const listeners = {};
    const attrs = {};
    const el = {
      hidden: false,
      disabled: false,
      value: '',
      href: '',
      title: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      children: [],
      options: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch: (ev, extra = {}) => { (listeners[ev] || []).forEach(fn => fn({ target: el, ...extra })); },
      setAttribute: (k, v) => { attrs[k] = String(v); if (k === 'title') el.title = String(v); },
      getAttribute: k => attrs[k] ?? null,
      appendChild: child => { el.children.push(child); return child; },
      replaceChildren: () => { el.children = []; },
      focus: () => {},
      scrollTo: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      ...init,
    };
    return el;
  };

  const els = {
    'topbar-scratchpad-btn': mkEl(),
    'companion-script-ready-dot': mkEl({ hidden: true }),
    'scratchpad-topbar-count': mkEl({ hidden: true }),
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-scratchpad-close-btn': mkEl(),
    'shift-pad-tab-pad': mkEl({ _classes: ['active'] }),
    'shift-pad-tab-scripts': mkEl(),
    'shift-scripts-matched-dot': mkEl({ hidden: true }),
    'shift-pad-tab-custom': mkEl(),
    'shift-custom-count-pill': mkEl({ textContent: '0' }),
    'shift-pad-panel-pad': mkEl({ hidden: false }),
    'shift-pad-panel-scripts': mkEl({ hidden: true }),
    'shift-pad-panel-custom': mkEl({ hidden: true }),
    'companion-script-context': mkEl({ hidden: true }),
    'companion-script-context-text': mkEl(),
    'companion-script-return-paired-btn': mkEl({ hidden: true }),
    'companion-script-brand-dot': mkEl(),
    'companion-script-brand-select': mkEl(),
    'companion-script-brand-phone': mkEl(),
    'companion-script-brand-copy': mkEl(),
    'companion-script-select': mkEl(),
    'companion-script-open-full-btn': mkEl(),
    'companion-script-badge': mkEl(),
    'companion-script-title': mkEl(),
    'companion-script-copy-btn': mkEl(),
    'companion-script-body': mkEl(),
    'note-open-script-btn': mkEl({ hidden: true }),
    'note-open-script-label': mkEl(),
    'note-ref-strip': mkEl({ hidden: true }),
    'note-kb-row': mkEl({ hidden: true }),
    'note-kb-link': mkEl({ hidden: true }),
    'note-kb-na': mkEl({ hidden: true }),
    'note-ref-divider': mkEl({ hidden: true }),
    'note-script-ref-group': mkEl({ hidden: true }),
    'note-active-title-label': mkEl(),
    'note-qa-strip': mkEl({ hidden: true }),
    'note-qa-items': mkEl(),
    'note-qa-count': mkEl(),
    'note-qa-toggle-btn': mkEl(),
    'notes-browse-view': mkEl(),
    'notes-input-pane': mkEl(),
    'notes-output-pane': mkEl(),
    'notes-pif-form': mkEl(),
    'notes-dynamic-form': mkEl(),
    'copy-note': mkEl(),
    'phone-script-text-reschedule-payment': mkEl({
      innerHTML: '<p>Verbatim reschedule script for <strong class="phone-script-var">(Customer)</strong>.</p>',
    }),
    'phone-script-text-three-way-bank-call': mkEl({
      innerHTML: '<p>Step 1: Prepare customer for 3-Way Call.</p>',
    }),
  };

  const { api, context } = loadApp(els, null, {
    createElement: () => mkEl(),
  });

  // 1) Check 3-way pairing + Reschedule pairing
  assert.equal(api.getPairedScriptForNote('note-banking-verification-manual-3way').scriptKey, 'three-way-bank-call');
  assert.equal(api.getPairedScriptForNote('note-banking-verification-payment-3way').scriptKey, 'three-way-bank-call');

  // 2) Selecting RESCHEDULE PAYMENT reveals Reference Strip pill + topbar dot, does NOT force drawer open
  api.selectEpicNote('note-reschedule-payment');
  assert.equal(els['shift-scratchpad-drawer'].hidden, true, 'Drawer must stay closed until agent chooses to open it');
  assert.equal(els['note-ref-strip'].hidden, false);
  assert.equal(els['note-kb-row'].hidden, false);
  assert.equal(els['note-script-ref-group'].hidden, false);
  assert.equal(els['note-open-script-btn'].hidden, false);
  assert.equal(els['note-open-script-label'].textContent, 'Open Reschedule Payment');
  assert.equal(els['companion-script-ready-dot'].hidden, false);
  assert.equal(els['shift-scripts-matched-dot'].hidden, false);
  assert.equal(els['topbar-scratchpad-btn'].classList.contains('has-paired-script'), true);

  // 3) Clicking Open Reschedule Payment opens Call Companion straight to Scripts tab side-by-side
  els['note-open-script-btn'].dispatch('click');
  assert.equal(els['shift-scratchpad-drawer'].hidden, false);
  assert.equal(context.JPShiftScratchpad.getActiveTab(), 'scripts');
  assert.equal(els['shift-pad-panel-scripts'].hidden, false);
  assert.equal(els['shift-pad-panel-pad'].hidden, true);
  assert.equal(context.JPShiftScratchpad.getActiveScriptKey(), 'reschedule-payment');
  assert.equal(els['companion-script-title'].textContent, 'Reschedule Payment');
  assert.equal(els['companion-script-context'].hidden, false);
  assert.match(els['companion-script-body'].innerHTML, /have agreed to reschedule your payment due on/);

  // 4) Switching to another script inside the drawer reveals "Back to Reschedule Payment" quick-return button
  els['companion-script-select'].value = 'three-way-bank-call';
  els['companion-script-select'].dispatch('change');
  assert.equal(context.JPShiftScratchpad.getActiveScriptKey(), 'three-way-bank-call');
  assert.equal(els['companion-script-return-paired-btn'].hidden, false);
  assert.equal(els['companion-script-return-paired-btn'].textContent, 'Back to Reschedule Payment');

  // 5) Returning to browse grid clears the paired indicators cleanly
  api.returnToNotesBrowse();
  assert.equal(els['note-open-script-btn'].hidden, true);
  assert.equal(els['note-script-ref-group'].hidden, true);
  assert.equal(els['companion-script-ready-dot'].hidden, true);
  assert.equal(els['shift-scripts-matched-dot'].hidden, true);
  assert.equal(els['topbar-scratchpad-btn'].classList.contains('has-paired-script'), false);
});

test('Phone Desk Call Scripts include ACH/Debit Pay in Full Payment Disclosures and pair cleanly with PAY IN FULL EPIC Note', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /data-script-row="pay-in-full-disclosure"/);
  assert.match(html, /data-script-row="pay-in-full-pending-disclosure"/);
  const renderedCards = require('../scripts.config.js').renderAllCardsHtml();
  assert.match(renderedCards, /data-script-card="pay-in-full-disclosure"/);
  assert.match(renderedCards, /data-script-card="pay-in-full-pending-disclosure"/);
  assert.match(renderedCards, /ACH\/Debit Pay in Full Payment Disclosure/);
  assert.match(renderedCards, /ACH\/Debit Pay in Full \+ Pending Payment Disclosure/);
  assert.match(renderedCards, /currently a pending payment in the amount of/);
  assert.match(renderedCards, /processing may take up to 3 business days/);
  assert.match(renderedCards, /Offer ACH Payment Method:/);
  assert.match(renderedCards, /7-10 business days for your payment to reach the payment mailbox/);
  assert.match(renderedCards, /data-jump-script="pay-in-full-pending-disclosure"/);
  assert.match(renderedCards, /data-jump-script="pay-in-full-disclosure"/);
  assert.match(html, /id="phone-scripts-count-badge"[^>]*>19 scripts</);

  const { api } = loadApp({});
  assert.equal(api.getPairedScriptForNote('note-pay-in-full')?.scriptKey, 'pay-in-full-disclosure');
  assert.equal(api.getPairedScriptForNote('note-take-a-payment')?.scriptKey, 'single-payment-disclosure');
  assert.equal(api.getPairedScriptForNote('note-loan-transfer')?.scriptKey, 'loan-transfer');
});

test('Call Companion auto-fill toggle populates DBA Name and CS Phone Number dynamically in script reader and Copy Script output', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="companion-script-autofill-toggle"/);
  assert.match(html, /id="companion-script-autofill-status"/);

  const mkEl = (init = {}) => {
    const classes = new Set();
    const listeners = {};
    const el = {
      hidden: false,
      disabled: false,
      checked: true,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      options: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch: (ev, extra = {}) => { (listeners[ev] || []).forEach(fn => fn({ target: el, ...extra })); },
      setAttribute: () => {},
      getAttribute: () => null,
      focus: () => {},
      scrollTo: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      ...init,
    };
    return el;
  };

  let copiedText = '';
  const sampleHtml = '<p>Make a payment to <strong class="phone-script-var">(Insert DBA Name)</strong> or call <strong class="phone-script-var">(Insert DBA Customer Service Phone Number)</strong>.</p>';
  const samplePlainParagraph = {
    textContent: 'Make a payment to (Insert DBA Name) or call (Insert DBA Customer Service Phone Number).',
  };

  const els = {
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-pad-tab-pad': mkEl(),
    'shift-pad-tab-scripts': mkEl(),
    'shift-pad-tab-custom': mkEl(),
    'shift-pad-panel-pad': mkEl({ hidden: false }),
    'shift-pad-panel-scripts': mkEl({ hidden: true }),
    'shift-pad-panel-custom': mkEl({ hidden: true }),
    'companion-script-brand-dot': mkEl(),
    'companion-script-brand-select': mkEl({ value: 'Minto Money' }),
    'companion-script-brand-phone': mkEl(),
    'companion-script-select': mkEl(),
    'companion-script-badge': mkEl(),
    'companion-script-title': mkEl(),
    'companion-script-copy-btn': mkEl(),
    'companion-script-body': mkEl(),
    'companion-script-autofill-toggle': mkEl({ checked: true }),
    'companion-script-autofill-status': mkEl(),
    'phone-script-text-pay-in-full-disclosure': mkEl({
      innerHTML: sampleHtml,
      querySelectorAll: sel => (sel === 'p' ? [samplePlainParagraph] : []),
    }),
  };

  const { context, stored } = loadApp(els);
  context.navigator = {
    clipboard: {
      writeText: text => {
        copiedText = text;
        return Promise.resolve();
      },
    },
  };

  const pad = context.JPShiftScratchpad;
  assert.equal(pad.getAutoFillBrand(), true);

  // 1) Open pay-in-full-disclosure -> default Minto Money auto-fills both DBA and phone
  pad.openScript('pay-in-full-disclosure', { noteId: 'note-pay-in-full', noteTitle: 'PAY IN FULL' });
  assert.match(els['companion-script-body'].innerHTML, />Minto Money</);
  assert.match(els['companion-script-body'].innerHTML, />\(844\) 456-4686</);
  assert.equal(els['companion-script-autofill-status'].textContent, 'Synced (3)');
  assert.equal(els['companion-script-autofill-status'].classList.contains('is-active'), true);

  // 2) Switch brand dropdown to Birch Lending -> live-updates HTML & Copy Script text
  els['companion-script-brand-select'].value = 'Birch Lending';
  els['companion-script-brand-select'].dispatch('change');
  assert.match(els['companion-script-body'].innerHTML, />Birch Lending</);
  assert.match(els['companion-script-body'].innerHTML, />\(833\) 742-4724</);
  assert.equal(els['companion-script-brand-phone'].textContent, '(833) 742-4724');

  els['companion-script-copy-btn'].dispatch('click');
  assert.match(copiedText, /make a payment to Birch Lending in the amount of/);
  assert.match(copiedText, /contact our customer care team at \(833\) 742-4724\./);

  // 3) Toggle auto-fill OFF -> restores raw placeholders and persists preference
  els['companion-script-autofill-toggle'].checked = false;
  els['companion-script-autofill-toggle'].dispatch('change');
  assert.equal(pad.getAutoFillBrand(), false);
  assert.equal(stored['jp-workspace.companion-autofill-brand.v1'], 'false');
  assert.equal(els['companion-script-autofill-status'].textContent, 'Off');
  assert.match(els['companion-script-body'].innerHTML, /\(Insert DBA Name\)/);
  assert.match(els['companion-script-body'].innerHTML, /\(Insert DBA Customer Service Phone Number\)/);

  els['companion-script-copy-btn'].dispatch('click');
  assert.match(copiedText, /make a payment to \(Insert DBA Name\) in the amount of/);
  assert.match(copiedText, /contact our customer care team at \(Insert DBA Customer Service Phone Number\)\./);
});

test('Call Companion minimizes immediately when clicking outside the drawer without blocking clicks inside, trigger buttons, or drag selections', () => {
  const docListeners = {};
  const insideNode = { isConnected: true };
  const triggerBtn = {
    attrs: {},
    classes: new Set(),
    hidden: false,
    classList: {
      add(c) { this.classes?.add?.(c); },
      toggle(c, f) { if (f) triggerBtn.classes.add(c); else triggerBtn.classes.delete(c); },
      contains(c) { return triggerBtn.classes.has(c); },
    },
    setAttribute(k, v) { triggerBtn.attrs[k] = String(v); },
    getAttribute(k) { return triggerBtn.attrs[k] ?? null; },
    addEventListener(ev, fn) { (docListeners[`btn:${ev}`] ||= []).push(fn); },
    contains: n => n === triggerBtn,
  };
  const noteScriptBtn = {
    dataset: { targetScript: 'reschedule-payment' },
    hidden: false,
    addEventListener() {},
    contains: n => n === noteScriptBtn,
  };
  const drawerEl = {
    hidden: true,
    contains: n => n === drawerEl || n === insideNode,
    addEventListener() {},
  };
  const outsideNode = { isConnected: true };

  const { context } = loadApp({
    'topbar-scratchpad-btn': triggerBtn,
    'note-open-script-btn': noteScriptBtn,
    'shift-scratchpad-drawer': drawerEl,
  }, null, {
    addEventListener(ev, fn) { (docListeners[ev] ||= []).push(fn); },
  });

  const dispatchDoc = (ev, target, extra = {}) => {
    (docListeners[ev] || []).forEach(fn => fn({ target, ...extra }));
  };

  const pad = context.JPShiftScratchpad;
  pad.open();
  assert.equal(drawerEl.hidden, false);
  assert.equal(triggerBtn.getAttribute('aria-expanded'), 'true');

  // 1) Click inside drawer -> stays open
  dispatchDoc('mousedown', insideNode);
  dispatchDoc('click', insideNode);
  assert.equal(drawerEl.hidden, false);

  // 2) Click trigger button or note script button -> stays open (handled by trigger itself)
  dispatchDoc('mousedown', triggerBtn);
  dispatchDoc('click', triggerBtn);
  assert.equal(drawerEl.hidden, false);
  dispatchDoc('mousedown', noteScriptBtn);
  dispatchDoc('click', noteScriptBtn);
  assert.equal(drawerEl.hidden, false);

  // 3) Drag selection starting inside drawer and releasing outside -> stays open
  dispatchDoc('mousedown', insideNode);
  dispatchDoc('click', outsideNode);
  assert.equal(drawerEl.hidden, false);

  // 4) Clicking outside drawer -> minimizes immediately
  dispatchDoc('mousedown', outsideNode);
  dispatchDoc('click', outsideNode);
  assert.equal(drawerEl.hidden, true);
  assert.equal(triggerBtn.getAttribute('aria-expanded'), 'false');
});

test('Phone Desk Call Scripts include Skip a Payment and Credit Freeze Denial and pair with EPIC Notes', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /data-script-row="skip-payment"/);
  assert.match(html, /data-script-row="credit-freeze-denial"/);
  const renderedCards = require('../scripts.config.js').renderAllCardsHtml();
  assert.match(renderedCards, /data-script-card="skip-payment"/);
  assert.match(renderedCards, /data-script-card="credit-freeze-denial"/);
  assert.match(renderedCards, /As a one-time customer courtesy, I can offer to Skip this payment for you\./);
  assert.match(renderedCards, /\(Insert Skipped Payment Date MM\/DD\/YY\)/);
  assert.match(renderedCards, /\(Insert Maturity Date MM\/DD\/YY\)/);
  assert.match(renderedCards, /\(Insert Final Payment Amount \$XXX\.XX\)/);
  assert.match(renderedCards, /Clarity Services, Inc\./);
  assert.match(renderedCards, /\(866\) 390-3118/);
  assert.match(renderedCards, /Consumers@clarityservices\.com/);
  assert.doesNotMatch(renderedCards, /\)Credit Freeze Denial/);

  const { api } = loadApp({});
  assert.equal(api.getPairedScriptForNote('note-skip-payment')?.scriptKey, 'skip-payment');
  assert.equal(api.getPairedScriptForNote('note-credit-freeze-denial')?.scriptKey, 'credit-freeze-denial');
});

test('Call Companion live-syncs EPIC Note dates, amounts, and payment method into script body, Copy Script output, and header jump button', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="companion-script-jump-btn"/);
  const renderedCards = require('../scripts.config.js').renderAllCardsHtml();
  assert.match(renderedCards, /id="phone-script-text-pay-in-full-disclosure"[\s\S]*<\/p>\s*<p>Please note that processing may take up to 3 business days\./);

  const mkEl = (init = {}) => {
    const classes = new Set();
    const listeners = {};
    return {
      hidden: false,
      disabled: false,
      checked: true,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      options: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch: (ev, extra = {}) => { (listeners[ev] || []).forEach(fn => fn({ target: init, ...extra })); },
      setAttribute: () => {},
      getAttribute: () => null,
      focus: () => {},
      scrollTo: () => {},
      appendChild: () => {},
      replaceChildren: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      ...init,
    };
  };

  let copiedText = '';
  const jumpSource = {
    getAttribute: k => (k === 'data-jump-script' ? 'pay-in-full-pending-disclosure' : null),
    textContent: '+ Pending Payment',
  };
  const pifCard = mkEl({
    querySelector: sel => (sel === '[data-jump-script]' ? jumpSource : null),
  });
  const pifHtml = '<p>Make a payment to <strong class="phone-script-var">(Insert DBA Name)</strong> in the amount of <strong class="phone-script-var">(Insert Payment Amount $XXX.XX)</strong> on <strong class="phone-script-var">(Insert Date Account will be Debited)</strong> via your <strong class="phone-script-var">(Insert Payment Type - Bank Account, Debit Card, Cashier&rsquo;s Check or Money Order)</strong>. You are authorizing this transaction on <strong class="phone-script-var">(Insert Today&rsquo;s Date MM/DD/YY)</strong>. Call <strong class="phone-script-var">(Insert DBA Customer Service Phone Number)</strong>.</p>';
  const reschedHtml = '<p>Reschedule from <strong class="phone-script-var">(Insert Original Payment Date MM/DD/YY)</strong> to <strong class="phone-script-var">(Insert Rescheduled Payment Date MM/DD/YY)</strong>. Next due <strong class="phone-script-var">(Insert Next Scheduled Due Date MM/DD/YY)</strong>.</p>';
  const skipHtml = '<p>Skip <strong class="phone-script-var">(Insert Skipped Payment Date MM/DD/YY)</strong> maturity <strong class="phone-script-var">(Insert Maturity Date MM/DD/YY)</strong> final <strong class="phone-script-var">(Insert Final Payment Amount $XXX.XX)</strong>.</p>';

  const els = {
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-pad-tab-pad': mkEl(),
    'shift-pad-tab-scripts': mkEl(),
    'shift-pad-tab-custom': mkEl(),
    'shift-pad-panel-pad': mkEl({ hidden: false }),
    'shift-pad-panel-scripts': mkEl({ hidden: true }),
    'shift-pad-panel-custom': mkEl({ hidden: true }),
    'companion-script-brand-dot': mkEl(),
    'companion-script-brand-select': mkEl({ value: 'Desert Ridge Lending' }),
    'companion-script-brand-phone': mkEl(),
    'companion-script-select': mkEl(),
    'companion-script-badge': mkEl(),
    'companion-script-title': mkEl(),
    'companion-script-jump-btn': mkEl({ hidden: true }),
    'companion-script-copy-btn': mkEl(),
    'companion-script-body': mkEl(),
    'companion-script-autofill-toggle': mkEl({ checked: true }),
    'companion-script-autofill-status': mkEl(),
    'note-reqdate': mkEl({ value: '12/01/2026' }),
    'note-procdate': mkEl({ value: '12/02/2026' }),
    'note-pifamount': mkEl({ value: '$3,472.08' }),
    'note-epicamount': mkEl({ value: '$3,515.00' }),
    'note-paymethod': mkEl({ value: 'ACH' }),
    'note-dc-dispute': mkEl({ value: 'NA' }),
    'note-ach-policy': mkEl({ value: 'NA' }),
    'note-disclosure': mkEl({ value: 'Y' }),
    'note-pendingnotify': mkEl({ value: 'NA' }),
    'note-authemail': mkEl({ value: 'Y' }),
    'notes-browse-view': mkEl(),
    'notes-input-pane': mkEl(),
    'notes-output-pane': mkEl(),
    'notes-pif-form': mkEl(),
    'notes-dynamic-form': mkEl(),
    'copy-note': mkEl(),
    'phone-script-text-pay-in-full-disclosure': mkEl({
      innerHTML: pifHtml,
      closest: () => pifCard,
      querySelectorAll: () => [{ textContent: 'Make a payment to (Insert DBA Name) in the amount of (Insert Payment Amount $XXX.XX) on (Insert Date Account will be Debited) via your (Insert Payment Type - Bank Account, Debit Card, Cashier’s Check or Money Order). You are authorizing this transaction on (Insert Today’s Date MM/DD/YY). Call (Insert DBA Customer Service Phone Number).' }],
    }),
    'phone-script-text-pay-in-full-pending-disclosure': mkEl({
      innerHTML: '<p>Pending disclosure loaded.</p>',
    }),
    'phone-script-text-reschedule-payment': mkEl({ innerHTML: reschedHtml }),
    'phone-script-text-skip-payment': mkEl({ innerHTML: skipHtml }),
  };

  const { api, context } = loadApp(els, null, {
    createElement: () => mkEl(),
  });
  context.navigator = {
    clipboard: {
      writeText: text => {
        copiedText = text;
        return Promise.resolve();
      },
    },
  };

  const pad = context.JPShiftScratchpad;
  pad.syncBrand('Desert Ridge Lending');

  // 1) PAY IN FULL syncs request date, processing date, PIF amount, Bank Account method, DBA & CS #
  api.selectEpicNote('note-pay-in-full');
  els['note-reqdate'].value = '12/01/2026';
  els['note-procdate'].value = '12/02/2026';
  els['note-procdate'].dispatch('input');
  pad.openScript('pay-in-full-disclosure', { noteId: 'note-pay-in-full', noteTitle: 'PAY IN FULL' });
  assert.equal(els['companion-script-jump-btn'].hidden, false);
  assert.equal(els['companion-script-jump-btn'].textContent, '+ Pending Payment');
  assert.match(els['companion-script-body'].innerHTML, />Desert Ridge Lending</);
  assert.match(els['companion-script-body'].innerHTML, />\(877\) 380-3778</);
  assert.match(els['companion-script-body'].innerHTML, />\$3,472\.08</);
  assert.match(els['companion-script-body'].innerHTML, />12\/02\/26</);
  assert.match(els['companion-script-body'].innerHTML, />Bank Account</);
  assert.match(els['companion-script-body'].innerHTML, />12\/01\/26</);
  assert.equal(els['companion-script-autofill-status'].textContent, 'Synced (6)');

  // Live update when processing date or payment method changes
  els['note-procdate'].value = '12/05/2026';
  els['note-paymethod'].value = 'Debit Card';
  els['note-procdate'].dispatch('input');
  assert.match(els['companion-script-body'].innerHTML, />12\/05\/26</);
  assert.match(els['companion-script-body'].innerHTML, />Debit Card</);

  // Copy Script includes live-synced note dates & amounts
  els['companion-script-copy-btn'].dispatch('click');
  assert.match(copiedText, /Desert Ridge Lending in the amount of \$3,472\.08 on 12\/05\/26 via your Debit Card\. You are authorizing this transaction on 12\/01\/26\./);
  assert.match(copiedText, /customer care team at \(877\) 380-3778\./);

  // 2) Header jump button switches smoothly to pending PIF disclosure
  els['companion-script-jump-btn'].dispatch('click');
  assert.equal(pad.getActiveScriptKey(), 'pay-in-full-pending-disclosure');
  assert.equal(els['companion-script-jump-btn'].hidden, false);
  assert.equal(els['companion-script-jump-btn'].textContent, 'Standard PIF');

  // 3) RESCHEDULE PAYMENT syncs all 3 dates from template values
  api.setTemplateValue('note-reschedule-payment', '(Insert Original Date MM/DD/YY)', '12/04/2026');
  api.setTemplateValue('note-reschedule-payment', '(Insert Rescheduled Date MM/DD/YY)', '12/11/2026');
  api.setTemplateValue('note-reschedule-payment', '(Insert Next Payment Date MM/DD/YY)', '12/18/2026');
  api.selectEpicNote('note-reschedule-payment');
  pad.openScript('reschedule-payment', { noteId: 'note-reschedule-payment', noteTitle: 'RESCHEDULE PAYMENT' });
  assert.match(els['companion-script-body'].innerHTML, />12\/04\/26</);
  assert.match(els['companion-script-body'].innerHTML, />12\/11\/26</);
  assert.match(els['companion-script-body'].innerHTML, />12\/18\/26</);

  // 4) SKIP PAYMENT syncs skipped date, maturity date, and final payment amount
  api.setTemplateValue('note-skip-payment', '(Insert Date of Payment Requested to Skip MM/DD/YY)', '12/06/2026');
  api.setTemplateValue('note-skip-payment', '(Insert Final Payment Date MM/DD/YY)', '02/14/2027');
  api.setTemplateValue('note-skip-payment', '(Insert Total of Final Payment $XXX.XX)', '$412.50');
  api.selectEpicNote('note-skip-payment');
  pad.openScript('skip-payment', { noteId: 'note-skip-payment', noteTitle: 'SKIP PAYMENT' });
  assert.match(els['companion-script-body'].innerHTML, />12\/06\/26</);
  assert.match(els['companion-script-body'].innerHTML, />02\/14\/27</);
  assert.match(els['companion-script-body'].innerHTML, />\$412\.50</);
});

test('JPBrands registry, custom phone override, and JPAgentDrill brand question deck', () => {
  const { context } = loadApp();
  const { JPBrands, JPAgentDrill } = context;
  const names = JPBrands.getBrandNames();
  assert.equal(names.length, 8);
  assert.equal(names.includes('Rise Up Lending'), true);
  assert.equal(names.includes('River Valley Loans'), true);
  assert.equal(JPBrands.getBrandPhone('Minto Money', { 'Minto Money': '(800) 111-2222' }), '(800) 111-2222');
  assert.equal(JPBrands.getBrandPhone('River Valley'), '(833) 987-4837');

  const brandDeck = JPAgentDrill.generateDrillDeck('brands');
  const fraudQuestions = brandDeck.filter(q => String(q.key || '').startsWith('brand-fraud-'));
  assert.equal(fraudQuestions.length, 8);
  assert.ok(fraudQuestions.some(q => q.prompt.includes('Rise Up Lending')));
  assert.ok(fraudQuestions.some(q => q.prompt.includes('River Valley Loans')));
  const csQuestions = brandDeck.filter(q => String(q.key || '').startsWith('brand-cs-'));
  assert.equal(csQuestions.length, 8);
  assert.ok(csQuestions.some(q => q.prompt.includes('Rise Up Lending')));
  assert.ok(csQuestions.some(q => q.prompt.includes('River Valley Loans')));
});

test('River Valley legacy names resolve to one selectable lender and copy its full Pay Off authorization', async () => {
  const fullName = 'River Valley Loans';
  const phone = '(800) 555-0164';
  const els = {};
  for (const [id, value] of Object.entries({
    'pay-brand': fullName, 'pay-name': 'River Vally Example', 'pay-phone': '', 'pay-amount': '100',
    'pay-lastfour': '2311', 'pay-date': '2026-12-07', 'pay-authdate': '2026-12-06', 'copy-consent': '',
    'pp-dba': '', 'ar-dba': '', 'rescind-dba': ''
  })) els[id] = { value, textContent: '', addEventListener() {} };
  const options = [];
  els['pay-brand'].add = option => options.push(option);
  const { api, context, stored } = loadApp(els, {
    'jp-workspace.active-phone-brand.v1': ' River Vally ',
    'jp-workspace.brand-phones.v2': JSON.stringify({ ' rIvEr VaLlEy ': phone })
  });
  const brands = context.JPBrands;
  assert.equal(options.length, 8);
  assert.deepEqual(options.filter(o => o.text.startsWith('River')).map(o => [o.text, o.value]), [[fullName, fullName]]);
  for (const alias of [' River Valley ', 'rIvEr VaLlY']) {
    assert.equal(brands.getBrandConfig(alias).id, 'river-valley');
    assert.equal(brands.getBrandPhone(alias), '(833) 987-4837');
    assert.equal(brands.getBrandPhone(alias, { 'River Vally': phone }), phone);
    assert.equal(brands.getBrandPhone(alias, { 'River Vally': phone, [fullName]: '8339874837' }), '8339874837');
    assert.equal(brands.createBrandState({ defaultBrand: alias }).getResolved().dba, fullName);
    const select = { add() {} };
    brands.populateBrandSelect(select, alias);
    assert.equal(select.value, fullName);
    assert.equal(api.getBrandQuickRef(alias).brand, fullName);
  }
  assert.equal(brands.getBrandConfig('River Valley Loan Services').name, 'Minto Money');
  assert.equal(brands.getBrandPhone('River Valley Loan Services'), '');
  assert.equal(stored['jp-workspace.active-phone-brand.v1'], fullName);
  assert.equal(context.JPBrandState.getResolved().phone, phone);
  assert.equal(els['pay-phone'].value, phone);
  for (const id of ['pp-dba', 'rescind-dba', 'ar-dba']) assert.equal(els[id].value, fullName);
  let copied;
  context.navigator = { clipboard: { writeText: async text => { copied = text; } } };
  await els['copy-consent'].onclick();
  assert.match(copied, /You, River Vally Example, have agreed to make a payment to River Valley Loans in the amount of/);
  api.syncBrandQuickRefStrips('Birch Lending');
  assert.equal(els['pay-phone'].value, '(833) 742-4724');
  assert.equal(els['pp-dba'].value, 'Birch Lending');
  api.syncBrandQuickRefStrips('River Vally');
  assert.equal(els['pay-brand'].value, fullName);
  assert.equal(els['pay-phone'].value, phone);
});

test('JPPaymentUtils formatting, #note-paymethod options, and Pending + PIF Fee Calculator fixes', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const noteMethodStart = html.indexOf('id="note-paymethod"');
  const noteMethodEnd = html.indexOf('</select>', noteMethodStart);
  const noteMethodSlice = html.slice(noteMethodStart, noteMethodEnd);
  assert.match(noteMethodSlice, /<option value="Cashier's Check">Cashier's Check<\/option>/);
  assert.match(noteMethodSlice, /<option value="Money Order">Money Order<\/option>/);

  const mkEl = (init = {}) => {
    const listeners = {};
    const cls = new Set();
    return {
      value: '',
      textContent: '',
      innerHTML: '',
      hidden: true,
      open: false,
      disabled: false,
      style: {},
      dataset: {},
      classList: {
        add(c) { cls.add(c); },
        remove(c) { cls.delete(c); },
        toggle(c, force) {
          if (force === undefined) {
            if (cls.has(c)) cls.delete(c); else cls.add(c);
          } else if (force) cls.add(c); else cls.delete(c);
        },
        contains(c) { return cls.has(c); },
      },
      addEventListener(ev, fn) {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev) {
        (listeners[ev] || []).forEach(fn => fn({ target: this, preventDefault() {} }));
      },
      ...init,
    };
  };

  const els = {
    'pp-pif-amount': mkEl({ value: '$100.00' }),
    'pp-epicamount': mkEl({ value: '$115.00' }),
    'pp-manage-fee-btn': mkEl({ hidden: true }),
    'pp-diff-badge': mkEl(),
    'pp-diff-calc-formula': mkEl(),
    'pp-diff-calc-note': mkEl(),
  };

  const copied = [];
  const { context, api } = loadApp(els);
  context.navigator = {
    clipboard: {
      writeText: text => {
        copied.push(text);
        return Promise.resolve();
      },
    },
  };

  assert.equal(context.JPPaymentUtils.formatUsDate('2026-12-04', { shortYear: true }), '12/04/26');
  assert.equal(context.JPPaymentUtils.formatUsDate('2026-12-04', { shortYear: false }), '12/04/2026');

  api.ppFeeCalc.setOriginalInterest('$45.00');
  const snap = api.ppFeeCalc.getSnapshot();
  assert.equal(els['pp-manage-fee-btn'].hidden, false);
  assert.equal(snap.adjResult.adjCents, 3000);
  assert.equal(snap.currentNotation, '$45.00 - $30.00= Y $15.00');

  await api.ppFeeCalc.copyFeeNotation();
  assert.equal(copied.at(-1), '$45.00 - $30.00= Y $15.00');

  await api.ppFeeCalc.copyAdjustedFee();
  assert.equal(copied.at(-1), '30.00');
});

test('JPWorkspaceCopyHistory remains strictly in-memory without writing to sessionStorage', () => {
  const sessionStored = { 'jp-workspace.copy-history.v1': 'stale-entry' };
  const sessionWrites = [];
  const sessionRemoves = [];
  const sessionStorage = {
    getItem: k => sessionStored[k] ?? null,
    setItem: (k, v) => {
      sessionWrites.push([k, v]);
      sessionStored[k] = String(v);
    },
    removeItem: k => {
      sessionRemoves.push(k);
      delete sessionStored[k];
    },
  };

  const stored = {};
  const context = {
    document: {
      documentElement: { dataset: {}, style: {} },
      getElementById: () => null,
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener() {},
    },
    window: { addEventListener() {}, scrollTo() {} },
    history: { pushState() {}, replaceState() {} },
    location: { protocol: 'file:', hash: '', search: '' },
    localStorage: { getItem: k => stored[k], setItem: (k, v) => { stored[k] = v; } },
    sessionStorage,
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    fetch() { throw Error('No network'); },
    module: { exports: {} },
  };
  context.window.location = context.location;
  vm.createContext(context);
  runAppBundle(context);

  assert.equal(sessionRemoves.includes('jp-workspace.copy-history.v1'), true);
  context.JPWorkspaceCopyHistory.record('PAY IN FULL', 'Customer requested PIF');
  assert.equal(context.JPWorkspaceCopyHistory.getItems().length, 1);
  assert.equal(sessionWrites.some(([k]) => k === 'jp-workspace.copy-history.v1'), false);
  context.JPWorkspaceCopyHistory.clear();
  assert.equal(context.JPWorkspaceCopyHistory.getItems().length, 0);
});

test('Chat Desk Debit Card scripts generate cleanly without Last 4 digits while ACH still requires 4 digits', () => {
  const mkEl = (init = {}) => {
    const listeners = {};
    const cls = new Set();
    return {
      value: '',
      textContent: '',
      innerHTML: '',
      placeholder: '',
      hidden: false,
      disabled: false,
      style: {},
      dataset: {},
      classList: {
        add(...names) { names.forEach(n => cls.add(n)); },
        remove(...names) { names.forEach(n => cls.delete(n)); },
        toggle(c, force) {
          if (force === undefined) {
            if (cls.has(c)) cls.delete(c); else cls.add(c);
          } else if (force) cls.add(c); else cls.delete(c);
        },
        contains(c) { return cls.has(c); },
      },
      querySelectorAll: () => [],
      addEventListener(ev, fn) {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev) {
        (listeners[ev] || []).forEach(fn => fn({ target: this, preventDefault() {} }));
      },
      ...init,
    };
  };

  const els = {
    'pending-pif-view': mkEl(),
    'pp-name': mkEl({ value: 'Michelle Mejia' }),
    'pp-pif-amount': mkEl({ value: '$444.70' }),
    'pp-pending-amount': mkEl({ value: '$216.04' }),
    'pp-pending-date': mkEl({ value: '12/02/2026' }),
    'pp-method': mkEl({ value: 'Debit Card' }),
    'pp-debit-date': mkEl({ value: '12/01/2026' }),
    'pp-lastfour': mkEl({ value: 'N/A' }),
    'pp-auth-date': mkEl({ value: '12/01/2026' }),
    'pp-dba': mkEl({ value: 'Rise Up Lending' }),
    'pp-phone': mkEl({ value: '(855) 609-7473' }),
    'pp-stage1-text': mkEl(),
    'pp-stage2-text': mkEl(),
    'pp-stage3-text': mkEl(),
    'pp-full-output': mkEl(),
    'copy-pp-stage1': mkEl({ disabled: true }),
    'copy-pp-stage2': mkEl({ disabled: true }),
    'copy-pp-stage3': mkEl({ disabled: true }),
    'copy-pp-full': mkEl({ disabled: true }),
    'copy-pp-v2-full': mkEl({ disabled: true }),
  };

  const { api } = loadApp(els);

  // 1) Pending + PIF generator
  const ppStage2NoDigits = api.makePendingPifStage2({
    name: 'Michelle Mejia',
    dbaName: 'Rise Up Lending',
    pifAmount: '$444.70',
    pendingAmount: '$216.04',
    pendingDate: '12/02/2026',
    debitDate: '12/01/2026',
    payType: 'debit card',
    lastFour: 'N/A',
    authDate: '12/01/2026',
    phone: '(855) 609-7473',
  });
  assert.match(ppStage2NoDigits, /pending payment in the amount of \$216\.04 on 12\/02\/26\. You, Michelle Mejia, have agreed to make a payment to Rise Up Lending in the amount of \$444\.70 on 12\/01\/26 via your debit card\. You are authorizing this transaction on 12\/01\/26\./);
  assert.doesNotMatch(ppStage2NoDigits, /\bending in\b/);

  const ppFullNoDigits = api.makePendingPifFull({
    name: 'Michelle Mejia',
    pifAmount: '$444.70',
    pendingAmount: '$216.04',
    pendingDate: '12/02/2026',
    dbaName: 'Rise Up Lending',
    paymentAmount: '$444.70',
    debitDate: '12/01/2026',
    payType: 'debit card',
    lastFour: '',
    authDate: '12/01/2026',
    phone: '(855) 609-7473',
  });
  assert.match(ppFullNoDigits, /^Alright, will you be using your debit card information on file to make the payment\?/);
  assert.match(ppFullNoDigits, /via your debit card\./);

  assert.equal(api.makePendingPifStage2({
    name: 'Michelle Mejia',
    dbaName: 'Rise Up Lending',
    pifAmount: '$444.70',
    pendingAmount: '$216.04',
    pendingDate: '12/02/2026',
    debitDate: '12/01/2026',
    payType: 'bank account',
    lastFour: '',
    authDate: '12/01/2026',
    phone: '(855) 609-7473',
  }), '');

  // 2) Pay Off V1 & V2 generator
  const payoffBase = {
    brand: 'Rise Up Lending',
    name: 'Michelle Mejia',
    amount: '$444.70',
    paymentDate: '2026-12-01',
    authorizationDate: '2026-12-01',
    phone: '(855) 609-7473',
    today: '2026-12-01',
  };
  const payoffDebitBlank = api.makePayoff({ ...payoffBase, paymentMethod: 'Debit Card', lastFour: '' });
  assert.ok(payoffDebitBlank);
  assert.equal(payoffDebitBlank.disclosure, 'Alright, will you be using your debit card information on file to make the payment?');
  assert.match(payoffDebitBlank.consent, /via your debit card\. You are authorizing this transaction/);
  assert.doesNotMatch(payoffDebitBlank.consent, /\bending in\b/);
  assert.match(payoffDebitBlank.v2Disclosure, /via your Debit Card\./);
  assert.ok(payoffDebitBlank.v2Full.includes('Michelle Mejia'));

  const payoffDebitNa = api.makePayoff({ ...payoffBase, paymentMethod: 'Debit Card', lastFour: 'N/A' });
  assert.ok(payoffDebitNa);
  assert.equal(payoffDebitNa.disclosure, 'Alright, will you be using your debit card information on file to make the payment?');
  assert.match(payoffDebitNa.consent, /via your debit card\./);

  const payoffDebitDigits = api.makePayoff({ ...payoffBase, paymentMethod: 'Debit Card', lastFour: '9876' });
  assert.ok(payoffDebitDigits);
  assert.equal(payoffDebitDigits.disclosure, 'Alright, will you be using your debit card information on file ending 9876 to make the payment?');
  assert.match(payoffDebitDigits.consent, /via your debit card ending in 9876\./);

  assert.equal(api.makePayoff({ ...payoffBase, paymentMethod: 'ACH', lastFour: '' }), null);

  // 3) Take a Payment & Reschedule Payment scripts
  const tpNoDigits = api.makeTakePaymentScript({
    customerName: 'Valerie Hanson',
    brand: 'Minto Money',
    amount: '$50.00',
    paymentDate: '2026-12-01',
    method: 'Debit Card',
    lastFour: 'N/A',
    authDate: '2026-12-01',
    phone: '(844) 456-4686',
  });
  assert.match(tpNoDigits, /via your debit card\. You are authorizing/);
  assert.doesNotMatch(tpNoDigits, /ending in/);

  const tpWithDigits = api.makeTakePaymentScript({
    customerName: 'Valerie Hanson',
    brand: 'Minto Money',
    amount: '$50.00',
    paymentDate: '2026-12-01',
    method: 'Debit Card',
    lastFour: '1234',
    authDate: '2026-12-01',
    phone: '(844) 456-4686',
  });
  assert.match(tpWithDigits, /via your debit card ending in 1234\./);

  const rpNoDigits = api.makeReschedulePaymentScript({
    customerName: 'Alex Rivera',
    origDate: '2026-12-01',
    newDate: '2026-12-08',
    brand: 'Minto Money',
    amount: '$281.19',
    method: 'debit card',
    lastFour: '',
    authDate: '2026-12-01',
    nextDate: '2026-12-15',
    nextAmount: '$281.19',
    phone: '(844) 456-4686',
  });
  assert.match(rpNoDigits.stage1, /via your debit card\. You are authorizing/);
  assert.doesNotMatch(rpNoDigits.stage1, /ending in/);

  const rpWithDigits = api.makeReschedulePaymentScript({
    customerName: 'Alex Rivera',
    origDate: '2026-12-01',
    newDate: '2026-12-08',
    brand: 'Minto Money',
    amount: '$281.19',
    method: 'debit card',
    lastFour: '1234',
    authDate: '2026-12-01',
    nextDate: '2026-12-15',
    nextAmount: '$281.19',
    phone: '(844) 456-4686',
  });
  assert.match(rpWithDigits.stage1, /via your debit card ending in 1234\./);

  // 4) Pending + PIF DOM validation & #pp-method sync
  els['pp-lastfour'].dispatch('input');
  assert.equal(els['pp-lastfour'].classList.contains('is-field-missing'), false);
  assert.equal(els['pp-lastfour'].placeholder, 'Not required for Debit Card');
  assert.match(els['pp-stage2-text'].textContent, /via your debit card\. You are authorizing this transaction on 12\/01\/26\./);
  assert.equal(els['copy-pp-stage2'].disabled, false);

  els['pp-method'].value = 'ACH';
  els['pp-method'].dispatch('change');
  assert.equal(els['pp-lastfour'].classList.contains('is-field-missing'), true);
  assert.equal(els['pp-lastfour'].placeholder, '0000');
  assert.equal(els['copy-pp-stage2'].disabled, true);
});


test('Phase 1.1 & 1.2 & 1.3: single #pp-method + legacy migration, unified Active Brand state, and live Quick-Fill slot sync', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.equal((html.match(/id="pp-pay-type"/g) || []).length, 0, '#pp-pay-type must be removed');
  assert.equal((html.match(/id="pp-method"/g) || []).length, 1, '#pp-method must remain as sole Pending + PIF payment method');

  const mkEl = (init = {}) => {
    const listeners = {};
    const cls = new Set();
    const children = [];
    const node = {
      value: '',
      textContent: '',
      innerHTML: '',
      placeholder: '',
      hidden: false,
      disabled: false,
      style: {},
      dataset: {},
      options: [],
      children,
      parentNode: null,
      classList: {
        add(...names) { names.forEach(n => cls.add(n)); },
        remove(...names) { names.forEach(n => cls.delete(n)); },
        toggle(c, force) {
          if (force === undefined) { if (cls.has(c)) cls.delete(c); else cls.add(c); }
          else if (force) cls.add(c); else cls.delete(c);
        },
        contains(c) { return cls.has(c); },
      },
      add(opt) { this.options.push(opt); },
      appendChild(c) { c.parentNode = this; children.push(c); return c; },
      replaceChildren(...ns) { children.length = 0; ns.forEach(n => this.appendChild(n)); },
      querySelector(sel) {
        const m = sel.match(/data-override-for="([^"]+)"/);
        if (m) return children.find(c => c.dataset?.overrideFor === m[1]) || null;
        return null;
      },
      querySelectorAll: () => [],
      setAttribute() {},
      addEventListener(ev, fn) {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev) {
        (listeners[ev] || []).forEach(fn => fn({ target: this, preventDefault() {} }));
      },
      ...init,
    };
    return node;
  };

  const payPhoneParent = mkEl();
  const payPhone = mkEl({ value: '(844) 456-4686' });
  payPhoneParent.appendChild(payPhone);

  const els = {
    'pay-brand': mkEl({ value: 'Minto Money' }),
    'pay-phone': payPhone,
    'pay-name': mkEl(),
    'pp-name': mkEl(),
    'tp-customer-name': mkEl(),
    'pay-lastfour': mkEl(),
    'pp-lastfour': mkEl(),
    'tp-last4': mkEl(),
    'pp-method': mkEl({ value: '' }),
    'pp-dba': mkEl({ value: 'Minto Money' }),
    'pp-phone': mkEl({ value: '(844) 456-4686' }),
    'qf-name': mkEl(),
    'qf-last4': mkEl(),
    'qf-amount': mkEl({ value: '$' }),
    'qf-pending-amount': mkEl({ value: '$' }),
    'qf-pay-date': mkEl(),
    'qf-auth-date': mkEl(),
    'chat-quickfill-modal': mkEl({ hidden: true }),
    'ws-brand': mkEl(),
    'phone-scripts-brand-dba': mkEl(),
    'phone-scripts-brand-phone': mkEl(),
    'companion-script-brand-select': mkEl(),
    'companion-script-brand-phone': mkEl(),
  };

  // Seed legacy phone brand key to test one-time migration
  const initialStorage = { 'jp-workspace.phone-scripts-brand.v1': 'Willow Lake Lending' };
  const removedKeys = [];
  const { api, context, stored } = loadApp(els, initialStorage, {
    createElement: () => mkEl(),
    createTextNode: text => ({ textContent: String(text) }),
  });

  // 1.2 Phone Desk unified brand state & migration
  assert.equal(context.JPBrandState.get(), 'Willow Lake Lending');
  assert.equal(stored['jp-workspace.active-phone-brand.v1'], 'Willow Lake Lending');
  assert.equal(els['ws-brand'].value, 'Willow Lake Lending');
  assert.equal(els['phone-scripts-brand-dba'].textContent, 'Willow Lake Lending');
  assert.equal(els['companion-script-brand-select'].value, 'Willow Lake Lending');

  // Changing #ws-brand updates Phone Scripts and Call Companion
  els['ws-brand'].value = 'Deer Creek Lending';
  els['ws-brand'].dispatch('change');
  assert.equal(context.JPBrandState.get(), 'Deer Creek Lending');
  assert.equal(els['phone-scripts-brand-dba'].textContent, 'Deer Creek Lending');
  assert.equal(els['companion-script-brand-select'].value, 'Deer Creek Lending');

  // 1.2 Chat Desk manual override hint & Reset to brand
  els['pay-phone'].value = '(800) 999-8888';
  els['pay-phone'].dispatch('input');
  assert.equal(els['pay-phone'].dataset.brandCustom, 'true');
  const hint = payPhoneParent.querySelector('.brand-override-hint[data-override-for="pay-phone"]');
  assert.ok(hint && hint.hidden === false);
  const resetBtn = hint.children.find(c => c.className === 'brand-override-reset-btn');
  assert.ok(resetBtn);
  resetBtn.dispatch('click');
  assert.equal(els['pay-phone'].value, '(844) 446-4686');
  assert.equal(hint.hidden, true);

  // An existing saved Minto override is still honored by both Pay Off versions.
  const savedPhone = '(800) 555-0198';
  const savedEls = { 'pay-brand': mkEl({ value: 'Minto Money' }), 'pay-phone': mkEl() };
  const saved = loadApp(savedEls, { 'jp-workspace.brand-phones.v2': JSON.stringify({ 'Minto Money': savedPhone }) });
  assert.equal(savedEls['pay-phone'].value, savedPhone);
  saved.context.setPayScriptVersion('v2');
  assert.equal(savedEls['pay-phone'].value, savedPhone);

  // 1.3 Live Quick-Fill per-slot source of truth across Chat Desk scripts
  els['pay-name'].value = 'Taylor Swift';
  els['pay-name'].dispatch('input');
  assert.equal(els['pp-name'].value, 'Taylor Swift');
  assert.equal(els['tp-customer-name'].value, 'Taylor Swift');
  assert.equal(els['qf-name'].value, 'Taylor Swift');

  els['pay-lastfour'].value = '9012';
  els['pay-lastfour'].dispatch('input');
  assert.equal(els['pp-lastfour'].value, '9012');
  assert.equal(els['tp-last4'].value, '9012');

  // Opening Quick-Fill reflects live slot values; Clear clears all linked fields
  api.openChatQuickFillModal();
  assert.equal(els['qf-name'].value, 'Taylor Swift');
  assert.equal(els['qf-last4'].value, '9012');
  api.clearChatQuickFill();
  assert.equal(els['pay-name'].value, '');
  assert.equal(els['pp-name'].value, '');
  assert.equal(els['tp-customer-name'].value, '');
});


test('Phase 2.1, 2.3, 2.5: scripts.config.js renders all 19 verbatim scripts, Quote+Pending hands off to Pending+PIF, and JPLendingStates unifies all 14 restricted states', () => {
  const statesMod = require('../states.config.js');
  const scriptsMod = require('../scripts.config.js');

  // 2.1 All 19 scripts exist in JPPhoneScriptsData with non-empty verbatim plain text
  assert.equal(scriptsMod.getAllScripts().length, 19);
  const loanTransferScript = scriptsMod.getScript('loan-transfer');
  assert.ok(loanTransferScript, 'Loan Transfer script must be registered in scripts.config.js');
  assert.equal(loanTransferScript.title, 'Loan Transfer');
  assert.equal(loanTransferScript.category, 'loans');
  assert.deepEqual(loanTransferScript.pairedNoteIds, ['note-loan-transfer']);
  const loanTransferPlain = scriptsMod.extractScriptPlainText('loan-transfer');
  assert.ok(loanTransferPlain.includes('(Mr/Mrs Customers Last Name) I am required to verbally review the terms of your loan and it is important that I have your full attention.'));
  assert.ok(loanTransferPlain.includes('Today we updated your (Loan Terms, Pay dates, or Banking Information) per your request. We are now issuing you a new loan for the current outstanding principal and the remaining number of payments of (X) installments.'));
  assert.ok(loanTransferPlain.includes('It is very important that you sign your new Loan Agreement today by 7pm CST or the Loan Agreement will be null and void, and you will be responsible for the terms and conditions on the original Loan Agreement.'));
  assert.ok(loanTransferPlain.includes('Once this loan is paid in full, you may qualify for higher loan amounts and reduced rates as a Returning Customer.'));
  for (const s of scriptsMod.getAllScripts()) {
    const plain = scriptsMod.extractScriptPlainText(s.id);
    assert.ok(plain.length > 40, `Script ${s.id} must produce non-empty plain text`);
  }

  // 2.5 All 3 consumers share the exact same 14 restricted states
  assert.equal(statesMod.RESTRICTED.length, 14);
  const statesScriptText = scriptsMod.extractScriptPlainText('states');
  for (const entry of statesMod.RESTRICTED) {
    assert.ok(statesScriptText.includes(`${entry.name} - ${entry.code}`), `States script must include ${entry.code}`);
  }

  const mkEl = (init = {}) => {
    const cls = new Set();
    return {
      value: '',
      textContent: '',
      innerHTML: '',
      hidden: false,
      disabled: false,
      style: {},
      dataset: {},
      classList: {
        add(...ns) { ns.forEach(n => cls.add(n)); },
        remove(...ns) { ns.forEach(n => cls.delete(n)); },
        toggle(c, f) { if (f === undefined ? !cls.has(c) : f) cls.add(c); else cls.delete(c); },
        contains(c) { return cls.has(c); },
      },
      setAttribute() {},
      addEventListener() {},
      querySelectorAll: () => [],
      ...init,
    };
  };

  const els = {
    'quote-amount': mkEl({ value: '$450.00' }),
    'quote-date': mkEl({ value: '12/04/2026' }),
    'quote-pending-amount': mkEl({ value: '$125.50' }),
    'quote-pending-date': mkEl({ value: '12/08/2026' }),
    'quote-decision': mkEl({ value: 'Accepted' }),
    'quote-pending': mkEl({ value: 'Y' }),
    'quote-output': mkEl(),
    'btn-proceed-payoff': mkEl({ hidden: false, disabled: true }),
    'btn-proceed-pending-pif': mkEl({ hidden: true, disabled: true }),
    'quote-decision-hint': mkEl(),
    'pp-pif-amount': mkEl({ value: '$' }),
    'pp-pending-amount': mkEl({ value: '$' }),
    'pp-pending-date': mkEl({ value: '' }),
    'pp-debit-date': mkEl({ value: '' }),
    'pending-pif-view': mkEl({ hidden: true }),
    'quote-view': mkEl({ hidden: false }),
    'pay-view': mkEl({ hidden: true }),
  };

  const { api, context } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };

  // 2.5 Verify JPStateLookup matches JPLendingStates.RESTRICTED exactly
  const lookupRestricted = Array.from(context.JPStateLookup.STATES).filter(s => s.restricted).map(s => s.code).sort();
  assert.deepEqual(lookupRestricted, [...statesMod.RESTRICTED_CODES].sort());

  // 2.3 Quote + Pending accepted enables #btn-proceed-pending-pif and hands off to Pending + PIF (including #quote-pending-date -> #pp-pending-date)
  api.responseMode('quote-pending');
  api.updateResponses();
  assert.equal(els['btn-proceed-payoff'].hidden, true);
  assert.equal(els['btn-proceed-pending-pif'].hidden, false);
  assert.equal(els['btn-proceed-pending-pif'].disabled, false);

  assert.equal(api.proceedQuotePendingToPendingPif(), true);
  assert.equal(els['pending-pif-view'].hidden, false);
  assert.equal(els['pp-pif-amount'].value, '$450.00');
  assert.equal(els['pp-pending-amount'].value, '$125.50');
  assert.equal(els['pp-pending-date'].value, '12/08/2026');
  assert.equal(els['pp-debit-date'].value, '12/04/2026');
});


test('Phase 4.1 & 4.2: unified Banks page tabs, deep links, config-only Brand Directory with Active Brand highlight, and zero hardcoded brands in index.html', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const brandsMod = require('../brands.config.js');

  // 4.2 Zero hardcoded brand names in index.html
  for (const brand of brandsMod.BRAND_NAMES) {
    assert.equal(html.includes(brand), false, `index.html must not hardcode brand "${brand}"`);
  }

  // 4.1 Banks tab switching & deep links
  const mkNode = (id = '') => {
    const classes = new Set();
    const attrs = {};
    const children = [];
    return {
      id,
      hidden: false,
      innerHTML: '',
      textContent: '',
      className: '',
      dataset: {},
      style: { setProperty() {} },
      children,
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      appendChild(c) { children.push(c); return c; },
      replaceChildren(...ns) { children.length = 0; children.push(...ns); },
      querySelectorAll: () => [],
      addEventListener() {},
    };
  };

  const els = {
    'desk-bank-btn': mkNode('desk-bank-btn'),
    'banks-tabs-bar': mkNode('banks-tabs-bar'),
    'banks-tab-routing': mkNode('banks-tab-routing'),
    'banks-tab-directory': mkNode('banks-tab-directory'),
    'bankview': mkNode('bankview'),
    'view-bank-directory': mkNode('view-bank-directory'),
    'brandsview': mkNode('brandsview'),
    'brand-cards-container': mkNode('brand-cards-container'),
  };

  const { api, context } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };
  context.document.createElement = () => mkNode();

  // Route to #bank-lookup -> By Routing # tab active
  api.routeTo('phone', 'bank', false);
  assert.equal(els['banks-tabs-bar'].hidden, false);
  assert.equal(els['bankview'].hidden, false);
  assert.equal(els['view-bank-directory'].hidden, true);
  assert.equal(els['banks-tab-routing'].getAttribute('aria-selected'), 'true');
  assert.equal(els['banks-tab-directory'].getAttribute('aria-selected'), 'false');

  // Switch via Directory tab click
  els['banks-tab-directory'].onclick();
  assert.equal(els['banks-tabs-bar'].hidden, false);
  assert.equal(els['bankview'].hidden, true);
  assert.equal(els['view-bank-directory'].hidden, false);
  assert.equal(els['banks-tab-directory'].getAttribute('aria-selected'), 'true');
  assert.equal(els['desk-bank-btn'].classList.contains('active'), true);

  // Switch back via By Routing # tab click
  els['banks-tab-routing'].onclick();
  assert.equal(els['bankview'].hidden, false);
  assert.equal(els['view-bank-directory'].hidden, true);

  // 4.2 Brand Directory renders all 8 JPBrands and highlights Active Brand from JPBrandState
  context.JPBrandState.set('Desert Ridge Lending');
  api.renderBrandCards();
  const cards = els['brand-cards-container'].children;
  assert.equal(cards.length, 8);
  assert.deepEqual(cards.map(c => c.dataset.brand), [...brandsMod.BRAND_NAMES]);
  const activeCards = cards.filter(c => c.dataset.activeBrand === 'true');
  assert.equal(activeCards.length, 1);
  assert.equal(activeCards[0].dataset.brand, 'Desert Ridge Lending');
  assert.match(activeCards[0].innerHTML, /Active Brand/);
});


test('Full index.html DOM boot loads all frontend scripts without TDZ or runtime errors and wires primary navigation buttons', () => {
  const dir = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);

  const els = {};
  function makeEl(id, tag = 'DIV') {
    const classes = new Set();
    const attrs = {};
    const listeners = {};
    const style = new Proxy({}, {
      get(t, k) {
        if (k === 'setProperty') return (p, v) => { t[p] = v; };
        if (k === 'removeProperty') return (p) => { delete t[p]; };
        return t[k] || '';
      },
      set(t, k, v) { t[k] = v; return true; }
    });
    const el = {
      id, tagName: tag, value: '', textContent: '', innerHTML: '', hidden: false, disabled: false, checked: false,
      className: '', dataset: {}, children: [], options: [], style,
      parentElement: null, parentNode: null,
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k] ?? null; },
      removeAttribute(k) { delete attrs[k]; },
      hasAttribute(k) { return k in attrs; },
      appendChild(c) { c.parentElement = el; c.parentNode = el; el.children.push(c); return c; },
      insertBefore(c) { c.parentElement = el; c.parentNode = el; el.children.push(c); return c; },
      removeChild(c) { const i = el.children.indexOf(c); if (i >= 0) el.children.splice(i, 1); return c; },
      replaceChildren(...ns) { el.children.length = 0; ns.forEach(n => el.appendChild(n)); },
      remove() {},
      add(opt) { el.options.push(opt); el.children.push(opt); },
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
      removeEventListener() {},
      dispatchEvent() { return true; },
      focus() {},
      blur() {},
      select() {},
      scrollIntoView() {},
      scrollTo() {},
      closest() { return null; },
      matches() { return false; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 30, right: 100, bottom: 30 }; },
    };
    if (id) els[id] = el;
    return el;
  }

  for (const id of ids) {
    const m = html.match(new RegExp(`<([a-zA-Z0-9-]+)[^>]*\\bid="${id}"`));
    makeEl(id, m ? m[1].toUpperCase() : 'DIV');
  }

  const mkStorage = () => {
    const m = new Map();
    return {
      getItem: k => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: k => m.delete(k),
      clear: () => m.clear(),
    };
  };

  const docEl = makeEl('', 'HTML');
  const body = makeEl('', 'BODY');
  const head = makeEl('', 'HEAD');
  const ctx = {
    console: { log() {}, warn() {}, error() {} },
    setTimeout: () => 1,
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: fn => fn(0),
    cancelAnimationFrame: () => {},
    URL,
    URLSearchParams,
    AbortController,
    AbortSignal,
    Intl,
    Date,
    Math,
    JSON,
    Promise,
    Map,
    Set,
    RegExp,
    Error,
    TypeError,
    localStorage: mkStorage(),
    sessionStorage: mkStorage(),
    location: { href: 'http://localhost/', hash: '', search: '', pathname: '/', origin: 'http://localhost' },
    history: { pushState() {}, replaceState() {} },
    navigator: { clipboard: { writeText: async () => {} }, userAgent: 'Mozilla/5.0' },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ authenticated: false }), text: async () => '{}' }),
    addEventListener() {},
    removeEventListener() {},
    CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    Event: class Event { constructor(t) { this.type = t; } },
    Option: class Option { constructor(text, value) { this.text = text; this.value = value; } },
    document: {
      readyState: 'complete',
      documentElement: docEl,
      body,
      head,
      title: '',
      activeElement: null,
      getElementById: id => els[id] || null,
      createElement: tag => makeEl('', String(tag).toUpperCase()),
      createTextNode: text => ({ nodeType: 3, textContent: String(text) }),
      createDocumentFragment: () => makeEl('', '#FRAGMENT'),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener() {},
      removeEventListener() {},
    },
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);

  const scripts = [
    'prepaint.js', 'brands.config.js', 'states.config.js', 'scripts.config.js',
    'epic-notes-data.js', 'epic-auto-detect.js', 'situation-finder.js',
    'home-showcase.js', 'paymentUtils.js', 'payroll-engine.js', 'api-client.js', 'bank-lookup-service.js',
    'auth-admin.js', 'lazy-loader.js', 'app.js', 'bank-lookup-ui.js'
  ];
  for (const s of scripts) {
    vm.runInContext(fs.readFileSync(path.join(dir, s), 'utf8'), ctx, { filename: s });
  }

  // Primary navigation handlers must be wired and responsive
  assert.equal(typeof els['desk-bank-btn'].onclick, 'function');
  assert.equal(typeof els['banks-tab-directory'].onclick, 'function');
  assert.equal(typeof els['desk-home-btn'].onclick, 'function');

  els['desk-bank-btn'].onclick();
  assert.equal(els['bankview'].hidden, false);
  els['banks-tab-directory'].onclick();
  assert.equal(els['view-bank-directory'].hidden, false);
  els['desk-home-btn'].onclick();
  assert.equal(els['homeview'].hidden, false);
});


test('Features 4, 5, 6: Situation Finder intent routing, Reply Co-Pilot UI hooks, and Five9 Auto-Draft EPIC Note UI hooks', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const finder = require('../situation-finder.js');

  // Feature 4: Plain-English Situation Finder matching & bundle resolution
  for (const query of ['ver', 'verify', 'verification', 'bank', 'pay', 've', 'payment request']) {
    assert.deepEqual(finder.searchSituations(query), [], query);
  }
  for (const [query, expected] of [
    ['bank verification', 'three-way-bank-call'],
    ['decision logic', 'three-way-bank-call'],
    ['west virginia', 'restricted-state'],
    ['PIF', 'payoff-pif'],
    ['cx asked about PIF today', 'payoff-pif'],
    ['cx wants to reschedule tomorrow', 'reschedule-payment'],
    ['cancel payment', 'rescind-loan-payment'],
    ['move due date', 'reschedule-payment'],
  ]) {
    assert.equal(finder.searchSituations(query)[0]?.id, expected, query);
  }

  const cancelMatches = finder.searchSituations('cx wants to cancel payment from yesterday');
  assert.ok(cancelMatches.length >= 1);
  assert.equal(cancelMatches[0].id, 'rescind-loan-payment');

  const pendingBranch = finder.resolveBundle('rescind-loan-payment', 'pending');
  assert.equal(pendingBranch.noteId, 'note-rescind-pending');
  assert.equal(pendingBranch.scriptId, 'rescind-loan');

  const processedBranch = finder.resolveBundle('rescind-loan-payment', 'processed');
  assert.equal(processedBranch.noteId, 'note-rescind-processed');
  assert.equal(processedBranch.scriptId, 'rescind-loan');

  const freezeMatches = finder.searchSituations('frozen credit');
  assert.equal(freezeMatches[0].id, 'credit-freeze-denial');
  assert.equal(freezeMatches[0].scriptId, 'credit-freeze-denial');

  const pifPendingMatches = finder.searchSituations('pay off with pending');
  assert.equal(pifPendingMatches[0].id, 'payoff-pif');
  const pifPendingBundle = finder.resolveBundle('payoff-pif', 'with-pending');
  assert.equal(pifPendingBundle.chatScript, 'pending-pif');
  assert.equal(pifPendingBundle.scriptId, 'pay-in-full-pending-disclosure');

  // Verify HTML hooks for Features 4, 5, 6
  for (const id of [
    'notes-situation-bar', 'notes-search-input', 'notes-situation-results',
    'grammar-mode-copilot-btn', 'grammar-copilot-intents', 'grammar-copilot-results',
    'fmt-draft-note-btn', 'fmt-draft-note-box', 'fmt-draft-scenario-badge',
    'fmt-draft-fields-row', 'fmt-draft-note-output', 'fmt-draft-copy-btn', 'fmt-draft-open-script-btn'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `#${id} must exist once`);
  }

  // Verify launchSituationBundle routes cleanly to Chat Desk and Phone Desk
  const mkNode = (id = '') => {
    const classes = new Set();
    return {
      id, hidden: false, value: '', textContent: '', innerHTML: '', dataset: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      setAttribute() {},
      addEventListener() {},
      querySelectorAll: () => [],
    };
  };
  const els = {
    'notesview': mkNode('notesview'),
    'payoffview': mkNode('payoffview'),
    'pending-pif-view': mkNode('pending-pif-view'),
    'notes-template-select': mkNode('notes-template-select'),
  };
  const { api, context } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };

  let openedScript = '';
  context.JPShiftScratchpad = {
    openScript(scriptId) { openedScript = scriptId; },
  };
  assert.equal(api.launchSituationBundle('credit-freeze-denial', '', { desk: 'phone' }), true);
  assert.equal(els['notesview'].hidden, false);
  assert.equal(els['notes-template-select'].value, 'note-credit-freeze-denial');
  assert.equal(openedScript, 'credit-freeze-denial');

  assert.equal(api.launchSituationBundle('payoff-pif', 'with-pending', { desk: 'chat' }), true);
  assert.equal(els['payoffview'].hidden, false);
});


test('Full-bleed Cinema Showcase homepage hides sidebar on public mode, exposes public tools in floating header, and includes WebGL beam, 3D interactive 51-state U.S. map, live Situation Finder playground, and FAQ', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');
  const showcaseMod = require('../home-showcase.js');
  const statesMod = require('../states.config.js');

  assert.match(html, /href="home-showcase\.css"/);
  assert.match(html, /src="home-showcase\.js"/);

  for (const id of [
    'public-showcase-header', 'pub-nav-ref-btn', 'pub-nav-ref-menu',
    'pub-nav-signin-btn', 'pub-nav-open-desk-btn', 'pub-nav-mobile-btn', 'pub-nav-mobile-drawer',
    'showcase-hero-canvas', 'showcase-word-reveal',
    'showcase-us-map-stage', 'showcase-us-map-plane', 'showcase-us-map-grid',
    'us-map-filters', 'us-map-3d-toggle', 'us-map-hud', 'us-map-hud-code', 'us-map-hud-name',
    'us-map-hud-status', 'us-map-hud-time', 'us-map-hud-tcpa', 'us-map-hud-codes', 'us-map-open-lookup-btn',
    'showcase-play-prompts', 'showcase-play-input', 'showcase-play-submit', 'showcase-play-result',
    'showcase-faq-list'
  ]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `#${id} must exist once`);
  }

  // Public header exposes core public routes (including Free Tools dropdown with Formatter, Grammar & Payroll) and keeps Warmup Drill and State Lookup out
  const headerSlice = html.slice(html.indexOf('id="public-showcase-header"'), html.indexOf('</header>', html.indexOf('id="public-showcase-header"')));
  for (const route of ['bank', 'formatter', 'grammar', 'payroll', 'bank-directory', 'address-guide', 'phonetics', 'about', 'testimonials', 'login']) {
    assert.ok(headerSlice.includes(`data-pub-route="${route}"`), `Public header must include route "${route}"`);
  }
  assert.ok(headerSlice.includes('>Bank Routing #<'), 'Public header should label the routing tool Bank Routing #');
  assert.ok(headerSlice.includes('>Free Tools<'), 'Public header dropdown should be labeled Free Tools');
  assert.ok(headerSlice.includes('pub-nav-about-glow'), 'About JP in homepage header must keep the luminous glowing pill effect');
  assert.equal(headerSlice.includes('data-pub-route="state-lookup"'), false, 'State Lookup must be removed from public header');
  assert.equal(headerSlice.includes('data-pub-route="drill"'), false, 'Warmup Drill must be removed from public header');
  const homeSliceCheck = html.slice(html.indexOf('<section id="homeview"'), html.indexOf('<section id="aboutview"'));
  assert.equal(homeSliceCheck.includes('Restricted - Do Not Lend'), false, 'Public homepage must not disclose company Do Not Lend states');
  assert.match(html, /Every tool built into JP Workspace/);
  assert.match(html, /sc-vs-matrix/);

  // CSS hides sidebar cleanly in public showcase mode
  assert.match(css, /body\.jp-public-showcase-mode\s+#workspace-sidebar/);
  assert.match(css, /body\.jp-public-showcase-mode\s+\.topbar/);
  assert.equal(typeof showcaseMod.syncShellMode, 'function');

  // 3D U.S. Map layout includes all 51 unique U.S. jurisdictions (50 states + DC) with zero overlapping cells
  assert.equal(showcaseMod.US_MAP_LAYOUT.length, 51, '3D U.S. map must include all 50 states + DC');
  const uniqueCodes = new Set(showcaseMod.US_MAP_LAYOUT.map(s => s.code));
  const uniqueCells = new Set(showcaseMod.US_MAP_LAYOUT.map(s => `${s.col},${s.row}`));
  assert.equal(uniqueCodes.size, 51, 'All 51 state/DC codes must be unique');
  assert.equal(uniqueCells.size, 51, 'All 51 map tile positions must be unique without overlap');
  for (const rc of statesMod.RESTRICTED_CODES) {
    assert.ok(uniqueCodes.has(rc), `Restricted state ${rc} must be on the 3D U.S. map`);
  }

  // Signed-in dashboard preservation test: sidebar/topbar MUST stay visible once authenticated
  // AND on any private desk route, while signed-out public pages show the floating public header.
  const showcaseSrc = fs.readFileSync(path.resolve(__dirname, '../home-showcase.js'), 'utf8');
  const bodyClasses = new Set();
  const pubHeader = { hidden: false, dataset: {}, querySelectorAll: () => [] };
  const signInBtn = { hidden: false };
  const openDeskBtn = { hidden: true };
  let mockSection = 'home';
  let mockAuthed = false;
  const mockCtx = {
    document: {
      readyState: 'complete',
      body: {
        classList: {
          toggle(cls, force) {
            if (force) bodyClasses.add(cls);
            else bodyClasses.delete(cls);
          },
          contains: cls => bodyClasses.has(cls)
        }
      },
      getElementById(id) {
        if (id === 'public-showcase-header') return pubHeader;
        if (id === 'pub-nav-signin-btn') return signInBtn;
        if (id === 'pub-nav-open-desk-btn') return openDeskBtn;
        return null;
      },
      addEventListener() { }
    },
    JPWorkspaceRouter: {
      getCurrentSection: () => mockSection,
      getCurrentDesk: () => 'phone'
    },
    JPAuth: {
      isAuthenticated: () => mockAuthed,
      isSessionPending: () => false,
      getState: () => ({ authenticated: mockAuthed, sessionHint: null })
    },
    addEventListener() { },
    matchMedia: () => ({ matches: false }),
    scrollY: 0,
    module: { exports: {} }
  };
  mockCtx.globalThis = mockCtx;
  vm.createContext(mockCtx);
  vm.runInContext(showcaseSrc, mockCtx);
  const shell = mockCtx.JPHomeShowcase;

  // 1. Signed-out on Overview (#home) -> public showcase mode ON
  shell.syncShellMode();
  assert.equal(bodyClasses.has('jp-public-showcase-mode'), true);
  assert.equal(bodyClasses.has('jp-home-cinema-active'), true);
  assert.equal(pubHeader.hidden, false);

  // 2. Signed-out on public Banks (#bank) -> public showcase mode ON, cinema mode OFF
  mockSection = 'bank';
  shell.syncShellMode({ section: 'bank' });
  assert.equal(bodyClasses.has('jp-public-showcase-mode'), true);
  assert.equal(bodyClasses.has('jp-home-cinema-active'), false);
  assert.equal(pubHeader.hidden, false);

  // 3. Signed-in on Phone Desk (#notes) even when called WITHOUT section -> full dashboard preserved!
  mockSection = 'notes';
  mockAuthed = true;
  shell.syncShellMode({ authenticated: true });
  assert.equal(bodyClasses.has('jp-public-showcase-mode'), false, 'Signed-in #notes must never hide sidebar/topbar');
  assert.equal(bodyClasses.has('jp-home-cinema-active'), false);
  assert.equal(pubHeader.hidden, true, 'Public floating header must stay hidden once signed in');

  // 4. Signed-in on Banks (#bank) or About JP (#about) -> full signed-in dashboard preserved!
  mockSection = 'bank';
  shell.syncShellMode({ section: 'bank' });
  assert.equal(bodyClasses.has('jp-public-showcase-mode'), false, 'Signed-in public tools must keep full signed-in dashboard');
  assert.equal(pubHeader.hidden, true);

  // 5. Local file:// (signed out) opening private desk (#notes) -> full workspace dashboard shown!
  mockAuthed = false;
  mockSection = 'notes';
  shell.syncShellMode({ section: 'notes' });
  assert.equal(bodyClasses.has('jp-public-showcase-mode'), false, 'Private desk routes must always show workspace sidebar/topbar');
  assert.equal(pubHeader.hidden, true);
});

test('Audit Batch 1: Chat Desk sessionStorage persists only allowlisted non-PII slot metadata, purges legacy PII key, and app.js validates browserSessionBound auth hints', () => {
  const mkInput = (id, value = '') => {
    const classes = new Set();
    const attrs = {};
    return {
      id,
      value,
      textContent: '',
      hidden: false,
      disabled: false,
      checked: false,
      dataset: {},
      style: { setProperty() {} },
      options: [],
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      add(opt) { this.options.push(opt); if (!this.value) this.value = opt.value; },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute: k => attrs[k],
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      addEventListener() {},
      dispatchEvent() {},
    };
  };

  const sessionMap = {
    jp_workspace_chat_slots_v1: JSON.stringify({
      activeIndex: 0,
      slots: [{ payName: 'Legacy Leak', payLastFour: '9999' }],
    }),
  };
  const localMap = {
    'jp-workspace.auth-hint.v1': JSON.stringify({
      role: 'agent',
      browserSessionBound: true,
      ts: Date.now(),
    }),
  };
  const sessionStorageMock = {
    getItem: k => (Object.prototype.hasOwnProperty.call(sessionMap, k) ? sessionMap[k] : null),
    setItem: (k, v) => { sessionMap[k] = String(v); },
    removeItem: k => { delete sessionMap[k]; },
  };
  const localStorageMock = {
    getItem: k => (Object.prototype.hasOwnProperty.call(localMap, k) ? localMap[k] : null),
    setItem: (k, v) => { localMap[k] = String(v); },
    removeItem: k => { delete localMap[k]; },
  };

  const els = {
    'pay-brand': mkInput('pay-brand', 'Minto Money'),
    'pay-name': mkInput('pay-name', ''),
    'pay-amount': mkInput('pay-amount', '$'),
    'pay-lastfour': mkInput('pay-lastfour', ''),
    'pay-phone': mkInput('pay-phone', ''),
    'raw': mkInput('raw', ''),
    'pay-tab': mkInput('pay-tab', ''),
    'quote-tab': mkInput('quote-tab', ''),
  };
  els['pay-tab'].classList.add('active');

  const ctx = {
    document: {
      documentElement: { dataset: {}, style: {}, classList: { add() {}, remove() {} } },
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      querySelector: () => null,
      createElement: tag => mkInput(`dyn-${tag}`),
      addEventListener() {},
    },
    window: { addEventListener() {}, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) },
    location: { protocol: 'file:', hash: '#pay-off', search: '' },
    localStorage: localStorageMock,
    sessionStorage: sessionStorageMock,
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    fetch() { throw Error('No network'); },
    module: { exports: {} },
  };
  ctx.window.location = ctx.location;
  vm.createContext(ctx);
  runAppBundle(ctx);
  const api = ctx.module.exports;

  // 1) Legacy PII key must be purged on boot by restoreChatSlots()
  assert.equal(sessionMap['jp_workspace_chat_slots_v1'], undefined, 'Legacy chat slots key must be purged on restore');

  // 2) Populate slot 0 with rich customer PII and switch to slot 1
  els['pay-brand'].value = 'Birch Lending';
  els['pay-name'].value = 'Alice Confidential';
  els['pay-amount'].value = '$1,245.50';
  els['pay-lastfour'].value = '4821';
  els['raw'].value = 'Customer: Alice Confidential SSN 123-45-6789 acct 4821';
  const stateBefore = api.getChatSessionState();
  stateBefore.slots[0].brandTouched = true;
  stateBefore.slots[0].ppName = 'Alice Confidential';
  stateBefore.slots[0].tpCustomerName = 'Alice Confidential';
  stateBefore.slots[0].fmtSummary = 'Alice paid $1,245.50';
  stateBefore.slots[0].quickFill = { name: 'Alice Confidential', last4: '4821', amount: '$1,245.50' };
  api.switchChatSlot(1);

  // In-memory switching still holds all customer PII in RAM
  assert.equal(api.getChatSessionState().slots[0].payName, 'Alice Confidential');
  assert.equal(api.getChatSessionState().slots[0].payLastFour, '4821');
  assert.equal(api.getChatSessionState().activeIndex, 1);

  // sessionStorage must contain ONLY allowlisted non-PII metadata under jp-workspace.chat-slots-meta.v1
  assert.equal(sessionMap['jp_workspace_chat_slots_v1'], undefined);
  const rawStored = sessionMap[api.CHAT_SLOTS_META_STORAGE_KEY];
  assert.ok(rawStored, 'Allowlisted metadata key must be persisted');
  for (const forbidden of ['Alice Confidential', '1,245.50', '4821', '123-45-6789', 'payName', 'payAmount', 'payLastFour', 'fmtSummary', 'quickFill', 'ppName', 'tpCustomerName', '"raw"']) {
    assert.equal(rawStored.includes(forbidden), false, `sessionStorage must never contain PII or form key: ${forbidden}`);
  }

  const parsedMeta = JSON.parse(rawStored);
  assert.equal(parsedMeta.activeIndex, 1);
  assert.equal(parsedMeta.slots.length, 4);
  assert.deepEqual(
    Object.keys(parsedMeta.slots[0]).sort(),
    ['activeScript', 'brand', 'brandTouched', 'payScriptVersion', 'payoffMode', 'section']
  );
  assert.equal(parsedMeta.slots[0].brand, 'Birch Lending');
  assert.equal(parsedMeta.slots[0].brandTouched, true);

  // 3) Restoring from sessionStorage recreates empty PII fields while restoring non-PII brand & brand phone
  sessionMap['jp_workspace_chat_slots_v1'] = '{"slots":[{"payName":"Stale Leak"}]}';
  api.restoreChatSlots();
  assert.equal(sessionMap['jp_workspace_chat_slots_v1'], undefined, 'Legacy key must be purged again on restore');
  const restored = api.getChatSessionState();
  assert.equal(restored.activeIndex, 1);
  assert.equal(restored.slots[0].brand, 'Birch Lending');
  assert.equal(restored.slots[0].payPhone, '(833) 742-4724');
  assert.equal(restored.slots[0].payName, '');
  assert.equal(restored.slots[0].payLastFour, '');
  assert.equal(restored.slots[0].raw, '');
  assert.equal(restored.slots[0].quickFill, null);

  // Restore both pre-rename spellings from the existing metadata schema.
  parsedMeta.slots[1].brand = ' River Vally ';
  parsedMeta.slots[2].brand = 'RIVER VALLEY';
  sessionMap[api.CHAT_SLOTS_META_STORAGE_KEY] = JSON.stringify(parsedMeta);
  api.restoreChatSlots();
  assert.equal(els['pay-brand'].value, 'River Valley Loans');
  for (const slot of api.getChatSessionState().slots.slice(1, 3)) {
    assert.equal(slot.brand, 'River Valley Loans');
    assert.equal(slot.ppDba, 'River Valley Loans');
    assert.equal(slot.payPhone, '(833) 987-4837');
  }

  // 4) app.js hasValidStoredAuthHint() respects browserSessionBound against sessionStorage
  assert.equal(api.hasValidStoredAuthHint(), false, 'Stale browserSessionBound hint without active sessionStorage must be false');
  sessionMap['jp-workspace.browser-session.v1'] = 'active';
  assert.equal(api.hasValidStoredAuthHint(), true, 'Active browserSessionBound hint with active sessionStorage must be true');
});

test('Audit Batch 2: All 8 brands pass WCAG AA contrast (>= 4.5:1), dark-mode brand logo plates and container-query chat tabs work cleanly', () => {
  const brandsMod = require('../brands.config.js');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  const relLum = hex => {
    const ch = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255)
      .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const contrastRatio = (a, b) => (Math.max(relLum(a), relLum(b)) + 0.05) / (Math.min(relLum(a), relLum(b)) + 0.05);

  const allBrands = brandsMod.BRAND_REGISTRY;
  assert.equal(allBrands.length, 8);
  for (const brand of allBrands) {
    const ratio = contrastRatio(brand.primaryColor, brand.textOnPrimary);
    assert.ok(
      ratio >= 4.5,
      `${brand.name} (${brand.primaryColor} on ${brand.textOnPrimary}) must meet WCAG AA 4.5:1 (got ${ratio.toFixed(2)}:1)`
    );
  }

  // Dark-mode light-plate backdrop on brand logos
  assert.match(
    css,
    /:root\[data-theme="dark"\]\s+\.brand-logo-wrap,\s*:root\[data-theme="dark"\]\s+\.brand-logo-badge[\s\S]*?background:\s*rgba\(255,\s*255,\s*255,\s*0\.92\)/
  );

  // Brand-aware color-mix() active slot background (no hardcoded blue active background)
  assert.match(css, /\.chat-slot-item\.active\s*\{[\s\S]*?background:\s*color-mix\(in srgb,\s*var\(--brand-primary/);
  assert.match(css, /:root\[data-theme="dark"\]\s+\.chat-slot-item\.active\s*\{[\s\S]*?background:\s*color-mix\(in srgb,\s*var\(--brand-primary/);
  assert.doesNotMatch(css, /\.chat-slot-item\.active\s*\{[^}]*background:\s*rgba\(59,\s*130,\s*246/);

  // Container query on .chat-session-bar for 2x2 responsive tabs
  assert.match(css, /\.chat-session-bar\s*\{[^}]*container-type:\s*inline-size;/);
  assert.match(css, /@container\s+chat-session-bar\s*\(max-width:\s*860px\)\s*\{[\s\S]*?\.chat-session-tabs\s*\{[\s\S]*?repeat\(2,\s*minmax\(0,\s*1fr\)\)/);

  // Active empty tab renders .chat-slot-brand-pill immediately (zero layout shift), while untouched inactive tabs omit it
  const mkNode = (id, tag = 'DIV') => {
    const classes = new Set();
    const attrs = {};
    const node = {
      id,
      tagName: tag,
      className: '',
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: { setProperty(k, v) { this[k] = v; }, getPropertyValue(k) { return this[k] || ''; } },
      options: [],
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      add(opt) { this.options.push(opt); if (!this.value) this.value = opt.value; },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute: k => attrs[k],
      appendChild(c) { this.children.push(c); return c; },
      replaceChildren(...ns) { this.children.length = 0; this.children.push(...ns); },
      addEventListener() {},
    };
    return node;
  };
  const els = {
    'pay-brand': mkNode('pay-brand', 'SELECT'),
    'pay-phone': mkNode('pay-phone', 'INPUT'),
    'chat-session-tabs': mkNode('chat-session-tabs', 'DIV'),
  };
  const ctx = {
    document: {
      documentElement: { dataset: {}, style: {}, classList: { add() {}, remove() {} } },
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      querySelector: () => null,
      createElement: tag => mkNode(`dyn-${tag}`, tag.toUpperCase()),
      addEventListener() {},
    },
    window: { addEventListener() {}, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) },
    location: { protocol: 'file:', hash: '#pay-off', search: '' },
    localStorage: { getItem: () => null, setItem() {} },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    fetch() { throw Error('No network'); },
    module: { exports: {} },
  };
  ctx.window.location = ctx.location;
  vm.createContext(ctx);
  runAppBundle(ctx);

  const tab1Btn = els['chat-session-tabs'].children[0].children[0];
  assert.equal(tab1Btn.children.length, 4, 'Active empty tab must render [logo, title, brandPill, summary] immediately');
  assert.equal(tab1Btn.children[2].className, 'chat-slot-brand-pill');
  assert.equal(tab1Btn.children[2].textContent, 'MM');
  assert.equal(tab1Btn.children[3].textContent, 'Empty');

  const tab2Btn = els['chat-session-tabs'].children[1].children[0];
  assert.equal(tab2Btn.children.length, 3, 'Untouched inactive tab must remain [dot, title, summary] without brand pill');
  assert.equal(tab2Btn.children[2].textContent, 'Empty');
});

test('Audit Batch 3: Dead code removed, template counts standardized to 51, .form-row container query & alignment fixed, and reduced-motion/mobile map polish active', () => {
  const appSrc = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const aiAssistSrc = fs.readFileSync(path.resolve(__dirname, '../api/ai-assist.mjs'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const showcaseCss = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');

  // 1) Dead code and no-op buttons removed
  assert.doesNotMatch(appSrc, /\brenderBrandQuickRefStrip\b/);
  assert.doesNotMatch(appSrc, /\brenderHomeEnvChatPreview\b/);
  assert.doesNotMatch(appSrc, /\brenderHomeEnvPhonePreview\b/);
  assert.doesNotMatch(html, /id="home-env-chat-toggle"/);
  assert.doesNotMatch(html, /id="home-env-phone-toggle"/);
  assert.doesNotMatch(aiAssistSrc, /\bALLOWED_GRAMMAR_MODELS\b/);

  // auth-admin.js requestJson delegates cleanly to JPApiClient without duplicate manual fetch fallback
  const reqJsonBlock = authAdminSrc.slice(
    authAdminSrc.indexOf('async function requestJson('),
    authAdminSrc.indexOf('const UPDATE_CATEGORY_LABELS')
  );
  assert.match(reqJsonBlock, /client\.apiRequest\(/);
  assert.doesNotMatch(reqJsonBlock, /await\s+globalThis\.fetch\(/, 'requestJson must not duplicate manual fetch fallback');

  // 2) Stale template counts standardized to 51
  for (const [label, src] of [['index.html', html], ['app.js', appSrc], ['auth-admin.js', authAdminSrc]]) {
    assert.doesNotMatch(src, /\b62\s+(?:EPIC|required)/i, `${label} must not contain stale 62 EPIC template count`);
    assert.doesNotMatch(src, /\b49\s+EPIC/i, `${label} must not contain stale 49 EPIC template count`);
    assert.doesNotMatch(src, /\b50\s+templates\b/i, `${label} must not contain stale 50 templates count`);
  }
  assert.match(html, /Search notes or describe a situation/);
  assert.match(html, />All \(51\)</);
  assert.match(html, />51 templates</);
  assert.match(authAdminSrc, /51 required templates/);
  assert.match(authAdminSrc, /51 EPIC templates/);

  // 3) #use-quote inline style removed + .form-row alignment & container query
  const useQuoteTag = html.match(/<button[^>]*id="use-quote"[^>]*>/);
  assert.ok(useQuoteTag, '#use-quote button must exist');
  assert.doesNotMatch(useQuoteTag[0], /\bstyle="/, '#use-quote must not use inline style attribute');
  assert.match(useQuoteTag[0], /use-quote-inline-btn/);
  assert.match(css, /\.use-quote-inline-btn\s*\{/);
  assert.match(css, /#payoffview\s+\.prompter-grid\s+\.card-body\s*\{[\s\S]*?container-type:\s*inline-size;/);
  assert.match(css, /@container\s+prompter-form\s*\(max-width:\s*420px\)\s*\{[\s\S]*?grid-template-columns:\s*1fr;/);

  // 4) Homepage reduced-motion pauses About JP glow and mobile map has scroll affordance
  assert.match(
    showcaseCss,
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.pub-nav-link\.pub-nav-about-glow::before,\s*\.pub-nav-link\.pub-nav-about-glow::after[\s\S]*?animation:\s*none\s*!important/
  );
  assert.match(showcaseCss, /\.sc-usmap-stage::before\s*\{[\s\S]*?pointer-events:\s*none/);
  assert.match(showcaseCss, /\.sc-usmap-stage::after\s*\{[\s\S]*?pointer-events:\s*none/);
});

test('Audit Batch 4A: Dead legacy .home-* CSS pruned from style.css, redundant !important stripped from home-showcase.css, and CSS braces stay balanced', () => {
  const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const showcaseCss = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');

  // 1) Dead legacy .home-* selectors and keyframes must be absent from style.css
  for (const deadSelector of [
    /\.home-hero\b/,
    /\.home-hub-path\b/,
    /\.home-env-band\b/,
    /\.home-finale-card\b/,
    /\.home-footer-brand\b/,
    /@keyframes\s+home-enter-rise\b/,
    /@keyframes\s+home-signal-flow\b/
  ]) {
    assert.doesNotMatch(styleCss, deadSelector, `Dead legacy rule ${deadSelector} must be pruned from style.css`);
  }

  // 2) Live .home-* / .homeview-* selectors must remain intact in style.css
  for (const liveSelector of [
    /\.home-sandbox\b/,
    /\.home-story-body\s*>\s*p\s*\{/,
    /\.home-example\s*\{/,
    /\.homeview-panel\b/,
    /\.home-problem-grid\b/,
    /\.home-demo-chrome\b/
  ]) {
    assert.match(styleCss, liveSelector, `Live selector ${liveSelector} must remain in style.css`);
  }

  // 3) Redundant !important declarations stripped from #homeview.showcase-root rules in home-showcase.css
  const totalImportant = (showcaseCss.match(/!important/g) || []).length;
  assert.ok(totalImportant < 40, `Expected < 40 !important declarations in home-showcase.css, got ${totalImportant}`);

  const sandboxBlock = showcaseCss.match(/#homeview\.showcase-root\s+\.home-sandbox\s*\{[^}]*\}/);
  assert.ok(sandboxBlock, '#homeview.showcase-root .home-sandbox rule must exist');
  assert.doesNotMatch(sandboxBlock[0], /!important/, '#homeview.showcase-root .home-sandbox must not use !important');

  const bankStatBlock = showcaseCss.match(/#homeview\.showcase-root\s+\.home-bank-stat\s*\{[^}]*\}/);
  assert.ok(bankStatBlock, '#homeview.showcase-root .home-bank-stat rule must exist');
  assert.doesNotMatch(bankStatBlock[0], /!important/, '#homeview.showcase-root .home-bank-stat must not use !important');

  // 4) Balanced braces check across both stylesheets (ignoring comments & strings)
  const checkBalancedBraces = (cssText, label) => {
    let depth = 0;
    let inComment = false;
    let inStr = null;
    for (let i = 0; i < cssText.length; i++) {
      const ch = cssText[i];
      const nx = cssText[i + 1];
      if (inComment) {
        if (ch === '*' && nx === '/') { inComment = false; i++; }
        continue;
      }
      if (inStr) {
        if (ch === '\\') { i++; continue; }
        if (ch === inStr) inStr = null;
        continue;
      }
      if (ch === '/' && nx === '*') { inComment = true; i++; continue; }
      if (ch === '"' || ch === "'") { inStr = ch; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        assert.ok(depth >= 0, `${label} has unexpected closing brace`);
      }
    }
    assert.equal(depth, 0, `${label} must have balanced CSS braces`);
  };
  checkBalancedBraces(styleCss, 'style.css');
  checkBalancedBraces(showcaseCss, 'home-showcase.css');
});

test('Audit Batch 5A: CSP-safe JPLazyLoader, on-demand agent-drill.js extraction, deferred hydration replay, and unloaded logout wipe', async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

  // 1) index.html loads lazy-loader.js before app.js and does NOT eagerly include agent-drill.js
  const lazyIdx = html.indexOf('<script src="lazy-loader.js"></script>');
  const appIdx = html.indexOf('<script src="app.js"></script>');
  assert.ok(lazyIdx !== -1 && appIdx !== -1 && lazyIdx < appIdx, 'lazy-loader.js must load before app.js in index.html');
  assert.doesNotMatch(html, /<script[^>]+src="agent-drill\.js"/i, 'agent-drill.js must NOT be eagerly loaded in index.html');
  assert.doesNotMatch(appSrc, /HARD_SCENARIO_BANK/, 'JPAgentDrill implementation must be extracted out of app.js');

  // 2) Unit test JPLazyLoader security validation, deduplication, error eviction & retry
  const appendedScripts = [];
  const appendedLinks = [];
  const makeFakeEl = tag => {
    const attrs = {};
    const el = {
      tagName: tag.toUpperCase(),
      dataset: {},
      parentNode: null,
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k] ?? el[k] ?? null; },
      remove() {
        const list = tag === 'script' ? appendedScripts : appendedLinks;
        const idx = list.indexOf(el);
        if (idx !== -1) list.splice(idx, 1);
      }
    };
    return el;
  };
  const fakeHead = {
    appendChild(el) {
      el.parentNode = fakeHead;
      if (el.tagName === 'SCRIPT') appendedScripts.push(el);
      else appendedLinks.push(el);
      return el;
    },
    removeChild(el) { el.remove(); }
  };
  const loaderCtx = {
    document: {
      head: fakeHead,
      createElement: tag => makeFakeEl(tag),
      querySelectorAll: sel => (sel.startsWith('script') ? appendedScripts : appendedLinks)
    }
  };
  loaderCtx.globalThis = loaderCtx;
  vm.createContext(loaderCtx);
  vm.runInContext(lazyLoaderSource, loaderCtx);
  const loader = loaderCtx.JPLazyLoader;
  assert.ok(loader, 'JPLazyLoader must be exposed on globalThis');

  // Unsafe URLs must be rejected
  for (const unsafe of [
    'https://evil.com/x.js',
    'http://evil.com/x.js',
    '//evil.com/x.js',
    '../secret.js',
    '/abs/path.js',
    'javascript:alert(1)',
    'data:text/javascript,alert(1)',
    'style.css'
  ]) {
    await assert.rejects(() => loader.loadScript(unsafe), /Unsafe or invalid script path/);
  }
  assert.equal(appendedScripts.length, 0, 'Unsafe URLs must never append script elements');

  // Deduplicate concurrent same-origin script loads into a single <script> tag
  const p1 = loader.loadScript('agent-drill.js');
  const p2 = loader.loadScript('agent-drill.js');
  assert.equal(appendedScripts.length, 1, 'Concurrent loadScript calls must append only one <script> tag');
  assert.equal(appendedScripts[0].getAttribute('data-jp-lazy'), 'true');
  assert.equal(loader.isLoaded('agent-drill.js'), false);

  // Error eviction removes failed element and allows a clean retry
  appendedScripts[0].onerror();
  await assert.rejects(() => p1, /Failed to load script/);
  await assert.rejects(() => p2, /Failed to load script/);
  assert.equal(appendedScripts.length, 0, 'Failed script tag must be removed from DOM');
  assert.equal(loader.isLoaded('agent-drill.js'), false);

  // Retry succeeds and resolves subsequent calls immediately
  const p3 = loader.loadScript('agent-drill.js');
  assert.equal(appendedScripts.length, 1, 'Retry must append a fresh <script> tag');
  appendedScripts[0].onload();
  assert.equal(await p3, 'agent-drill.js');
  assert.equal(loader.isLoaded('agent-drill.js'), true);
  assert.equal(await loader.loadScript('agent-drill.js'), 'agent-drill.js');
  assert.equal(appendedScripts.length, 1, 'Loaded script must not be re-appended');

  // Stylesheet loader validates & deduplicates too
  await assert.rejects(() => loader.loadStylesheet('https://evil.com/x.css'), /Unsafe or invalid stylesheet path/);
  const cssP1 = loader.loadStylesheet('extra.css');
  const cssP2 = loader.loadStylesheet('extra.css');
  assert.equal(appendedLinks.length, 1);
  appendedLinks[0].onload();
  assert.equal(await cssP1, 'extra.css');
  assert.equal(await cssP2, 'extra.css');

  // 3) Deferred hydration & on-demand load when app.js boots WITHOUT agent-drill.js
  const stored = {
    'jp-workspace.drill-best.v1': '95',
    'jp-workspace.drill-stats.v1': JSON.stringify({ bestScore: 95, ownerUserId: 'prev-agent' })
  };
  const loadedScripts = [];
  const rootEl = { dataset: {}, style: {} };
  const lazyAppCtx = {
    document: {
      documentElement: rootEl,
      head: { appendChild() {} },
      getElementById: () => null,
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener() {}
    },
    window: { addEventListener() {}, scrollTo() {} },
    history: { pushState() {}, replaceState() {} },
    location: { protocol: 'file:', hash: '', search: '' },
    localStorage: {
      getItem: k => (k in stored ? stored[k] : null),
      setItem: (k, v) => { stored[k] = String(v); },
      removeItem: k => { delete stored[k]; }
    },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    fetch() { throw Error('Must not fetch in unit test'); },
    module: { exports: {} }
  };
  lazyAppCtx.window.location = lazyAppCtx.location;
  lazyAppCtx.globalThis = lazyAppCtx;
  vm.createContext(lazyAppCtx);
  runAppBundle(lazyAppCtx, { includeAgentDrill: false });

  assert.equal(lazyAppCtx.JPAgentDrill, undefined, 'agent-drill.js must not be loaded initially');

  // Cloud hydration queues pending drill stats without loading agent-drill.js
  lazyAppCtx.JPWorkspaceCloudSync.hydrate(
    { drillStats: { bestScore: 140, totalRuns: 4, badges: ['first-spark', 'sprint-ace'] } },
    'user-lazy'
  );
  assert.equal(lazyAppCtx.__jpPendingDrillHydration?.stats?.bestScore, 140);
  assert.equal(lazyAppCtx.__jpPendingDrillHydration?.userId, 'user-lazy');

  // Mock JPLazyLoader.loadScript to dynamically execute agent-drill.js when navigating to #agent-drill
  lazyAppCtx.JPLazyLoader = {
    loadScript: async src => {
      loadedScripts.push(src);
      if (src === 'agent-drill.js') {
        vm.runInContext(agentDrillSource, lazyAppCtx);
      }
      return src;
    }
  };
  lazyAppCtx.JPWorkspaceRouter.routeTo('phone', 'drill');
  await new Promise(r => setImmediate(r));
  assert.deepEqual(loadedScripts, ['agent-drill.js'], 'Navigating to #agent-drill must lazy-load agent-drill.js');
  assert.ok(lazyAppCtx.JPAgentDrill, 'JPAgentDrill must initialize after lazy load');
  assert.equal(lazyAppCtx.__jpPendingDrillHydration, null, 'Pending hydration must be cleared after replay');
  assert.equal(lazyAppCtx.JPAgentDrill.getStats().bestScore, 140, 'Deferred hydration must replay bestScore into JPAgentDrill');

  // 4) Logout wipe clears __jpPendingDrillHydration and localStorage drill keys even when agent-drill.js is never loaded
  const storedUnloaded = {
    'jp-workspace.drill-best.v1': '110',
    'jp-workspace.drill-stats.v1': JSON.stringify({ bestScore: 110, ownerUserId: 'agent-a' })
  };
  const wipeCtx = {
    document: {
      documentElement: { dataset: {}, style: {} },
      getElementById: () => null,
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener() {}
    },
    window: { addEventListener() {}, scrollTo() {} },
    history: { pushState() {}, replaceState() {} },
    location: { protocol: 'file:', hash: '', search: '' },
    localStorage: {
      getItem: k => (k in storedUnloaded ? storedUnloaded[k] : null),
      setItem: (k, v) => { storedUnloaded[k] = String(v); },
      removeItem: k => { delete storedUnloaded[k]; }
    },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    fetch() { throw Error('Must not fetch in unit test'); },
    module: { exports: {} }
  };
  wipeCtx.window.location = wipeCtx.location;
  wipeCtx.globalThis = wipeCtx;
  vm.createContext(wipeCtx);
  runAppBundle(wipeCtx, { includeAgentDrill: false });

  wipeCtx.JPWorkspaceCloudSync.hydrate({ drillStats: { bestScore: 110 } }, 'agent-a');
  assert.ok(wipeCtx.__jpPendingDrillHydration, 'Pending hydration should be queued before wipe');
  wipeCtx.JPWorkspaceWipeSession({ resetDrillLocal: true });
  assert.equal(wipeCtx.__jpPendingDrillHydration, null, 'Wipe must clear __jpPendingDrillHydration');
  assert.equal(storedUnloaded['jp-workspace.drill-best.v1'], undefined, 'Wipe must remove drill-best localStorage key even when drill script is unloaded');
  assert.equal(storedUnloaded['jp-workspace.drill-stats.v1'], undefined, 'Wipe must remove drill-stats localStorage key even when drill script is unloaded');
});

test('Hotfix: First-paint #homeview flash eliminated via home-showcase.css specificity fix, prepaint.js publicHashes, and app.js suppressHomeForAuth', () => {
  const showcaseCss = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');
  const prepaintSrc = fs.readFileSync(path.resolve(__dirname, '../prepaint.js'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

  // 1) home-showcase.css must NOT use display: block !important on #homeview.showcase-root
  const baseBlock = showcaseCss.match(/#homeview\.homeview-panel\.showcase-root,\s*#homeview\.showcase-root\s*\{[^}]*\}/);
  assert.ok(baseBlock, '#homeview.showcase-root base rule must exist');
  assert.match(baseBlock[0], /display:\s*block\s*;/);
  assert.doesNotMatch(baseBlock[0], /display:\s*block\s*!important/, '#homeview.showcase-root must not override pre-paint hide with display: block !important');

  // 2) home-showcase.css must explicitly hide :root.jp-prepaint-hide-home #homeview.showcase-root with !important
  assert.match(
    showcaseCss,
    /:root\.jp-prepaint-hide-home\s+#homeview\.homeview-panel\.showcase-root,\s*:root\.jp-prepaint-hide-home\s+#homeview\.showcase-root,\s*#homeview\.showcase-root\[hidden\]\s*\{\s*display:\s*none\s*!important;\s*\}/
  );

  // 3) prepaint.js adds jp-prepaint-hide-home on #notes (even without auth hint) and covers state-lookup routes
  const runPrepaint = (hash, authHint = null) => {
    const classes = new Set();
    const rootEl = {
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c)
      }
    };
    const ctx = {
      document: { documentElement: rootEl },
      window: { location: { hash, search: '' } },
      localStorage: { getItem: k => (k === 'jp-workspace.auth-hint.v1' ? authHint : null) },
      sessionStorage: { getItem: () => null },
      URLSearchParams
    };
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(prepaintSrc, ctx);
    return classes;
  };

  const notesClasses = runPrepaint('#notes');
  assert.equal(notesClasses.has('jp-prepaint-hide-home'), true, '#notes must set jp-prepaint-hide-home before first paint');
  assert.equal(notesClasses.has('jp-prepaint-public-showcase'), false, '#notes must not set jp-prepaint-public-showcase');

  const homeClasses = runPrepaint('');
  assert.equal(homeClasses.has('jp-prepaint-hide-home'), false, 'Signed-out root / must not hide #homeview');
  assert.equal(homeClasses.has('jp-prepaint-public-showcase'), true, 'Signed-out root / must set jp-prepaint-public-showcase');
  assert.equal(homeClasses.has('jp-prepaint-home-cinema'), true, 'Signed-out root / must set jp-prepaint-home-cinema');

  for (const stateHash of ['#state-lookup', '#area-codes', '#states']) {
    const sc = runPrepaint(stateHash);
    assert.equal(sc.has('jp-prepaint-hide-home'), true, `${stateHash} must hide #homeview before first paint`);
    assert.equal(sc.has('jp-prepaint-public-showcase'), true, `${stateHash} must be recognized in publicHashes`);
  }

  // 4) app.js hardens suppressHomeForAuth and sets homeview.hidden before removing jp-prepaint-hide-home
  const suppressIdx = appSrc.indexOf('const suppressHomeForAuth = isHome && (');
  const hideAssignIdx = appSrc.indexOf("if ($('homeview')) $('homeview').hidden = !isHome || suppressHomeForAuth;");
  const classRemoveIdx = appSrc.indexOf("document.documentElement?.classList?.remove?.('jp-prepaint-hide-home');");
  assert.ok(suppressIdx !== -1 && hideAssignIdx > suppressIdx && classRemoveIdx > hideAssignIdx);
  assert.match(appSrc.slice(suppressIdx, hideAssignIdx), /sessionHint\s*\|\|\s*hasStoredAuthHint/);
});

test('Hotfix: First-paint Overview title & subnav masked and instant session-restore shell shown on signed-in refresh', () => {
  const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const prepaintSrc = fs.readFileSync(path.resolve(__dirname, '../prepaint.js'), 'utf8');
  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

  // 1) style.css pre-paint rules mask subnav & Overview title and display auth-checking-shell on auth-restoring
  assert.match(styleCss, /:root\.jp-prepaint-hide-home\s+#subnav-container\s*\{\s*display:\s*none\s*!important;\s*\}/);
  assert.match(styleCss, /:root\.jp-prepaint-hide-home\s+#topbar-section-title\s*\{\s*visibility:\s*hidden;\s*\}/);
  assert.match(styleCss, /:root\.jp-prepaint-auth-restoring\s+#authview\s*\{\s*display:\s*block\s*!important;\s*\}/);
  assert.match(styleCss, /:root\.jp-prepaint-auth-restoring\s+#auth-checking-shell\s*\{\s*display:\s*flex\s*!important;\s*\}/);
  assert.match(styleCss, /:root\.jp-prepaint-auth-restoring\s+#auth-split-shell\s*\{\s*display:\s*none\s*!important;\s*\}/);

  // 2) prepaint.js sets jp-prepaint-auth-restoring ONLY when signed-in on home or protected routes
  const runPrepaint = (hash, { authed = false } = {}) => {
    const classes = new Set();
    const rootEl = {
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c)
      }
    };
    const ctx = {
      document: { documentElement: rootEl },
      window: { location: { hash, search: '' } },
      localStorage: {
        getItem: k => (authed && k === 'jp-workspace.auth-hint.v1'
          ? JSON.stringify({ browserSessionBound: true, displayName: 'Agent' })
          : null)
      },
      sessionStorage: {
        getItem: k => (authed && k === 'jp-workspace.browser-session.v1' ? 'active' : null)
      },
      URLSearchParams
    };
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(prepaintSrc, ctx);
    return classes;
  };

  // Signed-in protected route & root home: MUST enable jp-prepaint-auth-restoring
  for (const hash of ['#notes', '#pay-off', '', '#home']) {
    const cls = runPrepaint(hash, { authed: true });
    assert.equal(cls.has('jp-prepaint-hide-home'), true, `Signed-in ${hash || '/'} must set jp-prepaint-hide-home`);
    assert.equal(cls.has('jp-prepaint-auth-restoring'), true, `Signed-in ${hash || '/'} must set jp-prepaint-auth-restoring`);
    assert.equal(cls.has('jp-prepaint-public-showcase'), false);
  }

  // Signed-in public non-home routes: MUST NOT show auth-checking-shell over public tools
  for (const hash of ['#bank-lookup', '#about-jp', '#testimonials']) {
    const cls = runPrepaint(hash, { authed: true });
    assert.equal(cls.has('jp-prepaint-hide-home'), true);
    assert.equal(cls.has('jp-prepaint-auth-restoring'), false, `Signed-in public route ${hash} must not set jp-prepaint-auth-restoring`);
  }

  // Signed-out routes: MUST NEVER set jp-prepaint-auth-restoring
  for (const hash of ['', '#home', '#bank-lookup', '#about-jp', '#notes']) {
    const cls = runPrepaint(hash, { authed: false });
    assert.equal(cls.has('jp-prepaint-auth-restoring'), false, `Signed-out ${hash || '/'} must not set jp-prepaint-auth-restoring`);
  }

  // 3) auth-admin.js and app.js cleanly remove jp-prepaint-auth-restoring and update title before clearing jp-prepaint-hide-home
  assert.match(authAdminSrc, /function\s+syncAuthViewShell\(\)[\s\S]*?classList\?\.remove\?\.\('jp-prepaint-auth-restoring'\)/);
  const titleAssignIdx = appSrc.indexOf("$('topbar-section-title').textContent = isPendingAuthRestore");
  const removeHideIdx = appSrc.indexOf("document.documentElement?.classList?.remove?.('jp-prepaint-hide-home');");
  const removeAuthIdx = appSrc.indexOf("document.documentElement?.classList?.remove?.('jp-prepaint-auth-restoring');");
  assert.ok(titleAssignIdx !== -1 && removeHideIdx > titleAssignIdx && removeAuthIdx > titleAssignIdx);
  assert.match(appSrc.slice(titleAssignIdx, removeHideIdx), /Restoring Session/);
});

test('Audit Batch 5B: JPEpicNotesData extracted cleanly into epic-notes-data.js with all 23 FAQs, 64 EPIC templates, and 51 active templates preserved', () => {
  const catalog = require('../epic-notes-data.js');
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

  // 1) Standalone UMD/CommonJS module exposes exact frozen counts
  assert.equal(Object.isFrozen(catalog), true, 'JPEpicNotesData export must be frozen');
  assert.equal(Array.isArray(catalog.customerFaqsData), true);
  assert.equal(Array.isArray(catalog.epicNotesData), true);
  assert.equal(catalog.customerFaqsData.length, 23, 'JPEpicNotesData must preserve all 23 FAQs');
  assert.equal(catalog.epicNotesData.length, 64, 'JPEpicNotesData must preserve all 64 EPIC notes');

  // 2) index.html loads epic-notes-data.js before app.js
  const dataTagIdx = html.indexOf('<script src="epic-notes-data.js"></script>');
  const appTagIdx = html.indexOf('<script src="app.js"></script>');
  assert.ok(dataTagIdx !== -1 && appTagIdx !== -1 && dataTagIdx < appTagIdx, 'epic-notes-data.js must load before app.js in index.html');

  // 3) app.js consumes globalThis.JPEpicNotesData instead of embedding inline literals
  assert.match(appSrc, /globalThis\.JPEpicNotesData/);
  assert.doesNotMatch(appSrc, /const customerFaqsData = \[/, 'app.js must not embed inline customerFaqsData literal');
  assert.doesNotMatch(appSrc, /const epicNotesData = \[/, 'app.js must not embed inline epicNotesData literal');

  // 4) Runtime app.js wiring preserves exact 23 / 64 / 51 counts and exports
  const { api } = loadApp();
  assert.equal(api.customerFaqsData.length, 23);
  assert.equal(api.epicNotesData.length, 64);
  assert.equal(api.availableEpicNotes.length, 51);
});

test('Smart Payroll Deposit Finder: policy rules, median same-date picker, frequency projections, outliers, overrides, and zero-PII', () => {
  const engine = require('../payroll-engine.js');
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

  // 1) Same-date bonus keyword exclusion pulls the real 4th pay date
  const bonusStatement = [
    'Date\tType Code\tDescription\tAmount\tRunning Total',
    '11/08/26\tpy,dp\tACME PAYROLL\t$1,250.00\t$2,500.00',
    '11/08/26\tpy,dp\tACME BONUS\t$300.00\t$2,800.00',
    '10/25/26\tpy,dp\tACME PAYROLL\t$1,200.00\t$2,000.00',
    '10/11/26\tpy,dp\tACME PAYROLL\t$1,180.00\t$1,800.00',
    '09/27/26\tpy,dp\tACME PAYROLL\t$1,170.00\t$1,600.00',
  ].join('\n');
  const bonusParsed = engine.parsePayrollStatement(bonusStatement);
  const bonusFound = engine.findPayrollDeposits(bonusParsed, 'acme');
  assert.equal(bonusFound.matched, 5);
  assert.equal(bonusFound.rows.length, 4);
  assert.equal(bonusFound.excludedBonusCount, 1);
  assert.equal(bonusFound.excludedSameDateCount, 0);
  assert.deepEqual(bonusFound.rows.map(r => r.date), ['11/08/2026', '10/25/2026', '10/11/2026', '09/27/2026']);
  assert.equal(bonusFound.rows[0].cents, 125000);
  const bonusSummary = engine.formatPayrollSummary(bonusFound.rows);
  assert.equal(
    bonusSummary,
    '11/08/2026 - $1,250.00\n10/25/2026 - $1,200.00\n10/11/2026 - $1,180.00\n09/27/2026 - $1,170.00\n\nAverage per paycheck: $1,200.00'
  );

  // 2) Same-date identical description (unlabeled huge bonus): median baseline selects regular paycheck
  const unlabeledBonusStmt = [
    'Date\tDescription\tAmount\tRunning Total',
    '11/08/26\tACME PAYROLL\t$2,800.00\t$5,000.00',
    '11/08/26\tACME PAYROLL\t$1,160.00\t$2,200.00',
    '10/25/26\tACME PAYROLL\t$1,150.00\t$2,000.00',
    '10/11/26\tACME PAYROLL\t$1,180.00\t$1,800.00',
    '09/27/26\tACME PAYROLL\t$1,120.00\t$1,600.00',
  ].join('\n');
  const unlabeledParsed = engine.parsePayrollStatement(unlabeledBonusStmt);
  const unlabeledFound = engine.findPayrollDeposits(unlabeledParsed, 'acme');
  assert.equal(unlabeledFound.baselineMedianCents, 115000);
  assert.equal(unlabeledFound.excludedSameDateCount, 1);
  assert.equal(unlabeledFound.sameDateGroupCount, 1);
  assert.equal(unlabeledFound.rows[0].cents, 116000, 'Median baseline must pick $1,160.00 over unlabeled $2,800.00 spike');
  const excludedSameDateRow = unlabeledFound.reviewRows.find(r => r.cents === 280000);
  assert.equal(excludedSameDateRow.status, 'excluded');
  assert.equal(excludedSameDateRow.reasonCode, 'same-date');

  // 3) 1-click manual override swap replaces same-date winner and recalculates exact cent average
  const swappedFound = engine.findPayrollDeposits(unlabeledParsed, 'acme', {
    overrides: { [excludedSameDateRow.rowKey]: 'include' },
  });
  assert.equal(swappedFound.rows[0].cents, 280000);
  // (280000 + 115000 + 118000 + 112000) / 4 = 625000 / 4 = 156250 ($1,562.50)
  assert.equal(engine.payrollAverage(swappedFound.rows), 156250);
  assert.equal(swappedFound.outliers.length, 1, 'Swapping in $2,800.00 must trigger >35% outlier alert');
  assert.equal(swappedFound.outliers[0].direction, 'above');

  // 4) Same-date fallback with no baseline picks the larger deposit
  const singleDateStmt = [
    'Date\tDescription\tAmount\tRunning Total',
    '11/08/26\tACME PAYROLL\t$250.00\t$1,450.00',
    '11/08/26\tACME PAYROLL\t$1,200.00\t$1,200.00',
  ].join('\n');
  const singleDateFound = engine.findPayrollDeposits(engine.parsePayrollStatement(singleDateStmt), 'acme');
  assert.equal(singleDateFound.baselineMedianCents, null);
  assert.equal(singleDateFound.rows.length, 1);
  assert.equal(singleDateFound.rows[0].cents, 120000);
  assert.equal(singleDateFound.excludedSameDateCount, 1);

  // 5) Pay frequency detection & exact BigInt monthly net projections
  const makeRows = (dates, cents) => dates.map((d, i) => {
    const pd = engine.payrollDate(d);
    return { date: pd.text, time: pd.time, cents, description: 'ACME PAYROLL', index: i, rowKey: `${pd.text}|${cents}|${i}` };
  });
  const weekly = engine.detectPayFrequency(makeRows(['11/22/26', '11/15/26', '11/08/26', '11/01/26'], 50000));
  assert.equal(weekly.code, 'weekly');
  assert.equal(weekly.estimatedMonthlyCents, 216667); // 50000 * 52 / 12 = 216666.67 -> 216667

  const biweekly = engine.detectPayFrequency(makeRows(['11/08/26', '10/25/26', '10/11/26', '09/27/26'], 120000));
  assert.equal(biweekly.code, 'biweekly');
  assert.equal(biweekly.estimatedMonthlyCents, 260000); // 120000 * 26 / 12

  const semimonthly = engine.detectPayFrequency(makeRows(['11/15/26', '11/01/26', '10/15/26', '10/01/26'], 150000));
  assert.equal(semimonthly.code, 'semimonthly');
  assert.equal(semimonthly.estimatedMonthlyCents, 300000); // 150000 * 2

  const monthly = engine.detectPayFrequency(makeRows(['11/01/26', '10/01/26', '09/01/26'], 320000));
  assert.equal(monthly.code, 'monthly');
  assert.equal(monthly.estimatedMonthlyCents, 320000);

  const irregular = engine.detectPayFrequency(makeRows(['11/20/26', '11/01/26', '10/12/26'], 100000));
  assert.equal(irregular.code, 'irregular');
  assert.equal(irregular.estimatedMonthlyCents, null);

  // 6) Outlier alert triggers > 35% and stays quiet on normal < 15% paycheck variance
  const normalVarStmt = [
    'Date\tDescription\tAmount\tRunning Total',
    '11/08/26\tACME PAYROLL\t$1,100.00\t$2,100.00',
    '10/25/26\tACME PAYROLL\t$1,020.00\t$1,900.00',
    '10/11/26\tACME PAYROLL\t$980.00\t$1,700.00',
    '09/27/26\tACME PAYROLL\t$1,050.00\t$1,500.00',
  ].join('\n');
  const normalVarFound = engine.findPayrollDeposits(engine.parsePayrollStatement(normalVarStmt), 'acme');
  assert.equal(normalVarFound.outliers.length, 0);

  const spikeStmt = [
    'Date\tDescription\tAmount\tRunning Total',
    '11/08/26\tACME PAYROLL\t$1,600.00\t$3,000.00',
    '10/25/26\tACME PAYROLL\t$1,000.00\t$2,000.00',
    '10/11/26\tACME PAYROLL\t$1,000.00\t$1,800.00',
    '09/27/26\tACME PAYROLL\t$1,000.00\t$1,600.00',
  ].join('\n');
  const spikeFound = engine.findPayrollDeposits(engine.parsePayrollStatement(spikeStmt), 'acme');
  assert.equal(spikeFound.outliers.length, 1);
  assert.equal(spikeFound.outliers[0].deviationPct, 60);
  assert.equal(spikeFound.reviewRows[0].isOutlier, true);

  // 7) Non-bonus false-positive guard ("COMMUNITY HEALTH PAYROLL" must NOT trigger "comm")
  assert.equal(engine.detectBonusReason('COMMUNITY HEALTH PAYROLL'), '');
  assert.equal(engine.detectBonusReason('COMMENT MEDIA DIRECT DEPOSIT'), '');
  assert.match(engine.detectBonusReason('ACME SALES COMM PAYOUT'), /comm/i);
  assert.match(engine.detectBonusReason('ACME OFF-CYCLE BONUS'), /bonus|off-cycle/i);

  // 8) Zero-PII storage + DOM integration + wipe verification
  assert.ok(html.indexOf('<script src="payroll-engine.js"></script>') > 0);
  assert.ok(html.indexOf('<script src="payroll-engine.js"></script>') < html.indexOf('<script src="app.js"></script>'));
  for (const id of [
    'payroll-one-per-date', 'payroll-exclude-bonuses', 'payroll-insights',
    'payroll-freq-pill', 'payroll-avg-pill', 'payroll-monthly-pill',
    'payroll-filtered-pill', 'payroll-outlier-banner', 'payroll-reset-overrides',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }

  const makeMockNode = (tag = 'div', id = '') => {
    const listeners = {};
    const children = [];
    return {
      tagName: tag.toUpperCase(),
      id,
      value: '',
      checked: id === 'payroll-one-per-date' || id === 'payroll-exclude-bonuses',
      hidden: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      className: '',
      children,
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      setAttribute() {},
      getAttribute: () => null,
      addEventListener(ev, fn) { listeners[ev] = listeners[ev] || []; listeners[ev].push(fn); },
      dispatch(ev) { (listeners[ev] || []).forEach(fn => fn({ target: this })); },
      appendChild(child) { children.push(child); return child; },
      replaceChildren(...nodes) { children.length = 0; children.push(...nodes); },
      focus() {},
      select() {},
    };
  };

  const els = {};
  for (const id of [
    'payrollview', 'payroll-raw', 'payroll-keyword', 'payroll-output', 'payroll-copy', 'payroll-clear',
    'payroll-example', 'payroll-source-count', 'payroll-match-count', 'payroll-status', 'payroll-blocker-banner',
    'payroll-one-per-date', 'payroll-exclude-bonuses', 'payroll-insights', 'payroll-freq-pill', 'payroll-avg-pill',
    'payroll-monthly-pill', 'payroll-filtered-pill', 'payroll-outlier-banner', 'payroll-reset-overrides',
    'payroll-warning', 'payroll-skipped', 'payroll-skipped-body', 'payroll-review', 'payroll-review-body',
  ]) {
    els[id] = makeMockNode('div', id);
  }
  const storageWrites = [];
  const { context } = loadApp(els, {}, {
    createElement: tag => makeMockNode(tag),
  });
  const origLocalSet = context.localStorage?.setItem?.bind(context.localStorage);
  context.localStorage = {
    ...(context.localStorage || { getItem: () => null, removeItem() {} }),
    setItem: (k, v) => { storageWrites.push(['local', k, v]); return origLocalSet ? origLocalSet(k, v) : undefined; },
  };
  const origSessionSet = context.sessionStorage?.setItem?.bind(context.sessionStorage);
  context.sessionStorage = {
    ...(context.sessionStorage || { getItem: () => null, removeItem() {} }),
    setItem: (k, v) => { storageWrites.push(['session', k, v]); return origSessionSet ? origSessionSet(k, v) : undefined; },
  };

  // Trigger sample statement -> 1 bonus disregarded, 4 qualifying deposits shown, zero storage writes
  els['payroll-example'].onclick();
  assert.equal(els['payroll-insights'].hidden, false);
  assert.match(els['payroll-freq-pill'].textContent, /Bi-Weekly/);
  assert.match(els['payroll-filtered-pill'].textContent, /1 bonus/);
  assert.equal(els['payroll-review'].hidden, false);
  assert.equal(els['payroll-review-body'].children.length, 6);

  // Click Include on the bonus row -> overrides appear, reset button visible
  const bonusTr = els['payroll-review-body'].children.find(tr => tr.className === 'payroll-row-excluded');
  assert.ok(bonusTr, 'Sample statement must render excluded bonus row in Matched Deposit Review');
  const overrideBtn = bonusTr.children[4].children[0];
  assert.equal(overrideBtn.textContent, 'Include');
  overrideBtn.onclick();
  assert.equal(els['payroll-reset-overrides'].hidden, false);

  // Reset overrides hides reset button again
  els['payroll-reset-overrides'].onclick();
  assert.equal(els['payroll-reset-overrides'].hidden, true);

  // Wipe session clears inputs, insights, review table, and wrote zero payroll PII to storage
  context.JPWorkspaceWipeSession();
  assert.equal(els['payroll-raw'].value, '');
  assert.equal(els['payroll-output'].value, '');
  assert.equal(els['payroll-insights'].hidden, true);
  assert.equal(els['payroll-review'].hidden, true);
  assert.equal(storageWrites.filter(([, k, v]) => /payroll|logistics|1,250/i.test(String(k) + String(v))).length, 0, 'Payroll data must never be written to localStorage or sessionStorage');
});

test('Overview UI/UX Batch UI-1: Zero inline styles in #homeview/#public-showcase-header, WCAG AA primary CTAs, restrained About JP sheen, instant reveal, signed-in Light mode, and mobile 44px touch targets', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');
  const js = fs.readFileSync(path.resolve(__dirname, '../home-showcase.js'), 'utf8');

  // 1) Zero inline style="" attributes inside #public-showcase-header and #homeview
  const headerStart = html.indexOf('id="public-showcase-header"');
  const headerSlice = html.slice(headerStart, html.indexOf('</header>', headerStart));
  const homeSlice = html.slice(html.indexOf('<section id="homeview"'), html.indexOf('<section id="aboutview"'));
  assert.equal((headerSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#public-showcase-header must have zero inline style attributes');
  assert.equal((homeSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#homeview must have zero inline style attributes');

  // 2) Primary CTA gradient stops (#d43d1d -> #b83216) pass WCAG AA (>= 4.5:1) against #ffffff
  const relLum = hex => {
    const ch = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255)
      .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const cr = (a, b) => (Math.max(relLum(a), relLum(b)) + 0.05) / (Math.min(relLum(a), relLum(b)) + 0.05);
  assert.ok(cr('#d43d1d', '#ffffff') >= 4.5, 'CTA start stop #d43d1d must pass WCAG AA 4.5:1 with #ffffff');
  assert.ok(cr('#b83216', '#ffffff') >= 4.5, 'CTA end stop #b83216 must pass WCAG AA 4.5:1 with #ffffff');
  assert.match(css, /\.pub-cta-pill\s*\{[\s\S]*?#d43d1d,\s*#b83216/);
  assert.match(css, /\.sc-btn-primary\s*\{[\s\S]*?#d43d1d,\s*#b83216/);

  // 3) Restrained .pub-nav-about-glow removes clashing violet/cyan stops while keeping class & reduced-motion rule
  const aboutGlowSlice = css.slice(css.indexOf('.pub-nav-link.pub-nav-about-glow'), css.indexOf('.pub-nav-dropdown'));
  assert.doesNotMatch(aboutGlowSlice, /#c084fc/i, '.pub-nav-about-glow must not use violet #c084fc');
  assert.doesNotMatch(aboutGlowSlice, /#38bdf8/i, '.pub-nav-about-glow must not use cyan #38bdf8');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.pub-nav-link\.pub-nav-about-glow::before/);

  // 4) Cascade hygiene, .home-reveal visibility, Signed-In Light mode, and mobile 44px touch targets
  const importantCount = (css.match(/!important/g) || []).length;
  assert.ok(importantCount < 40, `Expected < 40 !important declarations in home-showcase.css, got ${importantCount}`);
  const baseBlock = css.match(/#homeview\.homeview-panel\.showcase-root,\s*#homeview\.showcase-root\s*\{[^}]*\}/);
  assert.ok(baseBlock, '#homeview.showcase-root base rule must exist');
  assert.doesNotMatch(baseBlock[0], /display:\s*block\s*!important/, '#homeview.showcase-root must not use display: block !important');
  assert.match(css, /#homeview\.showcase-root\s+\.home-reveal\s*\{[\s\S]*?opacity:\s*1;[\s\S]*?transform:\s*none;/);
  assert.match(css, /:root\[data-theme="light"\]\s+body:not\(\.jp-public-showcase-mode\)\s+#homeview\.showcase-root/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)[\s\S]*?\.pub-mobile-menu-btn\s*\{[\s\S]*?width:\s*44px;[\s\S]*?height:\s*44px;/);

  // 5) Runtime syncShellMode swaps signed-in CTA labels and lights word-reveal spans; mobile map defaults flat
  const bodyClasses = new Set();
  const wordNodes = [0, 1, 2].map(() => {
    const cls = new Set();
    return { classList: { add: c => cls.add(c), contains: c => cls.has(c) } };
  });
  const mapSpan = { textContent: 'Sign In for Full State Compliance' };
  const mapBtn = { querySelector: () => mapSpan };
  const finalEnterBtn = { textContent: 'Sign In / Enter Desk' };
  const mockCtx = {
    document: {
      readyState: 'complete',
      body: {
        classList: {
          toggle(cls, force) { if (force) bodyClasses.add(cls); else bodyClasses.delete(cls); },
          contains: cls => bodyClasses.has(cls),
        },
      },
      getElementById(id) {
        if (id === 'us-map-open-lookup-btn') return mapBtn;
        if (id === 'home-final-enter-btn') return finalEnterBtn;
        if (id === 'showcase-word-reveal') return { querySelectorAll: () => wordNodes };
        return null;
      },
      addEventListener() {},
    },
    innerWidth: 390,
    addEventListener() {},
    matchMedia: () => ({ matches: false }),
    scrollY: 0,
    module: { exports: {} },
  };
  mockCtx.globalThis = mockCtx;
  vm.createContext(mockCtx);
  vm.runInContext(js, mockCtx);
  mockCtx.JPHomeShowcase.syncShellMode({ section: 'home', authenticated: true });
  assert.equal(mapSpan.textContent, 'Open State Compliance');
  assert.equal(finalEnterBtn.textContent, 'Enter Active Desk');
  assert.ok(wordNodes.every(w => w.classList.contains('is-lit')), 'Signed-in syncShellMode must light all word-reveal spans');
  mockCtx.JPHomeShowcase.syncShellMode({ section: 'home', authenticated: false });
  assert.equal(mapSpan.textContent, 'Sign In for Full State Compliance');
  assert.equal(finalEnterBtn.textContent, 'Sign In / Enter Desk');
});

test('Overview UI/UX Batch UI-2: Band 06 & marquee removed, 4-tab roster switches cleanly, affordances split, hero tightened, and sandbox grammar fixed', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');
  const js = fs.readFileSync(path.resolve(__dirname, '../home-showcase.js'), 'utf8');

  // 1) Zero inline style="" inside #public-showcase-header and #homeview
  const headerStart = html.indexOf('id="public-showcase-header"');
  const headerSlice = html.slice(headerStart, html.indexOf('</header>', headerStart));
  const homeSlice = html.slice(html.indexOf('<section id="homeview"'), html.indexOf('<section id="aboutview"'));
  assert.equal((headerSlice.match(/\bstyle\s*=/gi) || []).length, 0);
  assert.equal((homeSlice.match(/\bstyle\s*=/gi) || []).length, 0);

  // 2) Redundant marquee and Band 06 use cases removed while locked contracts remain intact
  assert.equal(homeSlice.includes('sc-marquee-wrap'), false, 'Band 02 marquee must be removed');
  assert.equal(homeSlice.includes('home-usecases-heading'), false, 'Redundant Band 06 use-cases section must be removed');
  assert.equal(css.includes('.sc-marquee-wrap'), false, 'Unused marquee CSS must be pruned');
  assert.equal(css.includes('.sc-usecase-grid'), false, 'Unused usecase grid CSS must be pruned');
  for (const required of ['Every tool built into JP Workspace', 'FEDERAL RESERVE FEDACH DIRECTORY', 'Sticky Notes', 'Knowledgebase', 'Google Routing Lookup']) {
    assert.ok(homeSlice.includes(required), `Required text "${required}" must remain in #homeview`);
  }

  // 3) Uniform kickers on all 3 .sc-bento-mid cards & button vs span affordance split
  assert.equal((homeSlice.match(/class="sc-tool-roster-kicker sc-bento-kicker"/g) || []).length, 3, 'All 3 .sc-bento-mid cards must carry uniform kickers');
  assert.match(css, /button\.sc-mini-badge\s*\{/);
  assert.match(css, /span\.sc-mini-badge\s*\{/);
  assert.match(css, /\.sc-vs-old::before\s*\{[\s\S]*?Before:/);
  assert.match(css, /\.sc-vs-new::before\s*\{[\s\S]*?JP Workspace:/);
  assert.ok((css.match(/!important/g) || []).length < 40, 'home-showcase.css must keep < 40 !important declarations');

  // 4) Band 03 4-tab roster switcher (#home-roster-tabs) switches active tab & hidden panel cleanly
  const makeTab = (key, active = false) => {
    const cls = new Set(active ? ['sc-roster-tab', 'active'] : ['sc-roster-tab']);
    const attrs = { 'aria-selected': active ? 'true' : 'false' };
    return {
      dataset: { rosterTab: key },
      classList: {
        toggle(c, f) { if (f) cls.add(c); else cls.delete(c); },
        contains: c => cls.has(c),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute: k => attrs[k],
      closest(sel) { return sel === '[data-roster-tab]' ? this : null; },
      focus() {},
    };
  };
  const tabs = ['phone', 'chat', 'ai', 'public'].map((k, i) => makeTab(k, i === 0));
  const panels = ['phone', 'chat', 'ai', 'public'].map((k, i) => ({
    dataset: { rosterPanel: k },
    hidden: i !== 0,
  }));
  const listeners = {};
  const tablist = {
    querySelectorAll: sel => (sel === '[data-roster-tab]' ? tabs : []),
    closest: () => ({ querySelectorAll: sel => (sel === '[data-roster-panel]' ? panels : []) }),
    addEventListener(ev, fn) { listeners[ev] = fn; },
  };
  const mockCtx = {
    document: {
      readyState: 'complete',
      body: { classList: { toggle() {}, contains: () => false } },
      getElementById: id => (id === 'home-roster-tabs' ? tablist : null),
      addEventListener() {},
    },
    addEventListener() {},
    matchMedia: () => ({ matches: false }),
    scrollY: 0,
    module: { exports: {} },
  };
  mockCtx.globalThis = mockCtx;
  vm.createContext(mockCtx);
  vm.runInContext(js, mockCtx);
  assert.equal(panels[0].hidden, false);
  assert.equal(panels[1].hidden, true);
  listeners.click({ target: tabs[1] });
  assert.equal(panels[0].hidden, true);
  assert.equal(panels[1].hidden, false);
  assert.equal(tabs[1].getAttribute('aria-selected'), 'true');
  listeners.keydown({ key: 'ArrowRight', target: tabs[1], preventDefault() {} });
  assert.equal(panels[2].hidden, false);
  assert.equal(tabs[2].getAttribute('aria-selected'), 'true');

  // 5) computeHomeSandboxPayoff uses "an ACH Debit" and "a Debit Card"
  const { api } = loadApp({});
  const ach = api.computeHomeSandboxPayoff({ quote: '1245.50', pending: '320.00', acct: '4821', method: 'ACH Debit', customer: 'Alex Morgan' });
  const debit = api.computeHomeSandboxPayoff({ quote: '1245.50', pending: '320.00', acct: '4821', method: 'Debit Card', customer: 'Alex Morgan' });
  assert.match(ach.scriptText, /authorize an ACH Debit of \$925\.50/);
  assert.match(debit.scriptText, /authorize a Debit Card of \$925\.50/);
});

test('Overview UI/UX Batch UI-3: Equal-edge 1180px workbench, collapsible quick-preview drawer, typographic restraint, centered tier CTAs, Horizon ghost backdrop, deduplicated footer, and anti-slop operational copy', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');

  const headerStart = html.indexOf('id="public-showcase-header"');
  const headerSlice = html.slice(headerStart, html.indexOf('</header>', headerStart));
  const homeSlice = html.slice(html.indexOf('<section id="homeview"'), html.indexOf('<section id="aboutview"'));

  // 1) Zero inline styles in #public-showcase-header and #homeview, zero em dashes
  assert.equal((headerSlice.match(/\bstyle\s*=/gi) || []).length, 0);
  assert.equal((homeSlice.match(/\bstyle\s*=/gi) || []).length, 0);
  assert.equal(homeSlice.includes('\u2014') || /&mdash;/i.test(homeSlice), false, '#homeview must contain zero em dashes');

  // 2) Anti-slop headlines & CTAs present, marketing clichés removed
  for (const line of [
    'One browser desk for phone and chat agents.',
    'Try Live Sandbox',
    'See All Tools',
    'Two desks and public reference tools, built to share state.',
    'Live local time and TCPA hours for all 51 jurisdictions.',
    'Test Situation Finder and both desks before signing in.',
    'Use public reference tools free, or sign in for both desks.',
    'Close the extra tabs before your next call.',
  ]) {
    assert.ok(homeSlice.includes(line), `Anti-slop copy "${line}" must be present in #homeview`);
  }
  for (const banned of ['Unleash your desk', 'Operations at full speed', 'command center', 'Explore the Workspace', 'Discover What It Does']) {
    assert.equal(homeSlice.includes(banned), false, `Cliché phrase "${banned}" must be removed from #homeview`);
  }

  // 3) Band 05 equal-edge 1180px workbench, redundant tool pills removed, quick-preview drawer wraps #home-interactive-demo
  assert.equal(homeSlice.includes('sc-public-tool-pills'), false, 'Redundant Band 05 .sc-public-tool-pills must be removed');
  assert.equal(css.includes('.sc-public-tool-pills'), false, 'Unused .sc-public-tool-pills CSS must be pruned');
  assert.match(homeSlice, /<details class="sc-quick-preview-drawer">[\s\S]*?id="home-interactive-demo"/, '.sc-quick-preview-drawer must wrap #home-interactive-demo');
  assert.match(homeSlice, /class="sc-sandbox-assurance"/, 'Phone Desk sandbox left pane must include balanced assurance footer');
  assert.match(css, /\.sc-playground-card\s*\{[\s\S]*?max-width:\s*var\(--sc-wrap\);/);
  assert.match(css, /\.sc-live-demos-grid\s*\{[\s\S]*?max-width:\s*var\(--sc-wrap\);/);

  // 4) Typographic restraint, centered tier buttons, Horizon ghost backdrop, FAQ #1 accuracy, deduplicated footer
  assert.match(css, /\.sc-band\s+\.sc-eyebrow\s*\{[\s\S]*?background:\s*transparent;[\s\S]*?border:\s*0;/);
  assert.match(css, /\.sc-h2\s*\{[\s\S]*?font-weight:\s*600;/);
  assert.match(css, /\.sc-tier-card\s+\.sc-btn-primary,\s*\.sc-tier-card\s+\.sc-btn-ghost\s*\{[\s\S]*?width:\s*100%;[\s\S]*?justify-content:\s*center;/);
  assert.match(css, /\.sc-horizon-cta\s+\.sc-btn-ghost\s*\{[\s\S]*?background:\s*rgba\(7,\s*7,\s*10,\s*0\.58\);/);
  assert.equal(homeSlice.includes('Agent Warmup Drill &amp; Leaderboard, About JP, and Team Testimonials are all freely accessible directly from the top header.'), false, 'FAQ #1 must not claim Warmup Drill is in the top header');
  assert.match(homeSlice, /href="#about-jp"\s+id="footer-nav-about">About JP<\/a>/);
  assert.match(homeSlice, /href="#why-built"\s+id="home-about-link">Why JP Built This<\/a>/);
  assert.ok((css.match(/!important/g) || []).length < 40, 'home-showcase.css must keep < 40 !important declarations');
});

test('Public Freemium Batch 7A: Separate Public Bank Routing # vs Directory, Public Five9 Chat Formatter, Free Tools dropdown, and signed-in parity', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const homeCss = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');
  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const showcaseSrc = fs.readFileSync(path.resolve(__dirname, '../home-showcase.js'), 'utf8');
  const prepaintSrc = fs.readFileSync(path.resolve(__dirname, '../prepaint.js'), 'utf8');

  // 1) formatter / #chat-formatter included across PUBLIC_SECTIONS, PUBLIC_SHOWCASE_SECTIONS, and prepaint publicHashes
  assert.match(authAdminSrc, /PUBLIC_SECTIONS\s*=\s*new Set\([^)]*'formatter'/);
  assert.doesNotMatch(authAdminSrc, /PRIVATE_SECTIONS\s*=\s*new Set\([^)]*'formatter'/);
  assert.match(showcaseSrc, /PUBLIC_SHOWCASE_SECTIONS\s*=\s*new Set\([^)]*'formatter'/);
  assert.match(prepaintSrc, /publicHashes\s*=\s*\[[\s\S]*?'#chat-formatter'/);

  // 2) Public showcase CSS hides #banks-tabs-bar and #chat-session-bar without adding !important bloat
  assert.match(homeCss, /html\.jp-prepaint-public-showcase\s+#banks-tabs-bar/);
  assert.match(homeCss, /body\.jp-public-showcase-mode\s+#banks-tabs-bar/);
  assert.match(homeCss, /html\.jp-prepaint-public-showcase\s+#chat-session-bar/);
  assert.match(homeCss, /body\.jp-public-showcase-mode\s+#chat-session-bar/);
  assert.ok((homeCss.match(/!important/g) || []).length < 40, 'home-showcase.css must stay strictly < 40 !important declarations');

  // 3) Zero inline style="" attributes in #public-showcase-header and #fmt-public-banner
  const headerStart = html.indexOf('id="public-showcase-header"');
  const headerSlice = html.slice(headerStart, html.indexOf('</header>', headerStart));
  const bannerStart = html.indexOf('id="fmt-public-banner"');
  assert.ok(bannerStart !== -1, '#fmt-public-banner must exist in index.html');
  const bannerSlice = html.slice(bannerStart, html.indexOf('<div class="workbench-card">', bannerStart));
  assert.equal((headerSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#public-showcase-header must contain zero inline styles');
  assert.equal((bannerSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#fmt-public-banner must contain zero inline styles');

  // 4) Runtime: signed-out #formatview shows #fmt-public-banner, hides #chat-session-bar, formats client-side, and gates AI buttons
  const makeNode = id => {
    const classes = new Set();
    const listeners = {};
    const attrs = {};
    return {
      id,
      value: '',
      hidden: false,
      disabled: false,
      checked: id === 'system',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      removeAttribute(k) { delete attrs[k]; },
      addEventListener(ev, fn) { listeners[ev] = listeners[ev] || []; listeners[ev].push(fn); },
      dispatch(ev) { (listeners[ev] || []).forEach(fn => fn({ target: this, preventDefault() {} })); },
      focus() {},
      select() {},
    };
  };

  const els = {};
  for (const id of [
    'formatview', 'fmt-public-banner', 'fmt-public-signin-btn', 'chat-session-bar',
    'subnav-phone', 'subnav-chat', 'authview', 'raw', 'output', 'empty', 'customer', 'agent',
    'label', 'timestamps', 'system', 'fmt-summary-btn', 'fmt-draft-note-btn',
  ]) {
    els[id] = makeNode(id);
  }
  const pendingCalls = [];
  let authed = false;
  const { context, api } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };
  context.JPAuth = {
    isAuthEnforced: () => true,
    isAuthenticated: () => authed,
    isSessionPending: () => false,
    getState: () => ({ authenticated: authed, sessionHint: authed }),
    canAccessSection: sec => authed || ['home', 'bank', 'bank-directory', 'formatter', 'grammar', 'login'].includes(sec),
    setPendingRoute: (desk, section, notice) => pendingCalls.push({ desk, section, notice }),
  };

  // Signed-out on #chat-formatter
  api.routeTo('chat', 'formatter', false);
  assert.equal(els['formatview'].hidden, false);
  assert.equal(els['fmt-public-banner'].hidden, false, 'Public banner must show when signed out on #chat-formatter');
  assert.equal(els['chat-session-bar'].hidden, true, 'Private 4-slot Chat Desk bar must stay hidden when signed out');

  // Client-side transcript formatting works 100% offline/signed-out
  const sampleRaw = 'Sample Agent8:23 am\nHello\nSample Customer8:24 am\nThank you.\nSample Agent8:25 am\nChat terminated by the agent';
  const formatted = context.formatTranscript(context.parseTranscript(sampleRaw), {
    agent: 'Sample Agent', customer: 'Sample Customer', label: 'Advice', system: true, timestamps: false,
  });
  assert.equal(formatted, 'Advice: Hello\nCustomer: Thank you.\nSystem: Chat terminated by the agent');

  // Clicking Sign In CTA while signed out redirects to login immediately; AI Summary / Draft EPIC Note redirect when guest trials are exhausted
  els['output'].value = formatted;
  els['fmt-public-signin-btn'].dispatch('click');
  assert.equal(pendingCalls.length, 1);
  assert.equal(pendingCalls[0].section, 'formatter');
  assert.equal(els['authview'].hidden, false);

  context.JPGrammarStudio.setGuestTrialStateForTests({
    loaded: true,
    formatter: { limit: 10, remaining: 0 },
  });
  api.routeTo('chat', 'formatter', false);
  els['fmt-summary-btn'].dispatch('click');
  assert.equal(pendingCalls.length, 2);
  assert.equal(pendingCalls[1].section, 'formatter');
  assert.equal(els['authview'].hidden, false);

  api.routeTo('chat', 'formatter', false);
  els['fmt-draft-note-btn'].dispatch('click');
  assert.equal(pendingCalls.length, 3);
  assert.equal(pendingCalls[2].section, 'formatter');
  assert.equal(els['authview'].hidden, false);

  // Signed-in on #chat-formatter: hides public banner and restores 4-slot Chat Desk bar
  authed = true;
  api.routeTo('chat', 'formatter', false);
  assert.equal(els['formatview'].hidden, false);
  assert.equal(els['fmt-public-banner'].hidden, true, 'Public banner must hide once signed in');
  assert.equal(els['chat-session-bar'].hidden, false, 'Signed-in agents must keep 4-slot Chat Desk bar on formatter');
});

test('Public Freemium Batch 7B: Grammar & AI Studio guest trial strip, AI Note Polish mode, and lock transitions', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

  // 1) Required Batch 7B DOM hooks exist in #grammarview with zero inline styles
  const grammarSlice = html.slice(html.indexOf('<section id="grammarview"'), html.indexOf('<section id="payrollview"'));
  for (const id of [
    'grammar-mode-companion-btn',
    'grammar-trial-strip',
    'grammar-trial-grammar-pill',
    'grammar-trial-copilot-pill',
    'grammar-trial-note-pill',
    'grammar-trial-signin-btn',
    'grammar-guest-lock',
    'grammar-guest-lock-title',
    'grammar-guest-lock-desc',
  ]) {
    assert.ok(grammarSlice.includes(`id="${id}"`), `Missing #${id} in #grammarview`);
  }
  const stripSlice = grammarSlice.slice(grammarSlice.indexOf('id="grammar-trial-strip"'), grammarSlice.indexOf('id="grammar-guest-lock"'));
  assert.equal((stripSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#grammar-trial-strip must contain zero inline styles');

  // 2) Runtime: signed-out guest is unlocked while remaining > 0, locks when remaining === 0 per group, and signed-in hides trial strip
  const makeNode = id => {
    const classes = new Set();
    const listeners = {};
    const attrs = {};
    return {
      id,
      value: '',
      hidden: false,
      disabled: false,
      readOnly: false,
      maxLength: 3000,
      placeholder: '',
      textContent: '',
      innerHTML: '',
      dataset: id === 'grammar-mode-companion-btn' ? { grammarMode: 'companion-note' } : {},
      style: { setProperty() {} },
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(ev, fn) { listeners[ev] = listeners[ev] || []; listeners[ev].push(fn); },
      querySelector: () => null,
      querySelectorAll: () => [],
      focus() {},
    };
  };

  const els = {};
  for (const id of [
    'grammarview', 'grammar-modes-bar', 'grammar-mode-companion-btn', 'grammar-trial-strip',
    'grammar-trial-grammar-pill', 'grammar-trial-copilot-pill', 'grammar-trial-note-pill', 'grammar-trial-signin-btn',
    'grammar-guest-lock', 'grammar-guest-lock-title', 'grammar-guest-lock-desc', 'grammar-guest-signin-btn',
    'grammar-input', 'grammar-output', 'grammar-paste-btn', 'grammar-clear-btn', 'grammar-check-btn',
    'grammar-copy-btn', 'grammar-use-draft-btn', 'grammar-char-count', 'grammar-out-count',
    'grammar-autocheck-toggle', 'grammar-diff-toggle', 'grammar-input-title-text', 'grammar-output-title-text',
  ]) {
    els[id] = makeNode(id);
  }
  els['grammarview'].hidden = false;

  let authed = false;
  const { context } = loadApp(els);
  context.JPAuth = {
    isAuthEnforced: () => true,
    isAuthenticated: () => authed,
    getState: () => ({ authenticated: authed, sessionResolved: true, sessionHint: authed }),
    setPendingRoute() {},
  };

  // Signed-out with 10/10 across all 3 independent Grammar Studio pools -> unlocked, trial strip visible
  context.JPGrammarStudio.setGuestTrialStateForTests({
    loaded: true,
    grammar: { limit: 10, remaining: 10 },
    copilot: { limit: 10, remaining: 10 },
    'companion-note': { limit: 10, remaining: 10 },
  });
  assert.equal(els['grammar-trial-strip'].hidden, false);
  assert.equal(els['grammar-guest-lock'].hidden, true);
  assert.equal(els['grammar-input'].disabled, false);
  assert.equal(els['grammar-autocheck-toggle'].hidden, true);
  assert.equal(els['grammar-trial-grammar-pill'].textContent, 'Grammar: 10 / 10 left');
  assert.equal(els['grammar-trial-copilot-pill'].textContent, 'Reply Co-Pilot: 10 / 10 left');
  assert.equal(els['grammar-trial-note-pill'].textContent, 'AI Note Polish: 10 / 10 left');

  // Grammar AND Reply Co-Pilot exhausted (0/10), AI Note Polish still has 10/10 -> Grammar & Co-Pilot lock, AI Note Polish unlocks!
  context.JPGrammarStudio.setGuestTrialStateForTests({
    loaded: true,
    grammar: { limit: 10, remaining: 0 },
    copilot: { limit: 10, remaining: 0 },
    'companion-note': { limit: 10, remaining: 10 },
  });
  assert.equal(els['grammar-guest-lock'].hidden, false);
  assert.equal(els['grammar-input'].disabled, true);
  assert.equal(els['grammar-trial-grammar-pill'].classList.contains('is-exhausted'), true);
  assert.equal(els['grammar-trial-copilot-pill'].classList.contains('is-exhausted'), true);

  context.JPActivateGrammarMode('reply-copilot');
  assert.equal(els['grammar-guest-lock'].hidden, false, 'Exhausted Reply Co-Pilot must stay locked');

  context.JPActivateGrammarMode('companion-note');
  assert.equal(els['grammar-guest-lock'].hidden, true, 'Switching to AI Note Polish with 10 independent tries left must unlock editor');
  assert.equal(els['grammar-input'].disabled, false);
  assert.equal(els['grammar-check-btn'].textContent, 'Polish into EPIC Note');

  // AI Note Polish exhausted too -> locks again
  context.JPGrammarStudio.setGuestTrialStateForTests({
    loaded: true,
    'companion-note': { limit: 10, remaining: 0 },
  });
  assert.equal(els['grammar-guest-lock'].hidden, false);
  assert.equal(els['grammar-input'].disabled, true);

  // Signed-in user -> always unlocked, trial strip hidden, guest lock hidden, auto-check restored
  authed = true;
  context.JPGrammarStudio.syncAuthLock();
  assert.equal(els['grammar-trial-strip'].hidden, true);
  assert.equal(els['grammar-guest-lock'].hidden, true);
  assert.equal(els['grammar-input'].disabled, false);
  assert.equal(els['grammar-autocheck-toggle'].hidden, false);
});

test('Public Freemium Batch 7C: #formatview has hidden attribute (all 23 non-home panels hidden) and #bankview exposes CSP-safe guest routing trial bar', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

  // 1) Verify #formatview has hidden and ALL non-home workspace-panel sections have hidden
  assert.match(html, /<section id="formatview" class="workspace-panel" hidden\b/);
  const panelTags = [...html.matchAll(/<section\s+id="([^"]+)"\s+class="workspace-panel[^"]*"[^>]*>/g)];
  assert.equal(panelTags.length, 25, 'Expected 25 workspace-panel sections in index.html');
  const nonHomeMissingHidden = panelTags
    .filter(([, id]) => id !== 'homeview')
    .filter(([tag]) => !/\bhidden\b/.test(tag))
    .map(([, id]) => id);
  assert.deepEqual(nonHomeMissingHidden, [], 'Every non-home workspace-panel section must have the hidden attribute to prevent pre-paint flash');

  // 2) #bankview exposes CSP-safe guest trial bar and sign-in CTA with zero inline styles
  const bankSlice = html.slice(html.indexOf('<section id="bankview"'), html.indexOf('<section id="view-bank-directory"'));
  for (const id of ['bank-guest-trial-bar', 'bank-guest-trial-pill', 'bank-guest-signin-btn', 'bank-result-signin-cta', 'bank-result-signin-btn']) {
    assert.ok(bankSlice.includes(`id="${id}"`), `Missing #${id} in #bankview`);
  }
  const barSlice = bankSlice.slice(bankSlice.indexOf('id="bank-guest-trial-bar"'), bankSlice.indexOf('<div class="bank-grid">'));
  assert.equal((barSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#bank-guest-trial-bar must contain zero inline styles');
});

test('Public Freemium & Analytics Batch 7D: Single AI Summary star, Formatter 10-try guest pill, and Admin all-site statistics table', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  // 1) Redundant #formatview .fmt-ai-btn::before star removed; single inline SVG animated via .fmt-ai-sparkle
  assert.ok(!/#formatview\s+\.fmt-ai-btn::before\b/.test(css), 'Redundant #formatview .fmt-ai-btn::before star must be removed');
  assert.ok(!/#formatview\s+\.fmt-ai-btn\.is-loading::before\b/.test(css), 'Redundant .fmt-ai-btn.is-loading::before rule must be removed');
  assert.ok(/#formatview\s+\.fmt-ai-btn\.is-loading\s+\.fmt-ai-sparkle\b/.test(css), 'Loading animation must target .fmt-ai-sparkle directly');
  assert.ok(/\.fmt-public-trial-pill\b/.test(css), 'style.css must define .fmt-public-trial-pill');

  const fmtSlice = html.slice(html.indexOf('<section id="formatview"'), html.indexOf('<section id="payoffview"'));
  assert.ok(fmtSlice.includes('id="fmt-public-summary-pill"'), 'Missing #fmt-public-summary-pill in #fmt-public-banner');
  assert.ok(fmtSlice.includes('id="fmt-public-draft-pill"'), 'Missing #fmt-public-draft-pill in #fmt-public-banner');
  assert.ok(fmtSlice.includes('AI Summary: 10 / 10 left'), '#fmt-public-summary-pill must default to 10 / 10 left');
  assert.ok(fmtSlice.includes('Draft EPIC Note: 10 / 10 left'), '#fmt-public-draft-pill must default to 10 / 10 left');
  const summaryBtnSlice = fmtSlice.slice(fmtSlice.indexOf('id="fmt-summary-btn"'), fmtSlice.indexOf('</button>', fmtSlice.indexOf('id="fmt-summary-btn"')));
  assert.equal((summaryBtnSlice.match(/<svg\b/g) || []).length, 1, '#fmt-summary-btn must contain exactly 1 inline SVG sparkle icon');
  const fmtBannerSlice = fmtSlice.slice(fmtSlice.indexOf('id="fmt-public-banner"'), fmtSlice.indexOf('</div>', fmtSlice.indexOf('id="fmt-public-signin-btn"')));
  assert.equal((fmtBannerSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#fmt-public-banner must contain zero inline styles');

  // 2) Admin all-site statistics card exists in #adminview with zero inline styles
  const adminSlice = html.slice(html.indexOf('<section id="adminview"'), html.indexOf('</section>', html.indexOf('<section id="adminview"')));
  for (const id of ['admin-all-site-usage-card', 'admin-all-site-kpis', 'admin-all-tools-body', 'admin-all-pages-body']) {
    assert.ok(adminSlice.includes(`id="${id}"`), `Missing #${id} in #adminview`);
  }
  const allSiteCardSlice = adminSlice.slice(adminSlice.indexOf('id="admin-all-site-usage-card"'), adminSlice.indexOf('</article>', adminSlice.indexOf('id="admin-all-site-usage-card"')));
  assert.equal((allSiteCardSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#admin-all-site-usage-card must contain zero inline styles');

  // 3) Runtime: #fmt-public-summary-pill and #fmt-public-draft-pill update independently
  const makeNode = id => {
    const classes = new Set();
    return {
      id,
      hidden: false,
      textContent: '',
      classList: {
        add: (...c) => c.forEach(x => classes.add(x)),
        remove: (...c) => c.forEach(x => classes.delete(x)),
        toggle: (c, force) => {
          const on = force === undefined ? !classes.has(c) : !!force;
          if (on) classes.add(c); else classes.delete(c);
          return on;
        },
        contains: c => classes.has(c),
      },
      addEventListener() {},
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
  };
  const els = {
    'fmt-public-summary-pill': makeNode('fmt-public-summary-pill'),
    'fmt-public-draft-pill': makeNode('fmt-public-draft-pill'),
  };
  const { context } = loadApp(els);
  context.JPAuth = {
    isAuthEnforced: () => true,
    isAuthenticated: () => false,
    isSessionPending: () => false,
  };
  context.JPGrammarStudio.setGuestTrialStateForTests({
    loaded: true,
    'fmt-summary': { limit: 10, remaining: 0 },
    'fmt-draft': { limit: 10, remaining: 8 },
  });
  assert.equal(els['fmt-public-summary-pill'].textContent, 'AI Summary: 0 / 10 left');
  assert.equal(els['fmt-public-summary-pill'].classList.contains('is-exhausted'), true);
  assert.equal(els['fmt-public-draft-pill'].textContent, 'Draft EPIC Note: 8 / 10 left');
  assert.equal(els['fmt-public-draft-pill'].classList.contains('is-exhausted'), false);
});

test('Demo Chat & Reschedule Payment Upgrade: buildDemoChatTranscript produces current-month business dates, zero PII, zero em dashes, and parses cleanly', () => {
  const { context, api } = loadApp({});
  assert.equal(typeof api.buildDemoChatTranscript, 'function');

  // 1) Dec 7, 2026 (Mon) -> stays in Dec 2026 with two valid U.S. business days (12/08/2026 -> 12/14/2026)
  const rawDemo = api.buildDemoChatTranscript(new Date(2026, 11, 7));
  assert.ok(rawDemo.includes('DCL Chat Campaign8:16 am'));
  assert.ok(rawDemo.includes('System Message8:16 am'));
  assert.ok(rawDemo.includes('Sample Customer8:22 am'));
  assert.ok(rawDemo.includes('Sample Agent8:23 am'));
  assert.ok(rawDemo.includes('Chat terminated by the agent'));
  assert.ok(!/[\u2014]|&mdash;/i.test(rawDemo), 'Demo transcript must contain zero em dashes');
  assert.ok(!/\b\d{3}-\d{2}-\d{4}\b/.test(rawDemo), 'Demo transcript must not contain SSNs');
  assert.ok(!/@[a-z0-9.-]+\.[a-z]{2,}/i.test(rawDemo), 'Demo transcript must not contain email addresses');
  assert.ok(!/\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b/.test(rawDemo), 'Demo transcript must not contain phone numbers');

  const demoDates = [...new Set(rawDemo.match(/\b\d{2}\/\d{2}\/\d{4}\b/g) || [])];
  assert.equal(demoDates.length, 2, 'Demo transcript must contain exactly two distinct MM/DD/YYYY business dates');
  assert.equal(demoDates[0], '12/08/2026');
  assert.equal(demoDates[1], '12/14/2026');
  for (const d of demoDates) {
    assert.equal(api.getDateStatus(d).isBusinessDay, true, `${d} must be a valid U.S. business day`);
  }

  // Parses cleanly with auto speaker detection
  const parsed = context.parseTranscript(rawDemo);
  const roles = context.detectTranscriptRoles(parsed);
  assert.equal(roles.customer, 'Sample Customer');
  assert.equal(roles.agent, 'Sample Agent');
  const formatted = context.formatTranscript(parsed, {
    customer: roles.customer,
    agent: roles.agent,
    label: 'Advice',
    system: true,
    timestamps: false,
  });
  assert.ok(formatted.includes('Customer Concern: Reschedule payment'));
  assert.ok(formatted.includes('from 12/08/2026 to 12/14/2026'));
  assert.ok(formatted.includes('System: Chat terminated by the agent'));

  // 2) Month-end / holiday stepping (Dec 28, 2026 -> skips New Year's Day & weekends)
  const yearEndDemo = api.buildDemoChatTranscript(new Date(2026, 11, 28));
  const yearEndDates = [...new Set(yearEndDemo.match(/\b\d{2}\/\d{2}\/\d{4}\b/g) || [])];
  assert.equal(yearEndDates.length, 2);
  assert.equal(yearEndDates[0], '12/28/2026');
  assert.equal(yearEndDates[1], '01/05/2027');
  for (const d of yearEndDates) {
    assert.equal(api.getDateStatus(d).isBusinessDay, true, `${d} must skip weekends and federal holidays`);
  }
});

test('Auto EPIC Required Note Detection: 51 active templates, missing-placeholder preservation, instant Formatter UI, and live edit clearing', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const catalog = require('../epic-notes-data.js');
  const detector = require('../epic-auto-detect.js');

  // 1) index.html script load order & CSP-safe #fmt-draft-missing-row
  const dataIdx = html.indexOf('<script src="epic-notes-data.js"></script>');
  const autoIdx = html.indexOf('<script src="epic-auto-detect.js"></script>');
  const appIdx = html.indexOf('<script src="app.js"></script>');
  assert.ok(dataIdx !== -1 && autoIdx !== -1 && appIdx !== -1 && dataIdx < autoIdx && autoIdx < appIdx, 'epic-auto-detect.js must load after epic-notes-data.js and before app.js');
  const draftBoxStart = html.indexOf('id="fmt-draft-note-box"');
  const draftBoxSlice = html.slice(draftBoxStart, html.indexOf('<div class="pane-editor">', draftBoxStart));
  assert.ok(draftBoxSlice.includes('id="fmt-draft-missing-row"'), 'Missing #fmt-draft-missing-row in #fmt-draft-note-box');
  assert.equal((draftBoxSlice.match(/\bstyle\s*=/gi) || []).length, 0, '#fmt-draft-note-box must contain zero inline styles');
  assert.ok(/\.fmt-draft-missing-pill\b/.test(css), 'style.css must define .fmt-draft-missing-pill');

  // 2) Exact 51 active templates & multi-template detection
  const active = detector.getActiveEpicTemplates(catalog.epicNotesData);
  assert.equal(active.length, 51);

  const achRevoke = detector.buildAutoEpicNoteDraft(
    'Customer wants to revoke ACH for all future payments today 12/07/2026',
    active
  );
  assert.equal(achRevoke.matchedNoteId, 'note-ach-revoke-all-payments');
  assert.equal(achRevoke.autoDetected, true);
  assert.ok(achRevoke.noteText.startsWith('ACH REVOKE - ALL FUTURE PAYMENTS\n'));
  assert.ok(achRevoke.noteText.includes('on 12/07/2026'), 'Explicit date must be auto-filled');
  assert.ok(achRevoke.noteText.includes('ACH Authorization has been Revoked: (Y/N)'), 'Missing Y/N must stay untouched');
  assert.ok(achRevoke.noteText.includes('New Payment Method: (Insert New Payment Method Debit, CC, or Money Order)'), 'Missing payment method placeholder must stay untouched');
  assert.ok(achRevoke.noteText.includes('SUPERVISOR EMAILED: (Y/N)'), 'Missing supervisor emailed Y/N must stay untouched');
  assert.ok(achRevoke.missingFields.includes('(Y/N)'));
  assert.ok(achRevoke.missingFields.includes('(Insert New Payment Method Debit, CC, or Money Order)'));

  const achReinstate = detector.buildAutoEpicNoteDraft(
    'Customer called to reinstate ACH authorization on 12/07/2026',
    active
  );
  assert.equal(achReinstate.matchedNoteId, 'note-ach-reinstatement');
  assert.ok(achReinstate.noteText.includes('on 12/07/2026.'));
  assert.ok(achReinstate.noteText.includes('(Name of Supervisor)'), 'Missing supervisor name must stay untouched');
  assert.ok(achReinstate.missingFields.includes('(Name of Supervisor)'));
  assert.ok(achReinstate.missingFields.includes('(Y/N)'));

  const skipDraft = detector.buildAutoEpicNoteDraft(
    'Customer wants to skip a payment on 12/15/2026 for $180.00 via ACH.',
    active
  );
  assert.equal(skipDraft.matchedNoteId, 'note-skip-payment');
  assert.ok(skipDraft.noteText.startsWith('SKIP PAYMENT\n'));
  assert.ok(skipDraft.noteText.includes('12/15/2026'));

  // 3) Formatter UI instant auto-detect & live placeholder clearing on edit
  const makeNode = id => {
    const listeners = {};
    return {
      id,
      value: '',
      hidden: true,
      disabled: false,
      textContent: '',
      innerHTML: '',
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
      dispatch(type) { (listeners[type] || []).forEach(fn => fn({ target: this })); },
      setAttribute() {},
      removeAttribute() {},
    };
  };
  const els = {};
  for (const id of [
    'raw', 'output', 'customer', 'fmt-draft-note-btn', 'fmt-draft-note-box',
    'fmt-draft-scenario-badge', 'fmt-draft-note-title', 'fmt-draft-fields-row',
    'fmt-draft-missing-row', 'fmt-draft-note-output', 'fmt-draft-open-script-btn',
    'fmt-draft-close-btn', 'fmt-draft-copy-btn', 'clear', 'example',
  ]) {
    els[id] = makeNode(id);
  }
  const trackedTools = [];
  const { context } = loadApp(els);
  context.JPUsage = {
    trackCopy: (tool, text) => trackedTools.push({ tool, text }),
  };

  els['output'].value = 'Customer: I want to reinstate my ACH authorization on 12/07/2026.';
  const instantResult = context.JPAutoEpicDetectUi.runNow();
  assert.equal(instantResult.matchedNoteId, 'note-ach-reinstatement');
  assert.equal(els['fmt-draft-note-box'].hidden, false);
  assert.equal(els['fmt-draft-scenario-badge'].textContent, 'Auto-Detected EPIC Note');
  assert.equal(els['fmt-draft-note-title'].textContent, 'ACH REINSTATEMENT');
  assert.ok(els['fmt-draft-note-output'].value.includes('(Name of Supervisor)'));
  assert.equal(els['fmt-draft-missing-row'].hidden, false);
  assert.ok(els['fmt-draft-missing-row'].innerHTML.includes('Needs agent input:'));
  assert.ok(els['fmt-draft-missing-row'].innerHTML.includes('(Name of Supervisor)'));
  assert.ok(trackedTools.some(t => t.tool === 'auto-epic-note-detect' && t.text.includes('note-ach-reinstatement')));

  // Editing #fmt-draft-note-output to fill all placeholders clears missing pills live
  els['fmt-draft-note-output'].value = els['fmt-draft-note-output'].value
    .replace('(Name of Supervisor)', 'Alex Manager')
    .replace('(Y/N)', 'Y');
  els['fmt-draft-note-output'].dispatch('input');
  assert.ok(els['fmt-draft-missing-row'].innerHTML.includes('All required fields detected'));
});

test('3 Live-Dated Five9 Demo Roleplays: Reschedule Payment, Skip Payment, and Pay in Full pair with exact verbatim EPIC Required Notes', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const catalog = require('../epic-notes-data.js');
  const detector = require('../epic-auto-detect.js');
  const active = detector.getActiveEpicTemplates(catalog.epicNotesData);

  // 1) #fmt-demo-scenario dropdown & .fmt-demo-select CSS are removed cleanly
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  assert.equal(html.includes('id="fmt-demo-scenario"'), false, '#fmt-demo-scenario dropdown must be removed');
  assert.equal(/\.fmt-demo-select\b/.test(css), false, 'Unused .fmt-demo-select CSS must be removed');

  // 2) Verify all 3 generated roleplays for Dec 7, 2026 (Mon)
  const { context, api } = loadApp({});
  assert.deepEqual(Array.from(api.DEMO_CHAT_SCENARIOS), ['reschedule-payment', 'skip-payment', 'pay-in-full']);

  const baseDate = new Date(2026, 11, 7);
  const expectedByScenario = {
    'reschedule-payment': {
      noteId: 'note-reschedule-payment',
      title: 'RESCHEDULE PAYMENT',
      dates: ['12/08/2026', '12/14/2026'],
      mustInclude: [
        'Customer Requested to Reschedule Payment from: 12/08/2026 to 12/14/2026.',
        'Advised Customer Next Scheduled Payment is: 12/14/2026',
        'Customer Understood/Agreed: Y',
        'Managed Fee(s) (if applicable): NA',
        'PAYMENT AUTHORIZATION EMAIL SENT: Y',
        'RESCHEDULE PAYMENT DISCLOSURE READ: Y',
      ],
    },
    'skip-payment': {
      noteId: 'note-skip-payment',
      title: 'SKIP PAYMENT',
      dates: ['12/09/2026', '02/04/2027', '12/21/2026'],
      mustInclude: [
        'Customer Requested to Skip Payment Date of: 12/09/2026.',
        'Advised Payment Skipped is a one-time courtesy: Y',
        'Advised Skip Payment is being Added to the Final Payment on: Y 02/04/2027 for the amount of $625.00',
        'Advised Customer of the Next Payment Due Date and Amount: Y',
        'SKIP PAYMENT EMAIL SENT: Y',
      ],
    },
    'pay-in-full': {
      noteId: 'note-pay-in-full',
      title: 'PAY IN FULL',
      dates: ['12/07/2026', '12/08/2026'],
      mustInclude: [
        'Customer requested to Pay in Full on: 12/07/2026',
        'PIF Processing Date: 12/08/2026',
        'PIF Amount: $842.50',
        'Payment Method: ACH',
        '• Agent validated there is no DC Dispute Flag on the account: NA',
        '• Agent reviewed the Policy for utilizing bank account on file via ACH NA',
        'PAYMENT DISCLOSURE READ: Y',
        'Managed Fee(s) (if applicable): NA',
        'Notified Customer of Pending Payment (if applicable): NA',
        'PAYMENT AUTHORIZATION EMAIL SENT: Y',
      ],
    },
  };

  for (const scenario of api.DEMO_CHAT_SCENARIOS) {
    const exp = expectedByScenario[scenario];
    const raw = api.buildDemoChatTranscript(baseDate, scenario);
    assert.ok(!/[\u2014]|&mdash;/i.test(raw), `${scenario} demo must have zero em dashes`);
    assert.ok(!/\b\d{3}-\d{2}-\d{4}\b|@[a-z0-9.-]+\.[a-z]{2,}|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b/i.test(raw), `${scenario} demo must have zero PII`);

    const dates = [...new Set(raw.match(/\b\d{2}\/\d{2}\/\d{4}\b/g) || [])];
    assert.deepEqual(dates, exp.dates, `${scenario} dates must be holiday-safe U.S. business days`);
    for (const d of dates) {
      assert.equal(api.getDateStatus(d).isBusinessDay, true, `${scenario} date ${d} must be a valid U.S. business day`);
    }

    const parsed = context.parseTranscript(raw);
    const roles = context.detectTranscriptRoles(parsed);
    assert.equal(roles.customer, 'Sample Customer');
    assert.equal(roles.agent, 'Sample Agent');

    const formatted = context.formatTranscript(parsed, {
      customer: roles.customer,
      agent: roles.agent,
      label: 'Advice',
      system: true,
      timestamps: false,
    });
    const draft = detector.buildAutoEpicNoteDraft(formatted, active);
    assert.equal(draft.matchedNoteId, exp.noteId);
    assert.equal(draft.noteTitle, exp.title);
    assert.deepEqual(draft.missingFields, [], `${scenario} complete demo must have 0 missing fields`);
    for (const line of exp.mustInclude) {
      assert.ok(draft.noteText.includes(line), `${scenario} noteText missing verbatim line: ${line}`);
    }
  }

  // 3) Partial Skip Payment and Pay in Full transcripts keep missing placeholders untouched verbatim
  const partialSkip = detector.buildAutoEpicNoteDraft(
    'Customer: Can I skip my payment on 12/09/2026?',
    active
  );
  assert.equal(partialSkip.matchedNoteId, 'note-skip-payment');
  assert.ok(partialSkip.noteText.includes('12/09/2026.'));
  assert.ok(partialSkip.noteText.includes('(Insert Final Payment Date MM/DD/YY)'));
  assert.ok(partialSkip.noteText.includes('(Insert Total of Final Payment $XXX.XX)'));
  assert.ok(partialSkip.missingFields.includes('(Y/N)'));
  assert.ok(partialSkip.missingFields.includes('(Insert Final Payment Date MM/DD/YY)'));
  assert.ok(partialSkip.missingFields.includes('(Insert Total of Final Payment $XXX.XX)'));

  const partialPif = detector.buildAutoEpicNoteDraft(
    'Customer: I want to pay in full $842.50 via Debit Card scheduled for 12/08/2026.',
    active
  );
  assert.equal(partialPif.matchedNoteId, 'note-pay-in-full');
  assert.ok(partialPif.noteText.includes('PIF Processing Date: 12/08/2026'));
  assert.ok(partialPif.noteText.includes('PIF Amount: $842.50'));
  assert.ok(partialPif.noteText.includes('Payment Method: Debit Card'));
  assert.ok(partialPif.noteText.includes('(Insert Date the PIF was Requested MM/DD/YY)'));
  assert.ok(partialPif.noteText.includes('(Insert Amount of Fees Managed $XXX.XX)'));
  assert.ok(partialPif.missingFields.includes('(Insert Date the PIF was Requested MM/DD/YY)'));
  assert.ok(partialPif.missingFields.includes('(Y/N)'));
  assert.ok(partialPif.missingFields.includes('(Insert Amount of Fees Managed $XXX.XX)'));
});

test('Interactive Randomized Load Demo Chat & Independent Formatter Button Pools: non-repeating random demo keeps AI boxes hidden while real paste still auto-detects', () => {
  const makeNode = (id, initialVal = '') => {
    const listeners = {};
    const options = [];
    return {
      id,
      value: initialVal,
      hidden: false,
      disabled: false,
      checked: id === 'system',
      textContent: '',
      innerHTML: '',
      style: {},
      options,
      add(opt) { options.push(opt); },
      replaceChildren() { options.length = 0; },
      focus() {},
      classList: {
        add() {},
        remove() {},
        toggle() {},
        contains() { return false; },
      },
      setAttribute() {},
      removeAttribute() {},
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
      dispatch(type) {
        if (type === 'click' && typeof this.onclick === 'function') this.onclick({ target: this });
        (listeners[type] || []).forEach(fn => fn({ target: this }));
      },
    };
  };

  const els = {};
  for (const id of [
    'raw', 'output', 'empty', 'customer', 'agent', 'opening-speaker', 'label',
    'timestamps', 'system', 'example', 'clear',
    'fmt-summary-btn', 'fmt-summary-box', 'fmt-summary-output',
    'fmt-draft-note-btn', 'fmt-draft-note-box', 'fmt-draft-scenario-badge',
    'fmt-draft-note-title', 'fmt-draft-fields-row', 'fmt-draft-missing-row',
    'fmt-draft-note-output', 'fmt-draft-open-script-btn', 'fmt-draft-close-btn',
    'fmt-draft-copy-btn', 'authview',
  ]) {
    els[id] = makeNode(id, id === 'label' ? 'Advice' : '');
  }
  els['fmt-summary-box'].hidden = true;
  els['fmt-draft-note-box'].hidden = true;

  const pendingCalls = [];
  const { context, api } = loadApp(els);
  context.history = { pushState() {}, replaceState() {} };
  context.JPAuth = {
    isAuthEnforced: () => true,
    isAuthenticated: () => false,
    isSessionPending: () => false,
    getState: () => ({ authenticated: false, sessionResolved: true, sessionHint: false }),
    canAccessSection: sec => ['home', 'bank', 'bank-directory', 'formatter', 'grammar', 'login'].includes(sec),
    setPendingRoute: (desk, section, notice) => pendingCalls.push({ desk, section, notice }),
  };

  // 1) pickRandomDemoScenario never repeats the previous scenario back-to-back
  assert.equal(typeof api.pickRandomDemoScenario, 'function');
  let prev = '';
  for (let i = 0; i < 60; i++) {
    const next = api.pickRandomDemoScenario(prev, () => (i * 0.37) % 1);
    assert.ok(Array.from(api.DEMO_CHAT_SCENARIOS).includes(next));
    if (prev) {
      assert.notEqual(next, prev, 'pickRandomDemoScenario must never repeat the previous scenario');
    }
    prev = next;
  }

  // 2) Clicking #example loads non-repeating random roleplays, enables both AI buttons, and keeps BOTH AI boxes hidden!
  const detectLoadedTopic = raw => {
    if (raw.includes('Reschedule payment')) return 'reschedule-payment';
    if (raw.includes('Skip payment')) return 'skip-payment';
    if (raw.includes('Pay in full')) return 'pay-in-full';
    return '';
  };

  let lastTopic = '';
  for (let clickIdx = 1; clickIdx <= 6; clickIdx++) {
    // Inject stale summary & draft boxes before clicking Load Demo Chat to prove both reset cleanly
    els['fmt-summary-box'].hidden = false;
    els['fmt-summary-output'].value = 'Stale summary';
    els['fmt-draft-note-box'].hidden = false;
    els['fmt-draft-note-output'].value = 'Stale draft';

    els['example'].dispatch('click');
    const topic = detectLoadedTopic(els['raw'].value);
    assert.ok(topic, `Click #${clickIdx} must load a valid demo roleplay`);
    if (lastTopic) {
      assert.notEqual(topic, lastTopic, `Click #${clickIdx} must not repeat ${lastTopic}`);
    }
    lastTopic = topic;

    assert.equal(els['fmt-summary-box'].hidden, true, 'Load Demo Chat must hide stale #fmt-summary-box');
    assert.equal(els['fmt-summary-output'].value, '');
    assert.equal(els['fmt-draft-note-box'].hidden, true, 'Load Demo Chat must NOT auto-open #fmt-draft-note-box');
    assert.equal(els['fmt-draft-note-output'].value, '');
    assert.equal(els['fmt-summary-btn'].disabled, false, 'AI Summary button must be enabled immediately');
    assert.equal(els['fmt-draft-note-btn'].disabled, false, 'Draft EPIC Note button must be enabled immediately');
  }

  // 3) Real agent paste/edit STILL triggers instant Auto EPIC Note Detection
  els['raw'].value = 'Sample Customer8:22 am\nReinstate ACH\nI want to reinstate my ACH authorization on 12/07/2026.\nSample Agent8:23 am\nThank you for contacting us, let me check.';
  els['raw'].dispatch('input');
  const instantDraft = context.JPAutoEpicDetectUi.runNow();
  assert.equal(instantDraft.matchedNoteId, 'note-ach-reinstatement');
  assert.equal(els['fmt-draft-note-box'].hidden, false);

  // 4) Exhausting AI Summary ('fmt-summary': 0/10) gates #fmt-summary-btn while keeping #fmt-draft-note-btn ('fmt-draft': 10/10) unlocked
  context.JPGrammarStudio.setGuestTrialStateForTests({
    loaded: true,
    'fmt-summary': { limit: 10, remaining: 0 },
    'fmt-draft': { limit: 10, remaining: 10 },
  });
  els['fmt-summary-btn'].dispatch('click');
  assert.equal(pendingCalls.length, 1);
  assert.match(pendingCalls[0].notice, /AI Summary tries/i);
});

test('Public Smart Payroll Deposit Finder, 4 Unique Live-Dated Demo Scenarios & Band 03 Reply Co-Pilot Launch Buttons', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const authJs = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const showcaseJs = fs.readFileSync(path.resolve(__dirname, '../home-showcase.js'), 'utf8');
  const showcaseCss = fs.readFileSync(path.resolve(__dirname, '../home-showcase.css'), 'utf8');
  const prepaintJs = fs.readFileSync(path.resolve(__dirname, '../prepaint.js'), 'utf8');
  const payrollEngine = require('../payroll-engine.js');

  // 1) Public routing allowlists & header Free Tools links
  assert.match(authJs, /PUBLIC_SECTIONS\s*=\s*new Set\(\[[^\]]*'payroll'[^\]]*\]\)/);
  assert.doesNotMatch(authJs, /PRIVATE_SECTIONS\s*=\s*new Set\(\[[^\]]*'payroll'[^\]]*\]\)/);
  assert.match(showcaseJs, /PUBLIC_SHOWCASE_SECTIONS\s*=\s*new Set\(\[[^\]]*'payroll'[^\]]*\]\)/);
  assert.match(showcaseJs, /payroll:\s*'#payroll-deposits'/);
  assert.match(prepaintJs, /'#payroll-deposits'/);

  const headerSlice = html.slice(html.indexOf('id="public-showcase-header"'), html.indexOf('</header>', html.indexOf('id="public-showcase-header"')));
  assert.match(headerSlice, /href="#payroll-deposits"[^>]*data-pub-route="payroll"/);
  assert.equal(headerSlice.includes('data-pub-route="state-lookup"'), false);
  assert.equal(headerSlice.includes('data-pub-route="drill"'), false);

  // Zero inline style attributes on new public banner, sample tag, and Band 03 buttons; home-showcase.css !important stays 24
  for (const id of ['payroll-public-banner', 'payroll-public-signin-btn', 'payroll-sample-tag', 'home-open-copilot', 'home-open-grammar']) {
    const tagMatch = html.match(new RegExp(`<[^>]*id="${id}"[^>]*>`));
    assert.ok(tagMatch, `#${id} must exist in index.html`);
    assert.equal(/\bstyle\s*=/.test(tagMatch[0]), false, `#${id} must not have an inline style attribute`);
  }
  assert.equal((showcaseCss.match(/!important/g) || []).length, 24, 'home-showcase.css !important count must stay at 24');

  // 2) Load app & verify all 4 live-dated Payroll scenarios produce distinct outputs
  const makeNode = (tag = 'div', id = '') => {
    const listeners = {};
    return {
      id,
      tagName: String(tag).toUpperCase(),
      value: '',
      textContent: '',
      innerHTML: '',
      className: '',
      checked: true,
      disabled: false,
      hidden: false,
      children: [],
      dataset: {},
      style: {},
      classList: {
        _s: new Set(),
        add(...t) { t.forEach(x => this._s.add(x)); },
        remove(...t) { t.forEach(x => this._s.delete(x)); },
        toggle(x, f) { const on = f === undefined ? !this._s.has(x) : Boolean(f); if (on) this._s.add(x); else this._s.delete(x); return on; },
        contains(x) { return this._s.has(x); },
      },
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k] ?? null; },
      appendChild(child) { this.children.push(child); return child; },
      replaceChildren(...nodes) { this.children = [...nodes]; },
      focus() {},
      addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
      dispatch(ev, payload = {}) {
        (listeners[ev] || []).forEach(fn => fn(payload));
        if (ev === 'click' && typeof this.onclick === 'function') this.onclick(payload);
      },
    };
  };

  const els = {};
  for (const id of [
    'homeview', 'payrollview', 'payroll-public-banner', 'payroll-public-signin-btn', 'payroll-sample-tag',
    'payroll-raw', 'payroll-keyword', 'payroll-output', 'payroll-copy', 'payroll-clear', 'payroll-example',
    'payroll-source-count', 'payroll-match-count', 'payroll-status', 'payroll-blocker-banner',
    'payroll-one-per-date', 'payroll-exclude-bonuses', 'payroll-insights', 'payroll-freq-pill',
    'payroll-avg-pill', 'payroll-monthly-pill', 'payroll-filtered-pill', 'payroll-outlier-banner',
    'payroll-reset-overrides', 'payroll-warning', 'payroll-skipped', 'payroll-skipped-body',
    'payroll-review', 'payroll-review-body',
    'grammarview', 'grammar-modes-bar', 'grammar-mode-copilot-btn', 'grammar-check-btn', 'grammar-input',
    'home-open-copilot', 'home-open-grammar', 'authview',
  ]) {
    els[id] = makeNode('div', id);
  }
  els['payroll-public-banner'].hidden = true;
  els['payroll-sample-tag'].hidden = true;

  let signedIn = false;
  const pendingRoutes = [];
  const { context, api } = loadApp(els, {}, { createElement: tag => makeNode(tag) });
  context.history = { pushState() {}, replaceState() {} };
  context.JPAuth = {
    isAuthEnforced: () => true,
    isAuthenticated: () => signedIn,
    isSessionPending: () => false,
    getState: () => ({ authenticated: signedIn, sessionResolved: true, sessionHint: false }),
    canAccessSection: sec => signedIn || ['home', 'bank', 'bank-directory', 'formatter', 'grammar', 'payroll', 'login'].includes(sec),
    setPendingRoute: (desk, section, notice) => pendingRoutes.push({ desk, section, notice }),
  };

  assert.deepEqual(Array.from(api.PAYROLL_SAMPLE_SCENARIOS), [
    'biweekly-bonus',
    'weekly-unlabeled-spike',
    'semimonthly-outlier',
    'monthly-comm-reimb',
  ]);

  // Verify non-repeating picker
  let prevKey = '';
  for (let i = 0; i < 40; i++) {
    const next = api.pickNextPayrollSampleScenario(prevKey, () => (i * 0.29) % 1);
    assert.ok(api.PAYROLL_SAMPLE_SCENARIOS.includes(next));
    if (prevKey) assert.notEqual(next, prevKey, 'pickNextPayrollSampleScenario must never repeat back-to-back');
    prevKey = next;
  }

  // Verify all 4 scenarios across Dec 7, 2026 AND March 16, 2025 (post-28-day Feb edge case)
  for (const probeDate of [new Date(2026, 11, 7), new Date(2025, 2, 16)]) {
    const sBiweekly = api.buildPayrollSampleStatement(probeDate, 'biweekly-bonus');
    const fBiweekly = payrollEngine.findPayrollDeposits(payrollEngine.parsePayrollStatement(sBiweekly.statement), sBiweekly.keyword);
    assert.equal(fBiweekly.frequency.label, 'Bi-Weekly');
    assert.equal(fBiweekly.excludedBonusCount, 1);
    assert.equal(fBiweekly.reviewRows.length, 6);

    const sWeekly = api.buildPayrollSampleStatement(probeDate, 'weekly-unlabeled-spike');
    const fWeekly = payrollEngine.findPayrollDeposits(payrollEngine.parsePayrollStatement(sWeekly.statement), sWeekly.keyword);
    assert.equal(fWeekly.frequency.label, 'Weekly');
    assert.equal(fWeekly.excludedSameDateCount, 1);
    assert.equal(fWeekly.rows.some(r => r.cents === 63500), true, 'Median baseline must keep $635.00 regular paycheck');
    assert.equal(fWeekly.rows.some(r => r.cents === 185000), false, 'Unlabeled $1,850.00 same-date spike must be excluded');

    const sSemi = api.buildPayrollSampleStatement(probeDate, 'semimonthly-outlier');
    const fSemi = payrollEngine.findPayrollDeposits(payrollEngine.parsePayrollStatement(sSemi.statement), sSemi.keyword);
    assert.equal(fSemi.frequency.label, 'Semi-Monthly');
    assert.equal(fSemi.excludedBonusCount, 0, 'COMMUNITY HEALTH must not false-positive on bonus/comm regex');
    assert.ok(fSemi.outliers.length >= 1, 'Holiday/OT $2,180.00 spike must trigger outlier alert');

    const sMonthly = api.buildPayrollSampleStatement(probeDate, 'monthly-comm-reimb');
    const fMonthly = payrollEngine.findPayrollDeposits(payrollEngine.parsePayrollStatement(sMonthly.statement), sMonthly.keyword);
    assert.equal(fMonthly.frequency.label, 'Monthly');
    assert.equal(fMonthly.excludedBonusCount, 2, 'COMMISSION and MILEAGE REIMB must both be excluded');
    assert.equal(fMonthly.rows.length, 4);
  }

  // 3) Public banner visibility & sequential Load Sample Statement clicks
  context.JPWorkspaceRouter.routeTo('phone', 'payroll');
  assert.equal(els['payrollview'].hidden, false);
  assert.equal(els['payroll-public-banner'].hidden, false, 'Guests must see #payroll-public-banner');

  // 1st click from empty state deterministically loads biweekly-bonus
  els['payroll-example'].dispatch('click');
  assert.equal(els['payroll-keyword'].value, 'logistics');
  assert.equal(els['payroll-sample-tag'].hidden, false);
  assert.match(els['payroll-sample-tag'].textContent, /Bi-Weekly/);

  // Subsequent clicks never repeat back-to-back
  let lastKw = els['payroll-keyword'].value;
  for (let i = 0; i < 6; i++) {
    els['payroll-example'].dispatch('click');
    assert.notEqual(els['payroll-keyword'].value, lastKw, 'Subsequent sample clicks must pick a different scenario');
    assert.equal(els['payroll-sample-tag'].hidden, false);
    lastKw = els['payroll-keyword'].value;
  }

  // Manual edit hides sample tag
  els['payroll-raw'].dispatch('input');
  assert.equal(els['payroll-sample-tag'].hidden, true);

  // Signed-in hides #payroll-public-banner
  signedIn = true;
  context.JPWorkspaceRouter.routeTo('phone', 'payroll');
  assert.equal(els['payroll-public-banner'].hidden, true);

  // 4) Band 03 #home-open-copilot and #home-open-grammar buttons route to #grammarview and activate the target mode
  const activatedModes = [];
  const origActivate = context.JPActivateGrammarMode;
  context.JPActivateGrammarMode = mode => {
    activatedModes.push(mode);
    if (typeof origActivate === 'function') origActivate(mode);
  };
  els['home-open-copilot'].dispatch('click');
  assert.equal(els['grammarview'].hidden, false);
  assert.equal(activatedModes[activatedModes.length - 1], 'reply-copilot');

  els['home-open-grammar'].dispatch('click');
  assert.equal(els['grammarview'].hidden, false);
  assert.equal(activatedModes[activatedModes.length - 1], 'grammar');
});

test('US State Lookup Albers USA Interactive Map: 51 verified paths, 14 restricted hatch, filter dimming, 612 spotlight, Study Mode, View Switch, and signed-in gate', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const usMapMod = require('../us-map-paths.js');
  const statesMod = require('../states.config.js');

  // 1) Verified 51 jurisdiction paths + 14 canonical restricted codes + 9 Northeast callouts
  assert.equal(usMapMod.CODES.length, 51, 'JPUsMapPaths must define all 50 states + DC');
  assert.equal(new Set(usMapMod.CODES).size, 51, 'All 51 jurisdiction codes must be unique');
  for (const code of usMapMod.CODES) {
    const entry = usMapMod.STATES[code];
    assert.ok(entry && typeof entry.d === 'string' && entry.d.length > 20, `${code} must have non-empty SVG path data`);
    assert.match(entry.d.trim(), /^[Mm]/, `${code} SVG path must start with M/m`);
    assert.equal(typeof entry.labelX, 'number');
    assert.equal(typeof entry.labelY, 'number');
  }
  for (const code of statesMod.RESTRICTED_CODES) {
    assert.ok(usMapMod.STATES[code], `Restricted state ${code} must exist in JPUsMapPaths`);
  }
  assert.deepEqual(
    Array.from(usMapMod.CALLOUT_CODES),
    ['VT', 'NH', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD', 'DC']
  );
  for (const code of usMapMod.CALLOUT_CODES) {
    const c = usMapMod.STATES[code].callout;
    assert.ok(c && typeof c.x === 'number' && typeof c.y === 'number' && typeof c.anchorX === 'number' && typeof c.anchorY === 'number', `${code} must define callout pill & anchor coordinates`);
  }

  // 2) HTML markup checks: script order, required IDs, zero inline style="..." inside #statelookupview, and signed-in only gate
  assert.match(html, /<script src="states\.config\.js"><\/script>\s*<script src="us-map-paths\.js"><\/script>/);
  const viewStart = html.indexOf('id="statelookupview"');
  assert.ok(viewStart !== -1, '#statelookupview must exist');
  const viewSlice = html.slice(viewStart, html.indexOf('</section>', viewStart));
  for (const id of [
    'state-lookup-input',
    'state-lookup-clear-btn',
    'state-lookup-result',
    'state-lookup-tabs',
    'state-lookup-count',
    'state-lookup-grid',
    'state-lookup-map-stage',
    'state-lookup-us-svg',
    'state-lookup-inspector',
    'state-lookup-view-map',
    'state-lookup-view-grid',
    'state-lookup-study-btn',
  ]) {
    assert.match(viewSlice, new RegExp(`id="${id}"`), `#statelookupview must contain #${id}`);
  }
  assert.doesNotMatch(viewSlice, /\sstyle="/i, '#statelookupview must contain zero inline style attributes');

  const headerStart = html.indexOf('id="public-showcase-header"');
  const headerSlice = html.slice(headerStart, html.indexOf('</header>', headerStart));
  assert.doesNotMatch(headerSlice, /state-lookup/i, 'Public showcase header must not expose signed-in state-lookup');
  assert.doesNotMatch(authAdminSrc, /PUBLIC_SECTIONS\s*=\s*new Set\([^)]*'state-lookup'/, 'state-lookup must remain signed-in only');

  // 3) Interactive DOM tests: 51 rendered state groups, 14 restricted hatched states, filter dimming, search spotlight, Study Mode, View Switch
  const makeClassList = (initial = []) => {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        const next = force === undefined ? !set.has(c) : Boolean(force);
        if (next) set.add(c); else set.delete(c);
        return next;
      },
      contains: c => set.has(c),
    };
  };

  const makeMockEl = (extra = {}) => {
    const listeners = {};
    const attrs = {};
    return {
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      classList: makeClassList(extra.classes || []),
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k] ?? null; },
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
      dispatch(type, ev = {}) { (listeners[type] || []).forEach(fn => fn(ev)); },
      querySelectorAll: () => [],
      focus() {},
      ...extra,
    };
  };

  let parsedMapNodes = [];
  const mapSvgEl = makeMockEl();
  let rawSvgHtml = '';
  Object.defineProperty(mapSvgEl, 'innerHTML', {
    get() { return rawSvgHtml; },
    set(val) {
      rawSvgHtml = String(val || '');
      parsedMapNodes = [...rawSvgHtml.matchAll(/<g class="([^"]+)" data-state-code="([A-Z]{2})"/g)].map(m => {
        const clsList = m[1].split(/\s+/).filter(Boolean);
        const node = makeMockEl({ classes: clsList, dataset: { stateCode: m[2] } });
        node.setAttribute('data-state-code', m[2]);
        return node;
      });
    },
  });
  mapSvgEl.querySelectorAll = sel => {
    if (sel === '.us-map-state') return parsedMapNodes;
    if (sel === '.us-map-state:not(.is-dimmed)') return parsedMapNodes.filter(n => !n.classList.contains('is-dimmed'));
    return [];
  };

  const els = {
    'statelookupview': makeMockEl(),
    'state-lookup-body': makeMockEl({ classes: ['is-map-mode'] }),
    'state-lookup-input': makeMockEl(),
    'state-lookup-clear-btn': makeMockEl(),
    'state-lookup-result': makeMockEl(),
    'state-lookup-tabs': makeMockEl(),
    'state-lookup-count': makeMockEl(),
    'state-lookup-grid': makeMockEl({ hidden: true }),
    'state-lookup-map-workspace': makeMockEl({ hidden: false }),
    'state-lookup-map-stage': makeMockEl(),
    'state-lookup-us-svg': mapSvgEl,
    'state-lookup-inspector': makeMockEl(),
    'state-lookup-view-map': makeMockEl({ classes: ['active'] }),
    'state-lookup-view-grid': makeMockEl(),
    'state-lookup-study-btn': makeMockEl(),
  };

  const { context } = loadApp(els);
  const sl = context.JPStateLookup;

  assert.equal(parsedMapNodes.length, 51, 'Map SVG must render all 51 interactive state elements');
  assert.doesNotMatch(rawSvgHtml, /\sstyle="/i, 'Rendered SVG markup must contain zero inline style attributes');
  assert.match(rawSvgHtml, /id="us-map-restricted-hatch"/, 'SVG must define colorblind-accessible diagonal hatch pattern');

  const renderedRestricted = parsedMapNodes.filter(n => n.classList.contains('is-restricted')).map(n => n.dataset.stateCode).sort();
  assert.deepEqual(renderedRestricted, [...statesMod.RESTRICTED_CODES].sort());

  // Filter dimming: Restricted (14) -> 14 active, 37 dimmed
  sl.setCategory('restricted');
  const activeRestricted = parsedMapNodes.filter(n => !n.classList.contains('is-dimmed')).map(n => n.dataset.stateCode).sort();
  assert.deepEqual(activeRestricted, [...statesMod.RESTRICTED_CODES].sort());
  assert.equal(parsedMapNodes.filter(n => n.classList.contains('is-dimmed')).length, 37);

  // Filter dimming: Eastern
  sl.setCategory('eastern');
  const easternCodes = Array.from(sl.STATES).filter(s => s.tzGroup === 'eastern').map(s => s.code).sort();
  const activeEastern = parsedMapNodes.filter(n => !n.classList.contains('is-dimmed')).map(n => n.dataset.stateCode).sort();
  assert.deepEqual(activeEastern, easternCodes);

  // Search-to-map spotlight: typing "612" selects MN and renders Minnesota + 612 + Restricted script CTA in Inspector
  sl.setCategory('all');
  els['state-lookup-input'].value = '612';
  els['state-lookup-input'].dispatch('input');
  assert.equal(sl.getSelectedState(), 'MN');
  const mnNode = parsedMapNodes.find(n => n.dataset.stateCode === 'MN');
  assert.equal(mnNode.classList.contains('is-selected'), true);
  assert.equal(mnNode.classList.contains('is-dimmed'), false);
  assert.match(els['state-lookup-inspector'].innerHTML, /Minnesota/);
  assert.match(els['state-lookup-inspector'].innerHTML, /Area Code 612/);
  assert.match(els['state-lookup-inspector'].innerHTML, /Open Restricted State Script/);

  // View toggle: Map View <-> Card Grid
  assert.equal(sl.getViewMode(), 'map');
  assert.equal(els['state-lookup-map-workspace'].hidden, false);
  assert.equal(els['state-lookup-grid'].hidden, true);
  els['state-lookup-view-grid'].dispatch('click');
  assert.equal(sl.getViewMode(), 'grid');
  assert.equal(els['state-lookup-map-workspace'].hidden, true);
  assert.equal(els['state-lookup-grid'].hidden, false);
  els['state-lookup-view-map'].dispatch('click');
  assert.equal(sl.getViewMode(), 'map');
  assert.equal(els['state-lookup-map-workspace'].hidden, false);
  assert.equal(els['state-lookup-grid'].hidden, true);

  // Study Mode toggle
  assert.equal(sl.getStudyMode(), false);
  els['state-lookup-study-btn'].dispatch('click');
  assert.equal(sl.getStudyMode(), true);
  assert.equal(els['state-lookup-map-stage'].classList.contains('is-study-mode'), true);
  assert.equal(els['state-lookup-study-btn'].getAttribute('aria-pressed'), 'true');
  els['state-lookup-study-btn'].dispatch('click');
  assert.equal(sl.getStudyMode(), false);
  assert.equal(els['state-lookup-map-stage'].classList.contains('is-study-mode'), false);
  assert.equal(els['state-lookup-study-btn'].getAttribute('aria-pressed'), 'false');
});

test('Post-login brand showcase uses its own stacked JP lockup and completes exactly once', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const style = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  const favicon = fs.readFileSync(path.resolve(__dirname, '../favicon.svg'), 'utf8');
  const emDashRe = /\u2014|&mdash;|&#8212;|&#x2014;/i;

  assert.equal(emDashRe.test(favicon), false, 'favicon.svg must contain zero em dashes');
  assert.match(favicon, /id="jp-fav-grad"/, 'favicon.svg must preserve id="jp-fav-grad"');
  assert.doesNotMatch(favicon, /stroke-width="4\.8"/, 'favicon.svg must use solid geometric primitives instead of thin strokes');
  for (const part of ['jp-j-spine', 'jp-j-keel', 'jp-p-spine', 'jp-p-bowl']) {
    assert.match(favicon, new RegExp(`class="jp-mark-part ${part}"`), `favicon.svg must contain ${part}`);
    assert.equal((html.match(new RegExp(`class="jp-mark-part ${part}"`, 'g')) || []).length, 7, `The 7 other inline JP marks in index.html must retain ${part}`);
  }

  // The showcase uses its own paths, live text, and the existing status controls.
  const bootStart = html.indexOf('<div id="workspace-boot-screen"');
  assert.ok(bootStart !== -1);
  const bootEnd = html.indexOf('<!-- Persistent Shell:', bootStart);
  const bootSlice = html.slice(bootStart, bootEnd);
  assert.match(bootSlice, /<div id="workspace-boot-screen"[^>]*\bhidden\b/);
  assert.match(bootSlice, /<div class="boot-lockup">\s*<svg class="boot-monogram"[\s\S]*?class="boot-monogram-letter boot-monogram-j"[\s\S]*?class="boot-monogram-letter boot-monogram-p"[^>]*fill-rule="evenodd"[\s\S]*?<\/svg>\s*<span class="boot-wordmark-text">JP Workspace<\/span>\s*<p class="boot-tagline">Precision over hustle\.<\/p>\s*<\/div>/);
  assert.doesNotMatch(bootSlice, /brand-logo-svg/);
  assert.equal((html.match(/class="boot-monogram"/g) || []).length, 1);
  assert.match(style, /\.workspace-boot-screen \.boot-lockup\s*\{[^}]*display:\s*grid;[^}]*justify-items:\s*center;/);
  assert.match(bootSlice, /class="boot-steps sr-only"\s+id="boot-steps-list"/);
  assert.doesNotMatch(bootSlice, /\sstyle="/i, '#workspace-boot-screen must contain zero inline style attributes');
  assert.doesNotMatch(style, /--jp-boot-mark-offset/);

  // Runtime: single-fire onComplete on both natural completion and early dismiss/skip
  const timers = [];
  const makeNode = (id) => {
    const classes = new Set();
    return {
      id,
      hidden: id === 'workspace-boot-screen',
      textContent: '',
      dataset: {},
      offsetWidth: 64,
      style: { width: '' },
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => ((force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      addEventListener() {},
    };
  };
  const els = {
    'workspace-boot-screen': makeNode('workspace-boot-screen'),
    'boot-skip-btn': makeNode('boot-skip-btn'),
    'boot-progress-fill': makeNode('boot-progress-fill'),
    'boot-status-text': makeNode('boot-status-text'),
    'boot-greeting': makeNode('boot-greeting'),
    'boot-daily-quote': makeNode('boot-daily-quote'),
    'boot-quote-text': makeNode('boot-quote-text'),
    'boot-quote-author': makeNode('boot-quote-author'),
    'boot-quote-title': makeNode('boot-quote-title'),
    'boot-quote-source': {
      setAttribute(key, value) { this[key] = value; },
      removeAttribute(key) { delete this[key]; },
    },
    'home-replay-boot-btn': makeNode('home-replay-boot-btn'),
  };

  const ctx = {
    document: {
      documentElement: { dataset: {}, style: {} },
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener() {},
    },
    window: { addEventListener() {}, scrollTo() {}, matchMedia: () => ({ matches: false }) },
    location: { protocol: 'file:', hash: '#home', search: '' },
    localStorage: { getItem: () => undefined, setItem() {} },
    sessionStorage: { getItem: () => undefined, setItem() {} },
    URLSearchParams, URL, Intl, Date,
    Option: function Option(text = '', value = text) { return { text, value }; },
    setInterval: () => 0,
    clearInterval() {},
    setTimeout: (fn, ms) => {
      const t = { fn, ms, cleared: false };
      timers.push(t);
      return t;
    },
    clearTimeout: (t) => { if (t) t.cleared = true; },
    fetch() { throw Error('No network'); },
    module: { exports: {} },
  };
  ctx.window.location = ctx.location;
  vm.createContext(ctx);
  runAppBundle(ctx);

  // 1) Natural completion runs onComplete exactly once after the 3250 ms entrance and hold plus 350 ms exit
  let naturalCalls = 0;
  timers.length = 0;
  assert.equal(ctx.JPWorkspaceBoot.runPostLoginShowcase({ onComplete: () => { naturalCalls += 1; } }), true);
  assert.equal(els['workspace-boot-screen'].hidden, false);
  assert.equal(els['workspace-boot-screen'].classList.contains('is-playing'), true);
  assert.equal(els['workspace-boot-screen'].dataset.bootMode, 'post-login');
  assert.deepEqual(timers.map(t => t.ms), [900, 1200, 3050, 3250]);
  for (const [index, timer] of timers.slice(0, 3).entries()) {
    timer.fn();
    assert.equal(els['boot-progress-fill'].dataset.stage, String(index + 1));
    assert.equal(els['workspace-boot-screen'].classList.contains('is-exiting'), false);
  }
  timers[3].fn();
  assert.equal(els['workspace-boot-screen'].classList.contains('is-exiting'), true);
  assert.equal(els['boot-progress-fill'].dataset.stage, '3');
  assert.equal(naturalCalls, 0, 'The handoff waits for the exit');
  assert.equal(timers[4]?.ms, 350);
  timers[4].fn();
  assert.equal(els['workspace-boot-screen'].hidden, true);
  assert.equal(naturalCalls, 1, 'onComplete must fire once on natural showcase completion');
  // Calling dismiss again must not re-fire onComplete
  ctx.JPWorkspaceBoot.dismiss();
  assert.equal(naturalCalls, 1);

  const selectQuote = ctx.getWorkspaceDailyQuote;
  const catalog = Array.from({ length: 9 }, (_, i) => selectQuote(new Date(2026, 11, 10 + i, 12)));
  assert.equal(new Set(catalog.map(quote => quote.text)).size, 9);
  assert.equal(new Set(catalog.map(quote => quote.author)).size, 3);
  for (const quote of catalog) {
    assert.ok(quote.title);
    assert.match(quote.sourceUrl, /^https:\/\/www\.gutenberg\.org\/files\//);
  }
  for (const [year, month, day] of [[2026, 2, 8], [2026, 10, 1], [2026, 11, 31], [2028, 1, 29]]) {
    const before = new Date(year, month, day, 23, 59, 59, 999);
    const after = new Date(year, month, day + 1);
    assert.equal(selectQuote(new Date(year, month, day)), selectQuote(before));
    assert.notEqual(selectQuote(before).text, selectQuote(after).text);
  }

  // The fresh-auth greeting starts after branding and ends after the shared wipe.
  let greetedResult;
  timers.length = 0;
  const bootScreen = els['workspace-boot-screen'];
  const greeting = els['boot-greeting'];
  ctx.JPWorkspaceBoot.runPostLoginShowcase({ greeting: 'Welcome, 山田', onComplete: result => { greetedResult = result; } });
  assert.equal(greeting.hidden, true);
  assert.equal(greeting.textContent, '');
  timers[3].fn();
  assert.equal(bootScreen.classList.contains('is-brand-exiting'), true);
  assert.equal(bootScreen.classList.contains('is-exiting'), false);
  assert.equal(timers[4].ms, 350);
  timers[4].fn();
  assert.equal(greeting.hidden, false);
  assert.equal(greeting.textContent, 'Welcome, 山田');
  const selectedQuote = selectQuote();
  assert.equal(els['boot-daily-quote'].hidden, false);
  assert.equal(els['boot-quote-text'].textContent, selectedQuote.text);
  assert.equal(els['boot-quote-author'].textContent, selectedQuote.author);
  assert.equal(els['boot-quote-title'].textContent, selectedQuote.title);
  assert.equal(els['boot-quote-source'].cite, selectedQuote.sourceUrl);
  assert.equal(timers[5].ms, 2800);
  timers[5].fn();
  assert.equal(bootScreen.classList.contains('is-wiping'), true);
  assert.equal(timers[6].ms, 500);
  assert.equal(greetedResult, undefined);
  timers[6].fn();
  assert.equal(greetedResult.greeted, true);
  assert.equal(greeting.textContent, '');
  assert.equal(bootScreen.hidden, true);

  // Skip during the quote still hands off once and clears the greeting and attribution.
  let greetingSkipCalls = 0;
  timers.length = 0;
  ctx.JPWorkspaceBoot.runPostLoginShowcase({ greeting: 'Welcome', onComplete: ({ greeted }) => {
    assert.equal(greeted, true);
    greetingSkipCalls++;
  } });
  timers[3].fn();
  timers[4].fn();
  els['boot-skip-btn'].onclick();
  ctx.JPWorkspaceBoot.dismiss();
  assert.equal(greetingSkipCalls, 1);
  assert.equal(greeting.textContent, '');
  assert.equal(els['boot-daily-quote'].hidden, true);
  assert.equal(els['boot-quote-text'].textContent, '');
  assert.equal(els['boot-quote-author'].textContent, '');
  assert.equal(els['boot-quote-title'].textContent, '');
  assert.equal(els['boot-quote-source'].cite, undefined);
  assert.equal(timers.every(timer => timer.cleared), true);

  // 2) Early Skip via #boot-skip-btn cancels timers and fires onComplete once immediately
  let skipCalls = 0;
  timers.length = 0;
  ctx.JPWorkspaceBoot.runPostLoginShowcase({ greeting: 'Welcome', onComplete: ({ greeted }) => { assert.equal(greeted, false); skipCalls += 1; } });
  assert.equal(els['workspace-boot-screen'].hidden, false);
  els['boot-skip-btn'].onclick();
  assert.equal(els['workspace-boot-screen'].hidden, true);
  assert.equal(skipCalls, 1, 'onComplete must fire once immediately on Skip');
  // Remaining cleared timers must not fire anything
  for (let i = 0; i < timers.length; i++) {
    if (!timers[i].cleared) timers[i].fn();
  }
  assert.equal(skipCalls, 1);

  // 3) Backdrop click outside interactive buttons dismisses showcase immediately and fires onComplete once
  let backdropCalls = 0;
  timers.length = 0;
  ctx.JPWorkspaceBoot.runPostLoginShowcase({ onComplete: () => { backdropCalls += 1; } });
  assert.equal(els['workspace-boot-screen'].hidden, false);
  // Click inside interactive button is ignored by backdrop handler (handled by button itself)
  els['workspace-boot-screen'].onclick({
    target: { id: 'boot-skip-btn', closest: sel => (sel.includes('button') ? els['boot-skip-btn'] : null) },
  });
  assert.equal(els['workspace-boot-screen'].hidden, false);
  // Click on dimmed backdrop area dismisses immediately
  els['workspace-boot-screen'].onclick({
    target: { id: 'workspace-boot-screen', closest: () => null },
  });
  assert.equal(els['workspace-boot-screen'].hidden, true);
  assert.equal(backdropCalls, 1, 'Backdrop click must fire onComplete once immediately');

  // Reduced motion shows the static greeting and quote for the full reading time.
  ctx.window.matchMedia = () => ({ matches: true });
  timers.length = 0;
  let reducedCalls = 0;
  ctx.JPWorkspaceBoot.runPostLoginShowcase({ greeting: 'Welcome', onComplete: ({ greeted }) => { assert.equal(greeted, true); reducedCalls += 1; } });
  assert.equal(els['boot-greeting'].textContent, 'Welcome');
  assert.equal(els['boot-greeting'].hidden, false);
  assert.equal(els['boot-daily-quote'].hidden, false);
  assert.equal(els['boot-quote-text'].textContent, selectedQuote.text);
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, 2800);
  timers[0].fn();
  assert.equal(els['workspace-boot-screen'].hidden, true);
  assert.equal(reducedCalls, 1);

  // Watch Intro stays brand-only after a personalized run.
  els['home-replay-boot-btn'].onclick();
  assert.equal(bootScreen.dataset.bootMode, 'intro');
  assert.equal(greeting.hidden, true);
  assert.equal(greeting.textContent, '');
  assert.equal(els['boot-daily-quote'].hidden, true);
  assert.equal(timers.at(-1).ms, 1400);
  ctx.JPWorkspaceBoot.dismiss();

  // The tagline comes in after the wordmark and shares the 350 ms exit.
  assert.match(style, /transition:\s*opacity\s+350ms\s+ease-in/);
  assert.match(style, /jpBootLetterAlign\s+900ms\s+var\(--boot-ease-out\)\s+both/);
  assert.match(style, /jpBootWordmarkFade\s+600ms\s+ease-out\s+600ms\s+both/);
  assert.match(style, /\.workspace-boot-screen\.is-playing \.boot-tagline\s*\{\s*animation:\s*jpBootTaglineReveal 450ms var\(--boot-ease-out\) 1200ms both;/);
  assert.match(style, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\}\s*[^{}]*\.boot-tagline\s*\{\s*animation:\s*none;/);
});

test('Single Payment Disclosure is registered as 19th script and live-syncs exclusively with TAKE A PAYMENT', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const scriptsMod = require('../scripts.config.js');
  const sitFinder = require('../situation-finder.js');

  const singleScript = scriptsMod.getScript('single-payment-disclosure');
  assert.ok(singleScript, 'single-payment-disclosure must exist in scripts.config.js');
  assert.equal(singleScript.title, 'Single Payment Disclosure');
  assert.equal(singleScript.category, 'payments');
  assert.deepEqual(Array.from(singleScript.pairedNoteIds), ['note-take-a-payment']);

  const pifScript = scriptsMod.getScript('pay-in-full-disclosure');
  assert.deepEqual(Array.from(pifScript.pairedNoteIds), ['note-pay-in-full']);

  const plain = scriptsMod.extractScriptPlainText('single-payment-disclosure');
  assert.match(plain, /ACH\/Debit Payment Disclosure: You \(Insert Customer’s First and Last Name\) have agreed to make a payment to \(Insert DBA Name\) in the amount of \(Insert Payment Amount \$XXX\.XX\) on \(Insert Date Account will be Debited\) via your \(Insert Payment Type - Bank Account, Debit Card, Cashier’s Check or Money Order\)\./);
  assert.match(plain, /You are authorizing this transaction on \(Insert Today’s Date MM\/DD\/YY\)\. Please say \(Yes\) if you agree to this payment \(Pause - Wait for Customer Verbal Response\)\./);
  assert.match(plain, /Offer ACH Payment Method: For your convenience, we can set up payments to be drafted out of your checking account on your pay dates\./);
  assert.match(plain, /7-10 business days for your payment to reach the payment mailbox\./);
  assert.doesNotMatch(plain, /\u2014/, 'Single Payment Disclosure must contain zero em dashes');

  assert.match(html, /data-script-row="single-payment-disclosure"\s+data-script-cat="payments"\s+data-script-order="6"/);
  const takePaySit = sitFinder.SITUATIONS.find(s => s.id === 'take-payment');
  assert.ok(takePaySit);
  assert.equal(takePaySit.scriptId, 'single-payment-disclosure');

  // Verify live field sync from TAKE A PAYMENT into Call Companion Single Payment Disclosure
  const mkEl = (init = {}) => {
    const classes = new Set();
    const listeners = {};
    const el = {
      hidden: false,
      disabled: false,
      checked: true,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      options: [],
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      appendChild(child) {
        this.children.push(child);
        child.parentNode = this;
        return child;
      },
      replaceChildren() { this.children = []; },
      insertBefore(newNode, refNode) {
        const idx = this.children.indexOf(refNode);
        if (idx >= 0) this.children.splice(idx, 0, newNode);
        else this.children.push(newNode);
        newNode.parentNode = this;
        return newNode;
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch: (ev, extra = {}) => { (listeners[ev] || []).forEach(fn => fn({ target: el, ...extra })); },
      setAttribute: () => {},
      getAttribute: () => null,
      focus: () => {},
      scrollTo: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      ...init,
    };
    return el;
  };

  let copiedScript = '';
  const els = {
    'notes-dynamic-form': mkEl(),
    'note-output': mkEl(),
    'note-blocker-banner': mkEl({ hidden: true }),
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-pad-tab-pad': mkEl(),
    'shift-pad-tab-scripts': mkEl(),
    'shift-pad-tab-custom': mkEl(),
    'shift-pad-panel-pad': mkEl({ hidden: false }),
    'shift-pad-panel-scripts': mkEl({ hidden: true }),
    'shift-pad-panel-custom': mkEl({ hidden: true }),
    'companion-script-brand-dot': mkEl(),
    'companion-script-brand-select': mkEl({ value: 'Minto Money' }),
    'companion-script-brand-phone': mkEl(),
    'companion-script-select': mkEl(),
    'companion-script-badge': mkEl(),
    'companion-script-title': mkEl(),
    'companion-script-copy-btn': mkEl(),
    'companion-script-body': mkEl(),
    'companion-script-autofill-toggle': mkEl({ checked: true }),
    'companion-script-autofill-status': mkEl(),
  };

  const { context, api } = loadApp(els, null, {
    createElement: tag => {
      const node = mkEl({ tagName: String(tag || 'div').toUpperCase() });
      let nodeId = '';
      Object.defineProperty(node, 'id', {
        get: () => nodeId,
        set: v => {
          nodeId = String(v || '');
          if (nodeId) els[nodeId] = node;
        },
        enumerable: true,
        configurable: true,
      });
      return node;
    },
  });
  context.navigator = {
    clipboard: {
      writeText: text => {
        copiedScript = text;
        return Promise.resolve();
      },
    },
  };

  api.selectEpicNote('note-take-a-payment');
  api.setTemplateValue('note-take-a-payment', '(Insert Payment Amount $XXX.XX)', '$145.50');
  api.setTemplateValue('note-take-a-payment', '(Insert Payment Method ACH/Debit)', 'ACH');
  api.setTemplateValue('note-take-a-payment', '(Insert Payment Processing Date MM/DD/YY)', '05/11/2026');

  const pad = context.JPShiftScratchpad;
  pad.openScript('single-payment-disclosure', { noteId: 'note-take-a-payment', noteTitle: 'TAKE A PAYMENT' });
  assert.match(els['companion-script-body'].innerHTML, />\$145\.50</);
  assert.match(els['companion-script-body'].innerHTML, />Bank Account</);
  assert.match(els['companion-script-body'].innerHTML, />05\/11\/26</);
  assert.match(els['companion-script-body'].innerHTML, />Minto Money</);

  // Switch payment method to Debit and confirm live companion re-sync
  api.setTemplateValue('note-take-a-payment', '(Insert Payment Method ACH/Debit)', 'Debit');
  pad.syncActiveNoteFields();
  assert.match(els['companion-script-body'].innerHTML, />Debit Card</);

  els['companion-script-copy-btn'].dispatch('click');
  assert.match(copiedScript, /in the amount of \$145\.50 on 05\/11\/26 via your Debit Card\./);
});

test('TAKE A PAYMENT Payment Processing Date defaults to next U.S. business day and auto-advances weekends and observed federal holidays', () => {
  const mkNode = (tag = 'div', init = {}) => {
    const classes = new Set();
    const listeners = {};
    const attrs = {};
    const el = {
      tagName: String(tag).toUpperCase(),
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      appendChild(child) {
        this.children.push(child);
        child.parentNode = this;
        return child;
      },
      replaceChildren() { this.children = []; },
      insertBefore(newNode, refNode) {
        const idx = this.children.indexOf(refNode);
        if (idx >= 0) this.children.splice(idx, 0, newNode);
        else this.children.push(newNode);
        newNode.parentNode = this;
        return newNode;
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatchEvent(evObj) {
        const type = typeof evObj === 'string' ? evObj : evObj?.type;
        (listeners[type] || []).forEach(fn => fn({ target: el, type }));
        return true;
      },
      dispatch(type) {
        (listeners[type] || []).forEach(fn => fn({ target: el, type }));
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => (k in attrs ? attrs[k] : null),
      focus: () => {},
      scrollTo: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      ...init,
    };
    return el;
  };

  const els = {
    'notes-dynamic-form': mkNode('div'),
    'note-output': mkNode('textarea'),
    'note-blocker-banner': mkNode('div', { hidden: true }),
    'note-reset': mkNode('button'),
    'note-procdate': mkNode('input'),
    'note-reqdate': mkNode('input'),
    'note-paymethod': mkNode('select', { value: 'ACH' }),
    'note-procdate-warning': mkNode('div', { hidden: true }),
    'note-procdate-hint': mkNode('span'),
  };

  const { api } = loadApp(els, null, {
    createElement: tag => {
      const node = mkNode(tag);
      let nodeId = '';
      Object.defineProperty(node, 'id', {
        get: () => nodeId,
        set: v => {
          nodeId = String(v || '');
          if (nodeId) els[nodeId] = node;
        },
        enumerable: true,
        configurable: true,
      });
      return node;
    },
  });

  // 1) Pure resolver checks: Friday -> Monday, day before observed Independence Day -> Monday, weekend & holiday adjustments
  const friDefault = api.resolveBusinessProcessingDate('', '2026-05-08');
  assert.equal(friDefault.iso, '2026-05-11');
  assert.equal(friDefault.formatted, '05/11/2026');

  const preHolidayDefault = api.resolveBusinessProcessingDate('', '2026-07-02');
  assert.equal(preHolidayDefault.iso, '2026-07-06');
  assert.equal(preHolidayDefault.formatted, '07/06/2026');

  // 2) Live TAKE A PAYMENT form defaults Payment Processing Date (dyn-field-2) to next U.S. business day
  const expectedNextBiz = api.formatDateMMDDYYYY(api.getNextBusinessDay(api.getUsBusinessToday()));
  api.selectEpicNote('note-take-a-payment');
  const procInput = els['dyn-field-2'];
  const bizHint = els['dyn-field-2-biz-hint'];
  const adjustNotice = els['dyn-field-2-adjust-notice'];
  assert.ok(procInput, 'Payment Processing Date input dyn-field-2 must be rendered');
  assert.equal(procInput.value, expectedNextBiz);
  assert.ok(bizHint);
  assert.match(bizHint.textContent, /Next U\.S\. business day/);
  assert.ok(adjustNotice);
  assert.equal(adjustNotice.hidden, true);
  assert.equal(adjustNotice.getAttribute('role'), 'status');
  assert.equal(adjustNotice.getAttribute('aria-live'), 'polite');

  // 3) Manual Saturday selection (05/09/2026) auto-advances to Monday 05/11/2026 and preserves notice on blur
  procInput.value = '05/09/2026';
  procInput.dispatch('input');
  procInput.dispatch('change');
  assert.equal(procInput.value, '05/11/2026');
  assert.equal(api.getTemplateValue('note-take-a-payment', '(Insert Payment Processing Date MM/DD/YY)'), '05/11/2026');
  assert.equal(adjustNotice.hidden, false);
  assert.match(adjustNotice.textContent, /Adjusted from Saturday \(05\/09\/2026\) to next U\.S\. business day: Monday, 05\/11\/2026\./);
  procInput.dispatch('blur');
  assert.equal(adjustNotice.hidden, false, 'Adjustment notice must remain visible after tabbing out');

  // 4) Manual Memorial Day holiday (05/25/2026) auto-advances to Tuesday 05/26/2026
  procInput.value = '05/25/2026';
  procInput.dispatch('input');
  procInput.dispatch('blur');
  assert.equal(procInput.value, '05/26/2026');
  assert.equal(adjustNotice.hidden, false);
  assert.match(adjustNotice.textContent, /Memorial Day \(05\/25\/2026\)/);
  assert.match(adjustNotice.textContent, /Tuesday, 05\/26\/2026\./);

  // 5) Manual Observed Independence Day holiday (Friday 07/03/2026) auto-advances across weekend to Monday 07/06/2026
  procInput.value = '07/03/2026';
  procInput.dispatch('input');
  procInput.dispatch('change');
  assert.equal(procInput.value, '07/06/2026');
  assert.equal(adjustNotice.hidden, false);
  assert.match(adjustNotice.textContent, /Independence Day.*\(07\/03\/2026\)/);
  assert.match(adjustNotice.textContent, /Monday, 07\/06\/2026\./);

  // 6) Complete remaining required fields and confirm generated notation outputs 07/06/26
  const takePayNote = api.availableEpicNotes.find(n => n.id === 'note-take-a-payment');
  const ynPlaceholders = Array.from(api.parseTemplatePlaceholders(takePayNote.body)).filter(p => p.type === 'yn');
  els['dyn-field-0'].value = '$125.00';
  els['dyn-field-0'].dispatch('input');
  els['dyn-field-1'].value = 'ACH';
  els['dyn-field-1'].dispatch('change');
  for (const yn of ynPlaceholders) {
    api.setTemplateValue('note-take-a-payment', yn.key || yn.raw, 'Y');
  }
  api.selectEpicNote('note-take-a-payment');
  assert.match(els['note-output'].value, /via ACH for 07\/06\/26\./);

  // 7) Clicking Clear/Reset re-defaults Payment Processing Date back to next U.S. business day
  els['note-reset'].onclick();
  assert.equal(els['dyn-field-2'].value, expectedNextBiz);
  assert.equal(els['dyn-field-2-adjust-notice'].hidden, true);

  // 8) PAY IN FULL (#note-procdate) still defaults cleanly to next U.S. business day
  api.selectEpicNote('note-pay-in-full');
  assert.equal(els['note-procdate'].value, expectedNextBiz);
});

test('Static Holiday Theme toggle & AFK removal: static assets, prepaint + app.js persistence, zero AFK references, CSP & zero em dashes', () => {
  const rootDir = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(rootDir, 'holiday-theme.css'), 'utf8');
  const prepaintJs = fs.readFileSync(path.join(rootDir, 'prepaint.js'), 'utf8');
  const authAdminJs = fs.readFileSync(path.join(rootDir, 'auth-admin.js'), 'utf8');

  // 1) Deleted AFK script and AFK-only sprite files must not exist; static assets must remain intact
  for (const removedRel of [
    'holiday-afk.js',
    'assets/holiday/winter_holiday_sprites.png',
    'assets/holiday/winter_holiday_sprites.json',
    'assets/holiday/winter_agents_48.png',
    'assets/holiday/winter_agents_48.json',
  ]) {
    assert.equal(fs.existsSync(path.join(rootDir, removedRel)), false, `${removedRel} must be deleted`);
  }

  for (const keptRel of [
    'assets/sinulog/santo-nino-small.png',
    'assets/sinulog/sinulog-2027.svg',
    'assets/sinulog/header-banderitas.svg',
    'assets/holiday/christmas-garland.svg',
    'assets/holiday/santa-hat.svg',
    'assets/holiday/winter_holiday_expansion_48.png',
  ]) {
    assert.equal(fs.existsSync(path.join(rootDir, keptRel)), true, `${keptRel} must remain on disk`);
  }
  assert.doesNotMatch(html + css, /holiday-workspace-label|Sinulog sa Cebu/);
  assert.equal((html.match(/alt="Sinulog 2027"/g) || []).length, 1);
  assert.match(html, /class="topbar">\s*<div class="sinulog-band">\s*<span class="sinulog-center">\s*<img src="assets\/sinulog\/santo-nino-small\.png" alt=""[^>]*>\s*<img src="assets\/sinulog\/sinulog-2027\.svg" alt="Sinulog 2027"/);
  assert.match(css, /\.sinulog-band,\s*\.holiday-sidebar-scene\s*\{\s*display: none/);
  const band = css.match(/html\[data-season="holiday"\] \.topbar \.sinulog-band\s*\{([^}]+)\}/)?.[1] || '';
  assert.match(band, /grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  assert.match(band, /pointer-events:\s*none/);
  assert.match(css, /\.sinulog-band::before,\s*\.sinulog-band::after\s*\{[^}]*header-banderitas\.svg/);
  assert.doesNotMatch(css, /\.topbar::after|\.brand-badge::after/);
  assert.doesNotMatch(css, /\.brand-badge::before|\.sidebar-head\s*\{[^}]*padding-top: 32px/);
  assert.match(css, /\.sinulog-center\s*\{[^}]*gap: 5px/);
  assert.match(band, /height: var\(--festival-height\)/);
  assert.match(css, /--festival-height: 32px/);
  assert.match(css, /padding-bottom: var\(--festival-height\)/);
  assert.match(css, /\.pub-header-inner::after\s*\{[^}]*christmas-garland\.svg/);
  assert.match(css, /\.pub-brand-mark::after\s*\{[^}]*santa-hat\.svg/);

  const expansionBuf = fs.readFileSync(path.join(rootDir, 'assets/holiday/winter_holiday_expansion_48.png'));
  assert.equal(expansionBuf.toString('ascii', 1, 4), 'PNG', 'winter_holiday_expansion_48.png must be a valid PNG');

  // 2) Stylesheet, zero AFK references, CSP (zero inline style=), and zero em dashes
  assert.match(html, /<link\s+rel="stylesheet"\s+href="holiday-theme\.css">/);
  assert.match(css, /html\[data-season="holiday"\]/);
  assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, 'holiday-theme.css braces must be balanced');

  const afkPattern = /holiday-afk|JPHolidayAFK|holiday-preview-btn|formatter-ice|admin-holiday-qa/;
  for (const [label, src] of [
    ['index.html', html],
    ['app.js', source],
    ['auth-admin.js', authAdminJs],
    ['holiday-theme.css', css],
  ]) {
    assert.equal(afkPattern.test(src), false, `${label} must not contain leftover Holiday AFK references`);
  }

  for (const id of ['holiday-customize-section', 'holiday-theme-toggle', 'holiday-toggle-state']) {
    const tagMatch = html.match(new RegExp(`<[^>]*id="${id}"[^>]*>`));
    assert.ok(tagMatch, `#${id} must exist in index.html`);
    assert.equal(/\bstyle\s*=/.test(tagMatch[0]), false, `#${id} must not use inline style attribute`);
  }
  for (const [label, src] of [
    ['holiday-theme.css', css],
    ['prepaint.js', prepaintJs],
    ['app.js', source],
    ['auth-admin.js', authAdminJs],
  ]) {
    assert.equal(src.includes('\u2014'), false, `${label} must contain zero U+2014 em dashes`);
    assert.equal(src.includes('&mdash;'), false, `${label} must contain zero mdash entities`);
  }

  // 3) Runtime verification of prepaint.js + app.js static Holiday Theme toggle persistence
  const createHolidayRuntime = (initialStore = {}) => {
    const store = new Map(Object.entries(initialStore));
    const attrs = {};
    const docEl = {
      dataset: {},
      style: { colorScheme: 'dark' },
      classList: { add() {}, remove() {} },
      setAttribute(k, v) { attrs[k] = String(v); },
      removeAttribute(k) { delete attrs[k]; },
      getAttribute(k) { return k in attrs ? attrs[k] : null; },
    };
    const makeToggleEl = () => {
      const elAttrs = {};
      const listeners = {};
      return {
        textContent: '',
        setAttribute(k, v) { elAttrs[k] = String(v); },
        getAttribute(k) { return k in elAttrs ? elAttrs[k] : null; },
        addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
        click() { (listeners.click || []).forEach(fn => fn()); },
      };
    };
    const toggleBtn = makeToggleEl();
    const statePill = makeToggleEl();
    const customEls = {
      'holiday-theme-toggle': toggleBtn,
      'holiday-toggle-state': statePill,
    };
    const ctx = {
      document: {
        documentElement: docEl,
        getElementById: id => customEls[id] || null,
        querySelectorAll: () => [],
        querySelector: () => null,
        addEventListener() {},
      },
      window: { addEventListener() {}, scrollTo() {} },
      location: { protocol: 'file:', hash: '', search: '' },
      localStorage: {
        getItem: key => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => { store.set(key, String(value)); },
        removeItem: key => { store.delete(key); },
      },
      URLSearchParams,
      URL,
      Intl,
      Date,
      Option: function Option(text = '', value = text) { return { text, value }; },
      setInterval: () => 0,
      clearInterval() {},
      setTimeout: () => 0,
      clearTimeout() {},
      fetch() { throw Error('Regression harness must not make network requests'); },
      module: { exports: {} },
    };
    ctx.window.location = ctx.location;
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(prepaintJs, ctx);
    runAppBundle(ctx);
    return { ctx, docEl, toggleBtn, statePill, store };
  };

  // Default state: Holiday Theme enabled, JPHolidayAFK absent
  const firstRun = createHolidayRuntime();
  assert.equal(firstRun.docEl.dataset.season, 'holiday');
  assert.equal(firstRun.docEl.getAttribute('data-season'), 'holiday');
  assert.equal(firstRun.toggleBtn.getAttribute('aria-checked'), 'true');
  assert.equal(firstRun.statePill.textContent, 'On');
  assert.equal(firstRun.ctx.JPHolidayAFK, undefined);

  // Clicking toggles Off and persists '0'
  firstRun.toggleBtn.click();
  assert.equal(firstRun.docEl.dataset.season, undefined);
  assert.equal(firstRun.docEl.getAttribute('data-season'), null);
  assert.equal(firstRun.toggleBtn.getAttribute('aria-checked'), 'false');
  assert.equal(firstRun.statePill.textContent, 'Off');
  assert.equal(firstRun.store.get('jp-workspace.holiday-mode.v1'), '0');

  // Reload with '0' persisted -> stays Off
  const secondRun = createHolidayRuntime({ 'jp-workspace.holiday-mode.v1': '0' });
  assert.equal(secondRun.docEl.dataset.season, undefined);
  assert.equal(secondRun.docEl.getAttribute('data-season'), null);
  assert.equal(secondRun.toggleBtn.getAttribute('aria-checked'), 'false');
  assert.equal(secondRun.statePill.textContent, 'Off');

  // Clicking toggles back On and persists '1'
  secondRun.toggleBtn.click();
  assert.equal(secondRun.docEl.dataset.season, 'holiday');
  assert.equal(secondRun.docEl.getAttribute('data-season'), 'holiday');
  assert.equal(secondRun.toggleBtn.getAttribute('aria-checked'), 'true');
  assert.equal(secondRun.statePill.textContent, 'On');
  assert.equal(secondRun.store.get('jp-workspace.holiday-mode.v1'), '1');
});

test('Call Companion Scripts UI polish: natural A-Z script sorting, 8-brand local SVG picker, searchable A-Z script filter, and zero inline styles', () => {
  const rootDir = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const authCss = fs.readFileSync(path.join(rootDir, 'auth-admin.css'), 'utf8');
  const styleCss = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf8');

  // Verify #shift-pad-panel-scripts markup contains zero inline style attributes and zero em dashes
  const panelStart = html.indexOf('<div id="shift-pad-panel-scripts"');
  const panelEnd = html.indexOf('<div id="shift-pad-panel-custom"', panelStart);
  assert.ok(panelStart > 0 && panelEnd > panelStart);
  const panelHtml = html.slice(panelStart, panelEnd);
  assert.doesNotMatch(panelHtml, /\sstyle="/i, '#shift-pad-panel-scripts must contain zero inline style attributes');
  assert.doesNotMatch(panelHtml, /\u2014|&mdash;/, '#shift-pad-panel-scripts must contain zero em dashes');
  assert.doesNotMatch(authCss, /\u2014|&mdash;/, 'auth-admin.css must contain zero em dashes');
  assert.doesNotMatch(styleCss, /\u2014|&mdash;/, 'style.css must contain zero em dashes');

  const mkEl = (init = {}) => {
    const classes = new Set();
    const listeners = {};
    const attrs = {};
    const el = {
      hidden: Boolean(init.hidden),
      disabled: false,
      checked: init.checked ?? true,
      value: init.value ?? '',
      src: init.src ?? '',
      textContent: init.textContent ?? '',
      innerHTML: init.innerHTML ?? '',
      placeholder: '',
      tabIndex: 0,
      dataset: {},
      style: {},
      options: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch: (ev, extra = {}) => { (listeners[ev] || []).forEach(fn => fn({ target: el, ...extra })); },
      setAttribute: (k, v) => {
        attrs[k] = String(v);
        if (k === 'src') el.src = String(v);
      },
      getAttribute: k => (k in attrs ? attrs[k] : null),
      focus: () => {},
      scrollTo: () => {},
      scrollIntoView: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      ...init,
    };
    return el;
  };

  let copiedText = '';
  const els = {
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-pad-tab-pad': mkEl(),
    'shift-pad-tab-scripts': mkEl(),
    'shift-pad-tab-custom': mkEl(),
    'shift-pad-panel-pad': mkEl({ hidden: false }),
    'shift-pad-panel-scripts': mkEl({ hidden: true }),
    'shift-pad-panel-custom': mkEl({ hidden: true }),
    'companion-script-picker-row': mkEl(),
    'companion-script-select': mkEl(),
    'companion-script-picker': mkEl(),
    'companion-script-picker-btn': mkEl(),
    'companion-script-picker-label': mkEl(),
    'companion-script-picker-meta': mkEl(),
    'companion-script-popover': mkEl({ hidden: true }),
    'companion-script-filter': mkEl(),
    'companion-script-listbox': mkEl(),
    'companion-script-open-full-btn': mkEl(),
    'companion-script-brand-bar': mkEl(),
    'companion-script-brand-dot': mkEl(),
    'companion-script-brand-select': mkEl({ value: 'Minto Money' }),
    'companion-brand-picker': mkEl(),
    'companion-brand-picker-btn': mkEl(),
    'companion-brand-picker-logo': mkEl({ src: 'assets/brands/minto-money.svg' }),
    'companion-brand-picker-name': mkEl({ textContent: 'Minto Money' }),
    'companion-brand-listbox': mkEl({ hidden: true }),
    'companion-script-brand-phone': mkEl(),
    'companion-script-brand-copy': mkEl(),
    'companion-script-autofill-toggle': mkEl({ checked: true }),
    'companion-script-autofill-status': mkEl(),
    'companion-script-context': mkEl({ hidden: true }),
    'companion-script-context-text': mkEl(),
    'companion-script-return-paired-btn': mkEl({ hidden: true }),
    'companion-script-badge': mkEl(),
    'companion-script-title': mkEl(),
    'companion-script-jump-btn': mkEl({ hidden: true }),
    'companion-script-copy-btn': mkEl(),
    'companion-script-body': mkEl(),
  };

  const { context } = loadApp(els);
  context.navigator = {
    clipboard: {
      writeText: text => {
        copiedText = text;
        return Promise.resolve();
      },
    },
  };

  const pad = context.JPShiftScratchpad;
  pad.openScript('pay-in-full-disclosure');

  // 1) Natural A-Z sorting on getScriptCatalog() and #companion-script-select options
  const catalog = Array.from(pad.getScriptCatalog());
  assert.equal(catalog.length, 19);
  const actualTitles = catalog.map(s => String(s.title));
  const expectedSortedTitles = [...actualTitles].sort((a, b) =>
    String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
  );
  assert.deepEqual(actualTitles, expectedSortedTitles, 'Companion script catalog must be strictly sorted naturally A-Z');
  assert.equal(actualTitles[0], '3 Way Bank Call');
  assert.equal(actualTitles[1], 'ACH Revoke');
  assert.equal(actualTitles[actualTitles.length - 3], 'Terms and Conditions');
  assert.equal(actualTitles[actualTitles.length - 2], 'Top Up Denial Script');
  assert.equal(actualTitles[actualTitles.length - 1], 'Top Up Script');
  assert.deepEqual(
    Array.from(els['companion-script-select'].options).map(o => String(o.text)),
    expectedSortedTitles,
    '#companion-script-select options must match strict A-Z catalog order'
  );

  // 2) All 8 brands render in #companion-brand-listbox alphabetically using valid local assets/brands/*.svg paths
  const sortedBrands = Array.from(pad.getSortedBrands());
  assert.equal(sortedBrands.length, 8);
  assert.equal(sortedBrands[0], 'Birch Lending');
  assert.equal(sortedBrands[7], 'Willow Lake Lending');

  const brandListboxHtml = els['companion-brand-listbox'].innerHTML;
  const svgMatches = [...brandListboxHtml.matchAll(/src="(assets\/brands\/[a-z0-9-]+\.svg)"/g)].map(m => m[1]);
  assert.equal(svgMatches.length, 8, 'All 8 brands in Call Companion brand picker must render an assets/brands/*.svg logo');
  assert.equal(new Set(svgMatches).size, 8, 'Each of the 8 brands must render its own distinct SVG logo file');
  for (const relSvg of svgMatches) {
    assert.ok(fs.existsSync(path.join(rootDir, relSvg)), `Referenced brand logo ${relSvg} must exist on disk`);
  }
  assert.doesNotMatch(brandListboxHtml, /\sstyle="/i, 'Rendered brand listbox must contain zero inline style attributes');

  // 3) Selecting a brand via the Call Companion brand picker updates active brand, logo, CS phone, and live script auto-fill
  els['companion-brand-picker-btn'].dispatch('click');
  assert.equal(els['companion-brand-listbox'].hidden, false);
  assert.equal(els['companion-brand-picker-btn'].getAttribute('aria-expanded'), 'true');

  // Simulate clicking the Three Sticks Lending option in #companion-brand-listbox
  const threeSticksOpt = {
    dataset: { companionBrand: 'Three Sticks Lending' },
    getAttribute: k => (k === 'data-companion-brand' ? 'Three Sticks Lending' : null),
  };
  els['companion-brand-listbox'].dispatch('click', {
    target: { closest: sel => (sel === '[data-companion-brand]' ? threeSticksOpt : null) },
  });

  assert.equal(els['companion-brand-listbox'].hidden, true);
  assert.equal(els['companion-script-brand-select'].value, 'Three Sticks Lending');
  assert.equal(els['companion-brand-picker-name'].textContent, 'Three Sticks Lending');
  assert.equal(els['companion-brand-picker-logo'].src, 'assets/brands/three-sticks.svg');
  assert.equal(els['companion-script-brand-phone'].textContent, '(844) 328-1024');
  assert.match(els['companion-script-body'].innerHTML, />Three Sticks Lending</);
  assert.match(els['companion-script-body'].innerHTML, />\(844\) 328-1024</);

  els['companion-script-copy-btn'].dispatch('click');
  assert.match(copiedText, /make a payment to Three Sticks Lending/);
  assert.match(copiedText, /\(844\) 328-1024/);

  // 4) Searchable A-Z script filter narrows options and Enter selects the filtered script
  els['companion-script-picker-btn'].dispatch('click');
  assert.equal(els['companion-script-popover'].hidden, false);
  els['companion-script-filter'].value = 'freeze';
  els['companion-script-filter'].dispatch('input');
  assert.match(els['companion-script-listbox'].innerHTML, /Credit Freeze Denial/);
  assert.doesNotMatch(els['companion-script-listbox'].innerHTML, /Ghost Script/);
  els['companion-script-filter'].dispatch('keydown', { key: 'Enter', preventDefault() {} });
  assert.equal(els['companion-script-popover'].hidden, true);
  assert.equal(pad.getActiveScriptKey(), 'credit-freeze-denial');
  assert.equal(els['companion-script-select'].value, 'credit-freeze-denial');
  assert.equal(els['companion-script-picker-label'].textContent, 'Credit Freeze Denial');
});

test('PIF fee controller getSnapshot reports needsFeeManagement only for a positive difference with both inputs', () => {
  const utils = require('../paymentUtils.js');
  const vals = { pif: '$2,500.00', epic: '$2,600.00', orig: '$' };
  const nodes = {
    p: { get value() { return vals.pif; } },
    e: { get value() { return vals.epic; } },
    o: { get value() { return vals.orig; }, set value(v) { vals.orig = v; } },
  };
  let snapshots = 0;
  const ctl = utils.createPifFeeCalculatorController({
    getEl: id => nodes[id],
    ids: { pifInput: 'p', epicInput: 'e', origInterestInput: 'o' },
    onSnapshotChange: () => { snapshots += 1; },
  });
  let snap = ctl.getSnapshot();
  assert.equal(snap.hasBothInputs, true);
  assert.equal(snap.diffCents, 10000);
  assert.equal(snap.needsFeeManagement, true);
  assert.equal(snap.diffDisplay, '+$100.00');
  assert.equal(snap.pifDisplay, '$2,500.00');
  assert.equal(snap.epicDisplay, '$2,600.00');
  assert.equal(snap.confirmed, false);

  ctl.setOriginalInterest('$260.00');
  snap = ctl.getSnapshot();
  assert.equal(vals.orig, '$260.00');
  assert.equal(snap.adjResult.valid, true);
  assert.equal(snap.adjResult.adjCents, 16000);
  assert.equal(snap.currentNotation, '$260.00 - $160.00= Y $100.00');
  assert.ok(snapshots >= 1, 'onSnapshotChange fires from update');
  assert.equal(ctl.apply(), true);
  assert.equal(ctl.getSnapshot().confirmed, true);
  assert.equal(ctl.getSnapshot().appliedNotation, '$260.00 - $160.00= Y $100.00');
  ctl.clear({ focus: false });
  assert.equal(vals.orig, '$');
  assert.equal(ctl.getSnapshot().confirmed, false);

  vals.epic = '$2,500.00';
  snap = ctl.getSnapshot();
  assert.equal(snap.diffCents, 0);
  assert.equal(snap.needsFeeManagement, false);
  vals.epic = '$2,400.00';
  snap = ctl.getSnapshot();
  assert.equal(snap.diffCents, -10000);
  assert.equal(snap.needsFeeManagement, false);
  vals.epic = '$';
  snap = ctl.getSnapshot();
  assert.equal(snap.hasBothInputs, false);
  assert.equal(snap.needsFeeManagement, false);
});

test('Call Companion Manage Fee: auto-open, debounce, anti-nagging, bi-directional sync, reset, and zero storage leakage', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /id="note-originterest"/);
  for (const id of ['shift-pad-tab-fee', 'shift-fee-diff-pill', 'shift-pad-panel-fee', 'companion-fee-orig-input',
    'companion-fee-adjusted-val', 'companion-fee-copy-adj-btn', 'companion-fee-guidance-box', 'companion-fee-notation-code',
    'companion-fee-status', 'companion-fee-apply-btn', 'companion-fee-copy-note-btn', 'companion-fee-clear-btn',
    'companion-fee-none-state', 'note-manage-fee-btn', 'pay-manage-fee-btn', 'pp-manage-fee-btn']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} must exist exactly once`);
    const tag = html.match(new RegExp(`<[^>]*id="${id}"[^>]*>`))[0];
    assert.equal(/\sstyle=|\son[a-z]+=/.test(tag), false, `${id} must not use inline style or handlers`);
  }
  assert.match(html, /No fee adjustment needed right now\. Enter a Payment Processing Date amount higher than Today's PIF amount to calculate Managed Fees\./);

  const mkEl = (init = {}) => {
    const classes = new Set();
    const listeners = {};
    const attrs = {};
    const el = {
      hidden: false, disabled: false, value: '', textContent: '', innerHTML: '', className: '', open: false,
      dataset: {}, options: [], children: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false)),
      },
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      dispatch: (ev, extra = {}) => (listeners[ev] || []).forEach(fn => fn({ target: el, type: ev, ...extra })),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => (k in attrs ? attrs[k] : null),
      removeAttribute: k => { delete attrs[k]; },
      focus: () => { el._focused = true; },
      scrollTo() {}, scrollIntoView() {},
      querySelectorAll: () => [], querySelector: () => null, closest: () => null,
      ...init,
    };
    return el;
  };
  const ids = [
    'note-pifamount', 'note-epicamount', 'note-managedfees', 'note-manage-fee-btn',
    'companion-fee-orig-input', 'companion-fee-adjusted-val', 'companion-fee-copy-adj-btn', 'companion-fee-copy-adj-label',
    'companion-fee-guidance-box', 'companion-fee-red-fee', 'companion-fee-red-diff', 'companion-fee-notation-code',
    'companion-fee-status', 'companion-fee-apply-btn', 'companion-fee-apply-label', 'companion-fee-copy-note-btn',
    'companion-fee-copy-note-label', 'companion-fee-clear-btn', 'companion-fee-none-state', 'companion-fee-active-body',
    'companion-fee-context-label', 'companion-fee-applied-pill', 'companion-fee-pif-val', 'companion-fee-epic-val',
    'companion-fee-diff-val', 'shift-fee-diff-pill', 'shift-pad-tab-fee', 'shift-pad-panel-fee', 'shift-pad-tabs',
    'pay-amount', 'pay-epicamount', 'pay-manage-fee-btn', 'pp-pif-amount', 'pp-epicamount', 'pp-manage-fee-btn',
  ];
  const els = {
    'topbar-scratchpad-btn': mkEl(),
    'shift-scratchpad-drawer': mkEl({ hidden: true }),
    'shift-scratchpad-close-btn': mkEl(),
    'shift-pad-tab-pad': mkEl(), 'shift-pad-tab-scripts': mkEl(), 'shift-pad-tab-custom': mkEl(),
    'shift-pad-panel-pad': mkEl(), 'shift-pad-panel-scripts': mkEl({ hidden: true }), 'shift-pad-panel-custom': mkEl({ hidden: true }),
    'notes-pif-form': mkEl(), 'notes-dynamic-form': mkEl(), 'notes-browse-view': mkEl(), 'notes-input-pane': mkEl(),
    'notes-output-pane': mkEl(), 'copy-note': mkEl(),
  };
  for (const id of ids) els[id] = mkEl();
  for (const id of ['note-pifamount', 'note-epicamount', 'pay-amount', 'pay-epicamount', 'pp-pif-amount', 'pp-epicamount', 'companion-fee-orig-input']) {
    els[id].value = '$';
  }
  els['shift-pad-tab-fee'].hidden = true;
  els['shift-pad-panel-fee'].hidden = true;

  const { context, stored } = loadApp(els, null, { createElement: () => mkEl() });
  const timers = [];
  context.setTimeout = fn => { timers.push(fn); return timers.length; };
  context.clearTimeout = id => { if (id >= 1) timers[id - 1] = null; };
  const flushTimers = () => { const pending = timers.splice(0); pending.forEach(fn => fn && fn()); };
  const pad = context.JPShiftScratchpad;
  const drawer = els['shift-scratchpad-drawer'];

  // Outside a PIF view the contextual tab stays hidden
  pad.syncFeeContext();
  assert.equal(els['shift-pad-tab-fee'].hidden, true);

  vm.runInContext("currentDesk = 'phone'; currentSection = 'notes';", context);
  context.selectEpicNote('note-pay-in-full');
  assert.equal(els['shift-pad-tab-fee'].hidden, false, 'tab appears inside Phone Desk PAY IN FULL');
  assert.equal(drawer.hidden, true, 'no auto-open without a positive difference');
  assert.equal(els['companion-fee-none-state'].hidden, false);

  // Equal amounts never auto-open
  els['note-pifamount'].value = '$2,500.00';
  els['note-epicamount'].value = '$2,500.00';
  els['note-epicamount'].dispatch('input');
  flushTimers();
  assert.equal(drawer.hidden, true);

  // Debounce: pending timer is replaced on every keystroke and nothing opens mid-typing
  els['note-epicamount'].value = '$2,6';
  els['note-epicamount'].dispatch('input');
  els['note-epicamount'].value = '$2,600.00';
  els['note-epicamount'].dispatch('input');
  assert.equal(drawer.hidden, true, 'drawer waits for the debounce');
  assert.equal(timers.filter(Boolean).length, 1, 'only one pending debounce timer remains');
  els['note-epicamount']._focused = false;
  flushTimers();
  assert.equal(drawer.hidden, false);
  assert.equal(pad.getActiveTab(), 'fee');
  assert.equal(els['shift-pad-panel-fee'].hidden, false);
  assert.equal(els['companion-fee-none-state'].hidden, true);
  assert.equal(els['companion-fee-diff-val'].textContent, '+$100.00');
  assert.equal(els['shift-fee-diff-pill'].textContent, '+$100.00');
  assert.equal(els['companion-fee-orig-input']._focused, undefined, 'auto-open must not steal focus');
  assert.equal(els['note-manage-fee-btn'].hidden, false);

  // Closing dismisses the same amounts, so editing other fields never nags
  els['shift-scratchpad-close-btn'].dispatch('click');
  assert.equal(drawer.hidden, true);
  els['note-epicamount'].dispatch('input');
  flushTimers();
  els['note-epicamount'].dispatch('blur');
  assert.equal(drawer.hidden, true, 'dismissed amounts must not reopen');

  // Changing the amounts clears the dismissal
  els['note-epicamount'].value = '$2,650.00';
  els['note-epicamount'].dispatch('input');
  flushTimers();
  assert.equal(drawer.hidden, false, 'new amounts may auto-open again');
  els['shift-scratchpad-close-btn'].dispatch('click');
  assert.equal(drawer.hidden, true);
  els['note-epicamount'].value = '$2,600.00';
  els['note-epicamount'].dispatch('input');
  flushTimers();
  els['shift-scratchpad-close-btn'].dispatch('click');

  // Manual Manage Fee button reopens immediately and focuses the Companion input
  els['note-manage-fee-btn'].dispatch('click');
  assert.equal(drawer.hidden, false);
  assert.equal(pad.getActiveTab(), 'fee');
  assert.equal(els['companion-fee-orig-input']._focused, true);

  // Phone Desk has only the Companion fee input.
  els['companion-fee-orig-input'].value = '$250';
  els['companion-fee-orig-input'].dispatch('input');
  assert.equal(els['companion-fee-adjusted-val'].textContent, '$150.00');
  assert.equal(els['companion-fee-notation-code'].textContent, '$250.00 - $150.00= Y $100.00');
  assert.equal(els['companion-fee-guidance-box'].hidden, false);
  assert.equal(els['companion-fee-copy-adj-btn'].disabled, false);
  assert.equal(els['companion-fee-apply-btn'].disabled, false);
  els['companion-fee-apply-btn'].dispatch('click');
  assert.equal(els['note-managedfees'].value, '$250.00 - $150.00= Y $100.00');
  assert.equal(els['companion-fee-apply-label'].textContent, 'Confirmed (Applied)');
  assert.equal(els['shift-fee-diff-pill'].textContent, 'Applied');
  assert.equal(drawer.hidden, false, 'panel stays open after applying');
  assert.equal(els['companion-fee-applied-pill'].hidden, false);

  els['companion-fee-clear-btn'].dispatch('click');
  assert.equal(els['companion-fee-orig-input'].value, '$');
  assert.equal(els['note-managedfees'].value, '');
  assert.equal(els['companion-fee-adjusted-val'].textContent, '$0.00');

  // Leaving the PIF note hides the tab and closes an auto-opened panel
  els['shift-scratchpad-close-btn'].dispatch('click');
  assert.equal(drawer.hidden, true);
  context.returnToNotesBrowse();
  assert.equal(els['shift-pad-tab-fee'].hidden, true);
  assert.notEqual(pad.getActiveTab(), 'fee');

  // Chat Desk contexts are keyed per slot and store/restore origInterest in memory via Call Companion
  context.selectEpicNote('note-pay-in-full');
  vm.runInContext("currentDesk = 'chat'; currentSection = 'payoff'; activeChatSlotIndex = 0;", context);
  els['pay-amount'].value = '$1,000.00';
  els['pay-epicamount'].value = '$1,050.00';
  const slot1 = pad.getActiveFeeContext();
  assert.equal(slot1.contextKey, 'chat:0:pay-off');
  assert.equal(slot1.snapshot.diffCents, 5000);
  els['companion-fee-orig-input'].value = '$125.00';
  els['companion-fee-orig-input'].dispatch('input');
  assert.equal(context.module.exports.payFeeCalc.getState().origInterest, '$125.00');
  context.module.exports.payFeeCalc.setOriginalInterest('$200.00');
  assert.equal(els['companion-fee-orig-input'].value, '$200.00');
  context.module.exports.switchChatSlot(1);
  const slot2 = pad.getActiveFeeContext();
  assert.equal(slot2.contextKey, 'chat:1:pay-off');
  assert.equal(slot2.snapshot.needsFeeManagement, false);
  assert.equal(context.module.exports.payFeeCalc.getState().origInterest, '$');
  assert.equal(els['companion-fee-orig-input'].value, '$');
  assert.equal(els['companion-fee-diff-val'].textContent, '$0.00', 'slot 2 does not inherit slot 1 values');
  context.module.exports.switchChatSlot(0);
  assert.equal(context.module.exports.payFeeCalc.getState().origInterest, '$200.00');
  assert.equal(els['companion-fee-orig-input'].value, '$200.00');
  vm.runInContext("currentDesk = 'phone'; currentSection = 'notes'; activeChatSlotIndex = 0;", context);

  // clearAll wipes everything and never touches storage
  context.selectEpicNote('note-pay-in-full');
  els['note-pifamount'].value = '$2,500.00';
  els['note-epicamount'].value = '$2,600.00';
  els['companion-fee-orig-input'].value = '$260.00';
  els['companion-fee-orig-input'].dispatch('input');
  pad.clearAll();
  assert.equal(els['shift-pad-tab-fee'].hidden, true);
  assert.equal(els['companion-fee-orig-input'].value, '$');
  assert.equal(drawer.hidden, true);
  assert.equal(pad.getActiveFeeContext().snapshot.origInterestRaw, '$');
  assert.equal(JSON.stringify(stored).includes('260.00'), false, 'fee values must never reach storage');
  assert.equal(JSON.stringify(stored).includes('2,600'), false);
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const feeBlock = appSrc.slice(appSrc.indexOf('const FEE_AUTO_OPEN_DEBOUNCE_MS'), appSrc.indexOf('function setDrawerTab('));
  assert.equal(/localStorage|sessionStorage|document\.cookie|apiRequest|fetch\(/.test(feeBlock), false, 'fee coordinator must stay memory-only');
});
