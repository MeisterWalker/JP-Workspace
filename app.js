/**
 * JP Workspace — Raycast-Inspired Workstation Controller
 * Workspaces: Phone Desk & Chat Desk
 * Pure Vanilla JavaScript & Zero Dependencies
 */

// --- 1. THEME CONTROLLER & PERSISTENCE ---
(() => {
  const key = 'jp-workspace.theme.v1';
  const root = document.documentElement;
  const button = document.getElementById('theme-toggle');
  const label = document.getElementById('theme-label');
  let preference = '';
  try {
    const urlTheme = new URLSearchParams(window.location?.search || '').get('theme');
    if (urlTheme === 'light' || urlTheme === 'dark') {
      preference = urlTheme;
    } else {
      const saved = localStorage.getItem(key);
      if (saved === 'dark' || saved === 'light') preference = saved;
    }
  } catch { }
  const media = globalThis.window?.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function apply(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const dark = theme === 'dark';
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    }
    if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
  }
  apply(preference || (media?.matches ? 'dark' : 'light'));
  if (button) {
    button.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply(preference);
      try { localStorage.setItem(key, preference); } catch { }
    });
  }
  if (media?.addEventListener) {
    media.addEventListener('change', event => {
      if (!preference) apply(event.matches ? 'dark' : 'light');
    });
  }
})();

// --- 2. FIVE9 CHAT TRANSCRIPT PARSER & FORMATTER ---
function parseTranscript(raw) {
  const entries = [], names = [];
  let current = null, ignored = 0, hasCampaignHeader = false, subject = '', leadingCount = 0;
  const lines = raw.replace(/\r\n?/g, '\n').split('\n').map(s => s.trim()).filter(Boolean);
  const timePattern = /^\d{1,2}:\d{2}(?::\d{2})?\s*[ap]m$/i;
  const headerName = s => s.trim().replace(/^\*\*(.*?)\*\*$/, '$1').replace(/^__(.*?)__$/, '$1').trim();
  const isSystem = name => /^(system message|system|.*\bcampaign)$/i.test(name);
  const isName = name => isSystem(name) || names.includes(name) || /^[\p{Lu}\p{Lt}][\p{L}'’.-]*(?:\s+[\p{Lu}\p{Lt}][\p{L}'’.-]*){0,5}$/u.test(name);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && /\bcampaign(?:\s*\d{1,2}:\d{2}\s*[ap]m)?$/i.test(headerName(lines[1] || ''))) {
      subject = line;
      continue;
    }
    const combined = line.match(/^(.+?)\s*(\d{1,2}:\d{2}(?::\d{2})?\s*[ap]m)\s*$/i);
    let name = '', time = '';
    if (combined && isName(headerName(combined[1]))) {
      name = headerName(combined[1]);
      time = combined[2];
    } else if (timePattern.test(lines[i + 1] || '') && isName(headerName(line))) {
      name = headerName(line);
      time = lines[++i];
    }
    if (name) {
      const system = isSystem(name);
      if (/\bcampaign$/i.test(name) && !names.length) hasCampaignHeader = true;
      current = { name, time, system };
      if (!system && !names.includes(name)) names.push(name);
      continue;
    }
    const notice = line.match(/^(.*?)The customer may have been disconnected(.*)$/i);
    if (notice) {
      const name = notice[1].trim();
      if (names.includes(name)) current = { name, time: '', system: false };
      entries.push({ name: 'System', time: '', system: true, text: 'The customer may have been disconnected' + notice[2] });
      continue;
    }
    if (/^Chat terminated by (?:the )?(?:agent|customer)\.?$/i.test(line)) {
      entries.push({ name: 'System', time: current?.time || '', system: true, text: line });
      continue;
    }
    if (!current) {
      entries.push({ name: '', time: '', system: false, unattributed: true, text: line });
      leadingCount++;
      continue;
    }
    entries.push({ ...current, text: line });
  }
  return { entries, names, ignored, hasCampaignHeader, subject, leadingCount };
}

function detectTranscriptRoles(parsed) {
  const names = parsed.names, normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const lead = parsed.entries.filter(e => e.unattributed).map(e => e.text).join(' '), normalizedLead = normalize(lead);
  const selfMatch = normalizedLead.match(/\bmy name is (.+)/);
  const selves = selfMatch ? names.filter(n => selfMatch[1] === normalize(n) || selfMatch[1].startsWith(normalize(n) + ' ')) : [];
  const addressed = lead.match(/^(?:hi|hello|hey)\s+([^,.!\n]+)[,.!]/i);
  const recipients = addressed ? names.filter(n => normalize(n) === normalize(addressed[1]) || normalize(n).split(' ')[0] === normalize(addressed[1])) : [];
  if (names.length === 2 && selves.length === 1 && recipients.length === 1 && selves[0] !== recipients[0]) {
    return { customer: selves[0], agent: recipients[0], openingSpeaker: selves[0], reason: 'opening greeting' };
  }
  const greetingAgents = [...new Set(parsed.entries.filter(e => !e.system && !e.unattributed && /\bthank you for contacting\b|\bbefore i can access your account\b/i.test(e.text)).map(e => e.name))];
  if (names.length === 2 && greetingAgents.length === 1) {
    const agent = greetingAgents[0];
    return { agent, customer: names.find(n => n !== agent), openingSpeaker: selves.length === 1 ? selves[0] : '', reason: 'agent introduction' };
  }
  if (parsed.hasCampaignHeader && names.length === 2) {
    return { customer: names[0], agent: names[1], openingSpeaker: '', reason: 'full chat header' };
  }
  return { customer: '', agent: '', openingSpeaker: selves.length === 1 ? selves[0] : '', reason: '' };
}

function formatTranscript(parsed, options) {
  const opening = parsed.hasCampaignHeader ? parsed.entries.find(e => !e.system) : null;
  const concern = opening?.name === options.customer && (!parsed.subject || opening.text.toLowerCase() === parsed.subject.toLowerCase()) ? opening : null;
  const lines = parsed.entries.filter(e => !e.system || (options.system && /^Chat terminated by (?:the )?(?:agent|customer)\.?$/i.test(e.text))).map(e => {
    const speaker = e.unattributed ? (options.openingSpeaker || '') : e.name;
    const role = e.system ? 'System' : e === concern ? 'Customer Concern' : speaker && speaker === options.customer ? 'Customer' : speaker && speaker === options.agent ? (options.label || 'Advice') : speaker || 'Unassigned';
    return `${options.timestamps && e.time ? '[' + e.time + '] ' : ''}${role}: ${e.text}`;
  });
  if (parsed.hasCampaignHeader && parsed.subject && !concern) lines.unshift('Customer Concern: ' + parsed.subject);
  return lines.join('\n');
}

// --- 3. BRAND CONFIGURATION & PAYOFF CALCULATIONS ---
const defaultBrandPhones = {
  'Minto Money': '(844) 456-4686',
  'Birch Lending': '(833) 742-4724',
  'Three Sticks Lending': '(844) 328-1024',
  'Willow Lake Lending': '(855) 857-5253',
  'Deer Creek Lending': '(877) 522-3337',
  'Desert Ridge Lending': '(877) 380-3778',
  'Rise Up Lending': '(855) 609-7473',
  'River Valley': '(833) 987-4837',
};
const payoffBrands = Object.keys(defaultBrandPhones);

function localDateValue(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function responseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const [year, month, day] = value.split('-').map(Number), d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return '';
  return `${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}/${String(year).slice(-2)}`;
}
function responseAmount(value) {
  const text = String(value).trim().replace(/^\$\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text)) return '';
  const amount = Number(text.replaceAll(',', ''));
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))) return '';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function responsePhone(value) {
  const digits = String(value).replace(/\D/g, '');
  return /^(?:1)?\d{10}$/.test(digits);
}
function makeQuote({ amount, date, today = localDateValue() }) {
  const money = responseAmount(amount), formattedDate = responseDate(date);
  if (!money || !formattedDate) return '';
  const sameDay = date === today;
  return `Your payoff amount as of ${formattedDate} is ${money}. The payoff amount quoted is only good for ${sameDay ? 'today' : formattedDate} since the interest accumulates daily. Would you like to have your payoff scheduled ${sameDay ? 'today' : 'for ' + formattedDate}?`;
}
function makePayoff({ brand, name, amount, paymentDate, authorizationDate, lastFour, phone, today = localDateValue() }) {
  const money = responseAmount(amount), payment = responseDate(paymentDate), authorization = responseDate(authorizationDate), customer = String(name).trim().replace(/\s+/g, ' ');
  if (!payoffBrands.includes(brand) || !customer || !money || !payment || !authorization || !/^\d{4}$/.test(lastFour) || !responsePhone(phone)) return null;
  const question = 'Alright, will you be using your checking account information on file to make the payment?';
  const consent = `${authorizationDate === today ? 'Today I am' : 'I am'} scheduling your request to pay this loan in full. You, ${customer}, have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your bank account on file ending in ${lastFour}. You are authorizing this transaction on ${authorization}. Please say (Yes) if you agree to this payment.`;
  const followup = `Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification. If you have any additional questions, please contact our Customer Care Team at ${String(phone).trim()}.`;
  return { question, consent, followup, full: [question, consent, followup].join('\n\n') };
}

// --- 4. DECISIONLOGIC PAYROLL DEPOSIT PARSER & MATCHER ---
function payrollDate(value) {
  let year, month, day, m = value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4}|\d{2})$/);
  if (m) {
    month = Number(m[1]); day = Number(m[2]); year = Number(m[3]);
    if (m[3].length === 2) year += 2000;
  } else {
    m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    year = Number(m[1]); month = Number(m[2]); day = Number(m[3]);
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return { time: date.getTime(), text: `${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}/${year}` };
}
function payrollMoney(value) {
  let text = value.trim(), negative = false;
  if (text.startsWith('(') !== text.endsWith(')')) return null;
  if (text.startsWith('(')) { negative = true; text = text.slice(1, -1).trim(); }
  text = text.replace(/\$/g, '').replace(/\s/g, '');
  if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}$/.test(text)) return null;
  const sign = text.startsWith('-') || negative ? -1 : 1;
  const [whole, fraction] = text.replace(/^[+-]/, '').replaceAll(',', '').split('.');
  const cents = Number(whole) * 100 + Number(fraction);
  return Number.isSafeInteger(cents) ? cents * sign : null;
}
function parsePayrollStatement(raw) {
  const clean = s => s.replace(/\u00a0/g, ' ').replace(/\\([*_.])/g, '$1').trim();
  const lines = raw.replace(/\r\n?/g, '\n').split('\n').map(clean).filter(s => s && !/^```/.test(s));
  const blocks = []; let current = null; const heading = [];
  for (const line of lines) {
    const m = line.match(/^\s*\|?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-](?:\d{4}|\d{2}))(?=\s|\||$)(.*)$/);
    if (m) {
      current = { date: m[1], lines: [], index: blocks.length };
      blocks.push(current);
      if (m[2].trim()) current.lines.push(m[2].trim());
    } else if (current) current.lines.push(line);
    else heading.push(line);
  }
  const amountOnly = /\bamount\b/i.test(heading.join(' ')) && !/running\s*(?:total|balance)|\bbalance\b/i.test(heading.join(' '));
  const moneyToken = '(?:\\(\\s*)?[+-]?\\s*\\$?\\s*(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2}\\s*\\)?';
  const tail = new RegExp('^(.*?)(' + moneyToken + ')\\s+(' + moneyToken + ')\\s*$');
  const records = [], unreadable = []; let withdrawals = 0;
  for (const block of blocks) {
    const cells = block.lines.flatMap(s => s.split(/[\t|]/)).map(s => s.trim()).filter(Boolean);
    let at = cells.findIndex(s => payrollMoney(s) !== null), amount = null, description = '';
    if (at >= 0) {
      const money = cells.slice(at).filter(s => payrollMoney(s) !== null);
      if (money.length >= 2 || amountOnly) {
        amount = payrollMoney(cells[at]);
        description = cells.slice(0, at).join(' ');
      }
    }
    if (amount === null) {
      const inline = block.lines.join(' ').replace(/\|/g, ' ').match(tail);
      if (inline) { amount = payrollMoney(inline[2]); description = inline[1].trim(); }
    }
    description = description.replace(/^(?:py|dp|oi|cc|ka|ld|lc|kc)(?:\s*,\s*(?:py|dp|oi|cc|ka|ld|lc|kc))*\s+/i, '').replace(/\*\*/g, '').trim();
    const date = payrollDate(block.date);
    if (!date || amount === null || !description) {
      unreadable.push({
        date: block.date,
        text: block.lines.join(' '),
        reason: !date ? 'Invalid or incomplete transaction date' : amount === null ? 'Amount and running total could not be separated' : 'Transaction description is missing'
      });
      continue;
    }
    if (amount <= 0) { withdrawals++; continue; }
    records.push({ date: date.text, time: date.time, cents: amount, description, index: block.index });
  }
  return { records, unreadable, withdrawals, totalRows: blocks.length };
}
function findPayrollDeposits(parsed, keyword) {
  const normalized = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const term = normalized(keyword);
  if (!term) return { rows: [], matched: 0, unreadableMatches: 0, skippedRows: [], couldAffectRecent: false };
  const all = parsed.records.filter(r => normalized(r.description).includes(term)).sort((a, b) => b.time - a.time || a.index - b.index);
  const rows = all.slice(0, 4), skippedRows = parsed.unreadable.filter(r => normalized(r.text).includes(term));
  const couldAffectRecent = skippedRows.some(row => {
    const date = payrollDate(row.date);
    return rows.length < 4 || !date || date.time >= rows[rows.length - 1].time;
  });
  return { rows, matched: all.length, unreadableMatches: skippedRows.length, skippedRows, couldAffectRecent };
}
function formatPayrollDeposits(rows) {
  return rows.map(r => `${r.date} - ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(r.cents / 100)}`).join('\n');
}
function payrollAverage(rows) {
  if (!rows.length) return null;
  const sum = rows.reduce((total, row) => total + BigInt(row.cents), 0n), count = BigInt(rows.length);
  return Number((sum + count / 2n) / count);
}
function formatPayrollSummary(rows, includeAverage = true) {
  const deposits = formatPayrollDeposits(rows), average = payrollAverage(rows);
  if (!deposits || average === null || !includeAverage) return deposits;
  return deposits + '\n\nAverage per paycheck: ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(average / 100);
}

// --- 5. WORKSPACE DOM BINDINGS & CONTROLLERS ---
const $ = id => document.getElementById(id);
let parsed = { entries: [], names: [], ignored: 0 }, timer, manualRoles = false, manualOpening = false, detectedRoles = {};
const demo = `DCL Chat Campaign8:16 am
System Message8:16 am
Your expected wait time to be serviced by an agent is 4 minutes
Sample Customer8:22 am
Billing question
Sample Agent8:23 am
Hi, thank you for contacting us. How may I help you today?
Sample Customer8:25 am
Can I change my payment date?
I have a question about next week.
Sample Agent8:25 am
I can review the available options on your account.
Sample Customer8:26 am
Thank you.
Sample AgentThe customer may have been disconnected so your messages will not be received by the customer.
Bye
Sample Agent8:28 am
Chat terminated by the agent`;

function message(text) {
  const el = $('warning');
  if (el) {
    el.hidden = !text;
    el.textContent = text;
  }
}

function update(source = false) {
  if (source && $('raw')) {
    parsed = parseTranscript($('raw').value);
    detectedRoles = detectTranscriptRoles(parsed);
    const oldCustomer = $('customer').value, oldAgent = $('agent').value, oldOpening = $('opening-speaker').value;
    if (!parsed.names.includes(oldCustomer) || !parsed.names.includes(oldAgent)) manualRoles = false;
    for (const key of ['customer', 'agent', 'opening-speaker']) {
      const old = key === 'customer' ? oldCustomer : key === 'agent' ? oldAgent : oldOpening;
      $(key).replaceChildren();
      $(key).add(new Option(parsed.names.length ? 'Choose speaker' : 'Detected after paste', ''));
      parsed.names.forEach(name => $(key).add(new Option(name, name)));
      $(key).value = key === 'opening-speaker' ? (manualOpening && parsed.names.includes(old) ? old : detectedRoles.openingSpeaker || '') : (manualRoles ? old : detectedRoles[key] || '');
    }
    if ($('opening-field')) $('opening-field').hidden = !parsed.leadingCount;
    if ($('speaker-checks')) $('speaker-checks').hidden = !parsed.names.length && !parsed.leadingCount;
  }
  const conflict = !!$('customer')?.value && $('customer').value === $('agent')?.value;
  const missingRoles = parsed.names.length > 1 ? (!$('customer')?.value || !$('agent')?.value) : (!$('customer')?.value && !$('agent')?.value);
  const missingOpening = parsed.leadingCount && !$('opening-speaker')?.value;
  const output = formatTranscript(parsed, {
    customer: $('customer')?.value,
    agent: $('agent')?.value,
    openingSpeaker: $('opening-speaker')?.value,
    label: $('label')?.value,
    system: $('system')?.checked,
    timestamps: $('timestamps')?.checked
  });
  if ($('output')) {
    $('output').value = output;
    $('output').hidden = !output;
  }
  if ($('empty')) {
    $('empty').hidden = !!output;
    $('empty').style.display = output ? 'none' : 'flex';
  }
  if ($('hint')) $('hint').hidden = !!$('raw')?.value;
  if ($('rawcount')) $('rawcount').textContent = ($('raw')?.value.length || 0).toLocaleString() + ' characters';
  if ($('outcount')) $('outcount').textContent = (output ? output.split('\n').length : 0) + ' lines / ' + output.length.toLocaleString() + ' characters';
  if ($('copy')) $('copy').disabled = !output || conflict || missingRoles || !!missingOpening;
  if ($('clear')) $('clear').disabled = !$('raw')?.value;
  if ($('ready')) {
    $('ready').textContent = !output ? 'Awaiting Input' : conflict || missingRoles || missingOpening ? 'Confirm Speakers' : 'Ready to Copy';
    $('ready').classList.toggle('ready', !!output && !conflict && !missingRoles && !missingOpening);
  }
  if ($('copylabel')) $('copylabel').textContent = 'Copy Transcript';
  if ($('role-status')) {
    $('role-status').textContent = !parsed.names.length ? '' : manualRoles ? 'Using your speaker selections.' : detectedRoles.reason ? 'Speakers detected from the ' + detectedRoles.reason + '. Check selections before copying.' : 'Select the customer or agent.';
  }
  message(conflict ? 'Choose a different person for each role.' : $('raw')?.value && !parsed.names.length ? 'Opening text is preserved, but no speaker headers were found.' : $('raw')?.value && missingRoles ? 'The roles are unclear in this partial chat. Select customer or agent.' : missingOpening ? 'Opening messages have no speaker header. Choose who sent them.' : '');
}

if ($('raw')) $('raw').addEventListener('input', () => update(true));
for (const key of ['label', 'timestamps', 'system']) {
  if ($(key)) $(key).addEventListener('change', () => update());
}
for (const key of ['customer', 'agent']) {
  if ($(key)) $(key).addEventListener('change', () => {
    manualRoles = true;
    const other = key === 'customer' ? 'agent' : 'customer';
    if (parsed.names.length === 2) $(other).value = parsed.names.find(n => n !== $(key).value) || '';
    else if ($(key).value === $(other).value) $(other).value = '';
    update();
  });
}
if ($('opening-speaker')) $('opening-speaker').addEventListener('change', () => { manualOpening = true; update(); });
if ($('example')) $('example').onclick = () => { manualRoles = false; manualOpening = false; if ($('raw')) $('raw').value = demo; update(true); };
if ($('clear')) $('clear').onclick = () => { manualRoles = false; manualOpening = false; if ($('raw')) $('raw').value = ''; update(true); if ($('raw')) $('raw').focus(); };
if ($('paste')) $('paste').onclick = async () => {
  try {
    manualRoles = false;
    manualOpening = false;
    $('raw').value = await navigator.clipboard.readText();
    update(true);
  } catch {
    message('Click the original conversation box and paste using Ctrl+V.');
    $('raw').focus();
  }
};
if ($('copy')) $('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('output').value);
  } catch {
    $('output').focus();
    $('output').select();
    if (!document.execCommand('copy')) {
      message('The output is selected. Press Ctrl+C to copy.');
      return;
    }
  }
  globalThis.JPUsage?.trackCopy('chat-formatter', $('output').value);
  $('copylabel').textContent = 'Copied to clipboard!';
  clearTimeout(timer);
  timer = setTimeout(() => { if ($('copylabel')) $('copylabel').textContent = 'Copy Transcript'; }, 2200);
};

// --- 6. PAYOFF & PIF QUOTE VIEW CONTROLLER ---
const phoneStoreKey = 'jp-workspace.brand-phones.v2';
const brandPhones = { ...defaultBrandPhones };
let phoneStorageAvailable = true, generatedPayoff = null;
try {
  const stored = JSON.parse(localStorage.getItem(phoneStoreKey) || '{}');
  for (const brand of payoffBrands) {
    if (typeof stored?.[brand] === 'string' && responsePhone(stored[brand])) brandPhones[brand] = stored[brand];
  }
} catch {
  phoneStorageAvailable = false;
}

if ($('pay-brand')) {
  payoffBrands.forEach(brand => $('pay-brand').add(new Option(brand, brand)));
}
for (const id of ['quote-date', 'pay-date', 'pay-authdate']) {
  if ($(id)) $(id).value = localDateValue();
}
if ($('pay-phone') && $('pay-brand')) {
  $('pay-phone').value = brandPhones[$('pay-brand').value] || '';
}

function phoneNote() {
  const known = !!brandPhones[$('pay-brand')?.value];
  if ($('phone-note')) {
    $('phone-note').textContent = !phoneStorageAvailable ? 'Changes used for this session; storage unavailable.' : known ? 'Customer service number prefilled for this brand.' : 'Enter valid number for this brand.';
  }
}

function updateResponses() {
  const amount = $('quote-amount')?.value, date = $('quote-date')?.value;
  const quote = makeQuote({ amount, date });
  if ($('quote-output')) $('quote-output').value = quote;
  if ($('copy-quote')) {
    $('copy-quote').disabled = !quote;
    $('copy-quote').textContent = 'Copy Quote';
  }
  if ($('quote-status')) {
    $('quote-status').textContent = quote ? 'Quote ready to copy.' : amount && !responseAmount(amount) ? 'Enter a positive amount with up to 2 decimal places.' : 'Enter the amount and select a valid quote date.';
  }
  const hasQuote = !!responseAmount(amount);
  if ($('use-quote')) $('use-quote').disabled = !hasQuote;
  if ($('quote-to-notes')) $('quote-to-notes').disabled = !hasQuote;
  if ($('note-use-quote')) $('note-use-quote').disabled = !hasQuote;

  generatedPayoff = makePayoff({
    brand: $('pay-brand')?.value,
    name: $('pay-name')?.value,
    amount: $('pay-amount')?.value,
    paymentDate: $('pay-date')?.value,
    authorizationDate: $('pay-authdate')?.value,
    lastFour: $('pay-lastfour')?.value,
    phone: $('pay-phone')?.value
  });

  if ($('pay-output')) $('pay-output').value = generatedPayoff?.full || '';
  if ($('consent-prompt-text')) $('consent-prompt-text').textContent = generatedPayoff?.consent || 'Complete details on the left to generate the authorization consent script.';
  if ($('followup-prompt-text')) $('followup-prompt-text').textContent = generatedPayoff?.followup || 'Please note that processing may take up to 3 business days...';

  for (const [id, text] of [
    ['copy-payoff', 'Copy Full Script'],
    ['copy-question', 'Copy Question'],
    ['copy-consent', 'Copy Consent'],
    ['copy-followup', 'Copy Follow-up']
  ]) {
    if ($(id)) {
      $(id).disabled = !generatedPayoff;
      $(id).textContent = text;
    }
  }

  const missing = [];
  if (!$('pay-name')?.value.trim()) missing.push('customer name');
  if (!responseAmount($('pay-amount')?.value)) missing.push('valid amount');
  if (!/^\d{4}$/.test($('pay-lastfour')?.value)) missing.push('4 bank digits');
  if (!responseDate($('pay-date')?.value)) missing.push('payment date');
  if (!responseDate($('pay-authdate')?.value)) missing.push('auth date');
  if (!responsePhone($('pay-phone')?.value)) missing.push('10-digit phone');

  if ($('pay-status')) {
    $('pay-status').textContent = generatedPayoff ? 'Script ready. Check details before reciting/sending.' : 'Missing: ' + missing.join(', ') + '.';
  }
}

function responseMode(pay) {
  if ($('quote-view')) $('quote-view').hidden = pay;
  if ($('pay-view')) $('pay-view').hidden = !pay;
  if ($('quote-tab')) {
    $('quote-tab').classList.toggle('active', !pay);
    $('quote-tab').setAttribute('aria-pressed', String(!pay));
  }
  if ($('pay-tab')) {
    $('pay-tab').classList.toggle('active', pay);
    $('pay-tab').setAttribute('aria-pressed', String(pay));
  }
  globalThis.JPUsage?.setTool(pay ? 'pay-off' : 'pif-quote');
}

if ($('quote-tab')) $('quote-tab').onclick = () => responseMode(false);
if ($('pay-tab')) $('pay-tab').onclick = () => responseMode(true);

for (const id of ['quote-amount', 'quote-date', 'pay-name', 'pay-amount', 'pay-date', 'pay-authdate', 'pay-lastfour']) {
  if ($(id)) $(id).addEventListener('input', updateResponses);
}
if ($('pay-brand')) $('pay-brand').addEventListener('change', () => {
  if ($('pay-phone')) $('pay-phone').value = brandPhones[$('pay-brand').value] || '';
  phoneNote();
  updateResponses();
});
if ($('pay-phone')) $('pay-phone').addEventListener('input', () => {
  const phone = $('pay-phone').value.trim();
  if (responsePhone(phone)) {
    brandPhones[$('pay-brand').value] = phone;
    try { localStorage.setItem(phoneStoreKey, JSON.stringify(brandPhones)); } catch { phoneStorageAvailable = false; }
    renderBrandCards();
  }
  phoneNote();
  updateResponses();
});
if ($('use-quote')) $('use-quote').onclick = () => {
  if (responseAmount($('quote-amount')?.value)) {
    $('pay-amount').value = $('quote-amount').value;
    updateResponses();
  }
};
if ($('quote-to-notes')) $('quote-to-notes').onclick = () => {
  const amt = $('quote-amount')?.value;
  if (responseAmount(amt)) {
    if ($('note-pifamount')) $('note-pifamount').value = amt;
    updateNotes();
    routeTo('phone', 'notes');
    $('note-epicamount')?.focus();
  }
};
if ($('response-clear')) $('response-clear').onclick = () => {
  for (const id of ['quote-amount', 'pay-name', 'pay-amount', 'pay-lastfour']) {
    if ($(id)) $(id).value = '';
  }
  for (const id of ['quote-date', 'pay-date', 'pay-authdate']) {
    if ($(id)) $(id).value = localDateValue();
  }
  updateResponses();
};

async function copyResponse(id, section) {
  const output = id === 'copy-quote' ? $('quote-output') : $('pay-output');
  const text = id === 'copy-quote' ? output.value : generatedPayoff?.[section];
  if (!text) return;
  const usageText = id === 'copy-quote' ? text : generatedPayoff.full;
  const label = $(id).textContent;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const prior = output.value;
    output.value = text;
    output.focus();
    output.select();
    if (!document.execCommand('copy')) {
      alert('Selected. Press Ctrl+C to copy.');
      return;
    }
    output.value = prior;
  }
  globalThis.JPUsage?.trackCopy(id === 'copy-quote' ? 'pif-quote' : 'pay-off', usageText);
  $(id).textContent = 'Copied!';
  setTimeout(() => { if ($(id)) $(id).textContent = label; }, 1800);
}
for (const [id, section] of [
  ['copy-quote', 'full'],
  ['copy-payoff', 'full'],
  ['copy-question', 'question'],
  ['copy-consent', 'consent'],
  ['copy-followup', 'followup']
]) {
  if ($(id)) $(id).onclick = () => copyResponse(id, section);
}
phoneNote();
updateResponses();

// --- 6B. PHONE DESK NOTES & EPICLOAN NOTATION GENERATOR ---
function formatNoteDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const yyyy = today.getFullYear();
    return `${mm}/${dd}/${yyyy}`;
  }
  const [yyyy, mm, dd] = dateStr.split('-');
  return `${mm.padStart(2, '0')}/${dd.padStart(2, '0')}/${yyyy}`;
}

function parseCents(value) {
  if (value === null || value === undefined) return 0;
  const clean = String(value).trim().replace(/^\$\s*/, '').replaceAll(',', '');
  if (!clean || !/^[+-]?(?:\d+|\d+\.\d{1,2}|\.\d{1,2})$/.test(clean)) return 0;
  const num = Number(clean);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function formatCurrency(cents) {
  const absDollars = Math.abs(cents) / 100;
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(absDollars);
  return cents < 0 ? `-${formatted}` : formatted;
}

function generatePifNote({
  requestDate,
  processDate,
  pifAmount,
  paymentMethod = 'ACH',
  disclosureRead = 'Y',
  managedFees = '',
  pendingNotify = 'NA',
  authEmailSent = 'Y'
}) {
  const reqFormatted = formatNoteDate(requestDate);
  const procFormatted = formatNoteDate(processDate);
  const pifCents = parseCents(pifAmount);
  const pifFormatted = formatCurrency(pifCents);
  const feesText = String(managedFees || '').trim();

  return [
    'PAY IN FULL',
    `Customer requested to Pay in Full on ${reqFormatted}`,
    `PIF Processing Date: ${procFormatted}`,
    `PIF Amount: ${pifFormatted}`,
    `Payment Method: ${paymentMethod}`,
    `PAYMENT DISCLOSURE READ: ${disclosureRead}`,
    `Managed Fee(s) (if applicable): ${feesText}`,
    `Notified Customer of Pending Payment (if applicable): ${pendingNotify}`,
    `PAYMENT AUTHORIZATION EMAIL SENT: ${authEmailSent}`
  ].join('\n');
}

// Extensible template registry
const noteTemplates = {
  pif: {
    id: 'pif',
    name: 'PAY IN FULL',
    generate: generatePifNote
  }
};
let activeNoteTemplate = 'pif';
let adjustmentConfirmed = false;
let currentAdjustmentNotation = '';

// Set default dates on load
for (const id of ['note-reqdate', 'note-procdate']) {
  if ($(id)) $(id).value = localDateValue();
}

/**
 * PIF Interest Fee Adjustment Calculation
 * Step 1: Processing Difference = EpicLoan Processing Amount - Today's PIF Quote
 * Step 2: Adjusted Interest Fee = Original EpicLoan Interest Fee - Processing Difference
 * Notation format: $104.91 - $96.17= Y $8.74
 */
function calculateInterestAdjustment(pifInput, epicInput, origInterestInput) {
  const pifCents = parseCents(pifInput);
  const epicCents = parseCents(epicInput);
  const diffCents = epicCents - pifCents;
  const rawInterest = (origInterestInput || '').trim();

  if (!rawInterest) {
    return {
      hasInput: false,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: 'Enter original EpicLoan interest fee to calculate adjustment.',
      statusClass: ''
    };
  }

  const origCents = parseCents(rawInterest);
  if (isNaN(origCents) || origCents < 0) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: 'Please enter a valid positive dollar amount for original interest fee.',
      statusClass: 'status-error'
    };
  }

  if (!pifInput || !epicInput) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: 'Enter both Today\'s PIF Quote and EpicLoan Processing Amount.',
      statusClass: 'status-error'
    };
  }

  if (diffCents <= 0) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: diffCents === 0
        ? 'Processing difference is $0.00. No interest adjustment needed.'
        : `EpicLoan amount is lower than PIF quote (${formatCurrency(diffCents)}). Interest adjustment applies only to positive differences.`,
      statusClass: 'status-error'
    };
  }

  if (diffCents > origCents) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: `Difference (${formatCurrency(diffCents)}) exceeds original interest fee (${formatCurrency(origCents)}). Adjusted interest cannot be negative.`,
      statusClass: 'status-error'
    };
  }

  const adjCents = origCents - diffCents;
  // Exact format requested: $104.91 - $96.17= Y $8.74
  const notation = `${formatCurrency(origCents)} - ${formatCurrency(adjCents)}= Y ${formatCurrency(diffCents)}`;

  return {
    hasInput: true,
    valid: true,
    diffCents,
    adjCents,
    origCents,
    notation,
    message: `Ready: Adjusted fee is ${formatCurrency(adjCents)}. Click "Confirm & Apply to Note" or copy notation below.`,
    statusClass: 'status-success'
  };
}

function updateNotes() {
  const reqDate = $('note-reqdate')?.value;
  const procDate = $('note-procdate')?.value;
  const pifAmount = $('note-pifamount')?.value;
  const epicAmount = $('note-epicamount')?.value;
  const payMethod = $('note-paymethod')?.value || 'ACH';
  const disclosure = $('note-disclosure')?.value || 'Y';
  const pendingNotify = $('note-pendingnotify')?.value || 'NA';
  const authEmail = $('note-authemail')?.value || 'Y';

  // Difference Calculator: EpicLoan processing amount - Today's PIF amount
  const pifCents = parseCents(pifAmount);
  const epicCents = parseCents(epicAmount);
  const diffCents = epicCents - pifCents;

  const diffBadge = $('diff-badge');
  const diffFormula = $('diff-calc-formula');
  const diffNote = $('diff-calc-note');

  if (diffBadge) {
    diffBadge.classList.remove('diff-positive', 'diff-negative');
    if (diffCents > 0) {
      diffBadge.textContent = '+' + formatCurrency(diffCents);
      diffBadge.classList.add('diff-positive');
    } else if (diffCents < 0) {
      diffBadge.textContent = formatCurrency(diffCents);
      diffBadge.classList.add('diff-negative');
    } else {
      diffBadge.textContent = '$0.00';
    }
  }

  if (diffFormula) {
    diffFormula.textContent = `EpicLoan (${formatCurrency(epicCents)}) − Today's PIF (${formatCurrency(pifCents)})`;
  }

  if (diffNote) {
    if (!epicAmount && !pifAmount) {
      diffNote.textContent = 'Amounts match';
    } else if (!epicAmount && pifAmount) {
      diffNote.textContent = 'Enter EpicLoan processing amount to compare';
    } else if (epicAmount && !pifAmount) {
      diffNote.textContent = 'Enter Today\'s PIF amount to compare';
    } else if (diffCents === 0) {
      diffNote.textContent = 'Amounts match';
    } else if (diffCents > 0) {
      diffNote.textContent = `EpicLoan is ${formatCurrency(diffCents)} higher than PIF quote`;
    } else {
      diffNote.textContent = `EpicLoan is ${formatCurrency(Math.abs(diffCents))} lower than PIF quote`;
    }
  }

  // Automatic Interest Fee Adjustment Calculator
  const origInterest = $('note-originterest')?.value;
  const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
  currentAdjustmentNotation = adjResult.valid ? adjResult.notation : '';

  // Update UI Elements in the Interest Adjustment Card
  const procDiffEl = $('adj-proc-diff');
  if (procDiffEl) {
    procDiffEl.textContent = formatCurrency(Math.max(0, adjResult.diffCents));
  }

  const adjInterestValEl = $('adj-interest-val');
  const adjInterestBadge = $('adj-interest-badge');
  if (adjInterestValEl) {
    if (adjResult.valid) {
      adjInterestValEl.textContent = formatCurrency(adjResult.adjCents);
      adjInterestValEl.classList.remove('status-insufficient');
    } else if (adjResult.hasInput && adjResult.diffCents > parseCents(origInterest)) {
      adjInterestValEl.textContent = 'Insufficient fee';
      adjInterestValEl.classList.add('status-insufficient');
    } else {
      adjInterestValEl.textContent = '$0.00';
      adjInterestValEl.classList.remove('status-insufficient');
    }
  }

  if (adjInterestBadge) {
    adjInterestBadge.textContent = adjResult.valid ? formatCurrency(adjResult.adjCents) : '$0.00';
  }

  const notationCodeEl = $('adj-notation-code');
  if (notationCodeEl) {
    notationCodeEl.textContent = adjResult.valid ? adjResult.notation : '—';
  }

  const notationStatusEl = $('adj-notation-status');
  if (notationStatusEl) {
    notationStatusEl.textContent = adjResult.message;
    notationStatusEl.className = 'adj-notation-status' + (adjResult.statusClass ? ' ' + adjResult.statusClass : '');
  }

  const applyBtn = $('adj-apply-btn');
  const applyLabel = $('adj-apply-label');
  const copyFeeBtn = $('copy-fee-notation');

  if (copyFeeBtn) {
    copyFeeBtn.disabled = !adjResult.valid;
  }

  if (applyBtn) {
    applyBtn.disabled = !adjResult.valid;
    if (adjustmentConfirmed && adjResult.valid) {
      applyBtn.classList.add('adj-applied');
      if (applyLabel) applyLabel.textContent = 'Confirmed (Applied)';
    } else {
      applyBtn.classList.remove('adj-applied');
      if (applyLabel) applyLabel.textContent = 'Confirm & Apply to Note';
      if (!adjResult.valid) {
        adjustmentConfirmed = false;
      }
    }
  }

  // Synchronize Managed Fee(s) field only when confirmed
  if (adjustmentConfirmed && adjResult.valid) {
    if ($('note-managedfees') && $('note-managedfees').value !== adjResult.notation) {
      $('note-managedfees').value = adjResult.notation;
    }
  } else if (!adjustmentConfirmed) {
    if ($('note-managedfees') && $('note-managedfees').dataset.autoPopulated === 'true') {
      $('note-managedfees').value = '';
      delete $('note-managedfees').dataset.autoPopulated;
    }
  }

  const managedFees = $('note-managedfees')?.value || '';

  // Generate notation string using active template
  const tmpl = noteTemplates[activeNoteTemplate] || noteTemplates.pif;
  const notation = tmpl.generate({
    requestDate: reqDate,
    processDate: procDate,
    pifAmount,
    paymentMethod: payMethod,
    disclosureRead: disclosure,
    managedFees,
    pendingNotify,
    authEmailSent: authEmail
  });

  if ($('note-output')) {
    $('note-output').value = notation;
  }

  if ($('note-line-count')) {
    const lines = notation ? notation.split('\n').length : 0;
    $('note-line-count').textContent = `${lines} lines`;
  }
}

// Event Listeners for Notes inputs
for (const id of [
  'note-reqdate', 'note-procdate',
  'note-pifamount', 'note-epicamount', 'note-originterest',
  'note-paymethod', 'note-disclosure',
  'note-managedfees', 'note-pendingnotify',
  'note-authemail'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateNotes);
    $(id).addEventListener('change', updateNotes);
  }
}

// Confirm & Apply Adjustment Button
if ($('adj-apply-btn')) {
  $('adj-apply-btn').onclick = () => {
    const origInterest = $('note-originterest')?.value;
    const pifAmount = $('note-pifamount')?.value;
    const epicAmount = $('note-epicamount')?.value;
    const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);

    if (!adjResult.valid) return;

    if (!adjustmentConfirmed) {
      adjustmentConfirmed = true;
      if ($('note-managedfees')) {
        $('note-managedfees').value = adjResult.notation;
        $('note-managedfees').dataset.autoPopulated = 'true';
      }
    } else {
      adjustmentConfirmed = false;
      if ($('note-managedfees')) {
        $('note-managedfees').value = '';
        delete $('note-managedfees').dataset.autoPopulated;
      }
    }
    updateNotes();
  };
}

// Clear Fee Adjustment Button
if ($('adj-clear-btn')) {
  $('adj-clear-btn').onclick = () => {
    if ($('note-originterest')) $('note-originterest').value = '';
    adjustmentConfirmed = false;
    if ($('note-managedfees') && $('note-managedfees').dataset.autoPopulated === 'true') {
      $('note-managedfees').value = '';
      delete $('note-managedfees').dataset.autoPopulated;
    }
    updateNotes();
    $('note-originterest')?.focus();
  };
}

// Copy Managed Fee Notation Button
let feeTimer;
if ($('copy-fee-notation')) {
  $('copy-fee-notation').onclick = async () => {
    if (!currentAdjustmentNotation) return;
    try {
      await navigator.clipboard.writeText(currentAdjustmentNotation);
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = currentAdjustmentNotation;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }
    const label = $('copy-fee-label');
    if (label) {
      label.textContent = 'Copied!';
      clearTimeout(feeTimer);
      feeTimer = setTimeout(() => {
        if ($('copy-fee-label')) $('copy-fee-label').textContent = 'Copy Fee Notation';
      }, 1800);
    }
  };
}

// Use PIF Quote in Notes Button
if ($('note-use-quote')) {
  $('note-use-quote').onclick = () => {
    const amt = $('quote-amount')?.value;
    if (responseAmount(amt)) {
      if ($('note-pifamount')) $('note-pifamount').value = amt;
      updateNotes();
      $('note-epicamount')?.focus();
    }
  };
}

// Load Sample PIF Button
if ($('note-example')) {
  $('note-example').onclick = () => {
    if ($('note-reqdate')) $('note-reqdate').value = localDateValue();
    if ($('note-procdate')) $('note-procdate').value = localDateValue();
    if ($('note-pifamount')) $('note-pifamount').value = '752.30';
    if ($('note-epicamount')) $('note-epicamount').value = '761.04';
    if ($('note-originterest')) $('note-originterest').value = '104.91';
    adjustmentConfirmed = true;
    if ($('note-managedfees')) {
      $('note-managedfees').value = '$104.91 - $96.17= Y $8.74';
      $('note-managedfees').dataset.autoPopulated = 'true';
    }
    if ($('note-paymethod')) $('note-paymethod').value = 'ACH';
    if ($('note-disclosure')) $('note-disclosure').value = 'Y';
    if ($('note-pendingnotify')) $('note-pendingnotify').value = 'NA';
    if ($('note-authemail')) $('note-authemail').value = 'Y';
    updateNotes();
    $('note-epicamount')?.focus();
  };
}

// Reset Form Button
if ($('note-reset')) {
  $('note-reset').onclick = () => {
    if ($('note-reqdate')) $('note-reqdate').value = localDateValue();
    if ($('note-procdate')) $('note-procdate').value = localDateValue();
    if ($('note-pifamount')) $('note-pifamount').value = '';
    if ($('note-epicamount')) $('note-epicamount').value = '';
    if ($('note-originterest')) $('note-originterest').value = '';
    adjustmentConfirmed = false;
    if ($('note-paymethod')) $('note-paymethod').value = 'ACH';
    if ($('note-disclosure')) $('note-disclosure').value = 'Y';
    if ($('note-managedfees')) {
      $('note-managedfees').value = '';
      delete $('note-managedfees').dataset.autoPopulated;
    }
    if ($('note-pendingnotify')) $('note-pendingnotify').value = 'NA';
    if ($('note-authemail')) $('note-authemail').value = 'Y';
    updateNotes();
    $('note-pifamount')?.focus();
  };
}

// Copy Notation Button (Safe: strictly local clipboard, no storage or analytics logging)
let noteTimer;
if ($('copy-note')) {
  $('copy-note').onclick = async () => {
    const text = $('note-output')?.value;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      $('note-output').focus();
      $('note-output').select();
      if (!document.execCommand('copy')) {
        alert('Selected. Press Ctrl+C to copy notation.');
        return;
      }
    }
    const label = $('copy-note-label');
    if (label) {
      label.textContent = 'Copied!';
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        if ($('copy-note-label')) $('copy-note-label').textContent = 'Copy Notation';
      }, 1800);
    }
  };
}
updateNotes();

// --- 7. BRAND DIRECTORY RENDERING & 1-CLICK COPY ---
function renderBrandCards() {
  const container = $('brand-cards-container');
  if (!container) return;
  container.replaceChildren();

  payoffBrands.forEach(brand => {
    const phone = brandPhones[brand] || defaultBrandPhones[brand];
    const card = document.createElement('div');
    card.className = 'brand-card';

    card.innerHTML = `
      <div class="brand-card-info">
        <h3>${brand}</h3>
        <div class="brand-card-phone">${phone}</div>
      </div>
      <button class="btn btn-sm btn-ghost copy-brand-btn" data-brand="${brand}" data-phone="${phone}" type="button" title="Copy ${brand} phone number">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 12px; height: 12px;"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
        <span>Copy</span>
      </button>
    `;
    container.appendChild(card);
  });

  container.querySelectorAll('.copy-brand-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const phone = btn.dataset.phone;
      const brand = btn.dataset.brand;
      try {
        await navigator.clipboard.writeText(phone);
      } catch {
        prompt('Copy phone number:', phone);
      }
      const span = btn.querySelector('span');
      if (span) {
        const orig = span.textContent;
        span.textContent = 'Copied!';
        setTimeout(() => { span.textContent = orig; }, 1800);
      }
      if ($('pay-brand')) {
        $('pay-brand').value = brand;
        $('pay-phone').value = phone;
        updateResponses();
      }
    });
  });
}
renderBrandCards();

// --- 8. PAYROLL DEPOSIT FINDER VIEW CONTROLLER ---
let payrollParsed = { records: [], unreadable: [], withdrawals: 0, totalRows: 0 };
const payrollExample = `Date\tType Code\tDescription\tAmount\tRunning Total
10/11/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,140.25\t$1,500.00
11/08/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,250.50\t$1,600.00
11/09/26\tka,ld\tSAMPLE LOGISTICS - REPAYMENT\t($100.00)\t$1,500.00
09/13/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,100.00\t$1,400.00
10/25/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,180.75\t$1,540.00
09/27/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,120.00\t$1,460.00
11/09/26\tlc,dp\tUNRELATED TRANSFER\t$200.00\t$1,700.00`;

function updatePayroll(reparse = false) {
  if (reparse && $('payroll-raw')) payrollParsed = parsePayrollStatement($('payroll-raw').value);
  const keyword = $('payroll-keyword')?.value.trim() || '', found = findPayrollDeposits(payrollParsed, keyword), rows = found.rows;
  const output = formatPayrollSummary(rows);
  if ($('payroll-output')) $('payroll-output').value = output;
  if ($('payroll-copy')) {
    $('payroll-copy').disabled = !output;
    $('payroll-copy').textContent = 'Copy Results';
  }
  if ($('payroll-clear')) $('payroll-clear').disabled = !$('payroll-raw')?.value && !keyword;
  if ($('payroll-source-count')) $('payroll-source-count').textContent = payrollParsed.totalRows + ' rows / ' + payrollParsed.records.length + ' positive deposits';
  if ($('payroll-match-count')) $('payroll-match-count').textContent = rows.length + ' shown / ' + found.matched + ' matching';
  if ($('payroll-status')) {
    $('payroll-status').textContent = !$('payroll-raw')?.value ? 'Paste transaction table to start.' : !keyword ? 'Enter payroll keyword.' : !payrollParsed.totalRows ? 'No transactions recognized.' : !found.matched ? 'No deposits match this keyword.' : 'Showing ' + rows.length + ' most recent deposits.';
  }
  if ($('payroll-warning')) {
    $('payroll-warning').hidden = !payrollParsed.unreadable.length;
    $('payroll-warning').textContent = payrollParsed.unreadable.length ? payrollParsed.unreadable.length + ' transaction row(s) could not be read.' : '';
  }
  if ($('payroll-skipped')) {
    $('payroll-skipped').hidden = !found.skippedRows.length;
    if ($('payroll-skipped-body')) {
      $('payroll-skipped-body').replaceChildren();
      for (const row of found.skippedRows) {
        const item = document.createElement('div'), title = document.createElement('strong'), text = document.createElement('p');
        title.textContent = row.date + ' / ' + row.reason;
        text.textContent = row.text;
        item.appendChild(title);
        item.appendChild(text);
        $('payroll-skipped-body').appendChild(item);
      }
    }
  }
  if ($('payroll-review')) {
    $('payroll-review').hidden = !rows.length;
    if ($('payroll-review-body')) {
      $('payroll-review-body').replaceChildren();
      for (const row of rows) {
        const tr = document.createElement('tr');
        for (const value of [row.date, new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(row.cents / 100), row.description]) {
          const td = document.createElement('td');
          td.textContent = value;
          tr.appendChild(td);
        }
        $('payroll-review-body').appendChild(tr);
      }
    }
  }
}

if ($('payroll-raw')) $('payroll-raw').addEventListener('input', () => updatePayroll(true));
if ($('payroll-keyword')) $('payroll-keyword').addEventListener('input', () => updatePayroll());
if ($('payroll-clear')) $('payroll-clear').onclick = () => {
  if ($('payroll-raw')) $('payroll-raw').value = '';
  if ($('payroll-keyword')) $('payroll-keyword').value = '';
  updatePayroll(true);
  $('payroll-raw')?.focus();
};
if ($('payroll-example')) $('payroll-example').onclick = () => {
  if ($('payroll-raw')) $('payroll-raw').value = payrollExample;
  if ($('payroll-keyword')) $('payroll-keyword').value = 'logistics';
  updatePayroll(true);
};
if ($('payroll-paste')) $('payroll-paste').onclick = async () => {
  try {
    $('payroll-raw').value = await navigator.clipboard.readText();
    updatePayroll(true);
  } catch {
    alert('Click statement box and paste with Ctrl+V.');
    $('payroll-raw')?.focus();
  }
};
if ($('payroll-copy')) $('payroll-copy').onclick = async () => {
  const value = $('payroll-output')?.value;
  if ($('payroll-copy').disabled || !value) return;
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    $('payroll-output').focus();
    $('payroll-output').select();
    if (!document.execCommand('copy')) {
      alert('Selected. Press Ctrl+C to copy.');
      return;
    }
  }
  globalThis.JPUsage?.trackCopy('payroll-deposits', value);
  $('payroll-copy').textContent = 'Copied!';
  setTimeout(() => { if ($('payroll-copy')) $('payroll-copy').textContent = 'Copy Results'; }, 1800);
};
updatePayroll(true);

// --- 9. SHARED UPSTASH REDIS ANALYTICS & PRESENCE ---
(() => {
  const tools = ['chat-formatter', 'pif-quote', 'pay-off', 'payroll-deposits'];
  let currentTool = null, busy = false, snapshot = null, queue = [], stopped = false, again = false;
  const seen = new Map();
  const uuid = () => globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
  let clientId; const tabId = uuid();
  try {
    clientId = localStorage.getItem('jp-workspace.presence-id.v1');
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(clientId || '')) {
      clientId = uuid();
      localStorage.setItem('jp-workspace.presence-id.v1', clientId);
    }
  } catch {
    clientId = uuid();
  }
  const available = globalThis.location && ['http:', 'https:'].includes(location.protocol);
  function number(value) { return Number.isSafeInteger(value) && value >= 0 ? value.toLocaleString() : '—'; }
  function status(text) { if ($('usage-status')) $('usage-status').textContent = text; }

  function paint(data) {
    snapshot = data;
    if ($('usage-online')) $('usage-online').textContent = number(data.onlineNow);
    if ($('top-online-count')) $('top-online-count').textContent = number(data.onlineNow) + ' Online';
    if ($('usage-total')) $('usage-total').textContent = number(data.totalUses);
    for (const tool of tools) {
      if ($('online-' + tool)) $('online-' + tool).textContent = number(data.tools?.[tool]?.online);
      if ($('uses-' + tool)) $('uses-' + tool).textContent = number(data.tools?.[tool]?.uses);
    }
    if ($('tool-online')) $('tool-online').textContent = currentTool ? number(data.tools?.[currentTool]?.online) : '—';
    if ($('tool-uses')) $('tool-uses').textContent = currentTool ? number(data.tools?.[currentTool]?.uses) : '—';
  }

  async function request(body) {
    const response = await fetch('/api/usage', {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(10000)
    });
    const data = await response.json();
    if (!response.ok) {
      if (data.configured === false) status('Usage counter is not connected.');
      else status('Live counts unavailable.');
      return null;
    }
    if (!data.configured || !data.tools) throw Error('stats');
    paint(data);
    return data;
  }
  function payload(action, tool) { return { action, tool, clientId, tabId }; }

  async function tick() {
    if (!available || stopped || document.visibilityState === 'hidden') return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      if (queue.length) {
        const result = await request(queue[0]);
        if (result) {
          queue.shift();
          if (queue.length) again = true;
        }
      }
      if (currentTool) await request(payload('heartbeat', currentTool));
      else await request();
    } catch {
      status('Live counts unavailable. Tools functional.');
    } finally {
      busy = false;
      if (again) { again = false; tick(); }
    }
  }

  function leave() {
    if (!available || !currentTool) return;
    const body = JSON.stringify(payload('leave', currentTool));
    try {
      if (navigator.sendBeacon) navigator.sendBeacon('/api/usage', new Blob([body], { type: 'application/json' }));
      else fetch('/api/usage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => { });
    } catch { }
  }

  async function fingerprint(text) {
    if (globalThis.crypto?.subtle && globalThis.TextEncoder) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    }
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return String(hash >>> 0) + ':' + text.length;
  }

  globalThis.JPUsage = {
    setTool(tool) {
      const next = tools.includes(tool) ? tool : null;
      if (next !== currentTool) { leave(); currentTool = next; }
      if ($('tool-activity')) $('tool-activity').hidden = !currentTool;
      if (snapshot) paint(snapshot);
      if (available) tick();
    },
    async trackCopy(tool, text) {
      if (!available || !tools.includes(tool) || !text) return;
      let signature;
      try { signature = await fingerprint(text); } catch { return; }
      const key = tool + ':' + signature, now = Date.now();
      if (seen.has(key) && now - seen.get(key) < 300000) return;
      seen.set(key, now);
      if (seen.size > 200) seen.delete(seen.keys().next().value);
      const event = { ...payload('use', tool), eventId: uuid() };
      queue.push(event);
      if (queue.length > 20) queue.shift();
      tick();
    }
  };

  if (!available) {
    status('Live counters active on hosted deployment.');
    return;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') leave();
    else tick();
  });
  window.addEventListener('pagehide', () => { leave(); stopped = true; });
  window.addEventListener('pageshow', () => { stopped = false; tick(); });
  setInterval(tick, 30000);
  tick();
})();

// --- 10. PRIMARY WORKSPACE & DESK NAVIGATION ---
let currentDesk = 'chat'; // 'phone' | 'chat'
let currentSection = 'formatter'; // 'notes' | 'formatter' | 'payoff' | 'quote' | 'brands' | 'payroll' | 'usage'
const deskStorageKey = 'jp-workspace.desk.v1';

try {
  const savedDesk = localStorage.getItem(deskStorageKey);
  if (savedDesk === 'phone' || savedDesk === 'chat') currentDesk = savedDesk;
} catch { }

function setDesk(desk) {
  currentDesk = desk === 'phone' ? 'phone' : 'chat';
  try { localStorage.setItem(deskStorageKey, currentDesk); } catch { }

  if ($('desk-phone-btn')) {
    $('desk-phone-btn').classList.toggle('active', currentDesk === 'phone' && currentSection !== 'home');
    $('desk-phone-btn').setAttribute('aria-pressed', String(currentDesk === 'phone' && currentSection !== 'home'));
  }
  if ($('desk-chat-btn')) {
    $('desk-chat-btn').classList.toggle('active', currentDesk === 'chat' && currentSection !== 'home');
    $('desk-chat-btn').setAttribute('aria-pressed', String(currentDesk === 'chat' && currentSection !== 'home'));
  }
  if ($('desk-home-btn')) {
    $('desk-home-btn').classList.toggle('active', currentSection === 'home');
    $('desk-home-btn').setAttribute('aria-pressed', String(currentSection === 'home'));
  }
  if ($('subnav-phone')) $('subnav-phone').hidden = currentDesk !== 'phone' || currentSection === 'home';
  if ($('subnav-chat')) $('subnav-chat').hidden = currentDesk !== 'chat' || currentSection === 'home';
  if ($('desk-mode-label')) {
    $('desk-mode-label').textContent = currentSection === 'home'
      ? 'Overview • Introduction & Story'
      : currentDesk === 'phone'
        ? 'Phone Desk • Active Call Hub'
        : 'Chat Desk • Five9 Queue Hub';
  }
  if ($('status-current-desk')) {
    $('status-current-desk').textContent = currentSection === 'home' ? 'Home' : currentDesk === 'phone' ? 'Phone Desk' : 'Chat Desk';
  }
}

function showSection(section) {
  currentSection = section;
  const isHome = section === 'home';
  const isNotes = section === 'notes';
  const isFormatter = section === 'formatter';
  const isPayoff = section === 'payoff' || section === 'quote';
  const isBrands = section === 'brands';
  const isPayroll = section === 'payroll';
  const isUsage = section === 'usage';

  // Toggle Section Views
  if ($('homeview')) $('homeview').hidden = !isHome;
  if ($('notesview')) $('notesview').hidden = !isNotes;
  if ($('formatview')) $('formatview').hidden = !isFormatter;
  if ($('payoffview')) $('payoffview').hidden = !isPayoff;
  if ($('brandsview')) $('brandsview').hidden = !isBrands;
  if ($('payrollview')) $('payrollview').hidden = !isPayroll;
  if ($('usage-panel')) $('usage-panel').hidden = !isUsage;

  // Toggle Sub-Navigation based on active desk and view
  if (isHome) {
    if ($('subnav-phone')) $('subnav-phone').hidden = true;
    if ($('subnav-chat')) $('subnav-chat').hidden = true;
  } else {
    if ($('subnav-phone')) $('subnav-phone').hidden = currentDesk !== 'phone';
    if ($('subnav-chat')) $('subnav-chat').hidden = currentDesk !== 'chat';
  }

  if (section === 'quote') {
    responseMode(false);
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = (currentDesk === 'phone');
  }
  if (section === 'payoff') {
    responseMode(true);
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = false;
  }

  // Sync Subnav Tab highlights
  const tabMap = {
    'tab-phone-notes': currentDesk === 'phone' && isNotes,
    'tab-phone-quote': currentDesk === 'phone' && section === 'quote',
    'tab-phone-brands': currentDesk === 'phone' && isBrands,
    'tab-phone-payroll': currentDesk === 'phone' && isPayroll,
    'tab-chat-formatter': currentDesk === 'chat' && isFormatter,
    'tab-chat-payoff': currentDesk === 'chat' && (section === 'payoff' || section === 'quote'),
    'tab-chat-payroll': currentDesk === 'chat' && isPayroll
  };
  for (const [id, active] of Object.entries(tabMap)) {
    if ($(id)) $(id).classList.toggle('active', active);
  }

  // Update Status Bar
  const toolTitles = {
    home: 'Overview',
    notes: 'Phone Notes',
    formatter: 'Five9 Chat Formatter',
    payoff: 'Canned Payoff Responses',
    quote: 'PIF Quote',
    brands: 'Brand Directory',
    payroll: 'Payroll Deposit Finder',
    usage: 'Workspace Activity'
  };
  if ($('status-current-tool')) {
    $('status-current-tool').textContent = toolTitles[section] || 'Tool';
  }

  // Sync Presence
  const presenceKey = isFormatter ? 'chat-formatter' : isPayroll ? 'payroll-deposits' : isPayoff ? ($('pay-view')?.hidden ? 'pif-quote' : 'pay-off') : null;
  globalThis.JPUsage?.setTool(presenceKey);
}

function routeTo(desk, section, pushHash = true) {
  if (section === 'home') {
    currentSection = 'home';
    showSection('home');

    if ($('desk-home-btn')) {
      $('desk-home-btn').classList.add('active');
      $('desk-home-btn').setAttribute('aria-pressed', 'true');
    }
    if ($('desk-phone-btn')) {
      $('desk-phone-btn').classList.remove('active');
      $('desk-phone-btn').setAttribute('aria-pressed', 'false');
    }
    if ($('desk-chat-btn')) {
      $('desk-chat-btn').classList.remove('active');
      $('desk-chat-btn').setAttribute('aria-pressed', 'false');
    }
    if ($('desk-mode-label')) $('desk-mode-label').textContent = 'Overview \u2022 Introduction & Story';
    if ($('status-current-desk')) $('status-current-desk').textContent = 'Home';
    if ($('status-current-tool')) $('status-current-tool').textContent = 'Overview';

    if (pushHash && globalThis.location && location.hash !== '#home' && location.hash !== '') {
      history.pushState(null, '', '#home');
    }
    if (globalThis.window?.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  setDesk(desk);
  if ($('desk-home-btn')) {
    $('desk-home-btn').classList.remove('active');
    $('desk-home-btn').setAttribute('aria-pressed', 'false');
  }
  showSection(section);

  const hash = section === 'notes' ? '#notes'
    : section === 'formatter' ? '#chat-formatter'
      : section === 'quote' ? '#pif-quote'
        : section === 'payoff' ? '#pay-off'
          : section === 'brands' ? '#brand-directory'
            : section === 'payroll' ? '#payroll-deposits'
              : section === 'usage' ? '#usage'
                : desk === 'phone' ? '#phone-desk'
                  : '#chat-desk';

  if (pushHash && globalThis.location && location.hash !== hash) {
    history.pushState(null, '', hash);
  }
  if (globalThis.window?.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function restoreRoute() {
  const hash = globalThis.location?.hash || '';
  if (hash === '#home' || hash === '#overview' || hash === '#why-built' || hash === '#workspace-destinations') {
    routeTo(currentDesk, 'home', false);
    if (hash === '#why-built') {
      setTimeout(() => $('why-built')?.scrollIntoView({ behavior: 'smooth' }), 100);
    } else if (hash === '#workspace-destinations') {
      setTimeout(() => $('workspace-destinations')?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  } else if (hash === '#notes' || hash === '#phone-notes' || hash === '#phone-desk') {
    routeTo('phone', 'notes', false);
  } else if (hash === '#chat-desk' || hash === '#chat-formatter') {
    routeTo('chat', 'formatter', false);
  } else if (hash === '#phone-quote') {
    routeTo('phone', 'quote', false);
  } else if (hash === '#pif-quote') {
    routeTo(currentDesk, 'quote', false);
  } else if (hash === '#pay-off' || hash === '#payoff-responses') {
    routeTo('chat', 'payoff', false);
  } else if (hash === '#payroll-deposits') {
    routeTo(currentDesk, 'payroll', false);
  } else if (hash === '#brand-directory') {
    routeTo('phone', 'brands', false);
  } else if (hash === '#usage') {
    routeTo(currentDesk, 'usage', false);
  } else if (!hash) {
    // Initial visit with no hash: show public homepage overview
    routeTo(currentDesk, 'home', false);
  } else {
    // Default restore based on saved desk
    routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'formatter', false);
  }
}

// Desk Switcher Clicks
if ($('desk-home-btn')) $('desk-home-btn').onclick = () => routeTo(currentDesk, 'home');
if ($('desk-phone-btn')) $('desk-phone-btn').onclick = () => routeTo('phone', 'notes');
if ($('desk-chat-btn')) $('desk-chat-btn').onclick = () => routeTo('chat', 'formatter');
if ($('brand')) $('brand').onclick = e => { e.preventDefault(); routeTo(currentDesk, 'home'); };

// Homepage Buttons & Direct Links
if ($('home-open-phone')) $('home-open-phone').onclick = () => routeTo('phone', 'notes');
if ($('home-open-chat')) $('home-open-chat').onclick = () => routeTo('chat', 'formatter');
if ($('home-hero-explore-btn')) {
  $('home-hero-explore-btn').onclick = e => {
    e.preventDefault();
    $('workspace-destinations')?.scrollIntoView({ behavior: 'smooth' });
  };
}
if ($('home-shortcut-notes')) $('home-shortcut-notes').onclick = () => routeTo('phone', 'notes');
if ($('home-shortcut-formatter')) $('home-shortcut-formatter').onclick = () => routeTo('chat', 'formatter');
if ($('home-shortcut-quote')) $('home-shortcut-quote').onclick = () => routeTo('phone', 'quote');
if ($('home-shortcut-brands')) $('home-shortcut-brands').onclick = () => routeTo('phone', 'brands');
if ($('home-shortcut-payroll')) $('home-shortcut-payroll').onclick = () => routeTo(currentDesk, 'payroll');

// Subnav Tab Clicks
if ($('tab-phone-notes')) $('tab-phone-notes').onclick = () => routeTo('phone', 'notes');
if ($('tab-phone-quote')) $('tab-phone-quote').onclick = () => routeTo('phone', 'quote');
if ($('tab-phone-brands')) $('tab-phone-brands').onclick = () => routeTo('phone', 'brands');
if ($('tab-phone-payroll')) $('tab-phone-payroll').onclick = () => routeTo('phone', 'payroll');

if ($('tab-chat-formatter')) $('tab-chat-formatter').onclick = () => routeTo('chat', 'formatter');
if ($('tab-chat-payoff')) $('tab-chat-payoff').onclick = () => routeTo('chat', 'payoff');
if ($('tab-chat-payroll')) $('tab-chat-payroll').onclick = () => routeTo('chat', 'payroll');

if ($('activity-pill-btn')) $('activity-pill-btn').onclick = () => {
  const isUsageVisible = !$('usage-panel')?.hidden;
  if (isUsageVisible) routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'formatter');
  else routeTo(currentDesk, 'usage');
};

// --- 11. RAYCAST COMMAND PALETTE (Ctrl+K) ---
const commandModal = $('command-modal');
const commandInput = $('command-input');
const commandTrigger = $('command-trigger-btn');
const commandList = $('command-list');

function openCommandPalette() {
  if (!commandModal) return;
  commandModal.hidden = false;
  if (commandInput) {
    commandInput.value = '';
    filterCommands('');
    commandInput.focus();
  }
}

function closeCommandPalette() {
  if (!commandModal) return;
  commandModal.hidden = true;
}

function filterCommands(query) {
  if (!commandList) return;
  const q = query.toLowerCase().trim();
  const items = commandList.querySelectorAll('.command-item');
  const headers = commandList.querySelectorAll('.command-group-title');

  items.forEach(item => {
    const text = item.textContent.toLowerCase();
    const match = !q || text.includes(q);
    item.hidden = !match;
  });

  headers.forEach(h => {
    let next = h.nextElementSibling;
    let anyVisible = false;
    while (next && next.classList.contains('command-item')) {
      if (!next.hidden) anyVisible = true;
      next = next.nextElementSibling;
    }
    h.hidden = !anyVisible;
  });

  const visibleItems = Array.from(items).filter(i => !i.hidden);
  items.forEach(i => i.classList.remove('selected'));
  if (visibleItems.length > 0) {
    visibleItems[0].classList.add('selected');
  }
}

if (commandTrigger) commandTrigger.onclick = openCommandPalette;
if (commandModal) {
  commandModal.addEventListener('click', e => {
    if (e.target === commandModal) closeCommandPalette();
  });
}
if (commandInput) {
  commandInput.addEventListener('input', e => filterCommands(e.target.value));
  commandInput.addEventListener('keydown', e => {
    const items = Array.from(commandList.querySelectorAll('.command-item:not([hidden])'));
    const index = items.findIndex(i => i.classList.contains('selected'));

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length) {
        items.forEach(i => i.classList.remove('selected'));
        const next = (index + 1) % items.length;
        items[next].classList.add('selected');
        items[next].scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) {
        items.forEach(i => i.classList.remove('selected'));
        const prev = (index - 1 + items.length) % items.length;
        items[prev].classList.add('selected');
        items[prev].scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[index]) {
        executeCommand(items[index].dataset.action);
        closeCommandPalette();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeCommandPalette();
    }
  });
}

function executeCommand(action) {
  switch (action) {
    case 'open-home': routeTo(currentDesk, 'home'); break;
    case 'switch-phone': routeTo('phone', 'notes'); break;
    case 'switch-chat': routeTo('chat', 'formatter'); break;
    case 'open-notes': routeTo('phone', 'notes'); break;
    case 'open-formatter': routeTo('chat', 'formatter'); break;
    case 'open-payoff': routeTo('chat', 'payoff'); break;
    case 'open-quote': routeTo(currentDesk, 'quote'); break;
    case 'open-brands': routeTo('phone', 'brands'); break;
    case 'open-payroll': routeTo(currentDesk, 'payroll'); break;
    case 'toggle-theme': $('theme-toggle')?.click(); break;
    case 'toggle-activity': $('activity-pill-btn')?.click(); break;
  }
}

if (commandList) {
  commandList.querySelectorAll('.command-item').forEach(item => {
    item.addEventListener('click', () => {
      executeCommand(item.dataset.action);
      closeCommandPalette();
    });
  });
}

// Global Keyboard Shortcuts
window.addEventListener('keydown', e => {
  // Ctrl+K / Cmd+K opens Command Palette
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (commandModal?.hidden) openCommandPalette();
    else closeCommandPalette();
    return;
  }
  // Escape closes overlays only (does NOT wipe user data)
  if (e.key === 'Escape') {
    if (commandModal && !commandModal.hidden) {
      e.preventDefault();
      closeCommandPalette();
      return;
    }
    if ($('usage-panel') && !$('usage-panel').hidden) {
      routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'formatter');
    }
    return;
  }
  // Ctrl+Enter / Cmd+Enter copies current active output
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    if (currentSection === 'notes' && $('copy-note')) {
      e.preventDefault();
      $('copy-note').click();
    } else if (currentSection === 'formatter' && !$('copy')?.disabled) {
      e.preventDefault();
      $('copy').click();
    } else if ((currentSection === 'payoff') && !$('copy-payoff')?.disabled) {
      e.preventDefault();
      $('copy-payoff').click();
    } else if ((currentSection === 'quote') && !$('copy-quote')?.disabled) {
      e.preventDefault();
      $('copy-quote').click();
    } else if (currentSection === 'payroll' && !$('payroll-copy')?.disabled) {
      e.preventDefault();
      $('payroll-copy').click();
    }
  }
});

if (globalThis.window?.addEventListener) {
  window.addEventListener('popstate', restoreRoute);
  window.addEventListener('hashchange', restoreRoute);
}

// Initialize on load
restoreRoute();
update(true);

if (typeof window !== 'undefined') {
  window.calculateInterestAdjustment = calculateInterestAdjustment;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calculateInterestAdjustment,
    noteTemplates,
    parseCents,
    formatCurrency
  };
}
