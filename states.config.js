/* Canonical Restricted Lending States Registry (Zero-build UMD/CommonJS compatible) */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JPLendingStates = api;
})(globalThis, function () {
  'use strict';

  const RESTRICTED = Object.freeze([
    Object.freeze({ code: 'AK', name: 'Alaska' }),
    Object.freeze({ code: 'AR', name: 'Arkansas' }),
    Object.freeze({ code: 'CT', name: 'Connecticut' }),
    Object.freeze({ code: 'DC', name: 'District of Columbia' }),
    Object.freeze({ code: 'GA', name: 'Georgia' }),
    Object.freeze({ code: 'IL', name: 'Illinois' }),
    Object.freeze({ code: 'MD', name: 'Maryland' }),
    Object.freeze({ code: 'MN', name: 'Minnesota' }),
    Object.freeze({ code: 'NJ', name: 'New Jersey' }),
    Object.freeze({ code: 'NY', name: 'New York' }),
    Object.freeze({ code: 'PA', name: 'Pennsylvania' }),
    Object.freeze({ code: 'VT', name: 'Vermont' }),
    Object.freeze({ code: 'VA', name: 'Virginia' }),
    Object.freeze({ code: 'WV', name: 'West Virginia' }),
  ]);

  const RESTRICTED_CODES = Object.freeze(RESTRICTED.map(s => s.code));
  const RESTRICTED_CODE_SET = new Set(RESTRICTED_CODES);
  const RESTRICTED_NAME_SET = new Set(RESTRICTED.map(s => s.name.toLowerCase()));

  function isRestricted(codeOrName) {
    const clean = String(codeOrName || '').trim();
    if (!clean) return false;
    return RESTRICTED_CODE_SET.has(clean.toUpperCase()) || RESTRICTED_NAME_SET.has(clean.toLowerCase());
  }

  function formatRestrictedList() {
    return RESTRICTED.map(s => `${s.name} - ${s.code}`);
  }

  return Object.freeze({
    RESTRICTED,
    RESTRICTED_CODES,
    isRestricted,
    formatRestrictedList,
  });
});
