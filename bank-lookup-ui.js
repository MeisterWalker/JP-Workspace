/* Bank Lookup owns only its form and output. Routing stays in app.js. */
(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const form = byId('bank-lookup-form');
  if (!form || !globalThis.JPBankLookup) return;
  const service = globalThis.JPBankLookup.createMockService();
  const input = byId('bank-routing-number');
  const submit = byId('bank-search');
  const status = byId('bank-status');
  const error = byId('bank-input-error');
  const result = byId('bank-result');
  const scenario = byId('bank-scenario');
  let requestId = 0;

  function setBusy(busy) {
    form.setAttribute('aria-busy', String(busy));
    submit.disabled = busy;
    submit.textContent = busy ? 'Searching…' : 'Look up bank';
    input.readOnly = busy;
    scenario.disabled = busy;
  }

  function clearOutput() {
    result.hidden = true;
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  }

  function reset() {
    requestId += 1; // A pending mock response must not repopulate a reset form.
    form.reset();
    setBusy(false);
    clearOutput();
    status.textContent = 'Ready for a sample search. No live banking directory is connected.';
    byId('bank-state-title').textContent = 'Find a historical sample';
    input.focus();
  }

  input.addEventListener('input', () => {
    clearOutput();
    byId('bank-state-title').textContent = 'Ready to search';
    status.textContent = 'Enter exactly nine digits. Leading zeros are preserved.';
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    clearOutput();
    const validation = globalThis.JPBankLookup.validateRoutingNumber(input.value);
    if (!validation.valid) {
      input.setAttribute('aria-invalid', 'true');
      error.textContent = validation.message;
      byId('bank-state-title').textContent = 'Check the routing number';
      status.textContent = validation.message;
      input.focus();
      return;
    }
    const activeRequest = ++requestId;
    setBusy(true);
    byId('bank-state-title').textContent = 'Searching local mock data';
    status.textContent = 'Searching… No request is sent to a banking service.';
    try {
      const record = await service.lookup(validation.routingNumber, { scenario: scenario.value });
      if (activeRequest !== requestId) return;
      if (!record) {
        byId('bank-state-title').textContent = 'No mock record found';
        status.textContent = 'No local sample matches ' + validation.routingNumber +
          '. This does not indicate whether the routing number exists or is active. Try 121000358.';
        return;
      }
      for (const key of ['bankName', 'routingNumber', 'city', 'state', 'directoryDate',
        'directoryStatus', 'currentStatus', 'achStatus', 'wireStatus', 'source']) {
        byId('bank-result-' + key).textContent = record[key] || 'Not available';
      }
      result.hidden = false;
      byId('bank-state-title').textContent = 'Historical sample found';
      status.textContent = 'One MOCK DATA result. Historical context: November 2018. Current banking status is not verified.';
    } catch (err) {
      if (activeRequest !== requestId) return;
      byId('bank-state-title').textContent = 'Mock search could not finish';
      status.textContent = err.message;
    } finally {
      if (activeRequest === requestId) setBusy(false);
    }
  });

  byId('bank-reset').addEventListener('click', reset);
  byId('bank-use-sample').addEventListener('click', () => {
    requestId += 1;
    setBusy(false);
    clearOutput();
    input.value = '121000358';
    scenario.value = 'lookup';
    form.requestSubmit();
  });
})();
