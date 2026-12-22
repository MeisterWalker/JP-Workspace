(function (root) {
  'use strict';

  const byId = id => document.getElementById(id);
  const data = root.JPChatPlaybooksPrototypeData;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, onClick, className = '') {
    const node = element('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }

  async function verifyAccess() {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname)
      && new URLSearchParams(location.search).get('localPreview') === '1';
    const fallback = local ? { name: 'Alex Example', preview: true } : null;
    let response;
    try {
      response = await fetch('/api/chat-playbook-access', { method: 'GET', cache: 'no-store', credentials: 'same-origin' });
    } catch {
      return fallback || { unavailable: true };
    }
    if (response.status === 404 && fallback) return fallback;
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok) return { unavailable: true };
    try {
      const session = await response.json();
      if (session?.allowed !== true) return null;
      return { name: session.name || '', canManage: session.canManage === true, preview: false };
    } catch {
      return { unavailable: true };
    }
  }

  async function start(initialize) {
    const access = await verifyAccess();
    byId('access-pending').hidden = true;
    if (!access || access.unavailable) {
      const panel = byId('access-denied');
      if (access?.unavailable) {
        panel.querySelector('h1').textContent = 'Can’t verify access';
        panel.querySelector('p').textContent = 'Try refreshing this page in a moment.';
      }
      panel.hidden = false;
      return;
    }
    byId('preview-badge').hidden = !access.preview;
    if (access.preview) {
      const home = document.querySelector('.wordmark');
      const url = new URL('./', location.href);
      url.searchParams.set('localPreview', '1');
      home.href = url.href;
    }
    const toggle = byId('theme-toggle');
    toggle.addEventListener('click', () => {
      const light = document.documentElement.dataset.theme === 'light';
      document.documentElement.dataset.theme = light ? 'dark' : 'light';
      toggle.textContent = light ? 'Light mode' : 'Dark mode';
    });
    initialize(byId('prototype-content'), access);
    byId('prototype-shell').hidden = false;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const previous = document.activeElement;
      const field = element('textarea', 'clipboard-fallback');
      field.value = text;
      field.readOnly = true;
      document.body.append(field);
      try {
        field.select();
        return document.execCommand('copy');
      } catch {
        return false;
      } finally {
        field.remove();
        previous?.focus({ preventScroll: true });
      }
    }
  }

  function today() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }

  function readableDate(date) {
    const [year, month, day] = date.split('-');
    return day ? `${month}/${day}/${year}` : '';
  }

  function formatAmount(value) {
    const plain = value.trim().replace(/^\$\s*/, '');
    if (!/^(?:\d{1,10}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,2})?$/.test(plain)) return '';
    const [whole, fraction = ''] = plain.replace(/,/g, '').split('.');
    return `${Number(whole).toLocaleString('en-US')}.${fraction.padEnd(2, '0')}`;
  }

  function interpolate(text, tokens) {
    return text.replace(/\[([^\]]+)\]/g, (placeholder, name) => tokens[name] || placeholder);
  }

  function normalizeConcern(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function matchConcern(query) {
    const normalized = normalizeConcern(query);
    if (!normalized) return null;
    const phrase = ` ${normalized} `;
    let winner = null;
    let best = 0;
    for (const workflow of data.workflows) {
      for (const alias of [workflow.title, ...workflow.aliases]) {
        const key = normalizeConcern(alias);
        const score = key === normalized ? 1000 + key.length : phrase.includes(` ${key} `) ? key.length : 0;
        if (score > best) {
          winner = workflow;
          best = score;
        }
      }
    }
    return winner;
  }

  function mountPlaybook(container, access, options) {
    const brands = root.JPBrands.BRAND_REGISTRY;
    const newSlot = () => ({
      playbook: data.workflows[0].id, brand: brands[0].id, agentName: access.name,
      customerName: '', amount: '', debitDate: '', authDate: today(), last4: '',
      concern: '', copied: new Map(), variants: new Map()
    });
    const slots = Array.from({ length: 4 }, newSlot);
    let activeIndex = 0;
    let cards = [];
    let updateDock = () => {};
    const active = () => slots[activeIndex];
    const workflow = () => data.workflows.find(item => item.id === active().playbook);
    const keyFor = id => `${active().playbook}:${id}`;

    function tokens() {
      const slot = active();
      const brand = brands.find(item => item.id === slot.brand);
      const accountType = slot.variants.get(keyFor('account')) === 'debit' ? 'debit card' : 'bank account';
      return {
        'Brand Name': brand.name, 'Brand Phone': brand.customerServicePhone,
        'Agent Name': slot.agentName.trim(), 'Customer Name': slot.customerName.trim(),
        Amount: formatAmount(slot.amount), 'Debit Date': readableDate(slot.debitDate),
        'Auth Date': readableDate(slot.authDate), 'Last 4': slot.last4.length === 4 ? slot.last4 : '',
        'Payment Account': `${accountType}${accountType === 'bank account' ? ' on file' : ''} ending in ${slot.last4.length === 4 ? slot.last4 : '[Last 4]'}`,
        'Authorization Account': `${accountType} ending in ${slot.last4.length === 4 ? slot.last4 : '[Last 4]'}`
      };
    }

    function renderText(entry) {
      const branch = data.branches[entry.branch]?.find(item => item.id === active().variants.get(keyFor(entry.id)));
      const text = branch?.text || entry.text;
      return interpolate(text, tokens());
    }

    const live = element('p', 'visually-hidden');
    live.setAttribute('role', 'status');
    container.append(live);

    function announce(text) {
      live.textContent = text;
    }

    async function copyReply(text, key, label) {
      const slot = active();
      const success = await copyText(text);
      if (success) slot.copied.set(key, text);
      if (slot === active()) {
        refresh();
        announce(success ? `${label} copied.` : 'Copy unavailable. Select and copy the reply text.');
      }
      return success;
    }

    const sessionBar = element('section', 'session-bar');
    sessionBar.setAttribute('aria-label', 'Active Chats');
    const slotRow = element('div', 'slot-row');
    const slotButtons = slots.map((slot, index) => {
      const tab = button('', () => {
        activeIndex = index;
        loadSlot();
        announce(`Slot ${index + 1} selected.`);
      }, 'slot');
      const name = element('strong', '', `Slot ${index + 1}`);
      const detail = element('span', 'slot-detail');
      tab.append(name, detail);
      slotRow.append(tab);
      return { tab, detail };
    });
    const reset = button('Reset slot', () => {
      slots[activeIndex] = newSlot();
      loadSlot();
      announce(`Slot ${activeIndex + 1} reset.`);
    });
    const sessionHeading = element('div', 'section-heading');
    sessionHeading.append(element('h2', '', 'Active Chats'), reset);
    sessionBar.append(sessionHeading, slotRow);
    container.append(sessionBar);

    const controls = element('section', 'controls');
    controls.setAttribute('aria-label', 'Playbook and quick-fill');
    const identity = element('div', 'identity-row');
    const quickFill = element('div', 'quick-fill');
    const brandSelect = element('select');
    brandSelect.id = 'playbook-brand';
    for (const brand of brands) {
      const option = element('option', '', brand.name);
      option.value = brand.id;
      brandSelect.append(option);
    }
    function labelInput(title, field, parent) {
      const group = element('div', 'field');
      const label = element('label', '', title);
      label.htmlFor = field.id;
      group.append(label, field);
      parent.append(group);
    }
    labelInput('Brand', brandSelect, identity);
    brandSelect.addEventListener('change', () => { active().brand = brandSelect.value; refresh(); });

    const fields = new Map();
    function inputField(key, title, parent, { type = 'text', mode, limit = 80, placeholder = '' } = {}) {
      const field = element('input');
      field.type = type;
      field.id = `field-${key}`;
      field.autocomplete = 'off';
      field.spellcheck = false;
      field.maxLength = limit;
      if (mode) field.inputMode = mode;
      if (placeholder) field.placeholder = placeholder;
      field.addEventListener('input', () => {
        if (key === 'last4') field.value = field.value.replace(/\D/g, '').slice(0, 4);
        active()[key] = field.value;
        refresh();
      });
      labelInput(title, field, parent);
      fields.set(key, field);
    }
    inputField('agentName', 'Agent Name', identity, { placeholder: 'Agent name' });
    inputField('customerName', 'Customer Name', quickFill, { placeholder: 'Alex Rivera' });
    inputField('amount', 'Amount', quickFill, { mode: 'decimal', limit: 18, placeholder: '100.00' });
    inputField('debitDate', 'Debit Date', quickFill, { type: 'date' });
    inputField('last4', 'Last 4 of bank or card', quickFill, { mode: 'numeric', limit: 4, placeholder: '5796' });
    const dateDetails = element('details', 'auth-date');
    dateDetails.append(element('summary', '', 'Authorization date'));
    inputField('authDate', 'Auth Date', dateDetails, { type: 'date' });
    quickFill.append(dateDetails);
    controls.append(identity);

    let concernInput;
    let matchStatus;
    if (options.branching) {
      const matchRow = element('div', 'match-row');
      concernInput = element('input');
      concernInput.id = 'concern-match';
      concernInput.type = 'search';
      concernInput.autocomplete = 'off';
      concernInput.maxLength = 160;
      concernInput.placeholder = 'Try “need to defer”';
      matchStatus = element('p', 'match-status');
      matchStatus.id = 'match-status';
      matchStatus.setAttribute('role', 'status');
      concernInput.setAttribute('aria-describedby', matchStatus.id);
      concernInput.addEventListener('input', () => {
        active().concern = concernInput.value;
        const match = matchConcern(concernInput.value);
        if (match && match.id !== active().playbook) chooseWorkflow(match.id, false);
        updateMatchStatus();
      });
      labelInput('Quick Concern Match', concernInput, matchRow);
      matchRow.append(matchStatus);
      controls.append(matchRow);
    }

    const concerns = element('div', 'concerns');
    concerns.setAttribute('role', 'group');
    concerns.setAttribute('aria-label', 'Concerns');
    const concernButtons = data.workflows.map(item => {
      const pill = button(item.shortTitle, () => chooseWorkflow(item.id), 'chip');
      concerns.append(pill);
      return pill;
    });
    controls.append(concerns);
    const quickFillGroup = element('fieldset', 'quick-fill-group');
    quickFillGroup.append(element('legend', '', 'Optional quick-fill'), quickFill);
    controls.append(quickFillGroup);
    container.append(controls);

    const replyButtons = new Map();
    if (options.branching) {
      const pinned = element('section', 'quick-replies');
      pinned.setAttribute('aria-label', 'Universal Quick Replies');
      const actions = element('div', 'quick-reply-actions');
      for (const reply of Object.values(data.replies)) {
        const key = `quick:${reply.id}`;
        const control = button(reply.title, () => copyReply(renderText(reply), key, reply.title), 'chip');
        replyButtons.set(reply, control);
        actions.append(control);
      }
      pinned.append(element('h2', '', 'Universal Quick Replies'), actions);
      container.append(pinned);
    }

    const board = element('div', options.dock ? 'board board-hybrid' : 'board');
    const timeline = element('section', 'timeline');
    const headline = element('div', 'section-heading');
    const title = element('h2');
    const progress = element('span', 'progress');
    headline.append(title, progress);
    const list = element('ol', 'steps');
    timeline.append(headline, list);
    board.append(timeline);
    const dock = options.dock ? element('aside', 'dock') : null;
    if (dock) board.append(dock);
    container.append(board);

    function chooseWorkflow(id, clearMatch = true) {
      active().playbook = id;
      if (clearMatch && concernInput) active().concern = concernInput.value = '';
      renderWorkflow();
      updateMatchStatus();
    }

    function updateMatchStatus() {
      if (!matchStatus) return;
      const query = active().concern.trim();
      const match = matchConcern(query);
      matchStatus.textContent = !query ? 'Type or paste a Five9 chat title.'
        : match ? `Matched ${match.title}` : 'No match. Choose a concern below.';
    }

    function renderWorkflow() {
      const selected = workflow();
      title.textContent = selected.title;
      concernButtons.forEach((pill, index) => pill.setAttribute('aria-pressed', String(data.workflows[index] === selected)));
      list.replaceChildren();
      cards = selected.steps.map((entry, index) => {
        const card = element('li', 'step-card');
        const heading = element('div', 'step-heading');
        const copy = button('Copy', () => copyReply(renderText(entry), keyFor(entry.id), entry.title), 'copy');
        const badge = element('span', 'copied-badge', 'Copied');
        const actions = element('div', 'step-actions');
        actions.append(badge, copy);
        const label = element('div', 'step-label');
        label.append(element('span', 'step-number', String(index + 1)), element('h3', '', entry.title));
        heading.append(label, actions);
        const text = element('p', 'reply-text');
        card.append(heading, text);
        const branches = [];
        if (options.branching && entry.branch) {
          const group = element('div', 'branch-row');
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', `${entry.title} options`);
          const choices = data.branches[entry.branch];
          const variants = entry.branch === 'timing' ? [{ id: '', label: 'Ask Timing' }, ...choices] : choices;
          for (const variant of variants) {
            const chip = button(variant.label, () => {
              active().variants.set(keyFor(entry.id), variant.id);
              refresh();
            }, 'chip');
            branches.push({ chip, id: variant.id });
            group.append(chip);
          }
          card.append(group);
        }
        list.append(card);
        return { entry, card, text, copy, badge, branches };
      });
      updateDock = dock ? options.renderDock(dock, { active, workflow, tokens, formatAmount, copyReply }) : () => {};
      refresh();
    }

    function refresh() {
      const slot = active();
      let copiedCount = 0;
      let nextFound = false;
      for (const item of cards) {
        const { entry, card, text, copy, badge, branches } = item;
        const reply = renderText(entry);
        const copied = slot.copied.get(keyFor(entry.id)) === reply;
        text.textContent = reply;
        card.classList.toggle('is-copied', copied);
        card.classList.toggle('is-next', !copied && !nextFound);
        if (copied) copiedCount++;
        else nextFound = true;
        badge.hidden = !copied;
        copy.setAttribute('aria-label', `Copy ${entry.title}`);
        const selectedBranch = slot.variants.get(keyFor(entry.id)) ?? branches[0]?.id;
        for (const branch of branches) branch.chip.setAttribute('aria-pressed', String(branch.id === selectedBranch));
      }
      progress.textContent = `${copiedCount} / ${cards.length} copied`;
      for (const [reply, control] of replyButtons) {
        const text = renderText(reply);
        const copied = slot.copied.get(`quick:${reply.id}`) === text;
        control.textContent = copied ? `${reply.title} · Copied` : reply.title;
        control.title = text;
      }
      for (const [index, control] of slotButtons.entries()) {
        control.tab.setAttribute('aria-pressed', String(index === activeIndex));
        const label = data.workflows.find(item => item.id === slots[index].playbook).shortTitle;
        control.detail.textContent = `${label} · ${brands.find(brand => brand.id === slots[index].brand).shortName}`;
      }
      updateDock();
    }

    function loadSlot() {
      const slot = active();
      brandSelect.value = slot.brand;
      for (const [key, field] of fields) field.value = slot[key];
      if (concernInput) concernInput.value = slot.concern;
      updateMatchStatus();
      renderWorkflow();
    }

    loadSlot();
  }

  root.JPChatPlaybooksPrototype = Object.freeze({ start, element, button, copyText, mountPlaybook });
})(globalThis);
