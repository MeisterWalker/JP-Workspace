/* Canonical Brand Registry for all 8 lending brands (Zero-build vanilla JS / CommonJS compatible) */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JPBrands = api;
})(globalThis, function () {
  'use strict';

  const BRAND_REGISTRY = Object.freeze([
    Object.freeze({
      id: 'minto-money',
      name: 'Minto Money',
      shortName: 'Minto Money',
      customerServicePhone: '(844) 456-4686',
      primaryColor: '#7CE878',
      secondaryColor: '#1B9CFC',
      textOnPrimary: '#1A1A1A',
      logoPath: 'assets/brands/minto-money.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M4 25V9.5L11.5 18L16 12.5" stroke="#7CE878" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 18L16 12.5L20.5 18" stroke="#F59E0B" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 12.5L20.5 18L28 9.5V25" stroke="#1B9CFC" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="7.2" r="2.2" fill="#FACC15"/></svg>',
      fraudPhone: '(800) 524-7582',
      collectionsPhone: '(844) 496-4686',
      supportEmail: 'customerservice@mintomoney.com',
      memberLoginUrl: 'https://members.mintomoney.com/Account/SLogin',
      mailingAddress: 'Minto Financial d/b/a Minto Money\nPO Box 58112\nMinto, AK 99758',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit before 5:00 PM CT',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Verify 4-digit account mask and read ACH/Debit payoff disclosure verbatim before submitting PIF. Same-day debit posts immediately; ACH clears next business day.',
    }),
    Object.freeze({
      id: 'birch-lending',
      name: 'Birch Lending',
      shortName: 'Birch',
      customerServicePhone: '(833) 742-4724',
      primaryColor: '#0D422C',
      secondaryColor: '#166544',
      textOnPrimary: '#FFFFFF',
      logoPath: 'assets/brands/birch-lending.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7 5h10.5c3.6 0 6 2 6 5.2 0 2.1-1.2 3.8-3.1 4.5 2.4.7 3.9 2.6 3.9 5.1 0 3.5-2.7 5.7-6.8 5.7H7V5z" fill="#0D422C"/><rect x="10.5" y="7" width="2.4" height="16.5" fill="#FFFFFF"/><rect x="16.2" y="7" width="2.2" height="16.5" fill="#FFFFFF"/><path d="M10.5 10h2.4M10.5 15h2.4M10.5 20h2.4M16.2 12h2.2M16.2 18h2.2" stroke="#1A1A1A" stroke-width="1.3"/></svg>',
      fraudPhone: '(800) 485-5795',
      collectionsPhone: '(877) 652-4724',
      supportEmail: 'customerservice@birchlending.com',
      memberLoginUrl: 'https://members.birchlending.com/Account/SLogin',
      mailingAddress: 'Tolovana Financial dba Birch Lending\nPO Box 58020\nMinto, Alaska 99758',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Confirm customer authorization date and processing date match EpicLoan payoff quote. Use Interest Fee Adjustment calculator if EpicLoan processing amount differs.',
    }),
    Object.freeze({
      id: 'three-sticks-lending',
      name: 'Three Sticks Lending',
      shortName: 'Three Sticks',
      customerServicePhone: '(844) 328-1024',
      primaryColor: '#C96928',
      secondaryColor: '#1A1A1A',
      textOnPrimary: '#111318',
      logoPath: 'assets/brands/three-sticks.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><line x1="2.5" y1="24.5" x2="8.5" y2="24.5" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round"/><line x1="23.5" y1="24.5" x2="29.5" y2="24.5" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round"/><path d="M13 6L23 24.5H9L19 6" stroke="#C96928" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 14.5L13 24.5h6L16 14.5z" fill="#1A1A1A"/></svg>',
      fraudPhone: '(844) 335-0534',
      collectionsPhone: '(877) 498-1024',
      supportEmail: 'customerservice@threestickslending.com',
      memberLoginUrl: 'https://members.threestickslending.com/',
      mailingAddress: 'AFS CS dba Three Sticks Lending\n27565 Research Park Drive, Suite #2\nMission, SD 57555',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Weekend/Holiday shifts to next biz day',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Always verify pending ACH payments before quoting final PIF balance; mark Pending Payment Notification as NA when no pending draft exists.',
    }),
    Object.freeze({
      id: 'willow-lake-lending',
      name: 'Willow Lake Lending',
      shortName: 'Willow Lake',
      customerServicePhone: '(855) 857-5253',
      primaryColor: '#1E6B7B',
      secondaryColor: '#489FB5',
      textOnPrimary: '#FFFFFF',
      logoPath: 'assets/brands/willow-lake.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13.5" fill="#1E6B7B" stroke="#489FB5" stroke-width="1.5"/><path d="M16 7.5c-4.8 0-8.2 3.4-8.2 7.8 0 1.4.4 2.7 1 3.7M16 7.5c4.8 0 8.2 3.4 8.2 7.8 0 1.4-.4 2.7-1 3.7M12.2 10.5c-1.3 2-1.8 4.8-1.5 7.5M19.8 10.5c1.3 2 1.8 4.8 1.5 7.5" stroke="#A7F3D0" stroke-width="1.6" stroke-linecap="round"/><path d="M16 12v9.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/><path d="M7.5 23.2c2.5 1 5.5 1 8.5 0 3-1 6-1 8.5 0" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/></svg>',
      fraudPhone: '(844) 828-5253',
      collectionsPhone: '(877) 886-5253',
      supportEmail: 'customerservice@willowlakelending.com',
      memberLoginUrl: 'https://members.willowlakelending.com/Account/SLogin',
      mailingAddress: 'Willow Lake Lending\n27565 Research Park Drive, Suite #9\nMission, SD 57555',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Ensure customer care routing line (855) 857-5253 is included in Chat Desk follow-up script and verify verbal/written consent.',
    }),
    Object.freeze({
      id: 'deer-creek-lending',
      name: 'Deer Creek Lending',
      shortName: 'Deer Creek',
      customerServicePhone: '(877) 522-3337',
      primaryColor: '#F2545B',
      secondaryColor: '#F78852',
      textOnPrimary: '#111318',
      logoPath: 'assets/brands/deer-creek.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="15.5" r="10.5" fill="#F2545B"/><path d="M12.5 25v-5.5l-1.5-3 2.5-1.5 1-3.5-2.5-3M16 11.5l1.5 3.5 2.5 1.5-1.5 3V25M17.5 11.5l2.5-3M14.5 11.5l-1-2.5M18.5 11.5l1-2.5" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      fraudPhone: '(877) 604-3337',
      collectionsPhone: '(877) 655-3337',
      supportEmail: 'customerservice@deercreeklending.com',
      memberLoginUrl: 'https://members.deercreeklending.com/Account/SLogin',
      mailingAddress: 'Deer Creek Lending\n21977 Hwy 79 - 657\nSanta Ysabel, CA 92070',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Weekend/Holiday shifts to next biz day',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Confirm payoff effective date against business-day calendar (skips weekends and federal holidays) and document Managed Fee variance when applicable.',
    }),
    Object.freeze({
      id: 'desert-ridge-lending',
      name: 'Desert Ridge Lending',
      shortName: 'Desert Ridge',
      customerServicePhone: '(877) 380-3778',
      primaryColor: '#C61D4B',
      secondaryColor: '#29172B',
      textOnPrimary: '#FFFFFF',
      logoPath: 'assets/brands/desert-ridge.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="13.5" r="7.5" fill="#C61D4B"/><path d="M4 25.5L11.5 15.5L16.5 21L21.5 13.5L28 25.5H4Z" fill="#29172B"/></svg>',
      fraudPhone: '(866) 701-3778',
      collectionsPhone: '(844) 618-3778',
      supportEmail: 'customerservice@desertridgelending.com',
      memberLoginUrl: 'https://members.desertridgelending.com/account/slogin',
      mailingAddress: 'Desert Ridge Lending\n21977 Hwy 79 #717\nSanta Ysabel, CA 92070',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Confirm 4-digit bank/card ending digits, read payoff authorization script, and send payment authorization email immediately after submission.',
    }),
    Object.freeze({
      id: 'rise-up-lending',
      name: 'Rise Up Lending',
      shortName: 'Rise Up',
      customerServicePhone: '(855) 609-7473',
      primaryColor: '#0E3D46',
      secondaryColor: '#BE6223',
      textOnPrimary: '#FFFFFF',
      logoPath: 'assets/brands/rise-up.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 4.5V8M10.5 6.5L12.5 9M21.5 6.5L19.5 9M7.5 10.5L10.5 11.5" stroke="#BE6223" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="12" r="2.1" fill="#BE6223"/><rect x="14.3" y="15.5" width="3.4" height="10" rx="1.5" fill="#0E3D46"/><path d="M5 25.5V16h4.2c1.8 0 3 1 3 2.6 0 1.4-.9 2.3-2.3 2.5l2.6 4.4M20.5 16v6.2c0 2 1.3 3.3 3.2 3.3s3.2-1.3 3.2-3.3V16" stroke="#0E3D46" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      fraudPhone: '(800) 916-9345',
      collectionsPhone: '(855) 680-7473',
      supportEmail: 'customerservice@riseuplending.com',
      memberLoginUrl: 'https://members.riseuplending.com/',
      mailingAddress: 'Inazin Lending dba Rise Up Lending\nPO Box 636\nFt. Thompson, SD 57339',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Double-check quote expiration date on PIF Quotes and confirm customer decision before pasting EpicLoan notation.',
    }),
    Object.freeze({
      id: 'river-valley',
      name: 'River Valley Loans',
      shortName: 'River Valley Loans',
      aliases: Object.freeze(['River Valley', 'River Vally']),
      customerServicePhone: '(833) 987-4837',
      primaryColor: '#2C3947',
      secondaryColor: '#687786',
      textOnPrimary: '#FFFFFF',
      logoPath: 'assets/brands/river-valley.svg',
      logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13.5" fill="#2C3947" stroke="#687786" stroke-width="1.5"/><path d="M18.5 5.5c-5 2.5-7 6-2.5 9.5s2.5 7-4 11.5" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/></svg>',
      fraudPhone: '(800) 485-8941',
      collectionsPhone: '(833) 907-4837',
      supportEmail: 'customerservice@rivervalleyloans.com',
      memberLoginUrl: 'https://members.rivervalleyloans.com/Account/SLogin',
      mailingAddress: 'Wahido Lending DBA River Valley Loans\nP.O. Box 222\nFt. Thompson, SD 57339',
      cutoff: 'ACH Next Biz Day (4:00 PM CT) • Weekend/Holiday shifts to next biz day',
      hours: 'Mon-Fri 8:00 AM - 8:00 PM ET',
      note: 'Verify servicing line (833) 987-4837, confirm account last 4, and document all 9 lines of PAY IN FULL notation in EpicLoan.',
    }),
  ]);

  const BRAND_MAP = Object.freeze(
    Object.fromEntries(BRAND_REGISTRY.map(brand => [brand.name, brand]))
  );

  const BRAND_NAMES = Object.freeze(BRAND_REGISTRY.map(brand => brand.name));

  const DEFAULT_BRAND_PHONES = Object.freeze(
    Object.fromEntries(BRAND_REGISTRY.map(brand => [brand.name, brand.customerServicePhone]))
  );

  const BRAND_QUICK_REF_DATA = Object.freeze(
    Object.fromEntries(
      BRAND_REGISTRY.map(brand => [
        brand.name,
        Object.freeze({
          primaryColor: brand.primaryColor,
          secondaryColor: brand.secondaryColor,
          textOnPrimary: brand.textOnPrimary,
          logoPath: brand.logoPath,
          logoSvg: brand.logoSvg,
          fraudPhone: brand.fraudPhone,
          collectionsPhone: brand.collectionsPhone,
          supportEmail: brand.supportEmail,
          memberLoginUrl: brand.memberLoginUrl,
          mailingAddress: brand.mailingAddress,
          cutoff: brand.cutoff,
          hours: brand.hours,
          note: brand.note,
        }),
      ])
    )
  );

  const namesByLookup = new Map();
  for (const brand of BRAND_REGISTRY) {
    for (const label of [brand.name, ...(brand.aliases || [])]) {
      namesByLookup.set(label.toLowerCase(), brand.name);
    }
  }

  function resolveBrandName(value) {
    return namesByLookup.get(String(value ?? '').trim().toLowerCase()) || '';
  }

  function getBrandNames() {
    return BRAND_NAMES.slice();
  }

  function getBrandConfig(brandName) {
    return BRAND_MAP[resolveBrandName(brandName)] || BRAND_REGISTRY[0];
  }

  function getBrandPhone(brandName, customOverrides = null) {
    const clean = String(brandName || '').trim();
    const name = resolveBrandName(clean);
    if (customOverrides && typeof customOverrides === 'object') {
      const direct = customOverrides[name || clean];
      if (typeof direct === 'string' && direct.trim()) return direct.trim();
      if (name) {
        for (const [key, phone] of Object.entries(customOverrides)) {
          if (resolveBrandName(key) === name && typeof phone === 'string' && phone.trim()) return phone.trim();
        }
      }
    }
    return BRAND_MAP[name]?.customerServicePhone || '';
  }

  function populateBrandSelect(selectEl, selectedBrand = '') {
    if (!selectEl) return;
    const names = BRAND_NAMES;
    if (typeof selectEl.add === 'function' && typeof Option === 'function') {
      if (typeof selectEl.options === 'object' && selectEl.options && 'length' in selectEl.options) {
        try { selectEl.options.length = 0; } catch { }
      }
      names.forEach(name => selectEl.add(new Option(name, name)));
    } else if (typeof selectEl.replaceChildren === 'function' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      selectEl.replaceChildren();
      names.forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        selectEl.appendChild(opt);
      });
    }
    const selected = resolveBrandName(selectedBrand);
    if (selected) selectEl.value = selected;
  }

  function createBrandState({
    storageKey = '',
    legacyKeys = [],
    phoneResolver = null,
    defaultBrand = BRAND_NAMES[0],
  } = {}) {
    let activeBrand = getBrandConfig(defaultBrand).name;
    const listeners = new Set();

    if (storageKey) {
      try {
        const ls = globalThis.localStorage;
        if (ls && typeof ls.getItem === 'function') {
          const stored = ls.getItem(storageKey);
          let chosen = resolveBrandName(stored);
          if (!chosen) {
            for (const oldKey of (legacyKeys || [])) {
              chosen = resolveBrandName(ls.getItem(oldKey));
              if (chosen) break;
            }
          }
          if (chosen) {
            activeBrand = chosen;
            if (chosen !== stored) {
              try { ls.setItem(storageKey, chosen); } catch { }
            }
          }
          for (const oldKey of (legacyKeys || [])) {
            if (oldKey && oldKey !== storageKey) {
              try { ls.removeItem?.(oldKey); } catch { }
            }
          }
        }
      } catch { }
    }

    function getResolved(nameOverride = activeBrand) {
      const config = getBrandConfig(nameOverride);
      const name = config.name;
      const phone = typeof phoneResolver === 'function'
        ? (phoneResolver(name) || config.customerServicePhone)
        : config.customerServicePhone;
      return { name, dba: name, phone, config };
    }

    function set(brandName, { silent = false } = {}) {
      const next = getBrandConfig(brandName).name;
      const changed = next !== activeBrand;
      activeBrand = next;
      if (storageKey) {
        try { globalThis.localStorage?.setItem?.(storageKey, next); } catch { }
      }
      const resolved = getResolved(next);
      if (!silent) {
        listeners.forEach(fn => {
          try { fn(resolved, changed); } catch { }
        });
      }
      return resolved;
    }

    function subscribe(fn) {
      if (typeof fn !== 'function') return () => { };
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    }

    return Object.freeze({
      get: () => activeBrand,
      getResolved,
      set,
      subscribe,
    });
  }

  return Object.freeze({
    BRAND_REGISTRY,
    BRAND_MAP,
    BRAND_NAMES,
    DEFAULT_BRAND_PHONES,
    BRAND_QUICK_REF_DATA,
    getBrandNames,
    resolveBrandName,
    getBrandConfig,
    getBrandPhone,
    populateBrandSelect,
    createBrandState,
  });
});
