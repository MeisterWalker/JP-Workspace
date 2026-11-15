/* Local demo only. Intentionally contains no transport, endpoints, or live-mode switch. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.JPBankLookup = api;
})(globalThis, function () {
  'use strict';

  function validateRoutingNumber(value) {
    if (typeof value !== 'string' || value.length === 0) {
      return { valid: false, message: 'Enter a nine-digit routing number.' };
    }
    if (!/^[0-9]{9}$/.test(value)) {
      return { valid: false, message: 'Use exactly nine digits (0–9), without spaces or punctuation.' };
    }
    const prefix = Number(value.slice(0, 2));
    const allowedPrefix = prefix <= 12 || (prefix >= 21 && prefix <= 32) ||
      (prefix >= 61 && prefix <= 72) || prefix === 80;
    const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1];
    const checksum = [...value].reduce((sum, digit, index) => sum + Number(digit) * weights[index], 0);
    if (value === '000000000' || !allowedPrefix || checksum % 10 !== 0) {
      return { valid: false, message: 'This routing number fails ABA validation. Check all nine digits.' };
    }
    return { valid: true, routingNumber: value, message: '' };
  }

  // Illustrative historical sample, NOT an authenticated or verified directory response.
  const sample = Object.freeze({
    bankName: 'Wells Fargo Bank, N.A.',
    routingNumber: '121000358',
    city: 'San Francisco',
    state: 'CA',
    directoryDate: 'November 2018',
    directoryStatus: 'Illustrative historical record',
    currentStatus: 'Unknown • not verified',
    achStatus: 'Not verified',
    wireStatus: 'Not verified',
    source: 'Local mock fixture; November 2018 directory context',
    mode: 'mock'
  });

  function createMockService({ delayMs = 450 } = {}) {
    return Object.freeze({
      mode: 'mock',
      async lookup(routingNumber, { scenario = 'lookup' } = {}) {
        const validation = validateRoutingNumber(routingNumber);
        if (!validation.valid) throw new Error(validation.message);
        if (!['lookup', 'error'].includes(scenario)) throw new Error('Unsupported mock scenario.');
        await new Promise(resolve => setTimeout(resolve, delayMs));
        if (scenario === 'error') throw new Error('Simulated mock service error. Try again or choose Sample lookup.');
        return routingNumber === sample.routingNumber ? { ...sample } : null;
      }
    });
  }

  return Object.freeze({ mode: 'mock', validateRoutingNumber, createMockService });
});
