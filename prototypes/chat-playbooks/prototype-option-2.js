(function (prototype) {
  'use strict';
  const { start, mountPlaybook, element, button } = prototype;
  const catalog = globalThis.JPEpicNotesData.epicNotesData;
  const notesById = new Map(catalog.map(note => [note.id, note]));
  const slotNotes = new WeakMap();
  const verification = 'note-customer-verification-cs';
  const suggestionsByWorkflow = {
    'principal-payment': ['note-take-a-payment', verification, 'note-multiple-payments'],
    'pay-in-full': ['note-pay-in-full', 'note-pif-quote-pending-existing', verification],
    'defer-skip-payment': ['note-skip-payment', 'note-reschedule-payment', verification],
    'cancel-loan': ['note-withdraw-request', 'note-voided-loan', 'note-rescind-pending', verification],
    'pending-approval': ['note-general-questions', 'note-verification-questions-complete', verification],
  };

  function getSlotNotes(slot) {
    if (!slotNotes.has(slot)) slotNotes.set(slot, { selection: new Map(), drafts: new Map() });
    return slotNotes.get(slot);
  }

  function getSyncSource(inner, kind) {
    const label = inner.toLowerCase().replace(/^insert\s+/, '').replace(/\s+(?:\$xxx\.xx|mm\/dd\/yy(?:yy)?)$/, '');
    if (kind === 'currency' && /^(payment amount|pif amount)$/.test(label)) return 'Amount';
    if (kind === 'date' && /^(payment processing date|date when pif will be processed|debit date|rescheduled date)$/.test(label)) return 'debitDate';
    if (kind === 'date' && /^(date of request|date the pif was requested|auth(?:orization)? date)$/.test(label)) return 'authDate';
    if (kind === 'text' && /^(?:last (?:4|four)(?: digits)?(?: of (?:the )?(?:bank account|debit card|card))?|(?:bank account|debit card|card) ending(?: in)?(?: last 4)?)$/.test(label)) return 'Last 4';
    return '';
  }

  function parseFields(note) {
    const body = note.body || '';
    const fields = [];
    for (const match of body.matchAll(/\(([^()\n]+)\)/g)) {
      const raw = match[0];
      const inner = match[1].trim();
      if (/^(?:s|es|if applicable|gaia|poa)$|^(?:see\s|if it is\s)/i.test(inner)) continue;

      const lineStart = body.lastIndexOf('\n', match.index - 1) + 1;
      const prefix = body.slice(lineStart, match.index).replace(/^[•\s]+/, '').replace(/\s*[:?]\s*$/, '').trim();
      const decision = inner.match(/(?:^|\s)(Y\/N\/NA|Y\/NA|Y\/N|YES\/NO)$/i);
      const debitCheck = note.id === 'note-pay-in-full' && /DC Dispute Flag|Policy for utilizing bank account/i.test(prefix);
      let choices = null;
      if (decision) {
        choices = decision[1].toUpperCase().split('/');
        if (choices[0] === 'YES') choices = ['Y', 'N'];
        if (debitCheck || note.id === verification) choices = ['Y', 'N', 'NA'];
      } else if (/^insert (?:if )?accepted\/declined$/i.test(inner)) {
        choices = ['Accepted', 'Declined'];
      } else if (/^(?:pending or confirmed|pds or viking|agent or customer)$/i.test(inner)) {
        choices = inner.split(/ or /i);
      }

      let kind = 'text';
      if (choices) kind = 'choice';
      else if (/mm\/dd\/yy/i.test(inner) && !/payment dates|dates & amounts/i.test(inner)) kind = 'date';
      else if ((/\$xxx\.xx/i.test(inner) && !/\bvs\.?\b/i.test(inner)) || /^(?:insert\s+)?(?:pif amount|current balance owing on the account)$/i.test(inner)) kind = 'currency';

      let label = inner.replace(/^Insert\s+/i, '').replace(/\s+(?:\$XXX\.XX|MM\/DD\/YY(?:YY)?)$/i, '');
      if (decision) label = inner.slice(0, -decision[1].length).replace(/^Insert\s+/i, '').trim() || prefix;
      else if (choices || /^\$XXX\.XX$|^MM\/DD\/YY$/i.test(inner) || /^[^:]+, [^:]+,.+/.test(inner) && !/^Insert\s/i.test(inner)) label = prefix || label;
      if (debitCheck) label = /DC Dispute/i.test(prefix) ? 'No DC Dispute Flag Validated' : 'ACH Bank Account Policy Reviewed';

      fields.push({
        key: match.index, raw, label: label || inner, kind, choices,
        sync: getSyncSource(inner, kind), initial: debitCheck ? 'N' : '',
        allowNA: kind === 'currency' && /fees\s+managed/i.test(inner),
      });
    }
    return fields;
  }

  function notationWithTitle(title, body) {
    const clean = body.trim();
    if (!clean) return '';
    return clean.split(/\r?\n/, 1)[0].trim().toLowerCase() === title.toLowerCase() ? clean : `${title}\n${clean}`;
  }

  function renderDock(dock, state) {
    const workflow = state.workflow();
    const slot = state.active();
    const { selection, drafts } = getSlotNotes(slot);
    dock.setAttribute('aria-label', 'EPIC Required Notes Dock');
    dock.tabIndex = 0;
    const suggested = suggestionsByWorkflow[workflow.id];
    let note = notesById.get(selection.get(workflow.id) || suggested[0]);
    let updateFields;
    let editables = [];
    const chips = element('div', 'epic-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Suggested for this flow');
    const suggestedButtons = suggested.map(id => {
      const chip = button(notesById.get(id).title, () => changeNote(id), 'chip');
      chips.append(chip);
      return chip;
    });

    const picker = element('div', 'epic-picker');
    const search = element('input');
    search.type = 'search';
    search.autocomplete = 'off';
    search.placeholder = 'Search by title, category, or alias';
    search.setAttribute('aria-label', 'Search EPIC notes');
    const select = element('select');
    select.setAttribute('aria-label', 'Switch EPIC note');
    const matches = element('p', 'dock-status');
    matches.setAttribute('role', 'status');
    picker.append(search, select, matches);

    const editor = element('div', 'epic-editor');
    const category = element('span', 'epic-category');
    const noteTitle = element('h3');
    const instructions = element('p', 'epic-instructions');
    const fieldsBox = element('div', 'epic-fields');
    editor.append(category, noteTitle, instructions, fieldsBox);

    const preview = element('pre', 'note-text');
    preview.setAttribute('aria-label', 'EPIC note preview');
    preview.tabIndex = 0;
    const status = element('p', 'dock-status');
    status.setAttribute('role', 'status');
    const copyKey = () => `epic-note:${note.id}`;
    const copy = button('Copy EPIC Note', () => state.copyReply(preview.textContent, copyKey(), 'EPIC note'), 'copy');
    const reset = button('Reset Note', () => {
      drafts.delete(note.id);
      slot.copied.delete(copyKey());
      renderFields();
      reset.focus({ preventScroll: true });
    });
    const actions = element('div', 'epic-actions');
    actions.append(copy, reset);
    const previewSection = element('section', 'epic-preview');
    previewSection.append(element('h3', '', 'Note preview'), preview, actions, status);
    dock.replaceChildren(element('h2', '', 'EPIC Required Notes Dock'), element('p', 'epic-caption', 'Suggested for this flow'), chips, picker, editor, previewSection);

    function draftForCurrentNote() {
      if (!drafts.has(note.id)) drafts.set(note.id, new Map());
      return drafts.get(note.id);
    }

    function filterNotes() {
      const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const results = catalog.filter(item => {
        const text = [item.title, item.category, ...(item.aliases || []), ...(item.searchAliases || [])].join(' ').toLowerCase();
        return words.every(word => text.includes(word));
      });
      const choices = results.map(item => new Option(`${item.title} · ${item.category}`, item.id));
      if (!results.includes(note)) choices.unshift(new Option(`Current: ${note.title}`, note.id));
      select.replaceChildren(...choices);
      select.value = note.id;
      matches.textContent = words.length ? `${results.length} matching ${results.length === 1 ? 'note' : 'notes'}` : '';
    }

    function changeNote(id) {
      if (!notesById.has(id)) return;
      note = notesById.get(id);
      selection.set(workflow.id, id);
      filterNotes();
      renderFields();
    }

    function createField(field, draft, index) {
      const group = element('div', 'field epic-field');
      const labelId = `epic-field-label-${index}`;
      const label = element(field.choices ? 'span' : 'label', '', field.label);
      label.id = labelId;
      group.append(label);
      if (field.choices) {
        const buttons = element('div', 'epic-choices');
        buttons.setAttribute('role', 'group');
        buttons.setAttribute('aria-labelledby', labelId);
        const choices = field.choices.map(value => {
          const chip = button(value, () => { draft.set(field.key, value); updateFields(); }, 'chip');
          buttons.append(chip);
          return { value, chip };
        });
        editables.push({ field, choices });
        group.append(buttons);
      } else {
        const input = element('input');
        input.id = `epic-field-${index}`;
        input.type = field.kind === 'date' ? 'date' : 'text';
        input.autocomplete = 'off';
        input.spellcheck = false;
        if (field.kind === 'currency') {
          input.inputMode = field.allowNA ? 'text' : 'decimal';
          input.placeholder = field.allowNA ? '0.00 or NA' : '0.00';
        } else if (field.kind === 'text') input.placeholder = 'Enter value';
        input.addEventListener('input', () => { draft.set(field.key, input.value); updateFields(); });
        label.htmlFor = input.id;
        group.append(input);
        editables.push({ field, input });
      }
      fieldsBox.append(group);
    }

    function renderChecklist(draft) {
      const entries = note.checklistItems.map(item => {
        const row = element('div', 'epic-checklist-row');
        const check = element('input');
        check.type = 'checkbox';
        check.checked = draft.get(item.key) === true;
        const label = element('label', '', item.text || item.prefix);
        label.prepend(check);
        row.append(label);
        let input;
        if (item.hasInput) {
          input = element('input');
          input.placeholder = item.placeholder;
          input.setAttribute('aria-label', item.placeholder);
          input.autocomplete = 'off';
          input.value = draft.get(`value:${item.key}`) || '';
          input.addEventListener('input', () => { draft.set(`value:${item.key}`, input.value); updateFields(); });
          row.append(input);
        }
        check.addEventListener('change', () => { draft.set(item.key, check.checked); updateFields(); });
        fieldsBox.append(row);
        return { item, check, input };
      });
      return () => {
        const lines = [];
        let blanks = 0;
        for (const { item, check, input } of entries) {
          if (input) input.disabled = !check.checked;
          if (!check.checked) continue;
          const value = input?.value.trim();
          if (input && !value) blanks++;
          lines.push(input ? `${item.prefix} ${value || `(${item.placeholder})`}` : item.text);
        }
        updatePreview(lines.join('\n'), blanks, 'Choose a checklist item to build the note.');
      };
    }

    function updatePreview(body, blanks, emptyHint) {
      const text = notationWithTitle(note.title, body);
      const copied = !!text && slot.copied.get(copyKey()) === text;
      preview.textContent = text || emptyHint;
      copy.disabled = !text;
      copy.textContent = copied ? 'Copied' : 'Copy EPIC Note';
      status.textContent = blanks ? `${blanks} unfilled ${blanks === 1 ? 'field retains its placeholder' : 'fields retain their placeholders'}.` : '';
    }

    function renderFields() {
      const draft = draftForCurrentNote();
      category.textContent = note.category;
      noteTitle.textContent = note.title;
      instructions.textContent = note.instructions || '';
      instructions.hidden = !instructions.textContent;
      suggestedButtons.forEach((chip, index) => chip.setAttribute('aria-pressed', String(note.id === suggested[index])));
      fieldsBox.replaceChildren();
      editables = [];
      if (note.checklistItems?.length) {
        updateFields = renderChecklist(draft);
      } else {
        const fields = parseFields(note);
        fields.forEach((field, index) => createField(field, draft, index));
        updateFields = () => {
          const tokens = state.tokens();
          let body = '';
          let cursor = 0;
          let blanks = 0;
          for (const { field, input, choices } of editables) {
            const synced = field.kind === 'date' ? slot[field.sync] : tokens[field.sync];
            const raw = draft.has(field.key) ? draft.get(field.key) : synced || field.initial;
            if (input && input.value !== raw) input.value = raw;
            if (choices) choices.forEach(({ value, chip }) => chip.setAttribute('aria-pressed', String(raw === value)));
            let value = raw.trim();
            if (field.kind === 'date' && value) {
              const [year, month, day] = value.split('-');
              value = `${month}/${day}/${year.slice(-2)}`;
            }
            if (field.kind === 'currency' && !(field.allowNA && /^n\/?a$/i.test(value))) {
              const amount = state.formatAmount(value);
              value = amount ? `$${amount}` : '';
            } else if (field.allowNA && /^n\/?a$/i.test(value)) value = 'NA';
            if (!value) blanks++;
            body += note.body.slice(cursor, field.key) + (value || field.raw);
            cursor = field.key + field.raw.length;
          }
          updatePreview(body + note.body.slice(cursor), blanks, '');
        };
      }
      updateFields();
    }

    search.addEventListener('input', filterNotes);
    select.addEventListener('change', () => changeNote(select.value));
    filterNotes();
    renderFields();
    return () => updateFields();
  }

  start((container, access) => mountPlaybook(container, access, { dock: true, renderDock }));
})(globalThis.JPChatPlaybooksPrototype);
