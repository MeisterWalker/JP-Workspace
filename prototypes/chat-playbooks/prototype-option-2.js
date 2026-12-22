(function (prototype) {
  'use strict';
  const { start, mountPlaybook, element, button } = prototype;

  function renderDock(dock, state) {
    const workflow = state.workflow();
    const authorization = workflow.steps.find(step => step.id === 'authorization');
    const disclosure = element('section', 'dock-section');
    const disclosureText = element('p', 'reply-text');
    const copyDisclosure = button('Copy disclosure', () => {
      state.copyReply(state.renderText(authorization), state.keyFor(authorization.id), authorization.title);
    }, 'copy');
    disclosure.append(element('h3', '', 'Authorization Disclosure'), disclosureText);
    if (authorization) disclosure.append(copyDisclosure);

    const note = element('section', 'dock-section');
    const noteText = element('pre', 'note-text');
    const status = element('span', 'dock-status');
    status.setAttribute('role', 'status');
    const prefix = state.keyFor('note-preview');
    const copyNote = button('Copy note preview', () => state.copyReply(noteText.textContent, prefix, 'EpicLoan note preview'), 'copy');
    note.append(element('h3', '', 'EpicLoan Notation Preview'), noteText, copyNote, status);

    const handoffPanel = element('section', 'handoff-panel');
    const handoffText = element('p', 'reply-text');
    handoffPanel.append(element('h3', '', 'Simulated handoff'), handoffText);
    function syncHandoff(open) {
      handoffPanel.hidden = !open;
      preview.setAttribute('aria-expanded', String(open));
    }
    const preview = button('Open in Full Script & Epic Notes', () => {
      state.active().handoff = !state.active().handoff;
      syncHandoff(state.active().handoff);
    }, 'copy');
    handoffPanel.id = 'handoff-preview';
    preview.setAttribute('aria-controls', handoffPanel.id);
    dock.replaceChildren(element('h2', '', 'Compliance & Epic Note Dock'), disclosure, note, preview, handoffPanel);

    return () => {
      const values = state.tokens();
      const render = text => state.interpolate(text, values);
      if (authorization) {
        disclosureText.textContent = state.renderText(authorization);
        copyDisclosure.textContent = state.active().copied.get(state.keyFor(authorization.id)) === disclosureText.textContent
          ? 'Disclosure copied' : 'Copy disclosure';
      } else {
        disclosureText.textContent = 'This playbook has no payment authorization step.';
      }
      const lines = [workflow.title.toUpperCase(), 'Customer: [Customer Name]', 'Brand: [Brand Name]', 'Agent: [Agent Name]'];
      if (authorization) lines.push('Amount: $[Amount]', 'Debit Date: [Debit Date]', 'Auth Date: [Auth Date]', 'Account Last 4: [Last 4]', 'Authorization and outcome: [Confirm before recording]');
      else lines.push('Request: ' + workflow.title, 'Status and next steps: [Enter confirmed outcome]');
      noteText.textContent = render(lines.join('\n'));
      status.textContent = state.active().copied.get(prefix) === noteText.textContent ? 'Note preview copied' : '';
      const details = authorization ? ' · $[Amount] · Debit date [Debit Date] · Account ending [Last 4]' : '';
      handoffText.textContent = render(`${workflow.title} · [Brand Name] · [Customer Name]${details}. These are the values a handoff would carry.`);
      syncHandoff(state.active().handoff);
    };
  }

  start((container, access) => mountPlaybook(container, access, { dock: true, renderDock }));
})(globalThis.JPChatPlaybooksPrototype);
