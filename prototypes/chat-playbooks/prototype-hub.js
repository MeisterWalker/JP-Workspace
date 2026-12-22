(function (prototype) {
  'use strict';
  const { start, element, button, copyText } = prototype;

  start((container) => {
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
  });
})(globalThis.JPChatPlaybooksPrototype);
