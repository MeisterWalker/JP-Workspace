(function (prototype) {
  'use strict';
  const { start, element, button, copyText } = prototype;

  function mountTesterAccess(container) {
    const endpoint = '/api/chat-playbook-access';
    const panel = element('details', 'tester-access');
    panel.append(element('summary', '', 'Manage tester access'));
    const content = element('div', 'tester-access-content');
    const search = element('input');
    search.id = 'tester-email';
    search.type = 'search';
    search.autocomplete = 'off';
    search.maxLength = 254;
    search.placeholder = 'Search by account email';
    search.setAttribute('aria-label', 'Search by account email');
    const rows = element('ul', 'tester-accounts');
    const status = element('p', 'tester-status');
    status.setAttribute('role', 'status');
    const copyStatus = element('p', 'tester-status');
    copyStatus.setAttribute('role', 'status');
    let query = '';
    let offset = 0;
    let nextOffset = null;
    let busy = false;
    let loaded = false;
    const searchButton = button('Search', searchAccounts);
    const previous = button('Previous', () => loadAccounts(Math.max(0, offset - 40)));
    const next = button('Next', () => loadAccounts(nextOffset));
    const copy = button('Copy hub link', async () => {
      const success = await copyText(new URL('./', location.href).href);
      copyStatus.textContent = success ? 'Hub link copied.' : 'Copy unavailable. Use the link in the address bar.';
    });
    const controls = element('div', 'tester-controls');
    controls.append(search, searchButton, copy);
    const pagination = element('div', 'hub-actions');
    pagination.append(previous, next);
    content.append(element('p', '', 'Grant access to selected workspace accounts, then share the hub link. Testers sign in with the account you select.'), controls, copyStatus, status, rows, pagination);
    panel.append(content);
    container.append(panel);
    panel.addEventListener('toggle', () => { if (panel.open && !loaded) loadAccounts(0); });
    search.addEventListener('keydown', event => {
      if (event.key === 'Enter') searchAccounts();
    });

    function searchAccounts() {
      if (busy) return;
      query = search.value.trim();
      loadAccounts(0);
    }

    function setBusy(value) {
      busy = value;
      rows.setAttribute('aria-busy', String(value));
      searchButton.disabled = value;
      previous.disabled = value || offset === 0;
      next.disabled = value || nextOffset === null;
      for (const action of rows.querySelectorAll('button')) action.disabled = value || action.dataset.inactive === 'true';
    }

    async function request(url, options = {}) {
      const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tester access is temporarily unavailable.');
      return data;
    }

    async function loadAccounts(page, feedback = '') {
      if (busy || page === null) return;
      setBusy(true);
      rows.replaceChildren();
      status.textContent = 'Loading accounts…';
      try {
        const filters = new URLSearchParams({ view: 'accounts', offset: String(page), email: query });
        const data = await request(`${endpoint}?${filters}`);
        offset = page;
        nextOffset = data.nextOffset;
        loaded = true;
        for (const account of data.accounts) {
          const row = element('li', 'tester-account');
          const identity = element('div');
          const accountState = account.active ? (account.granted ? 'Access granted' : 'No access') : 'Suspended';
          identity.append(element('strong', '', account.name), element('span', '', `${account.email} · ${accountState}`));
          const action = button(account.granted ? 'Revoke access' : 'Grant access', () => setAccess(account));
          action.setAttribute('aria-label', `${action.textContent} for ${account.name} (${account.email})`);
          action.dataset.inactive = String(!account.active && !account.granted);
          row.append(identity, action);
          rows.append(row);
        }
        status.textContent = feedback || (data.accounts.length ? '' : 'No matching workspace accounts.');
      } catch (error) {
        offset = 0;
        nextOffset = null;
        loaded = false;
        status.textContent = error.message || 'Could not load accounts.';
      } finally {
        setBusy(false);
      }
    }

    async function setAccess(account) {
      if (busy) return;
      setBusy(true);
      let feedback;
      try {
        const update = await request(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: account.granted ? 'revoke' : 'grant', userId: account.id }),
        });
        feedback = update.granted ? `Access granted to ${account.name}.` : `Access revoked for ${account.name}.`;
      } catch (error) {
        status.textContent = error.message || 'Could not change access.';
      } finally {
        setBusy(false);
      }
      if (feedback) loadAccounts(offset, feedback);
    }
  }

  start((container, access) => {
    const deck = element('div', 'hub-deck');
    const status = element('p', 'visually-hidden');
    status.setAttribute('role', 'status');
    const launchInNewTab = element('input');
    launchInNewTab.type = 'checkbox';
    const preference = element('label', 'open-preference');
    preference.append(launchInNewTab, element('span', '', 'Open prototypes in a new tab'));
    container.append(preference, deck, status);

    for (const option of globalThis.JPChatPlaybooksPrototypeData.options) {
      const url = new URL(option.file, location.href);
      if (!document.getElementById('preview-badge').hidden) url.searchParams.set('localPreview', '1');
      const panel = element('article', 'hub-card');
      const open = element('a', 'copy', 'Open prototype');
      open.href = url.href;
      open.rel = 'noopener';
      open.setAttribute('aria-label', `Open ${option.title}`);
      launchInNewTab.addEventListener('change', () => { open.target = launchInNewTab.checked ? '_blank' : '_self'; });
      const copy = button('Copy link', async () => {
        const success = await copyText(url.href);
        copy.textContent = success ? 'Link copied' : 'Retry copy';
        status.textContent = success ? `${option.title} link copied.` : `Copy unavailable. Use the ${option.title} link.`;
      });
      const actions = element('div', 'hub-actions');
      actions.append(open, copy);
      panel.append(element('span', 'option-index', option.id), element('h2', '', option.title), element('p', '', option.description), actions);
      deck.append(panel);
    }
    if (access.canManage) mountTesterAccess(container);
  });
})(globalThis.JPChatPlaybooksPrototype);
